#!/usr/bin/env node
// Splits the episode into N time ranges, renders them in parallel Chromium processes
// (useful when rendering on the CPU, where one browser uses about one core), then joins
// the parts losslessly and adds the soundtrack.
//
//   node scripts/render-parallel.mjs --episode 1968-earthrise --jobs 4 [--w 1920 --h 1080 --fps 30]
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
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
const pass = ['--episode', episode, '--fps', String(fps), '--w', opt('w', '1920'), '--h', opt('h', '1080')];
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

// Chunk boundaries on whole frames.
const cuts = Array.from({ length: jobs + 1 }, (_, i) => Math.round((frames * i) / jobs) / fps);
const parts = [];
await Promise.all(cuts.slice(0, -1).map((from, i) => {
  const to = cuts[i + 1];
  const file = resolve(partsDir, `part${i}.mp4`);
  parts.push(file);
  if (existsSync(file) && !opt('force', false)) { console.log(`part ${i} exists, skipping`); return null; }
  return run([...pass, '--no-build', '--no-audio', '--from', String(from), '--to', String(to), '--out', file], `part ${i}`);
}));

const list = resolve(partsDir, 'list.txt');
writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
const silent = out.replace(/\.mp4$/, '-video.mp4');
const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);
mux(silent, resolve(root, 'public/episodes', episode, 'audio/mix.m4a'), out);
console.log(`wrote ${out}`);
