import { World } from './world.js';
import { ParkingLot, drawLot, LW, LD } from './lpparking.js';

// Everything you can do in the city, in the low-poly city too: the city's own shops, built again
// with the city's own builders (world.js) on open ground along this map's streets. Casino De
// Gouden Gulden, Club Flamingo, We Have Shoes, Wapenhandel De Jager, Klusmarkt De Hamer,
// Tel-O-Foon and Fietsenmaker Jan (with his alarmed rack of e-bikes under a camera), and parked
// cars to steal at the kerbs.
//
// A builder is a World without a city: its boxes, signs and lamps are drawn into the low-poly
// map's own group (flush), its walls go into this map's collision hash. Every building is drawn
// in its own frame, the door to the street at −z, and turned in quarter turns onto its plot; only
// the building itself is kept (clip), not the rest of the city block around it. The spots, shop
// counters and landmarks it leaves behind are turned with it.
const O = 5000, RES = .5;
const CARS = ['#111417', '#1d2a3a', '#e9ecef', '#5a6168', '#3a0f14', '#0f2a1f'];

// walk-in shops (walkInShop): width, depth and height, colours, the name over the door
const SMALL = {
  wapens:   { kind: 'gun',      W: 16, D: 13, H: 6,   col: '#2f3d32', floor: '#6a5a48', sign: 'WAPENHANDEL DE JAGER', bg: '#1c1c1c', fg: '#e3b11c', poi: 'wapens',   type: 'gunshop',   name: 'Wapenhandel De Jager' },
  klus:     { kind: 'tools',    W: 18, D: 15, H: 8,   col: '#e0e0dc', floor: '#b9b2a4', sign: 'KLUSMARKT DE HAMER',   bg: '#ff6a00', fg: '#ffffff', poi: 'klus',     type: 'hardware',  name: 'Klusmarkt De Hamer' },
  telefoon: { kind: 'telefoon', W: 12, D: 12, H: 6.5, col: '#2b3a5a', floor: '#e9e4da', sign: 'TEL-O-FOON',           bg: '#2fb3ff', fg: '#ffffff', poi: 'telefoon', type: 'phoneshop', name: 'Tel-O-Foon' },
  fiets:    { kind: 'fiets',    W: 13, D: 13, H: 6.5, col: '#2f4f3e', floor: '#b9b2a4', sign: 'FIETSENMAKER JAN',     bg: '#ffc917', fg: '#2b3a5a', poi: 'bikeshop', type: 'bikeshop',  name: 'Fietsenmaker Jan' },
};
const small = id => ({ id, clip: [-1, SMALL[id].W + (id === 'fiets' ? 3 : 1), -1.5, SMALL[id].D + 2.5], build: (s, out) => smallShop(s, id, out) });
// clip: the part of the city block that is the building (block coordinates, x0 x1 z0 z1)
const SPECS = [
  { id: 'casino', clip: [4, 50, -3.7, 28], build: s => s.casino(0, 0) },
  { id: 'club',   clip: [6, 48, -.5, 32],  build: s => s.club(0, 0) },
  { id: 'whs',    clip: [5, 49, -2.5, 20], build: s => s.shoeStore(0, 0) },
  { id: 'tank',   clip: [6, 48, .5, 37],   build: s => s.tankstation(0, 0) },
  small('klus'), small('wapens'), small('fiets'), small('telefoon'),
];

function smallShop(s, id, out) {
  const k = SMALL[id], zf = 1, zb = zf + k.D;
  s.walkInShop(id, k.kind, 0, k.W, zf, zb, -1, k.H, k.W / 2, k.col, k.floor);
  s.sign(k.W / 2, k.H - 1.4, zf - .08, Math.min(k.W - 1.5, 13), 1.1, Math.PI, { kind: 'panel', text: k.sign, bg: k.bg, fg: k.fg });
  s.poi({ id: k.poi, type: k.type, name: k.name, x: k.W / 2, z: zf - 1.5, minX: -1, maxX: k.W + 1, minZ: zf - 2, maxZ: zb + .5 });
  if (id === 'fiets') {
    // Jan's rack along the side wall: expensive e-bikes and fatbikes, alarmed, under a camera
    const rx = k.W + 1.1;
    s.box(rx, zf + 6, .3, 10, .9, '#7d8a90', { mapColor: '#5f6a70', layer: 3 });
    for (let v = zf + 1.6; v < zf + 10.5; v += 1.4) { const [x, z] = s.at(rx + .9, v); out.bikes.push({ x, z, rot: Math.PI / 2 + s.T.a, mix: 'shop', alarm: true }); }
    const [cx, cz] = s.at(rx - .2, zf - .6);
    out.cams.push({ x: cx, z: cz, base: s.T.a + .25 });
  }
}

// a shop inside one of the model's buildings: Wf wide along the street face, D deep, front at v = 0
const HOLLOW = {
  ...SMALL,
  whs: { kind: 'shoes', sign: 'WE HAVE SHOES', bg: '#d71920', fg: '#ffffff', floor: '#ecebe6', poi: 'whs', type: 'shoes', name: 'We Have Shoes' },
};
function hollowShop(s, h, Wf, D, out) {
  const k = HOLLOW[h.id], H = Math.max(4.5, h.H);
  s.walkInShop(h.id, k.kind, .15, Wf - .15, 0, D - .15, -1, H, Wf / 2, h.col, k.floor);
  s.sign(Wf / 2, Math.min(H - 1.2, 4.6), -.06, Math.min(Wf - 2, 12), 1.1, Math.PI, { kind: 'panel', text: k.sign, bg: k.bg, fg: k.fg });
  // shop windows either side of the door
  for (const sx of [-1, 1]) if (Wf > 9) s.box(Wf / 2 + sx * (Wf / 4 + .7), -.02, Math.min(Wf / 2 - 3, 6), .05, 2, '#3a4a55', { y: .5, collide: false, map: false, style: 3 });
  s.poi({ id: k.poi, type: k.type, name: k.name, x: Wf / 2, z: -1.5, minX: -.5, maxX: Wf + .5, minZ: -2.5, maxZ: D + .3 });
  if (h.id === 'fiets' && Wf >= 10) {
    // Jan's alarmed rack along the shop front, under a camera
    const x0 = Wf / 2 + 2.4, x1 = Wf - .6;
    s.box((x0 + x1) / 2, -.6, x1 - x0, .3, .9, '#7d8a90', { mapColor: '#5f6a70', layer: 3 });
    for (let u = x0 + .5; u < x1 - .3; u += 1.1) { const [x, z] = s.at(u, -1.5); out.bikes.push({ x, z, rot: s.T.a, mix: 'shop', alarm: true }); }
    const [cx, cz] = s.at(x1, -.3);
    out.cams.push({ x: cx, z: cz, base: s.T.a - Math.PI / 2 - .4 });          // looking back along the rack
  }
}

// a World that builds into this map: frame T (local → world), clip, and the arrays flush() draws
function builder(lp) {
  const w = lp.world, base = World.prototype, s = Object.create(base);
  Object.assign(s, {
    scene: lp.extra, rand: w.rand, T: null, _in: 0,
    boxes: [], roofs: [], lamps: [], trees: [], bollards: [], cars: [], surfaces: [], pois: [], signs: [], glows: [], teeth: [],
    ceilings: [], camSpots: [], shopSigns: [], rides: [], spots: {}, stores: {}, smokes: [], mapRects: [], bikeSpots: [], boaBlocks: [],
  });
  const inner = fn => { s._in++; try { return fn(); } finally { s._in--; } };
  s.at = (u, v) => {
    const T = s.T; if (!T) return [u, v];
    const du = u - T.uc, dv = v - T.v0;
    return [T.px + du * T.c + dv * T.s, T.pz - du * T.s + dv * T.c];
  };
  s.rect = (minX, maxX, minZ, maxZ) => { const [ax, az] = s.at(minX, minZ), [bx, bz] = s.at(maxX, maxZ); return [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)]; };
  s.inside = (x0, x1, z0, z1, m = 1) => { const T = s.T; if (!T) return true; const [a, b, c, d] = T.clip; return x0 >= a - m && x1 <= b + m && z0 >= c - m && z1 <= d + m; };
  const turn = () => s.T ? s.T.a : 0, odd = () => !!s.T?.odd;
  // the primitives the builders use, moved and turned onto the plot (only on the outermost call:
  // box → collider inside it already gets world coordinates)
  s.box = function (x, z, bw, bd, h, color, o = {}) {
    if (s._in) return base.box.call(s, x, z, bw, bd, h, color, o);
    if (!s.inside(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2)) return null;
    const [X, Z] = s.at(x, z);
    return inner(() => base.box.call(s, X, Z, odd() ? bd : bw, odd() ? bw : bd, h, color, o));
  };
  s.collider = function (minX, maxX, minZ, maxZ, top) {
    if (!s._in) {
      if (!s.inside(minX, maxX, minZ, maxZ)) return { minX, maxX, minZ, maxZ, top, q: 0, off: true };
      [minX, maxX, minZ, maxZ] = s.rect(minX, maxX, minZ, maxZ);
    }
    return w.collider(minX, maxX, minZ, maxZ, top);
  };
  s.ceiling = function (minX, maxX, minZ, maxZ, y) {
    if (!s._in) [minX, maxX, minZ, maxZ] = s.rect(minX, maxX, minZ, maxZ);
    w.ceilings.push({ minX, maxX, minZ, maxZ, y });
  };
  s.sign = function (x, y, z, sw, sh, rot, o) {
    if (s._in) return base.sign.call(s, x, y, z, sw, sh, rot, o);
    if (!s.inside(x, x, z, z)) return;
    const [X, Z] = s.at(x, z);
    inner(() => base.sign.call(s, X, y, Z, sw, sh, rot + turn(), o));
  };
  s.lamp = function (x, z, rot = 0) {
    if (!s.inside(x, x, z, z)) return;
    const [X, Z] = s.at(x, z);
    inner(() => base.lamp.call(s, X, Z, rot + turn()));
  };
  s.tree = function (x, z, sc) {
    if (!s.inside(x, x, z, z)) return;
    const [X, Z] = s.at(x, z);
    inner(() => base.tree.call(s, X, Z, sc));
  };
  s.car = function (x, z, rot = 0) {
    if (!s.inside(x, x, z, z)) return null;
    const [X, Z] = s.at(x, z), r = rot + turn(), along = Math.abs(Math.sin(r)) > .7, [cw, cd] = along ? [4.7, 2] : [2, 4.7];
    const col = w.collider(X - cw / 2, X + cw / 2, Z - cd / 2, Z + cd / 2, 1.45);
    const c = { x: X, z: Z, rot: r, color: CARS[Math.floor(s.rand() * CARS.length)], col };
    s.cars.push(c);
    s.mapRects.push({ x: X, z: Z, w: cw, d: cd, color: '#2a2e33', layer: 4 });
    return c;
  };
  // things the builders push straight into a list: moved too, or dropped when outside the building
  const guard = (arr, fn) => { arr.push = (...items) => { for (const it of items) if (s._in || !s.T || fn(it)) Array.prototype.push.call(arr, it); return arr.length; }; };
  guard(s.glows, g => { if (!s.inside(g.x, g.x, g.z, g.z)) return false; [g.x, g.z] = s.at(g.x, g.z); return true; });
  guard(s.shopSigns, g => { if (!s.inside(g.x, g.x, g.z, g.z)) return false; [g.x, g.z] = s.at(g.x, g.z); g.rot += turn(); return true; });
  guard(s.bikeSpots, () => false);                // the block's bike racks stay behind (Jan's rack is built here)
  guard(s.camSpots, () => false);
  // spots, counters and landmarks the building left behind: into world coordinates
  s.place = o => {
    if (!s.T || !o || typeof o !== 'object' || o.q !== undefined) return o;       // q: a collider, already placed
    if (Array.isArray(o)) { o.forEach(s.place); return o; }
    if (typeof o.minX === 'number' && typeof o.minZ === 'number') [o.minX, o.maxX, o.minZ, o.maxZ] = s.rect(o.minX, o.maxX, o.minZ, o.maxZ);
    if (typeof o.x === 'number' && typeof o.z === 'number') [o.x, o.z] = s.at(o.x, o.z);
    if (typeof o.rot === 'number') o.rot += s.T.a;
    for (const k in o) { const v = o[k]; if (v && typeof v === 'object') s.place(v); }
    return o;
  };
  return s;
}

// ctx: { nodes, S, sp (where you arrive), road(x, z), edge(node), freeRect(...) } from storyMap
export function buildShops(lp, ctx) {
  const { W, H, gx0, gz0, occ, G } = lp, w = lp.world, { nodes, S, sp } = ctx;
  const out = { spots: {}, stores: {}, pois: [], cars: [], bikes: [], cams: [], sub: null };
  const ci = x => Math.floor((x - O - gx0) / RES), cj = z => Math.floor((z - O - gz0) / RES);
  const mark = (arr, minX, maxX, minZ, maxZ, m = 0) => {
    const i0 = Math.max(0, ci(minX - m)), i1 = Math.min(W - 1, ci(maxX + m)), j0 = Math.max(0, cj(minZ - m)), j1 = Math.min(H - 1, cj(maxZ + m));
    for (let j = j0; j <= j1; j++) arr.fill(1, j * W + i0, j * W + i1 + 1);
  };
  // taken: what this map's story put down (vans, fences, crates) and, from now on, the shops
  const taken = lp.taken = new Uint8Array(W * H);
  for (const c of w.colliders.slice(lp.rectCount)) if (!c.off) mark(taken, c.minX, c.maxX, c.minZ, c.maxZ, .3);
  // bad: no room to build: walls, water, slopes, what is taken, and every street tile with its pavement
  const bad = new Uint8Array(W * H);
  for (let c = 0; c < W * H; c++) bad[c] = occ[c] || Math.abs(G[c]) > .45 || taken[c] ? 1 : 0;
  for (const n of nodes) mark(bad, n.x - S / 2, n.x + S / 2, n.z - S / 2, n.z + S / 2, 1.2);
  const W1 = W + 1, SA = new Int32Array(W1 * (H + 1));
  const sum = () => {
    for (let j = 0; j < H; j++) { let row = 0; for (let i = 0; i < W; i++) { row += bad[j * W + i]; SA[(j + 1) * W1 + i + 1] = SA[j * W1 + i + 1] + row; } }
  };
  sum();
  const free = (minX, maxX, minZ, maxZ) => {
    const i0 = ci(minX), i1 = ci(maxX), j0 = cj(minZ), j1 = cj(maxZ);
    if (i0 < 0 || j0 < 0 || i1 >= W || j1 >= H) return false;
    return SA[(j1 + 1) * W1 + i1 + 1] - SA[j0 * W1 + i1 + 1] - SA[(j1 + 1) * W1 + i0] + SA[j0 * W1 + i0] === 0;
  };
  const frame = (spec, px, pz, a) => {
    const c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), [x0, x1, z0] = spec.clip;
    return { px, pz, a: Math.atan2(sn, c), c, s: sn, odd: c === 0, uc: (x0 + x1) / 2, v0: z0, clip: spec.clip };
  };
  const s = builder(lp);
  const foot = T => { s.T = T; const r = s.rect(...T.clip); s.T = null; return r; };

  // a plot: its door to a street (the next tile that way is no street), not too far from where
  // you arrive; if no street has room, the nearest open ground that does
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const plot = spec => {
    let best = null, bs = Infinity;
    for (const n of nodes) {
      if (!n.nb.length) continue;
      for (const [dx, dz] of DIRS) {
        if (ctx.road(n.x + dx * S, n.z + dz * S)) continue;
        const a = Math.atan2(dx, dz), ux = dz, uz = -dx;
        for (const t of [0, -.5, .5, -1, 1, -1.5, 1.5]) {
          const px = n.x + dx * (S / 2 + 1.6) + ux * t * S, pz = n.z + dz * (S / 2 + 1.6) + uz * t * S;
          const T = frame(spec, px, pz, a), r = foot(T);
          if (!free(...r)) continue;
          const score = Math.abs(Math.hypot(px - sp.x, pz - sp.z) - 110) + Math.abs(t) * 6;
          if (score < bs) { bs = score; best = T; }
        }
      }
    }
    if (best) return best;
    const { X0, X1, Z0, Z1 } = lp.box;
    for (let z = Z0 + O; z < Z1 + O; z += 4) for (let x = X0 + O; x < X1 + O; x += 4) {
      const T = frame(spec, x, z, 0), r = foot(T);
      if (!free(...r)) continue;
      const d = Math.hypot(x - sp.x, z - sp.z);
      if (d < bs) { bs = d; best = T; }
    }
    return best;
  };

  // the shops in hollowed buildings first (lowpoly.js pickHollow): the front on the street face
  const done = new Set();
  for (const h of lp.hollow || []) {
    const along = !!h.dx, Wf = along ? h.maxZ - h.minZ : h.maxX - h.minX, D = along ? h.maxX - h.minX : h.maxZ - h.minZ;
    const face = h.dx > 0 ? h.maxX : h.dx < 0 ? h.minX : h.dz > 0 ? h.maxZ : h.minZ;
    const px = along ? face : (h.minX + h.maxX) / 2, pz = along ? (h.minZ + h.maxZ) / 2 : face;
    const T = frame({ clip: [0, Wf, 0, D] }, px, pz, Math.atan2(-h.dx, -h.dz));
    T.clip = [0, Wf, -2.5, D];
    mark(bad, h.minX, h.maxX, h.minZ, h.maxZ, 1.5); mark(taken, h.minX, h.maxX, h.minZ, h.maxZ, .3);
    s.T = T; s.spots = {}; s.stores = {};
    const p0 = s.pois.length;
    hollowShop(s, h, Wf, D, out);
    s.place(s.stores);
    if (h.id === 'whs' && s.stores.whs) {                 // WHS: the till and the cashier for shoes.js
      const st = s.stores.whs; delete s.stores.whs;
      out.spots.whs = { till: st.till, cashier: { x: st.keeper.x, z: st.keeper.z, rot: st.keeper.rot } };
    }
    Object.assign(out.stores, s.stores);
    for (const p of s.pois.slice(p0)) s.place(p);
    s.T = null; done.add(h.id);
  }
  sum();

  for (const spec of SPECS) {
    if (done.has(spec.id)) continue;
    const T = plot(spec);
    if (!T) { console.warn('Low-poly stad: geen plek voor', spec.id); continue; }
    const r = foot(T);
    mark(bad, ...r, 1.5); mark(taken, ...r, .5); sum();
    s.T = T; s.spots = {}; s.stores = {};
    const p0 = s.pois.length;
    spec.build(s, out);
    Object.assign(out.spots, s.place(s.spots));
    Object.assign(out.stores, s.place(s.stores));
    for (const p of s.pois.slice(p0)) s.place(p);
    s.T = null;
  }
  // P-Centrum: a car park along a street, with cars going round it (lpparking.js)
  try {
    const T = plot({ id: 'parking', clip: [0, LW, -1.5, LD] });
    if (T) {
      const r = foot(T);
      mark(bad, ...r, 1.5); mark(taken, ...r, .5); sum();
      s.T = T;
      const p0 = s.pois.length;
      drawLot(s);
      out.lot = new ParkingLot(s, lp);
      for (const p of s.pois.slice(p0)) s.place(p);
      s.T = null;
    } else console.warn('Low-poly stad: geen plek voor de parkeerplaats');
  } catch (e) { console.warn('Low-poly stad: parkeerplaats niet gebouwd', e); s.T = null; }
  out.pois = s.pois;
  // Blokstad has no covered arcade: for the story (mission 4A, "de Winkelpassage") the shops are the
  // one in the middle of the others
  const shopT = ['shoes', 'phoneshop', 'hardware', 'bikeshop', 'gunshop'], list = s.pois.filter(p => shopT.includes(p.type));
  if (list.length && !s.pois.some(p => p.type === 'shops')) {
    const mx = list.reduce((a, p) => a + p.x, 0) / list.length, mz = list.reduce((a, p) => a + p.z, 0) / list.length;
    const mid = list.reduce((b, p) => Math.hypot(p.x - mx, p.z - mz) < Math.hypot(b.x - mx, b.z - mz) ? p : b);
    s.pois.push({ ...mid, id: 'shops', type: 'shops', name: `de winkels bij ${mid.name}` });
  }

  // parked cars: behind the pavement where there is room, one every so often
  s.T = null;
  const kerbs = nodes.filter(n => n.nb.length === 2 && ctx.edge(n)).sort(() => w.rand() - .5), parked = [];
  for (const n of kerbs) {
    if (parked.length >= 14) break;
    if (parked.some(q => Math.hypot(q.x - n.x, q.z - n.z) < 28)) continue;
    const e = ctx.edge(n), rot = e.dx ? 0 : Math.PI / 2, hx = e.dx ? 1.1 : 2.45, hz = e.dx ? 2.45 : 1.1;
    for (const sh of [0, 3, -3]) {
      const x = e.x + e.dx * 2.6 + e.dz * sh, z = e.z + e.dz * 2.6 + e.dx * sh;
      if (!ctx.freeRect(x - hx, x + hx, z - hz, z + hz)) continue;
      s.car(x, z, rot); parked.push(n); mark(taken, x - hx, x + hx, z - hz, z + hz, .3);
      break;
    }
  }
  out.cars = [...s.cars, ...(out.lot?.list || [])];      // the car park's cars too, while they stand in a bay

  // draw it all into the map's group (the builder's own ground plane is the city's: not here)
  const before = lp.extra.children.length;
  s.flush();
  for (const o of lp.extra.children.slice(before)) if (o.userData.noWarp && o.geometry?.parameters?.width === 3000) lp.extra.remove(o);
  // and onto the map
  const g = lp.mapCanvas.getContext('2d'), k = lp.mapScale, o0 = lp.mapOrigin;
  for (const r of [...s.mapRects].sort((a, b) => a.layer - b.layer)) { g.fillStyle = r.color; g.fillRect((r.x - r.w / 2 - o0) * k, (r.z - r.d / 2 - o0) * k, r.w * k, r.d * k); }
  out.sub = s;
  return out;
}
