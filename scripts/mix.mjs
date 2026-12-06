// Builds the episode soundtrack from the timeline's audio schedule with ffmpeg:
// narration clips and original film sound placed at their exact times, background
// music ducked under the voice (sidechain compression), loudness-normalised for YouTube.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function buildMix({ schedule, duration, dir, out, musicFile, musicGain = 0.32 }) {
  const args = ['-y', '-v', 'error'];
  const filters = [];
  const voices = [];
  let n = 0;
  for (const a of schedule) {
    const ms = Math.round(a.at * 1000);
    if (a.kind === 'narration') {
      args.push('-i', resolve(dir, 'audio', `${a.key}.mp3`));
      filters.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${n}]`);
    } else {
      // original film sound: trim, gentle fades, a touch louder than the narration bed
      args.push('-i', resolve(dir, a.src));
      const len = a.to - a.from;
      filters.push(`[${n}:a]atrim=${a.from}:${a.to},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,`
        + `afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, len - 0.5)}:d=0.5,volume=1.15,adelay=${ms}|${ms}[v${n}]`);
    }
    voices.push(`[v${n}]`);
    n++;
  }
  filters.push(`${voices.join('')}amix=inputs=${voices.length}:normalize=0:dropout_transition=0,apad,atrim=0:${duration}[voice]`);
  let final = '[voice]';
  if (musicFile && existsSync(musicFile)) {
    args.push('-stream_loop', '-1', '-i', musicFile);
    const m = n++;
    filters.push(`[voice]asplit=2[vmix][vkey]`);
    filters.push(`[${m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${duration},asetpts=PTS-STARTPTS,`
      + `volume=${musicGain},afade=t=in:d=3,afade=t=out:st=${Math.max(0, duration - 6)}:d=6[music]`);
    filters.push(`[music][vkey]sidechaincompress=threshold=0.02:ratio=8:attack=80:release=900:makeup=1[ducked]`);
    filters.push(`[vmix][ducked]amix=inputs=2:normalize=0[mixed]`);
    final = '[mixed]';
  }
  filters.push(`${final}loudnorm=I=-16:TP=-1.5:LRA=11[out]`);
  args.push('-filter_complex', filters.join(';'), '-map', '[out]', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', out);
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg mix failed');
  return out;
}

export function mux(video, audio, out) {
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-i', audio, '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg mux failed');
  return out;
}
