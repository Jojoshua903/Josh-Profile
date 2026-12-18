import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// The BOA in uniform: "UE4 Dutch Police Surveillant (male)" (Sketchfab), a skinned model with the
// Unreal mannequin skeleton. Read by our own GLB reader (only the Three.js core may be loaded).
// The model does not get animations of its own: it copies, every frame, the pose of the simple
// BOA rig in humans.js (pedalling, leaning, looking round), joint by joint, so everything the
// BOAs already do keeps working. Close by you see the model, further away the light rig.
// The file is 87 MB, nearly all of it 4K textures: when the server allows, only the bytes we use
// are fetched (the mesh first, then the colour maps one by one, shrunk to 1024 px; normal maps
// are skipped), so the BOAs change into uniform within seconds and get their prints a bit later.
const FILE = 'ue4_dutch_police_surveillant_male.glb';
const HIP = .95;                       // hip height of the rig in humans.js (m)
const TEX = 1024;
const SKIP = /eyelash|teeth/i;         // tiny parts, not worth a draw call per BOA
const PLAIN = [[/top/i, '#1d2a44'], [/troser|trouser/i, '#1a2236'], [/skin|body/i, '#c89b78'], [/eye/i, '#e8e8e8'], [/lambert|shoe/i, '#111111'], [/./, '#2a2a2a']];
const ORDER = [/top/i, /troser/i, /skin/i, /assesory/i, /lambert/i, /eye/i];

let loading = null, T = null;
export function loadBoaModel() {
  return loading ||= load().catch(e => { console.warn('BOA-model niet geladen:', e); return null; });
}

// ---------- bytes: only what we need when the server does ranges, else the whole file ----------
async function source() {
  const r = await fetch(FILE, { headers: { Range: 'bytes=0-19' } });
  if (!r.ok) throw new Error(FILE + ' ' + r.status);
  if (r.status !== 206) {                                    // no ranges: we have the whole file
    const buf = await r.arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 20 + jl + 8;
    return { json, geo: async () => ({ dv, base: bin }), bytes: async (o, n) => new Uint8Array(buf, bin + o, n) };
  }
  const head = new DataView(await r.arrayBuffer()), jl = head.getUint32(12, true);
  const part = async (a, n) => {
    const q = await fetch(FILE, { headers: { Range: `bytes=${a}-${a + n - 1}` } });
    const b = await q.arrayBuffer();
    return q.status === 206 ? b : b.slice(a, a + n);
  };
  const json = JSON.parse(new TextDecoder().decode(await part(20, jl))), bin = 20 + jl + 8;
  return {
    json,
    geo: async end => ({ dv: new DataView(await part(bin, end)), base: 0 }),
    bytes: async (o, n) => new Uint8Array(await part(bin + o, n)),
  };
}

const TYPE = { 5120: [Int8Array, 'getInt8', 1, 127], 5121: [Uint8Array, 'getUint8', 1, 255], 5122: [Int16Array, 'getInt16', 2, 32767], 5123: [Uint16Array, 'getUint16', 2, 65535], 5125: [Uint32Array, 'getUint32', 4, 1], 5126: [Float32Array, 'getFloat32', 4, 1] };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

async function load() {
  const src = await source(), json = src.json;
  // the mesh data sits before the images: fetch up to the end of the last view an accessor uses
  let end = 0;
  for (const a of json.accessors) { const bv = json.bufferViews[a.bufferView]; end = Math.max(end, (bv.byteOffset || 0) + bv.byteLength); }
  const { dv, base } = await src.geo(end);
  const read = (i, float = false) => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = SIZE[a.type], [Arr, get, b, div] = TYPE[a.componentType];
    const o = base + (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * b;
    const norm = a.normalized && div > 1, out = new ((float || norm) ? Float32Array : Arr)(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](o + k * stride + c * b, true) / (norm ? div : 1);
    return out;
  };

  // materials: plain uniform colours now, the real colour maps as they come in
  const mats = (json.materials || []).map(m => {
    const name = m.name || '', pb = m.pbrMetallicRoughness || {};
    const mat = new THREE.MeshStandardMaterial({ color: PLAIN.find(([re]) => re.test(name))[1], roughness: pb.roughnessFactor ?? .85, metalness: 0, side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide });
    mat.userData = { name, tex: pb.baseColorTexture?.index };
    return mat;
  });
  // geometry, shared by every BOA
  const geos = json.meshes.map(me => me.primitives.map(p => {
    if ((p.mode ?? 4) !== 4) return null;
    const mat = mats[p.material];
    if (mat && SKIP.test(mat.userData.name)) return null;
    const g = new THREE.BufferGeometry(), A = p.attributes;
    g.setAttribute('position', new THREE.BufferAttribute(read(A.POSITION, true), 3));
    if (A.NORMAL != null) g.setAttribute('normal', new THREE.BufferAttribute(read(A.NORMAL, true), 3));
    if (A.TEXCOORD_0 != null) g.setAttribute('uv', new THREE.BufferAttribute(read(A.TEXCOORD_0, true), 2));
    if (A.JOINTS_0 != null) g.setAttribute('skinIndex', new THREE.BufferAttribute(read(A.JOINTS_0), 4));
    if (A.WEIGHTS_0 != null) g.setAttribute('skinWeight', new THREE.BufferAttribute(read(A.WEIGHTS_0, true), 4));
    if (p.indices != null) g.setIndex(new THREE.BufferAttribute(read(p.indices), 1));
    if (A.NORMAL == null) g.computeVertexNormals();
    g.computeBoundingSphere();
    return { g, mat: mat || new THREE.MeshStandardMaterial({ color: '#333' }) };
  }).filter(Boolean));
  const skins = (json.skins || []).map(s => {
    const m = s.inverseBindMatrices != null ? read(s.inverseBindMatrices, true) : null;
    return { joints: s.joints, inv: s.joints.map((_, k) => m ? new THREE.Matrix4().fromArray(m, k * 16) : new THREE.Matrix4()) };
  });
  const jointSet = new Set(skins.flatMap(s => s.joints));
  T = { json, geos, skins, jointSet, mats };
  setup();
  textures(src, mats);                                       // in the background
  return T;
}

// colour maps, most visible first, one at a time so the game keeps running smoothly
async function textures(src, mats) {
  const json = T.json, seen = new Map();
  const list = mats.filter(m => m.userData.tex != null && !SKIP.test(m.userData.name))
    .sort((a, b) => ORDER.findIndex(r => r.test(a.userData.name)) - ORDER.findIndex(r => r.test(b.userData.name)));
  for (const m of list) {
    try {
      const img = json.images[json.textures[m.userData.tex].source];
      if (!seen.has(img)) {
        const bv = json.bufferViews[img.bufferView];
        const bytes = await src.bytes(bv.byteOffset || 0, bv.byteLength);
        const bmp = await createImageBitmap(new Blob([bytes], { type: img.mimeType || 'image/png' }), { resizeWidth: TEX, resizeHeight: TEX, resizeQuality: 'medium' });
        const tx = new THREE.Texture(bmp);
        tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true;
        seen.set(img, tx);
      }
      m.map = seen.get(img); m.color.set('#ffffff'); m.needsUpdate = true;
    } catch (e) { console.warn('BOA-textuur', m.userData.name, e); }
  }
}

// ---------- one copy of the model: its own bones, shared geometry and materials ----------
function build() {
  const { json, geos, skins, jointSet } = T, objs = [], meshes = [];
  const scene = new THREE.Group(), m = new THREE.Matrix4();
  const make = (i, parent) => {
    const nd = json.nodes[i], o = jointSet.has(i) ? new THREE.Bone() : new THREE.Object3D();
    o.name = (nd.name || '').replace(/_\d+$/, '');
    if (nd.matrix) m.fromArray(nd.matrix).decompose(o.position, o.quaternion, o.scale);
    else {
      if (nd.translation) o.position.fromArray(nd.translation);
      if (nd.rotation) o.quaternion.fromArray(nd.rotation);
      if (nd.scale) o.scale.fromArray(nd.scale);
    }
    parent.add(o); objs[i] = o;
    if (nd.mesh != null) for (const p of geos[nd.mesh]) {
      const sm = nd.skin != null ? new THREE.SkinnedMesh(p.g, p.mat) : new THREE.Mesh(p.g, p.mat);
      sm.castShadow = true; sm.frustumCulled = false; sm.userData.skin = nd.skin;
      o.add(sm); meshes.push(sm);
    }
    for (const c of nd.children || []) make(c, o);
  };
  for (const r of json.scenes[json.scene || 0].nodes) make(r, scene);
  // bind as the file was exported (before we turn and scale it)
  scene.updateMatrixWorld(true);
  for (const sm of meshes) if (sm.isSkinnedMesh) {
    const s = skins[sm.userData.skin];
    sm.bind(new THREE.Skeleton(s.joints.map(j => objs[j]), s.inv), sm.matrixWorld);
  }
  const fix = new THREE.Group(), root = new THREE.Group();
  fix.add(scene); root.add(fix);
  const bones = {};
  for (const o of objs) if (o?.isBone) bones[o.name] = o;
  return { root, fix, bones, meshes };
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion();
const wpos = (o, v = new THREE.Vector3()) => v.setFromMatrixPosition(o.matrixWorld);
const wquat = (o, q = new THREE.Quaternion()) => { o.matrixWorld.decompose(_v, q, _w); return q; };
// turn a bone about its own joint by a rotation C given in the model's frame
function turn(b, C) {
  const qp = wquat(b.parent, _p);                          // local' = inv(parent) · C · parent · local
  b.quaternion.premultiply(_q.copy(qp).invert().multiply(C).multiply(qp));
}

// once: stand the model up facing +z, feet on the ground, hips at rig height; arms down, legs
// straight (the rig's zero pose); then work out, per joint, how a rig rotation maps onto the bone
function setup() {
  const t = build(), { root, fix, bones: B } = t;
  root.updateMatrixWorld(true);
  const need = ['pelvis', 'spine_01', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r'];
  if (need.some(n => !B[n])) throw new Error('onbekend skelet');
  // facing: the toes point forward
  const f = new THREE.Vector3();
  for (const s of ['l', 'r']) f.add(wpos(B['ball_' + s]).sub(wpos(B['foot_' + s])));
  fix.rotation.y = -Math.atan2(f.x, f.z);
  root.updateMatrixWorld(true);
  const ball = Math.min(wpos(B.ball_l).y, wpos(B.ball_r).y), top = wpos(B.head).y;
  const ground = ball - (top - ball) * .025, s = HIP / (wpos(B.pelvis).y - ground);
  fix.scale.setScalar(s);
  root.updateMatrixWorld(true);
  const pv = wpos(B.pelvis), g2 = Math.min(wpos(B.ball_l).y, wpos(B.ball_r).y) - (wpos(B.head).y - Math.min(wpos(B.ball_l).y, wpos(B.ball_r).y)) * .025;
  fix.position.set(-pv.x, -g2, -pv.z);
  root.updateMatrixWorld(true);
  // limbs straight down, one joint after the other
  const down = (bone, child, side) => {
    root.updateMatrixWorld(true);
    const d = wpos(B[child]).sub(wpos(B[bone])).normalize();
    turn(B[bone], new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(side * .06, -1, 0).normalize()));
  };
  const side = n => Math.sign(wpos(B[n]).x) || (n.endsWith('_l') ? 1 : -1);
  for (const x of ['l', 'r']) {
    const sd = side('upperarm_' + x);
    down('upperarm_' + x, 'lowerarm_' + x, sd); down('lowerarm_' + x, 'hand_' + x, sd);
    down('thigh_' + x, 'calf_' + x, 0); down('calf_' + x, 'foot_' + x, 0);
  }
  root.updateMatrixWorld(true);
  // the corrected rest pose, and per mapped joint: bone = inv(parent) · rig · world
  const rest = {};
  for (const [n, b] of Object.entries(B)) rest[n] = b.quaternion.clone();
  const map = {};
  const put = (n) => { const b = B[n]; map[n] = { pre: wquat(b.parent).invert(), post: wquat(b) }; };
  for (const n of ['pelvis', 'spine_01', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r']) put(n);
  // moving the hips up and down: a model-frame offset in the pelvis parent's own units
  const pm = new THREE.Matrix3().setFromMatrix4(B.pelvis.parent.matrixWorld.clone().invert());
  T.lift = new THREE.Vector3(0, 1, 0).applyMatrix3(pm);
  T.pelvis0 = B.pelvis.position.clone();
  T.fixPos = fix.position.clone(); T.fixRot = fix.rotation.y; T.fixScale = s;
  T.rest = rest; T.map = map;
  T.side = { l: side('upperarm_l'), r: side('upperarm_r') };
}

function instance() {
  const t = build();
  t.fix.position.copy(T.fixPos); t.fix.rotation.y = T.fixRot; t.fix.scale.setScalar(T.fixScale);
  for (const [n, q] of Object.entries(T.rest)) t.bones[n]?.quaternion.copy(q);
  return t;
}

// ---------- the BOAs ----------
// g: a BOA from police.js (bike + rider). The rider's own body stays as the far-away version.
export function dressBoa(g) {
  if (!T || g.userData.model) return false;
  const h = g.userData.h; if (!h) return false;
  const low = [];
  h.root.traverse(o => { if (o.isMesh) low.push(o); });
  const t = instance();
  h.root.add(t.root);
  // rig limb -> bone, by the side it hangs on
  const by = s => (T.side.l > 0) === (s > 0) ? 'l' : 'r';
  t.links = [[h.hips, 'pelvis'], [h.torso, 'spine_01'], [h.head, 'head'],
    ...h.arms.flatMap(a => [[a.shoulder, 'upperarm_' + by(a.s)], [a.elbow, 'lowerarm_' + by(a.s)]]),
    ...h.legs.flatMap(l => [[l.hip, 'thigh_' + by(l.s)], [l.knee, 'calf_' + by(l.s)]])];
  g.userData.model = t; g.userData.low = low;
  boaLod(g, true);
  return true;
}

export function poseBoa(g) {
  const t = g.userData.model; if (!t || !t.root.visible) return;
  const h = g.userData.h;
  for (const [j, n] of t.links) {
    const m = T.map[n], b = t.bones[n];
    b.quaternion.copy(m.pre).multiply(j.quaternion).multiply(m.post);
  }
  t.bones.pelvis.position.copy(T.pelvis0).addScaledVector(T.lift, h.hips.position.y - HIP);
}

// near: the full model; far: the light rig (and no skinning cost)
export function boaLod(g, near) {
  const t = g.userData.model; if (!t) return;
  if (t.root.visible === near && g.userData.lodSet) return;
  g.userData.lodSet = true;
  t.root.visible = near;
  for (const m of g.userData.low) m.visible = !near;
}
