import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// The police car: "Pony cartoon" (Sketchfab), read by our own GLB reader (only the Three.js core
// may be loaded). One static model, no separate wheels. Loaded once, turned so it drives along +z,
// scaled to a real car's length, wheels on the ground; every police car shares its geometry and
// materials. The flat shadow plane under the model is left out (we cast real shadows).
const FILE = 'pony_cartoon.glb';
const LENGTH = 4.6;                    // m, bumper to bumper
const SKIP = /ground/i;

const TYPE = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

let loading = null, T = null;
export function loadPoliceCar() {
  return loading ||= load().catch(e => { console.warn('Politieauto-model niet geladen:', e); return null; });
}
export const policeCarReady = () => !!T;

async function load() {
  const res = await fetch(FILE);
  if (!res.ok) throw new Error(FILE + ' ' + res.status);
  const buf = await res.arrayBuffer(), dv = new DataView(buf);
  let off = 12, json = null, bin = 0;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
    else if (type === 0x004E4942) bin = off + 8;
    off += 8 + len;
  }
  const read = i => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = SIZE[a.type], [get, b, div] = TYPE[a.componentType];
    const o = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * b, norm = a.normalized && div > 1;
    const out = new (a.componentType === 5126 || norm ? Float32Array : Uint32Array)(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](o + k * stride + c * b, true) / (norm ? div : 1);
    return out;
  };
  // textures
  const tex = await Promise.all((json.textures || []).map(async t => {
    const im = json.images[t.source], bv = json.bufferViews[im.bufferView];
    const bmp = await createImageBitmap(new Blob([new Uint8Array(buf, bin + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType || 'image/png' }));
    const tx = new THREE.Texture(bmp);
    tx.flipY = false; tx.anisotropy = 4; tx.needsUpdate = true;
    return tx;
  }));
  const srgb = i => { const t = tex[i]; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mats = (json.materials || []).map(m => {
    const pb = m.pbrMetallicRoughness || {}, f = pb.baseColorFactor || [1, 1, 1, 1];
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(f[0], f[1], f[2]), metalness: pb.metallicFactor ?? 0, roughness: pb.roughnessFactor ?? 1,
      map: pb.baseColorTexture ? srgb(pb.baseColorTexture.index) : null,
      metalnessMap: pb.metallicRoughnessTexture ? tex[pb.metallicRoughnessTexture.index] : null,
      roughnessMap: pb.metallicRoughnessTexture ? tex[pb.metallicRoughnessTexture.index] : null,
      normalMap: m.normalTexture ? tex[m.normalTexture.index] : null,
      emissiveMap: m.emissiveTexture ? srgb(m.emissiveTexture.index) : null,
      emissive: m.emissiveTexture ? new THREE.Color(...(m.emissiveFactor || [1, 1, 1])) : new THREE.Color(0),
      side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (m.alphaMode === 'BLEND') { mat.transparent = true; mat.opacity = f[3]; mat.depthWrite = false; }
    if (m.alphaMode === 'MASK') mat.alphaTest = m.alphaCutoff ?? .5;
    if (/window/i.test(m.name || '') && !mat.transparent) { mat.transparent = true; mat.opacity = Math.min(f[3], .55); mat.depthWrite = false; }
    mat.name = m.name || '';
    return mat;
  });
  // all meshes with their world matrices
  const root = new THREE.Group(), m4 = new THREE.Matrix4();
  const walk = (i, parent) => {
    const nd = json.nodes[i], o = new THREE.Group();
    if (nd.matrix) m4.fromArray(nd.matrix).decompose(o.position, o.quaternion, o.scale);
    else {
      if (nd.translation) o.position.fromArray(nd.translation);
      if (nd.rotation) o.quaternion.fromArray(nd.rotation);
      if (nd.scale) o.scale.fromArray(nd.scale);
    }
    parent.add(o);
    if (nd.mesh != null) for (const p of json.meshes[nd.mesh].primitives) {
      const mat = mats[p.material] || new THREE.MeshStandardMaterial({ color: '#888' });
      if (SKIP.test(mat.name) || (p.mode ?? 4) !== 4) continue;
      const g = new THREE.BufferGeometry(), A = p.attributes;
      g.setAttribute('position', new THREE.BufferAttribute(read(A.POSITION), 3));
      if (A.NORMAL != null) g.setAttribute('normal', new THREE.BufferAttribute(read(A.NORMAL), 3));
      if (A.TEXCOORD_0 != null) g.setAttribute('uv', new THREE.BufferAttribute(read(A.TEXCOORD_0), 2));
      if (p.indices != null) g.setIndex(new THREE.BufferAttribute(read(p.indices), 1));
      if (A.NORMAL == null) g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = !mat.transparent; mesh.userData.part = mat.name;
      o.add(mesh);
    }
    for (const c of nd.children || []) walk(c, o);
  };
  for (const r of json.scenes[json.scene || 0].nodes) walk(r, root);
  root.updateMatrixWorld(true);

  // bake everything into one frame, then stand it up: length along z, front at +z, wheels at y = 0
  const parts = [];
  root.traverse(o => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); parts.push({ g, mat: o.material, part: o.userData.part }); } });
  const bb = new THREE.Box3();
  for (const p of parts) bb.union(p.g.boundingBox);
  const size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
  const fix = new THREE.Matrix4().makeTranslation(-mid.x, -bb.min.y, -mid.z);
  if (size.x > size.z) fix.premultiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  // the front: a pony car has a long bonnet, so the cabin sits behind the middle
  const cab = new THREE.Box3();
  for (const p of parts) if (/interior/i.test(p.part)) cab.union(p.g.boundingBox);
  if (!cab.isEmpty()) {
    const c = cab.getCenter(new THREE.Vector3()).applyMatrix4(fix);
    if (c.z > 0) fix.premultiply(new THREE.Matrix4().makeRotationY(Math.PI));
  }
  const s = LENGTH / Math.max(size.x, size.z);
  fix.premultiply(new THREE.Matrix4().makeScale(s, s, s));
  const box = new THREE.Box3();
  for (const p of parts) { p.g.applyMatrix4(fix); p.g.computeBoundingBox(); p.g.computeBoundingSphere(); box.union(p.g.boundingBox); }
  const roofZ = cab.isEmpty() ? -.3 : cab.getCenter(new THREE.Vector3()).applyMatrix4(fix).z;
  T = { parts, top: box.max.y, width: box.max.x - box.min.x, roofZ };
  return T;
}

// one police car: the model and a blue light bar on the roof (c.blue[0..1] flash, as before)
export function makePoliceCar() {
  if (!T) return null;
  const group = new THREE.Group();
  for (const p of T.parts) {
    const m = new THREE.Mesh(p.g, p.mat);
    m.castShadow = !p.mat.transparent;
    group.add(m);
  }
  const y = T.top - .04, z = T.roofZ;
  group.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, .1, .3).translate(0, y + .05, z), new THREE.MeshStandardMaterial({ color: '#1c1c1c' })));
  const blue = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#1a2a66', toneMapped: false }));
  for (const s of [-1, 1]) group.add(new THREE.Mesh(new THREE.BoxGeometry(.48, .13, .26).translate(s * .27, y + .16, z), blue[s < 0 ? 0 : 1]));
  return { group, wheels: [], blue, shared: true };      // shared geometry: never disposed
}
