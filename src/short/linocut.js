// "Doom Linocut": turns any image (a lit 3D render or archival film) into a hand-carved
// relief print. Black ink on bone paper, highlights carved out as gouge lines whose width
// follows the light, ink outlines from depth/normal edges, one red accent plate, paper
// fibre, ink mottling and a 12 fps "boil" so it feels printed, not filtered.
import * as THREE from 'three';

export const LinocutShader = {
  uniforms: {
    tSrc: { value: null },
    tDepth: { value: null },
    tNormal: { value: null },
    useGeo: { value: 1 },          // 1: 3D render with depth + normals, 0: flat image (film)
    srcXform: { value: new THREE.Vector4(1, 1, 0, 0) }, // uv scale.xy, offset.zw (film crop/zoom)
    resolution: { value: new THREE.Vector2(1080, 1920) },
    time: { value: 0 },
    cameraNear: { value: 0.05 },
    cameraFar: { value: 100 },
    exposure: { value: 1.0 },
    contrast: { value: 1.0 },
    period: { value: 7.5 },        // gouge line spacing in px
    angle: { value: 0.6 },         // base gouge angle for flat images
    edge: { value: 1.0 },
    redAmount: { value: 1.0 },
    ink: { value: new THREE.Color('#15110f') },
    paper: { value: new THREE.Color('#e7dcc4') },
    red: { value: new THREE.Color('#a5161c') },
    flood: { value: 0 },           // ink-flood transition 0..1
    debugRaw: { value: 0 },
    lino: { value: 0 },            // 0: clean film print, 1: full linocut carving
    grain: { value: 1 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
    precision highp float;
    uniform sampler2D tSrc, tDepth, tNormal;
    uniform float lino, grain, debugRaw, useGeo, time, cameraNear, cameraFar, exposure, contrast, period, angle, edge, redAmount, flood;
    uniform vec4 srcXform;
    uniform vec2 resolution;
    uniform vec3 ink, paper, red;
    varying vec2 vUv;

    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }

    vec2 suv(vec2 uv){ return uv * srcXform.xy + srcXform.zw; }
    vec3 src(vec2 uv){ return texture2D(tSrc, suv(uv)).rgb; }
    float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    float linDepth(vec2 uv){
      float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
      return (2.0 * cameraNear * cameraFar) / (cameraFar + cameraNear - z * (cameraFar - cameraNear));
    }

    void main(){
      vec2 px = vUv * resolution;
      float frame = floor(time * 12.0);
      vec2 jit = vec2(hash(vec2(frame, 1.7)), hash(vec2(frame, 9.1))) * 37.0;
      // hand-cut wobble: sample the source slightly displaced by slow noise
      vec2 wob = (vec2(noise(px * 0.012 + jit), noise(px * 0.012 + jit + 19.0)) - 0.5) * 2.2 / resolution;
      vec2 uv = vUv + wob;

      vec3 c = src(uv);
      if (useGeo > 0.5) c = pow(c / (1.0 + c), vec3(1.0 / 2.2)) * 1.6; // linear HDR render -> display
      c *= exposure;
      float L = lum(c);
      L = clamp((L - 0.5) * contrast + 0.5, 0.0, 1.0);
      L = pow(L, 0.85);

      // red accent plate mask: strongly red source areas, slightly mis-registered, hard cut edge
      vec3 cr = src(uv + vec2(2.0, -1.5) / resolution);
      if (useGeo > 0.5) cr = pow(cr / (1.0 + cr), vec3(1.0 / 2.2)) * 1.6;
      cr *= exposure;
      float ratio = (cr.r - max(cr.g, cr.b)) / max(cr.r, 0.04);
      float rp = smoothstep(0.42, 0.62, ratio) * smoothstep(0.035, 0.1, cr.r) * redAmount;
      rp = smoothstep(0.4, 0.6, rp + (noise(px * 0.06 + jit) - 0.5) * 0.18);
      L = mix(L, max(L, 0.62), rp);   // red areas print mostly red, with the dark cuts kept

      // gouge direction: follows the surface (normals) in 3D, a slow warped field for film
      float a = angle + (fbm(px * 0.0018 + 3.0) - 0.5) * 1.1;
      vec3 n = vec3(0.0, 0.0, 1.0);
      if (useGeo > 0.5) {
        n = texture2D(tNormal, uv).xyz * 2.0 - 1.0;
        a = atan(n.y, n.x) + 1.5708 + (fbm(px * 0.003) - 0.5) * 0.35;
      }
      vec2 dir = vec2(cos(a), sin(a));
      float s = dot(px, dir) / period + fbm(px * 0.006 + jit * 0.02) * 0.45;
      float f = abs(fract(s) - 0.5) * 2.0;                  // 0 at line centre .. 1 between lines
      // carved line width grows with light; ragged gouge ends
      float carve = L * 1.2 - 0.15 + (noise(px * 0.09 + jit) - 0.5) * 0.16;
      float aa = fwidth(s) * 1.5;
      float white = 1.0 - smoothstep(carve - aa, carve + aa, f);
      white = mix(white, 1.0, smoothstep(0.86, 0.97, L));   // fully cleared highlights
      white = mix(white, 0.0, smoothstep(0.12, 0.05, L));   // solid blacks

      // ink outlines from geometry edges (or luminance edges on film)
      float e = 0.0;
      vec2 o = vec2(1.6) / resolution;
      if (useGeo > 0.5) {
        float d0 = linDepth(uv);
        float dx = linDepth(uv + vec2(o.x, 0.0)) - linDepth(uv - vec2(o.x, 0.0));
        float dy = linDepth(uv + vec2(0.0, o.y)) - linDepth(uv - vec2(0.0, o.y));
        float de = length(vec2(dx, dy)) / max(d0, 0.1);
        vec3 nx = texture2D(tNormal, uv + vec2(o.x, 0.0)).xyz - texture2D(tNormal, uv - vec2(o.x, 0.0)).xyz;
        vec3 ny = texture2D(tNormal, uv + vec2(0.0, o.y)).xyz - texture2D(tNormal, uv - vec2(0.0, o.y)).xyz;
        float ne = length(nx) + length(ny);
        e = max(smoothstep(0.06, 0.16, de), smoothstep(0.55, 1.0, ne));
      } else {
        float lx = lum(src(uv + vec2(o.x, 0.0))) - lum(src(uv - vec2(o.x, 0.0)));
        float ly = lum(src(uv + vec2(0.0, o.y))) - lum(src(uv - vec2(0.0, o.y)));
        e = smoothstep(0.10, 0.30, length(vec2(lx, ly)) * exposure);
      }
      e *= edge * (0.75 + 0.5 * noise(px * 0.05 + jit));
      white *= 1.0 - clamp(e, 0.0, 1.0);

      // paper and ink textures
      float fib = fbm(px * vec2(0.6, 0.05)) * 0.06 + fbm(px * 0.01) * 0.07;
      vec3 pap = paper * (1.0 - fib) ;
      float speck = step(0.86, fbm(px * 0.35 + jit * 0.03));            // paper showing through ink
      float mottle = 0.9 + 0.1 * fbm(px * 0.006);
      vec3 inkc = mix(ink * mottle, pap, speck * 0.55);
      vec3 redc = red * (0.93 + 0.07 * fib);
      vec3 col = mix(inkc, mix(pap, redc, rp), white);

      // clean film print: smooth tone from ink to bone paper, film grain, gate weave, vignette
      if (lino < 0.999) {
        vec2 weave = vec2(hash(vec2(frame, 3.3)) - 0.5, hash(vec2(frame, 5.1)) - 0.5) * 1.2 / resolution;
        vec3 cf = src(vUv + weave);
        if (useGeo > 0.5) cf = pow(cf / (1.0 + cf), vec3(1.0 / 2.2)) * 1.6;
        cf *= exposure;
        float Lf = clamp((lum(cf) - 0.5) * contrast + 0.5, 0.0, 1.0);
        Lf = Lf * Lf * (3.0 - 2.0 * Lf) * 0.35 + Lf * 0.65;          // gentle S-curve
        float g = (hash(px + fract(time * 7.13) * 911.0) - 0.5) * 0.09 * grain;
        Lf = clamp(Lf + g * (1.0 - abs(Lf - 0.5)), 0.0, 1.0);
        vec3 tone = mix(ink * 0.9, paper * 1.02, Lf);
        tone = mix(tone, mix(ink, redc, smoothstep(0.0, 0.5, Lf)), rp * 0.85);
        vec2 q = vUv - 0.5;
        tone *= 1.0 - dot(q, q) * 0.55;
        col = mix(tone, col, lino);
      }

      // ink-flood transition
      if (flood > 0.0) {
        float fl = fbm(px * 0.004 + 7.0) * 0.6 + fbm(px * 0.03) * 0.4;
        float cover = smoothstep(fl - 0.04, fl + 0.04, flood * 1.15 - 0.05);
        col = mix(col, inkc, cover);
      }
      if (debugRaw > 0.5) col = useGeo > 0.5 ? pow(src(vUv) / (1.0 + src(vUv)), vec3(1.0/2.2)) * 1.6 * exposure : src(vUv);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export class LinocutPipeline {
  constructor(renderer, W, H) {
    this.renderer = renderer;
    this.W = W; this.H = H;
    const depthTexture = new THREE.DepthTexture(W, H);
    this.rtColor = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture });
    this.rtColor.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.rtNormal = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType });
    this.normalMat = new THREE.MeshNormalMaterial();
    this.material = new THREE.ShaderMaterial({ ...LinocutShader, uniforms: THREE.UniformsUtils.clone(LinocutShader.uniforms), depthTest: false, depthWrite: false });
    this.material.uniforms.resolution.value.set(W, H);
    this.material.extensions = { derivatives: true };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quadScene = new THREE.Scene(); this.quadScene.add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  // look: { exposure, contrast, period, angle, edge, redAmount, flood }
  render3D(scene, camera, look, time) {
    const r = this.renderer;
    const u = this.material.uniforms;
    r.setRenderTarget(this.rtColor); r.clear(); r.render(scene, camera);
    // normals pass (skip transparent helpers such as light beams and smoke)
    const hidden = [];
    scene.traverse((o) => { if (o.isMesh && (o.material?.transparent || o.userData.shadowOnly) && o.visible) { o.visible = false; hidden.push(o); } if (o.isPoints && o.visible) { o.visible = false; hidden.push(o); } });
    const bg = scene.background, fog = scene.fog;
    scene.background = new THREE.Color(0.5, 0.5, 1.0); scene.fog = null;
    scene.overrideMaterial = this.normalMat;
    r.setRenderTarget(this.rtNormal); r.clear(); r.render(scene, camera);
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fog;
    hidden.forEach((o) => { o.visible = true; });
    u.tSrc.value = this.rtColor.texture; u.tDepth.value = this.rtColor.depthTexture; u.tNormal.value = this.rtNormal.texture;
    u.useGeo.value = 1; u.srcXform.value.set(1, 1, 0, 0);
    u.cameraNear.value = camera.near; u.cameraFar.value = camera.far;
    this.apply(look, time);
  }

  // Flat image (archival film frame or a canvas): xform = uv scale/offset for crop + zoom.
  renderImage(texture, xform, look, time) {
    const u = this.material.uniforms;
    u.tSrc.value = texture; u.useGeo.value = 0; u.srcXform.value.copy(xform);
    this.apply(look, time);
  }

  apply(look, time) {
    const u = this.material.uniforms;
    const d = { exposure: 1, contrast: 1, period: 7.5, angle: 0.6, edge: 1, redAmount: 1, flood: 0, lino: 0, grain: 1, debugRaw: 0, ...look };
    for (const k of Object.keys(d)) if (u[k]) u[k].value = d[k];
    u.time.value = time;
    const r = this.renderer;
    r.setRenderTarget(null); r.render(this.quadScene, this.quadCam);
  }
}
