// Procedural textures drawn on canvases: no external image assets needed
// for the room itself, so every material is license-free.
import * as THREE from 'three';

let maxAniso = 8;
export function setMaxAnisotropy(v) { maxAniso = v; }

// Small seeded PRNG so every render of an episode looks identical.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { srgb = true, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = maxAniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return `#${c.getHexString()}`;
}

// Oak plank floor: staggered planks, per-plank tint, grain streaks, bevel gaps.
// Returns { map, roughnessMap } covering `widthM` x `lengthM` meters per tile.
export function plankFloor({ seed = 7, base = '#8a6240' } = {}) {
  const W = 2048, H = 2048;
  const [c, g] = canvas(W, H);
  const [rc, rg] = canvas(W, H);
  const r = rng(seed);
  const planks = 12; // planks across the tile
  const pw = W / planks;
  rg.fillStyle = '#9a9a9a'; rg.fillRect(0, 0, W, H);
  for (let i = 0; i < planks; i++) {
    let y = -r() * H;
    while (y < H) {
      const len = H * (0.35 + r() * 0.45);
      const tint = 0.78 + r() * 0.4;
      const x = i * pw;
      g.fillStyle = shade(base, tint);
      g.fillRect(x, y, pw, len);
      // grain streaks
      for (let k = 0; k < 40; k++) {
        const gx = x + r() * pw;
        g.strokeStyle = `rgba(${r() < 0.5 ? '40,22,10' : '255,230,190'},${0.04 + r() * 0.08})`;
        g.lineWidth = 0.6 + r() * 2.2;
        g.beginPath();
        g.moveTo(gx, y);
        let cx = gx;
        for (let s = 0; s <= len; s += 40) {
          cx += (r() - 0.5) * 3;
          g.lineTo(Math.min(x + pw, Math.max(x, cx)), y + s);
        }
        g.stroke();
      }
      // occasional knot
      if (r() < 0.15) {
        const kx = x + pw * (0.25 + r() * 0.5), ky = y + len * r();
        const grd = g.createRadialGradient(kx, ky, 1, kx, ky, 12 + r() * 10);
        grd.addColorStop(0, 'rgba(45,25,12,0.7)');
        grd.addColorStop(1, 'rgba(45,25,12,0)');
        g.fillStyle = grd;
        g.beginPath(); g.ellipse(kx, ky, 10, 22, 0, 0, Math.PI * 2); g.fill();
      }
      // roughness variation per plank
      const rv = 120 + Math.floor(r() * 50);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x, y, pw, len);
      // end joint
      g.fillStyle = 'rgba(20,10,4,0.85)';
      g.fillRect(x, y + len - 2, pw, 3);
      rg.fillStyle = '#ffffff'; rg.fillRect(x, y + len - 2, pw, 3);
      y += len;
    }
    // side gap
    g.fillStyle = 'rgba(20,10,4,0.9)';
    g.fillRect(i * pw - 1.5, 0, 3, H);
    rg.fillStyle = '#ffffff'; rg.fillRect(i * pw - 1.5, 0, 3, H);
  }
  // soft scuffs / polish variation
  for (let k = 0; k < 300; k++) {
    const x = r() * W, y = r() * H, rad = 20 + r() * 120;
    const grd = rg.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.5;
    grd.addColorStop(0, dark ? 'rgba(60,60,60,0.12)' : 'rgba(255,255,255,0.10)');
    grd.addColorStop(1, 'rgba(128,128,128,0)');
    rg.fillStyle = grd; rg.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return { map: tex(c), roughnessMap: tex(rc, { srgb: false }) };
}

// Subtle plaster / paint texture used as color + roughness for walls.
export function plaster(hex, seed = 3) {
  const S = 1024;
  const [c, g] = canvas(S, S);
  const r = rng(seed);
  g.fillStyle = hex; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 14000; k++) {
    const x = r() * S, y = r() * S, rad = 1 + r() * 4;
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.05})` : `rgba(255,255,255,${r() * 0.025})`;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  return tex(c, { repeat: [1, 1] });
}

// Dark walnut used for wainscot, benches, the TV cabinet and the pedestal.
export function walnut(seed = 11, base = '#4a2c1a') {
  const W = 1024, H = 1024;
  const [c, g] = canvas(W, H);
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 260; k++) {
    let y = r() * H;
    g.strokeStyle = r() < 0.6 ? `rgba(20,8,2,${0.08 + r() * 0.18})` : `rgba(160,100,60,${0.05 + r() * 0.1})`;
    g.lineWidth = 0.5 + r() * 3;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= W; x += 32) {
      y += (r() - 0.5) * 4 + Math.sin(x * 0.01 + k) * 0.6;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return tex(c, { repeat: [1, 1] });
}

function wrapText(g, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// Museum wall label ("tombstone"): title, date, caption, credit.
export function plaqueTexture({ title, date, caption, credit }, accent = '#c9a45c') {
  const W = 1000, H = 720;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#f4efe4'; g.fillRect(0, 0, W, H);
  // paper fibres
  const r = rng(title.length * 31 + 5);
  for (let k = 0; k < 2500; k++) {
    g.fillStyle = `rgba(120,100,70,${r() * 0.05})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1);
  }
  const pad = 70;
  g.fillStyle = accent;
  g.fillRect(pad, pad, 90, 6);
  g.fillStyle = '#7a5f2c';
  g.font = '600 34px Inter';
  g.letterSpacing = '4px';
  g.fillText(date.toUpperCase(), pad, pad + 60);
  g.letterSpacing = '0px';
  g.fillStyle = '#1c1a17';
  g.font = '700 74px "Playfair Display"';
  let y = pad + 150;
  for (const l of wrapText(g, title, W - pad * 2)) { g.fillText(l, pad, y); y += 80; }
  g.font = '400 38px Inter';
  g.fillStyle = '#34302a';
  y += 10;
  for (const l of wrapText(g, caption, W - pad * 2)) { g.fillText(l, pad, y); y += 52; }
  g.font = '400 24px Inter';
  g.fillStyle = '#7d766b';
  g.fillText(credit, pad, H - pad + 10);
  const t = tex(c);
  return t;
}

// Big title lettering for the end wall, drawn as an alpha texture.
export function titleTexture({ title, gallery, subtitle }, accent = '#c9a45c') {
  const W = 2048, H = 1024;
  const [c, g] = canvas(W, H);
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center';
  g.fillStyle = '#e9e2d0';
  g.font = '600 46px Inter';
  g.letterSpacing = '18px';
  g.fillText(gallery.toUpperCase(), W / 2, 230);
  // gold title with a slight engraved shadow
  g.letterSpacing = '6px';
  g.font = '700 250px "Playfair Display"';
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillText(title, W / 2 + 6, 540 + 8);
  const grd = g.createLinearGradient(0, 330, 0, 560);
  grd.addColorStop(0, '#f3dc9c');
  grd.addColorStop(0.5, accent);
  grd.addColorStop(1, '#8d6a2c');
  g.fillStyle = grd;
  g.fillText(title, W / 2, 540);
  g.fillStyle = accent;
  g.fillRect(W / 2 - 160, 620, 320, 5);
  g.fillStyle = '#e9e2d0';
  g.letterSpacing = '2px';
  g.font = 'italic 400 92px "Playfair Display"';
  g.fillText(subtitle, W / 2, 770);
  return tex(c);
}
