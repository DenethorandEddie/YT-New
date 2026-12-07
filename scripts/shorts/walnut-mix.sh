#!/usr/bin/env bash
# Soundtrack for It Works, Maybe #1 (walnut): narration (+0.35 s), music bed ducked under
# the voice, motor hum while the machines run, and the hits: snap, gear skip, roll, crack.
set -euo pipefail
cd "$(dirname "$0")/../../public/shorts/walnut/audio"
D=40.5
# name time volume [rate]   (rate < 1 = slowed down for the slow-motion replays)
EVENTS="pop 1.2 0.3
whoosh 2.35 0.35
pop 2.6 0.25
pop 2.9 0.25
pop 3.2 0.25
whoosh 3.85 0.4
creak 8.0 0.5
pop 8.5 0.2
snap 9.75 0.95
snap 10.0 0.5 0.55
pop 11.9 0.25
pop 13.0 0.45 0.5
whoosh 13.8 0.4
pop 17.05 0.25
pop 18.2 0.25
pop 19.7 0.3
skip 21.1 0.85
skip 22.05 0.4 0.5
roll 24.0 0.75
pop 25.75 0.45 0.5
whoosh 26.2 0.4
pop 28.3 0.25
pop 31.1 0.3
creak 33.6 0.55
crack 34.75 1.0
crack 34.9 0.55 0.5
crunch 36.2 0.7
ding 38.25 0.5"
args=(-v error -y -i narration.mp3 -i music.mp3)
f="[0:a]aresample=48000,aformat=channel_layouts=stereo,adelay=350|350,apad,atrim=0:$D[v];[v]asplit=2[vm][vk];"
f+="[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.2,afade=t=in:d=0.5,afade=t=out:st=$(echo "$D-2" | bc):d=2,apad,atrim=0:$D[mus];"
n=2; outs=""
while read -r name at vol rate; do
  args+=(-i "sfx-$name.mp3"); ms=$(printf '%.0f' "$(echo "$at*1000" | bc)")
  r=""; [ -n "${rate:-}" ] && r="asetrate=44100*$rate,"
  f+="[$n:a]${r}aresample=48000,aformat=channel_layouts=stereo,volume=$vol,adelay=$ms|$ms[s$n];"; outs+="[s$n]"; n=$((n+1))
done <<< "$EVENTS"
# motor hum while each machine runs (looped clip)
for seg in "4.0 9.95" "14.0 24.2" "26.3 37.0" "38.0 39.6"; do
  set -- $seg; len=$(echo "$2-$1" | bc); ms=$(printf '%.0f' "$(echo "$1*1000" | bc)")
  args+=(-stream_loop -1 -i sfx-motor.mp3)
  f+="[$n:a]atrim=0:$len,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=0.22,afade=t=in:d=0.3,afade=t=out:st=$(echo "$len-0.3" | bc):d=0.3,adelay=$ms|$ms[s$n];"; outs+="[s$n]"; n=$((n+1))
done
k=$((n-2))
f+="[mus][vk]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=400[duck];"
f+="${outs}amix=inputs=$k:normalize=0,apad,atrim=0:$D[fx];"
f+="[vm][duck][fx]amix=inputs=3:normalize=0,atrim=0:$D,loudnorm=I=-14:TP=-1:LRA=9[out]"
ffmpeg "${args[@]}" -filter_complex "$f" -map "[out]" -ar 48000 -c:a aac -b:a 192k mix.m4a
echo "wrote $(pwd)/mix.m4a"
