// Technic-style building parts, procedural walnut and the workbench, in centimetres.
// Everything here is plain geometry + materials: the machines in episodes/ animate them.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const P = 0.8;          // hole pitch
export const BW = 0.72;        // beam width / thickness
const HOLE = 0.245;

// ---------- materials
const plastic = (color, o = {}) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.38, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35, ...o,
});
export const MAT = {
  gray: plastic('#a2a7aa'),
  dark: plastic('#55595d'),
  black: plastic('#1d1e20', { roughness: 0.45 }),
  red: plastic('#c41a10'),
  yellow: plastic('#f2c52a'),
  orange: plastic('#e8741c'),
  tan: plastic('#d7c08c'),
  blue: plastic('#1f5fb8'),
  steel: new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: 0.28 }),
  string: new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.9 }),
};

// ---------- deterministic noise
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash3 = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z, o = 4) => { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < o; i++) { a += amp * noise3(x * f, y * f, z * f); f *= 2.03; amp *= 0.5; } return a; };

// ---------- beams (studless liftarms): length along +x from hole 0, holes along z
function slot(shape, x0, x1, r, jag0, jag1, seed) {
  // outline of a rounded slot from x0 to x1; a broken end is jagged instead of round
  const R = rng(seed);
  if (jag1) {
    shape.moveTo(x0, -r); shape.lineTo(x1, -r);
    for (let i = 1; i < 6; i++) shape.lineTo(x1 + (R() - 0.5) * 0.28 + (i % 2 ? 0.12 : -0.1), -r + (2 * r * i) / 6);
    shape.lineTo(x1, r);
  } else {
    shape.moveTo(x0, -r); shape.lineTo(x1, -r); shape.absarc(x1, 0, r, -Math.PI / 2, Math.PI / 2, false);
  }
  if (jag0) {
    shape.lineTo(x0, r);
    for (let i = 5; i > 0; i--) shape.lineTo(x0 + (R() - 0.5) * 0.28 + (i % 2 ? -0.12 : 0.1), -r + (2 * r * i) / 6);
    shape.lineTo(x0, -r);
  } else {
    shape.lineTo(x0, r); shape.absarc(x0, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  }
}
const circle = (x, y, r, n = 24) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
const crossHole = (x, y, s = 1) => {
  const a = 0.24 * s, b = 0.09 * s, p = new THREE.Path();
  const pts = [[a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b], [-b, -a], [b, -a], [b, -b], [a, -b]];
  p.moveTo(x + pts[0][0], y + pts[0][1]); pts.slice(1).reverse().forEach(([u, v]) => p.lineTo(x + u, y + v)); return p;
};

export function beamGeometry(n, { from = 0, to = n - 1, jag0 = false, jag1 = false, seed = 7, cross = [] } = {}) {
  const s = new THREE.Shape();
  const x0 = from * P, x1 = to * P;
  slot(s, x0, x1, BW / 2, jag0, jag1, seed);
  for (let i = 0; i < n; i++) {
    const x = i * P;
    if (x < x0 - 0.01 || x > x1 + 0.01) continue;
    if ((jag0 && Math.abs(x - x0) < 0.3) || (jag1 && Math.abs(x - x1) < 0.3)) continue;
    s.holes.push(cross.includes(i) ? crossHole(x, 0) : circle(x, 0, HOLE));
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: BW - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 14 });
  g.translate(0, 0, -(BW - 0.06) / 2);
  g.computeVertexNormals();
  return g;
}
export function beam(n, mat = MAT.gray, o) { const m = new THREE.Mesh(beamGeometry(n, o), mat); m.castShadow = m.receiveShadow = true; return m; }

// ---------- gears (module 0.1 cm), in the xy plane, axle along z
export function gearGeometry(teeth, { thick = 0.72, holes = 0, m = 0.1 } = {}) {
  const rp = (m * teeth) / 2, ra = rp + m, rd = rp - 1.25 * m;
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [[rd, a - step * 0.5], [rd, a - step * 0.3], [rp, a - step * 0.24], [ra, a - step * 0.13], [ra, a + step * 0.13], [rp, a + step * 0.24], [rd, a + step * 0.3]];
    pts.forEach(([r, t], j) => (i === 0 && j === 0 ? s.moveTo(r * Math.cos(t), r * Math.sin(t)) : s.lineTo(r * Math.cos(t), r * Math.sin(t))));
  }
  s.closePath();
  s.holes.push(crossHole(0, 0));
  for (let i = 0; i < holes; i++) { const a = (i / holes) * Math.PI * 2; s.holes.push(circle(Math.cos(a) * rp * 0.55, Math.sin(a) * rp * 0.55, HOLE)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -(thick - 0.04) / 2);
  g.computeVertexNormals();
  return g;
}
export function gear(teeth, mat = MAT.gray, o) { const m = new THREE.Mesh(gearGeometry(teeth, o), mat); m.castShadow = m.receiveShadow = true; return m; }

// rack along +x, teeth on top (+y), extruded along z
export function rackGeometry(len, { m = 0.1, h = 0.6, thick = 0.72 } = {}) {
  const pitch = Math.PI * m, s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h);
  for (let x = len; x > pitch * 0.5; x -= pitch) {
    s.lineTo(x - pitch * 0.2, h); s.lineTo(x - pitch * 0.37, h + 2.25 * m); s.lineTo(x - pitch * 0.63, h + 2.25 * m); s.lineTo(x - pitch * 0.8, h);
  }
  s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1 });
  g.translate(0, -h, -(thick - 0.04) / 2);
  g.computeVertexNormals();
  return g;
}

// cross axle along +z, centred
export function axle(len, mat = MAT.black) {
  const s = new THREE.Shape(); const a = 0.235, b = 0.085;
  [[a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b], [-b, -a], [b, -a], [b, -b], [a, -b]].forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v)));
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1 });
  g.translate(0, 0, -len / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}
// friction pin head showing in a hole (axis along z)
export function pin(mat = MAT.black) {
  const g = new THREE.CylinderGeometry(0.235, 0.235, BW + 0.18, 18); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}

// threaded rod along +y from 0 to len (helical thread around a core)
export function threadedRod(len, { r = 0.32, pitch = 0.32, mat = MAT.steel } = {}) {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, len, 20), mat);
  core.position.y = len / 2; core.castShadow = true; grp.add(core);
  const turns = len / pitch, pts = [];
  for (let i = 0; i <= turns * 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r * 0.84, (i / 24) * pitch, Math.sin(a) * r * 0.84)); }
  const th = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length, r * 0.17, 5), mat);
  th.castShadow = true; grp.add(th);
  return grp;
}
// worm gear along +x, centred (meshes a module-0.1 gear at centre distance rp + 0.45)
export function worm(len = 1.8, mat = MAT.gray) {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, len, 24), mat); core.rotation.z = Math.PI / 2; core.castShadow = true; grp.add(core);
  const pitch = Math.PI * 0.1, pts = [], turns = (len - 0.2) / pitch;
  for (let i = 0; i <= turns * 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push(new THREE.Vector3(-len / 2 + 0.1 + (i / 28) * pitch, Math.cos(a) * 0.4, Math.sin(a) * 0.4)); }
  const th = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length, 0.1, 6), mat); th.castShadow = true; grp.add(th);
  return grp;
}

// motor block with output shaft along +z (shaft centre at origin)
export function motor() {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.4, 4.0, 4, 0.35), MAT.dark); body.position.set(0, 0, -2.4); body.castShadow = body.receiveShadow = true; grp.add(body);
  const face = new THREE.Mesh(new RoundedBoxGeometry(2.6, 2.0, 0.4, 3, 0.15), MAT.gray); face.position.set(0, 0, -0.35); face.castShadow = true; grp.add(face);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 24), MAT.orange); hub.rotation.x = Math.PI / 2; hub.position.z = -0.1; grp.add(hub);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const p = pin(MAT.black); p.scale.set(1, 1, 0.3); p.position.set(sx * 0.8, sy * 0.8, -0.18); grp.add(p); }
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.5, -4.4), new THREE.Vector3(0.6, -1.0, -5.6), new THREE.Vector3(2.5, -1.1, -6.5), new THREE.Vector3(5.5, -1.15, -7.0)]), 30, 0.12, 8), MAT.black);
  cable.castShadow = true; grp.add(cable);
  return grp;
}
// battery box with a green power LED
export function batteryBox() {
  const grp = new THREE.Group();
  const b = new THREE.Mesh(new RoundedBoxGeometry(5.6, 2.6, 4, 4, 0.3), MAT.dark); b.position.y = 1.3; b.castShadow = b.receiveShadow = true; grp.add(b);
  const top = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.3, 3, 2, 0.1), MAT.gray); top.position.y = 2.65; grp.add(top);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: '#4dff6a', emissive: '#3dff5a', emissiveIntensity: 3 }));
  led.position.set(1.6, 2.85, 0.8); grp.add(led);
  const sw = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.35, 0.6, 2, 0.1), MAT.orange); sw.position.set(-1.2, 2.9, 0); grp.add(sw);
  return grp;
}

// ---------- walnut: wrinkled shell, split into fragments; kernel inside
export function walnutGeometry({ rx = 1.62, ry = 1.5, rz = 1.55, seed = 3, seg = [150, 110] } = {}) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3(), base = new THREE.Color('#8b5a2e'), deep = new THREE.Color('#3e2512'), hi = new THREE.Color('#b98552');
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm(v.x * 2.6 + seed, v.y * 2.6, v.z * 2.6, 4);
    const ridge = 1 - Math.abs(2 * fbm(v.x * 3.4 + 11, v.y * 3.4 + seed, v.z * 3.4, 3) - 1);
    const seam = Math.exp(-((v.z / 0.07) ** 2)) * 0.07;            // the seam where the halves meet
    const tip = Math.max(0, v.x - 0.75) * 0.5;                     // a little point at one end
    const d = 1 + (ridge - 0.55) * 0.13 + (n - 0.5) * 0.08 + seam + tip;
    pos.setXYZ(i, v.x * rx * d, v.y * ry * d, v.z * rz * d);
    const c = base.clone().lerp(deep, Math.min(1, Math.max(0, (0.62 - ridge) * 2.2))).lerp(hi, Math.max(0, ridge - 0.82) * 2.5 + seam * 4);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
export const shellInside = new THREE.MeshStandardMaterial({ color: '#cfae7c', roughness: 0.95, side: THREE.BackSide });
export const kernelMat = new THREE.MeshStandardMaterial({ color: '#b8864a', roughness: 0.62 });

// split a (non-indexed) geometry into fragments by nearest of `n` seeded directions
export function fragments(geo, n, seed = 5) {
  const R = rng(seed), dirs = [];
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u); dirs.push(new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a))); }
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
  const buckets = dirs.map(() => ({ p: [], n: [], c: [] }));
  const a = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(a.fromBufferAttribute(pos, i + k)); c.normalize();
    // wobble the borders so the cracks are not straight
    c.x += (noise3(c.x * 5, c.y * 5, c.z * 5) - 0.5) * 0.5;
    let best = 0, bd = -2; dirs.forEach((d, j) => { const x = d.dot(c); if (x > bd) { bd = x; best = j; } });
    for (let k = 0; k < 3; k++) { buckets[best].p.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)); buckets[best].n.push(nor.getX(i + k), nor.getY(i + k), nor.getZ(i + k)); if (col) buckets[best].c.push(col.getX(i + k), col.getY(i + k), col.getZ(i + k)); }
  }
  return buckets.filter((b) => b.p.length).map((b) => {
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    f.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    if (b.c.length) f.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    f.computeBoundingBox();
    const ctr = f.boundingBox.getCenter(new THREE.Vector3());
    f.translate(-ctr.x, -ctr.y, -ctr.z);
    return { geo: f, center: ctr };
  });
}

export function walnut(seed = 3) {
  const grp = new THREE.Group();
  const geo = walnutGeometry({ seed });
  const whole = new THREE.Mesh(geo, shellMat); whole.castShadow = whole.receiveShadow = true; grp.add(whole);
  return { group: grp, whole, geo };
}
export function kernelGeometry(seed = 9) {
  const g = new THREE.SphereGeometry(1, 64, 48), pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = 1 - Math.abs(2 * fbm(v.x * 2.2 + seed, v.y * 4.5, v.z * 2.2, 3) - 1);
    const d = 0.86 + r * 0.16 - Math.exp(-((v.z / 0.12) ** 2)) * 0.12;
    pos.setXYZ(i, v.x * 1.25 * d, v.y * 1.12 * d, v.z * 1.2 * d);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- workbench
function woodTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d'), R = rng(21);
  const planks = 6, ph = c.height / planks;
  for (let p = 0; p < planks; p++) {
    const hue = 28 + R() * 6, l = 52 + R() * 8;
    g.fillStyle = `hsl(${hue} 42% ${l}%)`; g.fillRect(0, p * ph, c.width, ph);
    for (let i = 0; i < 140; i++) {
      const y = p * ph + R() * ph, amp = 2 + R() * 6, f = 0.002 + R() * 0.004;
      g.strokeStyle = `hsla(${hue - 4} 45% ${l - 12 - R() * 14}% / ${0.12 + R() * 0.25})`; g.lineWidth = 0.6 + R() * 2.2;
      g.beginPath(); for (let x = 0; x <= c.width; x += 16) g.lineTo(x, y + Math.sin(x * f + i) * amp + Math.sin(x * f * 3.1) * amp * 0.3); g.stroke();
    }
    g.fillStyle = 'rgba(40,22,10,0.55)'; g.fillRect(0, p * ph, c.width, 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function pegboardTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#b89a72'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 16; y < 1024; y += 32) for (let x = 16; x < 1024; x += 32) { g.fillStyle = '#3a2c1e'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3);
  return t;
}
export function workbench({ w = 76, d = 110, front = 50 } = {}) {
  const grp = new THREE.Group();
  const wood = woodTexture(); wood.repeat.set(1.2, 1.6); wood.rotation = Math.PI / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), [
    new THREE.MeshStandardMaterial({ color: '#6b4527', roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#6b4527', roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 }), new THREE.MeshStandardMaterial({ color: '#4a2f1a' }),
    new THREE.MeshStandardMaterial({ color: '#6b4527', roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#6b4527', roughness: 0.7 })]);
  top.position.set(0, -2, front - d / 2); top.receiveShadow = true; top.castShadow = true; grp.add(top);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#5a5048', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -78; floor.receiveShadow = true; grp.add(floor);
  const peg = new THREE.Mesh(new THREE.PlaneGeometry(260, 130), new THREE.MeshStandardMaterial({ map: pegboardTexture(), roughness: 0.85 }));
  peg.position.set(0, 50, front - d - 6); peg.receiveShadow = true; grp.add(peg);
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ color: '#6d665e', roughness: 0.95 }));
    wall.rotation.y = -sx * Math.PI / 2; wall.position.set(sx * 110, 20, front - d / 2); wall.receiveShadow = true; grp.add(wall);
  }
  return grp;
}
