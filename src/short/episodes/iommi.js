// Rock Lore #1: "Heavy metal exists because of a factory accident" (Tony Iommi).
// Real images only: public-domain / CC BY photos of the people, free-licensed footage of
// hands, guitars and objects, and public-domain archive film, graded as one bone-and-ink
// film print. The carved "linocut" look is an accent: the town, the drop, the three
// "Lower. Looser. Darker." hits and the end card. Text = captions and small credits.
import * as THREE from 'three';
import { buildTown } from '../sets.js';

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

const PHOTO = { exposure: 1.05, contrast: 1.2, period: 5.5, edge: 0.45, angle: 0.5 };
const FILM = { exposure: 1.25, contrast: 1.15, period: 8.5, edge: 0.7 };

export function setup(scene) {
  const S = { town: buildTown() };
  for (const k in S) { S[k].group.visible = false; scene.add(S[k].group); }
  const LINO = { lino: 1 };
  // "Guitar career? Over." — the frame sinks into the dark, then a little light comes back
  const overLook = (t) => {
    const down = Math.min(1, Math.max(0, (t - 22.0) / 0.35));
    const up = Math.min(1, Math.max(0, (t - 22.95) / 1.2));
    return { ...PHOTO, exposure: 1.05 - 0.8 * down + 0.5 * up };
  };

  // ------------------------------------------------------------------ shot list
  const shots = [
    // hook
    { t0: 0, t1: 1.83, photo: 'i78', look: PHOTO, zoom: [0.66, 0.52], center: [[0.44, 0.42], [0.48, 0.32]] },
    { t0: 1.83, t1: 3.35, clip: 'd', from: 1.0, look: FILM, zoom: [1.0, 0.86], center: [0.5, 0.5] },
    { t0: 3.35, t1: 4.45, clip: 'b', from: 2.0, look: FILM, zoom: [0.95, 0.85], center: [0.55, 0.5] },
    // Birmingham, 1965 (an illustration, printed)
    { t0: 4.45, t1: 8.4, set: 'town', look: { exposure: 1.05, contrast: 1.15, ...LINO },
      update: (t) => S.town.update(t),
      cam: (t) => ({ pos: move([-3, 3.2, 12], [1.5, 5.0, 9], t, 4.45, 8.4), target: move([2, 6, -20], [5, 9, -25], t, 4.45, 8.4), fov: 52 }) },
    // Tony, and the factory
    { t0: 8.4, t1: 10.95, photo: 'i70', look: PHOTO, zoom: [0.7, 0.3], center: [[0.45, 0.36], [0.32, 0.14]] },
    { t0: 10.95, t1: 13.2, clip: 'machines', from: 0.5, look: FILM, zoom: [0.95, 0.8], center: [0.5, 0.5] },
    { t0: 13.2, t1: 15.3, clip: 'fhands', from: 0.5, look: FILM, zoom: [0.9, 0.75], center: [0.5, 0.55] },
    { t0: 15.3, t1: SLAM_T, clip: 'd', from: 3.0, look: FILM, zoom: [0.95, 0.75], center: [0.5, 0.5], linear: true },
    { t0: SLAM_T, t1: 16.9, card: 'drop', look: { exposure: 1, contrast: 1, ...LINO } },
    // two fingertips, on his fretting hand
    { t0: 16.9, t1: 21.0, clip: 'fret', from: 0.1, look: { ...PHOTO, redAmount: 0 }, zoom: [0.72, 0.58], center: [[0.72, 0.66], [0.76, 0.68]] },
    { t0: 21.0, t1: 24.4, photo: 'sgbody', look: overLook, zoom: [0.62, 0.5], center: [[0.5, 0.45], [0.5, 0.5]] },
    // the record
    { t0: 24.4, t1: 26.4, clip: 'turn', from: 0.2, look: PHOTO, zoom: [1.0, 0.94], center: [[0.5, 0.5], [0.5, 0.48]] },
    { t0: 26.4, t1: 28.6, photo: 'needle', look: PHOTO, zoom: [0.9, 0.7], center: [[0.45, 0.45], [0.42, 0.42]] },
    // Django
    { t0: 28.6, t1: 29.7, photo: 'django', look: PHOTO, zoom: [0.46, 0.42], center: [[0.46, 0.36], [0.46, 0.34]], linear: true },
    { t0: 29.7, t1: 32.2, photo: 'django', look: PHOTO, zoom: [0.42, 0.34], center: [[0.46, 0.34], [0.8, 0.49]] },
    // the kitchen workshop
    { t0: 32.2, t1: 35.8, photo: 'kitchen', look: PHOTO, zoom: [1.0, 0.7], center: [[0.5, 0.5], [0.45, 0.55]] },
    { t0: 35.8, t1: 38.2, photo: 'flame', look: { ...PHOTO, redAmount: 0 }, zoom: [0.95, 0.7], center: [0.5, 0.5] },
    { t0: 38.2, t1: 41.5, clip: 'craft', from: 0.5, look: { ...FILM, exposure: 0.9 }, zoom: [0.9, 0.72], center: [0.5, 0.5] },
    { t0: 41.5, t1: 43.95, photo: 'kettle', look: PHOTO, zoom: [0.75, 0.6], center: [[0.5, 0.5], [0.5, 0.45]] },
    // strings
    { t0: 43.95, t1: 46.7, photo: 'strings', look: PHOTO, zoom: [0.85, 0.65], center: [[0.5, 0.6], [0.5, 0.45]] },
    { t0: 46.7, t1: 49.1, photo: 'fretboard', look: PHOTO, zoom: [0.9, 0.8], center: [[0.35, 0.5], [0.6, 0.5]] },
    { t0: 49.1, t1: 51.5, photo: 'tuning', look: PHOTO, zoom: [0.9, 0.6], center: [[0.55, 0.5], [0.62, 0.45]] },
    // Lower. Looser. Darker. — three hard, printed hits into the 1978 live photo
    { t0: 51.5, t1: 52.53, photo: 'i78', look: { ...PHOTO, exposure: 1.25 }, zoom: [0.36, 0.3], center: [0.26, 0.64], linear: true },
    { t0: 52.53, t1: 53.38, photo: 'i78', look: { ...PHOTO, exposure: 1.3 }, zoom: [0.4, 0.33], center: [0.5, 0.8], linear: true },
    { t0: 53.38, t1: 54.3, photo: 'i78', look: { ...PHOTO, ...LINO, exposure: 1.15 }, zoom: [0.3, 0.25], center: [0.465, 0.2], linear: true },
    // That sound became Black Sabbath: from Tony across the band
    { t0: 54.3, t1: 56.4, photo: 'sabbath', look: PHOTO, zoom: [0.62, 0.8], center: [[0.3, 0.35], [0.8, 0.42]] },
    // ...and every heavy riff since
    { t0: 56.4, t1: 59.6, clip: 'riff', from: 0.2, look: PHOTO, zoom: [0.62, 0.52], center: [[0.6, 0.64], [0.63, 0.6]] },
    { t0: 59.6, t1: 60.68, photo: 'i78', look: PHOTO, zoom: [0.95, 0.85], center: [0.42, 0.5], linear: true },
    { t0: 60.68, t1: 62.1, photo: 'i78', look: { ...PHOTO, exposure: 1.2 }, zoom: [0.6, 0.54], center: [0.36, 0.64], linear: true },
    { t0: 62.1, t1: 63.9, clip: 'a', from: 0.6, look: FILM, zoom: [1.0, 0.85], center: [0.5, 0.52] },
    { t0: 63.9, t1: 65.5, card: 'end', look: { exposure: 1, contrast: 1, ...LINO } },
  ];

  // ink floods into a few scene changes
  const floods = [4.45, 8.4, 63.9];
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
    lt('TONY IOMMI', 8.7, 10.8);
    lt('DJANGO REINHARDT', 26.4, 28.5);
    const tag = (t0, t1) => { if (t >= t0 && t < t1) { g.save(); g.font = '400 24px "Special Elite"'; g.fillStyle = 'rgba(231,220,196,0.75)'; g.fillText('ARCHIVE FILM · FORD MOTOR CO.', 80, H * 0.1); g.restore(); } };
    tag(1.83, 4.45); tag(10.95, SLAM_T); tag(38.2, 41.5); tag(62.1, 63.9);
    const credit = (text, t0, t1) => { if (t >= t0 && t < t1) { g.save(); g.font = '400 24px "Special Elite"'; g.fillStyle = 'rgba(231,220,196,0.75)'; g.fillText(text, 80, H * 0.1); g.restore(); } };
    credit('PHOTO · CARL LENDER, 1978', 0, 1.83);
    credit('PHOTO · 1970', 8.4, 10.95);
    credit('PHOTO · WILLIAM P. GOTTLIEB, 1946', 28.6, 32.2);
    credit('PHOTO · CARL LENDER, 1978', 51.5, 54.3);
    credit('PHOTO · CARL LENDER, 1978', 59.6, 62.1);
    credit('PHOTO · 1970', 54.3, 56.4);
  }

  const A43 = 4 / 3;  // the archive transfers are anamorphic 4:3
  return {
    sets: S, shots, flood, card, overlay,
    photos: {
      i78: 'media/iommi-1978.jpg', i70: 'media/iommi-1970.jpg', django: 'media/django-1946.jpg', sabbath: 'media/sabbath-1970.jpg',
      sgbody: 'media/sg_body.jpg', needle: 'media/needle.jpg', kitchen: 'media/kitchen.jpg', flame: 'media/flame.jpg',
      kettle: 'media/kettle.jpg', strings: 'media/strings.jpg', fretboard: 'media/fretboard.jpg', tuning: 'media/tuning.jpg',
    },
    clips: {
      a: { src: 'media/ford-1931-a.webm', aspect: A43 }, b: { src: 'media/ford-1931-b.webm', aspect: A43 }, d: { src: 'media/ford-1931-d.webm', aspect: A43 },
      machines: { src: 'media/ford-machines.webm', aspect: A43 }, fhands: { src: 'media/ford-hands.webm', aspect: A43 }, craft: { src: 'media/ford-craft.webm', aspect: A43 },
      fret: 'media/fretting-hands.webm', turn: 'media/turntable.webm', riff: 'media/riff-hands.webm',
    },
  };
}
