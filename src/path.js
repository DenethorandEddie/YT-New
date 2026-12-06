// Turns the museum layout + episode timing into a deterministic camera timeline.
import * as THREE from 'three';

const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;

// A shot is a function u in [0,1] -> { pos, target }.
const dolly = (p0, p1, t0, t1, ease = easeInOutSine) => (u) => {
  const k = ease(u);
  return { pos: p0.clone().lerp(p1, k), target: t0.clone().lerp(t1, k) };
};

export function buildTimeline(layout, timing, aspect = 16 / 9, fov = 40) {
  const segs = [];
  const add = (dur, fn, label) => segs.push({ dur, fn, label });
  const eye = layout.eye;

  // Distance at which a frame + its label fill ~80% of the screen width.
  const vFov = THREE.MathUtils.degToRad(fov);
  const hTan = Math.tan(vFov / 2) * aspect;
  const distFor = (halfW) => Math.max(2.2, Math.min(3.4, (halfW / 0.82) / hTan));

  // Intro: slow push down the hall toward the title wall.
  const titleT = layout.title.clone();
  add(timing.intro, dolly(
    new THREE.Vector3(0, eye + 0.1, layout.zStart - 1.2),
    new THREE.Vector3(0, eye + 0.05, layout.zStart - 3.4),
    titleT.clone().setY(1.9), titleT.clone().setY(1.85),
  ), 'intro');

  const holds = layout.exhibits.map((ex) => {
    const d = distFor(ex.halfWidth / 2 + 0.35);
    const from = ex.focus.clone().addScaledVector(ex.normal, d + 0.25).setY(eye);
    const to = ex.focus.clone().addScaledVector(ex.normal, d - 0.05).setY(eye);
    // gentle lateral drift for life
    from.addScaledVector(ex.right, -0.12);
    to.addScaledVector(ex.right, 0.06);
    return { from, to, t0: ex.focus.clone(), t1: ex.focus.clone().addScaledVector(ex.right, 0.04) };
  });

  // Vitrine: slow arc around the glass case.
  const v = layout.vitrine;
  const arc = (a0, a1, r) => (u) => {
    const a = a0 + (a1 - a0) * easeInOutSine(u);
    return {
      pos: new THREE.Vector3(v.x + Math.sin(a) * r, eye - 0.05, v.z + Math.cos(a) * r),
      target: v.clone().setY(1.28),
    };
  };
  const vitrineShot = arc(-0.6, 1.15, 2.1);

  const outroShot = dolly(
    new THREE.Vector3(0.8, eye, layout.zEnd + 4.9),
    new THREE.Vector3(0.15, eye + 0.05, layout.zEnd + 4.1),
    titleT.clone().setY(2.35), titleT.clone().setY(2.45),
  );

  // Chain: intro -> [move -> hold]* -> move -> vitrine -> move -> outro
  let last = segs[0].fn(1);
  const moveTo = (next) => {
    const a = last; const b = next;
    add(timing.travel, (u) => {
      const k = easeInOutCubic(u);
      const pos = a.pos.clone().lerp(b.pos, k);
      // lift and pull slightly toward the hall centre while travelling
      pos.x *= 1 - 0.35 * Math.sin(Math.PI * u);
      return { pos, target: a.target.clone().lerp(b.target, k) };
    }, 'move');
  };
  for (const h of holds) {
    const fn = dolly(h.from, h.to, h.t0, h.t1);
    moveTo(fn(0));
    add(timing.hold, fn, 'hold');
    last = fn(1);
  }
  moveTo(vitrineShot(0));
  add(timing.vitrine, vitrineShot, 'vitrine');
  last = vitrineShot(1);
  moveTo(outroShot(0));
  add(timing.outro, outroShot, 'outro');

  let acc = 0;
  for (const s of segs) { s.start = acc; acc += s.dur; }
  const duration = acc;

  function at(t) {
    t = Math.max(0, Math.min(duration - 1e-6, t));
    const s = segs.find((x) => t >= x.start && t < x.start + x.dur) || segs[segs.length - 1];
    return s.fn((t - s.start) / s.dur);
  }
  // Chapter list for the YouTube description.
  const chapters = [];
  let ei = 0;
  for (const s of segs) {
    if (s.label === 'intro') chapters.push({ t: s.start, name: 'Intro' });
    if (s.label === 'hold') chapters.push({ t: s.start - timing.travel, idx: ei++ });
    if (s.label === 'vitrine') chapters.push({ t: s.start - timing.travel, name: 'Vitrine' });
    if (s.label === 'outro') chapters.push({ t: s.start - timing.travel, name: 'Outro' });
  }
  return { duration, at, chapters };
}
