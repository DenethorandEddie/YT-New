// Rock Lore #1: "Heavy metal exists because of a factory accident" (Tony Iommi).
// Style: Doom Linocut. Every shot (3D sets, archival film, title cards) is printed as a
// carved relief: black ink, bone paper, one blood-red plate. Text = captions only, plus
// two small documentary lower-thirds.
import * as THREE from 'three';
import { buildFactory, buildTurntable, buildHeadstock } from '../props.js';
import { buildTown, buildRoom, buildShadowWall, buildKitchen, buildStove, buildBench, buildHandScene, buildFretting, buildGig } from '../sets.js';
import { makeFigure, makeHand } from '../cutouts.js';

export const meta = {
  title: 'Heavy metal exists because of a factory accident',
  duration: 65.5,
  narrationOffset: 0.3,
  style: 'linocut',
  captionHighlight: '#e8343c',
};

const SLAM_T = 16.37;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const lerp = (a, b, f) => a + (b - a) * f;
const lerpV = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));
const move = (a, b, t, t0, t1) => lerpV(a, b, ease((t - t0) / (t1 - t0)));

export function setup(scene) {
  const S = {
    factory: buildFactory(),
    town: buildTown(),
    hand0: buildHandScene('normal'),
    bandaged: buildHandScene('bandaged'),
    room: buildRoom(),
    vinyl: buildTurntable(),
    wall: buildShadowWall(),
    kitchen: buildKitchen(),
    stove: buildStove(),
    bench: buildBench(),
    caps: buildHandScene('caps'),
    fret: buildFretting(),
    neck: buildHeadstock(),
    gig: buildGig(),
  };
  // young Tony at the press, and his hand on the sheet
  const tony17 = makeFigure({ hair: 'mod', color: '#111' });
  tony17.group.scale.setScalar(0.42); tony17.group.position.set(-1.7, 2.5, 0.9);
  S.factory.group.add(tony17.group);
  const pressHand = makeHand({});
  pressHand.group.scale.setScalar(0.32); pressHand.group.rotation.set(0, Math.PI / 2, 0); pressHand.group.position.set(0.1, 1.13, 0.75);
  pressHand.pose([0.1, 0.1, 0.12, 0.15]);
  S.factory.group.add(pressHand.group);
  S.gig.group.traverse(() => {});
  for (const k in S) { S[k].group.visible = false; scene.add(S[k].group); }

  // ------------------------------------------------------------------ shot list
  const shots = [
    // hook
    { t0: 0, t1: 1.83, set: 'gig', look: { exposure: 1.1, contrast: 1.2 },
      update: (t) => S.gig.update(t, { who: 'tony', hits: [0.3], glow: 1, bang: 0.6 }),
      cam: (t) => ({ pos: move([2.6, 1.0, 9.0], [1.6, 1.5, 6.4], t, 0, 1.83), target: [0, 2.7, -1], fov: 50 }) },
    { t0: 1.83, t1: 3.35, clip: 'd', from: 1.0, look: { exposure: 1.7, contrast: 1.15, angle: 0.3, period: 8.5, edge: 0.7 }, zoom: [1.0, 0.86], center: [0.5, 0.5] },
    { t0: 3.35, t1: 4.45, clip: 'b', from: 2.0, look: { exposure: 1.9, contrast: 1.15, angle: 2.2, period: 8.5, edge: 0.7 }, zoom: [0.95, 0.85], center: [0.55, 0.5] },
    // Birmingham, 1965
    { t0: 4.45, t1: 8.4, set: 'town', look: { exposure: 1.05, contrast: 1.15 },
      update: (t) => S.town.update(t),
      cam: (t) => ({ pos: move([-3, 3.2, 12], [1.5, 5.0, 9], t, 4.45, 8.4), target: move([2, 6, -20], [5, 9, -25], t, 4.45, 8.4), fov: 52 }) },
    { t0: 8.4, t1: 12.8, set: 'factory', look: { exposure: 1.15, contrast: 1.2 },
      update: (t) => { S.factory.update(t, SLAM_T); tony17.pose(t, { look: -0.05 }); },
      cam: (t) => ({ pos: move([1.2, 1.0, 6.2], [-0.2, 1.15, 4.6], t, 8.4, 12.8), target: [-1.3, 2.9, -3], fov: 55 }) },
    { t0: 12.8, t1: 15.3, clip: 'c', from: 4.8, look: { exposure: 1.6, contrast: 1.15, angle: 1.1, period: 8.5, edge: 0.7 }, zoom: [0.9, 0.8], center: [0.42, 0.5] },
    // the press
    { t0: 15.3, t1: SLAM_T, set: 'factory', look: { exposure: 1.2, contrast: 1.25 },
      update: (t) => { S.factory.update(t, SLAM_T); },
      cam: (t) => ({ pos: move([1.5, 1.55, 2.2], [1.15, 1.45, 1.75], t, 15.3, SLAM_T), target: [0.1, 1.45, 0.4], fov: 46 }),
      shake: (t) => (t > SLAM_T - 0.15 ? 0.03 : 0.004) },
    { t0: SLAM_T, t1: 16.9, card: 'drop', look: { exposure: 1, contrast: 1 } },
    // the hand, the guitar in the corner
    { t0: 16.9, t1: 21.0, set: 'bandaged', look: { exposure: 1.2, contrast: 1.2 },
      update: (t) => S.bandaged.update(t, 16.9, 'turn'),
      cam: (t) => ({ pos: move([0.2, 1.3, 3.4], [0.3, 1.0, 2.7], t, 16.9, 21), target: [0.5, 0, 0], fov: 45 }) },
    { t0: 21.0, t1: 24.4, set: 'room', look: { exposure: 1.1, contrast: 1.25 },
      update: (t) => S.room.update(t, t < 22.05 ? 1 : Math.max(0.22, 1 - (t - 22.05) / 0.35)),
      cam: (t) => ({ pos: move([1.6, 1.4, 2.8], [0.6, 1.1, 1.5], t, 21, 24.4), target: [-1.5, 1.1, -1.7], fov: 50 }) },
    // Django
    { t0: 24.4, t1: 28.6, set: 'vinyl', look: { exposure: 1.2, contrast: 1.2 },
      update: (t) => S.vinyl.update(t, 24.0),
      cam: (t) => { const a = lerp(0.6, -0.1, ease((t - 24.4) / 4.2)); return { pos: [-0.4 + Math.sin(a) * 3.2, lerp(2.9, 2.2, ease((t - 24.4) / 4.2)), Math.cos(a) * 3.2], target: [-0.4, 0.55, 0], fov: 48 }; } },
    { t0: 28.6, t1: 32.2, set: 'wall', look: { exposure: 0.6, contrast: 1.2 },
      update: (t) => S.wall.update(t, 30.95),
      cam: (t) => ({ pos: move([0.2, 2.4, 9.0], [0.5, 2.3, 7.2], t, 28.6, 32.2), target: [0.6, 2.4, -3], fov: 48 }) },
    // "Hold my washing-up liquid"
    { t0: 32.2, t1: 35.8, set: 'kitchen', look: { exposure: 1.15, contrast: 1.2 },
      update: (t) => S.kitchen.update(t),
      cam: (t) => (t < 33.85
        ? { pos: move([-0.4, 2.4, 3.8], [-0.2, 2.35, 3.2], t, 32.2, 33.85), target: [0.1, 2.3, -1], fov: 50 }
        : { pos: move([0.95, 2.05, 1.0], [0.92, 2.0, 0.55], t, 33.85, 35.8), target: [0.9, 2.0, -0.75], fov: 42 }) },
    // homemade
    { t0: 35.8, t1: 38.2, set: 'stove', look: { exposure: 1.15, contrast: 1.2 },
      update: (t) => S.stove.update(t, 35.9, 38.1),
      cam: (t) => ({ pos: move([1.7, 1.5, 2.6], [1.2, 1.2, 1.9], t, 35.8, 38.2), target: [0, 0.6, 0], fov: 48 }) },
    { t0: 38.2, t1: 41.5, set: 'bench', look: { exposure: 1.15, contrast: 1.2 },
      update: () => {},
      cam: (t) => ({ pos: move([0.6, 3.3, 1.9], [0.35, 2.6, 1.2], t, 38.2, 41.5), target: [0.3, 0, 0.2], fov: 46 }) },
    { t0: 41.5, t1: 43.95, set: 'caps', look: { exposure: 1.2, contrast: 1.2 },
      update: (t) => S.caps.update(t, 41.5, 'rise'),
      cam: (t) => ({ pos: move([0.1, 0.5, 3.3], [0.2, 0.6, 2.7], t, 41.5, 43.95), target: [0.5, 0.2, 0], fov: 45 }) },
    // strings
    { t0: 43.95, t1: 49.1, set: 'fret', look: { exposure: 1.15, contrast: 1.2 },
      update: (t) => S.fret.update(t),
      cam: (t) => ({ pos: move([2.4, 1.7, 2.4], [1.5, 1.2, 1.7], t, 43.95, 49.1), target: [0.4, 0.3, 0], fov: 48 }) },
    { t0: 49.1, t1: 51.5, set: 'neck', look: { exposure: 1.15, contrast: 1.2 },
      update: (t) => S.neck.update(t, 49.3, 50.9),
      cam: (t) => ({ pos: move([-0.6, 3.2, 1.5], [0.3, 2.6, 1.25], t, 49.1, 51.5), target: move([0.5, 0, 0.1], [1.1, 0.1, 0.1], t, 49.1, 51.5), fov: 48 }) },
    // the sound: three cuts on Lower. Looser. Darker.
    { t0: 51.5, t1: 52.53, set: 'gig', look: { exposure: 1.1, contrast: 1.25 },
      update: (t) => S.gig.update(t, { hits: [51.5], glow: 1, bang: 1 }),
      cam: () => ({ pos: [0, 1.8, 11], target: [0, 2.6, -2], fov: 50 }) },
    { t0: 52.53, t1: 53.38, set: 'gig', look: { exposure: 1.1, contrast: 1.25 },
      update: (t) => S.gig.update(t, { hits: [52.53], glow: 1, bang: 1 }),
      cam: (t) => ({ pos: move([2.2, 2.0, 5.6], [2.0, 2.1, 5.1], t, 52.53, 53.38), target: [0, 2.5, -0.8], fov: 50 }) },
    { t0: 53.38, t1: 54.3, set: 'gig', look: { exposure: 1.1, contrast: 1.25 },
      update: (t) => S.gig.update(t, { hits: [53.38], glow: 0.8, front: 0.7, bang: 1 }),
      cam: (t) => ({ pos: move([1.3, 2.8, 2.2], [1.1, 2.78, 1.9], t, 53.38, 54.3), target: [0, 2.7, -0.8], fov: 42 }) },
    { t0: 54.3, t1: 56.4, set: 'gig', look: { exposure: 1.1, contrast: 1.2 },
      update: (t) => S.gig.update(t, { hits: [55.35], glow: 1, crowdOn: true, bang: 0.6 }),
      cam: (t) => ({ pos: move([0, 1.2, 9.5], [0, 1.4, 8.4], t, 54.3, 56.4), target: [0, 2.4, -2], fov: 50 }) },
    // ...and every heavy riff since
    ...[['spiky', 56.4, 57.2, [-2.4, 1.6, 5.5]], ['wild', 57.2, 58.0, [2.6, 2.2, 5.8]], ['mod', 58.0, 58.8, [0, 1.0, 7.5]]].map(([who, t0, t1, p]) => ({
      t0, t1, set: 'gig', look: { exposure: 1.1, contrast: 1.25 },
      update: (t) => S.gig.update(t, { who, hits: [t0], glow: 1, bang: 1 }),
      cam: (t) => ({ pos: move(p, p.map((v, i) => v * (i === 1 ? 1 : 0.9)), t, t0, t1), target: [0, 2.4, -1], fov: 50 }),
    })),
    { t0: 58.8, t1: 62.1, set: 'gig', look: { exposure: 1.1, contrast: 1.2 },
      update: (t) => S.gig.update(t, { hits: [58.8, 60.68], glow: 0.7, front: 0.55, bang: 0.2 }),
      cam: (t) => ({ pos: move([1.9, 2.6, 3.6], [1.2, 2.75, 2.3], t, 58.8, 62.1), target: [0, 2.6, -0.8], fov: 45 }) },
    { t0: 62.1, t1: 63.9, clip: 'a', from: 0.6, look: { exposure: 1.6, contrast: 1.15, angle: 0.4, period: 8.5, edge: 0.7 }, zoom: [1.0, 0.85], center: [0.5, 0.52] },
    { t0: 63.9, t1: 65.5, card: 'end', look: { exposure: 1, contrast: 1 } },
  ];

  // ink floods into a few scene changes
  const floods = [4.45, 24.4, 35.8, 63.9];
  const flood = (t) => {
    let f = 0;
    for (const c of floods) { const d = Math.abs(t - c); if (d < 0.3) f = Math.max(f, 1 - d / 0.3); }
    return f;
  };

  // title cards drawn into a canvas, then printed by the same linocut pass
  function card(kind, g, t, W, H) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (kind === 'drop') {
      const k = t - SLAM_T;
      const y = Math.min(H * 0.55, H * 0.2 + k * k * 9000);
      g.fillStyle = '#ff1010';
      if (y < H * 0.55) {
        g.beginPath(); g.ellipse(W / 2, y, 26, 40, 0, 0, Math.PI * 2); g.fill();
      } else {
        const s = Math.min(1, (k - 0.22) / 0.12);
        g.beginPath(); g.ellipse(W / 2, H * 0.56, 120 * s + 30, 40 * s + 12, 0, 0, Math.PI * 2); g.fill();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.3;
          g.beginPath(); g.arc(W / 2 + Math.cos(a) * (150 * s + 40), H * 0.56 + Math.sin(a) * (55 * s + 15), 10 + (i % 3) * 5, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (kind === 'end') {
      const k = Math.min(1, (t - 63.9) / 0.5);
      g.globalAlpha = k;
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '400 230px "UnifrakturMaguntia"';
      g.fillText('Rock', W / 2, H * 0.40);
      g.fillText('Lore', W / 2, H * 0.52);
      g.fillStyle = '#ff1010'; g.fillRect(W / 2 - 160, H * 0.595, 320, 10);
      g.globalAlpha = 1;
    }
  }

  // documentary lower-thirds (the only text besides captions)
  function overlay(g, t, W, H) {
    const lt = (text, t0, t1) => {
      if (t < t0 || t > t1) return;
      const a = Math.min(1, (t - t0) / 0.35, (t1 - t) / 0.35);
      g.save(); g.globalAlpha = a;
      g.font = '400 34px "Special Elite"';
      const w = g.measureText(text).width;
      const x = 80, y = H * 0.16;
      g.fillStyle = 'rgba(21,17,15,0.92)'; g.fillRect(x - 24, y - 34, w + 48, 64);
      g.fillStyle = '#c4161e'; g.fillRect(x - 24, y + 30, 70, 5);
      g.fillStyle = '#e7dcc4'; g.textBaseline = 'middle'; g.fillText(text, x, y - 1);
      g.restore();
    };
    lt('BIRMINGHAM, ENGLAND · 1965', 4.75, 8.3);
    lt('TONY IOMMI, 17', 8.7, 12.6);
    lt('DJANGO REINHARDT', 26.4, 28.5);
    const tag = (t0, t1) => { if (t >= t0 && t < t1) { g.save(); g.font = '400 24px "Special Elite"'; g.fillStyle = 'rgba(231,220,196,0.75)'; g.fillText('ARCHIVE FILM · 1931', 80, H * 0.1); g.restore(); } };
    tag(1.83, 4.45); tag(12.8, 15.3); tag(62.1, 63.9);
  }

  return { sets: S, shots, flood, card, overlay, clips: { a: 'media/ford-1931-a.webm', b: 'media/ford-1931-b.webm', c: 'media/ford-1931-c.webm', d: 'media/ford-1931-d.webm' } };
}
