#!/usr/bin/env node
// Splits the episode into N time ranges, renders them in parallel Chromium processes
// (useful when rendering on the CPU, where one browser uses about one core), then joins
// the parts losslessly and adds the soundtrack.
//
//   node scripts/render-parallel.mjs --episode 1968-earthrise --jobs 4 [--w 1920 --h 1080 --fps 30] [--webcodecs]
//   Shorts: --page short.html --w 1080 --h 1920 --mix public/shorts/<id>/audio/mix.m4a
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { mux } from './mix.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const episode = opt('episode', '1968-earthrise');
const jobs = Number(opt('jobs', 4));
const fps = Number(opt('fps', 30));
const page = opt('page', null);
const pass = ['--episode', episode, '--fps', String(fps), '--w', opt('w', '1920'), '--h', opt('h', '1080'), ...(page ? ['--page', page] : [])];
// All parts must come from the same encoder to be joined without re-encoding. In-browser
// H.264 is usually available to only one browser at a time, so the parts use PNG + ffmpeg.
const encodeArgs = opt('webcodecs', false) ? [] : ['--png'];
const out = resolve(root, opt('out', `out/${episode}.mp4`));
const partsDir = out.replace(/\.mp4$/, '-parts');
mkdirSync(partsDir, { recursive: true });

console.log('Building…');
await build({ root, logLevel: 'warn' });

// Ask a recorder for the duration and soundtrack (and the chapter list) first.
const run = (args, tag) => new Promise((res, rej) => {
  const p = spawn('node', [resolve(root, 'scripts/record.mjs'), ...args], { cwd: root });
  let last = '';
  const onData = (d) => {
    const lines = d.toString().split(/[\r\n]+/).filter(Boolean);
    if (lines.length) last = lines.at(-1);
    if (tag) process.stdout.write(`\r[${tag}] ${last}`.padEnd(90).slice(0, 90) + '\n');
  };
  p.stdout.on('data', onData); p.stderr.on('data', (d) => process.stderr.write(`[${tag}] ${d}`));
  p.on('close', (c) => (c === 0 ? res(last) : rej(new Error(`${tag} exited ${c}`))));
});

const meta = spawnSync('node', [resolve(root, 'scripts/record.mjs'), ...pass, '--no-build', '--mix-only', '--out', out], { cwd: root, encoding: 'utf8' });
const m = /: ([\d.]+) s ·/.exec(meta.stdout);
if (!m) { console.error(meta.stdout, meta.stderr); process.exit(1); }
const duration = Number(m[1]);
const frames = Math.round(duration * fps);
console.log(`duration ${duration} s, ${frames} frames, ${jobs} jobs`);

// Many short chunks on a queue of `jobs` workers: 3D-heavy stretches (the walk-through)
// cost several times more per frame than exhibit views, so equal splits finish unevenly.
const chunks = Number(opt('chunks', jobs * 8));
const cuts = Array.from({ length: chunks + 1 }, (_, i) => Math.round((frames * i) / chunks) / fps);
const parts = cuts.slice(0, -1).map((_, i) => resolve(partsDir, `part${String(i).padStart(3, '0')}.mp4`));
let next = 0, done = 0;
const worker = async () => {
  while (next < chunks) {
    const i = next++;
    if (existsSync(parts[i]) && !opt('force', false)) { done++; continue; }
    const tmp = parts[i].replace(/\.mp4$/, '.tmp.mp4');
    await run([...pass, ...encodeArgs, '--no-build', '--no-audio', '--from', String(cuts[i]), '--to', String(cuts[i + 1]), '--out', tmp], null);
    renameSync(tmp, parts[i]);
    console.log(`chunk ${i + 1}/${chunks} done (${++done}/${chunks} total)`);
  }
};
await Promise.all(Array.from({ length: jobs }, worker));

const list = resolve(partsDir, 'list.txt');
writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
const silent = out.replace(/\.mp4$/, '-video.mp4');
const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);
mux(silent, resolve(root, opt('mix', `public/episodes/${episode}/audio/mix.m4a`)), out);
console.log(`wrote ${out}`);
