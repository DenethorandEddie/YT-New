#!/usr/bin/env node
// Generates the narration for an episode with ElevenLabs and measures each clip.
//
//   ELEVENLABS_API_KEY=... npm run narrate -- --episode 1968-earthrise
//
// Writes public/episodes/<id>/audio/<key>.mp3 and audio/durations.json.
// Clips that already exist are reused unless their text changed (or --force is given).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const id = opt('episode', '1968-earthrise');
const force = !!opt('force', false);
const key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error('Set ELEVENLABS_API_KEY'); process.exit(1); }

const dir = resolve(root, 'public/episodes', id);
const ep = JSON.parse(readFileSync(resolve(dir, 'episode.json'), 'utf8'));
const audioDir = resolve(dir, 'audio');
mkdirSync(audioDir, { recursive: true });

const parts = [];
if (ep.intro?.narration) parts.push(['intro', ep.intro.narration]);
ep.exhibits.forEach((e, i) => e.narration && parts.push([`ex${i + 1}`, e.narration]));
if (ep.vitrine?.narration) parts.push(['vitrine', ep.vitrine.narration]);
if (ep.outro?.narration) parts.push(['outro', ep.outro.narration]);
if (ep.outro?.closing) parts.push(['closing', ep.outro.closing]);

const voice = ep.voice?.id || 'pqHfZKP75CvOlQylNhV4';
const model = ep.voice?.model || 'eleven_multilingual_v2';
const settings = { stability: 0.55, similarity_boost: 0.8, style: 0.12, use_speaker_boost: true, speed: 0.95, ...(ep.voice?.settings || {}) };
const hashFile = resolve(audioDir, 'hashes.json');
const hashes = existsSync(hashFile) ? JSON.parse(readFileSync(hashFile, 'utf8')) : {};
const durations = {};

const probe = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

for (let i = 0; i < parts.length; i++) {
  const [k, text] = parts[i];
  const file = resolve(audioDir, `${k}.mp3`);
  const h = createHash('sha1').update(JSON.stringify([voice, model, settings, text])).digest('hex');
  if (!force && existsSync(file) && hashes[k] === h) {
    durations[k] = probe(file);
    console.log(`= ${k} (${durations[k].toFixed(1)} s, cached)`);
    continue;
  }
  const body = {
    text, model_id: model, voice_settings: settings,
    previous_text: parts[i - 1]?.[1], next_text: parts[i + 1]?.[1],
  };
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_192`, {
      method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' }, body: JSON.stringify(body),
    });
    if (res.ok) break;
    const msg = await res.text();
    console.warn(`! ${k}: HTTP ${res.status} ${msg.slice(0, 200)}`);
    if (res.status < 500 && res.status !== 429) process.exit(1);
    await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
  }
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  hashes[k] = h;
  durations[k] = probe(file);
  console.log(`+ ${k} (${durations[k].toFixed(1)} s)`);
}
writeFileSync(hashFile, JSON.stringify(hashes, null, 2));
writeFileSync(resolve(audioDir, 'durations.json'), JSON.stringify(durations, null, 2));
const total = Object.values(durations).reduce((a, b) => a + b, 0);
console.log(`narration total ${(total / 60).toFixed(1)} min → ${resolve(audioDir, 'durations.json')}`);
