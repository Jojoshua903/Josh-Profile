import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { mergeColored, box, cyl } from './geo.js';

// The townspeople: "Citizen NPC Pack 1 Character Lowpoly Mobile" by 00amza (Sketchfab, CC-BY 4.0),
// fourteen low-poly people in one GLB. Read here by a small GLB reader of our own (only the
// Three.js core may be loaded). The models have no skeleton, so every person is cut into the same
// five pieces as our own walkers (body with head, two arms, two legs), arms let down to the sides
// if they were modelled spread out, and hung on the walker rig: poseWalker (humans.js) then walks,
// runs, calls, points and puts the hands up with them like with any other walker.
// The two textures of a person (head, body) are put side by side on one canvas: one material.
const FILE = 'citizens.glb';
const TALL = 1.8;                                     // grown-up height in metres, like our own walkers
const ATLAS = 512;                                    // pixels per texture on the shared canvas

let loading = null;
export function loadCitizens() {
  return loading ||= load().catch(e => { console.warn('Citizen models not loaded:', e); return null; });
}

async function load() {
  const res = await fetch(FILE);
  if (!res.ok) throw new Error(FILE + ' ' + res.status);
  const buf = await res.arrayBuffer(), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not a GLB');
  let off = 12, json = null, bin = null;
  while (off + 8 <= buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
    else if (type === 0x004E4942) bin = { at: off + 8, len };
    off += 8 + len;
  }
  if (!json || !bin) throw new Error('GLB without JSON or BIN');

  // ---------- accessors ----------
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const BYTES = { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1, 5120: 1 };
  const GET = { 5126: (o) => dv.getFloat32(o, true), 5125: o => dv.getUint32(o, true), 5123: o => dv.getUint16(o, true),
    5122: o => dv.getInt16(o, true), 5121: o => dv.getUint8(o), 5120: o => dv.getInt8(o) };
  const NORM = { 5123: 65535, 5122: 32767, 5121: 255, 5120: 127 };
  const read = i => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = N[a.type], b = BYTES[a.componentType], get = GET[a.componentType];
    const base = bin.at + (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * b;
    const div = a.normalized ? NORM[a.componentType] || 1 : 1, out = new Float32Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = get(base + k * stride + c * b) / div;
    return out;
  };
  const image = i => {
    const im = json.images[i], bv = json.bufferViews[im.bufferView];
    return createImageBitmap(new Blob([new Uint8Array(buf, bin.at + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType || 'image/png' }));
  };
  const texOf = mi => {
    const t = json.materials?.[mi]?.pbrMetallicRoughness?.baseColorTexture;
    return t ? json.textures[t.index].source : -1;
  };

  // ---------- scene graph: world matrix of every node ----------
  const worldM = [], parentOf = [];
  const walk = (ni, parent) => {
    const nd = json.nodes[ni], m = new THREE.Matrix4();
    if (nd.matrix) m.fromArray(nd.matrix);
    else m.compose(new THREE.Vector3(...(nd.translation || [0, 0, 0])), new THREE.Quaternion(...(nd.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(nd.scale || [1, 1, 1])));
    m.premultiply(parent); worldM[ni] = m;
    for (const c of nd.children || []) { parentOf[c] = ni; walk(c, m); }
  };
  for (const r of json.scenes[json.scene || 0].nodes) walk(r, new THREE.Matrix4());

  // a person: the parent node of one or more mesh nodes
  const people = new Map();
  json.nodes.forEach((nd, i) => {
    if (nd.mesh == null || !worldM[i]) return;
    const p = parentOf[i] ?? i;
    if (!people.has(p)) people.set(p, []);
    people.get(p).push(i);
  });

  const kinds = [];
  for (const [, meshNodes] of people) {
    // all triangles of this person in world space: position, normal, uv, which texture
    const P = [], Nn = [], U = [], T = [], imgs = [];
    const v = new THREE.Vector3(), nrm = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const ni of meshNodes) {
      const M = worldM[ni]; nm.getNormalMatrix(M);
      for (const pr of json.meshes[json.nodes[ni].mesh].primitives) {
        if (pr.mode != null && pr.mode !== 4) continue;
        const pos = read(pr.attributes.POSITION), nor = pr.attributes.NORMAL != null ? read(pr.attributes.NORMAL) : null;
        const uv = pr.attributes.TEXCOORD_0 != null ? read(pr.attributes.TEXCOORD_0) : null;
        const idx = pr.indices != null ? read(pr.indices) : Array.from({ length: pos.length / 3 }, (_, k) => k);
        let slot = imgs.indexOf(texOf(pr.material));
        if (slot < 0) { slot = imgs.length; imgs.push(texOf(pr.material)); }
        for (let k = 0; k < idx.length; k++) {
          const j = idx[k];
          v.set(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]).applyMatrix4(M); P.push(v.x, v.y, v.z);
          if (nor) { nrm.set(nor[j * 3], nor[j * 3 + 1], nor[j * 3 + 2]).applyMatrix3(nm).normalize(); Nn.push(nrm.x, nrm.y, nrm.z); } else Nn.push(0, 1, 0);
          U.push(uv ? uv[j * 2] : .5, uv ? uv[j * 2 + 1] : .5); if (k % 3 === 0) T.push(slot);
        }
      }
    }
    if (P.length < 90) continue;
    const kind = shape(P, Nn, U, T, imgs.length);
    kind.imgs = imgs;
    kinds.push(kind);
  }

  // textures: the person's images side by side on one canvas
  const cache = new Map();
  for (const k of kinds) {
    const cv = document.createElement('canvas'); cv.width = ATLAS * Math.max(1, k.imgs.length); cv.height = ATLAS;
    const g = cv.getContext('2d');
    g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, cv.width, cv.height);
    for (let s = 0; s < k.imgs.length; s++) {
      const i = k.imgs[s]; if (i < 0) continue;
      if (!cache.has(i)) cache.set(i, await image(i));
      g.drawImage(cache.get(i), s * ATLAS, 0, ATLAS, ATLAS);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    k.mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .85, metalness: 0 });
  }
  for (const b of cache.values()) b.close?.();
  return kinds.length ? kinds : null;
}

// Centre the person on the origin, feet on the ground, facing +z, about 1.6 to 1.9 m tall, and
// cut into the five pieces (each with its joint at the origin of its own geometry).
function shape(P, Nn, U, T, nImg) {
  const n = P.length / 3;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, P[i * 3]); x1 = Math.max(x1, P[i * 3]); y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]);
    z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]);
  }
  // centre on the middle of the legs (not the bounding box, spread arms would shift it)
  let H = y1 - y0, cx = 0, cz = 0, c = 0;
  for (let i = 0; i < n; i++) if (P[i * 3 + 1] - y0 < H * .45) { cx += P[i * 3]; cz += P[i * 3 + 2]; c++; }
  cx = c ? cx / c : (x0 + x1) / 2; cz = c ? cz / c : (z0 + z1) / 2;
  // always grown to grown-up height (the pack's own scale is far smaller than our street), a little
  // variation per person
  const sc = (TALL + (Math.random() - .5) * .14) / H;
  for (let i = 0; i < n; i++) { P[i * 3] = (P[i * 3] - cx) * sc; P[i * 3 + 1] = (P[i * 3 + 1] - y0) * sc; P[i * 3 + 2] = (P[i * 3 + 2] - cz) * sc; }
  H *= sc;
  // arms reach out sideways: if the widest spread at chest height runs along z, the person is
  // modelled facing x and is turned a quarter
  let wx = 0, wz = 0;
  for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (y > H * .55 && y < H * .88) { wx = Math.max(wx, Math.abs(P[i * 3])); wz = Math.max(wz, Math.abs(P[i * 3 + 2])); } }
  if (wz > wx * 1.3) for (let i = 0; i < n; i++) {
    const x = P[i * 3], nx = Nn[i * 3];
    P[i * 3] = P[i * 3 + 2]; P[i * 3 + 2] = -x; Nn[i * 3] = Nn[i * 3 + 2]; Nn[i * 3 + 2] = -nx;
  }
  // which way does the person face? Toes stick out forward of the shins.
  let fz = 0, fc = 0, sz = 0, scn = 0;
  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1];
    if (y < H * .05) { fz += P[i * 3 + 2]; fc++; } else if (y > H * .15 && y < H * .3) { sz += P[i * 3 + 2]; scn++; }
  }
  if (fc && scn && fz / fc < sz / scn) for (let i = 0; i < n; i++) { P[i * 3] *= -1; P[i * 3 + 2] *= -1; Nn[i * 3] *= -1; Nn[i * 3 + 2] *= -1; }

  // the torso's half width, measured at the waist (where spread arms don't come): the median |x|
  // of a round body is about 0.7 of its radius. Wider than that, at arm height, is arm.
  const waist = [];
  for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (y > H * .5 && y < H * .62) waist.push(Math.abs(P[i * 3])); }
  waist.sort((a, b) => a - b);
  const AX = Math.max(H * .08, Math.min(H * .17, (waist.length ? waist[waist.length >> 1] / .7 : H * .115) * 1.05));
  const hipY = H * .53;
  const tris = n / 3, part = new Uint8Array(tris), ctr = (t, c) => (P[t * 9 + c] + P[t * 9 + 3 + c] + P[t * 9 + 6 + c]) / 3;
  // shoulder height: the top of the arm where it leaves the body
  let shY = -1;
  for (let t = 0; t < tris; t++) {
    const mx = Math.abs(ctr(t, 0)), my = ctr(t, 1);
    if (mx > AX && mx < AX + H * .1 && my > H * .5 && my < H * .9) shY = Math.max(shY, my);
  }
  shY = shY > 0 ? Math.min(H * .84, Math.max(H * .68, shY - H * .03)) : H * .815;
  // classify every triangle by its centre: 0 body, 1/2 arm (-x/+x), 3/4 leg (-x/+x)
  for (let t = 0; t < tris; t++) {
    const mx = ctr(t, 0), my = ctr(t, 1);
    if (Math.abs(mx) > AX && my > H * .4 && my < shY + H * .07) part[t] = mx < 0 ? 1 : 2;
    else if (my < H * .49) part[t] = mx < 0 ? 3 : 4;
    else part[t] = 0;
  }
  // legs: their joint sits at the middle of each leg, at hip height
  const legX = [0, 0], legC = [0, 0];
  for (let t = 0; t < tris; t++) if (part[t] >= 3) for (let k = 0; k < 3; k++) {
    const i = t * 3 + k; if (P[i * 3 + 1] > H * .3) { legX[part[t] - 3] += P[i * 3]; legC[part[t] - 3]++; }
  }
  const lx = Math.max(.05, Math.min(.16, (Math.abs(legC[0] ? legX[0] / legC[0] : -.09) + Math.abs(legC[1] ? legX[1] / legC[1] : .09)) / 2));
  // arms modelled spread out (T- or A-pose): turn them down about the shoulder
  const ax = AX;
  for (const s of [-1, 1]) {
    const id = s < 0 ? 1 : 2;
    let hx = 0, hy = shY, far = -1;
    for (let t = 0; t < tris; t++) if (part[t] === id) for (let k = 0; k < 3; k++) {
      const i = t * 3 + k, d = Math.hypot(P[i * 3] - s * ax, P[i * 3 + 1] - shY);
      if (d > far) { far = d; hx = P[i * 3]; hy = P[i * 3 + 1]; }
    }
    if (far < 0) continue;
    const theta = Math.atan2(s * hx - ax, shY - hy);                 // 0 = hanging straight down
    if (theta < .2) continue;
    const phi = -s * (theta - .07), cs = Math.cos(phi), sn = Math.sin(phi);
    for (let t = 0; t < tris; t++) if (part[t] === id) for (let k = 0; k < 3; k++) {
      const i = t * 3 + k, px = P[i * 3] - s * ax, py = P[i * 3 + 1] - shY, nx = Nn[i * 3], ny = Nn[i * 3 + 1];
      P[i * 3] = s * ax + px * cs - py * sn; P[i * 3 + 1] = shY + px * sn + py * cs;
      Nn[i * 3] = nx * cs - ny * sn; Nn[i * 3 + 1] = nx * sn + ny * cs;
    }
  }
  // arm length (shoulder to the lowest point of the hand) for the phone and the umbrella
  let handY = shY;
  for (let t = 0; t < tris; t++) if (part[t] === 2) for (let k = 0; k < 3; k++) handY = Math.min(handY, P[(t * 3 + k) * 3 + 1]);
  const armLen = Math.max(.4, shY - handY);

  // build the five geometries; uvs moved into the person's slot on the shared canvas
  const wrap = u => u >= 0 && u <= 1 ? u : u - Math.floor(u);
  const pivots = [[0, hipY], [-ax, shY], [ax, shY], [-lx, hipY], [lx, hipY]];
  const geos = pivots.map(([px, py], id) => {
    const pos = [], nor = [], uv = [];
    for (let t = 0; t < tris; t++) if (part[t] === id) for (let k = 0; k < 3; k++) {
      const i = t * 3 + k;
      pos.push(P[i * 3] - px, P[i * 3 + 1] - py, P[i * 3 + 2]); nor.push(Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]);
      uv.push((T[t] + wrap(U[i * 2])) / Math.max(1, nImg), wrap(U[i * 2 + 1]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    return g;
  });
  return { geos, hipY, shY, ax, lx, armLen, H };
}

// ---------- a walker made of a citizen model (same shape of object as makeWalker) ----------
const PROP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
export function makeCitizen(k, o = {}) {
  const root = new THREE.Group(), hips = new THREE.Group();
  hips.position.y = k.hipY; root.add(hips);
  const piece = g => { const m = new THREE.Mesh(g, k.mat); m.castShadow = true; return m; };
  const body = piece(k.geos[0]); hips.add(body);
  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * k.ax, k.shY - k.hipY, 0); hips.add(sh);
    sh.add(piece(k.geos[s < 0 ? 1 : 2]));
    const hand = -k.armLen;
    if (o.briefcase && s > 0) sh.add(new THREE.Mesh(mergeColored([[box(.08, .28, .36, 0, hand - .14, .02), '#3b2516']]), PROP));
    if (o.shopping && s > 0) sh.add(new THREE.Mesh(mergeColored([[box(.22, .3, .1, 0, hand - .16, 0), o.shopping]]), PROP));
    return { sh, s };
  });
  const legs = [-1, 1].map(s => {
    const hip = new THREE.Group(); hip.position.set(s * k.lx, 0, 0); hips.add(hip);
    hip.add(piece(k.geos[s < 0 ? 3 : 4]));
    return { hip, s };
  });
  if (o.bag) body.add(new THREE.Mesh(mergeColored([[box(.3, .36, .15, 0, (k.shY - k.hipY) * .55, -.2), o.bag]]), PROP));
  const phone = new THREE.Mesh(mergeColored([[box(.07, .14, .015, 0, 0, 0), '#111'], [box(.06, .12, .002, 0, 0, .009), '#5fb0ff']]), PROP);
  phone.position.set(0, -k.armLen + .02, .06); phone.visible = false; arms[0].sh.add(phone);
  let umbrella = null;
  if (o.umbrella) {
    umbrella = new THREE.Group();
    umbrella.add(new THREE.Mesh(mergeColored([[cyl(.012, .012, 1.0, 0, .5, 0, 6), '#2a2a2a'],
      [new THREE.ConeGeometry(.62, .28, 10, 1, true).translate(0, 1.0, 0), o.umbrella]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide })));
    umbrella.position.set(0, -k.armLen + .02, .05); umbrella.rotation.x = Math.PI - .25;
    arms[1].sh.add(umbrella);
  }
  return { root, hips, body, arms, legs, phone, umbrella, hipY: k.hipY, model: true };
}
