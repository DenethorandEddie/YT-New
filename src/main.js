import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import { setMaxAnisotropy } from './textures.js';
import { buildMuseum } from './museum.js';
import { buildTimeline } from './path.js';
import { createComposer } from './post.js';
import { encodeEpisode, sliceBase64 } from './encode.js';
import { Overlay } from './overlay.js';

const params = new URLSearchParams(location.search);
const episodeId = params.get('episode') || '1968-earthrise';
const recording = params.has('record');
const W = Number(params.get('w') || 1920);
const H = Number(params.get('h') || 1080);
const FOV = 40;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: recording, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);
setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b0b0d');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 80);

async function init() {
  await Promise.all([
    document.fonts.load('700 64px "Playfair Display"'),
    document.fonts.load('italic 400 64px "Playfair Display"'),
    document.fonts.load('400 32px Inter'),
    document.fonts.load('600 32px Inter'),
  ]);
  const base = `episodes/${episodeId}`;
  const episode = await (await fetch(`${base}/episode.json`)).json();
  document.title = `${episode.title} · ${episode.subtitle}`;
  const layout = await buildMuseum(scene, episode, base);
  // narration lengths measured by scripts/produce.mjs; estimated from word count if absent
  let durations = null;
  try { const r = await fetch(`${base}/audio/durations.json`); if (r.ok) durations = await r.json(); } catch { /* none yet */ }
  const timeline = buildTimeline(layout, episode, durations, { aspect: W / H, fov: FOV });
  const post = createComposer(renderer, scene, camera, W, H);
  const overlay = new Overlay(renderer, W, H);
  await Promise.all([
    ...episode.exhibits.map((ex, i) => overlay.load(`ex${i + 1}`, ex, base)),
    episode.vitrine ? overlay.load('vitrine', episode.vitrine, base) : null,
    episode.outro?.image || episode.outro?.video ? overlay.load('outro', episode.outro, base) : null,
  ]);

  const fit = () => {
    if (recording) { renderer.setSize(W, H, false); post.setSize(W, H); return; }
    const vw = innerWidth, vh = innerHeight;
    const scale = Math.min(vw / W, vh / H);
    renderer.setSize(W, H, false);
    renderer.domElement.style.width = `${W * scale}px`;
    renderer.domElement.style.height = `${H * scale}px`;
    post.setSize(W, H);
  };
  fit();
  addEventListener('resize', fit);

  let shadowsBaked = false;
  let activeVideo = null;
  // Renders the frame at time t. Async because film exhibits seek their video first.
  const renderAt = async (t, exact = recording) => {
    const st = timeline.at(t);
    const view = st.view;
    if (view && view.videoTime != null) await overlay.sync(view.key, view.videoTime, exact);
    if (!exact && (!view || view.videoTime == null) && activeVideo) { overlay.pauseAll(); activeVideo = null; }
    if (view && view.videoTime != null) activeVideo = view.key;
    const fullView = view && view.alpha >= 0.999;
    if (!fullView) {
      camera.position.copy(st.cam.pos);
      camera.lookAt(st.cam.target);
      post.setTime(t);
      post.composer.render();
      // the room is static: bake shadow maps once, then reuse them every frame
      if (!shadowsBaked) { renderer.shadowMap.autoUpdate = false; shadowsBaked = true; }
    }
    if (view) {
      overlay.draw(view.key, view.tau, view.dur, view.info);
      overlay.render({ alpha: view.alpha, black: st.black || 0, time: t, useMap: true });
    } else if (st.black > 0) {
      overlay.render({ alpha: 0, black: st.black, time: t, useMap: false });
    }
  };

  const chapters = timeline.chapters;
  let encoded = null;
  window.museum = {
    duration: timeline.duration, renderAt, chapters, episode, audio: timeline.audio,
    // Encodes the whole tour inside the page; returns the MP4 size in bytes.
    async encode({ fps = 30, bitrate = 16e6, from = 0, to = timeline.duration } = {}) {
      encoded = await encodeEpisode({
        canvas: renderer.domElement, renderAt, duration: timeline.duration, fps, bitrate, from, to,
        onProgress: (i, n, el) => window.reportProgress?.(i, n, el),
      });
      return encoded.length;
    },
    readChunk: (offset, length) => sliceBase64(encoded, offset, length),
  };

  if (recording) { document.getElementById('start')?.remove(); document.getElementById('hud')?.remove(); }

  if (!recording) {
    const hud = document.getElementById('hud');
    // The finished soundtrack (narration + archival sound + music), written by scripts/record.mjs.
    const mix = new Audio(`${base}/audio/mix.m4a`);
    let hasMix = false;
    mix.addEventListener('canplay', () => { hasMix = true; }, { once: true });
    mix.addEventListener('error', () => { hasMix = false; });
    let t = 0, playing = false, lastNow = performance.now();
    const start = document.getElementById('start');
    const toggle = () => {
      playing = !playing;
      start.style.display = playing ? 'none' : 'flex';
      if (!playing) { mix.pause(); overlay.pauseAll(); }
    };
    start.addEventListener('click', toggle);
    addEventListener('keydown', (e) => {
      if (e.code === 'Space') toggle();
      if (e.code === 'KeyR') t = 0;
      if (e.code === 'ArrowRight') t = Math.min(timeline.duration - 0.1, t + 10);
      if (e.code === 'ArrowLeft') t = Math.max(0, t - 10);
    });
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const loop = (now) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
      if (playing) {
        t += dt;
        if (t >= timeline.duration) { t = 0; toggle(); }
        if (hasMix) {
          if (mix.paused) mix.play().catch(() => {});
          if (Math.abs(mix.currentTime - t) > 0.25) mix.currentTime = t;
        }
      }
      renderAt(t, false);
      hud.textContent = `${fmt(t)} / ${fmt(timeline.duration)}   ·   Space: play/pause   R: restart   ←/→: 10 s${hasMix ? '' : '   ·   (no soundtrack yet)'}`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  return window.museum;
}

window.museumReady = init().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f88">${e.stack || e}</pre>`);
  throw e;
});
