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

const params = new URLSearchParams(location.search);
const episodeId = params.get('episode') || '1968';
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
  const timeline = buildTimeline(layout, episode.timing, W / H, FOV);
  const post = createComposer(renderer, scene, camera, W, H);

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
  const renderAt = (t) => {
    const { pos, target } = timeline.at(t);
    camera.position.copy(pos);
    camera.lookAt(target);
    post.setTime(t);
    post.composer.render();
    // the room is static: bake shadow maps once, then reuse them every frame
    if (!shadowsBaked) { renderer.shadowMap.autoUpdate = false; shadowsBaked = true; }
  };

  const chapters = timeline.chapters.map((c) => ({
    t: c.t, name: c.name || episode.exhibits[c.idx].title,
  }));
  let encoded = null;
  window.museum = {
    duration: timeline.duration, renderAt, chapters, episode,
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

  if (!recording) {
    const hud = document.getElementById('hud');
    let t = 0, playing = true, lastNow = performance.now();
    addEventListener('keydown', (e) => {
      if (e.code === 'Space') playing = !playing;
      if (e.code === 'KeyR') t = 0;
      if (e.code === 'ArrowRight') t = Math.min(timeline.duration, t + 5);
      if (e.code === 'ArrowLeft') t = Math.max(0, t - 5);
    });
    const loop = (now) => {
      const dt = (now - lastNow) / 1000; lastNow = now;
      if (playing) t = (t + dt) % timeline.duration;
      renderAt(t);
      hud.textContent = `${t.toFixed(1)} / ${timeline.duration.toFixed(1)} s   ·   Space: pause   R: restart   ←/→: seek`;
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
