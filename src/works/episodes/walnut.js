// It Works, Maybe #1: "I built a machine to crack one walnut."
// V1 lever (beam snaps) → V2 gears + rack (teeth skip, walnut rolls off the bench)
// → V3 worm-driven screw press (cracks it… and keeps going).
// All motion is scripted or pre-simulated, so any frame can be rendered on its own.
import * as THREE from 'three';
import {
  P, BW, MAT, rng, beam, beamGeometry, gear, rackGeometry, axle, pin, threadedRod, worm, motor, batteryBox,
  walnutGeometry, shellMat, shellInside, kernelMat, kernelGeometry, fragments, workbench,
} from '../parts.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const meta = {
  title: 'I built a machine to crack ONE walnut',
  duration: 40.5,
  narrationOffset: 0.35,
  captionHighlight: '#ffd21f',
};

// ---------- small helpers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const ss = (t, a, b) => { const x = lin(t, a, b); return x * x * (3 - 2 * x); };
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const add = (a, b) => a.map((v, i) => v + b[i]);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
// orient a beam/gear: its length axis (local x) along L, its hole axis (local z) along Hh
function orient(obj, L, Hh) {
  const yax = new THREE.Vector3().crossVectors(Hh, L);
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L, yax, Hh));
  return obj;
}
const put = (parent, obj, x, y, z) => { obj.position.set(x, y, z); parent.add(obj); return obj; };

// ---------- deterministic rigid-body flight, pre-integrated at 240 Hz
function flight({ p0, v0, q0 = new THREE.Quaternion(), w0 = V(0, 0, 0), floor, r = 0.3, e = 0.3, mu = 3, spinDamp = 5, flatten = false, roll = false, dur = 4 }) {
  const dt = 1 / 240, n = Math.ceil(dur / dt);
  const p = p0.clone(), v = v0.clone(), q = q0.clone(), w = w0.clone();
  const ps = [], qs = [], dq = new THREE.Quaternion(), axis = new THREE.Vector3();
  let qFlat = null, contact = false;
  for (let i = 0; i <= n; i++) {
    ps.push(p.clone()); qs.push(q.clone());
    v.y -= 981 * dt;
    p.addScaledVector(v, dt);
    const fy = floor(p.x, p.z);
    contact = p.y - r <= fy + 0.001;
    if (contact) {
      p.y = fy + r;
      if (v.y < 0) v.y = v.y < -25 ? -v.y * e : 0;
      const k = Math.exp(-mu * dt); v.x *= k; v.z *= k;
      if (roll) w.set(v.z / r, 0, -v.x / r);
      else w.multiplyScalar(Math.exp(-spinDamp * dt));
      if (flatten) {
        if (!qFlat) {
          const lx = X.clone().applyQuaternion(q); lx.y = 0; lx.normalize();
          qFlat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lx, new THREE.Vector3().crossVectors(Y, lx), Y));
        }
        q.slerp(qFlat, 1 - Math.exp(-14 * dt));
      }
    }
    const ang = w.length() * dt;
    if (ang > 1e-7) { dq.setFromAxisAngle(axis.copy(w).normalize(), ang); q.premultiply(dq); }
  }
  return (t) => {
    const f = clamp(t / dt, 0, n), i = Math.floor(f), k = f - i, j = Math.min(n, i + 1);
    return { p: ps[i].clone().lerp(ps[j], k), q: qs[i].clone().slerp(qs[j], k) };
  };
}

// =====================================================================================
export function setup(scene) {
  const all = new THREE.Group(); scene.add(all);
  all.add(workbench({ w: 76, d: 110, front: 50 }));

  // ---- lights: warm key from the top left, soft fill, cool rim from behind
  const key = new THREE.DirectionalLight('#fff1dc', 3.2);
  key.position.set(-40, 80, 45); key.target.position.set(0, 0, -2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 220 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight('#dfe8f5', '#3a2a1c', 0.55));
  const rim = new THREE.DirectionalLight('#bcd4ff', 1.4); rim.position.set(30, 40, -90); scene.add(rim);
  const lamp = new THREE.PointLight('#ffd7a0', 900, 120, 2); lamp.position.set(26, 38, 30); scene.add(lamp);

  // =================================================================== V1: the lever
  const O1 = V(-5, 0, 26);
  const m1 = new THREE.Group(); m1.position.copy(O1); all.add(m1);
  const HP = 4.4;                         // pivot height
  const NUT1 = V(2.4, 2.47, 0);           // walnut centre (local)
  // base: cross beam under the uprights, two long rails, pedestal under the walnut
  put(m1, orient(beam(5, MAT.dark), Z, Y), 0, 0.36, -1.6);
  for (const z of [-1.95, 1.95]) put(m1, orient(beam(16, MAT.gray), X, Y), -1.6, 0.36, z);
  put(m1, orient(beam(5, MAT.dark), Z, Y), 2.4, 1.08, -1.6);
  put(m1, orient(beam(5, MAT.dark), Z, Y), 9.6, 1.08, -1.6);
  for (const z of [-0.78, 0.78]) put(m1, orient(beam(7, MAT.gray), Y, Z), 0, 0.8, z);
  const piv = put(m1, axle(3.4), 0, HP, 0); piv.rotation.z = 0.3;
  for (const z of [-0.78, 0.78]) put(m1, pin(), 0, 0.8, z);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.22, 14, 36), MAT.yellow); ring1.rotation.x = Math.PI / 2;
  put(m1, ring1, 2.4, 1.55, 0); ring1.castShadow = true;
  // the lever: one beam that bends, then two pieces
  const leverGeo = beamGeometry(15); const lever0 = leverGeo.attributes.position.array.slice();
  const lever = put(m1, new THREE.Mesh(leverGeo, MAT.red), 0, HP, 0); lever.castShadow = true;
  const pieceA = put(m1, new THREE.Mesh(beamGeometry(15, { from: 0, to: 4.5, jag1: true, seed: 4 }), MAT.red), 0, HP, 0);
  const geoB = beamGeometry(15, { from: 4.5, to: 14, jag0: true, seed: 4 }); geoB.translate(-7.4, 0, 0);
  const pieceB = new THREE.Mesh(geoB, MAT.red); all.add(pieceB);
  pieceA.castShadow = pieceB.castShadow = true;
  // winch: motor + spool under the lever's far end
  const mot1 = put(m1, motor(), 11.2, 1.2, -1.2);
  const spool = new THREE.Group(); put(m1, spool, 11.2, 1.2, 0);
  spool.add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.7, 28), MAT.gray).rotateX(Math.PI / 2));
  for (const z of [-0.38, 0.38]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 32), MAT.yellow); fl.rotation.x = Math.PI / 2; fl.position.z = z; spool.add(fl); }
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.84), MAT.dark); spool.add(spoke);
  put(all, batteryBox(), O1.x + 17, 0, O1.z - 4).rotation.y = -0.5;
  let string1 = null;
  const setString = (a, b, sag) => {
    if (string1) { string1.geometry.dispose(); all.remove(string1); }
    const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
    string1 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.045, 6), MAT.string);
    string1.castShadow = true; all.add(string1);
  };
  const nut1 = new THREE.Mesh(walnutGeometry({ seed: 3 }), shellMat); nut1.castShadow = nut1.receiveShadow = true;
  put(m1, nut1, NUT1.x, NUT1.y, NUT1.z); nut1.rotation.set(0.15, 0.4, 0.05);

  const SNAP = 9.75;
  const bend = (tau) => (tau < SNAP ? 0.95 * lin(tau, 6.4, SNAP) ** 1.7 + (tau > 8.6 ? Math.sin(tau * 83) * 0.012 : 0) : 0);
  const fB = (x) => { const s = clamp((x - 2.4) / 8.8); return s * s * (3 - s) / 2; };
  const dSnap = bend(SNAP - 1e-4);
  const qB0 = new THREE.Quaternion().setFromAxisAngle(Z, -Math.atan2(dSnap, 7.6));
  const flyB = flight({
    p0: V(O1.x + 7.4, HP - dSnap * 0.45, O1.z), v0: V(16, 135, 22), q0: qB0, w0: V(1.5, 2.6, 11), r: 0.36,
    floor: () => 0, e: 0.25, mu: 4, spinDamp: 9, flatten: true, dur: 3,
  });
  const B_END = V(3.8, 0, 0);

  // =================================================================== V2: gears + rack
  const O2 = V(0, 0, 0);
  const m2 = new THREE.Group(); m2.position.copy(O2); all.add(m2);
  const NUT2 = V(0, 3.12, 0);
  const plat = new THREE.Mesh(new RoundedBoxGeometry(6.4, 1.6, 6.4, 3, 0.25), MAT.gray); plat.castShadow = plat.receiveShadow = true;
  put(m2, plat, 0, 0.8, -0.6);
  for (const y of [2.36, 3.08, 3.8]) put(m2, beam(9, MAT.dark), -3.2, y, -1.95);       // the wall
  for (const x of [-3.6, 3.6]) put(m2, orient(beam(5, MAT.gray), Y, X), x, 0.8, -1.95);
  // rails + supports for the rack
  for (const x of [-0.78, 0.78]) put(m2, orient(beam(13, MAT.gray), Z, Y), x, 1.34, 1.2);
  const sup = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.0, 9.4, 2, 0.2), MAT.dark); sup.castShadow = sup.receiveShadow = true; put(m2, sup, 0, 0.5, 6.0);
  // jaw + rack (move together along z)
  const jaw = new THREE.Group(); m2.add(jaw);
  for (const y of [2.36, 3.08, 3.8]) put(jaw, beam(7, MAT.red), -2.4, y, 0.36);
  const rack = new THREE.Mesh(rackGeometry(9.2), MAT.yellow); rack.castShadow = true;
  orient(rack, Z, V(-1, 0, 0)); put(jaw, rack, 0, 2.3, 0.72);
  // gear train: axle A (pinion 8 + gear 40), motor gear 8 on axle B
  const A = V(0, 2.82, 7.0), Bm = V(0, 4.9, 8.2);
  const axA = new THREE.Group(); put(m2, axA, 0, A.y, A.z);
  const gearsA = new THREE.Group(); axA.add(gearsA);
  const axAx = orient(axle(4.4), Y, X); axAx.position.x = 0.6; gearsA.add(axAx);
  const pinion = orient(gear(8, MAT.dark, { thick: 0.72 }), Z, X); gearsA.add(pinion);
  const big = orient(gear(40, MAT.gray, { thick: 0.5, holes: 8 }), Z, X); big.position.x = 1.35; gearsA.add(big);
  const axB = new THREE.Group(); put(m2, axB, 1.35, Bm.y, Bm.z);
  axB.add(orient(gear(8, MAT.dark, { thick: 0.72 }), Z, X));
  const mot2 = put(m2, motor(), 2.3, Bm.y, Bm.z); mot2.rotation.y = -Math.PI / 2;
  for (const x of [-0.9, 2.1]) put(m2, orient(beam(7, MAT.gray), Y, X), x, 0.4, A.z);
  put(m2, orient(beam(5, MAT.gray), Y, X), 3.3, 0.2, Bm.z);
  put(all, batteryBox(), O2.x - 10, 0, O2.z - 7).rotation.y = 0.5;
  const nut2 = new THREE.Mesh(walnutGeometry({ seed: 11 }), shellMat); nut2.castShadow = nut2.receiveShadow = true; m2.add(nut2);

  const POP = 24.0, SKIPS = [21.1, 21.27, 21.44];
  // jaw face position along z (contact with walnut at ~1.57)
  const jawZ = (tau) => {
    if (tau < 14) return 5.2;
    if (tau < 20.2) return 5.2 - (5.2 - 1.58) * lin(tau, 14, 20.2);
    let z = 1.58 - 0.05 * lin(tau, 20.2, 21.1);
    SKIPS.forEach((s, i) => { z += 0.31 * ss(tau, s, s + 0.035); });
    if (tau > 21.5) z -= (z - 1.55) * ss(tau, 21.6, 23.4);
    if (tau > POP) z = 1.55 - (1.55 + 1.6) * ss(tau, POP, POP + 0.28);
    return z;
  };
  const ROLL = flight({
    p0: V(O2.x + NUT2.x, NUT2.y, O2.z), v0: V(42, 26, 3), w0: V(0, 0, -20), r: 1.5, e: 0.35, mu: 0.55, roll: true, dur: 3,
    floor: (x, z) => (Math.abs(x - O2.x) < 3.2 && z > -3.8 && z < 2.6 ? 1.6 : x < 38 ? 0 : -300),
  });

  // =================================================================== V3: worm-driven screw press
  const O3 = V(0, 0, -28);
  const m3 = new THREE.Group(); m3.position.copy(O3); all.add(m3);
  const NUT3 = V(0, 2.36, 0);
  for (const z of [-1.6, 1.6]) put(m3, orient(beam(13, MAT.gray), X, Y), -4.8, 0.36, z);
  for (const x of [-4.4, 4.4]) put(m3, orient(beam(7, MAT.dark), Z, Y), x, 1.08, -2.4);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.8, 32), MAT.dark); ped.castShadow = ped.receiveShadow = true; put(m3, ped, 0, 0.75, 0);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.24, 14, 36), MAT.yellow); ring3.rotation.x = Math.PI / 2; ring3.castShadow = true; put(m3, ring3, 0, 1.25, 0);
  for (const x of [-4.4, 4.4]) put(m3, orient(beam(21, MAT.gray), Y, Z), x, 1.44, 0);
  for (const x of [-3.4, 3.4]) { const g = axle(17); orient(g, X, Y); put(m3, g, x, 9.9, 0); }
  put(m3, orient(beam(13, MAT.dark), X, Y), -4.8, 17.0, 0);
  put(m3, orient(beam(13, MAT.dark), X, Y), -4.8, 16.5, -1.65);
  const g24 = new THREE.Group(); put(m3, g24, 0, 17.66, 0);
  g24.add(orient(gear(24, MAT.blue, { thick: 0.6 }), X, Y));
  const wormG = new THREE.Group(); put(m3, wormG, 0.0, 17.66, -1.66);
  wormG.add(worm(1.9, MAT.yellow)); const wAx = axle(5.2); orient(wAx, Y, X); wAx.position.x = -1.6; wormG.add(wAx);
  const mot3 = put(m3, motor(), -3.2, 17.66, -1.66); mot3.rotation.y = Math.PI / 2;
  const shelf = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.4, 3.2, 2, 0.12), MAT.gray); shelf.castShadow = true; put(m3, shelf, -5.4, 16.25, -1.66);
  put(all, batteryBox(), O3.x - 11, 0, O3.z + 5).rotation.y = 0.35;
  const plate = new THREE.Group(); m3.add(plate);
  const pb = new THREE.Mesh(new RoundedBoxGeometry(7.8, 0.9, 3.8, 3, 0.18), MAT.dark); pb.castShadow = pb.receiveShadow = true; pb.position.y = 0.45; plate.add(pb);
  for (const z of [-1.1, 1.1]) put(plate, orient(beam(9, MAT.red), X, Y), -3.2, 1.26, z);
  for (const x of [-3.4, 3.4]) { const bsh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 20), MAT.yellow); bsh.castShadow = true; put(plate, bsh, x, 0.9, 0); }
  const screw = threadedRod(16.5); screw.position.y = 0.9; plate.add(screw);
  const nut3 = new THREE.Mesh(walnutGeometry({ seed: 23 }), shellMat); nut3.castShadow = nut3.receiveShadow = true; put(m3, nut3, NUT3.x, NUT3.y, NUT3.z); nut3.rotation.set(0.1, 1.2, 0);
  // what is inside: kernel, then the fragments of the shell
  const kernel = new THREE.Mesh(kernelGeometry(), kernelMat); kernel.castShadow = kernel.receiveShadow = true; put(m3, kernel, NUT3.x, NUT3.y, NUT3.z); kernel.rotation.y = 1.2;
  const CRACK = 34.75;
  const R3 = rng(77);
  const frags = fragments(walnutGeometry({ seed: 23, seg: [110, 80] }), 15, 8).map(({ geo, center }) => {
    const grp = new THREE.Group();
    const outer = new THREE.Mesh(geo, shellMat), inner = new THREE.Mesh(geo, shellInside);
    outer.castShadow = true; grp.add(outer, inner); all.add(grp);
    const c = center.clone().applyEuler(nut3.rotation);
    const dir = c.clone().normalize();
    const low = c.y < -0.7;
    const sp = low ? 4 + R3() * 6 : 30 + R3() * 55;
    const v0 = V(dir.x * sp, low ? 4 : 25 + Math.max(0, dir.y) * 70 + R3() * 25, dir.z * sp);
    const q0 = new THREE.Quaternion().setFromEuler(nut3.rotation);
    const p0 = O3.clone().add(NUT3).add(c);
    const fly = flight({
      p0, v0, q0, w0: V((R3() - 0.5) * 30, (R3() - 0.5) * 30, (R3() - 0.5) * 30), r: 0.22, e: 0.3, mu: 5, spinDamp: 8, dur: 3.5,
      floor: (x, z) => (Math.hypot(x - O3.x, z - O3.z) < 1.4 ? 1.15 : 0),
    });
    return { grp, fly };
  });
  // crumbs (appear as the kernel is crushed)
  const crumbGeo = new THREE.IcosahedronGeometry(0.11, 0);
  const NC = 220, crumbs = new THREE.InstancedMesh(crumbGeo, kernelMat, NC); crumbs.castShadow = true; m3.add(crumbs);
  const crumbData = Array.from({ length: NC }, () => ({ a: R3() * Math.PI * 2, r: Math.sqrt(R3()), s: 0.5 + R3() * 1.3, k: R3(), rot: [R3() * 6, R3() * 6, R3() * 6] }));
  const dummy = new THREE.Object3D();
  const plateY = (tau) => {
    if (tau < 26.3) return 12.5;
    if (tau < 33.7) return 12.5 - (12.5 - 3.95) * lin(tau, 26.3, 33.7);
    if (tau < CRACK) return 3.95 - 0.15 * ss(tau, 33.7, CRACK);
    if (tau < 38.0) return 3.8 - (3.8 - 1.42) * eio(lin(tau, CRACK, 37.0));
    return 1.42 + (8.5 - 1.42) * ss(tau, 38.0, 39.6);
  };
  const wormSpin = (tau) => (tau < 26.3 ? 0 : 12 * (Math.min(tau, 37.0) - 26.3) - 16 * clamp(tau - 38.0, 0, 1.6));

  // =================================================================== state per frame
  let shakeT = 0;
  const update = (tau, t, shot) => {
    // ---- V1
    const d = bend(tau), snapped = tau >= SNAP;
    lever.visible = !snapped; pieceA.visible = pieceB.visible = snapped;
    if (!snapped) {
      const pos = leverGeo.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) pos[i + 1] = lever0[i + 1] - d * fB(lever0[i]);
      leverGeo.attributes.position.needsUpdate = true;
      setString(O1.clone().add(V(11.2 + 0.0, 1.2 + 0.64, 0)), O1.clone().add(V(11.2, HP - d, 0)), 0);
    } else {
      const u = tau - SNAP;
      pieceA.rotation.z = 0.035 * Math.exp(-7 * u) * Math.sin(u * 48);
      const s = flyB(u); pieceB.position.copy(s.p); pieceB.quaternion.copy(s.q);
      const end = B_END.clone().applyQuaternion(s.q).add(s.p);
      setString(O1.clone().add(V(11.2, 1.2 + 0.64, 0)), end, Math.max(0, 2.2 - end.distanceTo(O1.clone().add(V(11.2, 1.84, 0)))) * 0.6 + 0.3);
    }
    spool.rotation.z = -Math.max(0, Math.min(tau, 12) - 4) * 2.2;
    nut1.visible = t < 14.2;

    // ---- V2
    const jz = jawZ(tau);
    jaw.position.z = jz - 0;
    const travel = 5.2 - jz;                         // rack travel → pinion angle (rp = 0.4)
    let angA = travel / 0.4;
    SKIPS.forEach((s) => { angA += 0.6 * ss(tau, s, s + 0.05); });
    gearsA.rotation.x = angA;
    axA.position.y = A.y + SKIPS.reduce((a, s) => a + 0.14 * Math.exp(-(((tau - s - 0.02) / 0.025) ** 2)), 0);
    axB.rotation.x = -angA * 5 + 0.2;
    const popped = tau >= POP;
    nut2.visible = t > 13.5 && t < 27;
    if (!popped) {
      const sq = 1 - 0.035 * lin(tau, 20.2, 21.1) * (tau < 21.1 ? 1 : 0) - (tau > 23.4 ? 0.04 * lin(tau, 23.4, POP) : 0);
      nut2.position.copy(NUT2); nut2.scale.set(1, 1, sq); nut2.rotation.set(0, 0.3, 0);
      if (tau > 23.4) nut2.position.y += 0.06 * Math.sin(tau * 70) * lin(tau, 23.4, POP);
    } else {
      const s = ROLL(tau - POP); nut2.scale.set(1, 1, 1);
      nut2.position.copy(s.p).sub(O2); nut2.quaternion.copy(s.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3, 0)));
    }

    // ---- V3
    const yp = plateY(tau);
    plate.position.y = yp;
    const ws = wormSpin(tau);
    wormG.children[0].rotation.x = ws; wAx.rotation.x = ws;
    g24.rotation.y = ws / 24;
    nut3.visible = (t < 2.45 || t > 26.0) && tau < CRACK;
    const cracked = tau >= CRACK;
    const squeeze = tau > 33.7 && !cracked ? 1 - 0.05 * ss(tau, 33.7, CRACK) : 1;
    nut3.scale.set(1 + (1 - squeeze) * 0.4, squeeze, 1 + (1 - squeeze) * 0.4);
    nut3.position.y = NUT3.y - (1 - squeeze) * 1.4 + (tau > 34.3 && !cracked ? Math.sin(tau * 95) * 0.02 : 0);
    kernel.visible = cracked;
    frags.forEach((f) => { f.grp.visible = cracked; if (cracked) { const s = f.fly(tau - CRACK); f.grp.position.copy(s.p); f.grp.quaternion.copy(s.q); } });
    // kernel squash under the plate, then crumbs
    const kb = 1.1, kTop = NUT3.y + 1.12;
    const sy = clamp((Math.min(plateY(Math.min(tau, 37.9)), kTop) - kb) / (kTop - kb), 0.12, 1);
    kernel.scale.set(1 + (1 - sy) * 0.55, sy, 1 + (1 - sy) * 0.55);
    kernel.position.y = kb + (NUT3.y - kb) * sy;
    const crushed = clamp((0.62 - sy) / 0.45);
    crumbs.visible = cracked && crushed > 0;
    crumbData.forEach((c, i) => {
      const on = c.k < crushed;
      const rr = (0.6 + c.r * (1.3 + crushed * 1.2)) * (c.k > 0.85 ? 1.7 : 1);
      dummy.position.set(Math.cos(c.a) * rr, rr > 1.6 ? 0.08 : 1.22 + (1 - c.r) * 0.25, Math.sin(c.a) * rr);
      dummy.rotation.set(...c.rot); dummy.scale.setScalar(on ? c.s : 0.0001);
      dummy.updateMatrix(); crumbs.setMatrixAt(i, dummy.matrix);
    });
    crumbs.instanceMatrix.needsUpdate = true;
    shakeT = t;
  };

  // =================================================================== cameras
  const imp = [[3.95, 0.12], [9.75, 0.42], [13.9, 0.1], [21.1, 0.16], [21.27, 0.16], [21.44, 0.2], [24.0, 0.1], [26.3, 0.1], [34.75, 0.45], [36.3, 0.12]];
  const shake = (t) => {
    let a = 0; for (const [ti, amp] of imp) if (t >= ti) a += amp * Math.exp(-(t - ti) * 9);
    return [Math.sin(t * 91.7) * a, Math.sin(t * 73.3 + 1) * a, Math.sin(t * 61.1 + 2) * a * 0.5];
  };
  const hand = (t, k = 1) => [Math.sin(t * 0.71) * 0.12 * k + Math.sin(t * 1.9) * 0.03 * k, Math.sin(t * 0.53 + 1) * 0.09 * k, 0];
  const w = (o, x, y, z) => [o.x + x, o.y + y, o.z + z];
  // camera move from a to b over the shot; each {pos, target, fov}
  const move = (a, b, o = {}) => (shot) => (t) => {
    const k = (o.ease || eio)(lin(t, shot.t0, shot.t1));
    const sh = shake(t), hd = hand(t, o.hand ?? 1);
    const punch = o.punch === false ? 1 : 1 + 0.12 * Math.exp(-(t - shot.t0) * 10);
    const tg = mix(a.target, b.target, k), off = mix(a.pos, b.pos, k).map((v, i) => (v - tg[i]) * (o.dist ?? 2.3));
    return {
      pos: add(add(add(tg, off), sh), hd), target: add(tg, sh),
      fov: (a.fov + (b.fov - a.fov) * k) * punch, aperture: o.aperture, focus: o.focus,
    };
  };
  const shots = [];
  const S = (t0, t1, camf, extra = {}) => { const s = { t0, t1, ...extra }; s.cam = camf(s); shots.push(s); return s; };
  const slow = (t0, t1, a, b) => (t) => a + (b - a) * lin(t, t0, t1);

  // hook: macro on the walnut, the lever hanging over it
  S(0, 2.45, move({ pos: w(O1, -2.5, 4.2, 9.5), target: w(O1, 2.6, 3.0, 0), fov: 30 }, { pos: w(O1, -1.2, 3.8, 7.2), target: w(O1, 2.5, 2.9, 0), fov: 28 }, { punch: false, aperture: 0.0009, dist: 1.7 }), { name: 'hook' });
  // reveal: the whole bench, three machines
  S(2.45, 3.95, move({ pos: [10, 46, 66], target: [0, 4, 2], fov: 36 }, { pos: [14, 70, 84], target: [0, 4, -4], fov: 34 }, { aperture: 0.00012, dist: 1 }), { name: 'lineup' });
  // V1
  S(3.95, 6.2, move({ pos: w(O1, 16, 11, 21), target: w(O1, 5.2, 3.0, 0), fov: 32 }, { pos: w(O1, 13, 9, 18), target: w(O1, 5.4, 3.2, 0), fov: 32 }), { name: 'v1' });
  S(6.2, 8.1, move({ pos: w(O1, 5.6, 6.5, 33), target: w(O1, 5.6, 3.3, 0), fov: 27 }, { pos: w(O1, 5.6, 6.0, 30), target: w(O1, 5.6, 3.4, 0), fov: 27 }, { punch: false, aperture: 0.0002, dist: 1.45 }), { name: 'v1side' });
  S(8.1, 9.95, move({ pos: w(O1, 9.5, 6.8, 13), target: w(O1, 5.0, 3.9, 0), fov: 30 }, { pos: w(O1, 8.0, 6.0, 10.5), target: w(O1, 5.0, 3.8, 0), fov: 30 }, { ease: (x) => x }), { name: 'v1bend' });
  S(9.95, 11.6, move({ pos: w(O1, 14, 2.6, 13), target: w(O1, 7, 4.2, 0), fov: 34 }, { pos: w(O1, 13, 3.0, 12), target: w(O1, 8, 3.8, 0), fov: 34 }, { hand: 0.3 }), { name: 'v1slow', tau: slow(9.95, 11.6, SNAP - 0.12, SNAP + 0.42), slowmo: true });
  S(11.6, 13.9, move({ pos: w(O1, -1.5, 5.0, 10), target: w(O1, 2.6, 2.6, 0), fov: 30 }, { pos: w(O1, -0.6, 4.6, 8.2), target: w(O1, 2.5, 2.6, 0), fov: 29 }, { aperture: 0.0007 }), { name: 'v1nut' });
  // V2
  S(13.9, 15.9, move({ pos: w(O2, -15, 13, 24), target: w(O2, 0.8, 3, 3.5), fov: 32 }, { pos: w(O2, -13, 11, 21), target: w(O2, 0.8, 3, 3.5), fov: 32 }), { name: 'v2' });
  S(15.9, 19.4, move({ pos: w(O2, -12, 8.5, 15), target: w(O2, 1.0, 3.6, 7.4), fov: 30 }, { pos: w(O2, -10, 7.5, 13), target: w(O2, 1.0, 3.6, 7.4), fov: 30 }, { aperture: 0.0005 }), { name: 'v2gears' });
  S(19.4, 22.0, move({ pos: w(O2, -6, 11, 9), target: w(O2, 0, 3.0, 1.2), fov: 30 }, { pos: w(O2, -5, 9.5, 7.5), target: w(O2, 0, 3.0, 1.0), fov: 30 }, { aperture: 0.0005 }), { name: 'v2squeeze' });
  S(22.0, 23.3, move({ pos: w(O2, -6.5, 4.4, 10.5), target: w(O2, 0, 2.7, 7.0), fov: 26 }, { pos: w(O2, -5.8, 4.0, 9.8), target: w(O2, 0, 2.7, 7.0), fov: 26 }, { hand: 0.3, aperture: 0.0007 }), { name: 'v2slow', tau: slow(22.0, 23.3, 21.04, 21.52), slowmo: true });
  const s12 = S(23.3, 26.3, () => () => ({}), { name: 'v2roll' });
  s12.cam = (t) => {
    const s = ROLL(Math.max(0, t - POP));
    const wx = t < POP ? O2.x : s.p.x;
    const fx = Math.min(wx, 36);
    const sh = shake(t), hd = hand(t, 0.6);
    const k = ss(t, 23.3, POP);
    return {
      pos: add(add([fx - 4, 2.2 + (4.3 - k * 1.2) * 2.3, 0.6 + (14.4 - k * 2) * 2.3], sh), hd), target: add([fx, 2.2, 0.6], sh),
      fov: 32, aperture: 0.0004,
    };
  };
  // V3
  S(26.3, 28.0, move({ pos: w(O3, 15, 19, 24), target: w(O3, 0, 8.5, 0), fov: 36 }, { pos: w(O3, 13, 17, 21), target: w(O3, 0, 8.5, 0), fov: 36 }, { aperture: 0.00015, dist: 1.4 }), { name: 'v3' });
  S(28.0, 30.4, move({ pos: w(O3, 6.5, 22.5, 7.5), target: w(O3, -0.3, 16.5, -0.8), fov: 30 }, { pos: w(O3, 5.0, 19.5, 8.0), target: w(O3, 0, 13.5, 0), fov: 32 }, { aperture: 0.0004 }), { name: 'v3worm' });
  S(30.4, 33.7, move({ pos: w(O3, 9, 9, 15), target: w(O3, 0, 5.5, 0), fov: 32 }, { pos: w(O3, 7.5, 6.5, 12), target: w(O3, 0, 3.8, 0), fov: 30 }, { aperture: 0.0004 }), { name: 'v3press' });
  S(33.7, 34.75, move({ pos: w(O3, 3.6, 3.6, 8.6), target: w(O3, 0, 2.9, 0), fov: 26 }, { pos: w(O3, 3.1, 3.4, 7.6), target: w(O3, 0, 2.9, 0), fov: 26 }, { ease: (x) => x, aperture: 0.0009 }), { name: 'v3tension' });
  S(34.75, 36.3, move({ pos: w(O3, 6, 4.6, 11), target: w(O3, 0, 2.6, 0), fov: 30 }, { pos: w(O3, 7, 5.2, 12.5), target: w(O3, 0, 2.6, 0), fov: 32 }, { hand: 0.3, aperture: 0.0006 }), { name: 'v3crack', tau: slow(34.75, 36.3, CRACK - 0.04, CRACK + 0.5), slowmo: true });
  S(36.3, 38.1, move({ pos: w(O3, 7, 8, 13), target: w(O3, 0, 2.4, 0), fov: 30 }, { pos: w(O3, 6, 7, 11.5), target: w(O3, 0, 2.2, 0), fov: 30 }, { aperture: 0.0005 }), { name: 'v3crush' });
  S(38.1, 40.5, move({ pos: w(O3, 4, 9, 11), target: w(O3, 0, 1.4, 0), fov: 30 }, { pos: w(O3, 2.6, 7.2, 8.0), target: w(O3, 0, 1.2, 0), fov: 30 }, { aperture: 0.0007 }), { name: 'end' });

  const flash = (t) => {
    let f = 0;
    for (const [ti, a, d] of [[9.75, 0.55, 0.16], [34.75, 0.75, 0.2], [21.1, 0.15, 0.08], [3.95, 0.25, 0.1], [13.9, 0.25, 0.1], [26.3, 0.25, 0.1], [2.45, 0.15, 0.08]]) if (t >= ti) f += a * Math.exp(-(t - ti) / d);
    return Math.min(1, f);
  };

  // =================================================================== annotations
  const RED = '#ff2a1d', YEL = '#ffd21f';
  const pop = (t, t0, d = 0.18) => { const x = lin(t, t0, t0 + d); return x <= 0 ? 0 : 1 + 0.25 * Math.sin(x * Math.PI) * (1 - x) * 2 + 0 * x; };
  const appear = (t, t0, t1) => (t < t0 || t > t1 ? 0 : Math.min(lin(t, t0, t0 + 0.12), 1 - lin(t, t1 - 0.15, t1)));
  function ring(g, x, y, r, k, a = 1) {
    if (k <= 0) return;
    g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.lineJoin = 'round';
    const turn = 1.12 * Math.PI * 2 * k, start = -1.9;
    const path = () => { g.beginPath(); for (let i = 0; i <= 64; i++) { const th = start + (turn * i) / 64; const rr = r * (1 + 0.05 * Math.sin(th * 3 + 1) + 0.04 * (i / 64)); const px = x + Math.cos(th) * rr * 1.08, py = y + Math.sin(th) * rr * 0.9; i ? g.lineTo(px, py) : g.moveTo(px, py); } };
    path(); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 17; g.stroke();
    path(); g.strokeStyle = RED; g.lineWidth = 11; g.stroke();
    g.restore();
  }
  function arrow(g, x0, y0, x1, y1, k, color = RED, bendK = 0.25) {
    if (k <= 0) return;
    const mx = (x0 + x1) / 2 - (y1 - y0) * bendK, my = (y0 + y1) / 2 + (x1 - x0) * bendK;
    const pt = (u) => [(1 - u) ** 2 * x0 + 2 * (1 - u) * u * mx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * my + u * u * y1];
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const draw = (col, lw) => {
      g.beginPath(); for (let i = 0; i <= 32; i++) { const [px, py] = pt((i / 32) * k); i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.strokeStyle = col; g.lineWidth = lw; g.stroke();
      const [ex, ey] = pt(k), [bx, by] = pt(Math.max(0, k - 0.06)); const an = Math.atan2(ey - by, ex - bx);
      g.beginPath(); g.moveTo(ex + Math.cos(an) * 6, ey + Math.sin(an) * 6);
      g.lineTo(ex + Math.cos(an + 2.5) * 46, ey + Math.sin(an + 2.5) * 46); g.moveTo(ex + Math.cos(an) * 6, ey + Math.sin(an) * 6);
      g.lineTo(ex + Math.cos(an - 2.5) * 46, ey + Math.sin(an - 2.5) * 46); g.stroke();
    };
    draw('rgba(0,0,0,0.45)', 18); draw(color, 11);
    g.restore();
  }
  function label(g, text, x, y, { size = 64, color = '#fff', bg = null, rot = 0, s = 1, a = 1, font = 'Anton' } = {}) {
    if (s <= 0 || a <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.font = `400 ${size}px "${font}"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (bg) { const wdt = g.measureText(text).width + size * 0.6, h = size * 1.3; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-wdt / 2 + 6, -h / 2 + 8, wdt, h); g.fillStyle = bg; g.fillRect(-wdt / 2, -h / 2, wdt, h); g.fillStyle = color; g.fillText(text, 0, size * 0.04); }
    else { g.lineWidth = size * 0.2; g.strokeStyle = '#0d0c0b'; g.strokeText(text, 0, 3); g.fillStyle = color; g.fillText(text, 0, 0); }
    g.restore();
  }
  function badge(g, t, t0, t1, v, name, W) {
    const a = appear(t, t0, t1); if (!a) return;
    const s = pop(t, t0, 0.22);
    g.save(); g.globalAlpha = a; g.translate(W / 2, 330); g.scale(s, s);
    g.font = '400 92px "Anton"'; const w1 = g.measureText(v).width; g.font = '400 70px "Anton"'; const w2 = g.measureText(name).width;
    const tw = w1 + w2 + 110;
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(-tw / 2 + 8, -62, tw, 132);
    g.fillStyle = YEL; g.fillRect(-tw / 2, -70, w1 + 50, 132);
    g.fillStyle = '#111'; g.fillRect(-tw / 2 + w1 + 50, -70, tw - w1 - 50, 132);
    g.textBaseline = 'middle'; g.font = '400 92px "Anton"'; g.fillStyle = '#111'; g.fillText(v, -tw / 2 + 25, -2);
    g.font = '400 70px "Anton"'; g.fillStyle = '#fff'; g.fillText(name, -tw / 2 + w1 + 80, -2);
    g.restore();
  }
  function stamp(g, text, x, y, t, t0, t1, color = RED) {
    const a = appear(t, t0, t1); if (!a) return;
    const k = lin(t, t0, t0 + 0.14), s = 1.7 - 0.7 * k;
    g.save(); g.globalAlpha = a * (0.4 + 0.6 * k); g.translate(x, y); g.rotate(-0.16); g.scale(s, s);
    g.font = '400 130px "Anton"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const wdt = g.measureText(text).width + 70;
    g.lineWidth = 12; g.strokeStyle = color; g.strokeRect(-wdt / 2, -88, wdt, 176);
    g.fillStyle = color; g.fillText(text, 0, 4);
    g.restore();
  }
  function slowTag(g, t, shot, W) {
    if (!shot.slowmo) return;
    const a = appear(t, shot.t0, shot.t1);
    g.save(); g.globalAlpha = a;
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(W - 360, 440, 300, 76);
    g.fillStyle = (Math.floor(t * 2.5) % 2) ? RED : '#7a1410'; g.beginPath(); g.arc(W - 322, 478, 13, 0, Math.PI * 2); g.fill();
    g.font = '400 50px "Anton"'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText('SLOW-MO', W - 296, 480);
    g.restore();
  }
  function dimension(g, p0, p1, text, k, color, up = -70) {
    if (k <= 0) return;
    const [x0, y0] = p0, [x1, y1] = p1;
    const xe = x0 + (x1 - x0) * k, ye = y0 + (y1 - y0) * k;
    g.save(); g.lineCap = 'round';
    for (const [col, lw] of [['rgba(0,0,0,0.5)', 14], [color, 8]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      g.beginPath(); g.moveTo(x0, y0 + up); g.lineTo(xe, ye + up); g.stroke();
      g.beginPath(); g.moveTo(x0, y0 + up - 26); g.lineTo(x0, y0 + up + 26); g.stroke();
      if (k >= 1) { g.beginPath(); g.moveTo(x1, y1 + up - 26); g.lineTo(x1, y1 + up + 26); g.stroke(); }
    }
    g.restore();
    if (k >= 0.6) label(g, text, (x0 + x1) / 2, (y0 + y1) / 2 + up - 62, { size: 58, color, s: pop(k, 0.6, 0.4) || 1 });
  }

  const overlay = (g, t, W, H, project, shot) => {
    const at = (p) => project([p.x, p.y, p.z]);
    slowTag(g, t, shot, W);
    // hook
    if (shot.name === 'hook') {
      const [x, y] = at(O1.clone().add(NUT1));
      ring(g, x, y, 250, ss(t, 1.15, 1.6));
      label(g, 'ONE WALNUT', W / 2, 360, { size: 104, color: YEL, s: pop(t, 0.35) });
    }
    if (shot.name === 'lineup') {
      [[O1, 'V1', 2.6, 6.5], [O2, 'V2', 2.9, 8.5], [O3, 'V3', 3.2, 21]].forEach(([o, n, t0, hgt]) => {
        const [x, y] = at(o.clone().add(V(0, hgt, 0)));
        label(g, n, x, y - 40, { size: 84, color: '#111', bg: YEL, s: pop(t, t0) });
      });
    }
    badge(g, t, 3.95, 6.1, 'V1', 'THE LEVER', W);
    badge(g, t, 13.9, 15.8, 'V2', 'GEARS', W);
    badge(g, t, 26.3, 27.9, 'V3', 'WORM DRIVE', W);
    if (shot.name === 'v1side') {
      const piv = at(O1.clone().add(V(0, HP, 0))), end = at(O1.clone().add(V(11.2, HP, 0))), nut = at(O1.clone().add(V(2.4, HP, 0)));
      dimension(g, piv, end, 'LONG ARM', ss(t, 6.3, 6.75), YEL, -95);
      dimension(g, piv, nut, 'SHORT ARM', ss(t, 7.1, 7.45), '#ffffff', 150);
    }
    if (shot.name === 'v1bend') {
      const [x, y] = at(O1.clone().add(V(3.6, HP, 0)));
      ring(g, x, y, 120, ss(t, 8.5, 8.9));
    }
    if (shot.name === 'v1nut') {
      const [x, y] = at(O1.clone().add(NUT1));
      ring(g, x, y, 230, ss(t, 11.9, 12.3));
      label(g, '0% DAMAGE', x, y - 300, { size: 78, color: '#fff', s: pop(t, 12.4) });
      stamp(g, 'FAIL', W / 2, H * 0.53, t, 13.0, 13.9);
    }
    if (shot.name === 'v2gears') {
      const b = at(V(1.35, Bm.y, Bm.z).add(O2)), aa = at(V(1.35, A.y, A.z).add(O2));
      ring(g, b[0], b[1], 95, ss(t, 17.05, 17.4));
      label(g, 'TINY', b[0] + 150, b[1] - 130, { size: 62, color: '#fff', s: pop(t, 17.1) });
      ring(g, aa[0], aa[1], 250, ss(t, 18.2, 18.6));
      label(g, 'GIANT', aa[0] - 180, aa[1] + 270, { size: 62, color: '#fff', s: pop(t, 18.3) });
      label(g, '5× TORQUE', W / 2, 520, { size: 96, color: YEL, s: pop(t, 19.7) });
    }
    if (shot.name === 'v2squeeze') {
      const n = at(O2.clone().add(NUT2)), j = at(O2.clone().add(V(0, 3.1, 4.5)));
      arrow(g, j[0] + 160, j[1] + 160, n[0] + 110, n[1] + 40, ss(t, 19.9, 20.3), RED, -0.2);
      if (t > 21.1) label(g, 'SKIP!', W / 2 + 160, 560, { size: 120, color: RED, s: pop(t, 21.1), rot: -0.1 });
    }
    if (shot.name === 'v2slow') {
      const m = at(O2.clone().add(V(0, 2.45, 7.0)));
      ring(g, m[0], m[1], 170, ss(t, 22.1, 22.5));
    }
    if (shot.name === 'v2roll') {
      if (t > POP + 0.1 && t < 25.3) { const n = at(nut2.getWorldPosition(new THREE.Vector3())); arrow(g, n[0] - 330, n[1] - 300, n[0] - 70, n[1] - 90, ss(t, POP + 0.1, POP + 0.4), RED, 0.15); }
      stamp(g, 'FAIL', W / 2, H * 0.5, t, 25.75, 26.3);
    }
    if (shot.name === 'v3worm') {
      const wv = at(O3.clone().add(V(0, 17.66, -1.66)));
      ring(g, wv[0], wv[1], 150, ss(t, 28.3, 28.7));
      label(g, 'WORM', wv[0] - 40, wv[1] - 210, { size: 66, color: '#fff', s: pop(t, 28.35) });
      const top = at(O3.clone().add(V(0, 16.2, 0))), bot = at(O3.clone().add(V(0, 11.5, 0)));
      arrow(g, top[0] + 170, top[1], bot[0] + 140, bot[1], ss(t, 29.45, 29.9), YEL, -0.25);
    }
    if (shot.name === 'v3press') {
      label(g, 'SELF-LOCKING', W / 2, 520, { size: 86, color: '#111', bg: YEL, s: pop(t, 31.1) });
      const p = at(O3.clone().add(V(4.5, plateY(t) + 0.5, 0)));
      arrow(g, p[0] + 140, p[1] - 220, p[0] + 140, p[1] + 60, ss(t, 32.7, 33.0), RED, 0.0001);
    }
    if (shot.name === 'end') {
      const c = at(O3.clone().add(V(0, 1.3, 0)));
      ring(g, c[0], c[1], 260, ss(t, 39.2, 39.6));
      const a = lin(t, 38.25, 38.4);
      label(g, 'IT WORKS.', W / 2, 420, { size: 150, color: '#fff', s: pop(t, 38.25), a });
      label(g, 'MAYBE.', W / 2, 580, { size: 150, color: YEL, s: pop(t, 38.75), a: lin(t, 38.75, 38.85), rot: -0.05 });
    }
  };

  return { shots, update, overlay, flash };
}
