// Builds the whole episode timeline: camera moves through the hall, flies into each
// exhibit until it fills the screen, hands over to the full-screen exhibit view while the
// narrator speaks (and archival film plays), then pulls back and travels to the next one.
//
// The same timeline produces the audio schedule (where each narration clip and each piece
// of original film sound starts) and the YouTube chapter list.
import * as THREE from 'three';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeInOutCubic = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const easeInOutSine = (x) => -(Math.cos(Math.PI * clamp01(x)) - 1) / 2;
const easeInQuad = (x) => clamp01(x) ** 2;
const easeOutQuad = (x) => 1 - (1 - clamp01(x)) ** 2;

const DEFAULTS = {
  travel: 3.6,     // walking between exhibits
  look: 2.2,       // standing in front of the frame, reading the label
  zoomIn: 2.6,     // flying into the frame
  zoomOut: 2.4,    // pulling back out
  fade: 0.7,       // cross-fade between 3D frame and full-screen view
  narrLead: 0.9,   // narration starts this long after the zoom-in begins
  tail: 1.6,       // silence after narration before pulling out
  featureGap: 0.5, // pause between narration and original film sound
  introPre: 2.0,
  outroPush: 7,
};

const pose = (pos, target) => ({ pos: pos.clone(), target: target.clone() });
const lerpPose = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), target: a.target.clone().lerp(b.target, k) });

export function estimateSeconds(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).length / 2.45 + 0.6;
}

export function buildTimeline(layout, episode, durations, { aspect, fov }) {
  const T = { ...DEFAULTS, ...(episode.timing || {}) };
  const eye = layout.eye;
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  const containDist = (w, h) => Math.max((h / 2) / tanV, (w / 2) / (tanV * aspect));
  const dur = (key, text) => (durations && durations[key] != null ? durations[key] : estimateSeconds(text));

  const segs = [];
  const audio = [];
  const chapters = [];
  let now = 0;
  const add = (d, fn, label) => { segs.push({ start: now, dur: d, fn, label }); now += d; };
  let last = null;

  const travelTo = (next) => {
    const a = last; const b = next;
    add(T.travel, (u) => {
      const k = easeInOutCubic(u);
      const p = lerpPose(a, b, k);
      p.pos.x *= 1 - 0.4 * Math.sin(Math.PI * u); // drift toward the middle of the hall
      return { cam: p };
    }, 'travel');
    last = b;
  };

  // ---------- intro ----------
  const titleC = layout.title.clone();
  const introNarr = dur('intro', episode.intro?.narration);
  const introLen = Math.max(9, T.introPre + introNarr + 1.2);
  const i0 = pose(new THREE.Vector3(0, eye + 0.1, layout.zStart - 1.0), titleC.clone().setY(1.95));
  const i1 = pose(new THREE.Vector3(0, eye + 0.05, layout.zStart - 5.5), titleC.clone().setY(1.85));
  chapters.push({ t: 0, name: 'Welcome' });
  if (episode.intro?.narration) audio.push({ kind: 'narration', key: 'intro', at: T.introPre });
  add(introLen, (u) => ({ cam: lerpPose(i0, i1, easeInOutSine(u)), black: 1 - easeOutQuad(u * introLen / 2.0) }), 'intro');
  last = i1;

  // ---------- one stop: look, fly in, full-screen view, fly out ----------
  const stop = ({ key, approachFar, approachNear, close, media, info, chapter }) => {
    chapters.push({ t: now, name: chapter });
    travelTo(approachFar);
    add(T.look, (u) => ({ cam: lerpPose(approachFar, approachNear, easeInOutSine(u)) }), 'look');
    last = approachNear;

    const narrSec = dur(key, media.narration);
    const zoomStart = now;
    const narrAt = zoomStart + T.narrLead;
    const ovStart = zoomStart + T.zoomIn - T.fade;
    if (media.narration) audio.push({ kind: 'narration', key, at: narrAt });

    const feat = media.video?.feature;
    const featLen = feat ? feat.to - feat.from : 0;
    const featAt = narrAt + narrSec + (feat ? T.featureGap : 0);
    const viewEnd = featAt + featLen + T.tail;
    const viewLen = Math.max(3, viewEnd - ovStart);
    if (feat) audio.push({ kind: 'clip', src: media.video.src, from: feat.from, to: feat.to, at: featAt });

    // video time as a function of tau (seconds since the view appeared):
    // the film reaches feature.from exactly when its original sound starts; before
    // that it plays the lead-in, holding the first frame if the narration is longer.
    const tauFeat = featAt - ovStart;
    const videoTime = media.video
      ? (tau) => (feat ? Math.max(media.video.start ?? 0, feat.from - (tauFeat - tau)) : (media.video.start ?? 0) + tau)
      : null;

    const view = (tau, alpha) => ({ key, tau, dur: viewLen, alpha, info, videoTime: videoTime ? videoTime(tau) : null });

    add(T.zoomIn, (u) => {
      const t = u * T.zoomIn;
      const cam = lerpPose(approachNear, close, easeInOutCubic(u));
      const a = easeInOutSine((t - (T.zoomIn - T.fade)) / T.fade);
      return { cam, view: a > 0 ? view(t - (T.zoomIn - T.fade), a) : null };
    }, 'zoomIn');
    const holdLen = viewLen - T.fade;
    add(holdLen, (u) => ({ cam: close, view: view(T.fade + u * holdLen, 1) }), 'view');
    const back = pose(approachNear.pos.clone().lerp(close.pos, -0.15), approachNear.target);
    add(T.zoomOut, (u) => {
      const t = u * T.zoomOut;
      const a = 1 - easeInOutSine(t / T.fade);
      const k = easeInOutCubic((t - T.fade * 0.5) / (T.zoomOut - T.fade * 0.5));
      return { cam: lerpPose(close, back, k), view: a > 0 ? view(viewLen + t, a) : null };
    }, 'zoomOut');
    last = back;
  };

  // ---------- wall exhibits ----------
  episode.exhibits.forEach((ex, i) => {
    const L = layout.exhibits[i];
    const d = Math.max(2.2, Math.min(3.4, ((L.halfWidth / 2 + 0.35) / 0.82) / (tanV * aspect)));
    const approachFar = pose(L.focus.clone().addScaledVector(L.normal, d + 0.35).addScaledVector(L.right, -0.1).setY(eye), L.focus);
    const approachNear = pose(L.focus.clone().addScaledVector(L.normal, d).setY(eye), L.focus.clone().addScaledVector(L.right, 0.03));
    const cd = containDist(L.pw, L.ph);
    const close = pose(L.centre.clone().addScaledVector(L.normal, cd), L.centre);
    stop({
      key: `ex${i + 1}`, approachFar, approachNear, close, media: ex,
      info: { date: ex.date, title: ex.title, credit: ex.creditShort || ex.credit }, chapter: ex.chapter || ex.title,
    });
  });

  // ---------- vitrine (the television) ----------
  if (episode.vitrine) {
    const v = layout.vitrine; const s = layout.screen;
    const approachFar = pose(new THREE.Vector3(v.x + 0.5, eye - 0.05, v.z + 2.7), s.centre);
    const approachNear = pose(new THREE.Vector3(v.x + 0.15, eye - 0.1, v.z + 2.15), s.centre);
    const close = pose(s.centre.clone().addScaledVector(s.normal, containDist(s.w, s.h) * 1.02), s.centre);
    stop({
      key: 'vitrine', approachFar, approachNear, close, media: episode.vitrine,
      info: { date: episode.vitrine.date, title: episode.vitrine.title, credit: episode.vitrine.creditShort || episode.vitrine.credit },
      chapter: episode.vitrine.chapter || episode.vitrine.title,
    });
  }

  // ---------- outro: title wall, a last picture, fade out ----------
  chapters.push({ t: now, name: episode.outro?.chapter || 'Epilogue' });
  const o0 = pose(new THREE.Vector3(0.6, eye, layout.zEnd + 5.2), titleC.clone().setY(2.35));
  const o1 = pose(new THREE.Vector3(0.1, eye + 0.05, layout.zEnd + 4.0), titleC.clone().setY(2.45));
  travelTo(o0);
  add(1.2, () => ({ cam: o0 }), 'settle');
  if (episode.outro?.image || episode.outro?.video) {
    const outNarr = dur('outro', episode.outro.narration);
    const fadeIn = 1.2;
    const len = fadeIn + 0.6 + outNarr + T.tail;
    if (episode.outro.narration) audio.push({ kind: 'narration', key: 'outro', at: now + fadeIn + 0.6 });
    const info = { date: episode.outro.date, title: episode.outro.title, credit: episode.outro.creditShort || episode.outro.credit };
    const v = (tau, a) => ({ key: 'outro', tau, dur: len + fadeIn, alpha: a, info, videoTime: null });
    add(len, (u) => ({ cam: o0, view: v(u * len, easeInOutSine(u * len / fadeIn)) }), 'outroView');
    add(fadeIn, (u) => ({ cam: o0, view: v(len + u * fadeIn, 1 - easeInOutSine(u)) }), 'outroFade');
  }
  const closing = dur('closing', episode.outro?.closing);
  if (episode.outro?.closing) audio.push({ kind: 'narration', key: 'closing', at: now + 0.6 });
  const pushLen = Math.max(T.outroPush, closing + 3.5);
  add(pushLen, (u) => ({ cam: lerpPose(o0, o1, easeInOutSine(u)), black: easeInQuad((u * pushLen - (pushLen - 2.6)) / 2.6) }), 'push');

  const duration = now;
  function at(t) {
    t = Math.max(0, Math.min(duration - 1e-6, t));
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].start <= t) lo = mid; else hi = mid - 1; }
    const s = segs[lo];
    return s.fn((t - s.start) / s.dur);
  }
  return { duration, at, audio, chapters };
}
