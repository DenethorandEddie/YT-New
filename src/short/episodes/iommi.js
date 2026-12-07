// Rock Lore #1: "Heavy metal exists because of a factory accident" (Tony Iommi).
// Look: Birmingham industrial darkness, bone-white paper, blood red and Sabbath purple.
// All times are in seconds on the final soundtrack (narration starts at 0.3 s).
import * as THREE from 'three';
import { buildFactory, buildTurntable, buildHeadstock, buildStage } from '../props.js';
import {
  paper, label, ransom, stamp, marker, spline, arrow, scribbleCircle, cross, halftone, tape,
  slam, pop, boil, easeInOut, clamp01, rng,
} from '../collage.js';

export const meta = {
  title: 'Heavy metal exists because of a factory accident',
  duration: 65.5,
  narrationOffset: 0.3,
  palette: { bone: '#ece3d0', red: '#b3121b', purple: '#6b3fa0', ink: '#111', yellow: '#f1d64a' },
  captionHighlight: '#c58cff',
};

const BONE = meta.palette.bone, RED = meta.palette.red, PURPLE = meta.palette.purple, INK = meta.palette.ink, YELLOW = meta.palette.yellow;
const SLAM_T = 16.37;
const CUTS = [16.9, 24.4, 35.8, 43.95, 51.5];

const lerp = (a, b, f) => a + (b - a) * f;
const lerpV = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));
const span = (t, a, b) => clamp01((t - a) / (b - a));

// Visibility envelope: pops in at t0, snaps out over 0.12 s at t1.
function env(t, t0, t1, kind = 'pop') {
  if (t < t0 || t > t1) return 0;
  const inn = kind === 'slam' ? slam(t, t0) : pop(t, t0);
  const out = clamp01((t1 - t) / 0.12);
  return inn * out;
}

export function setup(scene) {
  const sets = {
    factory: buildFactory(),
    vinyl: buildTurntable(),
    neck: buildHeadstock(),
    stage: buildStage(),
  };
  Object.values(sets).forEach((s) => { s.group.visible = false; scene.add(s.group); });

  // ------------------------------------------------------------------ 3D per time
  function frame(t) {
    let set = null, pos, target, shake = 0, fov = 55;
    if (t < 16.9) {
      set = 'factory';
      sets.factory.update(t, SLAM_T);
      if (t < 4.45) {
        const f = easeInOut(span(t, 0, 4.45));
        pos = lerpV([2.6, 0.9, 9.5], [1.6, 1.1, 6.4], f); target = [0, 2.0, 0];
      } else if (t < 15.3) {
        const f = easeInOut(span(t, 4.45, 15.3));
        pos = lerpV([-4.2, 2.6, 5.2], [1.3, 1.6, 3.4], f); target = lerpV([0, 2.2, -1], [0, 1.5, 0], f);
      } else {
        const f = easeInOut(span(t, 15.3, 16.9));
        pos = lerpV([2.2, 1.9, 4.2], [1.7, 1.6, 3.5], f); target = [0, 1.45, 0];
        fov = 50;
      }
      if (t > SLAM_T) shake = 0.12 * Math.exp(-(t - SLAM_T) * 5);
    } else if (t >= 24.4 && t < 35.8) {
      set = 'vinyl';
      sets.vinyl.update(t, 24.0);
      const f = easeInOut(span(t, 24.4, 35.8));
      const a = lerp(0.5, -0.6, f);
      pos = [-0.4 + Math.sin(a) * 3.6, lerp(3.0, 2.2, f), Math.cos(a) * 3.6]; target = [-0.4, 0.55, 0];
    } else if (t >= 43.95 && t < 51.5) {
      set = 'neck';
      sets.neck.update(t, 49.2, 50.9);
      const f = easeInOut(span(t, 43.95, 51.5));
      pos = lerpV([-1.2, 3.4, 1.6], [0.2, 2.7, 1.3], f); target = lerpV([0.4, 0.0, 0.1], [1.1, 0.1, 0.1], f);
      fov = 48;
    } else if (t >= 51.5) {
      set = 'stage';
      const hits = [51.5, 52.53, 53.38, 55.35, 62.19];
      sets.stage.update(t, hits);
      const f = easeInOut(span(t, 51.5, 65.5));
      pos = lerpV([0, 1.5, 9.5], [0.5, 1.9, 4.6], f); target = lerpV([0, 2.4, -3], [0.4, 2.0, -3], f);
      for (const h of hits) if (t >= h) shake = Math.max(shake, 0.06 * Math.exp(-(t - h) * 7));
    }
    for (const k in sets) sets[k].group.visible = k === set;
    if (!set) return null;
    if (shake) {
      const r = rng(Math.floor(t * 30) + 1);
      pos = pos.map((v) => v + (r() - 0.5) * shake);
    }
    return { pos, target, fov, fog: sets[set].fog };
  }

  // ------------------------------------------------------------------ collage per time
  function collage(g, t, W, H) {
    const b = boil(t);

    // Full-paper scenes (no 3D behind them)
    if (t >= 16.9 && t < 24.4) fingersScene(g, t, W, H, b);
    if (t >= 35.8 && t < 43.95) kitchenScene(g, t, W, H, b);

    // ---- hook
    if (t < 4.45) {
      const s1 = env(t, 0.3, 4.45, 'slam');
      label(g, 'Heavy Metal', W / 2, 520, { font: 'UnifrakturMaguntia', size: 170, color: BONE, bg: null, scale: s1, rot: -0.04, stroke: { width: 14, color: '#000' } });
      label(g, 'EXISTS BECAUSE OF', W / 2, 700, { size: 70, scale: env(t, 0.96, 4.45), rot: 0.03, seed: 4 });
      stamp(g, 'A FACTORY\nACCIDENT', W / 2, 900, { size: 96, scale: env(t, 1.83, 4.45, 'slam'), rot: -0.08, seed: 6, color: '#e0182a' });
      label(g, 'no, seriously.', 790, 1120, { font: 'Permanent Marker', size: 54, bg: YELLOW, scale: env(t, 3.39, 4.45), rot: 0.1, seed: 9 });
    }
    // ---- Birmingham
    if (t >= 4.45 && t < 15.3) {
      label(g, 'BIRMINGHAM, ENGLAND', W / 2, 330, { font: 'Special Elite', size: 58, scale: env(t, 4.68, 15.3), rot: -0.04, seed: 11, tapeIt: true });
      ransom(g, '1965', W / 2, 520, { size: 150, seed: 12, scale: env(t, 6.54, 15.3, 'slam'), rot: 0.03 });
      polaroid(g, 330, 860, env(t, 8.46, 15.3), b);
      timecard(g, 780, 800, env(t, 10.55, 15.3));
      label(g, 'TOMORROW:\nquit job.\nplay guitar!', 760, 1090, { font: 'Permanent Marker', size: 46, bg: '#f4f1e6', scale: env(t, 12.82, 15.3), rot: -0.05, seed: 14 });
      if (t > 14.0) scribbleCircle(g, 800, 1150, 150, 38, { color: RED, width: 7, seed: b, progress: span(t, 14.0, 14.5) });
    }
    // ---- slam
    if (t >= SLAM_T && t < 16.9) {
      label(g, 'KA-CHUNK.', W / 2, 640, { size: 190, color: '#fff', bg: null, scale: slam(t, SLAM_T, 0.16), rot: -0.1, stroke: { width: 16, color: '#000' } });
    }
    // ---- vinyl / Django
    if (t >= 24.4 && t < 32.2) {
      label(g, 'HIS FOREMAN PLAYS HIM...', W / 2, 300, { font: 'Special Elite', size: 46, scale: env(t, 24.6, 32.2), rot: 0.02, seed: 21 });
      label(g, 'DJANGO REINHARDT', W / 2, 440, { size: 92, scale: env(t, 26.31, 32.2, 'slam'), rot: -0.03, seed: 22, tapeIt: true });
      stamp(g, 'JAZZ LEGEND', W / 2 + 160, 600, { size: 60, color: '#9b5cff', scale: env(t, 28.35, 32.2, 'slam'), rot: 0.1, seed: 23 });
      label(g, 'played with just\n2 WORKING FINGERS', 340, 1020, { font: 'Permanent Marker', size: 48, bg: YELLOW, scale: env(t, 29.56, 32.2), rot: -0.06, seed: 24 });
      const fs = env(t, 31.0, 32.2);
      if (fs) { flame(g, 800, 1040, fs * 1.1, b); label(g, 'after a fire', 800, 1180, { font: 'Special Elite', size: 40, scale: fs, rot: 0.05, seed: 25 }); }
    }
    // ---- hold my washing-up liquid
    if (t >= 32.2 && t < 35.8) {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, W, H);
      label(g, "TONY'S RESPONSE?", W / 2, 400, { size: 76, scale: env(t, 32.31, 35.8), rot: -0.03, seed: 31 });
      ransom(g, 'HOLD MY WASHING-UP LIQUID', W / 2, 760, { size: 100, seed: 32, scale: env(t, 33.91, 35.8), reveal: span(t, 33.91, 35.3), maxWidth: 900 });
      const bs = env(t, 34.6, 35.8);
      if (bs) bottle(g, 850, 1060, bs, b, '#2bb3a0');
    }
    // ---- strings
    if (t >= 43.95 && t < 51.5) {
      label(g, 'OUCH.', 330, 440, { font: 'Permanent Marker', size: 120, color: RED, bg: null, scale: env(t, 45.61, 51.5, 'slam'), rot: -0.12, stroke: { width: 10, color: '#000' } });
      label(g, 'LIGHTER STRINGS', W / 2, 600, { size: 76, scale: env(t, 47.51, 51.5), rot: 0.03, seed: 41, tapeIt: true });
      const ts = env(t, 49.22, 51.5);
      if (ts) {
        label(g, 'TUNED DOWN', W / 2 - 60, 820, { size: 84, color: '#f2ede0', bg: PURPLE, scale: ts, rot: -0.04, seed: 42 });
        arrow(g, 900, 740, 900, 930, { color: '#f2ede0', width: 10, seed: b, progress: span(t, 49.5, 50.1) });
      }
      label(g, '= slacker strings', W / 2, 1010, { font: 'Permanent Marker', size: 52, bg: BONE, scale: env(t, 50.8, 51.5), rot: 0.04, seed: 43 });
    }
    // ---- stage
    if (t >= 51.5 && t < 54.3) {
      [['LOWER.', 51.72, 480, -0.05], ['LOOSER.', 52.53, 690, 0.04], ['DARKER.', 53.38, 900, -0.06]].forEach(([w, t0, y, r], i) => {
        label(g, w, W / 2, y, { size: 180, color: i === 2 ? '#c58cff' : BONE, bg: null, scale: env(t, t0, 54.3, 'slam'), rot: r, stroke: { width: 14, color: '#000' } });
      });
    }
    if (t >= 54.3 && t < 59.5) {
      label(g, 'THAT SOUND BECAME', W / 2, 420, { font: 'Special Elite', size: 50, scale: env(t, 54.42, 59.5), seed: 51 });
      label(g, 'Black Sabbath', W / 2, 600, { font: 'UnifrakturMaguntia', size: 150, color: BONE, bg: null, scale: env(t, 55.35, 59.5, 'slam'), rot: -0.03, stroke: { width: 12, color: '#000' } });
      label(g, '+ basically every heavy riff since', W / 2, 800, { font: 'Permanent Marker', size: 46, bg: BONE, scale: env(t, 56.5, 59.5), rot: 0.03, seed: 52 });
    }
    if (t >= 59.5 && t < 63.9) {
      label(g, 'next time a riff hits you\nright in the chest...', W / 2, 520, { font: 'Permanent Marker', size: 52, bg: YELLOW, scale: env(t, 59.66, 63.9), rot: -0.04, seed: 61 });
      stamp(g, 'THANK A\nFACTORY ACCIDENT', W / 2, 820, { size: 92, color: '#e0182a', scale: env(t, 62.19, 63.9, 'slam'), rot: -0.07, seed: 62 });
    }
    if (t >= 63.9) {
      const f = span(t, 63.9, 64.3);
      g.fillStyle = `rgba(5,3,8,${0.75 * f})`; g.fillRect(0, 0, W, H);
      ransom(g, 'ROCK LORE', W / 2, 820, { size: 140, seed: 71, scale: slam(t, 63.95) });
      label(g, 'follow for more stories rock forgot to tell you', W / 2, 1020, { font: 'Special Elite', size: 36, scale: pop(t, 64.4), seed: 72 });
    }

    // ---- flashes and wipes
    if (t >= SLAM_T && t < SLAM_T + 0.12) { g.fillStyle = `rgba(255,255,255,${1 - (t - SLAM_T) / 0.12})`; g.fillRect(0, 0, W, H); }
    for (const c of CUTS) wipe(g, t, c, W, H);
  }

  return { sets, frame, collage, cuts: CUTS };
}

// ------------------------------------------------------------------ pieces

function wipe(g, t, c, W, H) {
  const p = (t - (c - 0.22)) / 0.44;
  if (p <= 0 || p >= 1) return;
  const x = lerp(-W * 1.1, W * 1.1, easeInOut(p));
  paper(g, W / 2 + x, H / 2, W * 1.25, H * 1.3, { color: '#0a0a0a', seed: Math.floor(c * 10), rot: 0.06, rough: 26, texture: false });
}

function fullPaper(g, W, H, color, seed) {
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, W, H);
  paper(g, W / 2, H / 2, W * 1.02, H * 1.02, { color, seed, shadow: false, rough: 0 });
}

function fingersScene(g, t, W, H, b) {
  fullPaper(g, W, H, '#e4dccb', 5);
  halftone(g, 0, 0, W, H, { color: 'rgba(80,40,120,0.06)', step: 22 });
  // right hand, palm view: the fretting hand of a left-handed player
  const cx = 540, y0 = 600;
  const draw = span(t, 16.9, 17.9);
  const fingers = [
    { x: 405, top: 300, w: 74 }, // index
    { x: 500, top: 250, w: 78 }, // middle
    { x: 595, top: 270, w: 76 }, // ring
    { x: 680, top: 345, w: 66 }, // pinky
  ];
  const ink = { color: INK, width: 9, seed: b };
  fingers.forEach((f, i) => {
    const pts = spline([[f.x - f.w / 2, y0], [f.x - f.w / 2, f.top + f.w / 2], [f.x, f.top], [f.x + f.w / 2, f.top + f.w / 2], [f.x + f.w / 2, y0]], 6);
    marker(g, pts, { ...ink, seed: b + i, progress: draw * 1.4 - i * 0.1 });
  });
  marker(g, spline([[368, y0], [330, 760], [380, 930], [430, 1000]], 8), { ...ink, progress: draw });
  marker(g, spline([[713, y0], [735, 760], [690, 930], [640, 1000]], 8), { ...ink, progress: draw });
  marker(g, spline([[350, 740], [270, 640], [230, 560], [270, 530], [320, 590], [372, 650]], 8), { ...ink, progress: draw }); // thumb
  marker(g, [[440, 790], [520, 820], [640, 780]], { color: 'rgba(0,0,0,0.35)', width: 5, seed: b + 7, progress: draw });
  // the two fingertips
  [fingers[1], fingers[2]].forEach((f, i) => {
    const y = f.top + 40;
    if (t > 17.84) scribbleCircle(g, f.x, y, 62, 66, { color: RED, width: 8, seed: b + 20 + i, progress: span(t, 17.84 + i * 0.12, 18.25 + i * 0.12) });
    if (t > 18.09) cross(g, f.x, y, 26, { color: RED, width: 10, seed: b + 30 + i, progress: span(t, 18.09 + i * 0.1, 18.4 + i * 0.1) });
  });
  stamp(g, '2 FINGERTIPS', 820, 300, { size: 54, color: RED, scale: env(t, 18.09, 24.4, 'slam'), rot: 0.14, seed: 81 });
  if (t > 19.18) {
    label(g, 'FRETTING HAND', 230, 1010, { size: 54, scale: env(t, 19.18, 24.4), rot: -0.08, seed: 82, tapeIt: true });
    arrow(g, 260, 960, 360, 870, { color: INK, width: 7, seed: b + 40, progress: span(t, 19.5, 19.9) });
    label(g, "(he's left-handed)", 270, 1100, { font: 'Special Elite', size: 30, bg: null, scale: env(t, 19.9, 24.4), rot: -0.08 });
  }
  label(g, 'GUITAR CAREER?', 720, 1030, { size: 64, scale: env(t, 21.01, 24.4), rot: 0.05, seed: 83 });
  stamp(g, 'OVER.', 740, 1180, { size: 120, color: RED, scale: env(t, 22.05, 24.4, 'slam'), rot: -0.14, seed: 84 });
  if (t > 22.94) {
    marker(g, [[600, 1190], [880, 1165]], { color: INK, width: 12, seed: b + 50, progress: span(t, 22.94, 23.2) });
    label(g, '...or so everyone thought', W / 2, 1250, { font: 'Permanent Marker', size: 44, bg: null, color: PURPLE, scale: env(t, 23.2, 24.4), rot: -0.03 });
  }
}

function kitchenScene(g, t, W, H, b) {
  // kitchen table, top view
  g.fillStyle = '#4a2d18'; g.fillRect(0, 0, W, H);
  const r = rng(3);
  for (let y = 0; y < H; y += 180) {
    g.fillStyle = `rgba(0,0,0,${0.25})`; g.fillRect(0, y, W, 4);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.1})`; g.lineWidth = 1 + r() * 2;
      const yy = y + r() * 176; g.beginPath(); g.moveTo(0, yy);
      for (let x = 0; x <= W; x += 60) g.lineTo(x, yy + Math.sin(x * 0.012 + i) * 4);
      g.stroke();
    }
  }
  paper(g, W / 2, 640, 1000, 760, { color: BONE, seed: 91, rot: -0.02 });
  tape(g, 120, 280, 160, -0.6, 92); tape(g, 960, 290, 160, 0.6, 93);
  const ink = { color: INK, width: 8 };
  // 1. bottle
  const s1 = env(t, 36.0, 43.95);
  if (s1) { bottle(g, 230, 520, s1, b, '#2bb3a0'); label(g, 'plastic bottle', 230, 760, { font: 'Special Elite', size: 32, bg: null, scale: s1 }); }
  // 2. melt
  if (t > 36.6) arrow(g, 330, 520, 420, 520, { ...ink, seed: b + 1, progress: span(t, 36.6, 36.9) });
  const s2 = env(t, 36.72, 43.95);
  if (s2) { flame(g, 540, 560, s2 * 0.9, b); label(g, 'melt', 540, 760, { font: 'Special Elite', size: 32, bg: null, scale: s2 }); }
  // 3. thimbles
  if (t > 37.53) arrow(g, 640, 520, 730, 520, { ...ink, seed: b + 2, progress: span(t, 37.53, 37.83) });
  const s3 = env(t, 37.89, 43.95);
  if (s3) {
    g.save(); g.translate(850, 520); g.scale(s3, s3);
    [[-45, 10], [45, 0]].forEach(([dx, dy], i) => {
      g.fillStyle = 'rgba(43,179,160,0.55)';
      g.beginPath(); g.moveTo(dx - 34, dy + 60); g.lineTo(dx - 34, dy - 10); g.quadraticCurveTo(dx - 34, dy - 62, dx, dy - 62); g.quadraticCurveTo(dx + 34, dy - 62, dx + 34, dy - 10); g.lineTo(dx + 34, dy + 60); g.closePath(); g.fill();
      marker(g, spline([[dx - 34, dy + 60], [dx - 34, dy - 10], [dx, dy - 62], [dx + 34, dy - 10], [dx + 34, dy + 60]], 6), { ...ink, width: 7, seed: b + 10 + i });
    });
    g.restore();
    label(g, 'fake fingertips', 850, 760, { font: 'Special Elite', size: 32, bg: null, scale: s3 });
  }
  // 4. leather
  const s4 = env(t, 39.95, 43.95, 'slam');
  if (s4) {
    paper(g, 540, 930, 360, 130, { color: '#7a4a24', seed: 95, rot: 0.05, scale: s4, rough: 9 });
    g.save(); g.translate(540, 930); g.rotate(0.05); g.scale(s4, s4);
    g.setLineDash([14, 10]); g.strokeStyle = '#e8d2a8'; g.lineWidth = 4; g.strokeRect(-160, -45, 320, 90); g.setLineDash([]);
    g.font = '400 54px "Anton"'; g.fillStyle = '#f3e4c6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+ LEATHER', 0, 4);
    g.restore();
  }
  stamp(g, 'HOMEMADE.', 540, 1110, { size: 110, color: RED, scale: env(t, 41.63, 43.95, 'slam'), rot: -0.1, seed: 96 });
  label(g, '(in his kitchen)', 800, 1240, { font: 'Permanent Marker', size: 42, bg: YELLOW, scale: env(t, 42.62, 43.95), rot: 0.06, seed: 97 });
}

function polaroid(g, x, y, s, b) {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.rotate(-0.08); g.scale(s, s);
  paper(g, 0, 0, 400, 470, { color: '#f4f2ec', seed: 101, rough: 1.5 });
  g.fillStyle = '#1a1622'; g.fillRect(-170, -205, 340, 330);
  // silhouette: a skinny teenager with a guitar neck over his shoulder
  g.fillStyle = '#5a4a78';
  g.beginPath(); g.arc(0, -90, 48, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-110, 125); g.quadraticCurveTo(-100, -20, 0, -30); g.quadraticCurveTo(100, -20, 110, 125); g.closePath(); g.fill();
  g.save(); g.rotate(-0.7); g.fillStyle = '#2b2236'; g.fillRect(-10, -200, 22, 240); g.fillRect(-18, -230, 38, 50); g.restore();
  g.font = '400 44px "Permanent Marker"'; g.fillStyle = INK; g.textAlign = 'center'; g.fillText('TONY, 17', 0, 185);
  tape(g, 0, -235, 150, 0.05, 102);
  g.restore();
}

function timecard(g, x, y, s) {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.rotate(0.09); g.scale(s, s);
  paper(g, 0, 0, 380, 230, { color: '#e8dcae', seed: 111, rough: 1.5 });
  g.font = '400 28px "Special Elite"'; g.fillStyle = '#5a4a2a'; g.textAlign = 'left';
  g.fillText('TIME CARD · SHEET METAL', -170, -80);
  g.strokeStyle = 'rgba(90,74,42,0.5)'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-170, -50 + i * 34); g.lineTo(170, -50 + i * 34); g.stroke(); }
  g.restore();
  stamp(g, 'LAST SHIFT', x + 10, y + 30, { size: 64, color: RED, scale: s, rot: -0.05, seed: 112 });
}

function flame(g, x, y, s, b) {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s);
  const outer = spline([[0, 70], [-60, 30], [-50, -30], [-20, -60], [-10, -110], [20, -50], [45, -80], [60, -10], [50, 40]], 6, true);
  g.fillStyle = '#ff7a1a'; g.beginPath(); outer.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.fill();
  const inner = spline([[0, 60], [-28, 25], [-15, -20], [5, -45], [25, -5], [28, 30]], 6, true);
  g.fillStyle = '#ffd34a'; g.beginPath(); inner.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.fill();
  marker(g, outer, { color: INK, width: 6, seed: b + 3 });
  g.restore();
}

function bottle(g, x, y, s, b, color) {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(0.08);
  const body = [[-55, 110], [-60, -10], [-40, -60], [-20, -80], [-20, -120], [20, -120], [20, -80], [40, -60], [60, -10], [55, 110]];
  g.fillStyle = color; g.globalAlpha = 0.85;
  g.beginPath(); body.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill();
  g.globalAlpha = 1;
  g.fillStyle = '#f2f0ea'; g.fillRect(-42, -10, 84, 70);
  g.font = '400 22px "Anton"'; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('WASHING', 0, 12); g.fillText('UP', 0, 38);
  g.fillStyle = RED; g.fillRect(-14, -150, 28, 32);
  marker(g, [...body, body[0]], { color: INK, width: 6, seed: b + 5 });
  g.restore();
}
