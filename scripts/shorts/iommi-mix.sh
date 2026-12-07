#!/usr/bin/env bash
# Soundtrack for Rock Lore #1: narration (+0.3 s), tense bed, doom riff drop at "Lower.",
# press impact on "down.", needle drop when the tonearm lands, whoosh into the kitchen.
set -euo pipefail
cd "$(dirname "$0")/../../public/shorts/iommi/audio"
D=65.5
ffmpeg -v error -y -i narration.mp3 -i bed.mp3 -i riff.mp3 -i sfx-press.mp3 -i sfx-needle.mp3 -i sfx-whoosh.mp3 -filter_complex "
[0:a]aresample=48000,aformat=channel_layouts=stereo,adelay=300|300,apad,atrim=0:$D[v];
[v]asplit=2[vm][vk];
[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.16,afade=t=in:d=1.5,afade=t=out:st=50.4:d=1.4[bed];
[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.42,afade=t=in:d=0.08,afade=t=out:st=12.5:d=1.8,adelay=51400|51400[riff];
[3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.6,adelay=16250|16250[p];
[4:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.35,adelay=24950|24950[n];
[5:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.3,adelay=35600|35600[w];
[bed][riff]amix=inputs=2:normalize=0,apad,atrim=0:$D[mus];
[mus][vk]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=500[duck];
[vm][duck][p][n][w]amix=inputs=5:normalize=0,atrim=0:$D,loudnorm=I=-14:TP=-1:LRA=9[out]" \
  -map "[out]" -ar 48000 -c:a aac -b:a 192k mix.m4a
