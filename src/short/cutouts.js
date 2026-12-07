// Paper-theatre characters: profile silhouettes cut from card, jointed like shadow puppets,
// placed in the 3D sets. Drawn from scratch around a person's well-known traits (hair,
// moustache, clothes, left-handed guitar), never traced from a photograph.
import * as THREE from 'three';
import { spline } from './collage.js';

const shapeFrom = (pts, samples = 6) => {
  const p = spline(pts, samples, true);
  const s = new THREE.Shape();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};
const card = (shape, mat, depth = 0.025) => new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 8 }), mat);

// Head profile facing +x, head height ~1.1 units, origin at the neck.
const FACE = [
  [0.16, -0.72], [0.18, -0.50], [0.30, -0.50], [0.40, -0.43], [0.42, -0.31], [0.40, -0.26], [0.44, -0.20],
  [0.43, -0.12], [0.56, -0.05], [0.45, 0.12], [0.47, 0.20], [0.42, 0.40], [0.22, 0.56], [-0.10, 0.58],
  [-0.38, 0.36], [-0.43, 0.04], [-0.30, -0.30], [-0.22, -0.72],
];
const HAIR = {
  long: [[0.40, 0.44], [0.12, 0.68], [-0.30, 0.58], [-0.52, 0.22], [-0.56, -0.40], [-0.55, -0.92], [-0.30, -0.92], [-0.24, -0.42], [-0.04, -0.10], [0.16, 0.22], [0.30, 0.30], [0.42, 0.33]],
  mod: [[0.43, 0.30], [0.30, 0.62], [-0.10, 0.70], [-0.45, 0.45], [-0.50, 0.02], [-0.40, -0.30], [-0.24, -0.25], [-0.10, 0.05], [0.14, 0.20], [0.30, 0.22]],
  slick: [[0.42, 0.42], [0.20, 0.62], [-0.20, 0.64], [-0.44, 0.40], [-0.46, 0.05], [-0.34, -0.06], [-0.18, 0.18], [0.10, 0.36], [0.34, 0.40]],
  spiky: [[0.40, 0.40], [0.35, 0.80], [0.20, 0.58], [0.05, 0.92], [-0.08, 0.62], [-0.26, 0.86], [-0.30, 0.52], [-0.52, 0.62], [-0.46, 0.20], [-0.32, -0.10], [-0.10, 0.18], [0.20, 0.30]],
  wild: [[0.42, 0.45], [0.30, 0.80], [-0.10, 0.92], [-0.55, 0.70], [-0.80, 0.20], [-0.78, -0.60], [-0.40, -0.80], [-0.26, -0.40], [-0.05, -0.05], [0.20, 0.25]],
};
const MOUSTACHE = {
  droop: [[0.48, -0.15], [0.36, -0.13], [0.30, -0.24], [0.34, -0.34], [0.40, -0.27], [0.47, -0.21]],
  pencil: [[0.46, -0.15], [0.36, -0.15], [0.36, -0.18], [0.46, -0.18]],
};
const TORSO = [[0.16, -0.70], [0.34, -0.95], [0.40, -1.5], [0.32, -2.3], [0.30, -2.9], [-0.30, -2.9], [-0.34, -2.2], [-0.42, -1.4], [-0.36, -0.90], [-0.22, -0.70]];
const ARM_UP = [[-0.09, 0], [0.09, 0], [0.08, -0.85], [-0.08, -0.85]];
const ARM_LO = [[-0.075, 0], [0.075, 0], [0.065, -0.78], [0.0, -0.86], [-0.065, -0.78]];
const LEGS = [[-0.30, 0], [0.30, 0], [0.26, -1.6], [0.36, -3.1], [0.10, -3.1], [0.02, -1.7], [-0.04, -3.1], [-0.28, -3.1], [-0.22, -1.6]];

// Double-cutaway "devil horn" body, a flying-V and a single-cut, all generic.
const GUITARS = {
  horns: [[0, -1.1], [0.72, -0.95], [0.72, -0.25], [0.58, 0.10], [0.70, 0.62], [0.50, 0.70], [0.30, 0.35], [0.12, 0.42], [-0.12, 0.42], [-0.30, 0.35], [-0.50, 0.70], [-0.70, 0.62], [-0.58, 0.10], [-0.72, -0.25], [-0.72, -0.95]],
  vee: [[0, 0.3], [0.85, -1.5], [0.6, -1.65], [0, -0.55], [-0.6, -1.65], [-0.85, -1.5]],
  single: [[0, -1.1], [0.72, -0.9], [0.75, -0.2], [0.55, 0.15], [0.60, 0.50], [0.35, 0.42], [0.10, 0.45], [-0.40, 0.42], [-0.62, 0.15], [-0.72, -0.4], [-0.6, -0.95]],
};

export function makeGuitar(kind = 'horns', bodyColor = '#6e0c12') {
  const g = new THREE.Group();
  const body = card(shapeFrom(GUITARS[kind], 4), new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.1 }), 0.09);
  g.add(body);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.0, 0.07), new THREE.MeshStandardMaterial({ color: '#2a170c', roughness: 0.6 }));
  neck.position.set(0, 1.35, 0.07); g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.06), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.3 }));
  head.position.set(0, 2.55, 0.07); g.add(head);
  const pg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: '#ddd', metalness: 0.9, roughness: 0.25 }));
  pg.position.set(0, -0.45, 0.12); g.add(pg);
  const pg2 = pg.clone(); pg2.position.y = -0.1; g.add(pg2);
  return g;
}

/**
 * A jointed paper figure in profile, facing +x. opts: hair, moustache, cross, guitar,
 * scale, color. Returns { group, pose(t, params) }.
 */
export function makeFigure({ hair = 'long', moustache = null, cross = false, guitar = null, color = '#151515', rim = '#2c2c2c' } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#0b0b0b', roughness: 0.6, metalness: 0.0 });
  const root = new THREE.Group();
  const legs = card(shapeFrom(LEGS, 3), mat); legs.position.y = -2.85; root.add(legs);
  const torso = card(shapeFrom(TORSO, 4), mat); root.add(torso);
  const headPivot = new THREE.Group(); headPivot.position.set(0, -0.62, 0.0); root.add(headPivot);
  const head = card(shapeFrom(FACE, 5), mat, 0.03); head.position.set(0, 0.62, 0.0); headPivot.add(head);
  const hairM = card(shapeFrom(HAIR[hair], 5), hairMat, 0.05); hairM.position.set(0, 0.62, -0.01); headPivot.add(hairM);
  if (moustache) { const m = card(shapeFrom(MOUSTACHE[moustache], 3), hairMat, 0.05); m.position.set(0, 0.62, 0.005); headPivot.add(m); }
  // eye: a tiny carved notch catches the light
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: '#888', roughness: 0.3 }));
  eye.position.set(0.34, 0.75, 0.04); headPivot.add(eye);
  if (cross) {
    const cm = new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 1, roughness: 0.2 });
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.02), cm); v.position.set(0.30, -1.20, 0.05); root.add(v);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.02), cm); h.position.set(0.30, -1.15, 0.05); root.add(h);
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 4, 24, Math.PI), cm); chain.rotation.z = Math.PI; chain.position.set(0.18, -0.85, 0.05); chain.scale.set(0.7, 1.4, 1); root.add(chain);
  }
  // arms: shoulder at (0.0, -0.95)
  const mkArm = (z) => {
    const sh = new THREE.Group(); sh.position.set(0.0, -0.98, z); root.add(sh);
    const up = card(shapeFrom(ARM_UP, 2), mat); sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.82; sh.add(el);
    const lo = card(shapeFrom(ARM_LO, 2), mat); el.add(lo);
    return { sh, el };
  };
  const armFar = mkArm(-0.04), armNear = mkArm(0.06);
  let gtr = null;
  if (guitar) {
    gtr = makeGuitar(guitar.kind || 'horns', guitar.color || '#6e0c12');
    gtr.scale.setScalar(0.62); gtr.position.set(0.28, -2.05, 0.03); gtr.rotation.z = -1.05;
    root.add(gtr);
  }
  const outer = new THREE.Group(); outer.add(root);
  return {
    group: outer,
    // breathe / headbang / strum
    pose(t, { bang = 0, strum = 0, look = 0, playing = !!guitar } = {}) {
      headPivot.rotation.z = look + Math.sin(t * 1.3) * 0.015 - bang * Math.max(0, Math.sin(t * 7.5)) * 0.35;
      root.position.y = Math.sin(t * 1.3) * 0.01;
      if (playing) {
        armNear.sh.rotation.z = -0.25; armNear.el.rotation.z = 1.55 + Math.sin(t * 15) * 0.12 * strum;
        armFar.sh.rotation.z = 0.75; armFar.el.rotation.z = 1.1;
      } else {
        armNear.sh.rotation.z = 0.05 + Math.sin(t * 1.1) * 0.02; armNear.el.rotation.z = 0.1;
        armFar.sh.rotation.z = -0.05; armFar.el.rotation.z = 0.15;
      }
    },
  };
}

// A human hand (right hand, palm down), built from rounded parts. tips: 'normal' |
// 'bandaged' | 'caps' applied to middle and ring fingers.
export function makeHand({ tips = 'normal', skin = '#b07d62' } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 });
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.5, 6, 16), mat);
  palm.rotation.z = Math.PI / 2; palm.scale.set(0.42, 1, 1); g.add(palm);
  const fingers = [];
  const specs = [[0.32, 0.62], [0.11, 0.70], [-0.11, 0.66], [-0.31, 0.52]];
  const bandage = new THREE.MeshStandardMaterial({ color: '#f2efe8', roughness: 0.9 });
  const capM = new THREE.MeshStandardMaterial({ color: '#c9b089', roughness: 0.35, metalness: 0.0 });
  specs.forEach(([z, len], i) => {
    const base = new THREE.Group(); base.position.set(0.62, 0, z); g.add(base);
    const seg = [];
    let parent = base;
    const lens = [len * 0.45, len * 0.32, len * 0.25];
    lens.forEach((L, k) => {
      const j = new THREE.Group(); parent.add(j);
      if (k > 0) j.position.x = lens[k - 1];
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 - k * 0.008, L - 0.1, 4, 10), mat);
      m.rotation.z = Math.PI / 2; m.position.x = L / 2; j.add(m);
      seg.push(j); parent = j;
    });
    const tip = seg[2];
    if ((i === 1 || i === 2) && tips === 'bandaged') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, lens[2] * 0.9, 12), bandage); b.rotation.z = Math.PI / 2; b.position.x = lens[2] * 0.5; tip.add(b);
    }
    if ((i === 1 || i === 2) && tips === 'caps') {
      const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, lens[2] * 0.55, 4, 12), capM); c.rotation.z = Math.PI / 2; c.position.x = lens[2] * 0.6; tip.add(c);
    }
    fingers.push(seg);
  });
  const thumb = new THREE.Group(); thumb.position.set(0.2, -0.05, 0.42); thumb.rotation.y = -0.7; g.add(thumb);
  const tm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 4, 10), mat); tm.rotation.z = Math.PI / 2; tm.position.x = 0.3; thumb.add(tm);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 1.2, 16), new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.8 }));
  wrist.rotation.z = Math.PI / 2; wrist.position.x = -1.0; wrist.scale.set(1, 1, 0.75); g.add(wrist);
  return {
    group: g,
    // curl 0..1 per finger (index..pinky)
    pose(curls = [0.15, 0.15, 0.15, 0.15]) {
      fingers.forEach((seg, i) => seg.forEach((j, k) => { j.rotation.z = -(curls[i] || 0) * (k === 0 ? 0.9 : 1.1); }));
    },
  };
}
