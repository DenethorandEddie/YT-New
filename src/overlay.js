// Full-screen "exhibit view": once the camera has flown into a frame, the photo or film
// takes over the screen with a slow Ken Burns move, a lower-third caption and the same
// film grain / vignette as the 3D view. Also used for fades to and from black.
import * as THREE from 'three';

const easeInOut = (x) => -(Math.cos(Math.PI * Math.min(1, Math.max(0, x))) - 1) / 2;

export class Overlay {
  constructor(renderer, w, h) {
    this.renderer = renderer;
    this.w = w; this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.small = document.createElement('canvas');
    this.small.width = Math.round(w / 16); this.small.height = Math.round(h / 16);
    this.sctx = this.small.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
    this.media = new Map();

    this.material = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        map: { value: this.texture }, useMap: { value: 1 }, alpha: { value: 1 }, black: { value: 0 },
        time: { value: 0 }, grain: { value: 0.035 }, vignette: { value: 0.3 },
        resolution: { value: new THREE.Vector2(w, h) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform float useMap, alpha, black, time, grain, vignette; uniform vec2 resolution;
        varying vec2 vUv;
        float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        void main(){
          vec3 c = vec3(0.0);
          if (useMap > 0.5) {
            c = texture2D(map, vUv).rgb;
            vec2 d = (vUv - 0.5) * vec2(resolution.x / resolution.y, 1.0);
            c *= mix(1.0 - vignette, 1.0, smoothstep(1.05, 0.35, length(d)));
            float n = hash(floor(vUv * resolution) + fract(time * 7.13) * 917.0) - 0.5;
            float lum = dot(c, vec3(0.299, 0.587, 0.114));
            c += n * grain * (1.0 - abs(lum - 0.5) * 1.2);
          }
          c *= 1.0 - black;
          float a = useMap > 0.5 ? max(alpha, black) : black;
          gl_FragColor = vec4(c, a);
        }
      `,
    });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  async load(key, spec, baseUrl) {
    if (this.media.has(key)) return;
    let m;
    if (spec.video) {
      const el = document.createElement('video');
      el.src = `${baseUrl}/${spec.video.src}`;
      el.muted = true; el.playsInline = true; el.preload = 'auto'; el.crossOrigin = 'anonymous';
      await new Promise((res, rej) => {
        el.addEventListener('loadeddata', res, { once: true });
        el.addEventListener('error', () => rej(new Error(`video failed: ${el.src}`)), { once: true });
      });
      m = { kind: 'video', el, w: el.videoWidth, h: el.videoHeight, spec };
    } else {
      const el = new Image();
      el.src = `${baseUrl}/${spec.image}`;
      await el.decode();
      m = { kind: 'image', el, w: el.naturalWidth, h: el.naturalHeight, spec };
      // pre-blurred backdrop for still images
      this.sctx.drawImage(el, ...cover(m.w, m.h, this.small.width, this.small.height));
      m.backdrop = document.createElement('canvas');
      m.backdrop.width = this.small.width; m.backdrop.height = this.small.height;
      m.backdrop.getContext('2d').drawImage(this.small, 0, 0);
    }
    this.media.set(key, m);
  }

  // Seek a video exhibit to an exact time (recording) or keep it roughly in sync (live).
  async sync(key, videoTime, exact) {
    const m = this.media.get(key);
    if (!m || m.kind !== 'video') return;
    const el = m.el;
    const t = Math.max(0, Math.min(el.duration - 0.05, videoTime));
    if (exact) {
      if (!el.paused) el.pause();
      if (Math.abs(el.currentTime - t) > 1e-3) {
        await new Promise((res) => { el.addEventListener('seeked', res, { once: true }); el.currentTime = t; });
      }
    } else {
      if (Math.abs(el.currentTime - t) > 0.3) el.currentTime = t;
      if (el.paused && videoTime > 0 && videoTime < el.duration) el.play().catch(() => {});
    }
  }

  pauseAll() { for (const m of this.media.values()) if (m.kind === 'video' && !m.el.paused) m.el.pause(); }

  // Draw the exhibit view. `tau` = seconds since the view appeared, `dur` = total length.
  draw(key, tau, dur, info) {
    const m = this.media.get(key);
    const g = this.ctx, W = this.w, H = this.h;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (!m) return;
    // blurred, darkened backdrop fills the letterbox area
    if (m.kind === 'video') {
      this.sctx.drawImage(m.el, ...cover(m.w, m.h, this.small.width, this.small.height));
    }
    g.save();
    g.filter = 'brightness(0.38) saturate(0.8)';
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(m.kind === 'video' ? this.small : m.backdrop, 0, 0, W, H);
    g.restore();

    // Ken Burns: slow zoom toward a focus point
    const kb = m.spec.kenburns || {};
    const k = easeInOut(tau / Math.max(dur, 1));
    const zoom = 1 + (kb.zoom ?? (m.kind === 'video' ? 0.04 : 0.1)) * k;
    const fx = kb.x ?? 0.5, fy = kb.y ?? 0.45;
    const [dx, dy, dw, dh] = contain(m.w, m.h, W, H);
    const cx = dx + dw * fx, cy = dy + dh * fy;
    g.save();
    g.translate(cx, cy); g.scale(zoom, zoom); g.translate(-cx, -cy);
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40;
    g.drawImage(m.el, dx, dy, dw, dh);
    g.restore();

    // lower third
    const a = Math.min(easeInOut((tau - 0.9) / 0.9), 1 - easeInOut((tau - (dur - 1.8)) / 0.9));
    if (a > 0.001 && info) this.lowerThird(info, a);
    this.texture.needsUpdate = true;
  }

  lowerThird({ date, title, credit }, a) {
    const g = this.ctx, W = this.w, H = this.h, s = H / 1080;
    g.save();
    g.globalAlpha = a;
    const grd = g.createLinearGradient(0, H * 0.68, 0, H);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.72)');
    g.fillStyle = grd; g.fillRect(0, H * 0.68, W, H * 0.32);
    const x = 96 * s, y = H - 120 * s;
    g.fillStyle = '#c9a45c';
    g.fillRect(x, y - 100 * s, 70 * s, 4 * s);
    g.font = `600 ${30 * s}px Inter`;
    g.letterSpacing = `${5 * s}px`;
    g.fillText(date.toUpperCase(), x, y - 56 * s);
    g.letterSpacing = '0px';
    g.fillStyle = '#f3ede0';
    g.font = `700 ${68 * s}px "Playfair Display"`;
    g.fillText(title, x, y + 10 * s);
    if (credit) {
      g.font = `400 ${24 * s}px Inter`;
      g.fillStyle = 'rgba(243,237,224,0.65)';
      g.textAlign = 'right';
      g.fillText(credit, W - 96 * s, y + 10 * s);
    }
    g.restore();
  }

  render({ alpha, black, time, useMap }) {
    const u = this.material.uniforms;
    u.alpha.value = alpha; u.black.value = black; u.time.value = time; u.useMap.value = useMap ? 1 : 0;
    const r = this.renderer;
    const ac = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
    r.autoClear = ac;
  }
}

export function contain(sw, sh, W, H) {
  const s = Math.min(W / sw, H / sh);
  const w = sw * s, h = sh * s;
  return [(W - w) / 2, (H - h) / 2, w, h];
}
function cover(sw, sh, W, H) {
  const s = Math.max(W / sw, H / sh);
  const w = sw * s, h = sh * s;
  return [(W - w) / 2, (H - h) / 2, w, h];
}
