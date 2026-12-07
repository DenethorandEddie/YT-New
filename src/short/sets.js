// Extra 3D sets for the linocut Shorts. Lit for relief printing: one strong key, hard
// back-light, deep blacks, so silhouettes read as ink and light reads as carved lines.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './collage.js';
import { makeFigure, makeHand, makeGuitar } from './cutouts.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });

function cookie(draw, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const windowCookie = () => cookie((g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff';
  const m = 30, b = 8;
  const cw = (w - 2 * m - b) / 2, ch = (h - 2 * m - 2 * b) / 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.fillRect(m + i * (cw + b), m + j * (ch + b), cw, ch);
});
const smokeTex = () => cookie((g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,255,255,0.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
});

// ---------------------------------------------------------------- Birmingham at night
export function buildTown() {
  const g = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.55,0.52,0.6), vec3(0.08,0.07,0.1), smoothstep(0.0, 0.5, h)); gl_FragColor = vec4(c, 1.0); }',
  }));
  g.add(sky);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  moon.position.set(-6, 14, -45); g.add(moon);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std({ color: '#111' })); ground.rotation.x = -Math.PI / 2; g.add(ground);
  const dark = std({ color: '#141414' });
  const r = rng(17);
  // terraced rows with chimney pots
  for (let row = 0; row < 5; row++) {
    const z = -4 - row * 7;
    for (let i = -12; i < 12; i++) {
      const w = 2.2, h = 3 + (row % 2) * 0.3;
      const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), dark); house.position.set(i * w, h / 2, z); g.add(house);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.7, w, 3, 1), dark); roof.rotation.z = Math.PI / 2; roof.rotation.y = 0; roof.position.set(i * w, h + 0.55, z); roof.scale.set(1, 1, 1.0); g.add(roof);
      if (i % 2 === 0) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.5), dark); ch.position.set(i * w + 0.6, h + 1.3, z); g.add(ch);
      }
      if (r() < 0.18) { // a lit window
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }));
        win.position.set(i * w + (r() - 0.5), h * 0.55, z + 1.51); g.add(win);
      }
    }
  }
  // factory: sawtooth roof and two tall stacks
  const fx = 8, fz = -30;
  for (let k = 0; k < 7; k++) {
    const saw = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.2, 14, 3, 1), dark);
    saw.rotation.z = Math.PI / 2; saw.rotation.x = 0.0; saw.position.set(fx, 6.5, fz + k * 2.6); g.add(saw);
  }
  const fac = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 18), dark); fac.position.set(fx, 3, fz + 7); g.add(fac);
  const stacks = [];
  [[fx - 4, fz - 2, 22], [fx + 3, fz - 4, 26]].forEach(([x, z, h]) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, h, 16), dark); s.position.set(x, h / 2, z); g.add(s); stacks.push([x, h, z]);
  });
  const smoke = [];
  const st = smokeTex();
  stacks.forEach(([x, h, z], si) => {
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: st, color: '#9a95a8', transparent: true, opacity: 0.35, depthWrite: false }));
      g.add(p); smoke.push({ p, x, h, z, k: i / 14 + si * 0.37 });
    }
  });
  const key = new THREE.DirectionalLight('#cfd0ff', 0.6); key.position.set(-6, 14, -45); g.add(key);
  g.add(new THREE.HemisphereLight('#3a3848', '#000', 0.3));
  return {
    group: g, fog: ['#3a3640', 0.018],
    update(t) {
      smoke.forEach(({ p, x, h, z, k }) => {
        const a = (t * 0.06 + k) % 1;
        p.position.set(x + a * 9 + Math.sin(a * 6 + k * 9) * 0.6, h + a * 12, z);
        p.scale.setScalar(0.6 + a * 2.5);
        p.material.opacity = 0.45 * Math.sin(a * Math.PI);
        p.lookAt(p.position.x, p.position.y, p.position.z + 10);
      });
    },
  };
}

// ---------------------------------------------------------------- a dark room: window light on a wall
export function buildRoom({ withGuitar = true } = {}) {
  const g = new THREE.Group();
  const wallM = std({ color: '#9a9088', roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), std({ color: '#3a2a20' })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), wallM); back.position.set(0, 5, -2); g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), wallM); side.position.set(-3, 5, 0); side.rotation.y = Math.PI / 2; g.add(side);
  const sun = new THREE.SpotLight('#ffe2b8', 260, 30, 0.35, 0.15, 1.2);
  sun.map = windowCookie(); sun.position.set(6, 6, 6); sun.target.position.set(-0.6, 1.2, -2); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight('#262030', '#000', 0.25));
  let guitar = null;
  if (withGuitar) {
    guitar = makeGuitar('horns', '#6e0c12'); guitar.scale.setScalar(0.62);
    guitar.position.set(-1.6, 0.68, -1.75); guitar.rotation.set(0, 0.3, 0.18); g.add(guitar);
    const amp = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.9, 0.6, 3, 0.04), std({ color: '#151515' })); amp.position.set(-0.2, 0.45, -1.6); g.add(amp);
    const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), std({ color: '#5a5048' })); grille.position.set(-0.2, 0.45, -1.29); g.add(grille);
  }
  return {
    group: g, fog: ['#0a0808', 0.02], sun,
    update(t, dim = 1) { sun.intensity = 260 * dim; },
  };
}

// ---------------------------------------------------------------- shadow on the wall: a jazz guitarist + fire
export function buildShadowWall() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), std({ color: '#c8b8a0', roughness: 1 })); wall.position.set(0, 4, -3); wall.receiveShadow = true; g.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), std({ color: '#201814' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const fig = makeFigure({ hair: 'slick', moustache: 'pencil', guitar: { kind: 'single', color: '#2a1a10' } });
  fig.group.position.set(0.4, 2.98, -0.5); fig.group.scale.setScalar(0.5);
  // only his shadow is printed: invisible to the camera, still casts onto the wall
  fig.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); o.material.colorWrite = false; o.material.depthWrite = false; o.userData.shadowOnly = true; } });
  g.add(fig.group);
  const lamp = new THREE.SpotLight('#ffe6c0', 340, 30, 0.5, 0.3, 1.0);
  lamp.position.set(-0.5, 2.6, 6); lamp.target.position.set(0, 2.2, -3); lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0005; g.add(lamp, lamp.target);
  const fire = new THREE.PointLight('#ff2a10', 0, 12, 1.4); fire.position.set(1.2, 0.3, 0.5); g.add(fire);
  g.add(new THREE.HemisphereLight('#20141a', '#000', 0.2));
  return {
    group: g, fog: ['#000', 0.0], shadows: true,
    update(t, fireFrom) {
      fig.pose(t, { strum: 1 });
      const f = t > fireFrom ? Math.min(1, (t - fireFrom) / 0.4) : 0;
      fire.intensity = f * (60 + 30 * Math.sin(t * 23) + 20 * Math.sin(t * 37));
      lamp.intensity = 340 * (1 - f * 0.6);
    },
  };
}

// ---------------------------------------------------------------- kitchen window with the bottle
export function buildKitchen() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), std({ color: '#1c1a18' })); wall.position.set(0, 4, -1.2); g.add(wall);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshBasicMaterial({ color: '#f4eee0' })); glow.position.set(0.6, 2.7, -1.15); g.add(glow);
  const bars = std({ color: '#111' });
  const bv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.06), bars); bv.position.set(0.6, 2.7, -1.1); g.add(bv);
  const bh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.06), bars); bh.position.set(0.6, 2.9, -1.1); g.add(bh);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.7), std({ color: '#2a2622' })); sill.position.set(0.6, 1.55, -0.85); g.add(sill);
  // washing-up liquid bottle: a lathe with a red cap
  const prof = [[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.6], [0.17, 0.78], [0.08, 0.9], [0.07, 1.0], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const bottle = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), std({ color: '#d7e0d8', roughness: 0.25 })); bottle.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 16), std({ color: '#e01818', roughness: 0.4 })); cap.position.y = 1.08; bottle.add(cap);
  bottle.position.set(0.9, 1.61, -0.75); bottle.scale.setScalar(0.8); g.add(bottle);
  const boy = makeFigure({ hair: 'mod', color: '#121212' });
  boy.group.position.set(-1.0, 2.55, -0.5); boy.group.scale.setScalar(0.6); boy.group.visible = false; g.add(boy.group);
  const key = new THREE.PointLight('#fff2dc', 26, 8, 1.6); key.position.set(0.6, 2.6, -0.9); g.add(key);
  g.add(new THREE.HemisphereLight('#2a2630', '#000', 0.25));
  return { group: g, fog: ['#000', 0.0], update(t) { boy.pose(t, { look: -0.12 }); } };
}

// ---------------------------------------------------------------- stove: melting the bottle
export function buildStove() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 4), std({ color: '#1b1b1b', metalness: 0.5, roughness: 0.4 })); top.position.y = -0.1; g.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 32), std({ color: '#333', metalness: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const flames = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    f.position.set(Math.cos(a) * 0.42, 0.2, Math.sin(a) * 0.42); g.add(f); flames.push([f, i]);
  }
  const prof = [[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.6], [0.17, 0.78], [0.08, 0.9], [0.07, 1.0], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(prof, 40);
  const base = geo.attributes.position.array.slice();
  const bottle = new THREE.Mesh(geo, std({ color: '#d7e0d8', roughness: 0.25 }));
  bottle.position.set(0, 0.75, 0); bottle.rotation.z = 0.15; g.add(bottle);
  const tongs = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.08), std({ color: '#888', metalness: 1, roughness: 0.3 })); tongs.position.set(1.2, 1.55, 0); tongs.rotation.z = -0.25; g.add(tongs);
  const glow = new THREE.PointLight('#ffb070', 30, 5, 1.5); glow.position.set(0, 0.35, 0); g.add(glow);
  g.add(new THREE.HemisphereLight('#20202a', '#000', 0.15));
  return {
    group: g, fog: ['#000', 0.0],
    update(t, meltFrom, meltTo) {
      const m = Math.min(1, Math.max(0, (t - meltFrom) / (meltTo - meltFrom)));
      const p = geo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const y = base[i + 1];
        const sag = m * Math.max(0, 0.45 - y) * 1.2;
        p[i] = base[i] * (1 + sag * 0.9); p[i + 2] = base[i + 2] * (1 + sag * 0.9);
        p[i + 1] = y * (1 - m * 0.45) - sag * 0.15 + Math.sin(base[i] * 30 + base[i + 2] * 20) * 0.02 * m;
      }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      flames.forEach(([f, i]) => { f.scale.y = 0.8 + 0.35 * Math.sin(t * 19 + i * 1.7); });
      glow.intensity = 26 + 6 * Math.sin(t * 13);
    },
  };
}

// ---------------------------------------------------------------- workbench: caps and leather
export function buildBench() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), std({ color: '#5a3a22', roughness: 0.7 })); top.rotation.x = -Math.PI / 2; g.add(top);
  const capM = std({ color: '#c9b089', roughness: 0.35 });
  [[-0.35, 0.1], [0.05, -0.1]].forEach(([x, z]) => {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 4, 16), capM); c.rotation.z = Math.PI / 2; c.position.set(x, 0.11, z); g.add(c);
  });
  const leather = std({ color: '#5a2a12', roughness: 0.9 });
  [[0.7, 0.3, 0.3], [1.1, -0.2, -0.4]].forEach(([x, z, r]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.015, 0.35), leather); l.position.set(x, 0.01, z); l.rotation.y = r; g.add(l);
  });
  const knife = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.01, 0.1), std({ color: '#ccc', metalness: 1, roughness: 0.2 })); blade.position.x = 0.45; knife.add(blade);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.09), std({ color: '#2a1a10' })); handle.position.x = -0.25; knife.add(handle);
  knife.position.set(-0.4, 0.03, 0.8); knife.rotation.y = 0.4; g.add(knife);
  const glueTube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.6, 16), std({ color: '#d02020', roughness: 0.4 })); glueTube.rotation.z = Math.PI / 2; glueTube.position.set(0.5, 0.09, 1.0); g.add(glueTube);
  const lamp = new THREE.SpotLight('#ffe0b0', 90, 10, 0.5, 0.6, 1.4); lamp.position.set(0.3, 3.5, 0.6); lamp.target.position.set(0.3, 0, 0.2); g.add(lamp, lamp.target);
  g.add(new THREE.HemisphereLight('#20202a', '#000', 0.2));
  return { group: g, fog: ['#000', 0.0], update() {} };
}

// ---------------------------------------------------------------- a hand alone in a pool of light
export function buildHandScene(tips) {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), std({ color: '#1a1614' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.6; g.add(floor);
  const hand = makeHand({ tips });
  hand.group.rotation.set(0, 0, 0.0); g.add(hand.group);
  const key = new THREE.SpotLight('#fff0dc', 70, 10, 0.45, 0.5, 1.3); key.position.set(0.8, 4, 1.5); key.target.position.set(0.5, 0, 0); g.add(key, key.target);
  const rim = new THREE.PointLight('#9a7cff', 6, 6, 1.5); rim.position.set(-1.5, 0.6, -2); g.add(rim);
  g.add(new THREE.HemisphereLight('#20202a', '#000', 0.15));
  return {
    group: g, fog: ['#000', 0.0], hand,
    update(t, t0, mode = 'turn') {
      const k = t - t0;
      if (mode === 'turn') {
        hand.group.rotation.set(-0.5 + k * 0.05, 0.4 + k * 0.08, 0.9);
        hand.pose([0.2, 0.25, 0.25, 0.3]);
      } else { // rise into the light, fingers open
        hand.group.rotation.set(-0.2, -0.3 + k * 0.05, 1.2);
        hand.group.position.y = -0.8 + Math.min(1, k / 1.6) * 0.8;
        hand.pose([0.05, 0.05, 0.05, 0.1]);
      }
    },
  };
}

// ---------------------------------------------------------------- hand on the fretboard
export function buildFretting() {
  const g = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.BoxGeometry(8, 0.18, 1.0), std({ color: '#2a160a', roughness: 0.55 })); neck.position.set(0, -0.09, 0); g.add(neck);
  const fretM = std({ color: '#cfcfcf', metalness: 1, roughness: 0.25 });
  for (let i = -4; i <= 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.0), fretM); f.position.set(i * 0.9, 0.02, 0); g.add(f); }
  const strings = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008 + i * 0.003, 0.008 + i * 0.003, 8, 6), std({ color: '#9a9a9a', metalness: 1, roughness: 0.35 }));
    s.rotation.z = Math.PI / 2; s.position.set(0, 0.07, (i - 2.5) * 0.16); g.add(s); strings.push(s);
  }
  const hand = makeHand({ tips: 'caps' });
  hand.group.position.set(0.3, 0.55, -0.2); hand.group.rotation.set(0.25, Math.PI / 2 + 0.1, -0.15); hand.group.scale.setScalar(0.75); g.add(hand.group);
  const key = new THREE.SpotLight('#ffe8cc', 60, 10, 0.5, 0.6, 1.3); key.position.set(-1.0, 3.5, 2); key.target.position.set(0.3, 0, 0); g.add(key, key.target);
  const rim = new THREE.PointLight('#8a5cff', 8, 6, 1.5); rim.position.set(2, 0.8, -2); g.add(rim);
  g.add(new THREE.HemisphereLight('#20202a', '#000', 0.15));
  return {
    group: g, fog: ['#000', 0.0],
    update(t) {
      hand.pose([0.55 + 0.1 * Math.sin(t * 3), 0.7, 0.75, 0.6]);
      strings.forEach((s, i) => { s.position.y = 0.07 + Math.sin(t * 90 + i) * 0.004 * (i % 2 ? 1 : -1); });
    },
  };
}

// ---------------------------------------------------------------- the stage, with the band's guitarist
export function buildGig() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), std({ color: '#0c0c0c', roughness: 0.4, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), std({ color: '#0a0a0a', roughness: 1 })); back.position.set(0, 8, -6); g.add(back);
  const tol = std({ color: '#161616', roughness: 0.7 });
  const grilleM = std({ color: '#2a2622', roughness: 0.95 });
  for (let c = -4; c <= 4; c++) for (let r = 0; r < 2; r++) {
    const cab = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 0.8, 3, 0.05), tol); cab.position.set(c * 1.56, 0.75 + r * 1.52, -4); g.add(cab);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), grilleM); gr.position.set(c * 1.56, 0.75 + r * 1.52, -3.59); g.add(gr);
  }
  // the guitarist (silhouette), swapped for the montage
  const figs = {
    tony: makeFigure({ hair: 'long', moustache: 'droop', cross: true, guitar: { kind: 'horns', color: '#7a0c14' } }),
    spiky: makeFigure({ hair: 'spiky', guitar: { kind: 'vee', color: '#2a2a2a' } }),
    wild: makeFigure({ hair: 'wild', guitar: { kind: 'single', color: '#3a3a3a' } }),
    mod: makeFigure({ hair: 'mod', guitar: { kind: 'vee', color: '#802020' } }),
  };
  Object.values(figs).forEach((f) => { f.group.scale.setScalar(0.46); f.group.position.set(0, 2.74, -0.8); g.add(f.group); });
  // crowd heads in the foreground
  const crowd = new THREE.Group();
  const cr = rng(8);
  const headM = std({ color: '#050505' });
  for (let i = 0; i < 26; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.32 + cr() * 0.08, 16, 12), headM);
    h.scale.set(1, 1.15, 1); h.position.set((cr() - 0.5) * 9, 0.6 + cr() * 0.5, 3.5 + cr() * 2.5); crowd.add(h);
    const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.6, 4, 12), headM); sh.position.set(h.position.x, h.position.y - 0.8, h.position.z); sh.rotation.z = Math.PI / 2; crowd.add(sh);
    if (cr() < 0.3) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.2, 4, 8), headM); arm.position.set(h.position.x + 0.3, h.position.y + 0.6, h.position.z); arm.rotation.z = -0.3; crowd.add(arm); }
  }
  g.add(crowd);
  // back-light and beams
  const beams = [];
  const st = smokeTex();
  [-3, 0, 3].forEach((x, i) => {
    const spot = new THREE.SpotLight(i === 1 ? '#ffffff' : '#ff2030', 0, 30, 0.35, 0.5, 1.0);
    spot.position.set(x, 9, -5.5); spot.target.position.set(x * 0.2, 0, 0.5); g.add(spot, spot.target);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 10, 32, 1, true), new THREE.MeshBasicMaterial({ color: i === 1 ? '#ffffff' : '#ff2030', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(x, 4.2, -2.8); cone.rotation.x = 0.45; g.add(cone);
    beams.push({ spot, cone, i });
  });
  const backGlow = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ map: st, color: '#ffffff', transparent: true, opacity: 0.0, depthWrite: false }));
  backGlow.position.set(0, 3.4, -3.3); g.add(backGlow);
  const smoke = [];
  const sr = rng(5);
  for (let i = 0; i < 12; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: st, color: '#bbbbbb', transparent: true, opacity: 0.18, depthWrite: false }));
    p.position.set((sr() - 0.5) * 12, 0.5 + sr() * 2, -3 + sr() * 3); g.add(p); smoke.push([p, sr() * 10, p.position.x]);
  }
  const front = new THREE.SpotLight('#ffd8b0', 0, 20, 0.3, 0.6, 1.2); front.position.set(4, 5, 6); front.target.position.set(0, 2, -0.8); g.add(front, front.target);
  g.add(new THREE.HemisphereLight('#1a1020', '#000', 0.12));
  return {
    group: g, fog: ['#0a0608', 0.02],
    update(t, { who = 'tony', hits = [], crowdOn = false, front: fr = 0, glow = 1, bang = 0 } = {}) {
      let pulse = 0;
      for (const h of hits) if (t >= h) pulse = Math.max(pulse, Math.exp(-(t - h) * 4));
      for (const k in figs) figs[k].group.visible = k === who;
      if (figs[who]) figs[who].pose(t, { strum: 1, bang });
      beams.forEach(({ spot, cone, i }) => {
        const sw = Math.sin(t * 0.8 + i * 2) * 0.12;
        cone.rotation.z = sw;
        cone.material.opacity = (i === 1 ? 0.05 : 0.035) * glow + pulse * 0.06;
        spot.intensity = (i === 1 ? 70 : 45) * glow + pulse * 140;
      });
      backGlow.material.opacity = 0.42 * glow + pulse * 0.3;
      front.intensity = fr * 120;
      crowd.visible = crowdOn;
      smoke.forEach(([p, ph, x0]) => { p.position.x = x0 + Math.sin(t * 0.25 + ph) * 0.8; p.lookAt(p.position.x, p.position.y, 20); });
    },
  };
}
