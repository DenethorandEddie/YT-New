// Punk-zine collage toolkit for the Shorts: torn paper, tape, rubber stamps, ransom-note
// letters and wobbly marker doodles. Everything is drawn in code (no copyrighted artwork)
// and is deterministic for a given time, so frames render identically in parallel jobs.

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
export const easeInOut = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
// Slam-in: overshoots, then settles. Returns scale.
export function slam(t, t0, dur = 0.22) {
  const x = (t - t0) / dur;
  if (x <= 0) return 0;
  if (x >= 1.6) return 1;
  if (x < 1) return 1.55 - 0.55 * easeOut(x);
  return 1 - 0.04 * Math.sin((x - 1) * Math.PI / 0.6);
}
export function pop(t, t0, dur = 0.28) {
  const x = (t - t0) / dur;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}
// Stop-motion "boil": a seed that changes 12 times a second, for hand-drawn wobble.
export const boil = (t, fps = 12) => Math.floor(t * fps);

let paperPattern = null;
function getPaperPattern(g) {
  if (paperPattern) return paperPattern;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const img = x.createImageData(256, 256);
  const r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + r() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // a few fibres
  x.globalAlpha = 0.12;
  for (let i = 0; i < 90; i++) {
    x.strokeStyle = r() < 0.5 ? '#000' : '#fff';
    x.beginPath();
    const px = r() * 256, py = r() * 256;
    x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 40);
    x.stroke();
  }
  paperPattern = g.createPattern(c, 'repeat');
  return paperPattern;
}

// Torn-edged paper polygon centred on (0,0) in the current transform.
function tornPath(g, w, h, seed, rough = 5, step = 14) {
  const r = rng(seed);
  g.beginPath();
  const j = () => (r() - 0.5) * 2 * rough;
  g.moveTo(-w / 2 + j(), -h / 2 + j());
  for (let x = -w / 2; x <= w / 2; x += step) g.lineTo(x, -h / 2 + j());
  for (let y = -h / 2; y <= h / 2; y += step) g.lineTo(w / 2 + j(), y);
  for (let x = w / 2; x >= -w / 2; x -= step) g.lineTo(x, h / 2 + j());
  for (let y = h / 2; y >= -h / 2; y -= step) g.lineTo(-w / 2 + j(), y);
  g.closePath();
}

export function paper(g, x, y, w, h, { color = '#ece3d0', seed = 1, rot = 0, scale = 1, shadow = true, rough = 5, texture = true, alpha = 1 } = {}) {
  if (scale <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  tornPath(g, w, h, seed, rough);
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetX = 6; g.shadowOffsetY = 10; }
  g.fillStyle = color; g.fill();
  g.shadowColor = 'transparent';
  if (texture) {
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = getPaperPattern(g); g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
}

export function tape(g, x, y, w, rot = 0, seed = 3) {
  g.save();
  g.translate(x, y); g.rotate(rot);
  tornPath(g, w, w * 0.32, seed, 3, 9);
  g.fillStyle = 'rgba(232,220,180,0.72)';
  g.fill();
  g.restore();
}

// Text on its own torn scrap. Returns nothing; centred at (x, y).
export function label(g, text, x, y, {
  font = 'Anton', size = 80, color = '#111', bg = '#ece3d0', rot = 0, scale = 1, seed = 1, pad = 0.35,
  weight = '400', tapeIt = false, align = 'center', alpha = 1, stroke = null, letterSpacing = 0,
} = {}) {
  if (scale <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.font = `${weight} ${size}px "${font}"`;
  g.letterSpacing = `${letterSpacing}px`;
  const lines = String(text).split('\n');
  const lw = Math.max(...lines.map((l) => g.measureText(l).width));
  const lh = size * 1.08;
  const w = lw + size * pad * 2, h = lh * lines.length + size * pad * 1.3;
  if (bg) paper(g, 0, 0, w, h, { color: bg, seed, shadow: true });
  g.fillStyle = color;
  g.textAlign = align; g.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const ty = (i - (lines.length - 1) / 2) * lh + size * 0.04;
    if (stroke) { g.lineWidth = stroke.width; g.strokeStyle = stroke.color; g.lineJoin = 'round'; g.strokeText(l, 0, ty); }
    g.fillText(l, 0, ty);
  });
  if (tapeIt) { tape(g, -w / 2 + 10, -h / 2 + 4, size * 1.1, -0.5, seed + 11); tape(g, w / 2 - 10, h / 2 - 4, size * 1.1, -0.5, seed + 12); }
  g.restore();
}

// Ransom-note: each letter cut from a different "magazine".
const RANSOM_FONTS = [['Anton', '400'], ['Special Elite', '400'], ['UnifrakturMaguntia', '400'], ['Permanent Marker', '400'], ['Anton', '400']];
const RANSOM_BG = ['#ece3d0', '#111111', '#b3121b', '#f2f0ea', '#6b3fa0', '#d8cfb8', '#1c1c1c'];
export function ransom(g, text, x, y, { size = 90, seed = 1, scale = 1, rot = 0, reveal = 1, maxWidth = 980 } = {}) {
  if (scale <= 0) return;
  const r = rng(seed);
  const letters = [...text];
  const specs = letters.map((ch) => {
    const [font, weight] = RANSOM_FONTS[Math.floor(r() * RANSOM_FONTS.length)];
    const bgi = Math.floor(r() * RANSOM_BG.length);
    const bg = RANSOM_BG[bgi];
    const dark = ['#111111', '#b3121b', '#6b3fa0', '#1c1c1c'].includes(bg);
    return { ch, font, weight, bg, fg: dark ? '#f2ede0' : '#111', s: size * (0.85 + r() * 0.35), rot: (r() - 0.5) * 0.28, dy: (r() - 0.5) * size * 0.18, seed: Math.floor(r() * 1e6) };
  });
  // layout into lines on spaces
  g.save();
  const measure = (s) => { g.font = `${s.weight} ${s.s}px "${s.font}"`; return g.measureText(s.ch).width + s.s * 0.32; };
  const words = [];
  let cur = [];
  specs.forEach((s) => { if (s.ch === ' ') { if (cur.length) words.push(cur); cur = []; } else cur.push(s); });
  if (cur.length) words.push(cur);
  const lines = [];
  let line = [], lw = 0;
  for (const wd of words) {
    const ww = wd.reduce((a, s) => a + measure(s), 0);
    if (line.length && lw + ww + size * 0.3 > maxWidth) { lines.push({ line, lw }); line = []; lw = 0; }
    if (line.length) lw += size * 0.3;
    line.push(wd); lw += ww;
  }
  if (line.length) lines.push({ line, lw });
  g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  const lh = size * 1.35;
  let n = 0;
  const total = specs.filter((s) => s.ch !== ' ').length;
  const shown = Math.ceil(total * reveal);
  lines.forEach(({ line: ln, lw: w }, li) => {
    let cx = -w / 2;
    const cy = (li - (lines.length - 1) / 2) * lh;
    ln.forEach((wd, wi) => {
      if (wi) cx += size * 0.3;
      wd.forEach((s) => {
        const sw = measure(s);
        if (n++ < shown) {
          g.save();
          g.translate(cx + sw / 2, cy + s.dy); g.rotate(s.rot);
          paper(g, 0, 0, sw, s.s * 1.15, { color: s.bg, seed: s.seed, rough: 3, shadow: true });
          g.font = `${s.weight} ${s.s}px "${s.font}"`;
          g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(s.ch, 0, s.s * 0.05);
          g.restore();
        }
        cx += sw;
      });
    });
  });
  g.restore();
}

// Rubber stamp with a distressed double border.
export function stamp(g, text, x, y, { size = 70, color = '#b3121b', rot = -0.12, scale = 1, seed = 5, font = 'Anton', alpha = 0.92 } = {}) {
  if (scale <= 0) return;
  const c = document.createElement('canvas');
  const tmp = c.getContext('2d');
  tmp.font = `400 ${size}px "${font}"`;
  const lines = String(text).split('\n');
  const tw = Math.max(...lines.map((l) => tmp.measureText(l).width));
  const w = tw + size * 0.9, h = size * 1.15 * lines.length + size * 0.55;
  c.width = Math.ceil(w + 20); c.height = Math.ceil(h + 20);
  const s = c.getContext('2d');
  s.translate(c.width / 2, c.height / 2);
  s.strokeStyle = s.fillStyle = color;
  s.lineWidth = size * 0.09;
  roundRect(s, -w / 2, -h / 2, w, h, size * 0.18); s.stroke();
  s.lineWidth = size * 0.035;
  roundRect(s, -w / 2 + size * 0.15, -h / 2 + size * 0.15, w - size * 0.3, h - size * 0.3, size * 0.12); s.stroke();
  s.font = `400 ${size}px "${font}"`;
  s.textAlign = 'center'; s.textBaseline = 'middle';
  lines.forEach((l, i) => s.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.04));
  // distress
  s.globalCompositeOperation = 'destination-out';
  const r = rng(seed);
  for (let i = 0; i < w * h / 90; i++) {
    s.globalAlpha = 0.3 + r() * 0.7;
    s.beginPath(); s.arc((r() - 0.5) * w, (r() - 0.5) * h, r() * size * 0.05 + 0.5, 0, Math.PI * 2); s.fill();
  }
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.drawImage(c, -c.width / 2, -c.height / 2);
  g.restore();
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Wobbly marker line through points (in local coords). `progress` draws it on.
export function marker(g, pts, { color = '#111', width = 8, seed = 1, wobble = 2.5, progress = 1, close = false } = {}) {
  if (progress <= 0 || pts.length < 2) return;
  const r = rng(seed);
  const p = pts.map(([x, y]) => [x + (r() - 0.5) * wobble * 2, y + (r() - 0.5) * wobble * 2]);
  if (close) p.push(p[0]);
  // resample by length for progress
  const seg = [];
  let L = 0;
  for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); seg.push(d); L += d; }
  const target = L * clamp01(progress);
  g.save();
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(...p[0]);
  let acc = 0;
  for (let i = 1; i < p.length; i++) {
    if (acc + seg[i - 1] >= target) {
      const f = (target - acc) / seg[i - 1];
      g.lineTo(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f);
      break;
    }
    g.lineTo(...p[i]); acc += seg[i - 1];
  }
  g.stroke();
  g.restore();
}

// Smooth closed/open shape from control points via Catmull-Rom, for marker().
export function spline(points, samples = 8, closed = false) {
  const out = [];
  const n = points.length;
  const get = (i) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let s = 0; s < samples; s++) {
      const t = s / samples, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(closed ? out[0] : points[n - 1]);
  return out;
}

export function arrow(g, x0, y0, x1, y1, opts = {}) {
  const { progress = 1 } = opts;
  marker(g, [[x0, y0], [(x0 + x1) / 2 + (y1 - y0) * 0.15, (y0 + y1) / 2 - (x1 - x0) * 0.15], [x1, y1]], { ...opts, wobble: 1.5 });
  if (progress >= 1) {
    const a = Math.atan2(y1 - y0, x1 - x0), L = (opts.width || 8) * 4;
    marker(g, [[x1 - Math.cos(a - 0.5) * L, y1 - Math.sin(a - 0.5) * L], [x1, y1], [x1 - Math.cos(a + 0.5) * L, y1 - Math.sin(a + 0.5) * L]], { ...opts, wobble: 1 });
  }
}

export function scribbleCircle(g, x, y, rx, ry, opts = {}) {
  const pts = [];
  for (let i = 0; i <= 44; i++) {
    const a = -1.2 + (i / 40) * Math.PI * 2.15;
    pts.push([x + Math.cos(a) * rx * (1 + i * 0.002), y + Math.sin(a) * ry * (1 + i * 0.003)]);
  }
  marker(g, pts, { wobble: 1.5, ...opts });
}

export function cross(g, x, y, s, opts = {}) {
  const p = opts.progress ?? 1;
  marker(g, [[x - s, y - s], [x + s, y + s]], { ...opts, progress: p * 2 });
  marker(g, [[x + s, y - s], [x - s, y + s]], { ...opts, seed: (opts.seed || 1) + 9, progress: p * 2 - 1 });
}

// Halftone dots over a region (photocopy look).
export function halftone(g, x, y, w, h, { color = 'rgba(0,0,0,0.18)', step = 14 } = {}) {
  g.save(); g.fillStyle = color;
  for (let yy = y; yy < y + h; yy += step) {
    for (let xx = x + ((yy / step) % 2) * step / 2; xx < x + w; xx += step) {
      g.beginPath(); g.arc(xx, yy, step * 0.22, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}
