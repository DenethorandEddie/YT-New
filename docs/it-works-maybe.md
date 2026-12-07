# It Works, Maybe — Shorts

Engineering experiments with Technic-style machines: fail → fix → finally works (maybe).
Every Short is original: machines are modelled and animated in three.js (`works.html`,
`src/works/`), narration/music/SFX are generated with ElevenLabs. No third-party footage.

## Format
- Under 45 s, 1080×1920, hook in the first 2 s ("I built a machine to …").
- Three versions: V1 and V2 fail visibly, V3 works (too well). Version badge at the top.
- Channel signature: hand-drawn red circles + arrows, yellow highlight on the spoken word,
  "FAIL" stamps, slow-mo replays of every failure, ending "IT WORKS. MAYBE."
- Captions sit at ~73 % of the frame height (clear of the Shorts UI).

## Pipeline
1. Narration with timestamps → `public/shorts/<id>/audio/narration.mp3` + `words.json`
   (pauses via `<break time="1.1s" />` tags for the sound hits).
2. SFX + music → `audio/sfx-*.mp3`, `audio/music.mp3`; mix: `scripts/shorts/<id>-mix.sh`.
3. Episode file `src/works/episodes/<id>.js`: machines, scripted timeline, shots, annotations.
4. Stills: `node scripts/record.mjs --page works.html --episode <id> --w 540 --h 960 --stills 5,10`
5. Render: `node scripts/render-parallel.mjs --page works.html --episode <id> --w 1080 --h 1920 --jobs 4 --chunks 16 --mix public/shorts/<id>/audio/mix.m4a --out out/short/<id>.mp4`

## #1 — Walnut (`walnut`)
**Title:** I built a machine to crack ONE walnut 🥜
**Description:**
3 versions. 1 walnut. 0 dignity.
V1: lever — the beam snapped.
V2: gears — the teeth skipped and the walnut escaped.
V3: worm drive + screw press — it can't slip backwards… so it didn't stop either.
Which version would you have built? 👇
#engineering #physics #gears #mechanism #satisfying #shorts
**Pinned comment idea:** "V4: hydraulic press or just… a hammer?"
