#!/usr/bin/env node
// Renders an episode frame by frame in headless Chromium and encodes an MP4 with ffmpeg.
//
//   npm run record -- --episode 1968 --fps 30 --out out/1968.mp4
//   npm run record -- --stills 0,8,15   (just a few PNG frames, for a quick look)
//
// Options: --episode --fps --w --h --out --from --to (seconds) --stills a,b,c --software
//          --bitrate (bits/s) --png (old, slower PNG + ffmpeg pipeline)
//          --mix-only (just build audio/mix.m4a for the live preview)
//          --no-build --no-audio (used by render-parallel.mjs for its chunks)
//          --page short.html (render a Short instead of a museum episode)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { buildMix, mux } from './mix.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return def;
  const v = argv[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
};
const episode = opt('episode', '1968-earthrise');
const fps = Number(opt('fps', 30));
const w = Number(opt('w', 1920));
const h = Number(opt('h', 1080));
const out = resolve(root, opt('out', `out/${episode}.mp4`));
const stills = opt('stills', null);
// Software rendering (SwiftShader) for machines without a usable GPU, e.g. cloud containers.
const software = opt('software', process.platform === 'linux' && !process.env.DISPLAY);

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

if (!opt('no-build', false)) {
  console.log('Building…');
  await build({ root, logLevel: 'warn' });
}
const server = await preview({ root, preview: { port: 4173, strictPort: false }, logLevel: 'warn' });
const url = server.resolvedUrls.local[0];

const args = software
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  : ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-gpu-rasterization'];
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', (e) => console.error('[page]', e.message));
await page.goto(`${url}${opt('page', '')}?record=1&episode=${episode}&w=${w}&h=${h}${opt('query', '')}`);
const info = await page.evaluate(async () => {
  const m = await window.museumReady;
  return { duration: m.duration, chapters: m.chapters, audio: m.audio, title: `${m.episode.title}: ${m.episode.subtitle}` };
});
const renderer = await page.evaluate(() => {
  const gl = document.querySelector('canvas').getContext('webgl2');
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});
console.log(`Episode ${episode}: ${info.duration.toFixed(1)} s · GPU: ${renderer}`);
if (opt('verbose', false)) console.log(info.chapters.map((c) => `${c.t.toFixed(1)}  ${c.name}`).join('\n'));

const canvas = page.locator('canvas');
const grab = async (t) => {
  await page.evaluate((tt) => window.museum.renderAt(tt), t);
  return canvas.screenshot({ type: 'png' });
};

mkdirSync(dirname(out), { recursive: true });
const epDir = resolve(root, 'public/episodes', episode);
const musicFile = resolve(epDir, 'audio/music.mp3');
const makeMix = () => {
  if (!info.audio?.length) return null;
  const file = resolve(epDir, 'audio/mix.m4a');
  buildMix({ schedule: info.audio, duration: info.duration, dir: epDir, out: file, musicFile });
  console.log(`wrote ${file}`);
  return file;
};

// YouTube chapter list for the description
const writeChapters = () => {
  const chapters = info.chapters.map((c) => `${fmt(Math.max(0, c.t))} ${c.name}`).join('\n');
  const txt = out.replace(/\.mp4$/, '-chapters.txt');
  writeFileSync(txt, `${info.title}\n\n${chapters}\n`);
  console.log(`wrote ${txt}`);
};

if (opt('mix-only', false)) {
  makeMix();
  writeChapters();
  await browser.close();
  server.httpServer.close();
  process.exit(0);
}

if (stills) {
  const times = String(stills).split(',').map(Number);
  await grab(0); // warm-up: compiles shaders and bakes shadows
  for (const t of times) {
    const file = out.replace(/\.mp4$/, '') + `-t${t}.png`;
    writeFileSync(file, await grab(t));
    console.log('wrote', file);
  }
} else {
  const from = Number(opt('from', 0));
  const to = Math.min(Number(opt('to', info.duration)), info.duration);
  const total = Math.round((to - from) * fps);
  const progress = (i, n, el) => {
    const eta = (el / i) * (n - i);
    process.stdout.write(`\rframe ${i}/${n}  ·  ${(i / el).toFixed(1)} fps  ·  ETA ${fmt(eta)}   `);
  };
  let fast = !opt('png', false);
  if (fast) {
    // Encode inside the page with WebCodecs: hardware H.264, no per-frame PNG transfer.
    try {
      await page.exposeFunction('reportProgress', progress);
      const bitrate = Number(opt('bitrate', Math.round((w * h * fps) / (1920 * 1080 * 30) * 16e6)));
      const size = await page.evaluate((o) => window.museum.encode(o), { fps, bitrate, from, to });
      const bufs = [];
      const step = 8 * 1024 * 1024;
      for (let off = 0; off < size; off += step) {
        const b64 = await page.evaluate(([o, l]) => window.museum.readChunk(o, l), [off, step]);
        bufs.push(Buffer.from(b64, 'base64'));
      }
      writeFileSync(out, Buffer.concat(bufs));
    } catch (e) {
      console.warn(`\nIn-browser encoding unavailable (${e.message.split('\n')[0]}); falling back to PNG + ffmpeg.`);
      fast = false;
    }
  }
  if (!fast) {
    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));
    const t0 = Date.now();
    await grab(from);
    for (let i = 0; i < total; i++) {
      const png = await grab(from + i / fps);
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % fps === 0 || i === total - 1) progress(i + 1, total, (Date.now() - t0) / 1000);
    }
    ff.stdin.end();
    await done;
  }
  const mixFile = opt('no-audio', false) ? null : makeMix();
  if (mixFile && from === 0 && to >= info.duration) {
    const silent = out.replace(/\.mp4$/, '-video.mp4');
    const { renameSync } = await import('node:fs');
    renameSync(out, silent);
    mux(silent, mixFile, out);
  }
  console.log(`\nwrote ${out}`);
  writeChapters();
}

await browser.close();
server.httpServer.close();
