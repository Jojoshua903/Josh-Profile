import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { setFlat } from './warp.js';
import { setAltDistrict } from './world.js';
import { NavGrid } from './nav.js';
import { makeCar } from './models/car.js';
import { mergeColored, box, VC } from './geo.js';
import { buildShops } from './lpshops.js';
import { nextNode } from './altmap.js';
import { makeBoat } from './vehicles.js';
import { planeAt } from './plane.js';

// De low-poly stad: a test world from the dev menu (low-poly-city/source/Untitled.glb, a Blender
// export). 1930 objects, all placed by translation only, in metres: a street grid with 91
// buildings, houses with fences and gardens, 270 trees, 172 street lights, traffic lights, bus
// stops, parked cars, a basketball court and windmills; to the south a park and an airfield,
// container ships out at sea. 1.1 million triangles, three materials (a colour palette texture,
// the lamp glass, the court).
//
// It is read by our own GLB reader (only the Three.js core may be loaded) and merged per 64 m
// tile and material, so it draws in a few hundred calls. Collision is worked out from the real
// shapes, not from bounding boxes:
//   - a ground height map (0.5 m) from the ground, the roads and the court floor;
//   - every other triangle is sampled; whatever sits between knee and head height above the
//     ground there blocks a 0.5 m cell, with the highest point above it as the cell's top
//     (a bus shelter roof doesn't block, its posts do; a car, a fence, a lamp post do);
//   - closed buildings are filled in (no camera inside a house), the sea and the edge are water;
//   - the blocked cells are merged into rectangles and go into the game's own collision hash,
//     as walkable tops: low things you step onto, roofs you can stand on once you get there.
// The world lies far from the city, at (O, O), and is drawn straight (no curved street plan).
// While you are there the city's people, BOAs and cameras rest and this map has its own (storyMap,
// trade): the story, Binas' jobs and the chase go on here. Time of day, weather, light, your bike,
// cars and the camera work as at home. The minimap and the phone map show it from above.
// The cars that stand on the road drive around the street grid (traffic, buildCars, drive).
const FILE = 'low-poly-city/source/Untitled.glb';
const O = 5000;                          // where the test world lies (m, both axes)
const RES = .5;                          // collision grid (m)
const KNEE = .3, HEAD = 1.9, STEP = .75;
const TILE = 64;
const GROUND = /^(City Ground|Road_|House Road|BasketBall Court_1_Material)/;
const LOOSE = /^Grass/;                  // grass tufts: drawn, nothing to bump into
const FAN = /^Windmil Fan/;
const TYPE = { 5120: [Int8Array, 1, 127], 5121: [Uint8Array, 1, 255], 5122: [Int16Array, 2, 32767], 5123: [Uint16Array, 2, 65535], 5125: [Uint32Array, 4, 1], 5126: [Float32Array, 4, 1] };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export class LowPolyWorld {
  // game: { police, npcs, phone, story, cameras, bikes, boaCars, agents } for the story on this map
  constructor({ scene, world, player, hud, cars, renderer, game }) {
    Object.assign(this, { scene, world, player, hud, cars, renderer, game });
    this.on = false; this.ready = null; this.busy = false; this.fans = [];
  }

  load() {
    return this.ready ||= this.build().catch(e => { this.ready = null; throw e; });
  }
  async toggle() {
    if (this.busy) return;
    if (this.on) { this.leave(); return; }
    this.busy = true;
    if (!this.group) this.hud.toast('Low-poly stad laden… (dit duurt even)');
    try { await this.load(); }
    catch (e) { console.warn('Low-poly stad niet geladen:', e); this.hud.toast('De low-poly stad kon niet geladen worden'); this.busy = false; return; }
    this.enter();
    this.busy = false;
  }

  // ---------- reading the file ----------
  async build() {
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
      const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = SIZE[a.type], [Arr, b, div] = TYPE[a.componentType];
      const o = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * b, norm = a.normalized && div > 1;
      if (stride === n * b && o % b === 0 && !norm) return new Arr(buf, o, a.count * n);          // straight out of the file
      const get = { 1: 'getInt8', 2: 'getInt16', 4: 'getFloat32' }, out = new Float32Array(a.count * n);
      const fn = Arr === Float32Array ? 'getFloat32' : Arr === Uint8Array ? 'getUint8' : Arr === Uint16Array ? 'getUint16' : Arr === Uint32Array ? 'getUint32' : get[b];
      for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[fn](o + k * stride + c * b, true) / (norm ? div : 1);
      return out;
    };
    // textures (the palette and the court), straight from the file
    const tex = await Promise.all((json.textures || []).map(async t => {
      const im = json.images[t.source], bv = json.bufferViews[im.bufferView];
      const bmp = await createImageBitmap(new Blob([new Uint8Array(buf, bin + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType || 'image/png' }));
      const tx = new THREE.Texture(bmp);
      tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true;
      return tx;
    }));
    const mats = json.materials.map(m => {
      const pb = m.pbrMetallicRoughness || {}, f = pb.baseColorFactor || [1, 1, 1, 1], glass = /bloom/i.test(m.name);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(f[0], f[1], f[2]), map: pb.baseColorTexture ? tex[pb.baseColorTexture.index] : null,
        metalness: pb.metallicFactor ?? 0, roughness: pb.roughnessFactor ?? .9, side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        emissive: glass ? new THREE.Color('#ffd9a0') : new THREE.Color(0), emissiveIntensity: 0,
      });
      mat.userData.glass = glass;
      return mat;
    });
    this.mats = mats;

    // every object: its triangles in world space (translation only in this file)
    const parts = [];
    let X0 = Infinity, X1 = -Infinity, Z0 = Infinity, Z1 = -Infinity;
    for (const nd of json.nodes) {
      if (nd.mesh == null) continue;
      const t = nd.translation || [0, 0, 0], name = nd.name || '';
      for (const p of json.meshes[nd.mesh].primitives) {
        if ((p.mode ?? 4) !== 4) continue;
        const pos = read(p.attributes.POSITION), acc = json.accessors[p.attributes.POSITION];
        const part = {
          name, t, pos, mat: p.material ?? 0,
          nor: p.attributes.NORMAL != null ? read(p.attributes.NORMAL) : null,
          uv: p.attributes.TEXCOORD_0 != null ? read(p.attributes.TEXCOORD_0) : null,
          idx: p.indices != null ? read(p.indices) : null,
          min: acc.min.map((v, i) => v + t[i]), max: acc.max.map((v, i) => v + t[i]),
        };
        parts.push(part);
        X0 = Math.min(X0, part.min[0]); X1 = Math.max(X1, part.max[0]); Z0 = Math.min(Z0, part.min[2]); Z1 = Math.max(Z1, part.max[2]);
      }
    }
    this.box = { X0, X1, Z0, Z1 };

    // what the story looks for on this map: bus stops, buildings to put Josh on, the fountains
    this.feats = parts.filter(p => /^(Bus Stop|Building|Water Fountain)/.test(p.name)).map(p => ({ name: p.name, min: p.min, max: p.max }));
    this.collision(parts);
    this.meshes(parts);
    this.buildHarbour();
    this.map();
    this.buildCars();
  }

  // ---------- collision ----------
  collision(parts) {
    const { X0, Z0, X1, Z1 } = this.box;
    const W = this.W = Math.ceil((X1 - X0) / RES) + 2, H = this.H = Math.ceil((Z1 - Z0) / RES) + 2;
    const gx0 = this.gx0 = X0 - RES, gz0 = this.gz0 = Z0 - RES;
    const G = this.G = new Float32Array(W * H).fill(-100);      // ground height
    const T = this.T = new Float32Array(W * H).fill(-100);      // highest point of what stands there
    const occ = this.occ = new Uint8Array(W * H);               // 1 blocked, 2 water
    const tri = (p, k, f) => {                                   // triangle k of a part, in world space
      const i = p.idx, a = (i ? i[k] : k) * 3, b = (i ? i[k + 1] : k + 1) * 3, c = (i ? i[k + 2] : k + 2) * 3, s = p.pos, t = p.t;
      f(s[a] + t[0], s[a + 1] + t[1], s[a + 2] + t[2], s[b] + t[0], s[b + 1] + t[1], s[b + 2] + t[2], s[c] + t[0], s[c + 1] + t[1], s[c + 2] + t[2]);
    };
    const count = p => p.idx ? p.idx.length : p.pos.length / 3;
    const cellOf = (x, z) => {
      const i = Math.floor((x - gx0) / RES), j = Math.floor((z - gz0) / RES);
      return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
    };

    // 1. the ground: every cell centre under a ground triangle gets its height (the top one)
    const ground = parts.filter(p => GROUND.test(p.name));
    const RM = this.RM = new Uint8Array(W * H);                  // where the asphalt is (for the traffic)
    for (const p of ground) p.road = /^Road_/.test(p.name);
    for (const p of ground) for (let k = 0, n = count(p); k < n; k += 3) tri(p, k, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      for (const [x, y, z] of [[ax, ay, az], [bx, by, bz], [cx, cy, cz]]) { const c = cellOf(x, z); if (c >= 0 && y > G[c]) G[c] = y; }
      if (Math.abs(d) < 1e-9) return;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - gx0) / RES - .5)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx, cx) - gx0) / RES - .5));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - gz0) / RES - .5)), j1 = Math.min(H - 1, Math.ceil((Math.max(az, bz, cz) - gz0) / RES - .5));
      for (let j = j0; j <= j1; j++) {
        const z = gz0 + (j + .5) * RES;
        for (let i = i0; i <= i1; i++) {
          const x = gx0 + (i + .5) * RES;
          const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
          if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
          const y = u * ay + v * by + w * cy, c = j * W + i;
          if (y > G[c]) G[c] = y;
          if (p.road) RM[c] = 1;
        }
      }
    });
    // street level: the road tiles' usual height becomes y = 0
    const roads = [];
    for (const p of ground) if (/^Road_/.test(p.name)) {
      const c = cellOf((p.min[0] + p.max[0]) / 2, (p.min[2] + p.max[2]) / 2);
      if (c >= 0 && G[c] > -50) roads.push(G[c]);
    }
    roads.sort((a, b) => a - b);
    const lvl = this.lvl = roads.length ? roads[Math.floor(roads.length / 2)] : 0;
    // the cars standing on the road drive (traffic below); they leave no collision behind
    this.traffic(parts);
    // five buildings to put the shops in (pickHollow): no collision from them, their street face cut out
    this.pickHollow(parts);

    // 2. everything else: what stands between knee and head height above the ground blocks
    for (const p of parts) {
      if (GROUND.test(p.name) || LOOSE.test(p.name) || p.moving || p.hollow) continue;
      for (let k = 0, n = count(p); k < n; k += 3) tri(p, k, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
        const L = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - bx, cy - by, cz - bz), Math.hypot(ax - cx, ay - cy, az - cz));
        const m = Math.min(400, Math.max(1, Math.ceil(L / .35)));
        for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
          const u = i / m, v = j / m;
          const x = ax + (bx - ax) * u + (cx - ax) * v, y = ay + (by - ay) * u + (cy - ay) * v, z = az + (bz - az) * u + (cz - az) * v;
          const c = cellOf(x, z);
          if (c < 0) continue;
          const g = G[c] > -50 ? G[c] : lvl, dy = y - g;
          if (dy <= KNEE) continue;
          if (dy < HEAD) occ[c] = 1;
          if (y > T[c]) T[c] = y;
        }
      });
    }
    // 3. raised ground you can't just walk up (a plinth, a quay) blocks too; the sea and the edge are water
    for (let c = 0; c < W * H; c++) {
      if (G[c] < lvl - .6) { occ[c] = 2; continue; }
      if (G[c] > lvl + STEP && !occ[c]) { occ[c] = 1; T[c] = Math.max(T[c], G[c]); }
    }
    for (let i = 0; i < W; i++) { occ[i] = occ[(H - 1) * W + i] = 2; }
    for (let j = 0; j < H; j++) { occ[j * W] = occ[j * W + W - 1] = 2; }
    // 4. closed buildings: what can't be reached from outside and has a roof over it is solid
    const seen = new Uint8Array(W * H), q = new Int32Array(W * H);
    let qh = 0, qt = 0;
    for (let c = 0; c < W * H; c++) if (!occ[c] && (c % W === 1 || c % W === W - 2 || c < 2 * W || c >= (H - 2) * W)) { seen[c] = 1; q[qt++] = c; }
    // start from every open street cell too (the edge may be all water)
    for (let c = 0; c < W * H; c++) if (!occ[c] && !seen[c] && Math.abs(G[c] - lvl) < .05 && T[c] < -50) { seen[c] = 1; q[qt++] = c; }
    while (qh < qt) {
      const c = q[qh++];
      for (const n of [c - 1, c + 1, c - W, c + W]) if (n >= 0 && n < W * H && !seen[n] && !occ[n]) { seen[n] = 1; q[qt++] = n; }
    }
    for (let c = 0; c < W * H; c++) if (!occ[c] && !seen[c] && T[c] > G[c] + HEAD) occ[c] = 1;
    for (let c = 0; c < W * H; c++) { G[c] -= lvl; T[c] -= lvl; }

    // 4b. the harbour: a jetty from the quay out over the sea, its deck walkable (buildHarbour)
    this.port = this.findHarbour(occ, G, seen);
    // 4c. the airfield: a clear, straight runway by one of the map's own planes (plane.js flies ours)
    this.strip = this.findAirfield(parts, occ, G);

    // 5. blocked cells → rectangles (same kind, tops within 0.5 m), into the game's collision hash
    const used = new Uint8Array(W * H), rects = [];
    const key = c => occ[c] === 2 ? -1 : Math.round(T[c] * 2);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = j * W + i;
      if (!occ[c] || used[c]) continue;
      const kk = key(c);
      let w = 1;
      while (i + w < W && occ[c + w] && !used[c + w] && key(c + w) === kk) w++;
      let h = 1;
      grow: while (j + h < H) {
        for (let a = 0; a < w; a++) { const d = (j + h) * W + i + a; if (!occ[d] || used[d] || key(d) !== kk) break grow; }
        h++;
      }
      let top = -100;
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const d = (j + b) * W + i + a; used[d] = 1; top = Math.max(top, T[d]); }
      rects.push({ minX: gx0 + i * RES + O, maxX: gx0 + (i + w) * RES + O, minZ: gz0 + j * RES + O, maxZ: gz0 + (j + h) * RES + O, top: occ[c] === 2 ? 0 : Math.max(top, .5), water: occ[c] === 2 });
    }
    const keep = this.swap({ cells: new Map(), colliders: [], surfaces: [], ceilings: [] });
    for (const r of rects) {
      const c = this.world.collider(r.minX, r.maxX, r.minZ, r.maxZ, r.top);
      if (r.water) c.water = true; else c.walk = true;
    }
    this.mine = this.swap(keep);
    this.rectCount = rects.length;
    // inside a hollowed building: open floor, but nothing else of this map goes there
    for (const h of this.hollow) for (let j = Math.max(0, Math.floor((h.minZ - O - gz0) / RES)); j <= Math.min(H - 1, Math.floor((h.maxZ - O - gz0) / RES)); j++)
      for (let i = Math.max(0, Math.floor((h.minX - O - gx0) / RES)); i <= Math.min(W - 1, Math.floor((h.maxX - O - gx0) / RES)); i++) if (!occ[j * W + i]) occ[j * W + i] = 3;

    // where you arrive: the open road tile nearest the middle of town
    let best = null, bd = Infinity;
    for (const p of ground) if (/^Road_/.test(p.name)) {
      const x = (p.min[0] + p.max[0]) / 2, z = (p.min[2] + p.max[2]) / 2, c = cellOf(x, z), d = Math.hypot(x, z);
      if (c >= 0 && !occ[c] && d < bd) { bd = d; best = { x: x + O, z: z + O, y: Math.max(0, G[c]) }; }
    }
    this.spawn = best || { x: O, z: O, y: 0 };
  }

  // ---------- shops inside buildings ----------
  // Five of the model's own buildings are hollowed out for the city's shops (Klusmarkt, WHS,
  // Wapenhandel, Fietsenmaker Jan, Tel-O-Foon): a block 9 to 32 m on a side and 5 to 16 m high,
  // with a street right in front of one face and nothing standing before the door. Its walls
  // leave no collision (the shop's own walls come instead, lpshops.js), the floor is at street
  // level, and the face to the street is cut out of the mesh: there the shop front goes, in the
  // building's own colour, with a door, glass and the name over it.
  pickHollow(parts) {
    this.hollow = [];
    if (!this.net?.size) return;
    const lvl = this.lvl, SKIP = /^(City Ground|Road_|House Road|BasketBall|Grass)/;
    const within = (q, b, m) => q.min[0] >= b.min[0] - m && q.max[0] <= b.max[0] + m && q.min[2] >= b.min[2] - m && q.max[2] <= b.max[2] + m;
    const blds = [], seen = new Set();
    for (const p of parts) {
      if (!/^Building/.test(p.name) || seen.has(p.t)) continue;
      seen.add(p.t);
      const prims = parts.filter(q => q.t === p.t), min = [...p.min], max = [...p.max];
      for (const q of prims) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], q.min[k]); max[k] = Math.max(max[k], q.max[k]); }
      const w = max[0] - min[0], d = max[2] - min[2], h = max[1] - lvl;
      if (w < 9 || d < 9 || w > 32 || d > 32 || h < 5 || h > 16) continue;
      const b = { min, max, h };
      b.parts = parts.filter(q => !SKIP.test(q.name) && !q.moving && within(q, b, .4));
      blds.push(b);
    }
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], cands = [];
    for (const b of blds) {
      const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2;
      let best = null;
      for (const [dx, dz] of DIRS) {
        const face = dx > 0 ? b.max[0] : dx < 0 ? b.min[0] : dz > 0 ? b.max[2] : b.min[2];
        const fx = dx ? face : cx, fz = dz ? face : cz;
        let gap = null;
        for (let k = .5; k <= 6; k += .5) if (this.cellAt(fx + dx * k, fz + dz * k)) { gap = k; break; }
        if (gap == null || (best && best.gap <= gap)) continue;
        // the way from the door to the street is clear
        const a = face + (dx + dz) * .3, e = face + (dx + dz) * gap, h = 1.8;
        const r = dx ? [Math.min(a, e), Math.max(a, e), cz - h, cz + h] : [cx - h, cx + h, Math.min(a, e), Math.max(a, e)];
        if (parts.some(q => !SKIP.test(q.name) && !q.moving && !b.parts.includes(q) && q.max[1] - lvl > .3 && q.min[0] < r[1] && q.max[0] > r[0] && q.min[2] < r[3] && q.max[2] > r[2])) continue;
        best = { b, dx, dz, gap, face, d: Math.hypot(cx, cz) };
      }
      if (best) cands.push(best);
    }
    cands.sort((a, b) => Math.abs(a.d - 120) - Math.abs(b.d - 120));
    const pick = [];
    for (const c of cands) {
      if (pick.length >= 5) break;
      const cx = (c.b.min[0] + c.b.max[0]) / 2, cz = (c.b.min[2] + c.b.max[2]) / 2;
      if (pick.some(o => Math.hypot((o.b.min[0] + o.b.max[0]) / 2 - cx, (o.b.min[2] + o.b.max[2]) / 2 - cz) < 35)) continue;
      pick.push(c);
    }
    // the biggest is the Klusmarkt, the smallest Tel-O-Foon
    const area = c => (c.b.max[0] - c.b.min[0]) * (c.b.max[2] - c.b.min[2]);
    pick.sort((a, b) => area(b) - area(a));
    const IDS = ['klus', 'whs', 'wapens', 'fiets', 'telefoon'];
    const { W, H, gx0, gz0, G } = this;
    pick.forEach((c, i) => {
      const { b, dx, dz, face } = c;
      let col = null, big = 0;
      for (const q of b.parts) {
        q.hollow = true;
        const r = this.cut(q, dx, dz, face);
        if (r && r.area > big) { big = r.area; col = this.texel(this.mats[q.mat], r.u, r.v); }
      }
      for (const f of this.feats) if (within(f, b, .4)) f.hollow = true;
      // the floor: at street level where the model has no ground under the building
      for (let j = Math.max(0, Math.floor((b.min[2] - gz0) / RES)); j <= Math.min(H - 1, Math.floor((b.max[2] - gz0) / RES)); j++)
        for (let k = Math.max(0, Math.floor((b.min[0] - gx0) / RES)); k <= Math.min(W - 1, Math.floor((b.max[0] - gx0) / RES)); k++)
          if (G[j * W + k] < lvl - .6 || G[j * W + k] > lvl + .45) G[j * W + k] = lvl;
      this.hollow.push({ id: IDS[i], minX: b.min[0] + O, maxX: b.max[0] + O, minZ: b.min[2] + O, maxZ: b.max[2] + O, dx, dz, H: b.h - .45, col: col || '#c9b9a0' });
    });
  }
  // take the triangles of the street face out of a part (facing out, on the face plane); returns
  // the uv of the biggest one taken, for the colour of the new shop front
  cut(p, dx, dz, plane) {
    const s = p.pos, t = p.t, nr = p.nor, n = p.idx ? p.idx.length : s.length / 3, keep = [];
    let best = null;
    for (let k = 0; k < n; k += 3) {
      const ia = p.idx ? p.idx[k] : k, ib = p.idx ? p.idx[k + 1] : k + 1, ic = p.idx ? p.idx[k + 2] : k + 2;
      const ax = s[ia * 3] + t[0], ay = s[ia * 3 + 1], az = s[ia * 3 + 2] + t[2];
      const bx = s[ib * 3] + t[0], by = s[ib * 3 + 1], bz = s[ib * 3 + 2] + t[2];
      const cx = s[ic * 3] + t[0], cy = s[ic * 3 + 1], cz = s[ic * 3 + 2] + t[2];
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const A = Math.hypot(nx, ny, nz) || 1;
      if (nr) { nx = nr[ia * 3] + nr[ib * 3] + nr[ic * 3]; nz = nr[ia * 3 + 2] + nr[ib * 3 + 2] + nr[ic * 3 + 2]; ny = nr[ia * 3 + 1] + nr[ib * 3 + 1] + nr[ic * 3 + 1]; }
      const L = Math.hypot(nx, ny, nz) || 1, out = (nx * dx + nz * dz) / L;
      const along = dx ? (ax + bx + cx) / 3 : (az + bz + cz) / 3;
      if (out > .7 && Math.abs(along - plane) < .8) {
        if (p.uv && (!best || A > best.area)) best = { area: A, u: (p.uv[ia * 2] + p.uv[ib * 2] + p.uv[ic * 2]) / 3, v: (p.uv[ia * 2 + 1] + p.uv[ib * 2 + 1] + p.uv[ic * 2 + 1]) / 3 };
        continue;
      }
      keep.push(ia, ib, ic);
    }
    if (keep.length !== n) p.idx = new Uint32Array(keep);
    return best;
  }
  // the colour of a material at (u, v): its palette texture times its colour
  texel(mat, u, v) {
    const c = new THREE.Color(1, 1, 1), im = mat?.map?.image;
    if (im) {
      const T = this.texCache ||= new Map();
      let d = T.get(im);
      if (!d) {
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
        const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
        d = { w: im.width, h: im.height, px: g.getImageData(0, 0, im.width, im.height).data }; T.set(im, d);
      }
      const x = Math.min(d.w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * d.w))), y = Math.min(d.h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * d.h))), o = (y * d.w + x) * 4;
      c.setRGB(d.px[o] / 255, d.px[o + 1] / 255, d.px[o + 2] / 255, THREE.SRGBColorSpace);
    }
    if (mat?.color) c.multiply(mat.color);
    return '#' + c.getHexString();
  }

  swap(s) {
    const w = this.world, old = { cells: w.cells, colliders: w.colliders, surfaces: w.surfaces, ceilings: w.ceilings };
    Object.assign(w, s);
    return old;
  }
  // the player's ground here: a top you can step onto, otherwise the ground under you
  groundAt(x, z, y) {
    const i = Math.floor((x - O - this.gx0) / RES), j = Math.floor((z - O - this.gz0) / RES);
    if (i < 0 || j < 0 || i >= this.W || j >= this.H) return 0;
    const c = j * this.W + i, g = this.G[c];
    if (this.occ[c] === 1 && this.T[c] > g && this.T[c] <= y + STEP) return this.T[c];
    return Math.max(-1, g);
  }

  // ---------- traffic ----------
  // The roads are laid out in tiles of ~11.4 m (one tile = one street, a lane each way); the big
  // corner pieces are curves. A tile of the road grid counts as road when most of it is asphalt
  // (the road mask from the ground pass), and road tiles link to their neighbours, diagonally
  // where a curve cuts a corner. Every car that stands on the road (bodies, glass and four wheels,
  // found by name and by overlapping boxes) is taken out of the static world and drives this net.
  traffic(parts) {
    const RM = this.RM, W = this.W, H = this.H, gx0 = this.gx0, gz0 = this.gz0;
    const tiles = parts.filter(p => p.road && Math.abs((p.max[0] - p.min[0]) - (p.max[2] - p.min[2])) < .5 && p.max[0] - p.min[0] < 13);
    if (!tiles.length) { this.net = new Map(); this.drivers = []; return; }
    const S = this.S = tiles[0].max[0] - tiles[0].min[0], ox = tiles[0].min[0], oz = tiles[0].min[2];
    const asphalt = (x, z) => { const i = Math.floor((x - gx0) / RES), j = Math.floor((z - gz0) / RES); return i >= 0 && j >= 0 && i < W && j < H && RM[j * W + i] === 1; };
    const { X0, X1, Z0, Z1 } = this.box;
    const net = this.net = new Map(), key = (i, j) => i + ',' + j;
    for (let i = Math.floor((X0 - ox) / S); i <= Math.ceil((X1 - ox) / S); i++) for (let j = Math.floor((Z0 - oz) / S); j <= Math.ceil((Z1 - oz) / S); j++) {
      const cx = ox + (i + .5) * S, cz = oz + (j + .5) * S;
      let n = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (asphalt(cx + a * S * .2, cz + b * S * .2)) n++;
      if (n >= 15) net.set(key(i, j), { i, j, x: cx, z: cz, nb: [] });
    }
    for (const n of net.values()) {
      const at = (a, b) => net.get(key(n.i + a, n.j + b));
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = at(a, b); if (m) n.nb.push(m); }
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const m = at(a, b); if (m && !at(a, 0) && !at(0, b)) n.nb.push(m); }
    }
    this.cellAt = (x, z) => net.get(key(Math.floor((x - ox) / S), Math.floor((z - oz) / S)));

    // the cars: clusters of overlapping vehicle parts of the same make
    const VEH = /^(Sedan Car|Police Car N|Sport Car|Hatchback Car|Classic Car|N_Suv|N_Muscle Car|N_Simple Car|Pick Up|Ambulance Car|Especial Car|School Bus|Bus(?! Stop)|Truck)/;
    const groups = [];
    const touch = (g, p) => p.min[0] < g.max[0] + .15 && p.max[0] > g.min[0] - .15 && p.min[2] < g.max[2] + .15 && p.max[2] > g.min[2] - .15;
    for (const p of parts) {
      const m = VEH.exec(p.name); if (!m) continue;
      const hit = groups.filter(g => g.fam === m[1] && touch(g, p));
      const g = hit[0] || { fam: m[1], list: [], min: [...p.min], max: [...p.max] };
      if (!hit.length) groups.push(g);
      for (const o of hit.slice(1)) { g.list.push(...o.list); for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], o.min[k]); g.max[k] = Math.max(g.max[k], o.max[k]); } groups.splice(groups.indexOf(o), 1); }
      g.list.push(p);
      for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], p.min[k]); g.max[k] = Math.max(g.max[k], p.max[k]); }
    }
    this.drivers = groups.filter(g => {
      const cx = (g.min[0] + g.max[0]) / 2, cz = (g.min[2] + g.max[2]) / 2, len = Math.max(g.max[0] - g.min[0], g.max[2] - g.min[2]);
      return len > 3 && len < 17 && asphalt(cx, cz) && this.cellAt(cx, cz)?.nb.length;
    });
    for (const g of this.drivers) for (const p of g.list) p.moving = true;
  }

  // every driving car as its own little model: the body facing +z, wheels that turn
  buildCars() {
    this.carList = [];
    const M = new THREE.Matrix4(), byMat = list => { const m = new Map(); for (const p of list) { if (!m.has(p.mat)) m.set(p.mat, []); m.get(p.mat).push(p); } return m; };
    const mid = l => { let x = 0, z = 0; for (const p of l) { x += (p.min[0] + p.max[0]) / 2; z += (p.min[2] + p.max[2]) / 2; } return { x: x / l.length, z: z / l.length }; };
    for (const g of this.drivers || []) {
      const cx = (g.min[0] + g.max[0]) / 2, cz = (g.min[2] + g.max[2]) / 2;
      const tires = g.list.filter(p => / Tire/.test(p.name)), front = tires.filter(p => /F[LR] Tire/.test(p.name)), back = tires.filter(p => /B[LR] Tire/.test(p.name));
      let fx, fz;
      if (front.length && back.length) { const a = mid(front), b = mid(back); fx = a.x - b.x; fz = a.z - b.z; }
      else if (g.max[0] - g.min[0] > g.max[2] - g.min[2]) { fx = 1; fz = 0; } else { fx = 0; fz = 1; }
      const h0 = Math.atan2(fx, fz);
      M.makeRotationY(-h0).multiply(new THREE.Matrix4().makeTranslation(-cx, 0, -cz));
      const root = new THREE.Group();
      for (const [mat, list] of byMat(g.list.filter(p => !tires.includes(p)))) {
        const m = this.merge({ mat, list, ground: false }); m.geometry.applyMatrix4(M); m.geometry.computeBoundingSphere(); root.add(m);
      }
      const wheels = [];
      for (const t of tires) {
        const m = this.merge({ mat: t.mat, list: [t], ground: false });
        m.geometry.applyMatrix4(M); m.geometry.computeBoundingBox();
        const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()), r = (m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y) / 2;
        m.geometry.translate(-c.x, -c.y, -c.z); m.geometry.computeBoundingSphere(); m.position.copy(c);
        root.add(m); wheels.push({ m, r: Math.max(.2, r) });
      }
      // length and width in the car's own frame
      const bb = new THREE.Box3().setFromObject(root);
      root.position.set(cx, 0, cz); root.rotation.y = h0;
      this.group.add(root);
      const car = { g: root, wheels, x: cx, z: cz, h: h0, v: 0, len: bb.max.z - bb.min.z, wid: bb.max.x - bb.min.x, stuck: 0, ghost: 0,
        cruise: (/Bus|Truck/.test(g.fam) ? 6 : 7.5) + Math.random() * 1.5 };
      // first stretch: from the tile it stands on to the neighbour most in front of it
      const A = this.cellAt(cx, cz);
      if (A && A.nb.length) {
        let B = A.nb[0], best = -2;
        for (const n of A.nb) { const dx = n.x - A.x, dz = n.z - A.z, d = Math.hypot(dx, dz), dot = (dx * fx + dz * fz) / (d * Math.hypot(fx, fz) || 1); if (dot > best) { best = dot; B = n; } }
        Object.assign(car, { A, B, C: this.pickNext(B, A, car) });
      }
      this.carList.push(car);
    }
  }
  // at a tile: never back, straight on mostly, no new turn right after one (altmap.js); a dead end turns back
  pickNext(n, from, car = null) { return nextNode(n, from, Math.random, car); }
  // a car that went round anyway: a new route from the tile it is on, the way it faces
  reroute(c) {
    const A = this.cellAt(c.x, c.z) || c.A; if (!A?.nb.length) return;
    const fx = Math.sin(c.h), fz = Math.cos(c.h);
    let B = A.nb[0], best = -2;
    for (const n of A.nb) { const dx = n.x - A.x, dz = n.z - A.z, dot = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1); if (dot > best) { best = dot; B = n; } }
    c.since = 0; Object.assign(c, { A, B, C: this.pickNext(B, A, c), spin: 0 });
  }

  // drive: follow the lane (right-hand traffic, LANE m right of the tile centres), keep a gap to
  // whatever is ahead (another car, you), slow down in the bends, push you aside if you stand in the way
  drive(dt) {
    const cars = this.carList; if (!cars?.length || dt <= 0) return;
    const LANE = this.S * .25, LOOK = 5.5, p = this.player.position, lx = p.x - O, lz = p.z - O;
    const driving = this.cars.driving ? this.cars : null;
    // the people and BOAs of this map, in the cars' own coordinates
    const G = this.game, others = [], back = [];
    for (const n of G?.npcs.alt ? G.npcs.list : []) if (n.state !== 'off' && n.w.root.visible) others.push([n.x - O, n.z - O, .3, .6]);
    for (const b of G?.police.alt ? G.police.boas : []) others.push([b.x - O, b.z - O, .8, .8]);
    for (const b of G?.police.alt ? G.boaCars.list : []) others.push([b.x - O, b.z - O, 2.3, 2]);
    for (const c of cars) {
      if (!c.A) continue;
      if (c.held) { c.v = 0; continue; }                     // the driver is being pulled out (cars.js carjacking)
      const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = -fz, rz = fx;
      // along the stretch A→B; past B, on to the next one
      let dx = c.B.x - c.A.x, dz = c.B.z - c.A.z, L = Math.hypot(dx, dz) || 1;
      let t = ((c.x - c.A.x) * dx + (c.z - c.A.z) * dz) / L;
      if (t >= L) { const A = c.B; c.B = c.C; c.A = A; c.C = this.pickNext(c.B, c.A, c); c.spin = 0; dx = c.B.x - c.A.x; dz = c.B.z - c.A.z; L = Math.hypot(dx, dz) || 1; t = ((c.x - c.A.x) * dx + (c.z - c.A.z) * dz) / L; }
      const ux = dx / L, uz = dz / L, s = t + LOOK;
      let px, pz;
      if (s <= L) { px = c.A.x + ux * s + (-uz) * LANE; pz = c.A.z + uz * s + ux * LANE; }
      else {
        const ex = c.C.x - c.B.x, ez = c.C.z - c.B.z, E = Math.hypot(ex, ez) || 1, vx = ex / E, vz = ez / E;
        px = c.B.x + vx * (s - L) + (-vz) * LANE; pz = c.B.z + vz * (s - L) + vx * LANE;
      }
      let dh = Math.atan2(px - c.x, pz - c.z) - c.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      c.h += dh * Math.min(1, dt * 3);
      if ((c.spin = (c.spin || 0) + Math.abs(dh) * Math.min(1, dt * 3)) > Math.PI * 1.6) this.reroute(c);
      // what is in front of us
      let gap = Infinity, you = false;
      const test = (x, z, half, w, isYou) => {
        const ox = x - c.x, oz = z - c.z, a = ox * fx + oz * fz;
        if (a <= 0 || a > c.len / 2 + half + 14) return;
        if (Math.abs(ox * rx + oz * rz) > (c.wid + w) / 2 + .3) return;
        const g = a - c.len / 2 - half;
        if (g < gap) { gap = g; you = !!isYou; }
      };
      if (p.y < 3) test(lx, lz, driving ? 2.3 : .4, driving ? 2 : .8, true);
      for (const o of others) if (Math.abs(o[0] - c.x) < 22 && Math.abs(o[1] - c.z) < 22) test(o[0], o[1], o[2], o[3]);
      if (c.ghost <= 0) for (const o of cars) if (o !== c) test(o.x, o.z, o.len / 2, o.wid);
      c.ghost = Math.max(0, c.ghost - dt);
      let target = c.cruise * (1 - Math.min(.6, Math.abs(dh) * .9));
      if (gap < Infinity) target = Math.min(target, Math.sqrt(2 * 4 * Math.max(0, gap - 1.8)));
      c.v = target < c.v ? Math.max(target, c.v - 8 * dt) : Math.min(target, c.v + 2.5 * dt);
      // two cars waiting for each other on a crossing: one of them goes
      if (c.v < .2 && !you) { if ((c.stuck += dt) > 3.5) { c.ghost = 2; c.stuck = 0; } } else c.stuck = 0;
      if (you && c.v < .5 && (c.honkT = (c.honkT || 0) - dt) <= 0 && gap < 6) { c.honkT = 4; this.world.audio?.play('horn', p.x, p.z); }
      c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
      // you in the way anyway: out to the side (in a car, both of you stop)
      const ex = lx - c.x, ez = lz - c.z, along = ex * fx + ez * fz, side = ex * rx + ez * rz;
      const hl = c.len / 2 + (driving ? 2.2 : .4), hw = c.wid / 2 + (driving ? 1 : .4);
      if (p.y < 2.5 && Math.abs(along) < hl && Math.abs(side) < hw) {
        if (driving) {
          const d = Math.hypot(ex, ez) || 1, k = Math.max(0, hw + 1 - d) * .5;
          driving.car.x += ex / d * k; driving.car.z += ez / d * k;
          if (Math.abs(driving.speed) > 4) this.world.audio?.play('thud', p.x, p.z);
          driving.speed *= .4;
        } else { const sg = side >= 0 ? 1 : -1; p.x += rx * (sg * hw - side); p.z += rz * (sg * hw - side); }
        c.v = Math.min(c.v, .5);
      }
      c.g.position.set(c.x, c.y0 || 0, c.z); c.g.rotation.y = c.h;
      for (const w of c.wheels) w.m.rotation.x += c.v * dt / w.r;
      // a car from P-Centrum on its way back: it turns in at the entrance (lpparking.js)
      if (c.lotCar) { c.lotT += dt; if (this.lot?.wantsBack(c)) back.push(c); }
    }
    for (const c of back) { cars.splice(cars.indexOf(c), 1); this.lot.takeBack(c); }
  }
  // carjacking (cars.js): the car leaves the traffic for good and becomes a drivable car in the
  // scene. A P-Centrum car already is a normal car model; one of this map's own cars gets a holder
  // at street level that carries the position and heading, with the same handles as a car model.
  take(t) {
    this.carList.splice(this.carList.indexOf(t), 1);
    if (t.lotCar) { const lc = t.lotCar; this.scene.attach(lc.dyn); return { model: lc.model, color: lc.color || '#c9ccd0' }; }
    const outer = new THREE.Group();
    outer.position.set(t.x + O, 0, t.z + O); outer.rotation.y = t.h;
    outer.add(t.g); t.g.position.set(0, -this.lvl + (t.y0 || 0), 0); t.g.rotation.set(0, 0, 0);
    this.scene.add(outer);
    const mat = () => new THREE.MeshStandardMaterial({ color: '#888' });
    const mats = { paint: mat(), glass: mat(), trim: mat(), head: new THREE.MeshBasicMaterial(), tail: new THREE.MeshBasicMaterial() };
    const model = { group: outer, mats, lights() {}, wheelR: t.wheels[0]?.r || .34,
      wheels: t.wheels.map(w => ({ pivot: new THREE.Object3D(), spin: w.m, front: false })) };
    return { model, color: '#c9ccd0' };
  }
  // a car from the car park joins the traffic here (and leaves it again: lpparking.js takeBack)
  adopt(o) { this.carList.push(o); }

  // ---------- drawing ----------
  meshes(parts) {
    const group = this.group = new THREE.Group();
    group.userData.warped = true;                 // drawn as it is, never moved by the warp or the smoothing
    group.position.set(O, -this.lvl, O);
    const buckets = new Map();
    for (const p of parts) {
      if (FAN.test(p.name)) { this.fan(p); continue; }
      if (p.moving) continue;                     // a driving car: its own mesh (buildCars)
      const big = GROUND.test(p.name) && p.max[0] - p.min[0] > 200;
      const tx = big ? 'big' : Math.floor((p.min[0] + p.max[0]) / 2 / TILE) + ',' + Math.floor((p.min[2] + p.max[2]) / 2 / TILE);
      const k = tx + '|' + p.mat;
      let b = buckets.get(k);
      if (!b) buckets.set(k, b = { mat: p.mat, list: [], ground: big });
      b.list.push(p);
    }
    for (const b of buckets.values()) group.add(this.merge(b));
    this.drawCalls = buckets.size;
  }
  merge(b) {
    let nv = 0, ni = 0;
    for (const p of b.list) { nv += p.pos.length / 3; ni += p.idx ? p.idx.length : p.pos.length / 3; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, i = 0;
    for (const p of b.list) {
      const n = p.pos.length / 3, t = p.t;
      for (let k = 0; k < n; k++) { pos[(v + k) * 3] = p.pos[k * 3] + t[0]; pos[(v + k) * 3 + 1] = p.pos[k * 3 + 1] + t[1]; pos[(v + k) * 3 + 2] = p.pos[k * 3 + 2] + t[2]; }
      if (p.nor) nor.set(p.nor, v * 3);
      if (p.uv) uv.set(p.uv, v * 2);
      if (p.idx) for (let k = 0; k < p.idx.length; k++) idx[i + k] = p.idx[k] + v;
      else for (let k = 0; k < n; k++) idx[i + k] = v + k;
      v += n; i += p.idx ? p.idx.length : n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (b.list.some(p => !p.nor)) g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mats[b.mat]);
    m.castShadow = !b.ground; m.receiveShadow = true;
    return m;
  }
  // the windmill sails turn, each round its own hub
  fan(p) {
    const c = p.min.map((v, i) => (v + p.max[i]) / 2);
    const g = new THREE.BufferGeometry(), pos = new Float32Array(p.pos.length);
    for (let k = 0; k < pos.length; k += 3) { pos[k] = p.pos[k] + p.t[0] - c[0]; pos[k + 1] = p.pos[k + 1] + p.t[1] - c[1]; pos[k + 2] = p.pos[k + 2] + p.t[2] - c[2]; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (p.nor) g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3));
    if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
    if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1));
    if (!p.nor) g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mats[p.mat]);
    m.position.set(c[0], c[1], c[2]); m.castShadow = true;
    // the axis is the thin side of the sails
    const ext = [0, 1, 2].map(i => p.max[i] - p.min[i]), ax = ext.indexOf(Math.min(...ext));
    this.fans.push({ m, ax: ['x', 'y', 'z'][ax], speed: .35 + Math.random() * .2 });
    this.group.add(m);
  }

  // the map: the world seen from straight above, once, in the minimap's scale
  map() {
    const w = this.world, k = w.mapScale;
    const { X0, X1, Z0, Z1 } = this.box;
    const lo = Math.min(X0, Z0) + O - 10, hi = Math.max(X1, Z1) + O + 10, size = hi - lo, px = Math.min(4096, Math.ceil(size * k));
    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#7d8b6c');
    sc.add(new THREE.HemisphereLight('#ffffff', '#8a8f80', 2.2));
    const sun = new THREE.DirectionalLight('#fff4e0', 1.6); sun.position.set(.4, 1, .3); sc.add(sun);
    sc.add(this.group);
    const cx = (lo + hi) / 2, cam = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 1, 400);
    cam.position.set(cx, 300, cx); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cx);
    const r = this.renderer, rt = new THREE.WebGLRenderTarget(px, px), prev = r.getRenderTarget(), shadows = r.shadowMap.enabled;
    r.shadowMap.enabled = false;
    r.setRenderTarget(rt); r.render(sc, cam);
    const raw = new Uint8Array(px * px * 4);
    r.readRenderTargetPixels(rt, 0, 0, px, px, raw);
    r.setRenderTarget(prev); r.shadowMap.enabled = shadows;
    rt.dispose(); sc.remove(this.group);
    // linear → sRGB, rows bottom-up → top-down
    const lut = new Uint8Array(256);
    for (let i = 0; i < 256; i++) { const l = i / 255; lut[i] = Math.round(255 * (l <= .0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - .055)); }
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const g = cv.getContext('2d'), img = g.createImageData(px, px);
    for (let y = 0; y < px; y++) {
      const src = (px - 1 - y) * px * 4, dst = y * px * 4;
      for (let x = 0; x < px * 4; x += 4) { img.data[dst + x] = lut[raw[src + x]]; img.data[dst + x + 1] = lut[raw[src + x + 1]]; img.data[dst + x + 2] = lut[raw[src + x + 2]]; img.data[dst + x + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
    this.mapCanvas = cv; this.mapOrigin = lo; this.mapScale = px / size;
  }

  // ---------- the story on this map ----------
  // Everything the city's story, jobs and chase need, found on this map once, the first time you
  // come here: the street graph for BOAs, walkers and the Handhaving cars; Binas' safehouse, the
  // heler, the station safe and four bus stops; Josh's roof with its fire escape, Milo's bench by
  // the fountain, the yard with the locked gate (koer) and the Centraal Depot; bikes to steal and
  // cameras on the crossings. The yard and the depot are built here, fences and gates included.
  storyMap() {
    const w = this.world, S = this.S, ph = this.game.phone, rnd = w.rand;
    this.extra = new THREE.Group(); this.extra.userData.warped = true;
    // the street graph, in world coordinates
    const map = new Map();
    for (const n of this.net.values()) map.set(n, { x: n.x + O, z: n.z + O, nb: [] });
    for (const [n, m] of map) m.nb = n.nb.map(k => map.get(k));
    const nodes = [...map.values()];
    const { X0, X1, Z0, Z1 } = this.box;

    const midX = (X0 + X1) / 2 + O;
    const alt = this.alt = { nodes, lane: S / 2 - 2.2, walk: S / 2 - 1, patrols: 8, people: 30, district: (x, z) => x < midX ? 'dorp' : 'stad' };

    // open ground (no wall, no water, at street level), world coordinates
    const freeAt = (x, z) => {
      const i = Math.floor((x - O - this.gx0) / RES), j = Math.floor((z - O - this.gz0) / RES);
      if (i < 0 || j < 0 || i >= this.W || j >= this.H) return false;
      const c = j * this.W + i;
      return !this.occ[c] && Math.abs(this.G[c]) < .45 && !this.taken?.[c];
    };
    const freeRect = (x0, x1, z0, z1) => {
      for (let x = x0; x <= x1; x += .5) for (let z = z0; z <= z1; z += .5) if (!freeAt(x, z)) return false;
      return true;
    };
    const road = (x, z) => !!this.cellAt(x - O, z - O);
    const fs = (x, z) => ph.freeSpot(x, z);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    // the pavement at the edge of a street: next to a node, on a side where the road ends
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const edge = n => {
      for (const [dx, dz] of DIRS) {
        if (road(n.x + dx * S, n.z + dz * S)) continue;
        const x = n.x + dx * (S / 2 - .9), z = n.z + dz * (S / 2 - .9);
        if (freeAt(x, z)) return { x, z, dx, dz };
      }
      return null;
    };
    const sp = this.spawn, by = (a, b) => (n => { const d = dist(n, sp); return d >= a && d <= b; });
    const pick = (test, from = sp, avoid = []) => {
      const c = nodes.filter(n => n.nb.length && test(n) && edge(n) && avoid.every(q => dist(n, q) > 45));
      c.sort((a, b) => dist(a, from) - dist(b, from));
      return c[0] || null;
    };

    // Binas' safehouse, the heler, the station safe
    const nSafe = pick(by(40, 75)) || pick(() => true);
    const eSafe = edge(nSafe);
    const nHeler = pick(by(110, 170), sp, [nSafe]) || pick(by(70, 999), sp, [nSafe]) || nSafe;
    const eHeler = edge(nHeler);
    const away = (n, q) => { const a = Math.atan2(n.x - sp.x, n.z - sp.z) - Math.atan2(q.x - sp.x, q.z - sp.z); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.6; };
    const nKluis = pick(n => by(70, 140)(n) && away(n, nHeler), sp, [nSafe, nHeler]) || pick(by(60, 999), sp, [nSafe, nHeler]) || nHeler;
    const eKluis = edge(nKluis);
    const P = (name, glyph, color, x, z) => ({ name, glyph, color, ...fs(x, z) });
    alt.places = {
      hide: P('Jouw schuilplaats', '⌂', '#3ddc84', sp.x, sp.z),
      safe: P("Binas' safehouse", 'R', '#c0392b', eSafe.x, eSafe.z),
      heler: P('De Heler', '€', '#ffc917', eHeler.x + eHeler.dz * 1.5, eHeler.z + eHeler.dx * 1.5),
      kluis: P('Kluis · stationskantoor', '▣', '#9b59ff', eKluis.x, eKluis.z),
    };
    alt.dealer = new THREE.Vector3(eHeler.x - eHeler.dz * 1.5, 0, eHeler.z - eHeler.dx * 1.5);
    alt.spawn = new THREE.Vector3(sp.x, sp.y || 0, sp.z);
    // the bus stops of the model itself
    const stops = [], NAMES = ['Busplein', 'Marktstraat', 'Parklaan', 'Havenweg', 'Molenweg'];
    for (const f of this.feats) if (/^Bus Stop/.test(f.name)) {
      const x = (f.min[0] + f.max[0]) / 2 + O, z = (f.min[2] + f.max[2]) / 2 + O;
      if (!stops.some(s => Math.hypot(s.x - x, s.z - z) < 8)) stops.push({ x, z });
    }
    alt.stops = stops.slice(0, 4).map((s, i) => ({ name: NAMES[i], ...fs(s.x, s.z) }));
    if (!alt.stops.length) alt.stops = [{ name: NAMES[0], ...fs(sp.x, sp.z) }];

    // the vans: Binas' black one by the safehouse, the heler's white one
    const van = (x, z, rot, color) => {
      const c = makeCar(color); c.group.position.set(x, 0, z); c.group.rotation.y = rot; this.extra.add(c.group);
      const along = Math.abs(Math.sin(rot)) > .7, [vw, vd] = along ? [4.7, 2] : [2, 4.7];
      w.collider(x - vw / 2, x + vw / 2, z - vd / 2, z + vd / 2, 1.45);
    };
    // off the road where there is room behind the pavement, otherwise right on the kerb
    const kerb = (e, shift) => {
      const rot = e.dx ? 0 : Math.PI / 2, ax = e.dz, az = e.dx;
      for (const [out, s] of [[2.6, shift], [2.6, 0], [2.6, -shift], [.2, shift], [.2, 0]]) {
        const x = e.x + e.dx * out + ax * s, z = e.z + e.dz * out + az * s, hx = e.dx ? 1.1 : 2.45, hz = e.dx ? 2.45 : 1.1;
        if (freeRect(x - hx, x + hx, z - hz, z + hz)) return { x, z, rot };
      }
      return { x: e.x + e.dx * .2, z: e.z + e.dz * .2, rot };
    };
    const kv = kerb(eSafe, 6); van(kv.x, kv.z, kv.rot, '#16191d');
    const hv = kerb(eHeler, -5); van(hv.x, hv.z, hv.rot, '#e9ecef');
    const spots = { busje: { x: kv.x, z: kv.z } };

    // Josh's roof: a low, solid building not far off; the fire escape at its foot by the street
    const blds = this.feats.filter(f => /^Building/.test(f.name) && !f.hollow && f.max[1] - this.lvl > 5 && f.max[1] - this.lvl < 15 && f.max[0] - f.min[0] > 6 && f.max[2] - f.min[2] > 6)
      .map(f => ({ f, x: (f.min[0] + f.max[0]) / 2 + O, z: (f.min[2] + f.max[2]) / 2 + O }))
      .filter(b => dist(b, nSafe) > 25).sort((a, b) => Math.abs(dist(a, sp) - 70) - Math.abs(dist(b, sp) - 70));
    for (const b of blds) {
      const f = b.f, hx = (f.max[0] - f.min[0]) / 2, hz = (f.max[2] - f.min[2]) / 2;
      let foot = null;
      for (const [dx, dz] of DIRS) {
        const x = b.x + dx * (hx + 1.3), z = b.z + dz * (hz + 1.3);
        if (freeAt(x, z)) { foot = { x, z }; break; }
      }
      if (!foot) continue;
      spots.roof = { x: b.x, z: b.z, y: f.max[1] - this.lvl };
      spots.fireEscape = foot;
      // a steel ladder up the wall, so you can see where Josh came from
      const fd = Math.hypot(b.x - foot.x, b.z - foot.z) || 1, lx = foot.x + (b.x - foot.x) / fd * 1.1, lz = foot.z + (b.z - foot.z) / fd * 1.1, H = spots.roof.y;
      const parts = [[box(.06, H, .06, -.3, H / 2, 0), '#3a3f44'], [box(.06, H, .06, .3, H / 2, 0), '#3a3f44']];
      for (let y = .4; y < H; y += .4) parts.push([box(.6, .04, .04, 0, y, 0), '#5a6168']);
      const lad = new THREE.Mesh(mergeColored(parts), VC());
      lad.position.set(lx, 0, lz); lad.rotation.y = Math.atan2(b.x - foot.x, b.z - foot.z); this.extra.add(lad);   // rungs along the wall
      break;
    }
    // Milo's bench by the biggest fountain
    const fnt = this.feats.filter(f => /^Water Fountain/.test(f.name)).sort((a, b) => (b.max[0] - b.min[0]) * (b.max[2] - b.min[2]) - (a.max[0] - a.min[0]) * (a.max[2] - a.min[2]))[0];
    if (fnt) {
      const x = fnt.max[0] + O + 2.2, z = (fnt.min[2] + fnt.max[2]) / 2 + O;
      spots.pond = fs(x, z);
      const bench = new THREE.Mesh(mergeColored([[box(.5, .06, 1.8, 0, .45, 0), '#8a5a3a'], [box(.06, .45, 1.8, .22, .7, 0), '#8a5a3a'], [box(.4, .45, .08, 0, .22, -.8), '#3a3f44'], [box(.4, .45, .08, 0, .22, .8), '#3a3f44']]), VC());
      bench.position.set(spots.pond.x + .9, 0, spots.pond.z); this.extra.add(bench);
    }

    // fences (with collision), for the yard and the depot
    const fence = (x0, z0, x1, z1, H, color) => {
      const L = Math.hypot(x1 - x0, z1 - z0); if (L < .1) return;
      const parts = [[box(L, .08, .08, 0, H - .1, 0), color], [box(L, .08, .08, 0, .2, 0), color]];
      for (let s = -L / 2 + .1; s < L / 2; s += .25) parts.push([box(.035, H - .1, .035, s, H / 2, 0), color]);
      const m = new THREE.Mesh(mergeColored(parts), VC()); m.castShadow = true;
      m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); this.extra.add(m);
      w.collider(Math.min(x0, x1) - .1, Math.max(x0, x1) + .1, Math.min(z0, z1) - .1, Math.max(z0, z1) + .1, H);
    };
    const crate = (x, z, sx, sy, sz, color) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz).translate(0, sy / 2, 0), new THREE.MeshStandardMaterial({ color, roughness: .85 }));
      m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; this.extra.add(m);
      w.collider(x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2, sy);
    };
    // the koer: a fenced yard north of a straight street (+z), gate in the middle of its front fence
    const GW = 3.4;
    const yards = nodes.filter(n => n.nb.length && road(n.x - S, n.z) && road(n.x + S, n.z) && !road(n.x, n.z + S))
      .sort((a, b) => Math.abs(dist(a, nSafe) - 60) - Math.abs(dist(b, nSafe) - 60));
    for (const n of yards) {
      const gx = n.x, gz = n.z + S / 2 + 2.5;
      if (!freeRect(gx - 7.5, gx + 4.5, n.z + S / 2 - .4, gz + 10.5) || dist(n, nSafe) < 25) continue;
      for (const [x0, x1] of [[gx - 7, gx - GW / 2], [gx + GW / 2, gx + 4]]) fence(x0, gz, x1, gz, 2.4, '#4a5560');
      fence(gx - 7, gz, gx - 7, gz + 10, 2.4, '#4a5560'); fence(gx + 4, gz, gx + 4, gz + 10, 2.4, '#4a5560'); fence(gx - 7, gz + 10, gx + 4, gz + 10, 2.4, '#4a5560');
      for (let k = 0; k < 3; k++) crate(gx - 5.6 + k * 1.3, gz + 9, 1.1, .9 + (k % 2) * .5, .9, ['#8a9298', '#5a6168', '#2f6c8f'][k]);
      crate(gx + 2.8, gz + 8.6, 1, .8, 1.4, '#6b5038');
      spots.koer = { gate: w.collider(gx - GW / 2, gx + GW / 2, gz - .15, gz + .15, 2.6), x: gx, z: gz, w: GW,
        inside: { x: gx - 1, z: gz + 6 }, out: { x: gx, z: gz - 2.5 } };
      break;
    }
    // the depot: a big compound west of a straight street (−x), sliding gate on the street side
    const depots = nodes.filter(n => n.nb.length && road(n.x, n.z - S) && road(n.x, n.z + S) && !road(n.x - S, n.z) && dist(n, sp) > 70)
      .sort((a, b) => dist(b, sp) - dist(a, sp));
    for (const size of [[22, 11], [16, 9]]) {
      if (spots.depot) break;
      const [DL, DH] = size;
      for (const n of depots) {
        const dx = n.x - S / 2 - 2.5, dz = n.z;
        if (!freeRect(dx - DL - .5, n.x - S / 2 + .4, dz - DH - .5, dz + DH + .5)) continue;
        if (spots.koer && Math.hypot(spots.koer.x - dx, spots.koer.z - dz) < 40) continue;
        const C = '#8b9298', FH = 2.8;
        fence(dx, dz - DH, dx, dz - 3.6, FH, C); fence(dx, dz + 3.6, dx, dz + DH, FH, C);
        fence(dx - DL, dz - DH, dx, dz - DH, FH, C); fence(dx - DL, dz + DH, dx, dz + DH, FH, C); fence(dx - DL, dz - DH, dx - DL, dz + DH, FH, C);
        // pallets of boxed e-bikes, the emergency power cabinet, a guard hut
        for (let k = 0; k < 4; k++) crate(dx - DL + 3 + k * 2.4, dz + DH - 2.5, 1.8, 1.4, 1.2, '#c9a86a');
        for (let k = 0; k < 3; k++) crate(dx - DL + 3 + k * 2.4, dz - DH + 2.5, 1.8, 1.1, 1.2, '#b8955a');
        crate(dx - 8, dz + 6.5, .8, 1.6, .5, '#3c4a3e');
        crate(dx - 3, dz - 7, 2.6, 2.6, 2.2, '#e9e4da');
        const sign = new THREE.Mesh(new THREE.BoxGeometry(.1, .7, 3.4).translate(0, 3.3, 0), new THREE.MeshStandardMaterial({ color: '#003082' }));
        sign.position.set(dx + .1, 0, dz - 5.5); this.extra.add(sign);
        spots.depot = {
          gate: w.collider(dx - .2, dx + .2, dz - 3.6, dz + 3.6, FH), x: dx, z: dz, w: 7.2,
          front: { x: dx + 4, z: dz }, power: { x: dx - 8, z: dz + 6.5 },
          bikes: [0, 1, 2, 3, 4].map(k => ({ x: dx - DL + 4 + k * 1.6, z: dz - 3, rot: 0 })),
        };
        break;
      }
    }
    alt.spots = spots;
    // the city's shops, casino and club, built again here, and parked cars to steal (lpshops.js)
    let shops = { spots: {}, stores: {}, pois: [], cars: [], bikes: [], cams: [], sub: null };
    try { shops = buildShops(this, { nodes, S, sp, road, edge, freeRect }); } catch (e) { console.warn('Low-poly stad: winkels niet gebouwd', e); }
    Object.assign(spots, shops.spots);
    Object.assign(alt, { stores: shops.stores, pois: shops.pois, cars: shops.cars });
    this.sub = shops.sub;
    this.lot = shops.lot;

    // bikes to steal: at the kerb along the streets, a few per stretch
    const bk = this.game.bikes, kerbs = nodes.filter(n => n.nb.length === 2 && edge(n)).sort(() => rnd() - .5).slice(0, 26);
    alt.bikes = [];
    for (const n of kerbs) {
      const e = edge(n), m = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < m; k++) {
        const s = (k - (m - 1) / 2) * 1.4, x = e.x + e.dz * s, z = e.z + e.dx * s;
        if (!freeAt(x, z)) continue;
        bk.add(alt.district(x, z) === 'stad' ? 'stad' : 'dorp', x, z, e.dx ? 0 : Math.PI / 2);
        const b = bk.list[bk.list.length - 1]; bk.makeDynamic(b); alt.bikes.push(b);
      }
    }
    // Jan's stock: alarmed, a siren and BOAs if you cut one loose
    for (const o of shops.bikes) {
      bk.add(o.mix, o.x, o.z, o.rot, { alarm: o.alarm });
      const b = bk.list[bk.list.length - 1]; bk.makeDynamic(b); alt.bikes.push(b);
    }
    // cameras: on the crossings of the eastern half (the "Rijke Stad" of this map) and at the depot
    const cams = this.game.cameras, keepList = cams.list;
    cams.list = [];
    const cross = nodes.filter(n => n.nb.length >= 3 && alt.district(n.x, n.z) === 'stad').sort(() => rnd() - .5);
    for (const n of cross) {
      if (cams.list.length >= 8) break;
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const x = n.x + sx * (S / 2 + .5), z = n.z + sz * (S / 2 + .5);
        if (!freeAt(x, z) || road(x, z)) continue;
        cams.add(x, z, Math.atan2(n.x - x, n.z - z));
        break;
      }
    }
    if (spots.depot) { const d = spots.depot; cams.add(d.x + 1.5, d.z - 5, Math.PI / 2 + .4); cams.add(d.x + 1.5, d.z + 5, Math.PI / 2 - .4); }
    for (const c of shops.cams) cams.add(c.x, c.z, c.base);                 // over Jan's rack
    alt.cams = cams.list;
    // the BOAs' navigation grid, last: it has to know the fences, the vans and the camera poles too
    alt.nav = new NavGrid(w, 1.15, { ox: Math.floor(X0 + O) - 2, oz: Math.floor(Z0 + O) - 2, w: Math.ceil(X1 - X0) + 4, h: Math.ceil(Z1 - Z0) + 4, colliders: w.colliders });
    cams.list = keepList;
    // the cameras' poles stand in this map's scene group from now on
    for (const c of alt.cams) { const g = c.sweep.parent; this.scene.remove(g); this.extra.add(g); }
  }

  // ---------- the sea and the harbour ----------
  // The quay nearest the middle of town that looks out over open water (at least 24 m out and
  // 5.5 m to either side). From there a 16 m jetty runs out: its cells become street-level ground,
  // so you walk onto it; boats can't sail through it. Grid coordinates, before the rectangles.
  findHarbour(occ, G, seen) {
    const { W, H, gx0, gz0 } = this, LEN = 32, SIDE = 11, OUT = 48;
    const wet = (i, j) => i > 1 && j > 1 && i < W - 2 && j < H - 2 && occ[j * W + i] === 2;
    let best = null, bd = Infinity;
    for (let j = 2; j < H - 2; j += 2) for (let i = 2; i < W - 2; i += 2) {
      const c = j * W + i;
      if (occ[c] || !seen[c] || Math.abs(G[c]) > .08) continue;
      const d = Math.hypot(gx0 + (i + .5) * RES, gz0 + (j + .5) * RES);
      if (d >= bd) continue;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!wet(i + di * 2, j + dj * 2)) continue;              // the quay edge within a metre
        let ok = true;
        for (let t = 3; t <= OUT && ok; t += 3) for (let s = -SIDE; s <= SIDE; s += 2) if (!wet(i + di * t - dj * s, j + dj * t + di * s)) { ok = false; break; }
        if (ok) { bd = d; best = { i, j, di, dj }; break; }
      }
    }
    if (!best) return null;
    const { i, j, di, dj } = best, sea = [];
    for (let t = 6; t <= OUT; t += 6) for (let s = -SIDE; s <= SIDE; s += 4) { const g = G[(j + dj * t + di * s) * W + i + di * t - dj * s]; if (g > -50) sea.push(g); }
    sea.sort((a, b) => a - b);
    for (let t = 1; t <= LEN; t++) for (let s = -2; s <= 2; s++) { const c = (j + dj * t + di * s) * W + i + di * t - dj * s; occ[c] = 0; G[c] = 0; }
    return { x: gx0 + (i + .5) * RES, z: gz0 + (j + .5) * RES, dx: di, dz: dj, len: LEN * RES, sea: sea.length ? Math.min(-.3, sea[sea.length >> 1]) : -1 };
  }
  // open sea under (x, z), world coordinates (cars.js sails here)
  seaAt(x, z) {
    if (!this.on || !this.occ) return false;
    const i = Math.floor((x - O - this.gx0) / RES), j = Math.floor((z - O - this.gz0) / RES);
    return i > 1 && j > 1 && i < this.W - 2 && j < this.H - 2 && this.occ[j * this.W + i] === 2;
  }
  // the nearest walkable bit of quay within R m (stepping off a boat), world coordinates
  shoreNear(x, z, R = 9) {
    const W = this.W, H = this.H, i0 = Math.floor((x - O - this.gx0) / RES), j0 = Math.floor((z - O - this.gz0) / RES), n = Math.ceil(R / RES);
    let best = -1, bd = Infinity;
    for (let dj = -n; dj <= n; dj++) for (let di = -n; di <= n; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const c = j * W + i, d = di * di + dj * dj;
      if (!this.occ[c] && Math.abs(this.G[c]) < .6 && d < bd) { bd = d; best = c; }
    }
    return best < 0 ? null : { x: this.gx0 + (best % W + .5) * RES + O, z: this.gz0 + (Math.floor(best / W) + .5) * RES + O, y: Math.max(0, this.G[best]) };
  }
  // Near the first of the map's parked planes: a spot with 110 m of open, flat ground straight
  // ahead (and 5 m free to either side), the nearer the better. Grid coordinates, like the harbour.
  findAirfield(parts, occ, G) {
    const pl = parts.find(p => /^Air Plane/.test(p.name)); if (!pl) return null;
    const { W, H, gx0, gz0 } = this, cx = (pl.min[0] + pl.max[0]) / 2, cz = (pl.min[2] + pl.max[2]) / 2;
    const ci = Math.floor((cx - gx0) / RES), cj = Math.floor((cz - gz0) / RES), R = 140, RUN = 220, SIDE = 10;
    const free = (i, j) => i > 1 && j > 1 && i < W - 2 && j < H - 2 && !occ[j * W + i] && Math.abs(G[j * W + i]) < .25;
    let best = null, bd = Infinity;
    for (let dj = -R; dj <= R; dj += 4) for (let di = -R; di <= R; di += 4) {
      const i = ci + di, j = cj + dj, d = di * di + dj * dj;
      if (d >= bd || d < 30 * 30 || !free(i, j)) continue;      // not on top of the model's own plane
      for (const [ui, uj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let ok = true;
        for (let t = 0; t <= RUN && ok; t += 4) for (let s = -SIDE; s <= SIDE; s += 5) if (!free(i + ui * t - uj * s, j + uj * t + ui * s)) { ok = false; break; }
        if (ok) { bd = d; best = { x: gx0 + (i + .5) * RES, z: gz0 + (j + .5) * RES, rot: Math.atan2(ui, uj) }; break; }
      }
    }
    return best;
  }
  // the jetty itself: planks on posts, bollards, a railing and a life ring at the end, a harbour
  // sign, and four speedboats moored along it (free to take, the harbour master calls it in)
  buildHarbour() {
    // the plane on the airfield (plane.js), nose down the runway
    if (this.strip && this.cars?.planes) { const s = this.strip; this.cars.planes.push(planeAt(this.scene, s.x + O, s.z + O, s.rot, '#ffc917')); }
    const P = this.port; if (!P || !this.cars) return;
    const g = new THREE.Group(), L = this.lvl, at = (t, s) => [P.x + P.dx * (t + .5) - P.dz * s, P.z + P.dz * (t + .5) + P.dx * s];
    const rot = Math.atan2(P.dx, P.dz), wood = '#7a5a3a', dark = '#4e3a26', parts = [];
    const put = (geo, t, s, y) => { const [x, z] = at(t, s); geo.rotateY(rot).translate(x, y + L, z); return geo; };
    parts.push([put(new THREE.BoxGeometry(2.6, .14, P.len), P.len / 2, 0, -.05), wood]);
    for (let t = .8; t < P.len; t += .8) parts.push([put(new THREE.BoxGeometry(2.62, .02, .04), t, 0, .025), dark]);   // gaps between the planks
    for (let t = 1.5; t <= P.len; t += 3) for (const s of [-1.25, 1.25]) {
      parts.push([put(new THREE.CylinderGeometry(.13, .13, -P.sea + 1.6, 8), t, s, (P.sea - 1.2) / 2 + .1), dark]);
      parts.push([put(new THREE.CylinderGeometry(.11, .14, .45, 8), t, s * 1.02, .22), '#2b2f33']);                    // bollards
    }
    parts.push([put(new THREE.BoxGeometry(2.6, .06, .06), P.len - .1, 0, .95), wood]);
    for (const s of [-1.25, 0, 1.25]) parts.push([put(new THREE.BoxGeometry(.07, 1, .07), P.len - .1, s, .5), wood]);
    parts.push([put(new THREE.TorusGeometry(.3, .07, 6, 14), P.len - .05, .6, .62), '#ff6a1a']);
    const m = new THREE.Mesh(mergeColored(parts), VC()); m.castShadow = m.receiveShadow = true; g.add(m);
    // the sign at the quay end
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const x2 = cv.getContext('2d'); x2.fillStyle = '#1d4f9c'; x2.fillRect(0, 0, 256, 96); x2.fillStyle = '#fff'; x2.font = '900 40px sans-serif'; x2.textAlign = 'center';
    x2.fillText('HAVEN', 128, 46); x2.font = '700 22px sans-serif'; x2.fillText('speedboten · F', 128, 80);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide, toneMapped: false }));
    const [sx, sz] = at(-.6, 1.8); sign.position.set(sx, 2 + L, sz); sign.rotation.y = rot + Math.PI; g.add(sign);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2, 6), new THREE.MeshStandardMaterial({ color: '#2b2f33' })); pole.position.set(sx, 1 + L, sz); g.add(pole);
    this.group.add(g);
    // the boats, in the game's own scene (cars.js steers them), along both sides of the jetty
    const colors = ['#d4231a', '#f4f1ea', '#1f6fd4', '#121417'];
    [[4.5, -1], [4.5, 1], [11, -1], [11, 1]].forEach(([t, s], k) => {
      const [bx, bz] = at(t, s * 2.7), [dx, dz] = at(t, s * .7), b = makeBoat(colors[k]), y = P.sea + .02;
      b.group.position.set(bx + O, y, bz + O); b.group.rotation.y = rot; this.scene.add(b.group);
      this.cars.boats.push({ x: bx + O, z: bz + O, rot, color: colors[k], kind: 'boot', model: b, dyn: b.group, free: true, boat: true, wy: P.sea, harbour: true, dock: { x: dx + O, z: dz + O, y: 0 } });
    });
  }

  // ---------- in and out ----------
  enter() {
    const p = this.player, w = this.world, G = this.game;
    if (this.cars.driving) this.cars.exit(true, true);
    if (G.story.mission) G.story.fail('Missie afgebroken · je bent van stad gewisseld');
    this.back = { x: p.position.x, y: p.position.y, z: p.position.z };
    setFlat(true);
    this.keep = this.swap(this.mine);
    this.home = { canvas: w.mapCanvas, origin: w.mapOrigin, scale: w.mapScale };
    w.mapCanvas = this.mapCanvas; w.mapOrigin = this.mapOrigin; w.mapScale = this.mapScale;
    w.groundAt = (x, z, y) => this.groundAt(x, z, y);
    this.scene.add(this.group);
    if (!this.alt) this.storyMap();
    this.scene.add(this.extra);
    this.on = true;
    this.trade(true);
    this.put(this.spawn.x, this.spawn.y, this.spawn.z);
    this.hud.toast('Low-poly stad · het verhaal gaat hier verder · terug via het dev-menu');
  }
  leave() {
    const w = this.world, G = this.game;
    if (this.cars.driving) this.cars.exit(true, true);
    if (G.story.mission) G.story.fail('Missie afgebroken · je bent van stad gewisseld');
    this.scene.remove(this.group); this.scene.remove(this.extra);
    this.mine = this.swap(this.keep);
    delete w.groundAt;
    w.mapCanvas = this.home.canvas; w.mapOrigin = this.home.origin; w.mapScale = this.home.scale;
    setFlat(false);
    this.on = false;
    this.trade(false);
    this.put(this.back.x, this.back.y, this.back.z);
    this.hud.toast('Terug in de stad');
  }
  // hand the game over to this map (on) or back to the city: places, police, people, cameras, story
  trade(on) {
    const w = this.world, G = this.game, ph = G.phone, a = this.alt;
    for (const c of [...G.boaCars.list]) G.boaCars.remove(c);
    for (const ag of G.agents.list) G.agents.remove(ag);
    G.agents.list = [];
    if (on) {
      this.homeW = { spawn: w.spawn, dealer: w.dealer, spots: w.spots, pois: w.pois, stores: w.stores, cars: w.cars, places: ph.places, stops: ph.stops, cams: G.cameras.list };
      Object.assign(w, { spawn: a.spawn, dealer: a.dealer, spots: a.spots, pois: a.pois || [], stores: a.stores || {}, cars: a.cars || [] });
      ph.places = a.places; ph.stops = a.stops; G.cameras.list = a.cams;
      setAltDistrict(a.district);
    } else {
      const h = this.homeW;
      Object.assign(w, { spawn: h.spawn, dealer: h.dealer, spots: h.spots, pois: h.pois, stores: h.stores, cars: h.cars });
      ph.places = h.places; ph.stops = h.stops; G.cameras.list = h.cams;
      setAltDistrict(null);
    }
    G.police.useAlt(on ? a : null);
    G.npcs.useAlt(on ? a : null);
    G.story.useAlt(on ? a : null);
    // the shops, the casino and the club of this map: their people go along, the landmarks swap
    G.shoes?.useSpot(w.spots.whs); G.casino?.useSpot(w.spots.casino); G.club?.useSpot(w.spots.club);
    G.stores?.useSpots(w.stores); G.life?.setPois(); G.tank?.useSpot(w.spots.tank);
    ph.mapPan = null;                             // the phone map follows you again on this map
    // Binas' informant job: the man in the red coat walks on this map now
    const g = ph.goal;
    if (g && (g.type === 'hit' || g.type === 'bribe')) {
      if (ph.inf) ph.inf.informant = false;
      ph.inf = G.npcs.spawn('stad', this.player.position, { shirt: '#b3261e', hat: 'beanie', hatColor: '#111', umbrella: null, bag: null, shopping: null });
      ph.inf.informant = true; ph.inf.speed = .8;
    }
    // your own bike comes along, parked next to where you arrive
    const own = G.bikes.list.find(b => b.owned && b !== this.player.bike && b.mesh);
    const at = on ? this.spawn : this.back;
    if (own && !this.player.bike) {
      own.x = at.x + .6; own.z = at.z + 1.4; own.rot = Math.PI / 2;
      own.mesh.position.set(own.x, 0, own.z); own.mesh.rotation.set(0, own.rot, 0);
    }
    this.onSwap?.();
  }
  put(x, y, z) {
    const p = this.player;
    p.position.set(x, y, z);
    if (p.bike) { p.bike.x = x; p.bike.z = z; p.bike.y = y; p.speedB = 0; }
    p.vy = 0; p.vel?.set(0, 0, 0);
  }

  // every frame while you are there: the sails turn, the lamps glow at night
  update(dt, night) {
    if (!this.on) return;
    for (const f of this.fans) f.m.rotation[f.ax] += f.speed * dt;
    this.drive(dt);
    this.sub?.setNight(night);                    // the shop signs and lamps light up
    this.lot?.update(dt);                         // P-Centrum: in, park, out, round again
    const glow = Math.min(1, night * 1.4) * 2.2;
    for (const m of this.mats) if (m.userData.glass && m.emissiveIntensity !== glow) m.emissiveIntensity = glow;
  }
}
