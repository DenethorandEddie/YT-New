// 3D sets for the Shorts, all procedural (no scanned or copyrighted assets).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './collage.js';

function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}

function noiseFill(g, w, h, base, amp, seed) {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * amp;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

const concrete = () => canvasTex(512, 512, (g, w, h) => {
  noiseFill(g, w, h, '#2b2a2c', 26, 3);
  const r = rng(9);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`;
    g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 80, 10 + r() * 50, r() * 3, 0, Math.PI * 2); g.fill();
  }
}, { repeat: [6, 6] });

const bricks = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#1a1312'; g.fillRect(0, 0, w, h);
  const r = rng(4);
  const bh = 32, bw = 96;
  for (let y = 0; y < h; y += bh) {
    for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) {
      const v = 60 + r() * 40;
      g.fillStyle = `rgb(${v + 30},${v * 0.55},${v * 0.45})`;
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    }
  }
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 30; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
}, { repeat: [8, 3] });

const hazard = () => canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#e0b300'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#111';
  for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 24 - h, h); g.lineTo(x - h, h); g.fill(); }
}, { repeat: [2, 1] });

const grille = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#2a2622'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(190,170,140,0.35)'; g.lineWidth = 2;
  for (let i = -w; i < w * 2; i += 8) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
    g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke();
  }
}, { repeat: [3, 3] });

const tolex = () => canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, '#151515', 22, 12), { repeat: [2, 2] });

const wood = (base = '#5a3418') => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(21);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`; g.lineWidth = 1 + r() * 3;
    const y = r() * h;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6);
    g.stroke();
  }
});

// Record with fine grooves and a hand-made label.
const recordTex = (labelText, sub) => canvasTex(1024, 1024, (g, w, h) => {
  const cx = w / 2, cy = h / 2;
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, w, h);
  for (let r = 175; r < 505; r += 2.2) {
    g.strokeStyle = `rgba(255,255,255,${0.03 + (Math.sin(r * 0.9) + 1) * 0.02})`;
    g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  }
  [250, 330, 410].forEach((r) => { g.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); });
  g.fillStyle = '#c9a227'; g.beginPath(); g.arc(cx, cy, 170, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7a1414'; g.beginPath(); g.arc(cx, cy, 150, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2e6c8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '400 40px "Special Elite"'; g.fillText(labelText, cx, cy - 70);
  g.font = '400 28px "Special Elite"'; g.fillText(sub, cx, cy + 75);
  g.fillStyle = '#ddd'; g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
});

const std = (o) => new THREE.MeshStandardMaterial(o);

// ---------------------------------------------------------------- factory
export function buildFactory() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), std({ map: concrete(), roughness: 0.85, metalness: 0.05, color: '#8a8890' }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const wallMat = std({ map: bricks(), roughness: 0.95, color: '#a08a88' });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), wallMat); back.position.set(0, 6, -9); g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), wallMat); side.position.set(-7, 6, 0); side.rotation.y = Math.PI / 2; g.add(side);
  // tall arched windows with cold purple moonlight
  const glass = std({ color: '#000', emissive: '#7a6cff', emissiveIntensity: 1.6, roughness: 1 });
  const frameM = std({ color: '#111', roughness: 0.6, metalness: 0.4 });
  for (let i = -3; i <= 3; i++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.6), glass);
    win.position.set(i * 3.4, 6.2, -8.97); g.add(win);
    for (let k = -1; k <= 1; k++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, 0.05), frameM); bar.position.set(i * 3.4 + k * 0.53, 6.2, -8.94); g.add(bar);
    }
    for (let k = -1; k <= 2; k++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.05), frameM); bar.position.set(i * 3.4, 4.4 + k * 1.2, -8.94); g.add(bar);
    }
  }
  const moon = new THREE.DirectionalLight('#8f86ff', 1.4); moon.position.set(-2, 8, -6); g.add(moon);
  g.add(new THREE.HemisphereLight('#2a2440', '#0a0808', 0.35));

  // the press
  const paint = std({ color: '#3b4a3f', roughness: 0.55, metalness: 0.5 });
  const steel = std({ color: '#888', roughness: 0.35, metalness: 0.9 });
  const press = new THREE.Group();
  const col = (x) => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.5, 3.4, 0.6, 3, 0.05), paint); m.position.set(x, 1.7, 0); press.add(m); };
  col(-1.05); col(1.05);
  const crown = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.7, 0.9, 3, 0.06), paint); crown.position.y = 3.55; press.add(crown);
  const bed = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.9, 1.1, 3, 0.05), paint); bed.position.y = 0.45; press.add(bed);
  const die = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.8), steel); die.position.y = 0.96; press.add(die);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.015, 0.7), std({ color: '#bbb', roughness: 0.25, metalness: 1 })); sheet.position.y = 1.03; press.add(sheet);
  const ram = new THREE.Group();
  const ramBody = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.8, 0.8, 3, 0.04), paint); ram.add(ramBody);
  const stripes = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 0.82), std({ map: hazard(), roughness: 0.6 })); stripes.position.y = -0.33; ram.add(stripes);
  const punch = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.6), steel); punch.position.y = -0.48; ram.add(punch);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4), steel); rod.position.y = 1.0; ram.add(rod);
  press.add(ram);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), std({ color: '#300', emissive: '#ff1a1a', emissiveIntensity: 0 }));
  lamp.position.set(1.05, 3.6, 0.36); press.add(lamp);
  const lampLight = new THREE.PointLight('#ff2020', 0, 6, 2); lampLight.position.set(1.05, 3.6, 0.6); press.add(lampLight);
  g.add(press);

  // hanging work lamps
  const shadeM = std({ color: '#1d1d1d', roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide });
  const bulbM = std({ color: '#fff', emissive: '#ffb060', emissiveIntensity: 4 });
  [[-0.2, 5.2, 1.1], [3.6, 5.4, -2.5], [-4, 5.4, -3]].forEach(([x, y, z], i) => {
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.4, 24, 1, true), shadeM); shade.position.set(x, y, z); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), bulbM); bulb.position.set(x, y - 0.18, z); g.add(bulb);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 4), shadeM); cord.position.set(x, y + 2.1, z); g.add(cord);
    const pl = new THREE.SpotLight('#ffb070', i === 0 ? 70 : 30, 14, 0.9, 0.6, 1.6);
    pl.position.set(x, y - 0.2, z); pl.target.position.set(x, 0, z); g.add(pl, pl.target);
  });
  // other machine silhouettes
  const darkM = std({ color: '#222826', roughness: 0.7, metalness: 0.4 });
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.8 + r() * 1.6, 0.8 + r() * 2.2, 0.8 + r() * 1.2, 2, 0.05), darkM);
    m.position.set((r() - 0.5) * 12, 0, -3 - r() * 5); m.position.y = m.geometry.parameters.height / 2; g.add(m);
  }
  // sparks
  const N = 240;
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: '#ffb347', size: 0.05, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  g.add(sparks);
  const sv = []; const sr = rng(77);
  for (let i = 0; i < N; i++) sv.push([(sr() - 0.5) * 6, sr() * 4 + 1, (sr() - 0.2) * 5, sr() * 0.25]);
  // dust
  const D = 500;
  const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#b9b0ff', size: 0.02, transparent: true, opacity: 0.5, depthWrite: false }));
  const dp = new Float32Array(D * 3); const dr = rng(31);
  for (let i = 0; i < D; i++) { dp[i * 3] = (dr() - 0.5) * 12; dp[i * 3 + 1] = dr() * 6; dp[i * 3 + 2] = (dr() - 0.5) * 10; }
  dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  g.add(dust);

  return {
    group: g,
    fog: ['#0d0a14', 0.075],
    // slamT: moment the ram hits
    update(t, slamT) {
      const down = 1.6, up = 2.65;
      let y;
      if (t < slamT - 0.12) y = up + Math.sin(t * 1.3) * 0.02;
      else if (t < slamT) y = up + (down - up) * ((t - (slamT - 0.12)) / 0.12) ** 2;
      else y = down + Math.max(0, Math.sin((t - slamT) * 18) * 0.06 * Math.exp(-(t - slamT) * 6));
      ram.position.y = y;
      const on = t > slamT ? (Math.floor((t - slamT) * 2.5) % 2 === 0 ? 1 : 0.15) : 0;
      lamp.material.emissiveIntensity = on * 6; lampLight.intensity = on * 9;
      const pos = sparkGeo.attributes.position.array;
      const age = t - slamT;
      for (let i = 0; i < N; i++) {
        const [vx, vy, vz, delay] = sv[i];
        const a = age - delay * 0.3;
        if (a < 0 || a > 1.4) { pos[i * 3 + 1] = -10; continue; }
        pos[i * 3] = vx * a; pos[i * 3 + 1] = 1.05 + vy * a - 4.9 * a * a; pos[i * 3 + 2] = 0.3 + vz * a;
        if (pos[i * 3 + 1] < 0.01) pos[i * 3 + 1] = 0.01;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      dust.rotation.y = t * 0.02; dust.position.y = Math.sin(t * 0.3) * 0.1;
    },
  };
}

// ---------------------------------------------------------------- turntable
export function buildTurntable() {
  const g = new THREE.Group();
  const table = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), std({ map: wood('#3a2212'), roughness: 0.6, color: '#9a8070' }));
  table.rotation.x = -Math.PI / 2; g.add(table);
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.5, 3.6, 4, 0.08), std({ map: wood('#6b3d1c'), roughness: 0.4 }));
  plinth.position.y = 0.25; g.add(plinth);
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.12, 96), std({ color: '#999', metalness: 0.9, roughness: 0.3 }));
  platter.position.set(-0.4, 0.56, 0); g.add(platter);
  const rec = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.02, 128), [
    std({ color: '#0a0a0a', roughness: 0.3 }), std({ map: recordTex('DJANGO REINHARDT', 'jazz · 78 rpm'), roughness: 0.25, metalness: 0.2 }), std({ color: '#0a0a0a' }),
  ]);
  rec.position.set(-0.4, 0.63, 0); g.add(rec);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15), std({ color: '#ccc', metalness: 1, roughness: 0.2 })); spindle.position.set(-0.4, 0.7, 0); g.add(spindle);
  // tonearm
  const arm = new THREE.Group(); arm.position.set(1.6, 0.75, -1.1); g.add(arm);
  const chrome = std({ color: '#ddd', metalness: 1, roughness: 0.15 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.25, 32), chrome); base.position.y = -0.12; arm.add(base);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 12), chrome); tube.rotation.z = Math.PI / 2; tube.position.x = -1.05; tube.position.y = 0.06; arm.add(tube);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.16), std({ color: '#222', metalness: 0.5, roughness: 0.4 })); head.position.set(-2.1, 0.03, 0); arm.add(head);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 24), chrome); cw.rotation.z = Math.PI / 2; cw.position.x = 0.25; cw.position.y = 0.06; arm.add(cw);
  // lights
  const key = new THREE.SpotLight('#ffc27a', 120, 14, 0.6, 0.7, 1.5); key.position.set(-2, 5, 2.5); key.target.position.set(-0.4, 0.6, 0); g.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8a5cff', 1.6); rim.position.set(3, 2, -4); g.add(rim);
  g.add(new THREE.HemisphereLight('#30203a', '#000', 0.3));
  return {
    group: g,
    fog: ['#08060c', 0.06],
    update(t, t0) {
      rec.rotation.y = -(t - t0) * 3.49; platter.rotation.y = rec.rotation.y;
      const swing = Math.min(1, Math.max(0, (t - t0) / 1.0));
      arm.rotation.y = -0.35 * (1 - (1 - swing) ** 3) - 0.18;
      arm.rotation.z = swing < 0.8 ? 0.05 : 0.05 * (1 - (swing - 0.8) / 0.2);
    },
  };
}

// ---------------------------------------------------------------- headstock
export function buildHeadstock() {
  const g = new THREE.Group();
  // neck along -x, headstock at origin
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.42); shape.lineTo(1.9, -0.6); shape.quadraticCurveTo(2.25, -0.55, 2.3, -0.25);
  shape.lineTo(2.15, 0); shape.lineTo(2.3, 0.25); shape.quadraticCurveTo(2.25, 0.55, 1.9, 0.6); shape.lineTo(0, 0.42); shape.lineTo(0, -0.42);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 24 }),
    std({ color: '#3a0a10', roughness: 0.25, metalness: 0.1 }));
  body.rotation.x = -Math.PI / 2; g.add(body);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(6, 0.16, 0.8), std({ map: wood('#2a160a'), roughness: 0.5 }));
  neck.position.set(-3, -0.08, 0); g.add(neck);
  const nut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.82), std({ color: '#efe6d0', roughness: 0.4 })); nut.position.set(0, 0.07, 0); g.add(nut);
  for (let f = 1; f < 6; f++) {
    const fret = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.8), std({ color: '#ccc', metalness: 1, roughness: 0.2 }));
    fret.position.set(-f * 0.95, 0.02, 0); g.add(fret);
  }
  const chrome = std({ color: '#b0b0b0', metalness: 1, roughness: 0.3 });
  const keyM = std({ color: '#b8ad94', roughness: 0.7 });
  const pegs = [];
  const strMat = std({ color: '#8c8c8c', metalness: 0.9, roughness: 0.45 });
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const k = i % 3;
    const px = 0.6 + k * 0.55, pz = side * 0.36;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 16), chrome); post.position.set(px, 0.2, pz); g.add(post);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 12), chrome); shaft.rotation.x = Math.PI / 2; shaft.position.set(px, 0.07, pz + side * 0.32); g.add(shaft);
    const knob = new THREE.Group(); knob.position.set(px, 0.07, pz + side * 0.55);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 24), keyM); btn.scale.set(1, 1, 0.55); btn.rotation.x = Math.PI / 2; knob.add(btn);
    g.add(knob); pegs.push(knob);
    // string from post to beyond the nut
    const z0 = (i - 2.5) * 0.13;
    const pts = [new THREE.Vector3(-6, 0.1, z0), new THREE.Vector3(0, 0.1, z0), new THREE.Vector3(px, 0.25, pz)];
    for (let s = 0; s < 2; s++) {
      const a = pts[s], b = pts[s + 1];
      const len = a.distanceTo(b);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006 + i * 0.002, 0.006 + i * 0.002, len, 6), strMat);
      str.position.copy(a).add(b).multiplyScalar(0.5);
      str.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      g.add(str);
    }
  }
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), std({ color: '#140a1c', roughness: 1 })); bg.position.y = -1.2; bg.rotation.x = -Math.PI / 2; g.add(bg);
  const key = new THREE.SpotLight('#ffd2a0', 22, 12, 0.55, 0.8, 1.4); key.position.set(1, 4, 2); key.target.position.set(0.8, 0, 0); g.add(key, key.target);
  const rim = new THREE.PointLight('#9b5cff', 14, 8, 2); rim.position.set(2.5, 1, -2); g.add(rim);
  g.add(new THREE.HemisphereLight('#2a1838', '#000', 0.4));
  return {
    group: g,
    fog: ['#0c0612', 0.05],
    update(t, turnFrom, turnTo) {
      const f = Math.min(1, Math.max(0, (t - turnFrom) / (turnTo - turnFrom)));
      pegs.forEach((p, i) => { p.rotation.z = f * Math.PI * 4 * (i < 3 ? 1 : -1); });
    },
  };
}

// ---------------------------------------------------------------- stage
export function buildStage() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), std({ color: '#0b0b0d', roughness: 0.25, metalness: 0.3 }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), std({ color: '#050507', roughness: 1 })); back.position.set(0, 7, -5); g.add(back);
  const tol = std({ map: tolex(), roughness: 0.7 });
  const gr = std({ map: grille(), roughness: 0.9 });
  const piping = std({ color: '#ddd', roughness: 0.4 });
  const amps = new THREE.Group();
  for (let col = -3; col <= 3; col++) {
    for (let row = 0; row < 2; row++) {
      const cab = new THREE.Group();
      const box = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 0.8, 3, 0.05), tol); cab.add(box);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.32), gr); front.position.z = 0.405; cab.add(front);
      const pipe = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.36, 0.01), piping); pipe.position.z = 0.4; pipe.scale.set(1, 1, 1); cab.add(pipe);
      pipe.position.z = 0.398;
      cab.position.set(col * 1.56, 0.75 + row * 1.52, -3.4);
      amps.add(cab);
    }
    const head = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.62, 0.7, 3, 0.04), tol); head.position.set(col * 1.56, 3.4, -3.4); amps.add(head);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.3), std({ color: '#b08d3c', metalness: 0.8, roughness: 0.3 })); panel.position.set(col * 1.56, 3.4, -3.04); amps.add(panel);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std({ color: '#300', emissive: '#ff2a2a', emissiveIntensity: 5 })); led.position.set(col * 1.56 + 0.55, 3.4, -3.02); amps.add(led);
  }
  g.add(amps);
  // guitar on a stand: a simple double-horned silhouette
  const sh = new THREE.Shape();
  sh.moveTo(0, -1.1);
  sh.bezierCurveTo(0.75, -1.1, 0.85, -0.5, 0.6, -0.15);
  sh.bezierCurveTo(0.75, 0.1, 0.8, 0.5, 0.55, 0.75);
  sh.bezierCurveTo(0.45, 0.45, 0.25, 0.35, 0.12, 0.4);
  sh.lineTo(-0.12, 0.4);
  sh.bezierCurveTo(-0.25, 0.35, -0.45, 0.45, -0.55, 0.75);
  sh.bezierCurveTo(-0.8, 0.5, -0.75, 0.1, -0.6, -0.15);
  sh.bezierCurveTo(-0.85, -0.5, -0.75, -1.1, 0, -1.1);
  const guitar = new THREE.Group();
  const gb = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 32 }),
    std({ color: '#5a0a10', roughness: 0.15, metalness: 0.1 }));
  guitar.add(gb);
  const gn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.08), std({ map: wood('#2a160a'), roughness: 0.5 })); gn.position.set(0, 1.3, 0.1); guitar.add(gn);
  const hs = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.06), std({ color: '#0c0c0c', roughness: 0.2 })); hs.position.set(0, 2.45, 0.08); hs.rotation.x = -0.2; guitar.add(hs);
  const pg = new THREE.Mesh(new THREE.ShapeGeometry(sh), std({ color: '#111', roughness: 0.3 })); pg.scale.set(0.45, 0.45, 1); pg.position.set(0.08, -0.35, 0.16); guitar.add(pg);
  guitar.position.set(1.6, 1.2, -1.4); guitar.rotation.set(-0.12, -0.35, 0.05); g.add(guitar);
  // mic stand
  const metal = std({ color: '#222', metalness: 0.8, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7), metal); pole.position.set(-0.6, 0.85, 0); g.add(pole);
  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.04, 24), metal); micBase.position.set(-0.6, 0.02, 0); g.add(micBase);
  const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 4, 12), std({ color: '#999', metalness: 0.9, roughness: 0.4 })); mic.position.set(-0.6, 1.78, 0.05); mic.rotation.x = 1.2; g.add(mic);
  // lights and beams
  const beams = [];
  const beamMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const colors = ['#8a3cff', '#ff1f3d', '#8a3cff', '#ff1f3d', '#8a3cff'];
  colors.forEach((c, i) => {
    const x = (i - 2) * 2.4;
    const spot = new THREE.SpotLight(c, 160, 16, 0.32, 0.6, 1.3); spot.position.set(x, 7.5, 1.5); spot.target.position.set(x * 0.4, 0, -2); g.add(spot, spot.target);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 8, 32, 1, true), beamMat(c)); cone.position.set(x, 3.5, 0); g.add(cone);
    beams.push({ spot, cone, x, phase: i * 1.3 });
  });
  g.add(new THREE.HemisphereLight('#1a1030', '#000', 0.25));
  const fogPlanes = [];
  const smokeTex = canvasTex(256, 256, (c, w, h) => {
    const grd = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
  }, { srgb: false });
  const sr = rng(13);
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: smokeTex, color: '#6a50a0', transparent: true, opacity: 0.18, depthWrite: false }));
    p.position.set((sr() - 0.5) * 12, 0.4 + sr() * 1.4, -3 + sr() * 4); g.add(p); fogPlanes.push([p, sr() * 10, p.position.x]);
  }
  return {
    group: g,
    fog: ['#07040c', 0.05],
    update(t, hits = []) {
      let pulse = 0;
      for (const h of hits) if (t >= h) pulse = Math.max(pulse, Math.exp(-(t - h) * 5));
      beams.forEach(({ spot, cone, x, phase }) => {
        const sw = Math.sin(t * 0.9 + phase) * 0.35;
        cone.rotation.z = sw; cone.position.x = x + Math.sin(sw) * 4;
        cone.position.y = 7.5 - Math.cos(sw) * 4;
        spot.target.position.x = x - Math.sin(sw) * 7;
        cone.material.opacity = 0.06 + pulse * 0.12;
        spot.intensity = 120 + pulse * 260;
      });
      fogPlanes.forEach(([p, ph, x0]) => { p.position.x = x0 + Math.sin(t * 0.2 + ph) * 0.8; p.lookAt(p.position.x, p.position.y, 10); });
    },
  };
}
