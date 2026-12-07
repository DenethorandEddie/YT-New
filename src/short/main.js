// Vertical Shorts engine: a three.js set per scene, a punk-collage layer drawn on a 2D
// canvas, word-by-word captions from the narration timestamps, and the same record/encode
// interface as the museum (window.museumReady), so scripts/record.mjs can render it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import '@fontsource/anton/400.css';
import '@fontsource/unifrakturmaguntia/400.css';
import '@fontsource/special-elite/400.css';
import '@fontsource/permanent-marker/400.css';
import { encodeEpisode, sliceBase64 } from '../encode.js';
import { pop } from './collage.js';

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
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#050308');
scene.fog = new THREE.FogExp2('#0d0a14', 0.07);
const camera = new THREE.PerspectiveCamera(55, W / H, 0.05, 100);

// ---- post: bloom + a gritty finish (grain, vignette, slight colour fringing, purple shadows)
const Finish = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, resolution: { value: new THREE.Vector2(W, H) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float time; uniform vec2 resolution; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec2 d = vUv - 0.5;
      float ca = 0.0016 * length(d) * 2.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca).b);
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(c, c * vec3(0.92, 0.85, 1.12), smoothstep(0.5, 0.0, lum) * 0.6);
      vec2 dd = d * vec2(resolution.x / resolution.y, 1.0);
      c *= mix(0.45, 1.0, smoothstep(0.95, 0.3, length(dd)));
      c += (hash(floor(vUv * resolution) + fract(time * 7.13) * 917.0) - 0.5) * 0.07;
      gl_FragColor = vec4(c, 1.0);
    }`,
};
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.55, 0.62));
composer.addPass(new OutputPass());
const finish = new ShaderPass(Finish);
composer.addPass(finish);

// ---- collage layer, composited on top with its own grain
const layer = document.createElement('canvas');
layer.width = W; layer.height = H;
const g = layer.getContext('2d');
const layerTex = new THREE.CanvasTexture(layer);
layerTex.colorSpace = THREE.SRGBColorSpace;
layerTex.minFilter = THREE.LinearFilter; layerTex.generateMipmaps = false;
const layerMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: { map: { value: layerTex }, time: { value: 0 }, resolution: { value: new THREE.Vector2(W, H) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D map; uniform float time; uniform vec2 resolution; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec4 c = texture2D(map, vUv);
      c.rgb += (hash(floor(vUv * resolution) + fract(time * 5.31) * 613.0) - 0.5) * 0.06 * c.a;
      gl_FragColor = c;
    }`,
});
// premultiplied canvas → straight alpha blending is fine for opaque-ish paper
const layerScene = new THREE.Scene();
layerScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), layerMat));
const layerCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---- captions: up to 3 words per line, current word highlighted
function buildCaptions(words, offset) {
  const groups = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push({ ...w, s: w.s + offset, e: w.e + offset });
    const end = /[.?!,]$/.test(w.w) || cur.length === 3 || i === words.length - 1;
    if (end) { groups.push(cur); cur = []; }
  });
  groups.forEach((gr, i) => { gr.t0 = gr[0].s; gr.t1 = groups[i + 1] ? Math.min(groups[i + 1][0].s, gr.at(-1).e + 0.7) : gr.at(-1).e + 0.7; });
  return groups;
}
function drawCaptions(groups, t, highlight) {
  const gr = groups.find((x) => t >= x.t0 && t < x.t1);
  if (!gr) return;
  const s = 0.85 + 0.15 * pop(t, gr.t0, 0.18);
  const size = 82;
  g.save();
  g.translate(W / 2, H * 0.735); g.scale(s, s);
  g.font = `400 ${size}px "Anton"`;
  g.textBaseline = 'middle';
  const parts = gr.map((w) => w.w.toUpperCase());
  const widths = parts.map((p) => g.measureText(p).width);
  const gap = size * 0.28;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  let x = -total / 2;
  parts.forEach((p, i) => {
    const active = t >= gr[i].s && (i === parts.length - 1 || t < gr[i + 1].s);
    g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#000';
    g.strokeText(p, x, 0);
    g.fillStyle = active ? highlight : '#fbf7ee';
    g.fillText(p, x, 0);
    x += widths[i] + gap;
  });
  g.restore();
}

async function init() {
  await Promise.all(['400 64px "Anton"', '400 64px "UnifrakturMaguntia"', '400 64px "Special Elite"', '400 64px "Permanent Marker"'].map((f) => document.fonts.load(f)));
  const mod = await episodes[`./episodes/${id}.js`]();
  const { meta } = mod;
  const ep = mod.setup(scene);
  const words = await (await fetch(`${base}/audio/words.json`)).json();
  const captions = buildCaptions(words, meta.narrationOffset || 0);
  const duration = meta.duration;

  const renderAt = (t) => {
    const f = ep.frame(t);
    renderer.setRenderTarget(null);
    renderer.setClearColor('#000', 1);
    if (f) {
      camera.position.set(...f.pos);
      camera.lookAt(...f.target);
      if (camera.fov !== f.fov) { camera.fov = f.fov; camera.updateProjectionMatrix(); }
      scene.fog.color.set(f.fog[0]); scene.fog.density = f.fog[1];
      finish.uniforms.time.value = t;
      composer.render();
    } else {
      renderer.clear();
    }
    g.clearRect(0, 0, W, H);
    ep.collage(g, t, W, H);
    drawCaptions(captions, t, meta.captionHighlight);
    layerTex.needsUpdate = true;
    layerMat.uniforms.time.value = t;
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
    renderAt(0);
    return api;
  }

  // live preview, scaled to fit the window
  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    renderer.domElement.style.width = `${W * s}px`; renderer.domElement.style.height = `${H * s}px`;
  };
  fit(); addEventListener('resize', fit);
  const audio = new Audio(`${base}/audio/mix.m4a`);
  const hud = document.getElementById('hud');
  const start = document.getElementById('start');
  let t = 0, playing = false, last = performance.now();
  const toggle = () => {
    playing = !playing;
    start.style.display = playing ? 'none' : 'flex';
    if (playing) { audio.currentTime = t; audio.play().catch(() => {}); } else audio.pause();
  };
  start.addEventListener('click', toggle);
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') toggle();
    if (e.code === 'KeyR') { t = 0; audio.currentTime = 0; }
    if (e.code === 'ArrowRight') { t = Math.min(duration, t + 5); audio.currentTime = t; }
    if (e.code === 'ArrowLeft') { t = Math.max(0, t - 5); audio.currentTime = t; }
  });
  const loop = (now) => {
    const dt = (now - last) / 1000; last = now;
    if (playing) {
      t = audio.duration ? audio.currentTime : t + dt;
      if (t >= duration) { t = duration; toggle(); }
    }
    renderAt(t);
    hud.textContent = `${t.toFixed(1)} / ${duration.toFixed(1)}  ·  Space play/pause · R restart · ←/→ 5 s`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return api;
}

window.museumReady = init();
