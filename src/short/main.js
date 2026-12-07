// Vertical Shorts engine. An episode is a shot list: 3D sets, archival film clips and
// title cards, all printed through one look (src/short/linocut.js), with word-by-word
// captions on top. Same record/encode interface as the museum (window.museumReady),
// so scripts/record.mjs and render-parallel.mjs can render it.
import * as THREE from 'three';
import '@fontsource/anton/400.css';
import '@fontsource/unifrakturmaguntia/400.css';
import '@fontsource/special-elite/400.css';
import '@fontsource/permanent-marker/400.css';
import { encodeEpisode, sliceBase64 } from '../encode.js';
import { LinocutPipeline } from './linocut.js';

const params = new URLSearchParams(location.search);
const id = params.get('episode') || 'iommi';
const recording = params.has('record');
const W = Number(params.get('w') || 1080);
const H = Number(params.get('h') || 1920);
const base = `${import.meta.env.BASE_URL}shorts/${id}`;
const episodes = import.meta.glob('./episodes/*.js');

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: recording });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#000');
scene.fog = new THREE.FogExp2('#000', 0);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 150);
const lino = new LinocutPipeline(renderer, W, H);

// 2D canvases: one for title cards (printed by the linocut pass), one for captions on top
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cardCanvas = mkCanvas(W, H);
const cardTex = new THREE.CanvasTexture(cardCanvas); cardTex.colorSpace = THREE.NoColorSpace;
const layer = mkCanvas(W, H);
const lg = layer.getContext('2d');
const layerTex = new THREE.CanvasTexture(layer); layerTex.colorSpace = THREE.SRGBColorSpace;
layerTex.minFilter = THREE.LinearFilter; layerTex.generateMipmaps = false;
const layerScene = new THREE.Scene();
layerScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: layerTex } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }',
})));
const layerCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---- captions: short phrases, current word in red
function buildCaptions(words, offset) {
  const groups = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push({ ...w, s: w.s + offset, e: w.e + offset });
    if (/[.?!,]$/.test(w.w) || cur.length === 3 || i === words.length - 1) { groups.push(cur); cur = []; }
  });
  groups.forEach((gr, i) => { gr.t0 = gr[0].s - 0.05; gr.t1 = groups[i + 1] ? Math.min(groups[i + 1][0].s - 0.05, gr.at(-1).e + 0.6) : gr.at(-1).e + 0.6; });
  return groups;
}
function drawCaptions(groups, t, highlight) {
  const gr = groups.find((x) => t >= x.t0 && t < x.t1);
  if (!gr) return;
  const k = Math.min(1, (t - gr.t0) / 0.12);
  const size = 68;
  // soft ink shade behind the caption so it reads on bright frames
  lg.save(); lg.globalAlpha = k;
  lg.translate(W / 2, H * 0.7); lg.scale(1, 0.28);
  const sh = lg.createRadialGradient(0, 0, 0, 0, 0, W * 0.6);
  sh.addColorStop(0, 'rgba(10,8,7,0.45)'); sh.addColorStop(0.6, 'rgba(10,8,7,0.2)'); sh.addColorStop(1, 'rgba(10,8,7,0)');
  lg.fillStyle = sh; lg.fillRect(-W, -W * 0.6, 2 * W, 1.2 * W); lg.restore();
  lg.save();
  lg.translate(W / 2, H * 0.7 + (1 - k) * 10);
  lg.globalAlpha = k;
  lg.font = `400 ${size}px "Anton"`;
  lg.textBaseline = 'middle';
  const parts = gr.map((w) => w.w.toUpperCase());
  const widths = parts.map((p) => lg.measureText(p).width);
  const gap = size * 0.26;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  let x = -total / 2;
  parts.forEach((p, i) => {
    const active = t >= gr[i].s && (i === parts.length - 1 || t < gr[i + 1].s);
    lg.lineJoin = 'round'; lg.lineWidth = 10; lg.strokeStyle = '#15110f'; lg.strokeText(p, x, 0);
    lg.fillStyle = active ? highlight : '#efe6d2'; lg.fillText(p, x, 0);
    x += widths[i] + gap;
  });
  lg.restore();
}

async function init() {
  await Promise.all(['400 64px "Anton"', '400 64px "UnifrakturMaguntia"', '400 64px "Special Elite"', '400 64px "Permanent Marker"'].map((f) => document.fonts.load(f)));
  const { meta, setup } = await episodes[`./episodes/${id}.js`]();
  const ep = setup(scene);
  const words = await (await fetch(`${base}/audio/words.json`)).json();
  const captions = buildCaptions(words, meta.narrationOffset || 0);
  const duration = meta.duration;

  // archival clips
  const videos = {};
  // each clip gets its own canvas + texture; aspect = display aspect (archive film is anamorphic)
  await Promise.all(Object.entries(ep.clips || {}).map(([k, def]) => new Promise((res, rej) => {
    const { src, aspect } = typeof def === 'string' ? { src: def } : def;
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    v.src = `${base}/${src}`;
    v.addEventListener('loadeddata', () => {
      const cw = Math.min(1920, v.videoWidth), ch = Math.round(cw * v.videoHeight / v.videoWidth);
      const canvas = mkCanvas(cw, ch);
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      videos[k] = { v, canvas, ctx: canvas.getContext('2d'), tex, aspect: aspect || v.videoWidth / v.videoHeight };
      res();
    }, { once: true });
    v.addEventListener('error', () => rej(new Error(`video ${src}`)), { once: true });
  })));
  const seek = (v, time, exact) => new Promise((res) => {
    if (!exact) { if (Math.abs(v.currentTime - time) > 0.25) v.currentTime = time; if (v.paused) v.play().catch(() => {}); res(); return; }
    if (Math.abs(v.currentTime - time) < 0.001 && v.readyState >= 2) { res(); return; }
    v.addEventListener('seeked', () => res(), { once: true });
    v.currentTime = time;
  });

  // still photographs (public domain / CC BY), moved with a slow push or pan
  const photos = {};
  const loader = new THREE.TextureLoader();
  await Promise.all(Object.entries(ep.photos || {}).map(([k, src]) => loader.loadAsync(`${base}/${src}`).then((tx) => {
    tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 4;
    photos[k] = { tex: tx, aspect: tx.image.width / tx.image.height };
  })));
  // crop of an image of the given aspect: z = visible fraction of its height, c = centre (x right, y down)
  const frame = (aspect, shot, f) => {
    const z = shot.zoom[0] + (shot.zoom[1] - shot.zoom[0]) * f;
    const c = Array.isArray(shot.center[0]) ? [0, 1].map((i) => shot.center[0][i] + (shot.center[1][i] - shot.center[0][i]) * f) : shot.center;
    const sx = (W / H) / aspect * z, sy = z;
    const clamp = (o, s) => (s >= 1 ? (1 - s) / 2 : Math.min(1 - s, Math.max(0, o)));
    return xf.set(sx, sy, clamp(c[0] - sx / 2, sx), clamp(1 - c[1] - sy / 2, sy));
  };
  const progress = (shot, t) => { const x = Math.min(1, Math.max(0, (t - shot.t0) / (shot.t1 - shot.t0))); return shot.linear ? x : x * x * (3 - 2 * x) * 0.5 + x * 0.5; };

  const cg = cardCanvas.getContext('2d');
  const xf = new THREE.Vector4();
  let activeClip = null;

  const renderAt = async (t, exact = recording) => {
    const shot = ep.shots.find((s) => t >= s.t0 && t < s.t1) || ep.shots.at(-1);
    const base_ = typeof shot.look === 'function' ? shot.look(t) : shot.look;
    const look = { ...base_, flood: ep.flood ? ep.flood(t) : 0, debugRaw: params.has('raw') ? 1 : 0 };
    for (const k in ep.sets) ep.sets[k].group.visible = k === shot.set;
    if (shot.clip) {
      const c = videos[shot.clip], v = c.v;
      if (activeClip && activeClip !== v) activeClip.pause();
      activeClip = v;
      await seek(v, Math.min(shot.from + (t - shot.t0) * (shot.rate || 1), v.duration - 0.04), exact);
      c.ctx.drawImage(v, 0, 0, c.canvas.width, c.canvas.height);
      c.tex.needsUpdate = true;
      lino.renderImage(c.tex, frame(c.aspect, shot, progress(shot, t)), look, t);
    } else if (shot.photo) {
      if (activeClip) { activeClip.pause(); activeClip = null; }
      const ph = photos[shot.photo];
      lino.renderImage(ph.tex, frame(ph.aspect, shot, progress(shot, t)), look, t);
    } else {
      if (activeClip) { activeClip.pause(); activeClip = null; }
      if (shot.card) {
        ep.card(shot.card, cg, t, W, H);
        cardTex.needsUpdate = true;
        lino.renderImage(cardTex, xf.set(1, 1, 0, 0), look, t);
      } else {
        shot.update?.(t);
        const c = shot.cam(t);
        let pos = c.pos;
        const sh = shot.shake?.(t) || 0;
        if (sh) { const s1 = Math.sin(t * 91.7) * sh, s2 = Math.sin(t * 73.3 + 1) * sh; pos = [pos[0] + s1, pos[1] + s2, pos[2]]; }
        camera.position.set(...pos);
        camera.lookAt(...c.target);
        if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
        const set = ep.sets[shot.set];
        scene.fog.color.set(set.fog[0]); scene.fog.density = set.fog[1];
        renderer.shadowMap.needsUpdate = true;
        lino.render3D(scene, camera, look, t);
      }
    }
    lg.clearRect(0, 0, W, H);
    ep.overlay?.(lg, t, W, H);
    drawCaptions(captions, t, meta.captionHighlight);
    layerTex.needsUpdate = true;
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(layerScene, layerCam);
    renderer.autoClear = ac;
  };

  let encoded = null;
  const api = {
    duration, renderAt, chapters: [], audio: [],
    episode: { title: 'Rock Lore', subtitle: meta.title },
    async encode({ fps, bitrate, from, to }) {
      encoded = await encodeEpisode({ canvas: renderer.domElement, renderAt, duration, fps, bitrate, from, to, onProgress: window.reportProgress });
      return encoded.length;
    },
    readChunk: (o, l) => sliceBase64(encoded, o, l),
  };
  window.museum = api;

  if (recording) {
    document.getElementById('start')?.remove(); document.getElementById('hud')?.remove();
    await renderAt(0);
    return api;
  }

  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    renderer.domElement.style.width = `${W * s}px`; renderer.domElement.style.height = `${H * s}px`;
  };
  fit(); addEventListener('resize', fit);
  const audio = new Audio(`${base}/audio/mix.m4a`);
  const hud = document.getElementById('hud');
  const start = document.getElementById('start');
  let t = 0, playing = false, last = performance.now(), busy = false;
  const toggle = () => {
    playing = !playing;
    start.style.display = playing ? 'none' : 'flex';
    if (playing) { audio.currentTime = t; audio.play().catch(() => {}); } else { audio.pause(); Object.values(videos).forEach((c) => c.v.pause()); }
  };
  start.addEventListener('click', toggle);
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') toggle();
    if (e.code === 'KeyR') { t = 0; audio.currentTime = 0; }
    if (e.code === 'ArrowRight') { t = Math.min(duration, t + 5); audio.currentTime = t; }
    if (e.code === 'ArrowLeft') { t = Math.max(0, t - 5); audio.currentTime = t; }
  });
  const loop = async (now) => {
    const dt = (now - last) / 1000; last = now;
    if (playing) {
      t = audio.duration ? audio.currentTime : t + dt;
      if (t >= duration) { t = duration - 0.001; toggle(); }
    }
    if (!busy) { busy = true; await renderAt(t, false); busy = false; }
    hud.textContent = `${t.toFixed(1)} / ${duration.toFixed(1)}  ·  Space play/pause · R restart · ←/→ 5 s`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return api;
}

window.museumReady = init();
