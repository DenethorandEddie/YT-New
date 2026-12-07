// "It Works, Maybe" Shorts engine: a realistic 3D workbench, scripted (deterministic)
// machine animation, hand-drawn red annotations and bold captions. Same record/encode
// interface as the museum (window.museumReady), so scripts/record.mjs and
// render-parallel.mjs render it with --page works.html.
import * as THREE from 'three';
import '@fontsource/anton/400.css';
import '@fontsource/permanent-marker/400.css';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { encodeEpisode, sliceBase64 } from '../encode.js';

const params = new URLSearchParams(location.search);
const id = params.get('episode') || 'walnut';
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
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1b1815');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.5, 900);

// ---- post: AO, depth of field, a little bloom, tone map, grade + vignette + grain + flash
const Finish = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, flash: { value: 0 }, res: { value: new THREE.Vector2(W, H) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float time; uniform float flash; uniform vec2 res; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec2 d = vUv - 0.5;
      // a hint of lateral chromatic aberration towards the corners
      float ca = 0.0016 * dot(d, d) * 4.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca).b);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.08);                              // a touch more saturation
      c = c * vec3(1.02, 1.0, 0.97) + vec3(0.0, 0.004, 0.012) * (1.0 - l); // warm highs, teal-ish shadows
      float v = smoothstep(0.95, 0.25, length(d * vec2(res.x / res.y, 1.0)) );
      c *= mix(0.72, 1.0, v);
      c += (hash(floor(vUv * res) + fract(time * 7.13) * 917.0) - 0.5) * 0.022;
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(c, 1.0);
    }`,
};
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H);
gtao.output = GTAOPass.OUTPUT.Default;
gtao.blendIntensity = 0.85;
gtao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1, scale: 1, samples: 12 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
composer.addPass(gtao);
const bokeh = new BokehPass(scene, camera, { focus: 40, aperture: 0.0004, maxblur: 0.008 });
composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.18, 0.4, 0.92));
composer.addPass(new OutputPass());
const finish = new ShaderPass(Finish);
composer.addPass(finish);

// ---- 2D layer for annotations + captions, composited on top
const layer = document.createElement('canvas'); layer.width = W; layer.height = H;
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

const v3 = new THREE.Vector3();
// overlays are laid out on a 1080×1920 canvas whatever the render size
const OW = 1080, OH = 1920;
const project = (p) => { v3.set(p[0], p[1], p[2]).project(camera); return [(v3.x * 0.5 + 0.5) * OW, (0.5 - v3.y * 0.5) * OH]; };

function buildCaptions(words, offset) {
  const groups = []; let cur = [];
  words.forEach((w, i) => {
    cur.push({ ...w, s: w.s + offset, e: w.e + offset });
    if (/[.?!,]$/.test(w.w) || cur.length === 3 || i === words.length - 1) { groups.push(cur); cur = []; }
  });
  groups.forEach((gr, i) => { gr.t0 = gr[0].s - 0.04; gr.t1 = groups[i + 1] ? Math.min(groups[i + 1][0].s - 0.04, gr.at(-1).e + 0.5) : gr.at(-1).e + 0.8; });
  return groups;
}
function drawCaptions(groups, t, hl, y) {
  const gr = groups.find((x) => t >= x.t0 && t < x.t1);
  if (!gr) return;
  const k = Math.min(1, (t - gr.t0) / 0.1);
  const size = 84;
  lg.save();
  lg.translate(OW / 2, y);
  const pop = 0.86 + 0.14 * (1 - (1 - k) ** 3);
  lg.scale(pop, pop);
  lg.font = `400 ${size}px "Anton"`; lg.textBaseline = 'middle'; lg.lineJoin = 'round';
  const parts = gr.map((w) => w.w.replace(/\.\.\.$/, '…').toUpperCase());
  const widths = parts.map((p) => lg.measureText(p).width);
  const gap = size * 0.24, total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  let x = -total / 2;
  parts.forEach((p, i) => {
    const active = t >= gr[i].s && (i === parts.length - 1 || t < gr[i + 1].s);
    lg.save();
    if (active) { lg.translate(x + widths[i] / 2, 0); lg.scale(1.08, 1.08); lg.translate(-(x + widths[i] / 2), 0); }
    lg.lineWidth = 16; lg.strokeStyle = '#0d0c0b'; lg.strokeText(p, x, 4);
    lg.fillStyle = active ? hl : '#ffffff'; lg.fillText(p, x, 0);
    lg.restore();
    x += widths[i] + gap;
  });
  lg.restore();
}

async function init() {
  await Promise.all(['400 64px "Anton"', '400 64px "Permanent Marker"'].map((f) => document.fonts.load(f)));
  const { meta, setup } = await episodes[`./episodes/${id}.js`]();
  const ep = setup(scene, { renderer });
  const words = await (await fetch(`${base}/audio/words.json`)).json();
  const captions = buildCaptions(words, meta.narrationOffset || 0);
  const duration = meta.duration;

  const renderAt = async (t) => {
    const shot = ep.shots.find((s) => t >= s.t0 && t < s.t1) || ep.shots.at(-1);
    const tau = shot.tau ? shot.tau(t) : t;
    ep.update(tau, t, shot);
    const c = shot.cam(t);
    camera.position.set(...c.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(...c.target);
    if (c.roll) camera.rotateZ(c.roll);
    if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    const focus = c.focus ?? camera.position.distanceTo(v3.set(...c.target));
    bokeh.uniforms.focus.value = focus;
    bokeh.uniforms.aperture.value = c.aperture ?? 0.00035;
    bokeh.uniforms.maxblur.value = c.maxblur ?? 0.009;
    finish.uniforms.time.value = t;
    finish.uniforms.flash.value = ep.flash ? ep.flash(t) : 0;
    renderer.shadowMap.needsUpdate = true;
    composer.render();
    lg.clearRect(0, 0, W, H);
    lg.save(); lg.scale(W / OW, H / OH);
    ep.overlay?.(lg, t, OW, OH, project, shot);
    drawCaptions(captions, t, meta.captionHighlight, OH * 0.735);
    lg.restore();
    layerTex.needsUpdate = true;
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(layerScene, layerCam);
    renderer.autoClear = ac;
  };

  let encoded = null;
  const api = {
    duration, renderAt, chapters: [], audio: [],
    episode: { title: 'It Works, Maybe', subtitle: meta.title },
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
  const hud = document.getElementById('hud'), start = document.getElementById('start');
  let t = 0, playing = false, last = performance.now(), busy = false;
  const toggle = () => {
    playing = !playing; start.style.display = playing ? 'none' : 'flex';
    if (playing) { audio.currentTime = t; audio.play().catch(() => {}); } else audio.pause();
  };
  start.addEventListener('click', toggle);
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') toggle();
    if (e.code === 'KeyR') { t = 0; audio.currentTime = 0; }
    if (e.code === 'ArrowRight') { t = Math.min(duration, t + 2); audio.currentTime = t; }
    if (e.code === 'ArrowLeft') { t = Math.max(0, t - 2); audio.currentTime = t; }
  });
  const loop = async (now) => {
    const dt = (now - last) / 1000; last = now;
    if (playing) { t = audio.duration ? audio.currentTime : t + dt; if (t >= duration) { t = duration - 0.001; toggle(); } }
    if (!busy) { busy = true; await renderAt(t); busy = false; }
    hud.textContent = `${t.toFixed(2)} / ${duration.toFixed(1)}  ·  Space · R · ←/→`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return api;
}

window.museumReady = init();
