// Builds the gallery hall from an episode description.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { plankFloor, plaster, walnut, plaqueTexture, titleTexture } from './textures.js';

const HALF_W = 4;        // hall half-width (m)
const H = 4.6;           // ceiling height
const ROW = 6.2;         // distance between exhibit rows
const FRAME_Y = 1.98;    // centre height of the frames
const PHOTO_MAX = 1.02;  // longest side of a photo (m)
const MAT = 0.14;        // passe-partout border
const FRAME_W = 0.075;   // moulding width
const FRAME_D = 0.06;    // moulding depth

function shadowed(m, cast = true, receive = true) {
  m.castShadow = cast; m.receiveShadow = receive; return m;
}

// Rectangle-with-hole extrusion, used for the moulding and the mat.
function ringGeometry(outerW, outerH, innerW, innerH, depth, bevel) {
  const s = new THREE.Shape();
  s.moveTo(-outerW / 2, -outerH / 2); s.lineTo(outerW / 2, -outerH / 2);
  s.lineTo(outerW / 2, outerH / 2); s.lineTo(-outerW / 2, outerH / 2); s.closePath();
  const h = new THREE.Path();
  h.moveTo(-innerW / 2, -innerH / 2); h.lineTo(-innerW / 2, innerH / 2);
  h.lineTo(innerW / 2, innerH / 2); h.lineTo(innerW / 2, -innerH / 2); h.closePath();
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 1,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

export async function buildMuseum(scene, episode, baseUrl) {
  const theme = episode.theme;
  const loader = new THREE.TextureLoader();
  const load = (p) => new Promise((res, rej) => loader.load(`${baseUrl}/${p}`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; res(t);
  }, undefined, rej));

  const nEx = episode.exhibits.length;
  const rows = Math.ceil(nEx / 2);
  const zRow = (i) => -4.2 - i * ROW;
  const zVitrine = zRow(rows - 1) - 6.2;
  const zEnd = zVitrine - 6.5;
  const zStart = 5;
  const L = zStart - zEnd;
  const zMid = (zStart + zEnd) / 2;

  // ---------- materials ----------
  const floorTex = plankFloor();
  floorTex.map.wrapS = floorTex.map.wrapT = THREE.RepeatWrapping;
  floorTex.roughnessMap.wrapS = floorTex.roughnessMap.wrapT = THREE.RepeatWrapping;
  const tileM = 2.6; // meters per texture tile
  floorTex.map.repeat.set((HALF_W * 2) / tileM, L / tileM);
  floorTex.roughnessMap.repeat.copy(floorTex.map.repeat);
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: floorTex.map, roughnessMap: floorTex.roughnessMap, roughness: 0.55,
    clearcoat: 0.35, clearcoatRoughness: 0.25,
  });
  const wallTex = plaster(theme.wall);
  wallTex.repeat.set(L / 3, H / 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 });
  const endTex = plaster(theme.wall, 9);
  endTex.repeat.set(HALF_W * 2 / 3, H / 3);
  const endWallMat = new THREE.MeshStandardMaterial({ map: endTex, roughness: 0.92 });
  const walnutTex = walnut();
  walnutTex.repeat.set(L / 2, 1);
  const wainscotMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.6 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#e7e2d8', roughness: 0.95 });
  const blackMetal = new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.4, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c49a4c', metalness: 1, roughness: 0.28 });
  const gold = new THREE.MeshStandardMaterial({ color: '#b88a3e', metalness: 1, roughness: 0.32 });
  const matMat = new THREE.MeshStandardMaterial({ color: '#f1ece0', roughness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.035,
    envMapIntensity: 1.2, depthWrite: false,
  });
  const velvet = new THREE.MeshPhysicalMaterial({
    color: '#5a0d14', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#d24a57'), sheenRoughness: 0.5,
  });

  const room = new THREE.Group();
  scene.add(room);

  // ---------- shell ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, L), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, zMid);
  room.add(shadowed(floor, false, true));

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, L), ceilMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zMid);
  room.add(ceil);

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallMat);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.position.set(side * HALF_W, H / 2, zMid);
    room.add(shadowed(wall, false, true));
    // wainscot panel + cap rail + skirting + crown moulding
    const wain = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, L), wainscotMat);
    wain.position.set(side * (HALF_W - 0.015), 0.475, zMid);
    room.add(shadowed(wain));
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.05, L, 2, 0.012), wainscotMat);
    cap.position.set(side * (HALF_W - 0.03), 0.97, zMid);
    room.add(shadowed(cap));
    const crown = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.16, L, 2, 0.02), trimMat);
    crown.position.set(side * (HALF_W - 0.06), H - 0.08, zMid);
    room.add(crown);
    // ceiling light track
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, L - 1), blackMetal);
    track.position.set(side * 2.2, H - 0.02, zMid);
    room.add(track);
  }
  for (const [z, rot] of [[zEnd, 0], [zStart, Math.PI]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, H), endWallMat);
    w.position.set(0, H / 2, z); w.rotation.y = rot;
    room.add(shadowed(w, false, true));
  }
  // end-wall wainscot
  const endWain = new THREE.Mesh(new THREE.BoxGeometry(HALF_W * 2, 0.95, 0.03), wainscotMat);
  endWain.position.set(0, 0.475, zEnd + 0.015);
  room.add(shadowed(endWain));

  // ---------- lights ----------
  const shadowLights = [];
  const spot = (pos, target, { intensity = 55, angle = 0.36, penumbra = 0.65, shadow = true, color = '#ffe8c8' } = {}) => {
    const l = new THREE.SpotLight(color, intensity, 14, angle, penumbra, 2);
    l.position.copy(pos);
    l.target.position.copy(target);
    room.add(l, l.target);
    if (shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.02;
      l.shadow.radius = 4;
      shadowLights.push(l);
    }
    // visible fixture: black can on the track, glowing lens
    const can = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.2, 24), blackMetal);
    body.rotation.x = Math.PI / 2;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: '#fff4dc' }));
    lens.position.z = 0.101;
    can.add(body, lens);
    can.position.copy(pos);
    can.lookAt(target);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, H - pos.y, 8), blackMetal);
    stem.position.set(pos.x, (H + pos.y) / 2, pos.z);
    room.add(can, stem);
    return l;
  };

  // pools of light along the walkway (no shadows: cheap)
  for (let z = zStart - 2.5; z > zEnd + 2; z -= ROW) {
    spot(new THREE.Vector3(0, H - 0.25, z), new THREE.Vector3(0, 0, z - 0.3),
      { intensity: 14, angle: 0.5, penumbra: 1, shadow: false });
  }

  const hemi = new THREE.HemisphereLight('#f5ecdf', '#2b2018', 0.35);
  room.add(hemi);

  // ---------- exhibits ----------
  const exhibits = [];
  const textures = await Promise.all(episode.exhibits.map((e) => load(e.poster || e.image)));
  episode.exhibits.forEach((ex, i) => {
    const row = Math.floor(i / 2);
    const side = ex.side === 'right' ? 1 : ex.side === 'left' ? -1 : (i % 2 === 0 ? -1 : 1);
    const z = zRow(row);
    const normal = new THREE.Vector3(-side, 0, 0);
    const right = new THREE.Vector3().crossVectors(normal.clone().negate(), new THREE.Vector3(0, 1, 0));

    const tex = textures[i];
    const ar = tex.image.width / tex.image.height;
    const pw = ar >= 1 ? PHOTO_MAX : PHOTO_MAX * ar;
    const ph = ar >= 1 ? PHOTO_MAX / ar : PHOTO_MAX;

    const g = new THREE.Group();
    g.position.set(side * (HALF_W - FRAME_D / 2 - 0.01), FRAME_Y, z);
    g.lookAt(g.position.clone().add(normal));
    room.add(g);

    const mw = pw + MAT * 2, mh = ph + MAT * 2;
    const frame = new THREE.Mesh(ringGeometry(mw + FRAME_W * 2, mh + FRAME_W * 2, mw, mh, FRAME_D, 0.012),
      theme.frame === 'black' ? blackMetal : gold);
    g.add(shadowed(frame));
    const mat = new THREE.Mesh(ringGeometry(mw, mh, pw, ph, 0.012, 0.004), matMat);
    mat.position.z = 0.004;
    g.add(shadowed(mat, false, true));
    const back = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), matMat);
    back.position.z = -0.01;
    g.add(back);
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    photo.position.z = -0.004;
    g.add(shadowed(photo, false, true));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), glassMat);
    glass.position.z = 0.02;
    g.add(glass);

    // wall label to the right of the frame
    const plaque = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.432, 0.012, 2, 0.003),
      [null, null, null, null, null, null].map((_, k) => (k === 4
        ? new THREE.MeshStandardMaterial({ map: plaqueTexture(ex, theme.accent), roughness: 0.8 })
        : new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: 0.8 }))));
    const plaqueOffset = mw / 2 + FRAME_W + 0.42;
    plaque.position.copy(g.position).addScaledVector(right, plaqueOffset).addScaledVector(normal, 0.02);
    plaque.position.y = 1.62;
    plaque.lookAt(plaque.position.clone().add(normal));
    room.add(shadowed(plaque));

    // dedicated shadow-casting spotlight from the ceiling track
    const centre = g.position.clone().addScaledVector(normal, 0.03);
    const lightPos = new THREE.Vector3(side * 2.2, H - 0.32, z + 0.35);
    spot(lightPos, centre.clone().addScaledVector(right, 0.15).setY(FRAME_Y - 0.05), { intensity: 24, angle: 0.4 });

    exhibits.push({
      centre, normal, right,
      // where the camera looks: a little toward the label
      focus: centre.clone().addScaledVector(right, 0.32).setY(FRAME_Y - 0.08),
      halfWidth: mw / 2 + FRAME_W + plaqueOffset,
      pw, ph,
    });
  });

  // ---------- stanchions with velvet rope along both walls ----------
  const postGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.92, 16);
  const baseGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.035, 32);
  const ballGeo = new THREE.SphereGeometry(0.04, 20, 12);
  for (const side of [-1, 1]) {
    const x = side * (HALF_W - 0.95);
    const zs = [];
    for (let z = zRow(0) + 3; z >= zRow(rows - 1) - 3.01; z -= 3.1) zs.push(z);
    zs.forEach((z, k) => {
      const post = new THREE.Group();
      const p = new THREE.Mesh(postGeo, brass); p.position.y = 0.48;
      const b = new THREE.Mesh(baseGeo, brass); b.position.y = 0.018;
      const t = new THREE.Mesh(ballGeo, brass); t.position.y = 0.96;
      post.add(shadowed(p), shadowed(b), shadowed(t));
      post.position.set(x, 0, z);
      room.add(post);
      if (k > 0) {
        const a = new THREE.Vector3(x, 0.9, zs[k - 1]);
        const c = new THREE.Vector3(x, 0.9, z);
        const mid = a.clone().lerp(c, 0.5); mid.y -= 0.28;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, c);
        const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.017, 10), velvet);
        room.add(shadowed(rope));
      }
    });
  }

  // ---------- benches between rows ----------
  const benchTex = walnut(23, '#3b2416');
  const benchWood = new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.4 });
  const leather = new THREE.MeshPhysicalMaterial({ color: '#2a1c16', roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.5 });
  for (let i = 0; i < rows - 1; i++) {
    const z = zRow(i) - ROW / 2;
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.1, 1.7, 3, 0.04), leather);
    seat.position.y = 0.45;
    const frameB = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.05, 1.74, 2, 0.015), benchWood);
    frameB.position.y = 0.39;
    bench.add(shadowed(seat), shadowed(frameB));
    for (const dz of [-0.75, 0.75]) {
      for (const dx of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.05), benchWood);
        leg.position.set(dx, 0.19, dz);
        bench.add(shadowed(leg));
      }
    }
    bench.position.set(0, 0, z);
    room.add(bench);
  }

  // ---------- vitrine: 1968 television set in a glass case ----------
  const vit = new THREE.Group();
  vit.position.set(0, 0, zVitrine);
  room.add(vit);
  const pedTex = walnut(31, '#2f1d12');
  const pedestal = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.9, 1.0, 3, 0.02),
    new THREE.MeshStandardMaterial({ map: pedTex, roughness: 0.5 }));
  pedestal.position.y = 0.45;
  vit.add(shadowed(pedestal));
  const plinthTop = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.04, 1.05, 2, 0.01), brass);
  plinthTop.position.y = 0.92;
  vit.add(shadowed(plinthTop));
  const caseGlass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.95),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff', metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.01, ior: 1.5,
      transparent: true, opacity: 1, envMapIntensity: 1.5, side: THREE.FrontSide,
    }));
  caseGlass.position.y = 0.94 + 0.475;
  vit.add(caseGlass);
  const caseEdges = new THREE.LineSegments(new THREE.EdgesGeometry(caseGlass.geometry),
    new THREE.LineBasicMaterial({ color: '#8f7440' }));
  caseEdges.position.copy(caseGlass.position);
  vit.add(caseEdges);

  // the TV
  const tv = new THREE.Group();
  tv.position.set(0, 0.94, 0);
  vit.add(tv);
  const cabTex = walnut(41, '#5a3420');
  const cabMat = new THREE.MeshStandardMaterial({ map: cabTex, roughness: 0.35 });
  const cab = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.5, 0.46, 4, 0.06), cabMat);
  cab.position.y = 0.17 + 0.25;
  tv.add(shadowed(cab));
  for (const [dx, dz] of [[-0.26, -0.16], [0.26, -0.16], [-0.26, 0.16], [0.26, 0.16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.18, 10), brass);
    leg.position.set(dx, 0.09, dz);
    leg.rotation.z = dx * 0.25; leg.rotation.x = -dz * 0.25;
    tv.add(shadowed(leg));
  }
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.38, 0.02, 4, 0.05),
    new THREE.MeshStandardMaterial({ color: '#cfc6b3', roughness: 0.5 }));
  bezel.position.set(-0.07, 0.42, 0.235);
  tv.add(bezel);
  const screenTex = await load(episode.vitrine.poster || episode.vitrine.image || episode.vitrine.screen);
  // slightly bulged CRT glass: a plane pushed forward in the middle
  const screenGeo = new THREE.PlaneGeometry(0.4, 0.32, 24, 24);
  {
    const pos = screenGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) / 0.2, y = pos.getY(k) / 0.16;
      pos.setZ(k, 0.012 * (1 - x * x) * (1 - y * y));
    }
    screenGeo.computeVertexNormals();
  }
  const screen = new THREE.Mesh(screenGeo, new THREE.MeshPhysicalMaterial({
    map: screenTex, emissive: '#dfe8ff', emissiveMap: screenTex, emissiveIntensity: 0.12,
    roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, color: '#7a7a7a',
  }));
  screen.position.set(-0.07, 0.42, 0.247);
  tv.add(screen);
  const screenGlow = new THREE.PointLight('#bcd2ff', 0.3, 1.5, 2);
  screenGlow.position.set(-0.07, 0.42, 0.45);
  tv.add(screenGlow);
  for (const [k, y] of [[0, 0.52], [1, 0.4]]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.025, 24), brass);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.23, y, 0.235);
    tv.add(knob);
  }
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.06),
    new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.9 }));
  grille.position.set(0.23, 0.28, 0.232);
  tv.add(grille);
  const antennaMat = brass;
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.42, 6), antennaMat);
    ant.position.set(s * 0.12, 0.67 + 0.18, -0.05);
    ant.rotation.z = -s * 0.5;
    tv.add(shadowed(ant));
  }
  const antBase = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), blackMetal);
  antBase.position.set(0, 0.67, -0.05);
  tv.add(antBase);

  // label on the pedestal front, angled up
  const vPlaque = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.36, 0.012, 2, 0.003),
    [0, 1, 2, 3, 4, 5].map((k) => (k === 4
      ? new THREE.MeshStandardMaterial({ map: plaqueTexture(episode.vitrine, theme.accent), roughness: 0.8 })
      : new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: 0.8 }))));
  vPlaque.position.set(0, 0.62, 0.51);
  vPlaque.rotation.x = -0.35;
  vit.add(shadowed(vPlaque));

  spot(new THREE.Vector3(0.6, H - 0.32, zVitrine + 1.4), new THREE.Vector3(0, 1.2, zVitrine),
    { intensity: 26, angle: 0.33 });
  spot(new THREE.Vector3(-0.8, H - 0.32, zVitrine + 2.2), new THREE.Vector3(0, 0.65, zVitrine + 0.5),
    { intensity: 25, angle: 0.25, shadow: false });

  // ---------- title wall ----------
  const titleTex = titleTexture(episode, theme.accent);
  const title = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.8),
    new THREE.MeshStandardMaterial({ map: titleTex, transparent: true, roughness: 0.45, metalness: 0.15 }));
  title.position.set(0, 2.55, zEnd + 0.02);
  room.add(title);
  for (const s of [-1, 1]) {
    spot(new THREE.Vector3(s * 2.2, H - 0.32, zEnd + 2.6), new THREE.Vector3(s * 0.6, 2.4, zEnd),
      { intensity: 40, angle: 0.55, penumbra: 0.9 });
  }

  return {
    exhibits,
    vitrine: new THREE.Vector3(0, 1.25, zVitrine),
    // world-space centre of the TV screen (vitrine at x=0, TV raised 0.94, screen offset)
    screen: { centre: new THREE.Vector3(-0.07, 0.94 + 0.42, zVitrine + 0.247 + 0.012), normal: new THREE.Vector3(0, 0, 1), w: 0.4, h: 0.32 },
    title: new THREE.Vector3(0, 2.5, zEnd),
    zStart, zEnd, eye: 1.62,
    shadowLights,
  };
}
