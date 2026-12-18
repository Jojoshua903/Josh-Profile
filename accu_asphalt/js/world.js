import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { cityMaterial, roofMaterial } from './shaders.js';
import { mergeColored, cyl, sph, tube, box as gbox, VC } from './geo.js';
import { carGeometry, carMaterials } from './models/car.js';
import { boxMatrix, placeMatrix, bakeObject, warpGeometry, rectOutline, warp } from './warp.js';

// City grid: N x N blocks, street lines every P metres, streets S wide.
export const N = 8, P = 70, S = 16, B = P - S;
export const SIZE = N * P + S, OFF = -SIZE / 2;
export const lineC = i => OFF + i * P + S / 2;   // centre of street line i
export const blockMin = i => OFF + i * P + S;     // min edge of block i
const CELL = 10;                                  // collision hash cell (m)
const CHUNK = 64, VIEW = 170;                     // render chunk size & stream distance (m)
const CANAL_LINE = 2;                             // street line that is a canal in Het Dorp (west of the motorway)
const STEP = .75;                                 // highest step the player can walk up

// Three regions and the motorway between them. The motorway lies on two street lines: A7 runs
// north-south on line HWY_X (from the tunnel in the north edge down to knooppunt De Knoop on
// line HWY_Z) and A42 runs east-west on line HWY_Z from tunnel to tunnel. North of A42: Het Dorp
// to the west of A7, De Rijke Stad to the east. South of A42: De Vrijstaande Huizen.
// Side streets only meet the motorway at the four exits (traffic lights, a bike crossing);
// everywhere else they stop at the guardrail.
export const HWY_X = 4, HWY_Z = 5;
export const ST0 = 5, ST1 = 6;                    // Centraal Station: the two block columns it fills (rows 1 to 3)
// every street that meets the motorway crosses it (traffic lights, zebra); only De Knoop stays closed
export const EXITS = [...Array.from({ length: HWY_Z }, (_, j) => [HWY_X, j]), ...Array.from({ length: N + 1 }, (_, i) => [i, HWY_Z]).filter(([i]) => i !== HWY_X)];
export const exitNo = (i, j) => j === HWY_Z ? (i < HWY_X ? 6 + i : 5 + i) : j + 1;   // A7 from the north 1-5, A42 west to east 6-13
export const hwyNode = (i, j) => j === HWY_Z || (i === HWY_X && j < HWY_Z);
export const exitAt = (i, j) => EXITS.some(([a, b]) => a === i && b === j);
export const hwySeg = (axis, line, k) => axis === 'z' ? line === HWY_X && k < HWY_Z : line === HWY_Z;
// Can cyclists, BOAs and walkers use this stretch of street (segment k on a line)? Not the
// motorway itself, not the canal, and not the dead-end stubs that run up to the guardrail.
export function roadOk(axis, line, k) {
  if (k < 0 || k >= N || line < 0 || line > N) return false;
  if (hwySeg(axis, line, k)) return false;
  if (axis === 'x' && line === CANAL_LINE && k < HWY_X) return false;
  const ends = axis === 'x' ? [[k, line], [k + 1, line]] : [[line, k], [line, k + 1]];
  for (const [i, j] of ends) if (hwyNode(i, j) && !exitAt(i, j)) return false;
  return true;
}

export const DISTRICTS = {
  dorp:    { name: 'Het Dorp',              sub: 'Klinkers · dorpsplein · iedereen kent iedereen', risk: 1 },
  stad:    { name: 'De Rijke Stad',         sub: "Dure e-bikes · camera's · veel getuigen",        risk: 3 },
  villa:   { name: 'De Vrijstaande Huizen', sub: 'Grote kavels · heggen · lange afstanden',        risk: 1 },
  snelweg: { name: 'De Snelweg',            sub: 'Open terrein · nergens dekking · kijk uit',      risk: 2 },
  lowpoly: { name: 'Low-poly stad',          sub: 'Testwereld · dev-menu',                         risk: 0 },
};
// another map (the low-poly test world, lowpoly.js) can say which part of it is which district
let ALT_DISTRICT = null;
export const setAltDistrict = fn => { ALT_DISTRICT = fn; };
export const districtAt = (x, z) => {
  if (ALT_DISTRICT) return ALT_DISTRICT(x, z);
  const zH = lineC(HWY_Z);
  if (Math.abs(z - zH) < S / 2 || (z < zH && Math.abs(x - lineC(HWY_X)) < S / 2)) return 'snelweg';
  return z > zH ? 'villa' : x < lineC(HWY_X) ? 'dorp' : 'stad';
};
// what the streets are made of: klinkers in the village, smooth dark asphalt in the city
const ROAD = { dorp: ['#7b4f42', 13], stad: ['#2f3236', 10], villa: ['#45474a', 10], snelweg: ['#2b2d30', 15] };
const HW = { road: '#2b2d30', map: '#e09a3c', line: '#f0efe8', rail: '#b9bdc1', post: '#7d8287', barrier: '#a9a59c' };

const C = {
  road: '#3b3e42', sidewalk: '#9a968e', bike: '#a8443a', water: '#2e5670', quay: '#77716a',
  grass: '#6f8f4e', fence: '#6b5038', paving: '#a39e95', alley: '#8d877d', gravel: '#7a756c',
};
const BRICK = ['#8e3b2e', '#7a3426', '#9b4a36', '#6d3a2c', '#a35a43', '#84453a'];
const ROOF = ['#3a3d42', '#5a3128', '#45403b', '#6a3a2c'];
const GLASS = ['#7f95a6', '#9aa9b3', '#5f7383', '#8d9aa0', '#6c7f8c'];
const FACADE = ['#7a2e2a', '#c79a4a', '#e6dcc5', '#2f4f3e', '#2b3a5a', '#9c5a3c', '#d8c7a1', '#4b2a2a'];
const SHED = ['#5b6b4a', '#8a6d4b', '#4c5a66'];
const CONTAINER = ['#b5452f', '#2f6c8f', '#c98f2a', '#3c7a4d', '#7b4a8c', '#a63a3a'];
const WAREHOUSE = ['#7c8790', '#6e7d6a', '#8a7f73', '#5f6b75'];
const LAUNDRY = ['#f4f1ea', '#c0392b', '#2b6cb0', '#e3b11c', '#ff8fb1', '#3c7a4d', '#ffffff', '#1c1c1c', '#8e44ad'];
const TAGS = ['#ff3fa4', '#3ddc84', '#ffc917', '#2fb3ff', '#ff6a2b', '#ffffff', '#b47cff'];
const CAR = ['#111417', '#1d2a3a', '#e9ecef', '#5a6168', '#3a0f14', '#0f2a1f'];
const POSTER = ['#ff3fa4', '#ffc917', '#2fb3ff', '#ff6a2b', '#b47cff', '#3ddc84', '#ff4d4d'];

function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Canvas for a sign: neon lettering, a painted panel, a film poster or a vertical blade sign.
const FONT = '"Arial Black", "Helvetica Neue", Helvetica, system-ui, sans-serif';
// does the segment a→b pass through sphere s {x, y, z, r}?
function segSphere(ax, ay, az, bx, by, bz, s) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / L));
  const px = ax + dx * t - s.x, py = ay + dy * t - s.y, pz = az + dz * t - s.z;
  return px * px + py * py + pz * pz < s.r * s.r;
}
function signTexture(s) {
  const PX = 96, cv = document.createElement('canvas');
  cv.width = Math.min(2048, Math.max(64, Math.round(s.w * PX)));
  cv.height = Math.min(2048, Math.max(32, Math.round(s.h * PX)));
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const fit = (text, maxW, size, weight = 900) => {
    let fs = size;
    do { g.font = `${weight} ${fs}px ${FONT}`; fs -= 2; } while (g.measureText(text).width > maxW && fs > 8);
  };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (s.kind === 'neon') {
    g.fillStyle = '#140c12'; g.fillRect(0, 0, W, H);
    g.strokeStyle = s.fg; g.lineWidth = H * .03; g.shadowColor = s.fg; g.shadowBlur = H * .12;
    g.strokeRect(H * .08, H * .08, W - H * .16, H - H * .16);
    fit(s.text, W * .86, H * .55);
    for (let k = 0; k < 3; k++) { g.fillStyle = k < 2 ? s.fg : '#ffe6f3'; g.shadowBlur = H * (k < 2 ? .2 : .04); g.fillText(s.text, W / 2, H * .53); }
  } else if (s.kind === 'vertical') {
    g.fillStyle = '#1a1418'; g.fillRect(0, 0, W, H);
    g.shadowColor = s.fg; g.shadowBlur = W * .25; g.fillStyle = s.fg;
    const n = s.text.length;
    g.font = `900 ${Math.min(W * .78, H / n * .82)}px ${FONT}`;
    [...s.text].forEach((ch, i) => g.fillText(ch, W / 2, H * (i + .5) / n));
  } else if (s.kind === 'poster') {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, s.bg); gr.addColorStop(1, '#050505');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(W * .5, H * .36, W * .3, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(W * .2, H * .4, W * .6, H * .2);
    g.fillStyle = s.fg; const words = s.text.split(' '), lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [s.text];
    lines.forEach((l, i) => { fit(l, W * .9, W * .2); g.fillText(l, W / 2, H * (.72 + i * .1)); });
    g.font = `600 ${W * .06}px ${FONT}`; g.globalAlpha = .7; g.fillText('NU IN DE BIOSCOOP', W / 2, H * .94); g.globalAlpha = 1;
  } else paintPanel(g, 0, 0, W, H, s.text, s.bg, s.fg);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// a painted shop board: flat colour, dark edge, centred lettering
function paintPanel(g, x, y, W, H, text, bg, fg) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = bg; g.fillRect(x, y, W, H);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = Math.max(2, H * .05); g.strokeRect(x + 1, y + 1, W - 2, H - 2);
  let fs = H * .62;
  do { g.font = `900 ${fs}px ${FONT}`; fs -= 2; } while (g.measureText(text).width > W * .9 && fs > 8);
  g.fillStyle = fg; g.fillText(text, x + W / 2, y + H * .54);
}

// shop boards above the doors in the inner city: [name, board, letters]
const SHOPS = [
  ['BAKKERIJ DE KORST', '#c79a4a', '#3a2a1a'], ['MODEHUIS NOOR', '#1c1c1c', '#f4f1ea'], ['SLAGERIJ VAN DAM', '#b3261e', '#ffffff'],
  ['BLOEMEN TULP', '#3c7a4d', '#fff2f6'], ['BOEKHANDEL', '#2b3a5a', '#f2e3b3'], ['APOTHEEK', '#ffffff', '#2f8f4e'],
  ['JEANS & CO', '#2b6cb0', '#ffffff'], ['IJSSALON VENEZIA', '#ff8fb1', '#ffffff'], ['SCHOENEN KOK', '#4b2a2a', '#e6dcc5'],
  ['KAASHANDEL', '#e3b11c', '#2b2014'], ['SNACKBAR', '#c0392b', '#ffe066'], ['OPTICIEN', '#e6dcc5', '#2b3a5a'],
  ['TABAK & LOTTO', '#1d2a3a', '#ff6a2b'], ['GROENTEBOER', '#5c7a3e', '#ffffff'], ['SPEELGOED', '#8e44ad', '#ffe066'],
  ['VINTAGE', '#d8c7a1', '#7a2e2a'], ['PATAT & SHOARMA', '#ffc917', '#b3261e'], ['KAPPER', '#111417', '#ff3fa4'],
  ['TELEFOONSHOP', '#2fb3ff', '#0b1a2a'], ['DROGIST', '#e6007e', '#ffffff'], ['SUPERMARKT', '#2b6cb0', '#ffe066'],
  ['WASSERETTE', '#9aa9b3', '#1c1c1c'], ['BAKKER & BANKET', '#f4f1ea', '#9c5a3c'], ['KLEDING OUTLET', '#ff6a2b', '#ffffff'],
];
// the boards above De Rijke Stad: boutiques, jewellers, bars (after the village shops above)
const DORP_SHOPS = SHOPS.length, LUX0 = DORP_SHOPS;
SHOPS.push(
  ['MAISON VÉRA', '#1c1c1c', '#e9d8a6'], ['ATELIER NOIR', '#0e0e0e', '#ffffff'], ['JUWELIER DE KROON', '#2b3a4a', '#e3c46a'],
  ['E-BIKE BOUTIQUE', '#ffffff', '#1d3a5a'], ['ESPRESSOBAR', '#3a2a1e', '#f4f1ea'], ['GALERIE 71', '#f4f1ea', '#1c1c1c'],
  ['HORLOGES & CO', '#1d2a3a', '#d9a400'], ['PARFUMERIE', '#f2d7e0', '#5a2a4a'], ['CONCEPT STORE', '#e9e4da', '#2b2e33'],
  ['SUSHI · OMAKASE', '#111417', '#ff4d4d'], ['WIJNBAR', '#5a1a24', '#f4e3c8'], ['LEDERWAREN', '#6b4630', '#f4f1ea'],
  ['DESIGN MEUBELS', '#c9c2b5', '#1c1c1c'], ['PRIVATE BANKING', '#0f2a1f', '#e3c46a'],
);

// Tree crowns have no collider for the camera, so it used to slide right into them and the leaves
// hid the player. Crowns now dissolve (dithered) close to the camera and in the line to the player.
export const CAM_FADE = { uDist: { value: 0 } };       // camera-to-player distance, set every frame in main.js
function fadeNearCamera(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uDist = CAM_FADE.uDist;
    sh.fragmentShader = 'uniform float uDist;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float fDep = vViewPosition.z, fLat = length(vViewPosition.xy);
      float fNear = 1. - smoothstep(1.4, 3.2, fDep);
      float fLine = uDist > .5 ? (1. - smoothstep(uDist - 1.4, uDist - .4, fDep)) * (1. - smoothstep(.7 + 1.1 * fDep / uDist, 1.4 + 1.6 * fDep / uDist, fLat)) : 0.;
      float fCut = max(fNear, fLine * .85);
      if (fCut > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))))) discard;`);
  };
  return mat;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.rand = rng(20261120);
    this.boxes = []; this.roofs = []; this.lamps = []; this.trees = []; this.bollards = []; this.cars = [];
    this.surfaces = [];                  // walkable tops, ramps and stairs above street level (player only)
    this.pois = [];                      // landmarks (pois.js): cinema, park, sluis, garage ...
    this.signs = []; this.glows = []; this.teeth = []; this.ceilings = []; this.camSpots = [];
    this.shopSigns = []; this.rides = []; this.rideT = 0;
    this.spots = {};                     // story locations: Josh's roof, the cinema yard, the depot ...
    this.stores = {};                    // shop counters (stores.js): where the keeper stands and where you stand
    this.smokes = [];                    // Mylo's smoke clouds {x, y, z, r}: nobody sees through them
    this.colliders = []; this.cells = new Map(); this.stamp = 0;
    this.mapRects = []; this.mapScale = 2;
    this.boaBlocks = [];                 // walkable for the player, not rideable for BOAs (steps)
    this.bikeSpots = [];                 // rack rows & loose spots, filled for phase 2
    this.dealer = new THREE.Vector3();
    this.spawn = new THREE.Vector3(-100, 0, lineC(1) + 5.1);   // a street in Het Dorp, north of the old lanes

    this.buildStreets();
    this.buildBlocks();
    this.buildBorder();
    this.flush();
    this.mapCanvas = this.renderMap();
  }

  pick(a) { return a[Math.floor(this.rand() * a.length)]; }
  range(a, b) { return a + (b - a) * this.rand(); }

  // ---------- primitives ----------
  box(x, z, w, d, h, color, o = {}) {
    const y = o.y ?? 0;
    // style picks the procedural facade/surface detail in shaders.js; party = side without windows
    if (!o.hidden) this.boxes.push({ x, y, z, w, h, d, color, style: o.style || 0, party: o.party || 0, seed: this.rand() });
    const c = o.collide !== false ? this.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h) : null;
    if (o.map !== false) this.mapRects.push({ x, z, w, d, color: o.mapColor ?? color, layer: o.layer ?? (o.collide === false ? 1 : 3) });
    return c;
  }
  collider(minX, maxX, minZ, maxZ, top) {
    const c = { minX, maxX, minZ, maxZ, top, q: 0 };
    this.colliders.push(c);
    for (let gx = Math.floor(minX / CELL); gx <= Math.floor(maxX / CELL); gx++)
      for (let gz = Math.floor(minZ / CELL); gz <= Math.floor(maxZ / CELL); gz++) {
        const k = gx * 4096 + gz;
        let a = this.cells.get(k);
        if (!a) this.cells.set(k, a = []);
        a.push(c);
      }
    return c;
  }
  // open water: flat, but nothing on foot, on a bike or in a car may cross it (no jumping over either)
  water(minX, maxX, minZ, maxZ) {
    const c = this.collider(minX, maxX, minZ, maxZ, 0);
    c.water = true;
    return c;
  }

  // ---------- verticality: roofs, embankments, ramps and stairs ----------
  // Only the player uses these; BOAs, walkers and traffic stay on the street.
  surface(minX, maxX, minZ, maxZ, h, ramp) { this.surfaces.push({ minX, maxX, minZ, maxZ, h, ramp }); }
  heightOf(s, x, z) {
    if (!s.ramp) return s.h;
    const [a, b, v] = s.ramp.axis === 'x' ? [s.minX, s.maxX, x] : [s.minZ, s.maxZ, z];
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return s.ramp.h0 + (s.ramp.h1 - s.ramp.h0) * t;
  }
  // highest surface under (x, z) that is reachable from height y (at most one step up)
  groundAt(x, z, y) {
    let best = 0;
    for (const s of this.surfaces) {
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      const h = this.heightOf(s, x, z);
      if (h <= y + STEP && h > best) best = h;
    }
    return best;
  }
  // a solid block with a walkable top (flat roof, embankment, landing)
  walkBox(x, z, w, d, h, color, o = {}) {
    const c = this.box(x, z, w, d, h, color, o);
    if (c) c.walk = true;
    this.surface(x - w / 2, x + w / 2, z - d / 2, z + d / 2, (o.y ?? 0) + h);
    return c;
  }
  // a straight flight of steps, rising from h0 at the min end of the axis to h1 at the max end
  stairs(minX, maxX, minZ, maxZ, axis, h0, h1, color = '#8c8a84') {
    this.surface(minX, maxX, minZ, maxZ, 0, { axis, h0, h1 });
    const along = axis === 'x', len = along ? maxX - minX : maxZ - minZ;
    const n = Math.max(2, Math.ceil(Math.abs(h1 - h0) / .24)), run = len / n;
    for (let i = 0; i < n; i++) {
      const top = Math.max(.1, h0 + (h1 - h0) * (h1 > h0 ? (i + 1) / n : i / n));
      const c = along ? minX + run * (i + .5) : minZ + run * (i + .5);
      const [x, z, w, d] = along ? [c, (minZ + maxZ) / 2, run + .02, maxZ - minZ] : [(minX + maxX) / 2, c, maxX - minX, run + .02];
      this.box(x, z, w, d, top, color, { collide: false, map: false, style: 13 });
    }
    this.mapRects.push({ x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: maxX - minX, d: maxZ - minZ, color: '#6e6a62', layer: 3 });
  }
  // thin rail along an edge high up (visual)
  rail(x1, z1, x2, z2, y, color = '#2d3436') {
    const w = Math.max(Math.abs(x2 - x1), .06), d = Math.max(Math.abs(z2 - z1), .06);
    this.box((x1 + x2) / 2, (z1 + z2) / 2, w, d, .06, color, { y: y + 1, collide: false, map: false });
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.5);
    for (let k = 0; k <= n; k++) this.box(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, .05, .05, 1, color, { y, collide: false, map: false });
  }

  // ---------- landmarks ----------
  // a POI: type from pois.js, a bounding box, and whatever its gameplay needs (doors, crowd area, exits)
  poi(o) { this.pois.push({ marker: true, ...o }); return o; }
  // a roof over a walkable area: keeps the camera (and the rain) out
  ceiling(minX, maxX, minZ, maxZ, y) { this.ceilings.push({ minX, maxX, minZ, maxZ, y }); }
  ceilingAt(x, z, y) {
    let best = Infinity;
    for (const c of this.ceilings) if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.y > y + .5 && c.y < best) best = c.y;
    return best;
  }
  // a lit sign or poster: drawn on a canvas once (flush), glows at night. rot: facing direction (0 = +z)
  sign(x, y, z, w, h, rot, o) {
    this.signs.push({ x, y, z, w, h, rot, ...o });
    if (o.glow !== false) this.glows.push({ x: x + Math.sin(rot) * .6, y, z: z + Math.cos(rot) * .6, c: o.glowColor || (o.kind === 'panel' ? o.bg : o.fg) || '#ffd27a' });
    if (o.back) {                                     // free-hanging: give it a frame from behind
      const side = Math.abs(Math.sin(rot)) > .5;
      this.box(x - Math.sin(rot) * .07, z - Math.cos(rot) * .07, side ? .1 : w + .16, side ? w + .16 : .1, h + .16, '#15171a', { y: y - h / 2 - .08, collide: false, map: false });
    }
  }
  // a dense hedge or bush: blocks movement and line of sight
  hedge(x, z, w, d, h = 1.5, color) {
    color = color || this.pick(['#3f5f34', '#466a38', '#3a5530', '#4f6e3c']);
    this.box(x, z, w, d, h, color, { mapColor: '#3d5a30', layer: 4 });
    this.box(x, z, w * .8, d * .8, .35, color, { y: h, collide: false, map: false });
  }
  hedgeLine(x1, z1, x2, z2, h = 1.5) {
    const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    if (alongX) this.hedge((x1 + x2) / 2, z1, Math.abs(x2 - x1), .9, h, '#3f5f34');
    else this.hedge(x1, (z1 + z2) / 2, .9, Math.abs(z2 - z1), h, '#3f5f34');
  }
  // green Amsterdam bin, poster column (mupi): street furniture
  bin(x, z) {
    this.box(x, z, .5, .5, .95, '#2f5a3a', { map: false });
    this.box(x, z, .56, .56, .08, '#24452d', { y: .95, collide: false, map: false });
  }
  mupi(x, z, alongX, color) {
    const [w, d] = alongX ? [1.3, .3] : [.3, 1.3];
    this.box(x, z, w, d, 2.3, '#2b3034', { map: false });
    for (const s of [-1, 1]) {
      const ox = alongX ? 0 : s * .16, oz = alongX ? s * .16 : 0;
      this.box(x + ox, z + oz, alongX ? 1.1 : .02, alongX ? .02 : 1.1, 1.7, color, { y: .45, collide: false, map: false, style: 14 });
    }
  }
  // haaientanden: white give-way triangles across a road end
  teethRow(x, z, alongX, dir, width) {
    for (let o = -width / 2 + .45; o < width / 2; o += .9)
      this.teeth.push(alongX ? { x, z: z + o, rot: dir > 0 ? -Math.PI / 2 : Math.PI / 2 } : { x: x + o, z, rot: dir > 0 ? Math.PI : 0 });
  }
  query(x, z, r) {
    const out = [], s = ++this.stamp;
    for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++)
      for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++) {
        const a = this.cells.get(gx * 4096 + gz);
        if (a) for (const c of a) if (c.q !== s) { c.q = s; out.push(c); }
      }
    return out;
  }
  blocked(x, y, z) {
    for (const c of this.query(x, z, 0)) if (!c.off)
      if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < c.top) return true;
    return false;
  }
  // for the camera: only walls and buildings count. Lamp posts, bollards, trees and bike racks are
  // thin; pulling the camera in for every one you pass made the whole picture jerk forward.
  blockedCam(x, y, z) {
    for (const c of this.query(x, z, 0)) if (!c.off && !c.water)
      if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < c.top && (c.maxX - c.minX > 1.3 || c.maxZ - c.minZ > 1.3)) return true;
    return false;
  }
  // Line of sight at interpolated heights (eye -> target). Smoke clouds block it too.
  los(ax, ay, az, bx, by, bz) {
    for (const s of this.smokes) if (segSphere(ax, ay, az, bx, by, bz, s)) return false;
    const d = Math.hypot(bx - ax, bz - az), steps = Math.ceil(d / .5);
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      if (this.blocked(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t)) return false;
    }
    return true;
  }
  // Circle vs. axis-aligned boxes, two relaxation passes.
  collideCircle(p, r) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.query(p.x, p.z, r + .5)) {
        if (c.off) continue;
        const nx = Math.max(c.minX, Math.min(p.x, c.maxX)), nz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
        const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
        else {
          const pen = [p.x - c.minX, c.maxX - p.x, p.z - c.minZ, c.maxZ - p.z], i = pen.indexOf(Math.min(...pen));
          if (i === 0) p.x = c.minX - r; else if (i === 1) p.x = c.maxX + r; else if (i === 2) p.z = c.minZ - r; else p.z = c.maxZ + r;
        }
      }
    }
  }
  fence(x1, z1, x2, z2, h = 1.6, color = C.fence) {
    const w = Math.max(Math.abs(x2 - x1), 0.15), d = Math.max(Math.abs(z2 - z1), 0.15);
    this.box((x1 + x2) / 2, (z1 + z2) / 2, w, d, h, color, { mapColor: '#4e3d2b', style: color === C.fence ? 7 : 0 });
  }
  lamp(x, z, rot = 0) { this.lamps.push({ x, z, rot }); this.collider(x - .15, x + .15, z - .15, z + .15, 4.6); }
  bollard(x, z) { this.bollards.push({ x, z }); }   // Amsterdammertje (visual only, BOA routes stay clear)
  tree(x, z, s = this.range(.8, 1.3)) {
    this.trees.push({ x, z, s, c: this.pick(['#4f6e38', '#5c7a3e', '#466534', '#6b8443']) });
    this.collider(x - .3, x + .3, z - .3, z + .3, 6 * s);
    this.mapRects.push({ x, z, w: 2.6 * s, d: 2.6 * s, color: '#4c6a36', layer: 4 });
  }

  // ---------- streets, canal, bridges ----------
  buildStreets() {
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = lineC(i), z = lineC(j);
      if (hwyNode(i, j)) this.hwyNode(i, j);
      else if (j === CANAL_LINE && i < HWY_X) this.bridge(x, z);
      else this.crossing(i, j);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j <= N; j++) {
      const mid = blockMin(i) + B / 2;
      if (hwySeg('x', j, i)) this.hwyStretch(mid, lineC(j), B, true, i, j);
      else if (j === CANAL_LINE && i < HWY_X) this.canal(mid, lineC(j), B);
      else this.street(mid, lineC(j), B, true);
      if (hwySeg('z', j, i)) this.hwyStretch(lineC(j), mid, B, false, j, i);
      else this.street(lineC(j), mid, B, false);
    }
  }

  // ---------- the motorway ----------
  // Cross-section (16 m, the width of a street line): shoulder .8 | 2 lanes of 3.3 | median 1.2 with
  // a concrete barrier | 2 lanes | shoulder. Lane centres sit 2.25 and 5.55 m from the middle.
  // A steel guardrail runs along both edges, except where an exit ramp leaves or joins.
  guardrail(x1, z1, x2, z2) {
    const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1), len = Math.hypot(x2 - x1, z2 - z1);
    if (len < .5) return;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    this.box(cx, cz, alongX ? len : .12, alongX ? .12 : len, .32, HW.rail, { y: .5, collide: false, map: false, style: 4 });
    for (let t = 0; t <= len; t += 2) this.box(x1 + (x2 - x1) * t / len, z1 + (z2 - z1) * t / len, .1, .1, .82, HW.post, { collide: false, map: false });
    this.collider(Math.min(x1, x2) - (alongX ? 0 : .15), Math.max(x1, x2) + (alongX ? 0 : .15), Math.min(z1, z2) - (alongX ? .15 : 0), Math.max(z1, z2) + (alongX ? .15 : 0), .85);
    this.mapRects.push({ x: cx, z: cz, w: alongX ? len : .6, d: alongX ? .6 : len, color: '#c9ccd0', layer: 4 });
  }
  // painted lines along a stretch: t runs along it, o across it (from the motorway centre)
  hwyLines(x, z, len, alongX) {
    const put = (t, o, l, w) => this.box(alongX ? x + t : x + o, alongX ? z + o : z + t, alongX ? l : w, alongX ? w : l, .16, HW.line, { collide: false, map: false });
    for (const s of [-1, 1]) {
      put(0, s * 7.15, len, .15); put(0, s * .75, len, .12);
      for (let t = -len / 2 + 1.5; t < len / 2 - .5; t += 12) { const l = Math.min(3, len / 2 - t); put(t + l / 2, s * 3.9, l, .12); }   // 3 m dash, 9 m gap
    }
  }
  hwyStretch(x, z, len, alongX, line, k) {
    const dims = (a, b) => alongX ? [a, b] : [b, a], off = (t, o) => alongX ? [x + t, z + o] : [x + o, z + t];
    this.box(x, z, ...dims(len, S), .13, HW.road, { collide: false, layer: 1, style: 15, mapColor: HW.map });
    this.hwyLines(x, z, len, alongX);
    // concrete barrier in the middle, lamps on it, two arms each
    this.box(x, z, ...dims(len, .5), .8, HW.barrier, { mapColor: '#8c887f', layer: 4, style: 12 });
    for (let t = -len / 2 + 6; t < len / 2; t += 24) {
      const [lx, lz] = off(t, 0);
      for (const s of [-1, 1]) this.lamps.push({ x: lx, z: lz, rot: alongX ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2 });
    }
    // guardrails; a 24 m gap on the side of an exit, where the ramps are
    const a = alongX ? [k, line] : [line, k], b = alongX ? [k + 1, line] : [line, k + 1];
    const exA = exitAt(...a), exB = exitAt(...b);
    const t0 = -len / 2 + (exA ? 24 : 0), t1 = len / 2 - (exB ? 24 : 0);
    if (t1 > t0) for (const s of [-1, 1]) this.guardrail(...off(t0, s * 7.65), ...off(t1, s * 7.65));
    // big blue gantry before an exit or the knooppunt, over the lanes that lead there
    const knoop = (i, j) => i === HWY_X && j === HWY_Z;
    const toward = exB || knoop(...b) ? 1 : exA || knoop(...a) ? -1 : 0;
    if (toward) this.gantry(x, z, len, alongX, toward, exB || exA ? (exB ? b : a) : null);
  }
  // overhead sign gantry: posts on both shoulders, a beam, one sign over the lanes driving `dir`
  gantry(x, z, len, alongX, dir, exit) {
    const off = (t, o) => alongX ? [x + t, z + o] : [x + o, z + t], t = -dir * (len / 2 - 10);
    for (const s of [-1, 1]) {
      const [px, pz] = off(t, s * 7.95);
      this.box(px, pz, .35, .35, 6.6, '#8a9095', { map: false });
    }
    const [bx, bz] = off(t, 0);
    this.box(bx, bz, alongX ? .3 : 16.2, alongX ? 16.2 : .3, .35, '#8a9095', { y: 6.4, collide: false, map: false });
    // the lanes for traffic driving dir: right-hand traffic
    const side = alongX ? dir : -dir, [sx, sz] = off(t - dir * .25, side * 3.9);
    const rot = alongX ? (dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? Math.PI : 0);
    // left and right as the driver sees them; at De Knoop only right turns (see highway.js)
    const name = (i, j) => j === HWY_Z ? (i < HWY_X ? 'HET DORP' : 'DE RIJKE STAD') : null;
    let text;
    if (!exit) text = !alongX ? 'KNOOPPUNT DE KNOOP · A42 WEST' : dir > 0 ? 'KNOOPPUNT DE KNOOP · A42 OOST' : 'KNOOPPUNT DE KNOOP · A7 NOORD · A42 WEST';
    else if (exit[1] === HWY_Z) {
      const north = name(...exit), south = 'VRIJSTAANDE HUIZEN', n = exitNo(...exit);
      text = dir > 0 ? `← ${north}   AFRIT ${n}   ${south} →` : `← ${south}   AFRIT ${n}   ${north} →`;
    } else text = dir > 0 ? `← DE RIJKE STAD   AFRIT ${exitNo(...exit)}   HET DORP →` : `← HET DORP   AFRIT ${exitNo(...exit)}   DE RIJKE STAD →`;
    this.sign(sx, 5.2, sz, 6.8, 2, rot, { kind: 'panel', text, bg: '#1d4f9c', fg: '#ffffff', glow: false });
    this.sign(sx, 6.55, sz, 2.2, .6, rot, { kind: 'panel', text: alongX ? 'A42' : 'A7', bg: '#c0392b', fg: '#ffffff', glow: false });
  }
  // A motorway crossing. Exits: the side street crosses at grade, with zebra stripes, a red bike
  // crossing and (highway.js) traffic lights. Closed: the guardrail runs straight across the side
  // street. The knooppunt: A7 runs into A42, villa street line 4 stops at the rail.
  hwyNode(i, j) {
    const X = lineC(i), Z = lineC(j), H = S / 2;
    const vert = i === HWY_X && j < HWY_Z, horz = j === HWY_Z, knoop = i === HWY_X && j === HWY_Z;
    this.box(X, Z, S, S, .13, HW.road, { collide: false, layer: 1, style: 15, mapColor: HW.map });
    if (exitAt(i, j)) {
      const alongX = horz;                                   // the motorway direction through this node
      const put = (t, o, w, d, c, y = .16) => this.box(alongX ? X + t : X + o, alongX ? Z + o : Z + t, alongX ? w : d, alongX ? d : w, y, c, { collide: false, map: false });
      for (const e of [-1, 1]) {
        for (let o = -7; o <= 7; o += 1.4) put(e * 7, o, 1.6, .6, HW.line);          // zebra stripes where the walkers cross
        put(e * 5.1, 0, 2.2, 16, C.bike, .155);                                       // red bike crossing
        put(e * 9.4, 0, .4, 15.2, HW.line, .17);                                      // stop lines on the motorway
      }
      // town signs on the side streets, just past the crossing
      const town = (x, z, text) => {
        this.box(x, z, .1, .1, 2.6, '#7d8287', { map: false });
        this.sign(x, 2.4, z, 2.4, .8, 0, { kind: 'panel', text, bg: '#ffffff', fg: '#1d3f8f', glow: false, double: true });
      };
      if (horz) { town(X + 7.3, Z - 12, i < HWY_X ? 'HET DORP' : 'DE RIJKE STAD'); town(X - 7.3, Z + 12, 'VRIJSTAANDE HUIZEN'); }
      else { town(X - 12, Z - 7.3, 'HET DORP'); town(X + 12, Z + 7.3, 'DE RIJKE STAD'); }
      return;
    }
    // closed node: guardrail across every side-street arm, a red and white barrier on the stub
    const arms = vert ? ['w', 'e'] : knoop ? ['s'] : ['n', 's'];
    for (const a of arms) {
      const g = H - .35;
      if (a === 'w') this.guardrail(X - g, Z - H, X - g, Z + H);
      if (a === 'e') this.guardrail(X + g, Z - H, X + g, Z + H);
      if (a === 'n') this.guardrail(X - H, Z - g, X + H, Z - g);
      if (a === 's') this.guardrail(X - H, Z + g, X + H, Z + g);
      // the street that ends here: a barrier with red/white bands a few metres before the rail
      const bx = a === 'w' ? X - H - 3 : a === 'e' ? X + H + 3 : X, bz = a === 'n' ? Z - H - 3 : a === 's' ? Z + H + 3 : Z;
      const alongZ = a === 'w' || a === 'e';
      for (let k = -2; k <= 2; k++) this.box(alongZ ? bx : bx + k * 1.6, alongZ ? bz + k * 1.6 : bz, alongZ ? .2 : 1.6, alongZ ? 1.6 : .2, .3, k % 2 ? '#f4f1ea' : '#c0392b', { y: .8, collide: false, map: false });
      for (const s of [-1, 1]) this.box(alongZ ? bx : bx + s * 4.2, alongZ ? bz + s * 4.2 : bz, .15, .15, 1.1, '#7d8287', { map: false });
    }
    // the middle barrier and the lines run on through a closed node (not through the knooppunt)
    if (knoop) return;
    this.box(X, Z, horz ? S : .5, horz ? .5 : S, .8, HW.barrier, { mapColor: '#8c887f', layer: 4, style: 12 });
    this.hwyLines(X, Z, S, horz);
  }

  // ---------- crossings with round corners ----------
  // The crossing square is pavement; on it lie the road ends of the streets that meet here, and
  // on every corner between two streets the kerb sweeps round (the corner of asphalt between the
  // two road edges is filled in up to a quarter ellipse), with the red bike path curving along.
  // Where only two streets meet at a right angle (the corners of the city) the road itself bends.
  crossing(i, j) {
    const X = lineC(i), Z = lineC(j), H = S / 2;
    // the one box() call per crossing keeps the random sequence (and so the rest of the city) unchanged
    this.box(X, Z, S, S, 0.12, C.sidewalk, { collide: false, layer: 1, style: 12 });
    const arm = (x, z) => { const bike = districtAt(x, z) !== 'villa'; return { h: bike ? 4 : 5.5, bike }; };
    const mid = k => blockMin(k) + B / 2;
    const [RC, RS] = ROAD[districtAt(X + 1, Z + 1)] || ROAD.stad, RCS = RS === 13 ? 13 : 15;
    const ax = {   // streets along x (east/west) and along z (south/north); the canal is no street
      [1]: i < N && !(j === CANAL_LINE && i < HWY_X) ? arm(mid(i), Z) : null,
      [-1]: i > 0 && !(j === CANAL_LINE && i - 1 < HWY_X) ? arm(mid(i - 1), Z) : null,
    };
    const az = { [1]: j < N ? arm(X, mid(j)) : null, [-1]: j > 0 ? arm(X, mid(j - 1)) : null };
    const n = [ax[1], ax[-1], az[1], az[-1]].filter(Boolean).length;
    const road = (x, z, w, d) => {
      this.flat(x, z, w, d, .14, RC, RCS);
      this.mapRects.push({ x, z, w, d, color: C.road, layer: 1 });
    };

    if (n === 2 && (ax[1] || ax[-1]) && (az[1] || az[-1])) {
      const sa = ax[1] ? 1 : -1, sb = az[1] ? 1 : -1, ex = ax[sa], ez = az[sb];
      this.arc(X, Z, sa, sb, [H - ez.h, H - ex.h], [H + ez.h, H + ex.h], [S, S], .14, RC, RCS);
      if (ex.bike && ez.bike) {
        this.arc(X, Z, sa, sb, [H - 6.2, H - 6.2], [H - 4, H - 4], [S, S], .145, C.bike, 11);
        this.arc(X, Z, sa, sb, [H + 4, H + 4], [H + 6.2, H + 6.2], [S, S], .145, C.bike, 11);
      }
      this.mapRects.push({ x: X + sa * H / 2, z: Z, w: H, d: 2 * ex.h, color: C.road, layer: 1 }, { x: X, z: Z + sb * H / 2, w: 2 * ez.h, d: H, color: C.road, layer: 1 });
      return;
    }
    for (const s of [-1, 1]) {
      if (az[s]) road(X, Z + s * H / 2, 2 * az[s].h, H);
      if (ax[s]) road(X + s * H / 2, Z, H, 2 * ax[s].h);
    }
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const ex = ax[sa], ez = az[sb];
      if (!ex || !ez) continue;                                   // a straight kerb along the missing side
      const rx = H - ez.h, rz = H - ex.h;
      this.arc(X, Z, sa, sb, [rx, rz], null, [rx, rz], .14, RC, RCS);
      if (ex.bike && ez.bike) this.arc(X, Z, sa, sb, [H - 6.2, H - 6.2], [H - 4, H - 4], [S, S], .145, C.bike, 11);
    }
  }
  // one flat piece of street surface; straight into the box list, without drawing a random number
  flat(x, z, w, d, h, color, style) {
    if (w > .01 && d > .01) this.boxes.push({ x, y: 0, z, w, h, d, color, style, party: 0, seed: .5 });
  }
  // A band between two ellipses round the outer corner of a crossing quadrant, laid as thin strips.
  // dx, dz are measured from that corner (X + sa*8, Z + sb*8) back into the crossing; inR/outR are
  // the ellipse radii [along x, along z] (outR null = up to the clip). Strips run across the curve:
  // columns where it is flat, rows where it is steep, so the edge stays smooth all the way round.
  arc(X, Z, sa, sb, inR, outR, clip, h, color, style) {
    const W = .3, H = S / 2;
    const k = (inR[1] + (outR ? outR[1] : clip[1])) / (inR[0] + (outR ? outR[0] : clip[0]));
    const on = (r, t, a) => r[a] * Math.sqrt(Math.max(0, 1 - (t / r[1 - a]) ** 2));           // ellipse height at t
    const inner = (t, a) => t < inR[1 - a] ? on(inR, t, a) : 0;
    const outer = (t, a) => outR ? (t < outR[1 - a] ? on(outR, t, a) : -1) : clip[a];
    const put = (dx0, dx1, dz0, dz1) => {
      dx1 = Math.min(dx1, clip[0]); dz1 = Math.min(dz1, clip[1]);
      if (dx1 - dx0 < .01 || dz1 - dz0 < .01) return;
      this.flat(X + sa * (H - (dx0 + dx1) / 2), Z + sb * (H - (dz0 + dz1) / 2), dx1 - dx0, dz1 - dz0, h, color, style);
    };
    const maxX = Math.min(clip[0], outR ? outR[0] : clip[0]), maxZ = Math.min(clip[1], outR ? outR[1] : clip[1]);
    for (let t = 0; t < maxX; t += W) {                           // columns: steep side gets rows below
      const c = Math.min(t + W / 2, maxX), lo = Math.max(k * t, inner(c, 1)), hi = outer(c, 1);
      if (hi > lo) put(t, t + W, lo, hi);
    }
    for (let t = 0; t < maxZ; t += W) {
      const c = Math.min(t + W / 2, maxZ), lo = Math.max(t / k, inner(c, 0)), hi = outer(c, 0);
      if (hi > lo) put(lo, hi, t, t + W);
    }
  }

  street(x, z, len, alongX) {
    // Het Dorp: klinkers and red bike paths, Amsterdammertjes. De Rijke Stad: dark asphalt, poster
    // columns, trees in a row. The villa roads: one wide road without bike paths, trees along it.
    const d = districtAt(x, z), bike = d !== 'villa', [RC, RS] = ROAD[d] || ROAD.stad;
    const dims = (a, b) => alongX ? [a, b] : [b, a];
    const off = (t, o) => alongX ? [x + t, z + o] : [x + o, z + t];
    this.box(x, z, ...dims(len, S), 0.12, d === 'villa' ? '#a7a49b' : C.sidewalk, { collide: false, layer: 1, style: 12 });
    this.box(x, z, ...dims(len, bike ? 8 : 11), 0.14, RC, { collide: false, layer: 1, style: RS, mapColor: C.road });
    if (bike) for (const s of [-1, 1]) {
      const [bx, bz] = off(0, s * 5.1);
      this.box(bx, bz, ...dims(len, 2.2), 0.145, C.bike, { collide: false, layer: 2, style: 11 });
    }
    // lamp arms reach out over the street
    for (let t = -len / 2 + 5; t < len / 2; t += 16) for (const s of [-1, 1]) this.lamp(...off(t, s * 7.4), alongX ? (s > 0 ? Math.PI : 0) : -s * Math.PI / 2);
    // haaientanden where this street meets the crossing (east-west streets give way)
    if (alongX) for (const e of [-1, 1]) {
      this.teethRow(...off(e * (len / 2 - .7), 0), true, e, bike ? 8 : 11);
      if (bike) for (const s of [-1, 1]) this.teethRow(...off(e * (len / 2 - .5), s * 5.1), true, e, 2.2);
    }
    // street furniture: lit poster columns in the city, green bins, trees, bollards in the village
    if (d === 'stad') this.mupi(...off(-len / 2 + 9, 7.6), alongX, this.pick(POSTER));
    if (d !== 'villa') this.bin(...off(len / 2 - 5, -7.6));
    for (let t = -len / 2 + 13; t < len / 2 - 4; t += 16) for (const s of [-1, 1]) this.tree(...off(t, s * 7.3), d === 'villa' ? this.range(1.1, 1.5) : undefined);
    if (d === 'dorp')
      for (let t = -len / 2 + 2; t < len / 2 - 1; t += 2.6) {
        const m = (t + len / 2) % 16;                       // keep clear of lamps (5) and trees (13)
        if (Math.abs(m - 5) > 1.2 && Math.abs(m - 13) > 1.2) for (const s of [-1, 1]) this.bollard(...off(t, s * 6.5));
      }
  }

  canal(x, z, len) {
    // one stretch has the Oude Sluis: a narrow brick bridge in the middle, lock gates either side
    const lock = Math.abs(x - (blockMin(2) + B / 2)) < 1, gap = 1.95;
    const spans = lock ? [[x - len / 2, x - gap], [x + gap, x + len / 2]] : [[x - len / 2, x + len / 2]];
    for (const s of [-1, 1]) {
      this.box(x, z + s * 6.5, len, 3, 0.12, C.sidewalk, { collide: false, layer: 1, style: 13 });
      for (const [a, b] of spans) {
        this.box((a + b) / 2, z + s * 5.1, b - a, 0.3, 0.35, C.quay, { mapColor: C.quay });
        // grachthekje: low black railing on the quay
        this.box((a + b) / 2, z + s * 5.1, b - a, .06, .06, '#1f2326', { y: .95, collide: false, map: false });
        for (let t = a + 1; t < b - .5; t += 2) this.box(t, z + s * 5.1, .06, .06, .6, '#1f2326', { y: .35, collide: false, map: false });
      }
      for (let t = -len / 2 + 5; t < len / 2; t += 16) this.lamp(x + t, z + s * 7.4, s > 0 ? Math.PI : 0);
      for (let t = -len / 2 + 1.5; t < len / 2; t += 3) if (!lock || Math.abs(t) > gap + .6) this.bollard(x + t, z + s * 5.55);
    }
    this.box(x, z, len, 10, 0.04, C.water, { collide: false, layer: 2, style: 9 });
    for (const [a, b] of spans) this.water(a, b, z - 5, z + 5);
    if (x + len / 2 > -9) this.box(x + len / 2 - 0.2, z, 0.4, 10, 0.35, C.quay);
    if (lock) { this.sluis(x, z); return; }
    // a houseboat moored along one quay: hull, cabin with windows, flat roof, plants
    const bx = x + this.range(-14, 14), bz = z + (this.rand() < .5 ? -2.9 : 2.9);
    this.box(bx, bz, 13, 3.4, 0.9, '#3d4b55', { collide: false, layer: 3, style: 7 });
    this.box(bx + 1, bz, 8, 2.8, 1.9, this.pick(['#d8c7a1', '#2f4f3e', '#7a2e2a']), { y: 0.9, collide: false, map: false, style: 8 });
    this.box(bx + 1, bz, 8.6, 3.2, .12, '#2b2e33', { y: 2.8, collide: false, map: false });
    for (let k = 0; k < 3; k++) this.box(bx - 4.6 + k * .7, bz, .45, .45, .4, '#5c7a3e', { y: .9, collide: false, map: false });
  }

  // De Oude Sluis: a 3.8 m brick footbridge (BOAs have to ride single file), two pairs of
  // wooden lock gates with white balance beams, a darker lock chamber in between.
  sluis(x, z) {
    this.box(x, z, 3.8, 10.4, .3, '#8b4a3c', { collide: false, layer: 3, mapColor: '#6a4a40', style: 13 });
    this.box(x, z, 4.2, 10.6, .55, '#6a4a40', { y: -.5, collide: false, map: false, style: 1, party: 2 });
    for (const s of [-1, 1]) {
      this.box(x + s * 1.85, z, .16, 10.4, .1, '#2d3a35', { y: 1.02, collide: false, map: false });
      for (let k = -4.8; k <= 4.8; k += 1.2) this.box(x + s * 1.85, z + k, .09, .09, 1, '#2d3a35', { collide: false, map: false });
      this.collider(x + s * 1.85 - .08, x + s * 1.85 + .08, z - 5.2, z + 5.2, 1.1);
      this.box(x + s * 1.85, z - 5.3, .35, .35, 1.3, '#6a4a40', { map: false });                     // brick end posts
      this.box(x + s * 1.85, z + 5.3, .35, .35, 1.3, '#6a4a40', { map: false });
    }
    this.box(x, z, 17, 9.6, .03, '#24485e', { y: .045, collide: false, map: false, style: 9 });        // lock chamber
    for (const gx of [x - 9, x + 9]) {
      for (const s of [-1, 1]) {
        this.box(gx + s * .2, z + s * 2.5, .45, 5, 1.4, '#3b2f25', { y: -.5, collide: false, map: false, style: 7 });  // gate leaf
        // balance beam on the quay, white with black ends, on a stone pivot
        const bz = z + s * 5.9, bx = gx + 3.2;
        this.box(gx, bz, .5, .5, .7, '#8f877c', { map: false });
        this.box(bx, bz, 6.4, .3, .3, '#f2f0ea', { y: .85, collide: false, map: false });
        this.box(bx + 2.9, bz, .6, .32, .32, '#15171a', { y: .84, collide: false, map: false });
        this.box(gx - .3, bz, .6, .32, .32, '#15171a', { y: .84, collide: false, map: false });
      }
      this.box(gx, z, .8, 10.4, .2, '#8f877c', { y: .3, collide: false, map: false });                  // gate walkway
    }
    this.poi({ id: 'sluis', type: 'sluis', name: 'De Oude Sluis', x, z, minX: x - 13, maxX: x + 13, minZ: z - 8.5, maxZ: z + 8.5 });
  }

  bridge(x, z) {
    this.box(x, z, S, 10, 0.04, C.water, { collide: false, layer: 2, style: 9 });
    for (const s of [-1, 1]) {
      this.box(x, z + s * 6.5, S, 3, 0.12, C.sidewalk, { collide: false, layer: 1, style: 13 });
      this.water(x + s * 6.5 - 1.5, x + s * 6.5 + 1.5, z - 5, z + 5);
      // railing: top rail + posts
      this.box(x + s * 5.1, z, 0.12, 10, 0.08, '#2d3a35', { y: 1.02, collide: false, map: false });
      this.box(x + s * 5.1, z, 0.25, 10, 0.2, '#2d3a35', { mapColor: '#2d3a35', layer: 4 });
      this.collider(x + s * 5.1 - .12, x + s * 5.1 + .12, z - 5, z + 5, 1.1);
      for (let k = -4.5; k <= 4.5; k += 1.5) this.box(x + s * 5.1, z + k, .08, .08, 1, '#2d3a35', { collide: false, map: false });
    }
    this.box(x, z, 10, 10.2, 0.3, '#8b4a3c', { collide: false, layer: 3, mapColor: '#6a4a40', style: 13 });
    this.box(x, z, 10.6, 10.4, .5, '#6a4a40', { y: -.45, collide: false, map: false });      // brick arch edge
  }

  // ---------- regions ----------
  // The landmarks have a fixed block; every other block is filled by its region's builder. Blocks
  // along the motorway first give up a strip for the berm (noise wall, trees, exit ramps).
  buildBlocks() {
    const LAYOUT = {
      // Het Dorp
      '0,0': 'vinex', '1,0': 'dorpWinkels', '2,0': 'vinex',
      '0,1': 'lunapark', '1,1': 'plein', '2,1': 'oudeStad',
      '0,2': 'park', '1,2': 'passage', '2,2': 'dorpWinkels',
      '0,3': 'vinex', '1,3': 'volksplein', '2,3': 'vinex',
      // De Rijke Stad: the station spans two blocks side by side (ST0, ST1), three rows deep
      '5,0': 'towers', '6,0': 'towers', '7,0': 'casino',
      '5,1': 'station', '6,1': 'station', '7,1': 'cinema',
      '5,2': 'station', '6,2': 'station', '7,2': 'shoeStore',
      '5,3': 'station', '6,3': 'station', '7,3': 'club',
      // De Vrijstaande Huizen: by the knooppunt the trucks, the depot and the heler's yard
      '3,5': 'truckStop', '4,5': 'depot', '3,6': 'tradeStrip', '4,6': 'tankstation', '3,7': 'dealerYard', '4,7': 'loods',
    };
    for (let ix = 0; ix < N; ix++) for (let iz = 0; iz < N; iz++) {
      const x0 = blockMin(ix), z0 = blockMin(iz), d = districtAt(x0 + B / 2, z0 + B / 2);
      const what = LAYOUT[ix + ',' + iz];
      if (what === 'vinex') this.vinex(iz, x0, z0);
      else if (what === 'station' || what === 'towers') this.station(ix, iz, x0, z0);
      else if (what === 'dorpWinkels') this.dorpBlock(x0, z0, B, B, { shops: .7 });
      else if (what) this[what](x0, z0);
      else {
        const r = this.berm(ix, iz, x0, z0);
        if (d === 'dorp') this.dorpBlock(r.x0, r.z0, r.w, r.d, { shops: .25, skip: r.skip });
        else if (d === 'stad') this.stadBlock(r.x0, r.z0, r.w, r.d, { skip: r.skip });
        else this.villas(r.x0, r.z0, r.w, r.d, { skip: r.skip });
      }
    }
  }

  // The strip of a block along the motorway: grass, a noise wall on the inner side, a row of trees,
  // and where the block touches an exit, the ramp: asphalt that widens from nothing to 9 m toward
  // the crossing. Returns the rest of the block.
  berm(ix, iz, x0, z0) {
    const W = 10, r = { x0, z0, w: B, d: B, skip: [] }, d = districtAt(x0 + B / 2, z0 + B / 2);
    const wallCol = d === 'stad' ? '#9fb6c2' : '#5d6b4a', wallSty = d === 'stad' ? 3 : 7;
    const sides = [];
    if (ix === HWY_X - 1 && iz < HWY_Z) sides.push('e');
    if (ix === HWY_X && iz < HWY_Z) sides.push('w');
    if (iz === HWY_Z - 1) sides.push('s');
    if (iz === HWY_Z) sides.push('n');
    r.skip = sides;
    for (const s of sides) {
      const alongZ = s === 'e' || s === 'w';
      // strip rectangle, its outer edge (at the motorway) and the two nodes at its ends
      const sx0 = s === 'e' ? x0 + B - W : x0, sz0 = s === 's' ? z0 + B - W : z0;
      const sw = alongZ ? W : B, sd = alongZ ? B : W;
      this.box(sx0 + sw / 2, sz0 + sd / 2, sw, sd, .1, C.grass, { collide: false, layer: 1 });
      const outer = s === 'e' ? x0 + B : s === 'w' ? x0 : s === 's' ? z0 + B : z0, inward = s === 'e' || s === 's' ? -1 : 1;
      const nodeA = alongZ ? [s === 'e' ? ix + 1 : ix, iz] : [ix, s === 's' ? iz + 1 : iz];
      const nodeB = alongZ ? [nodeA[0], iz + 1] : [ix + 1, nodeA[1]];
      const rampA = exitAt(...nodeA), rampB = exitAt(...nodeB), LEN = 24;
      // ramps: stepped asphalt boxes against the motorway edge
      for (const [on, end] of [[rampA, -1], [rampB, 1]]) {
        if (!on) continue;
        for (let k = 0; k < 8; k++) {
          const w = 9 * (k + .5) / 8, t = end * (B / 2 - (8 - k - .5) * 3);       // t along the strip, from its middle
          const o = outer + inward * w / 2;
          const [bx, bz] = alongZ ? [o, z0 + B / 2 + t] : [x0 + B / 2 + t, o];
          this.box(bx, bz, alongZ ? w : 3.02, alongZ ? 3.02 : w, .13, HW.road, { collide: false, layer: 2, style: 15, mapColor: HW.map });
          const eo = outer + inward * (w - .1);
          this.box(alongZ ? eo : bx, alongZ ? bz : eo, alongZ ? .14 : 3.02, alongZ ? 3.02 : .14, .15, HW.line, { collide: false, map: false });
        }
      }
      // noise wall along the inner edge, trees on the berm away from the ramps
      const wi = outer + inward * (W - .2);
      const a = (alongZ ? z0 : x0) + (rampA ? 0 : 2), b = (alongZ ? z0 : x0) + B - (rampB ? 0 : 2);
      if (alongZ) this.box(wi, (a + b) / 2, .4, b - a, 3.4, wallCol, { mapColor: '#55604a', style: wallSty, layer: 4 });
      else this.box((a + b) / 2, wi, b - a, .4, 3.4, wallCol, { mapColor: '#55604a', style: wallSty, layer: 4 });
      for (let t = 6; t < B - 5; t += 9) {
        const tt = t - B / 2;
        if ((rampA && tt < -B / 2 + LEN) || (rampB && tt > B / 2 - LEN)) continue;
        const o = outer + inward * 5.5;
        this.tree(alongZ ? o : x0 + t, alongZ ? z0 + t : o, this.range(.9, 1.3));
      }
      if (s === 'e') r.w -= W; if (s === 'w') { r.x0 += W; r.w -= W; }
      if (s === 's') r.d -= W; if (s === 'n') { r.z0 += W; r.d -= W; }
    }
    return r;
  }

  // Volkswijk De Kolk: worn terraced rows with brandgangen (narrow alleys) and a back alley.
  // Gaps are 2.2 m wide: enough for the player, too narrow for a BOA bike.
  // Some rows are three-storey flats; washing lines run across the street between balconies.
  vinex(iz, x0, z0) {
    const hw = 5.5, segW = hw * 4, gap = 2.2, margin = (B - 2 * segW - gap) / 2;
    const L = x0 + margin, g0 = L + segW, g1 = g0 + gap, R = g1 + segW, midZ = z0 + B / 2;
    this.box(x0 + B / 2, midZ, B, B, 0.08, C.grass, { collide: false, layer: 1 });
    this.box(x0 + B / 2, midZ, B, 2.2, 0.1, C.alley, { collide: false, layer: 2, style: 13 });

    for (const side of [-1, 1]) {
      const zc = side < 0 ? z0 + 5.5 : z0 + B - 5.5;            // house row centre
      const zA = side < 0 ? z0 + 10 : z0 + B - 10;               // back of houses
      const zB = midZ + side * 1.1;                              // garden fence on alley
      const front = side < 0 ? z0 + 1 : z0 + B - 1;
      const roof = this.pick(ROOF);
      const flats = this.rand() < .35, H = flats ? 9 : 6;        // portiekflat row
      for (let s = 0; s < 2; s++) {
        const sx = s ? g1 : L, brick = this.pick(BRICK);
        for (let h = 0; h < 4; h++) {
          const hx = sx + hw * (h + .5), col = this.rand() < .7 ? brick : this.pick(BRICK);
          this.box(hx, zc, hw - 0.05, 9, H, col, { mapColor: '#8a5a4c', style: 1, party: 1 });
          if (flats) this.box(hx, zc, hw, 9.2, .4, '#4a4440', { y: H, collide: false, map: false });
          else this.roofs.push({ x: hx, y: 6, z: zc, w: hw, h: 3, d: 9.4, color: roof });
          // eaves gutter, front step, chimney, sometimes a dormer
          this.box(hx, front + side * .08, hw, .18, .16, '#e8e4da', { y: H - .05, collide: false, map: false });
          this.box(hx - 1.3, front + side * .35, 1.4, .7, .18, '#8f877c', { collide: false, map: false });
          if (!flats && this.rand() < .45) this.box(hx + this.range(-1.6, 1.6), zc + side * 1.2, .55, .7, 2.2, '#5e2f24', { y: 7.6, collide: false, map: false });
          if (!flats && this.rand() < .3) {
            this.box(hx, zc - side * 2.4, 1.8, 1.4, 1.3, '#efe9dc', { y: 6.6, collide: false, map: false, style: 8 });
            this.box(hx, zc - side * 2.4, 2.1, 1.7, .14, roof, { y: 7.9, collide: false, map: false });
          }
          if (this.rand() < .35) this.box(hx + 1.6, front + side * .35, .5, .5, .55, this.pick(['#2f4f3e', '#3a3a3a', '#7a2e2a']), { collide: false, map: false });  // kliko
          this.wear(hx, front, side, H);
          // front balcony; on the street side some balconies are strung to the row across
          if (this.rand() < (flats ? .7 : .35)) {
            const by = flats ? 3.3 : 3.1;
            this.box(hx, front - side * -.45, 2.6, .9, .14, '#8a8f94', { y: by, collide: false, map: false });
            this.box(hx, front - side * -.88, 2.6, .05, .9, '#3a3f44', { y: by + .14, collide: false, map: false });
            if (side < 0 && iz === 3 && this.rand() < .6) { const lx = hx + this.range(-.8, .8); this.washLine(lx, front - .9, lx, z0 - S - 1 + .9, by + 1.2); }
          }
        }
      }
      // brandgang paving through the row and gardens
      this.box((g0 + g1) / 2, (front + zB) / 2, gap, Math.abs(zB - front), 0.1, C.alley, { collide: false, layer: 2, style: 13 });
      // garden fences (with tags)
      this.fence(L, zB, g0, zB); this.fence(g1, zB, R, zB);
      this.fence(L, zA, L, zB); this.fence(R, zA, R, zB);
      this.fence(g0, zA, g0, zB); this.fence(g1, zA, g1, zB);
      for (let k = 1; k < 4; k++) { this.fence(L + hw * k, zA, L + hw * k, zB); this.fence(g1 + hw * k, zA, g1 + hw * k, zB); }
      for (let k = 0; k < 3; k++) if (this.rand() < .5) this.box(L + this.range(1, B - 8), zB + side * .1, this.range(1, 2.4), .03, this.range(.4, .9), this.pick(TAGS), { y: .4, collide: false, map: false });
      // gardens: sheds (hiding spots), trees, junk, and washing lines between the back balconies
      for (let k = 0; k < 8; k++) {
        const gx = (k < 4 ? L : g1) + hw * ((k % 4) + .5), gz = (zA + zB) / 2;
        const r = this.rand();
        if (r < .3) {
          const shed = this.pick(SHED), sz = zB + side * 1.6;
          this.box(gx, sz, 2.2, 2, 2.2, shed, { style: 7 });
          this.box(gx, sz, 2.5, 2.3, .12, '#2b2e33', { y: 2.2, collide: false, map: false });
        }
        else if (r < .55) this.tree(gx + this.range(-1, 1), gz, this.range(.6, .9));
        else if (r < .7) this.box(gx, gz, 1.6, .7, .8, this.pick(['#5a4a6a', '#6b5038', '#3a4a3a']), { collide: false, map: false });  // dumped sofa
        if (this.rand() < .45) this.washLine(gx, zA - side * .1, gx, zA - side * 4.5, 2.6, true);
      }
    }
  }

  // peeling paint, boarded-up windows, satellite dishes, tags
  wear(hx, front, side, H) {
    const out = front - side * -.04;
    if (this.rand() < .18) this.box(hx + this.range(-1.4, 1.4), out, 1.2, .08, .9, '#7a6448', { y: this.rand() < .5 ? 1.2 : 3.9, collide: false, map: false, style: 7 });
    if (this.rand() < .3) {
      const y = H - this.range(1.2, 2);
      this.box(hx + this.range(-2, 2), out + side * .12, .12, .12, .3, '#9aa0a6', { y: y - .3, collide: false, map: false });
      this.box(hx + this.range(-2, 2), out + side * .2, .55, .06, .55, '#dfe3e6', { y, collide: false, map: false });
    }
    if (this.rand() < .22) this.box(hx + this.range(-1.5, 1.5), out, this.range(.8, 2), .03, this.range(.4, .8), this.pick(TAGS), { y: .35, collide: false, map: false });
  }

  // a washing line between two points (axis-aligned) with laundry pegged on it
  washLine(x1, z1, x2, z2, y, short = false) {
    const alongZ = Math.abs(z2 - z1) > Math.abs(x2 - x1), len = Math.hypot(x2 - x1, z2 - z1);
    this.box((x1 + x2) / 2, (z1 + z2) / 2, alongZ ? .025 : len, alongZ ? len : .025, .025, '#d8d8d8', { y, collide: false, map: false });
    const n = Math.floor(len / (short ? .9 : 1.3));
    for (let k = 0; k < n; k++) {
      if (this.rand() < .3) continue;
      const t = (k + .5) / n, h = this.range(.35, .8), w = this.range(.35, .7);
      this.box(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, alongZ ? .03 : w, alongZ ? w : .03, h, this.pick(LAUNDRY), { y: y - h - .02, collide: false, map: false });
    }
  }

  // The messy square around Binas' safehouse: odd angles, flats on the edges, a football cage, a kiosk.
  volksplein(x0, z0) {
    const cx = x0 + B / 2, cz = z0 + B / 2;
    this.box(cx, cz, B, B, 0.1, '#a89a86', { collide: false, layer: 1, style: 13 });
    // Binas' place: a shisha lounge on the street side, with a roof terrace up the back stairs
    const sw = 14, sd = 11, sh = 7.2, sz = z0 + .6 + sd / 2;
    this.walkBox(cx, sz, sw, sd, sh, '#2f3f36', { mapColor: '#c0392b', style: 2, party: 2, layer: 5 });
    this.box(cx, z0 + .5, 8, .2, .9, '#ff3fa4', { y: 4, collide: false, map: false });                 // neon sign
    this.box(cx, z0 + .45, 6.6, .22, .55, '#ffd1ec', { y: 4.17, collide: false, map: false });
    this.box(cx, z0 + .55, 2, .1, 2.4, '#141414', { collide: false, map: false });                     // door
    this.box(cx - 4.5, z0 + .4, 3, .6, .14, '#7a231b', { y: 2.9, collide: false, map: false });         // awnings
    this.box(cx + 4.5, z0 + .4, 3, .6, .14, '#7a231b', { y: 2.9, collide: false, map: false });
    this.rail(cx - sw / 2, z0 + .7, cx + sw / 2, z0 + .7, sh); this.rail(cx - sw / 2, z0 + .6 + sd, cx + sw / 2, z0 + .6 + sd, sh);
    for (let k = 0; k < 3; k++) this.box(cx - 4 + k * 4, sz, 1.6, 1.6, .5, '#4a3a2c', { y: sh, collide: false, map: false });      // lounge seats
    this.box(cx + 5, sz + 2, 2.2, 1.4, 1.2, '#8a9298', { y: sh, collide: false, map: false });          // airco
    this.stairs(cx + sw / 2, cx + sw / 2 + 2, z0 + 1, z0 + 1 + sd, 'z', sh, 0, '#3a3f44');               // steel stairs down the side
    // flats on the north and east edge, staggered
    const flat = (x, z, w, d, h) => {
      const col = this.pick(BRICK);
      this.box(x, z, w, d, h, col, { mapColor: '#8a5a4c', style: 1 });
      this.box(x, z, w + .3, d + .3, .4, '#4a4440', { y: h, collide: false, map: false });
      for (let y = 3; y < h - 1; y += 3) if (this.rand() < .7) this.box(x, z - d / 2 - .45, w * .7, .9, .14, '#8a8f94', { y, collide: false, map: false });
    };
    flat(x0 + 9, z0 + B - 6, 16, 10, 12);
    flat(x0 + 28, z0 + B - 4.5, 13, 8, 9.5);
    flat(x0 + B - 6, z0 + 36, 10, 20, 12.5);
    flat(x0 + B - 5, z0 + 17, 8, 9, 9);
    this.washLine(x0 + 12, z0 + B - 11.2, x0 + 12, z0 + 31.6, 3.4);
    this.washLine(x0 + 20, z0 + B - 11.2, x0 + 20, z0 + 31.6, 3.2);
    this.washLine(x0 + 17.2, z0 + 44.2, x0 + 42.8, z0 + 44.2, 7.2);
    this.washLine(x0 + 34.7, z0 + 45.8, x0 + 42.8, z0 + 45.8, 5.6);
    // football cage at a skewed spot, kiosk, low walls, planters, benches, trees
    const fx = x0 + 17, fz = z0 + 27, fw = 15, fd = 9;
    this.fence(fx - fw / 2, fz - fd / 2, fx + fw / 2, fz - fd / 2, 3, '#4a5560'); this.fence(fx - fw / 2, fz + fd / 2, fx + fw / 2, fz + fd / 2, 3, '#4a5560');
    this.fence(fx - fw / 2, fz - fd / 2, fx - fw / 2, fz - 1.2, 3, '#4a5560'); this.fence(fx + fw / 2, fz + 1.2, fx + fw / 2, fz + fd / 2, 3, '#4a5560');
    this.box(fx, fz, fw - .4, fd - .4, .05, '#3c7a4d', { collide: false, layer: 2 });
    for (const s of [-1, 1]) this.box(fx + s * (fw / 2 - .6), fz, .1, 2.4, 1.6, '#e8e4da', { collide: false, map: false });
    this.box(x0 + 36, z0 + 20, 4.5, 3.2, 3, '#c79a4a', { mapColor: '#c79a4a', style: 2 });              // kiosk
    this.box(x0 + 36, z0 + 18.2, 5.2, 1.2, .12, '#2b3a5a', { y: 2.6, collide: false, map: false });
    this.box(x0 + 30, z0 + 40, 9, .5, .7, '#8f877c'); this.box(x0 + 5, z0 + 16, .5, 7, .7, '#8f877c');   // low walls
    this.box(x0 + 41, z0 + 29, 3, 3, .6, '#7a7266'); this.tree(x0 + 41, z0 + 29, 1.2);
    for (const [tx, tz] of [[x0 + 5, z0 + 38], [x0 + 31, z0 + 13], [x0 + 39, z0 + 49], [x0 + 26, z0 + 33]]) this.tree(tx, tz, this.range(.9, 1.3));
    this.bench(x0 + 30, z0 + 16, 0); this.bench(x0 + 8, z0 + 21, 1); this.bench(x0 + 39, z0 + 36, 0);
    for (let k = 0; k < 5; k++) this.box(x0 + this.range(4, B - 4), z0 + this.range(14, 44), .5, .5, .55, '#1c1c1c', { collide: false, map: false });  // bin bags
    this.box(x0 + 2.1, z0 + 30, .3, 12, 2.4, '#8f877c', { mapColor: '#6e6a62' });
    for (let k = 0; k < 5; k++) this.box(x0 + 2.05, z0 + 25 + k * 2.3, .04, this.range(1.2, 2.2), this.range(.6, 1.6), this.pick(TAGS), { y: .3, collide: false, map: false });
    this.bikeSpots.push({ kind: 'loose', mix: 'dorp', x: x0 + 30, z: z0 + 28, r: 9 });
    this.spots.busje = { x: x0 + 45, z: z0 + 6 };                       // Binas' black van, next to the lounge
    this.collider(x0 + 43.8, x0 + 46.2, z0 + 3.2, z0 + 8.8, 2.6);
  }

  station(ix, iz, x0, z0) {
    const cx = x0 + B / 2, cz = z0 + B / 2;
    if (iz === 1 && (ix === ST0 || ix === ST1)) { this.spoordijk(ix, x0, z0); return; }
    if (iz === 2 && (ix === ST0 || ix === ST1)) {                   // station hall
      this.box(cx, cz, B, B, 0.1, C.paving, { collide: false, layer: 1, style: 12 });
      this.box(cx, cz - 6, 50, 30, 16, '#c9b48a', { mapColor: '#b7a274', style: 5 });
      this.box(cx, cz - 6, 53, 33, 1.2, '#7c8f98', { y: 16, collide: false, map: false });
      // barrel-vault glass roof ribs
      for (let k = -22; k <= 22; k += 4) this.box(cx + k, cz - 6, .3, 31, 1.4, '#55646c', { y: 17.2, collide: false, map: false });
      this.box(cx, cz - 6, 46, 29, .2, '#9fb6c2', { y: 17.6, collide: false, map: false });
      // entrance canopy on columns
      this.box(cx, cz + 11.5, 30, 5, .35, '#3a4a55', { y: 4.2, collide: false, map: false });
      for (let k = -14; k <= 14; k += 7) this.box(cx + k, cz + 13.6, .35, .35, 4.2, '#3a4a55', { map: false });
      this.box(cx, cz + 9.2, 16, 0.4, 2.6, '#ffc917', { y: 9, collide: false, map: false });
      this.box(cx, cz + 9.25, 13, 0.4, 1.2, '#003082', { y: 9.7, collide: false, map: false });
      if (ix === ST0) {
        this.box(cx - 20, cz - 6, 7, 7, 34, '#b39d70', { style: 5 });
        this.box(cx - 20, cz - 2.45, 3.2, .2, 3.2, '#f4f1ea', { y: 26, collide: false, map: false });     // clock face
        this.box(cx - 20, cz - 2.3, .15, .1, 1.2, '#12161c', { y: 27.3, collide: false, map: false });
        this.box(cx - 20, cz - 6, 4, 4, 5, '#7c8f98', { y: 34, collide: false, map: false });
      }
      for (let k = 0; k < 4; k++) this.bench(cx - 18 + k * 12, cz + 17, 0);
      this.poi({ id: 'station-' + ix, type: 'station', name: 'Centraal Station', marker: ix === ST0, x: x0 + B + 8, z: cz - 6, minX: x0 - 1, maxX: x0 + B + 1, minZ: z0 - 1, maxZ: z0 + B + 1, src: { x: x0 + B + 8, z: cz - 6 } });
      return;
    }
    if (iz === 3 && (ix === ST0 || ix === ST1)) {                   // covered bike parking
      this.box(cx, cz, B, B, 0.1, '#b9b2a4', { collide: false, layer: 1, style: 12 });
      this.box(cx, cz, B - 4, B - 4, 0.4, '#2f4a5c', { y: 5, collide: false, map: false });
      for (let px = -24; px <= 24; px += 12) for (let pz = -24; pz <= 24; pz += 16) this.box(cx + px, cz + pz, .4, .4, 5, '#2f4a5c', { map: false });
      for (let k = 0; k < 11; k++) {
        const z = cz - 22 + k * 4.4;
        for (const [a, b] of [[-24, -2.5], [2.5, 24]]) {
          this.box(cx + (a + b) / 2, z, b - a, 0.3, 0.9, '#7d8a90', { mapColor: '#5f6a70', layer: 3 });
          this.bikeSpots.push({ kind: 'rack', district: 'station', x1: cx + a, x2: cx + b, z });
        }
      }
      if (ix === ST1) this.stalling(x0, z0, cx, cz);
      return;
    }
    // the business heart: tall glass towers, a skybridge, and one open plaza per block with chic cars
    this.box(cx, cz, B, B, 0.1, C.paving, { collide: false, layer: 1, style: 12 });
    const plaza = Math.floor(this.rand() * 4), towers = [];
    for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) {
      const bx = x0 + 13.5 + qx * 27, bz = z0 + 13.5 + qz * 27;
      if (qx * 2 + qz === plaza) { this.businessPlaza(bx, bz); continue; }
      const w = this.range(17, 23), d = this.range(17, 23), h = this.range(32, 88), col = this.pick(GLASS);
      towers.push({ qx, qz, bx, bz, w, d, h });
      this.box(bx, bz, w, d, h, col, { mapColor: '#6c7a84', style: 3 });
      this.box(bx, bz, w + 1.2, d + 1.2, 4.5, '#3a4048', { collide: false, map: false, style: 3 });          // lobby plinth
      this.box(bx, bz, w + .4, d + .4, .5, '#4a5560', { y: h, collide: false, map: false });                 // roof edge
      if (this.rand() < .5) this.box(bx, bz, w * .65, d * .65, this.range(4, 12), col, { y: h, collide: false, map: false, style: 3 });
      else for (let k = 0; k < 3; k++) this.box(bx + this.range(-w / 3, w / 3), bz + this.range(-d / 3, d / 3), 2, 2, 1.4, '#8a9298', { y: h, collide: false, map: false });  // HVAC units
      if (h > 60) this.box(bx, bz, .3, .3, 9, '#c9cdd1', { y: h, collide: false, map: false });              // antenna
      // a black car waiting at the lobby
      if (this.rand() < .55) this.car(bx + (qx ? -1 : 1) * (w / 2 + 2.6), bz, 0);
    }
    // glass skybridge between two towers side by side
    for (const a of towers) for (const b of towers)
      if (a.qz === b.qz && a.qx === 0 && b.qx === 1) {
        const y = Math.min(a.h, b.h) * .45, x1 = a.bx + a.w / 2, x2 = b.bx - b.w / 2;
        this.box((x1 + x2) / 2, a.bz, x2 - x1, 3.2, 3.6, '#8fa6b5', { y, collide: false, map: false, style: 3 });
      }
  }

  businessPlaza(x, z) {
    this.box(x, z, 24, 24, .12, '#c9c2b5', { collide: false, layer: 2, style: 12 });
    this.box(x, z, 7, 7, .6, '#9aa3a8', { mapColor: '#9aa3a8' });                                          // fountain
    this.box(x, z, 6.2, 6.2, .06, C.water, { y: .6, collide: false, map: false, style: 9 });
    this.box(x, z, .8, .8, 2.4, '#d8dde0', { y: .6, collide: false, map: false });
    for (const [tx, tz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) this.tree(x + tx, z + tz, 1.1);
    this.bench(x - 5, z + 7, 0); this.bench(x + 5, z - 7, 0);
    for (let k = 0; k < 3; k++) if (this.rand() < .8) this.car(x - 6 + k * 3.2, z + (this.rand() < .5 ? -10.5 : 10.5), Math.PI / 2);
  }
  car(x, z, rot) {
    const [w, d] = rot ? [4.7, 2] : [2, 4.7];
    const col = this.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 1.45);
    this.cars.push({ x, z, rot, color: this.pick(CAR), col });
    this.mapRects.push({ x, z, w, d, color: '#2a2e33', layer: 4 });
  }

  // Rail embankment behind the station: 4.5 m up, tracks on top, a bike tunnel straight through,
  // a rail bridge over the street and a staircase up from the north side.
  spoordijk(ix, x0, z0) {
    const DH = 4.5, cx = x0 + B / 2, za = z0 + 6, zb = z0 + B, zm = (za + zb) / 2, dd = zb - za, tw = 6;
    const col = '#6f6257';
    this.box(cx, (z0 + za) / 2, B, za - z0, 0.1, C.gravel, { collide: false, layer: 1 });
    this.walkBox((x0 + cx - tw / 2) / 2, zm, cx - tw / 2 - x0, dd, DH, col, { mapColor: '#5d564f' });
    this.walkBox((cx + tw / 2 + x0 + B) / 2, zm, x0 + B - cx - tw / 2, dd, DH, col, { mapColor: '#5d564f' });
    // the tunnel: deck overhead, red bike path, lights, tags, a blue sign over each mouth
    this.surface(cx - tw / 2, cx + tw / 2, za, zb, DH);
    this.ceiling(cx - tw / 2, cx + tw / 2, za, zb, DH - .9);
    this.box(cx, zm, tw, dd, .9, '#4e463f', { y: DH - .9, collide: false, map: false });
    this.box(cx, zm, tw, dd + 1, .12, C.bike, { collide: false, layer: 2, style: 11, mapColor: '#6e3a32' });
    for (let z = za + 3; z < zb; z += 6) this.box(cx, z, 1.4, .3, .08, '#fff2c0', { y: DH - .98, collide: false, map: false });
    for (let k = 0; k < 6; k++) this.box(cx + (k % 2 ? 1 : -1) * (tw / 2 - .03), za + 4 + k * 7, .04, this.range(1.2, 2.6), this.range(.6, 1.4), this.pick(TAGS), { y: .4, collide: false, map: false });
    for (const z of [za - .05, zb + .05]) {
      this.box(cx, z, 3.4, .1, .6, '#003082', { y: DH - .75, collide: false, map: false });
      this.box(cx, z + (z < zm ? -.02 : .02), 2.4, .1, .18, '#ffffff', { y: DH - .55, collide: false, map: false });
    }
    if (ix !== ST0) return;
    // tracks run over both blocks and the rail bridge in between
    const xA = x0, xB = blockMin(ST1) + B, len = xB - xA, xm = (xA + xB) / 2;
    for (let k = -2; k <= 2; k++) {
      const tz = zm + k * 8;
      this.box(xm, tz, len, 2.8, .3, '#8f877c', { y: DH, collide: false, map: false });
      for (const o of [-.72, .72]) this.box(xm, tz + o, len, .1, .16, '#3a3a3a', { y: DH + .3, collide: false, map: false });
      for (let x = xA + 6; x < xB; x += 14) {
        if (Math.abs(x - cx) < 5 || Math.abs(x - lineC(ST1)) < 9 || Math.abs(x - (blockMin(ST1) + B / 2)) < 5) continue;
        this.box(x, tz - 2.1, .25, .25, 6, '#5d6670', { y: DH, collide: false, map: false });
        this.box(x, tz - .7, .1, 2.8, .1, '#5d6670', { y: DH + 5.6, collide: false, map: false });
        this.collider(x - .15, x + .15, tz - 2.25, tz - 1.95, DH + 6);
      }
    }
    for (let k = -2; k <= 2; k++) this.box(xm, zm + k * 8 - .7, len, .03, .03, '#2b2b2b', { y: DH + 5.5, collide: false, map: false });   // overhead wire
    // rail bridge over street line 2
    const bx = lineC(ST1);
    this.box(bx, zm, S, dd - 4, .8, '#4a4f55', { y: DH - .8, collide: false, map: false });
    for (const s of [-1, 1]) this.box(bx, zm + s * (dd / 2 - 2), S, .4, 1.6, '#3a5a6a', { y: DH - .8, collide: false, map: false });
    this.surface(bx - S / 2, bx + S / 2, zm - dd / 2 + 2, zm + dd / 2 - 2, DH);
    // a parked sprinter on the west track
    const trx = (x0 + 1 + cx - 5) / 2, trl = cx - 5 - x0 - 1, trz = zm - 8;
    this.box(trx, trz, trl, 2.9, 3.4, '#ffc917', { y: DH + .4, collide: false, map: false, style: 3 });
    this.box(trx, trz, trl + .05, 2.95, .5, '#003082', { y: DH + .9, collide: false, map: false });
    this.box(trx, trz, trl - 1, 3, .9, '#1e2a33', { y: DH + 2.1, collide: false, map: false });
    this.collider(trx - trl / 2, trx + trl / 2, trz - 1.45, trz + 1.45, DH + 3.9);
    // stairs up from the north side: flight + landing, railing on the open side
    this.stairs(x0 + 4, x0 + 18, z0 + 3, za, 'x', 0, DH);
    this.walkBox(x0 + 20, (z0 + 3 + za) / 2, 4, za - z0 - 3, DH, '#8c8a84', { style: 13, mapColor: '#6e6a62' });
    this.rail(x0 + 4, z0 + 3, x0 + 22, z0 + 3, 0);
    this.collider(x0 + 7, x0 + 22, z0 + 2.9, z0 + 3.05, 1.1);
    this.rail(x0 + 18, z0 + 3, x0 + 22, z0 + 3, DH);
  }

  // Het Dorpsplein: klinkers, a statue, café terraces, the weekly market and the church tower.
  plein(x0, z0) {
    const cx = x0 + B / 2, cz = z0 + B / 2;
    this.box(cx, cz, B, B, 0.1, '#a7745e', { collide: false, layer: 1, style: 13 });
    {
      // the village church in the north-east corner: brick tower, slate spire, a clock
      const tx = x0 + B - 5.5, tz = z0 + 5.5;
      this.box(tx, tz, 8, 8, 21, '#7a3426', { mapColor: '#6a3a2c', style: 1, party: 2, layer: 5 });
      this.box(tx, tz, 8.6, 8.6, .5, '#5e2f24', { y: 21, collide: false, map: false });
      for (let k = 0; k < 4; k++) this.box(tx, tz, 6.4 - k * 1.6, 6.4 - k * 1.6, 2.4, '#3a3d42', { y: 21.5 + k * 2.4, collide: false, map: false });
      this.box(tx, tz, .25, .25, 3, '#c9a227', { y: 31, collide: false, map: false });                   // weathercock pole
      this.box(tx, z0 + 9.55, 2.6, .1, 2.6, '#f4f1ea', { y: 15, collide: false, map: false });           // clock face
      this.box(tx, z0 + 9.62, .12, .06, 1, '#12161c', { y: 16, collide: false, map: false });
      this.box(tx, z0 + 9.62, .8, .06, .12, '#12161c', { y: 16.25, collide: false, map: false });
      this.box(tx, z0 + 9.6, 1.6, .1, 3, '#3b2f25', { collide: false, map: false, style: 7 });           // door
    }
    {
      this.box(cx, cz, 4, 4, 1.4, '#8c8273');
      this.box(cx, cz, 1.2, 1.2, 4, '#4a5a52', { y: 1.4, collide: false, map: false });
      this.box(cx, cz, .9, .9, 1, '#4a5a52', { y: 5.4, collide: false, map: false });
      this.box(cx, z0 + 6, 34, 9, 0.6, '#b0a084', { collide: false, layer: 2, style: 13 });
      for (let k = 0; k < 3; k++) this.box(cx, z0 + 11 + k * .6, 34, .6, .6 - k * .2, '#a89a80', { collide: false, map: false });
      this.boaBlocks.push({ minX: cx - 17, maxX: cx + 17, minZ: z0 + 1.5, maxZ: z0 + 12.6 });
      for (let i = 0; i < 6; i++) for (const zz of [z0 + B - 8, z0 + B - 13]) {
        const tx = x0 + 9 + i * 7;
        this.box(tx, zz, .9, .9, .75, '#efeae0', { mapColor: '#e9e2d2', layer: 3 });
        this.box(tx, zz, .06, .06, 2.3, '#d8d2c4', { collide: false, map: false });                   // parasol pole
        this.box(tx, zz, 2.4, 2.4, .12, i % 2 ? '#c0392b' : '#efeae0', { y: 2.3, collide: false, map: false });
        for (const o of [-.75, .75]) this.box(tx + o, zz, .45, .45, .45, '#2b2e33', { collide: false, map: false }); // chairs
      }
      for (let k = 0; k < 4; k++) { this.tree(x0 + 6, z0 + 16 + k * 9); this.tree(x0 + B - 6, z0 + 16 + k * 9); }
      for (let k = 0; k < 3; k++) this.bench(cx - 10 + k * 10, cz + 4, 0);
      this.bikeSpots.push({ kind: 'loose', mix: 'dorp', x: cx, z: cz + 8, r: 16 });
      // the weekly market: striped stalls with crates of produce, open in the daytime
      for (let k = 0; k < 5; k++) {
        const sx = x0 + 12 + k * 7.5, sz = z0 + 20;
        this.box(sx, sz, 3.2, 1.3, .9, '#8a6a4a', { mapColor: '#a8875a', style: 7 });
        for (const o of [-1.6, 1.6]) for (const q of [-.6, .7]) this.box(sx + o, sz + q, .07, .07, 2.4, '#d8d2c4', { collide: false, map: false });
        const a = this.pick(['#c0392b', '#2b6cb0', '#3c7a4d', '#e3b11c']);
        for (let j = 0; j < 4; j++) this.box(sx - 1.2 + j * .8, sz + .05, .8, 2.1, .1, j % 2 ? '#f4f1ea' : a, { y: 2.4, collide: false, map: false });
        for (let j = 0; j < 4; j++) this.box(sx - 1.2 + j * .8, sz - .15, .65, .5, .25, this.pick(['#c0392b', '#e3b11c', '#5c7a3e', '#ff6a2b', '#8e44ad']), { y: .9, collide: false, map: false });
      }
      this.sign(cx, 3.15, z0 + 18.9, 5.5, .8, Math.PI, { kind: 'panel', text: 'WEEKMARKT · MA T/M ZA', bg: '#3c7a4d', fg: '#ffffff', double: true, back: true });
      this.poi({ id: 'market', type: 'market', name: 'Het Dorpsplein', x: cx, z: cz, minX: x0 - 1, maxX: x0 + B + 1, minZ: z0 - 1, maxZ: z0 + B + 1,
        area: { minX: x0 + 8, maxX: x0 + B - 8, minZ: z0 + 14, maxZ: z0 + 38 },
        exits: [{ x: x0 - 1.1, z: cz }, { x: x0 + B + 1.1, z: cz }, { x: cx, z: z0 + B + 1.1 }] });
    }
  }

  // A row of buildings along a street edge. fixed: the street-side face, inward: +1/-1 into the
  // block. o: depth, heights, colours, facade style (or a list to pick from), the chance of a shop
  // and which shop boards it may use, a pitched roof (height) or a gable top, awning colours.
  shopRow(alongX, fixed, inward, from, to, o) {
    const { dep = 12, h0 = 9, h1 = 16, cols = FACADE, style = 2, shop = .75, signs = [0, SHOPS.length], wMin = 6, wMax = 10,
      roof = 0, gable = .65, awnings = ['#c0392b', '#2f4f3e', '#2b3a5a', '#c79a4a', '#e6dcc5'], mapColor = '#8f6f5a' } = o;
    let t = from;
    while (to - t > 3) {
      let w = this.range(wMin, wMax); if (to - t - w < 3) w = to - t;
      const h = this.range(h0, h1), col = this.pick(cols), c = t + w / 2, sty = Array.isArray(style) ? this.pick(style) : style;
      const [bx, bz, bw, bd] = alongX ? [c, fixed + inward * dep / 2, w - .08, dep] : [fixed + inward * dep / 2, c, dep, w - .08];
      const party = alongX ? 1 : 2;
      this.box(bx, bz, bw, bd, h, col, { mapColor, style: sty, party });
      if (roof && alongX) this.roofs.push({ x: bx, y: h, z: bz, w: bw, h: roof, d: bd + .4, color: this.pick(ROOF) });
      else if (this.rand() < gable) this.box(bx, bz, alongX ? bw * .5 : bw, alongX ? bd : bd * .5, 2.6, col, { y: h, collide: false, map: false, style: 8, party });
      else this.box(bx, bz, bw + .2, bd + .2, .3, '#3a3430', { y: h, collide: false, map: false });
      // awning over the pavement
      if (this.rand() < .55) {
        const fx = alongX ? bx : fixed - inward * .7, fz = alongX ? fixed - inward * .7 : bz;
        this.box(fx, fz, alongX ? bw * .8 : 1.4, alongX ? 1.4 : bd * .8, .12, this.pick(awnings), { y: 3.1, collide: false, map: false });
      }
      // a shop: lit display window and a name board above the awning
      if (this.rand() < shop) {
        const len = w - .08, rot = alongX ? (inward < 0 ? 0 : Math.PI) : (inward < 0 ? Math.PI / 2 : -Math.PI / 2);
        const fx = alongX ? c : fixed - inward * .06, fz = alongX ? fixed - inward * .06 : c;
        const i = signs[0] + Math.floor(this.rand() * (signs[1] - signs[0])), sw = Math.min(len * .8, 5);
        this.shopSigns.push({ x: fx, y: 3.75, z: fz, w: sw, h: .75, rot, i });
        this.glows.push({ x: fx + Math.sin(rot) * .6, y: 3.75, z: fz + Math.cos(rot) * .6, c: SHOPS[i][1] });
        this.box(fx, fz, alongX ? len * .7 : .05, alongX ? .05 : len * .7, 2.1, '#d9c89a', { y: .5, collide: false, map: false, style: 14 });
      }
      t += w;
    }
  }

  // Het Dorp: low brick houses (two floors and a pitched roof) along the streets, some with a shop,
  // klinkers underfoot. A steeg of 2.2 m (you fit, a BOA bike doesn't) runs through the middle of
  // the north and south rows to a path between the back gardens. skip: sides along the noise wall.
  dorpBlock(x0, z0, w, d, o = {}) {
    const cx = x0 + w / 2, cz = z0 + d / 2, DEP = 9, skip = o.skip || [], has = s => !skip.includes(s);
    this.box(cx, cz, w, d, .1, '#8a5a48', { collide: false, layer: 1, style: 13, mapColor: '#a07a62' });
    const opt = { dep: DEP, h0: 5.4, h1: 7.2, cols: BRICK, style: 1, shop: o.shops ?? .3, signs: [0, DORP_SHOPS], wMin: 5, wMax: 7.5, roof: 2.8, gable: .7,
      awnings: ['#7a2e2a', '#2f4f3e', '#c79a4a', '#3c7a4d'], mapColor: '#8a5a4c' };
    const zA = has('n') ? z0 + DEP : z0, zB = has('s') ? z0 + d - DEP : z0 + d;
    const ix0 = has('w') ? x0 + DEP : x0, ix1 = has('e') ? x0 + w - DEP : x0 + w;
    this.box((ix0 + ix1) / 2, (zA + zB) / 2, ix1 - ix0, zB - zA, .11, C.grass, { collide: false, layer: 2 });
    if (has('n')) { this.shopRow(true, z0, 1, x0, cx - 1.1, opt); this.shopRow(true, z0, 1, cx + 1.1, x0 + w, opt); }
    if (has('s')) { this.shopRow(true, z0 + d, -1, x0, cx - 1.1, opt); this.shopRow(true, z0 + d, -1, cx + 1.1, x0 + w, opt); }
    if (has('w')) this.shopRow(false, x0, 1, zA, zB, opt);
    if (has('e')) this.shopRow(false, x0 + w, -1, zA, zB, opt);
    // the steeg and the path down the middle, fenced gardens either side of it
    this.box(cx, cz, 2.2, d, .12, C.alley, { collide: false, layer: 2, style: 13 });
    for (const s of [-1, 1]) {
      const fx = cx + s * 1.2;
      this.fence(fx, zA + .5, fx, cz - 1.5, 1.4); this.fence(fx, cz + 1.5, fx, zB - .5, 1.4);
      const lo = s < 0 ? ix0 + 2 : cx + 4, hi = s < 0 ? cx - 4 : ix1 - 2;
      for (let k = 0; k < 5 && hi - lo > 2; k++) {
        const gx = this.range(lo, hi), gz = this.range(zA + 3, zB - 3), r = this.rand();
        if (r < .35) this.tree(gx, gz, this.range(.7, 1.1));
        else if (r < .6) {
          this.box(gx, gz, 2.2, 2, 2.2, this.pick(SHED), { style: 7 });
          this.box(gx, gz, 2.5, 2.3, .12, '#2b2e33', { y: 2.2, collide: false, map: false });
        } else if (r < .75) this.washLine(gx - 2, gz, gx + 2, gz, 2.4, true);
      }
    }
    this.bench(cx + 2.4, cz, 1);
    this.bikeSpots.push({ kind: 'loose', mix: 'dorp', x: cx, z: cz + 3, r: 2.5, n: 3 });
  }

  // De Rijke Stad: stone and glass buildings of five to eight floors, a boutique or a bar in every
  // ground floor, black awnings, a courtyard plaza with a fountain and cars that cost more than a
  // house in Het Dorp, and a camera at the way in.
  stadBlock(x0, z0, w, d, o = {}) {
    const cx = x0 + w / 2, DEP = 13, skip = o.skip || [], has = s => !skip.includes(s);
    this.box(cx, z0 + d / 2, w, d, .1, '#d6d0c4', { collide: false, layer: 1, style: 12, mapColor: '#b9b2a4' });
    const opt = { dep: DEP, h0: 15, h1: 27, cols: ['#e9e4da', '#d8d2c4', '#c9c2b5', '#3a4048', '#8fa6b5', '#2b3a4a'], style: [2, 3, 3], shop: .9,
      signs: [LUX0, SHOPS.length], wMin: 8, wMax: 13, gable: 0, awnings: ['#1c1c1c', '#2b3a4a', '#e9e4da'], mapColor: '#6c7a84' };
    const zA = has('n') ? z0 + DEP : z0, zB = has('s') ? z0 + d - DEP : z0 + d;
    const ix0 = has('w') ? x0 + DEP : x0, ix1 = has('e') ? x0 + w - DEP : x0 + w;
    if (has('n')) { this.shopRow(true, z0, 1, x0, cx - 2.5, opt); this.shopRow(true, z0, 1, cx + 2.5, x0 + w, opt); }
    if (has('s')) { this.shopRow(true, z0 + d, -1, x0, cx - 2.5, opt); this.shopRow(true, z0 + d, -1, cx + 2.5, x0 + w, opt); }
    if (has('w')) this.shopRow(false, x0, 1, zA, zB, opt);
    if (has('e')) this.shopRow(false, x0 + w, -1, zA, zB, opt);
    // a 5 m way in through the north and south rows, the plaza in the courtyard
    this.box(cx, z0 + d / 2, 5, d, .12, '#c9c2b5', { collide: false, layer: 2, style: 12 });
    const px = (ix0 + ix1) / 2, pz = (zA + zB) / 2;
    this.businessPlaza(px, pz);
    const rx = Math.max(ix0 + 1.2, px - 13.2);
    this.box(rx, pz, .3, 14, .9, '#7d8a90', { mapColor: '#5f6a70', layer: 3 });
    this.bikeSpots.push({ kind: 'rack', alongZ: true, mix: 'stad', x: rx, z1: pz - 7, z2: pz + 7 });
    this.camSpots.push(has('n') ? { x: cx + 3, z: zA + 1, base: 0 } : { x: cx + 3, z: zB - 1, base: Math.PI });
  }

  // De Vrijstaande Huizen: four big plots per block, each behind its own hedge.
  villas(x0, z0, w, d, o = {}) {
    const skip = o.skip || [], has = s => !skip.includes(s);
    this.box(x0 + w / 2, z0 + d / 2, w, d, .08, '#6f8f4e', { collide: false, layer: 1, mapColor: '#7a9a58' });
    const nx = w > 40 ? 2 : 1, nz = d > 40 ? 2 : 1, pw = w / nx, pd = d / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      // the plot faces the street it touches: north or south first, else west or east
      const faces = [];
      if (b === 0 && has('n')) faces.push('n');
      if (b === nz - 1 && has('s')) faces.push('s');
      if (a === 0 && has('w')) faces.push('w');
      if (a === nx - 1 && has('e')) faces.push('e');
      this.villaPlot(x0 + a * pw, z0 + b * pd, pw, pd, faces[0] || 's');
    }
  }
  // One plot, laid out in plot coordinates: u along the street front, v from the street inward.
  // Hedge all round (low at the front, a gap for the drive and one for the path), a gravel drive
  // with an expensive car and an e-bike, a garage, the house, a lawn with trees, sometimes a pool.
  villaPlot(x0, z0, w, d, face) {
    const ns = face === 'n' || face === 's', W = ns ? w : d, D = ns ? d : w;
    const P = (u, v) => face === 'n' ? [x0 + u, z0 + v] : face === 's' ? [x0 + u, z0 + d - v] : face === 'w' ? [x0 + v, z0 + u] : [x0 + w - v, z0 + u];
    const dims = (wu, dv) => ns ? [wu, dv] : [dv, wu];
    const put = (u, v, wu, dv, h, col, o = {}) => this.box(...P(u, v), ...dims(wu, dv), h, col, o);
    const hedgeUV = (u0, v0, u1, v1, h) => {
      const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1);
      const w2 = Math.abs(bx - ax), d2 = Math.abs(bz - az);
      this.hedge((ax + bx) / 2, (az + bz) / 2, Math.max(w2, .9), Math.max(d2, .9), h, '#3f5f34');
    };
    const drive = W > 20 ? 2.2 : 1.6, path = (drive + 5.6 + W - 2.5) / 2;
    // hedges: front (low, with the two gaps), the sides and the back (tall: no one sees in)
    hedgeUV(.5, .45, drive - .2, .45, 1.1); hedgeUV(drive + 4, .45, path - 1, .45, 1.1); hedgeUV(path + 1, .45, W - .5, .45, 1.1);
    hedgeUV(.45, 1, .45, D - .5, 1.9); hedgeUV(W - .45, 1, W - .45, D - .5, 1.9); hedgeUV(1, D - .45, W - 1, D - .45, 1.9);
    // drive, garage, car, e-bike
    put(drive + 1.9, 8.2, 3.8, 15.4, .12, '#b8ad98', { collide: false, layer: 2, style: 12, mapColor: '#c9bfa8' });
    put(drive + 2, 18.5, 4.6, 6, 3, this.pick(['#e9e4da', '#d8d2c4', '#5a5f66']), { mapColor: '#a8a096', style: 4 });
    put(drive + 2, 15.48, 3.4, .06, 2.4, '#3a3f44', { collide: false, map: false, style: 4 });                     // garage door
    const [cxp, czp] = P(drive + 1.9, 9.5);
    if (this.rand() < .8) this.car(cxp, czp, ns ? 0 : Math.PI / 2);
    const [ex, ez] = P(drive + 4.6, 13);
    if (this.rand() < .75) this.bikeSpots.push({ kind: 'loose', mix: 'villa', x: ex, z: ez, r: .8, n: 1 });
    // the house: classic (brick or white stucco, pitched roof) or modern (white, flat, lots of glass)
    const hu0 = drive + 5.6, hu1 = W - 2.5, hv0 = 8, hv1 = Math.min(D - 9, 17.5), hw = hu1 - hu0, hd = hv1 - hv0;
    const modern = this.rand() < .4, col = modern ? '#efebe3' : this.pick(['#e9e4da', '#9b4a36', '#7a3426', '#d8c7a1', '#f4f1ea']);
    const H = modern ? 7 : 6.2, [hx, hz] = P((hu0 + hu1) / 2, (hv0 + hv1) / 2), [hW, hD] = dims(hw, hd);
    this.box(hx, hz, hW, hD, H, col, { mapColor: '#b9a48a', style: modern ? 3 : 1, party: 0, layer: 5 });
    if (modern) {
      this.box(hx, hz, hW + .6, hD + .6, .35, '#2b2e33', { y: H, collide: false, map: false });
      put((hu0 + hu1) / 2 + hw * .2, (hv0 + hv1) / 2, hw * .45, hd * .8, 2.8, '#efebe3', { y: H, collide: false, map: false, style: 3 });   // upper floor box
    } else this.roofs.push({ x: hx, y: H, z: hz, w: hW + .4, h: 3.4, d: hD + .6, color: this.pick(ROOF) });
    put((hu0 + hu1) / 2, hv0 - .06, 1.4, .12, 2.3, '#2b2e33', { collide: false, map: false });                       // front door
    put(path, hv0 / 2, 1.4, hv0 - .6, .11, '#c9c2b5', { collide: false, layer: 2, style: 12 });                    // path to the door
    // the back garden: a pool (trees only in the corners then) or trees and a shed
    const pool = D - hv1 > 9 && this.rand() < .4;
    if (pool) {
      const pu = W / 2, pv = (hv1 + D) / 2, [qx, qz] = P(pu, pv), [qw, qd] = dims(Math.min(9, W - 8), 3.6);
      this.box(qx, qz, qw + 1.6, qd + 1.6, .14, '#e9e4da', { collide: false, layer: 2, style: 12 });
      this.box(qx, qz, qw, qd, .05, '#3fa7c9', { y: .1, collide: false, layer: 3, style: 9, mapColor: '#3fa7c9' });
      this.water(qx - qw / 2, qx + qw / 2, qz - qd / 2, qz + qd / 2);
      for (const u of [2.5, W - 2.5]) this.tree(...P(u, D - 3), this.range(1, 1.4));
    } else {
      for (let k = 0; k < 3; k++) this.tree(...P(this.range(2.5, W - 6), this.range(hv1 + 2, D - 2.5)), this.range(.9, 1.4));
      if (this.rand() < .5) this.box(...P(W - 3.5, D - 3.5), 2.4, 2.2, 2.3, this.pick(SHED), { style: 7 });
    }
    // a lamp post at the drive
    const [lx, lz] = P(drive - .8, 1.2);
    this.box(lx, lz, .14, .14, 1.1, '#2b3034', { map: false });
    this.box(lx, lz, .3, .3, .3, '#ffe2a0', { y: 1.1, collide: false, map: false, style: 14 });
  }

  // The heler's yard on the edge of town: a fenced lot full of containers, his van in the middle.
  dealerYard(x0, z0) {
    const cx = x0 + B / 2, cz = z0 + B / 2;
    this.box(cx, cz, B, B, 0.08, C.gravel, { collide: false, layer: 1 });
    this.box(cx, cz, B - 6, B - 6, 0.1, '#55575a', { collide: false, layer: 2 });
    const fy = (x1, z1, x2, z2) => this.fence(x1, z1, x2, z2, 2.2, '#8b9298');
    const a = x0 + 3, b = x0 + B - 3, c = z0 + 3, d = z0 + B - 3;
    fy(a, c, b, c); fy(b, c, b, d); fy(a, c, a, cz - 6); fy(a, cz + 6, a, d); fy(a, d, cx - 6, d); fy(cx + 6, d, b, d);
    // the van itself is a detailed model (economy.js); here only its collider and map marker
    this.box(cx, cz, 2.3, 5.4, 2.4, '#e8e4da', { mapColor: '#ffc917', layer: 5, hidden: true });
    this.dealer.set(cx + 2.6, 0, cz);
    for (let k = 0; k < 5; k++) this.box(x0 + 9 + k * 7.5, z0 + 9, 6, 2.5, 2.6, this.pick(CONTAINER), { style: 6 });
    for (let k = 0; k < 3; k++) this.box(b - 6, z0 + 18 + k * 9, 2.5, 6, 2.6, this.pick(CONTAINER), { style: 6 });
    this.sign(a - .1, 2.6, cz - 7.5, 3, .6, -Math.PI / 2, { kind: 'panel', text: 'OUD IJZER · INKOOP', bg: '#ffc917', fg: '#1c1c1c', glow: false });
  }

  // Truckparking Simon Loos: an asphalt lot with two rows of white trucks and trailers, a drivers'
  // canteen and a diesel island. The way in is on the west side; the trailers break the BOAs' view.
  truckStop(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(B / 2), cz = Z(B / 2);
    const WHITE = '#f4f4f2', BLUE = '#0a3d8f', RED = '#e63312', TYRE = '#151515', fc = '#8b9298';
    this.box(cx, cz, B, B, .08, '#3a3d40', { collide: false, layer: 1, style: 15, mapColor: '#4a4d52' });
    // fence on three sides, the west side open around the entrance
    this.fence(X(1), Z(1), X(B - 1), Z(1), 2, fc); this.fence(X(1), Z(B - 1), X(B - 1), Z(B - 1), 2, fc);
    this.fence(X(B - 1), Z(1), X(B - 1), Z(B - 1), 2, fc);
    this.fence(X(1), Z(1), X(1), cz - 5, 2, fc); this.fence(X(1), cz + 5, X(1), Z(B - 1), 2, fc);
    for (const s of [-1, 1]) this.box(X(1), cz + s * 5.6, .35, .35, 6.2, '#3a3f44', { mapColor: '#3a3f44' });
    this.sign(X(.85), 5.4, cz, 10.4, 1.5, -Math.PI / 2, { kind: 'panel', text: 'SIMON LOOS', bg: WHITE, fg: BLUE, double: true });
    this.sign(X(.85), 4.35, cz, 10.4, .5, -Math.PI / 2, { kind: 'panel', text: 'TRUCKPARKING · ALLEEN CHAUFFEURS', bg: BLUE, fg: '#ffffff', glow: false, double: true });

    // one truck: cab + trailer along z; dir +1 = cab toward +z. Only the trailer and the cab collide.
    const truck = (x, zs, dir, trailer = true) => {
      const L = 13.6, zt = dir > 0 ? zs + L / 2 : zs + 2.7 + L / 2, zc = dir > 0 ? zs + L + .4 + 1.15 : zs + 1.15;
      if (trailer) {
        this.box(x, zt, 2.55, L, 2.75, WHITE, { y: 1.25, mapColor: '#e9ecef', layer: 4 });
        this.box(x, zt, 2.57, L, .22, RED, { y: 1.32, collide: false, map: false });
        this.box(x, zt, 2.57, L, .1, BLUE, { y: 3.88, collide: false, map: false });
        this.box(x, zt, 2, L - .6, .35, '#2a2d30', { y: .9, collide: false, map: false });
        for (let k = 0; k < 3; k++) this.box(x, zt - dir * (L / 2 - 1.4 - k * 1.3), 2.6, .95, .95, TYRE, { collide: false, map: false });
        for (const s of [-1, 1]) this.box(x + s * .9, zt + dir * (L / 2 - 3.4), .12, .12, 1.2, '#55595e', { collide: false, map: false });   // landing legs
        for (const s of [-1, 1]) this.sign(x + s * 1.29, 2.7, zt, 9, 1.25, s * Math.PI / 2, { kind: 'panel', text: 'SIMON LOOS', bg: WHITE, fg: BLUE, glow: false });
        this.sign(x, 2.75, zt - dir * (L / 2 + .02), 2.3, .55, dir > 0 ? Math.PI : 0, { kind: 'panel', text: 'SIMON LOOS', bg: WHITE, fg: BLUE, glow: false });
        this.box(x, zt - dir * (L / 2 - .05), 2.5, .1, .25, '#c62f22', { y: 1.05, collide: false, map: false });                       // rear lights
      }
      // the cab: white with a blue skirt, dark windscreen, sun visor, mirrors, wheels, fuel tank
      this.box(x, zc, 2.5, 2.3, 2.65, WHITE, { y: .9, mapColor: '#ffffff', layer: 4 });
      this.box(x, zc, 2.52, 2.32, .75, BLUE, { y: .55, collide: false, map: false });
      this.box(x, zc + dir * 1.16, 2.2, .04, 1.05, '#24323e', { y: 2.15, collide: false, map: false });
      this.box(x, zc + dir * 1.2, 2.4, .2, .14, BLUE, { y: 3.3, collide: false, map: false });
      this.box(x, zc + dir * 1.17, 1.6, .04, .3, '#3a3f44', { y: 1.0, collide: false, map: false });                                      // grille
      for (const s of [-1, 1]) {
        this.box(x + s * 1.38, zc + dir * .95, .1, .1, .5, '#20242a', { y: 2.1, collide: false, map: false });
        this.box(x + s * .95, zc + dir * 1.17, .35, .04, .14, '#fff6d8', { y: .85, collide: false, map: false });                   // headlights
        this.box(x + s * 1.27, zc - dir * .3, .05, 1.1, .5, '#d9dde0', { y: .7, collide: false, map: false });                       // fuel tank / step
      }
      for (const k of [.55, -1.1]) this.box(x, zc + dir * k, 2.6, .95, .95, TYRE, { collide: false, map: false });
      this.box(x, zc + dir * .9, 2.3, .2, .5, WHITE, { y: 3.55, collide: false, map: false });                                         // roof spoiler with the name
      this.sign(x, 3.8, zc + dir * 1.01, 2.2, .38, dir > 0 ? 0 : Math.PI, { kind: 'panel', text: 'SIMON LOOS', bg: BLUE, fg: '#ffffff', glow: false });
    };
    // two rows of five bays, cabs toward the aisle in the middle; a few bays stay empty
    const bays = [X(8), X(12.6), X(17.2), X(21.8), X(26.4)];
    for (const [zs, dir] of [[Z(4), 1], [Z(31.5), -1]]) {
      for (const bx of bays) {
        for (const s of [-1, 1]) this.box(bx + s * 2.3, zs + 8.25, .12, 16.5, .02, '#f0efe8', { y: .08, collide: false, map: false });
        const r = this.rand();
        if (r < .12) continue;
        truck(bx, zs, dir, r > .22);
      }
    }
    // drivers' canteen with a blue band, and the diesel island with its canopy
    this.box(X(45), Z(10), 12, 10, 4, '#e6e8ea', { mapColor: '#c9ccd0', style: 3 });
    this.box(X(45), Z(10), 12.3, 10.3, .4, BLUE, { y: 4, collide: false, map: false });
    this.sign(X(45), 3.1, Z(15.05), 8, .7, 0, { kind: 'panel', text: 'KANTINE · KOFFIE · DOUCHE', bg: BLUE, fg: '#ffffff' });
    this.bench(X(41), Z(17), 0);
    this.box(X(45), Z(38), 10, 12, .4, WHITE, { y: 5.2, collide: false, mapColor: '#d9dde0', layer: 2 });
    this.box(X(45), Z(38), 10.1, 12.1, .3, RED, { y: 5, collide: false, map: false });
    for (const s of [-1, 1]) {
      this.box(X(45) + s * 4.2, Z(38), .35, .35, 5, '#d9dde0', { map: false });
      this.box(X(45) + s * 1.6, Z(38), .9, 1.6, 1.9, '#2a2d30', { mapColor: '#2a2d30' });
      this.box(X(45) + s * 1.6, Z(38), .92, 1.62, .35, BLUE, { y: 1.55, collide: false, map: false });
    }
    this.sign(X(45), 4.75, Z(44.1), 6, .5, 0, { kind: 'panel', text: 'DIESEL · ADBLUE', bg: RED, fg: '#ffffff' });
    for (const [lx, lz] of [[3, 3], [3, B - 3], [33, 26], [B - 3, 26]]) this.lamp(X(lx), Z(lz), 0);
    this.poi({ id: 'trucks', type: 'trucks', name: 'Truckparking Simon Loos', x: cx, z: cz, minX: X(0), maxX: X(B), minZ: Z(0), maxZ: Z(B) });
  }


  // Oude Centrum: one block of medieval-style lanes. Two winding steegjes cross at a little square;
  // houses are packed in where they fit. Along the north edge runs a roof route you can climb.
  oudeStad(x0, z0) {
    const cx = x0 + B / 2;
    this.box(cx, z0 + B / 2, B, B, 0.1, '#b9a98c', { collide: false, layer: 1, style: 13 });
    const HW = 1.9;
    const zA = x => z0 + 31 + 6.5 * Math.sin((x - x0) / B * 5.4 + .7);               // west-east lane
    const xB = z => x0 + 23 + 6 * Math.sin((z - z0) / B * 4.6 + 1.2);                // north-south lane
    let pz = z0 + 31; for (let k = 0; k < 6; k++) pz = zA(xB(pz));
    const px = xB(pz);
    // lane paving
    for (let x = x0; x < x0 + B; x += 1) this.box(x + .5, zA(x + .5), 1.05, HW * 2, .13, '#a8987c', { collide: false, layer: 2, style: 13 });
    for (let z = z0; z < z0 + B; z += 1) this.box(xB(z + .5), z + .5, HW * 2, 1.05, .13, '#a8987c', { collide: false, layer: 2, style: 13 });

    // roof route along the north edge: a row of flat roofs that step up and down, a plank over the lane
    const gx = xB(z0 + 6), row = [];
    let h = 6.4;
    for (const [a, b] of [[x0 + 1, gx - HW], [gx + HW, x0 + B - 1]]) {
      let x = a;
      while (b - x > 2.5) {
        let w = this.range(5.5, 8.5); if (b - x - w < 3) w = b - x;
        h = Math.min(8.6, Math.max(5.8, h + this.pick([-.5, 0, .5, .5])));
        const col = this.pick(FACADE);
        this.walkBox(x + w / 2, z0 + 6, w, 10, h, col, { mapColor: '#8f6f5a', style: 2, party: 1 });
        this.box(x + w / 2, z0 + 1.1, w, .3, .5, '#5a4a3a', { y: h, collide: false, map: false });       // parapet
        if (this.rand() < .5) this.box(x + w / 2 + this.range(-1.5, 1.5), z0 + 2.5, .6, .6, 1.5, '#5e2f24', { y: h, collide: false, map: false });
        row.push({ x0: x, x1: x + w, h });
        x += w;
      }
    }
    const L = row.filter(r => r.x1 <= gx)[row.filter(r => r.x1 <= gx).length - 1], Rr = row.find(r => r.x0 >= gx);
    if (L && Rr) {
      const ph = Math.min(L.h, Rr.h);
      this.box(gx, z0 + 6, HW * 2 + .6, 1.3, .12, '#a9875a', { y: ph - .12, collide: false, map: false, style: 7 });
      this.surface(gx - HW - .3, gx + HW + .3, z0 + 5.35, z0 + 6.65, ph);
    }
    // roof garden at the east end, pigeon loft in the middle
    const last = row[row.length - 1];
    for (let k = 0; k < 3; k++) this.box(last.x0 + 1 + k * 1.8, z0 + 8, 1, 1, .5, '#5c7a3e', { y: last.h, collide: false, map: false });
    const mid = row[Math.floor(row.length / 3)];
    this.box((mid.x0 + mid.x1) / 2, z0 + 7, 2.2, 1.6, 1.6, '#e6dcc5', { y: mid.h, collide: false, map: false, style: 7 });
    // fire escape up to the first roof
    const first = row[0];
    this.walkBox(x0 + 2, z0 + 12, 2, 2, first.h, '#3a3f44', { mapColor: '#3a3f44' });
    this.stairs(x0 + 3, x0 + 3 + first.h / .6, z0 + 11, z0 + 13, 'x', first.h, 0, '#3a3f44');
    this.collider(x0 + 6, x0 + 3 + first.h / .6, z0 + 13, z0 + 13.15, 1.1);
    // Josh works from the second roof; the story points you to the foot of the fire escape
    const jr = row[1] || first;
    this.spots.roof = { x: (jr.x0 + jr.x1) / 2, z: z0 + 5, y: jr.h };
    this.spots.fireEscape = { x: x0 + 4 + first.h / .6, z: z0 + 12 };

    // pack houses into the rest of the block, keeping the lanes and the square clear
    const placed = [{ x0: x0, x1: x0 + B, z0: z0, z1: z0 + 14 }];
    const clear = (a, b, c, d) => {
      for (let x = a; x <= b; x += .5) { const z = zA(x); if (z + HW > c && z - HW < d) return false; }
      for (let z = c; z <= d; z += .5) { const x = xB(z); if (x + HW > a && x - HW < b) return false; }
      const nx = Math.max(a, Math.min(px, b)), nz = Math.max(c, Math.min(pz, d));
      return Math.hypot(nx - px, nz - pz) > 6;
    };
    for (let i = 0, n = 0; i < 900 && n < 46; i++) {
      const w = this.range(4.5, 8), d = this.range(5, 9);
      const a = this.range(x0 + .5, x0 + B - .5 - w), c = this.range(z0 + 14, z0 + B - .5 - d);
      const b = a + w, e = c + d;
      if (placed.some(p => a < p.x1 && b > p.x0 && c < p.z1 && e > p.z0) || !clear(a, b, c, e)) continue;
      placed.push({ x0: a, x1: b, z0: c, z1: e }); n++;
      const h = this.range(7, 13), col = this.pick(FACADE);
      this.box(a + w / 2, c + d / 2, w, d, h, col, { mapColor: '#8f6f5a', style: 2 });
      if (this.rand() < .55) this.box(a + w / 2, c + d / 2, w * .55, d, 2.4, col, { y: h, collide: false, map: false, style: 8 });
      else this.box(a + w / 2, c + d / 2, w + .2, d + .2, .3, '#4a3a30', { y: h, collide: false, map: false });
    }
    // little square where the lanes cross: a pump, a tree, a bench and loose bikes
    this.box(px, pz, 1, 1, 1.6, '#3a4a42');
    this.box(px, pz, .3, .3, 1, '#3a4a42', { y: 1.6, collide: false, map: false });
    this.tree(px + 3.2, pz - 2.6, 1);
    this.bikeSpots.push({ kind: 'loose', mix: 'dorp', x: px - 2.5, z: pz + 2, r: 3 });
    // lanterns along the lanes
    for (let x = x0 + 4; x < x0 + B; x += 7) this.box(x, zA(x) - HW + .15, .3, .3, .45, '#ffe2a0', { y: 3, collide: false, map: false });
    for (let z = z0 + 18; z < z0 + B; z += 7) this.box(xB(z) + HW - .15, z, .3, .3, .45, '#ffe2a0', { y: 3, collide: false, map: false });
  }

  // ---------- landmarks (see pois.js for what each type does in the game) ----------

  // Cinema Rex: neon front on a plaza full of bike racks. A 2.2 m passage runs straight through
  // the building to the street behind: you break the line of sight and BOA bikes don't fit.
  cinema(x0, z0) {
    const cx = x0 + B / 2, fz = z0 + 36, H = 15, pw = 2.2, wall = '#2e2630';
    this.box(cx, z0 + B / 2, B, B, .1, C.paving, { collide: false, layer: 1, style: 12 });
    const depth = fz - z0 - 2, mz = z0 + 2 + depth / 2;
    // west wing, with a fenced back yard cut out of its north-west corner (the e-bike stash, act 3)
    const KX = x0 + 15, KZ = z0 + 17, wx1 = cx - pw / 2;
    this.box((x0 + 2 + wx1) / 2, (KZ + fz) / 2, wx1 - x0 - 2, fz - KZ, H, wall, { mapColor: '#5a3a4a' });
    this.box((KX + wx1) / 2, (z0 + 2 + KZ) / 2, wx1 - KX, KZ - z0 - 2, H, wall, { mapColor: '#5a3a4a' });
    this.box((x0 + KX) / 2, (z0 + KZ) / 2, KX - x0, KZ - z0, .1, '#5f6266', { collide: false, layer: 2, style: 13 });
    const kf = '#4a5560', gx = x0 + 8, gw = 4;
    this.fence(x0 + .5, z0 + .5, gx - gw / 2, z0 + .5, 2.6, kf); this.fence(gx + gw / 2, z0 + .5, KX, z0 + .5, 2.6, kf);
    this.fence(x0 + .5, z0 + .5, x0 + .5, KZ, 2.6, kf);
    for (let k = 0; k < 4; k++) this.box(KX - 1.5, z0 + 4 + k * 3, .8, 2.2, 1.8, this.pick(['#8a9298', '#5a6168', '#2f6c8f']), { map: false });   // crates along the wall
    this.box(KX + .05, z0 + 9, .1, 1.2, .6, '#2b3034', { y: .2, collide: false, map: false });                                         // the service hatch Lars uses
    this.sign(gx, 3.1, z0 + .3, 3.2, .5, Math.PI, { kind: 'panel', text: 'PRIVÉ · GEEN TOEGANG', bg: '#f4f1ea', fg: '#b3261e', glow: false });
    this.spots.koer = { gate: this.collider(gx - gw / 2, gx + gw / 2, z0 + .35, z0 + .65, 2.6), x: gx, z: z0 + .5, w: gw,
      inside: { x: x0 + 8, z: z0 + 9 }, out: { x: gx, z: z0 - 2.5 }, hatch: { x: KX + .4, z: z0 + 9 } };
    this.box((cx + pw / 2 + x0 + B - 2) / 2, mz, x0 + B - 2 - cx - pw / 2, depth, H, wall, { mapColor: '#5a3a4a' });
    this.box(cx, mz, pw + .2, depth, H - 4.2, wall, { y: 4.2, collide: false, map: false });
    this.box(cx, mz, pw, depth + 1, .12, '#6e2a2a', { collide: false, layer: 2, style: 13, mapColor: '#7a5a50' });
    for (let z = z0 + 5; z < fz; z += 5) this.box(cx, z, .9, .3, .08, '#fff2c0', { y: 4.05, collide: false, map: false, style: 14 });
    this.ceiling(cx - pw / 2 - .1, cx + pw / 2 + .1, z0 + 2, fz, 4.2);
    // facade: glass foyer, marquee canopy with a bulb strip, the neon name, film posters
    this.box(cx - 10, fz + .15, 16, .3, 3.6, '#3a4a55', { style: 3, map: false });
    this.box(cx + 10, fz + .15, 16, .3, 3.6, '#3a4a55', { style: 3, map: false });
    this.box(cx, fz + 2.2, 34, 4.4, .45, '#1a1418', { y: 4.2, collide: false, map: false });
    this.box(cx, fz + 4.35, 34, .12, .3, '#ffd27a', { y: 4.2, collide: false, map: false, style: 14 });
    for (const s of [-1, 1]) this.box(cx + s * 16.9, fz + 2.2, .12, 4.4, .3, '#ffd27a', { y: 4.2, collide: false, map: false, style: 14 });
    this.sign(cx, 8.8, fz + .05, 22, 4.2, 0, { kind: 'neon', text: 'CINEMA REX', fg: '#ff4fa8' });
    this.sign(cx, 4.45, fz + 4.42, 17, .6, 0, { kind: 'panel', text: 'VANDAAG  13:00 · 15:30 · 18:00 · 20:30 · 23:00', bg: '#111111', fg: '#ffd27a', glow: false });
    const films = [['REGEN OVER DE STAD', '#1d3a5a'], ['DE LAATSTE ACCU', '#7a231b'], ['BOA 3: TERUG', '#2f4f3e'], ['FATBIKE FURY', '#5a2a6a']];
    [-14, -10.5, 10.5, 14].forEach((ox, i) => this.sign(cx + ox, 1.9, fz + .32, 1.7, 2.5, 0, { kind: 'poster', text: films[i][0], bg: films[i][1], fg: '#ffffff', glow: false }));
    this.box(x0 + 3, fz + .9, .2, 1.6, .2, '#2b3034', { y: 12.4, collide: false, map: false });
    this.sign(x0 + 3, 9, fz + 1.2, 1.6, 6.5, Math.PI / 2, { kind: 'vertical', text: 'REX', fg: '#ffd27a', double: true, back: true });
    this.box(cx + 6.6, mz, B - 16.8, depth + .4, .6, '#241c24', { y: H, collide: false, map: false });
    this.box((x0 + 1.8 + KX) / 2, (KZ + fz + .2) / 2, KX - x0 - 1.8, fz + .2 - KZ, .6, '#241c24', { y: H, collide: false, map: false });
    for (let k = 0; k < 3; k++) this.box(x0 + 22 + k * 12, mz - 4, 2.4, 2.4, 1.6, '#8a9298', { y: H, collide: false, map: false });
    // plaza: benches, two long rows of bike racks with a walkway down the middle
    for (const z of [z0 + 44, z0 + 48.5]) for (const [a, b] of [[x0 + 3, cx - 6], [cx + 6, x0 + B - 3]]) {
      this.box((a + b) / 2, z, b - a, .3, .9, '#7d8a90', { mapColor: '#5f6a70', layer: 3 });
      this.bikeSpots.push({ kind: 'rack', mix: 'cinema', pool: 'cinema', x1: a, x2: b, z });
    }
    this.bench(x0 + 8, fz + 5, 0); this.bench(x0 + B - 8, fz + 5, 0);
    this.lamp(cx - 6.5, fz + 7, 0); this.lamp(cx + 6.5, fz + 7, 0);
    this.poi({ id: 'cinema-hal', type: 'cinema', name: 'Cinema Rex · zij-uitgang', marker: false, x: cx, z: mz,
      minX: cx - pw / 2 - .3, maxX: cx + pw / 2 + .3, minZ: z0 + 1, maxZ: fz, echo: .5 });
    this.poi({ id: 'cinema', type: 'cinema', name: 'Cinema Rex', x: cx, z: fz + 6, minX: x0 - 1, maxX: x0 + B + 1, minZ: z0 - 1, maxZ: z0 + B + 1,
      doors: [{ x: cx - 6, z: fz + .9 }, { x: cx + 6, z: fz + .9 }],
      area: { minX: x0 + 5, maxX: x0 + B - 5, minZ: fz + 1.4, maxZ: fz + 6.5 },
      exits: [{ x: cx, z: z0 + B + 1.1 }, { x: x0 - 1.1, z: fz + 4 }, { x: x0 + B + 1.1, z: fz + 4 }] });
  }

  // Winkelpassage De Kroon: a covered shopping arcade with a dog-leg through the block,
  // a supermarket with bikes and bakfietsen out front, and the fietsenmaker with an alarm and CCTV.
  passage(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v;
    this.box(X(B / 2), Z(B / 2), B, B, .1, '#bfae92', { collide: false, layer: 1, style: 13 });
    for (const [a, b, c, d] of [[0, 30, 18, 22], [26, 30, 18, 34], [26, 54, 30, 34]]) {
      const alongX = b - a > d - c;
      this.box(X((a + b) / 2), Z((c + d) / 2), b - a, d - c, .12, '#a8987c', { collide: false, layer: 2, style: 13, mapColor: '#c9b48a' });
      this.box(X((a + b) / 2), Z((c + d) / 2), b - a, d - c, .12, '#6f8796', { y: 6.2, collide: false, map: false });       // glass roof
      for (let t = (alongX ? a : c) + 1.5; t < (alongX ? b : d); t += 3)
        this.box(alongX ? X(t) : X((a + b) / 2), alongX ? Z((c + d) / 2) : Z(t), alongX ? .15 : b - a, alongX ? d - c : .15, .3, '#2b3034', { y: 6, collide: false, map: false });
      for (let t = (alongX ? a : c) + 3; t < (alongX ? b : d) - 1; t += 6) {
        const lx = alongX ? X(t) : X((a + b) / 2), lz = alongX ? Z((c + d) / 2) : Z(t);
        this.box(lx, lz, .03, .03, 1.4, '#222', { y: 4.8, collide: false, map: false });
        this.box(lx, lz, .4, .4, .5, '#ffe2a0', { y: 4.3, collide: false, map: false, style: 14 });
      }
      this.ceiling(X(a), X(b), Z(c), Z(d), 6.2);
    }
    // shops: [x0, x1, z0, z1, height, colour, signs]; a sign sits on face n/s/e/w at offset u along it
    const shops = [
      [.5, 23.5, 5, 17.5, 7.5, '#d9d4c7', [['n', 'SUPER DEKKER', '#e3b11c', '#1d3a5a', 11.5, 10], ['s', 'SUPER DEKKER', '#e3b11c', '#1d3a5a', 12, 7]]],
      [24.5, 39.5, .5, 17.5, 10, '#2b3a5a', [['s', 'TEL-O-FOON', '#2fb3ff', '#ffffff', 27.6, 4.2], ['n', 'TEL-O-FOON · reparatie', '#2fb3ff', '#ffffff', 32, 9]], 'telefoon'],
      [40, 50, .5, 17.5, 8, '#2f4f3e', [['e', 'FIETSENMAKER JAN', '#ffc917', '#2b3a5a', 9, 8], ['n', 'E-BIKES', '#ffc917', '#2b3a5a', 45, 5]], 'fiets'],
      [30.5, 53.5, 18.5, 29.5, 11, '#e6dcc5', [['s', 'MODE LOTTE', '#ff3fa4', '#ffffff', 42, 9], ['w', 'SALE −50%', '#ffffff', '#b3261e', 24, 4.5]]],
      [.5, 12.5, 22.5, 53.5, 10, '#7a2e2a', [['n', 'DÖNER ISTANBUL', '#c0392b', '#ffffff', 6.5, 9]]],
      [13, 25.5, 22.5, 53.5, 12, '#c79a4a', [['n', 'KAPSALON ALI', '#1c1c1c', '#ffd27a', 19.2, 9.5], ['e', 'BARBER', '#1c1c1c', '#ffffff', 28, 4]]],
      [26, 39.5, 34.5, 53.5, 9, '#d8c7a1', [['n', 'BAKKER BART', '#c79a4a', '#3a2a1a', 32.7, 9]]],
      [40, 53.5, 34.5, 53.5, 11, '#9c5a3c', [['n', "SNACKBAR 'T HOEKJE", '#ffc917', '#b3261e', 46.7, 10]]],
    ];
    for (const [a, b, c, d, h, col, signs, shop] of shops) {
      // Tel-O-Foon (door on the passage) and Jan (door on the street) are shops you walk into
      if (shop === 'telefoon') this.walkInShop('telefoon', 'telefoon', X(a), X(b), Z(d), Z(c), 1, h, X(27.6), col, '#e9e4da');
      else if (shop === 'fiets') this.walkInShop('fiets', 'fiets', X(a), X(b), Z(c), Z(d), -1, h, X(45), col, '#b9b2a4');
      else {
        this.box(X((a + b) / 2), Z((c + d) / 2), b - a, d - c, h, col, { mapColor: '#8f6f5a', style: 2 });
        this.box(X((a + b) / 2), Z((c + d) / 2), b - a + .3, d - c + .3, .35, '#4a3a30', { y: h, collide: false, map: false });
      }
      for (const [face, text, bg, fg, u, w] of signs) {
        const rot = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }[face];
        const [sx, sz] = face === 'n' ? [X(u), Z(c) - .06] : face === 's' ? [X(u), Z(d) + .06] : face === 'e' ? [X(b) + .06, Z(u)] : [X(a) - .06, Z(u)];
        this.sign(sx, 3.75, sz, w, .85, rot, { kind: 'panel', text, bg, fg });
        const out = 1.1, ax = Math.sin(rot) * out / 2, az = Math.cos(rot) * out / 2, along = face === 'n' || face === 's';
        this.box(sx + ax, sz + az, along ? w : out, along ? out : w, .1, bg, { y: 3.05, collide: false, map: false });   // awning
      }
    }
    // supermarket forecourt: loose bikes, two bakfietsen, a row of trolleys
    this.bikeSpots.push({ kind: 'loose', mix: 'dorp', x: X(9), z: Z(2.4), r: 3.2 });
    for (const bx of [X(17), X(20.5)]) {
      this.box(bx, Z(1.7), .9, .8, .65, '#8a6d4b', { y: .4, style: 7, map: false });
      this.box(bx, Z(2.9), .08, 1.6, .08, '#1c1c1c', { y: .55, collide: false, map: false });
      for (const wz of [Z(1.4), Z(3.4)]) this.box(bx, wz, .08, .62, .62, '#1c1c1c', { collide: false, map: false });
      this.box(bx, Z(3.5), .5, .08, .08, '#1c1c1c', { y: 1.05, collide: false, map: false });
    }
    for (let k = 0; k < 4; k++) this.box(X(2.6), Z(1.2 + k * .55), .6, .5, .9, '#9aa0a6', { collide: k === 0, map: false });
    // the fietsenmaker's rack: expensive e-bikes and fatbikes, alarmed, under a camera
    this.box(X(51.6), Z(9), .3, 14, .9, '#7d8a90', { mapColor: '#5f6a70', layer: 3 });
    this.bikeSpots.push({ kind: 'rack', alongZ: true, mix: 'shop', alarm: true, x: X(51.6), z1: Z(2), z2: Z(16) });
    this.camSpots.push({ x: X(50.4), z: Z(.9), base: Math.PI * .12 });
    // (the counters of Jan and Tel-O-Foon are inside their shops, see walkInShop)
    this.sign(X(-.05), 6.9, Z(20), 3.8, 1, -Math.PI / 2, { kind: 'panel', text: 'PASSAGE DE KROON', bg: '#2b3a5a', fg: '#ffd27a', back: true });
    this.poi({ id: 'telefoon', type: 'phoneshop', name: 'Tel-O-Foon', x: X(27.6), z: Z(19.6), minX: X(24.6), maxX: X(30.6), minZ: Z(17.5), maxZ: Z(21.8) });
    this.poi({ id: 'bikeshop', type: 'bikeshop', name: 'Fietsenmaker Jan', x: X(50), z: Z(9), minX: X(39.5), maxX: X(B) + 2, minZ: Z(-1.5), maxZ: Z(18) });
    this.poi({ id: 'shops', type: 'shops', name: 'Passage De Kroon', x: X(27), z: Z(24), minX: X(-1), maxX: X(B + 1), minZ: Z(-1.5), maxZ: Z(B + 1),
      area: { minX: X(2), maxX: X(28.5), minZ: Z(18.7), maxZ: Z(21.3) }, exits: [{ x: X(-1.1), z: Z(20) }, { x: X(B + 1.1), z: Z(32) }] });
  }

  // Park with a pond, a footbridge, terraced hills, hedges and bushes that block the BOAs' view.
  // Only the north gate is wide enough for BOA bikes; the other gaps are 1.8 m.
  park(x0, z0) {
    const cx = x0 + B / 2, X = v => x0 + v, Z = v => z0 + v;
    this.box(cx, Z(B / 2), B, B, .08, '#6a8c48', { collide: false, layer: 1, mapColor: '#6f9150' });
    const pathX = z => cx - 10 + 3.5 * Math.sin((z - z0) / B * Math.PI * 2);
    const px = X(34), pz = Z(30), rx = 11, rz = 7.5;
    this.spots.pond = { x: px - rx - 2.2, z: pz - 2 };                  // Mylo's bench by the water
    // paths: the winding main path, a branch to the footbridge, a cross path east-west
    const strip = (x, z, w, d) => this.box(x, z, w, d, .11, '#c2b293', { collide: false, layer: 2, style: 13, mapColor: '#cdbb98' });
    for (let z = z0; z < z0 + B; z += 1) strip(pathX(z + .5), z + .5, 2.6, 1.05);
    strip((pathX(Z(21.5)) + px) / 2, Z(21.5), px - pathX(Z(21.5)), 1.8);
    strip((px + X(B)) / 2, Z(40), X(B) - px, 1.8);
    strip(px, Z(39), 1.6, 2.4);
    strip((X(0) + pathX(Z(40))) / 2, Z(40), pathX(Z(40)) - X(0), 1.8);
    // perimeter hedge with gates
    const gn = pathX(z0);
    this.hedgeLine(X(.5), Z(.6), gn - 3, Z(.6)); this.hedgeLine(gn + 3, Z(.6), X(B - .5), Z(.6));
    this.hedgeLine(X(.5), Z(B - .6), gn - .9, Z(B - .6)); this.hedgeLine(gn + .9, Z(B - .6), X(B - .5), Z(B - .6));
    this.hedgeLine(X(.6), Z(1), X(.6), Z(39)); this.hedgeLine(X(.6), Z(41), X(.6), Z(B - 1));
    this.hedgeLine(X(B - .6), Z(1), X(B - .6), Z(39)); this.hedgeLine(X(B - .6), Z(41), X(B - .6), Z(B - 1));
    for (const s of [-1, 1]) this.box(gn + s * 2.7, Z(.3), .14, .14, 3.4, '#2b3034', { map: false });
    this.sign(gn, 3.1, Z(.2), 5, .9, Math.PI, { kind: 'panel', text: 'DORPSPARK', bg: '#2f4f3e', fg: '#f4f1ea', double: true });
    // pond: water rows with colliders that leave a strip for the footbridge
    for (let zz = -rz + .5; zz < rz; zz += 1) {
      const hw = rx * Math.sqrt(1 - (zz / rz) ** 2), z = pz + zz;
      this.box(px, z, hw * 2, 1.02, .05, C.water, { collide: false, layer: 2, style: 9 });
      this.water(px - hw, px - .8, z - .5, z + .5); this.water(px + .8, px + hw, z - .5, z + .5);
      for (const s of [-1, 1]) this.box(px + s * (hw + .2), z, .45, 1.02, .22, '#8f877c', { collide: false, map: false });
    }
    this.box(px, pz, 1.7, rz * 2 + 1.5, .2, '#8a6d4b', { collide: false, layer: 3, mapColor: '#8a6d4b', style: 7 });
    for (const s of [-1, 1]) {
      this.box(px + s * .85, pz, .06, rz * 2 + 1, .06, '#4a3a2c', { y: .95, collide: false, map: false });
      for (let k = -rz; k <= rz; k += 1.5) this.box(px + s * .85, pz + k, .07, .07, .95, '#4a3a2c', { collide: false, map: false });
      this.collider(px + s * .85 - .05, px + s * .85 + .05, pz - rz + .3, pz + rz - .3, 1);
    }
    this.box(px + 5, pz + 1, .18, .18, 2.2, '#dfe8ee', { collide: false, map: false });              // fountain jet
    for (const [dx, dz] of [[-6, -2], [-4.5, 3], [6, -3.5]]) this.box(px + dx, pz + dz, .3, .45, .25, this.pick(['#f4f1ea', '#6b5038']), { collide: false, map: false });  // ducks
    // terraced hills (each terrace is one step up) and a wooden viewing platform with steps
    const hill = (hx, hz, layers) => layers.forEach(([w, d, h], i) => this.walkBox(hx, hz, w, d, h, ['#6f9150', '#76985a', '#7da060', '#86a868'][i], { mapColor: '#7a9a5a', layer: 3 }));
    hill(X(11.5), Z(14), [[13, 11, .6], [10, 8, 1.2], [7, 5.5, 1.8], [4, 3.2, 2.4]]);
    hill(X(44), Z(46), [[9, 7, .6], [6, 4.5, 1.2]]);
    this.box(X(44), Z(46), .8, 3, .1, '#d94f8a', { y: 1.2, collide: false, map: false });         // slide on the small hill
    this.box(X(11.5), Z(14), .3, .3, 1.2, '#4a3a2c', { y: 2.4, collide: false, map: false });      // viewpoint post
    this.walkBox(X(48), Z(22), 4, 4, 1.5, '#8a6d4b', { style: 7, mapColor: '#8a6d4b' });
    this.stairs(X(44), X(46), Z(21), Z(23), 'x', 0, 1.5, '#8a6d4b');
    this.rail(X(46), Z(24), X(50), Z(24), 1.5, '#4a3a2c'); this.rail(X(50), Z(20), X(50), Z(24), 1.5, '#4a3a2c');
    // bushes and trees wherever there is room
    const ok = (x, z, r) => {
      if (x < X(2.5) || x > X(B - 2.5) || z < Z(2.5) || z > Z(B - 2.5)) return false;
      if (Math.abs(x - pathX(z)) < 2.2 + r) return false;
      if (((x - px) / (rx + 1.8 + r)) ** 2 + ((z - pz) / (rz + 1.8 + r)) ** 2 < 1) return false;
      if (x > X(4) - r && x < X(19) + r && z > Z(8) - r && z < Z(20) + r) return false;
      if (x > X(38.5) - r && x < X(49.5) + r && z > Z(42) - r && z < Z(50) + r) return false;
      if (x > X(42.5) - r && x < X(51) + r && z > Z(19) - r && z < Z(25) + r) return false;
      if (Math.abs(z - Z(40)) < 1.6 + r || (Math.abs(z - Z(21.5)) < 1.6 + r && x < px + 1)) return false;
      if (x > cx + 1 && x < cx + 9 && z > Z(B - 6)) return false;
      return true;
    };
    for (let i = 0, n = 0; i < 500 && n < 26; i++) {
      const w = this.range(1.6, 3.2), d = this.range(1.2, 2.6), x = this.range(X(2), X(B - 2)), z = this.range(Z(2), Z(B - 2));
      if (!ok(x, z, Math.max(w, d) / 2)) continue;
      this.hedge(x, z, w, d, this.range(1.35, 2.1)); n++;
    }
    for (let i = 0, n = 0; i < 400 && n < 18; i++) {
      const x = this.range(X(2), X(B - 2)), z = this.range(Z(2), Z(B - 2));
      if (!ok(x, z, 1.2) || this.blocked(x, .5, z)) continue;
      this.tree(x, z, this.range(.9, 1.4)); n++;
    }
    for (const z of [Z(9), Z(30), Z(47)]) this.bench(pathX(z) + 2.1, z, 1);
    for (let z = Z(6); z < Z(B); z += 13) this.lamp(pathX(z) - 1.8, z, Math.PI / 2);
    // ice cream kiosk, and the lock keeper's hut by the Oude Sluis
    this.box(X(6), Z(47), 3, 2.4, 2.6, '#f4f1ea', { style: 2 });
    this.box(X(6), Z(45.4), 3.4, 1, .1, '#ff8fb1', { y: 2.4, collide: false, map: false });
    this.sign(X(6), 3.1, Z(45.75), 2, .6, Math.PI, { kind: 'panel', text: 'IJS', bg: '#ff8fb1', fg: '#ffffff' });
    this.box(cx + 5, Z(B - 2.8), 3.2, 2.6, 2.8, '#8e3b2e', { style: 1, party: 1 });
    this.roofs.push({ x: cx + 5, y: 2.8, z: Z(B - 2.8), w: 3.4, h: 1.4, d: 2.9, color: '#3a3d42' });
    this.sign(cx + 5, 2.2, Z(B - 1.45), 2.4, .5, 0, { kind: 'panel', text: 'SLUIS · 1887', bg: '#f4f1ea', fg: '#2b3a5a', glow: false });
    this.poi({ id: 'park', type: 'park', name: 'Het Dorpspark', x: px - 6, z: pz, minX: X(-1), maxX: X(B + 1), minZ: Z(-1), maxZ: Z(B + 1) });
  }

  // Fietsenstalling Centraal: the covered bike parking behind the station, closed in. Dark inside,
  // pillars and racks to hide behind, an echo; stairs up the outside to the roof deck.
  stalling(x0, z0, cx, cz) {
    const lo = x0 + 2, hi = x0 + B - 2, top = 5.4, W = '#5d6670';
    const wallX = (z, gap) => {
      const parts = gap ? [[lo, gap[0]], [gap[1], hi]] : [[lo, hi]];
      for (const [a, b] of parts) this.walkBox((a + b) / 2, z, b - a, .4, 5, W, { mapColor: '#3a4048', style: 4 });
    };
    const wallZ = (x, gap) => {
      const parts = gap ? [[z0 + 2, gap[0]], [gap[1], z0 + B - 2]] : [[z0 + 2, z0 + B - 2]];
      for (const [a, b] of parts) this.walkBox(x, (a + b) / 2, .4, b - a, 5, W, { mapColor: '#3a4048', style: 4 });
    };
    wallX(z0 + 2, [cx - 3.5, cx + 3.5]); wallX(z0 + B - 2, [cx - 3.5, cx + 3.5]);
    wallZ(lo, null); wallZ(hi, [cz - 1.1, cz + 1.1]);
    this.surface(lo, hi, z0 + 2, z0 + B - 2, top);
    this.ceiling(lo, hi, z0 + 2, z0 + B - 2, 5);
    for (let z = cz - 20; z <= cz + 20; z += 8) this.box(cx, z, 3, .25, .1, '#e8f0ff', { y: 4.85, collide: false, map: false, style: 14 });
    for (const x of [cx - 13, cx + 13]) this.box(x, cz, .25, 3, .1, '#e8f0ff', { y: 4.85, collide: false, map: false, style: 14 });
    this.stairs(x0 + .15, x0 + 1.75, z0 + 6, z0 + 30, 'z', 0, top, '#6e6a62');
    this.rail(lo, z0 + 2, hi, z0 + 2, top); this.rail(lo, z0 + B - 2, hi, z0 + B - 2, top); this.rail(hi, z0 + 2, hi, z0 + B - 2, top);
    this.sign(cx, 5.2, z0 + 1.75, 9, .8, Math.PI, { kind: 'panel', text: 'P  FIETSENSTALLING CENTRAAL', bg: '#003082', fg: '#ffffff' });
    this.sign(cx, 5.2, z0 + B - 1.75, 9, .8, 0, { kind: 'panel', text: 'P  FIETSENSTALLING CENTRAAL', bg: '#003082', fg: '#ffffff' });
    this.poi({ id: 'garage', type: 'garage', name: 'Fietsenstalling Centraal', x: cx, z: cz, minX: lo - 2, maxX: hi + .4, minZ: z0 + 1.6, maxZ: z0 + B - 1.6, maxY: 4 });
  }

  // De Loods: an abandoned shed (walls with holes, half a roof) next to a maze of stacked containers.
  // Corridors are 3.75 m: BOAs get in, but slowly and without a view. Right next door to the heler.
  loods(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(B / 2), cz = Z(B / 2), H = 9;
    this.box(cx, cz, B, B, .08, C.gravel, { collide: false, layer: 1 });
    const wall = (a, b, c, d) => {
      const alongX = b - a > d - c;
      this.box(X((a + b) / 2), Z((c + d) / 2), alongX ? b - a : .5, alongX ? .5 : d - c, H, '#6e7d6a', { mapColor: '#5f6870', style: 4 });
    };
    wall(2, 8, 2, 2); wall(10.2, 24, 2, 2);          // north, 2.2 m gap
    wall(2, 2, 2, 14); wall(2, 2, 16.2, 30);         // west, 2.2 m gap
    wall(24, 24, 2, 12); wall(24, 24, 18, 30);       // east: the roller door is gone
    wall(2, 15, 30, 30); wall(19, 24, 30, 30);       // south: a hole
    this.box(X(13), Z(9), 22.4, 14.4, .3, '#4a525a', { y: H, collide: false, map: false });
    for (let z = 18; z < 30; z += 3) this.box(X(13), Z(z), 22, .25, .4, '#3a3f44', { y: H - .4, collide: false, map: false });
    this.ceiling(X(2.3), X(23.7), Z(2.3), Z(16), H - .1);
    this.box(X(9), Z(22), 4, 3, .1, '#4a525a', { collide: false, map: false });                         // fallen roof sheet
    this.box(X(16), Z(23), 2, 4.5, 1.2, '#1d1a18', { mapColor: '#1d1a18' });                            // burnt-out car
    this.box(X(16), Z(23.3), 1.8, 2.2, .6, '#0e0c0b', { y: 1.2, collide: false, map: false });
    this.box(X(6), Z(8), 2, 1.2, .3, '#8a7f73', { collide: false, map: false });                        // mattress
    this.box(X(20), Z(6), 1.8, .8, .8, '#5a4a6a', { map: false });                                       // sofa
    for (let k = 0; k < 6; k++) this.box(X(this.range(4, 22)), Z(this.range(4, 28)), .6, .6, .9, this.pick(['#2f6c8f', '#b5452f', '#1c1c1c', '#3c7a4d']), { map: false });
    for (let k = 0; k < 5; k++) this.box(X(2.3), Z(this.range(3, 28)), .04, this.range(1.5, 3), this.range(.8, 1.8), this.pick(TAGS), { y: .5, collide: false, map: false });
    for (let k = 0; k < 4; k++) this.box(X(this.range(4, 22)), Z(29.7), this.range(1.5, 3), .04, this.range(.8, 1.8), this.pick(TAGS), { y: .5, collide: false, map: false });
    this.box(X(12), Z(8), .5, .5, .4, '#ffb46a', { y: 6, collide: false, map: false, style: 14 });
    this.sign(X(6), 2.8, Z(1.7), 3.4, 1, Math.PI, { kind: 'panel', text: 'VERBODEN TOEGANG', bg: '#f4f1ea', fg: '#b3261e', glow: false });
    this.fence(X(.5), Z(.5), X(7), Z(.5), 2.2, '#8b9298'); this.fence(X(11), Z(.5), X(25), Z(.5), 2.2, '#8b9298');

    // container maze on a 4 x 8 grid (recursive backtracker + a few extra openings for loops)
    const mx0 = X(27), mz0 = Z(2), cs = 6.25, cols = 4, rows = 8, T = 2.5;
    const key = (c, r, c2, r2) => (c < c2 || (c === c2 && r < r2)) ? `${c},${r},${c2},${r2}` : `${c2},${r2},${c},${r}`;
    const seen = new Set(['0,0']), open = new Set(), stack = [[0, 0]];
    while (stack.length) {
      const [c, r] = stack[stack.length - 1];
      const nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(a + ',' + b));
      if (!nb.length) { stack.pop(); continue; }
      const [a, b] = nb[Math.floor(this.rand() * nb.length)];
      open.add(key(c, r, a, b)); seen.add(a + ',' + b); stack.push([a, b]);
    }
    for (let k = 0; k < 4; k++) { const c = Math.floor(this.rand() * (cols - 1)), r = Math.floor(this.rand() * rows); open.add(key(c, r, c + 1, r)); }
    const stackAt = (x, z, w, d) => {
      const n = 2 + (this.rand() < .45 ? 1 : 0);
      for (let k = 0; k < n; k++) this.box(x, z, w, d, 2.6, this.pick(CONTAINER), { y: k * 2.6, collide: false, map: k === 0, layer: 3, style: 6 });
      this.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, n * 2.6);
    };
    for (let c = 0; c <= cols; c++) for (let r = 0; r < rows; r++) {
      const isOpen = c > 0 && c < cols ? open.has(key(c - 1, r, c, r)) : c === 0 ? (r === 2 || r === 6) : (r === 1 || r === 5);
      if (!isOpen) stackAt(mx0 + c * cs, mz0 + (r + .5) * cs, T, cs - T);
    }
    for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
      const isOpen = r > 0 && r < rows ? open.has(key(c, r - 1, c, r)) : r === 0 ? c === 2 : c === 1;
      if (!isOpen) stackAt(mx0 + (c + .5) * cs, mz0 + r * cs, cs - T, T);
    }
    for (let c = 0; c <= cols; c++) for (let r = 0; r <= rows; r++) stackAt(mx0 + c * cs, mz0 + r * cs, T, T);
    // the yard south of the shed: a few loose stacks and drums
    for (const [sx, sz] of [[7, 38], [15, 44], [8, 49], [20, 36]]) stackAt(X(sx), Z(sz), 2.5, 6);
    for (let k = 0; k < 6; k++) this.box(X(this.range(3, 24)), Z(this.range(33, 52)), .6, .6, .9, this.pick(['#2f6c8f', '#b5452f', '#3c7a4d']), { map: false });
    this.poi({ id: 'maze', type: 'maze', name: 'De Loods & containerdoolhof', x: X(39), z: cz, minX: X(-1), maxX: X(B + 1), minZ: Z(-1), maxZ: Z(B + 1) });
  }

  // Lunapark De Draaikolk: a permanent fair on the edge of the harbour. The gate is on the north
  // street; a straight path runs south between the rides. The rides move (buildRides / animate).
  lunapark(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(B / 2), cz = Z(B / 2);
    this.box(cx, cz, B, B, .1, '#8c8273', { collide: false, layer: 1, style: 13 });
    this.box(X(27), cz, 10, B - 2, .12, '#b0a084', { collide: false, layer: 2, style: 13 });          // main path
    const fc = '#c0392b';
    this.fence(X(.5), Z(.5), X(23), Z(.5), 2, fc); this.fence(X(31), Z(.5), X(B - .5), Z(.5), 2, fc);
    this.fence(X(.5), Z(.5), X(.5), Z(B - .5), 2, fc); this.fence(X(B - .5), Z(.5), X(B - .5), Z(B - .5), 2, fc);
    this.fence(X(.5), Z(B - .5), X(B - .5), Z(B - .5), 2, fc);
    // entrance arch with a neon name
    for (const gx of [22.6, 31.4]) this.box(X(gx), Z(.5), .7, .7, 6.4, '#f4f1ea', { mapColor: '#d94f8a' });
    this.box(X(27), Z(.5), 9.5, .6, .7, '#d94f8a', { y: 5.7, collide: false, map: false });
    this.sign(X(27), 6.95, Z(.1), 8, 1.5, Math.PI, { kind: 'neon', text: 'LUNAPARK', fg: '#ff3fa4', double: true, back: true });
    this.box(X(34), Z(2.6), 2.2, 2, 2.5, '#2b3a5a', { mapColor: '#d94f8a' });                           // ticket booth
    this.sign(X(34), 2.9, Z(1.55), 2, .5, Math.PI, { kind: 'panel', text: 'KASSA', bg: '#ffc917', fg: '#1c1c1c' });
    this.bikeSpots.push({ kind: 'rack', mix: 'cinema', x1: X(12), x2: X(21), z: Z(1.4) });

    // reuzenrad: two A-frames and a platform (the wheel itself is built in buildRides)
    const wx = X(11), wz = Z(15);
    this.box(wx, wz, 5, 4, .4, '#5a6168', { mapColor: '#d94f8a', layer: 3 });
    for (const sx of [-2.4, 2.4]) for (const sz of [-4.2, 4.2]) this.collider(wx + sx - .3, wx + sx + .3, wz + sz - .3, wz + sz + .3, 4);
    this.box(wx + 3.2, wz, 1.6, 2.4, 2.4, '#e6dcc5', { mapColor: '#8f6f5a' });                          // operator's hut
    // draaimolen
    this.collider(X(43) - 4.6, X(43) + 4.6, Z(13) - 4.6, Z(13) + 4.6, 2.4);
    this.mapRects.push({ x: X(43), z: Z(13), w: 11, d: 11, color: '#d94f8a', layer: 3 });
    // zweefmolen: only the tower blocks
    this.collider(X(11) - .9, X(11) + .9, Z(41) - .9, Z(41) + .9, 10);
    this.mapRects.push({ x: X(11), z: Z(41), w: 3, d: 3, color: '#d94f8a', layer: 3 });
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; this.box(X(11) + Math.sin(a) * 7.5, Z(41) + Math.cos(a) * 7.5, .6, .6, 1.1, '#f4f1ea', { map: false }); }
    // botsauto's: open hall with a roof
    const hx = X(43), hz = Z(40);
    this.box(hx, hz, 16, 13, .15, '#2b2e33', { collide: false, layer: 2, mapColor: '#3a3d42' });
    for (const sx of [-8, 8]) for (const sz of [-6.5, 6.5]) this.box(hx + sx, hz + sz, .35, .35, 4.6, '#f4f1ea', { map: false });
    this.box(hx, hz, 17, 14, .45, '#d94f8a', { y: 4.6, collide: false, map: false });
    for (let k = 0; k < 17; k++) this.box(hx - 8 + k, hz - 7.05, 1, .05, .4, k % 2 ? '#ffc917' : '#f4f1ea', { y: 4.25, collide: false, map: false });
    this.ceiling(hx - 8.5, hx + 8.5, hz - 7, hz + 7, 4.6);
    for (const [a, b, c, d] of [[-8, 8, 6.5, 6.5], [8, 8, -6.5, 6.5], [-8, -2, -6.5, -6.5], [2, 8, -6.5, -6.5], [-8, -8, -6.5, -2], [-8, -8, 2, 6.5]])
      this.box(hx + (a + b) / 2, hz + (c + d) / 2, Math.max(.3, b - a), Math.max(.3, d - c), .6, '#ffc917', { map: false });
    this.sign(hx, 5.5, hz - 7.1, 6, 1, Math.PI, { kind: 'neon', text: 'BOTSAUTO\'S', fg: '#2fb3ff' });
    // kraampjes along the path
    for (const [sx, sz, face, text, bg, fg] of [
      [19.5, 22, 1, 'OLIEBOLLEN', '#f4f1ea', '#b3261e'], [19.5, 29, 1, 'SUIKERSPIN', '#ff8fb1', '#ffffff'],
      [34.5, 23, -1, 'SCHIETTENT', '#1c1c1c', '#ffc917'], [34.5, 29, -1, 'GRIJPKRAAN', '#2fb3ff', '#ffffff']]) {
      const x = X(sx), z = Z(sz), fx = x + face * 1.55, rot = face * Math.PI / 2;
      this.box(x, z, 3, 4, 2.6, '#e6dcc5', { mapColor: '#c98f2a' });
      for (let j = 0; j < 4; j++) this.box(x + face * .3, z - 1.65 + j * 1.1, 3.6, 1.1, .15, j % 2 ? '#f4f1ea' : bg === '#f4f1ea' ? '#b3261e' : bg, { y: 2.75, collide: false, map: false });
      this.box(fx, z, .1, 3.2, 1.2, '#d9c89a', { y: 1, collide: false, map: false, style: 14 });
      this.sign(fx + face * .05, 3.35, z, 3.4, .7, rot, { kind: 'panel', text, bg, fg });
    }
    for (const bz of [36, 44]) { this.bench(X(23.2), Z(bz), 1); this.bench(X(30.8), Z(bz), 1); }
    this.bin(X(23), Z(33)); this.bin(X(31), Z(19));
    // strings of bulbs across the path
    for (let sz = 6; sz < 52; sz += 9) {
      for (const px of [22.2, 31.8]) this.box(X(px), Z(sz), .14, .14, 4.4, '#2b3034', { map: false });
      for (let k = 0; k <= 10; k++) {
        const bx = X(22.2 + k * .96), sag = 4.3 - Math.sin(k / 10 * Math.PI) * .5, c = POSTER[(k + sz) % POSTER.length];
        this.box(bx, Z(sz), .14, .14, .14, c, { y: sag, collide: false, map: false, style: 14 });
        if (k % 2 === 0) this.glows.push({ x: bx, y: sag, z: Z(sz), c });
      }
    }
    this.rideSpecs = { wheel: { x: wx, z: wz }, carousel: { x: X(43), z: Z(13) }, swing: { x: X(11), z: Z(41) }, bumper: { x: hx, z: hz } };
    this.poi({ id: 'pretpark', type: 'pretpark', name: 'Lunapark De Draaikolk', x: X(27), z: cz, minX: X(-1), maxX: X(B + 1), minZ: Z(-1), maxZ: Z(B + 1),
      area: { minX: X(23), maxX: X(31), minZ: Z(5), maxZ: Z(50) }, exits: [{ x: X(27), z: Z(-1.2) }] });
  }

  // Centraal Depot: a fenced e-bike distribution yard with a big shed, loading docks and a truck.
  // The only way in is the sliding gate on the east side (story act 5 opens it).
  depot(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(B / 2), cz = Z(B / 2), fc = '#8b9298', FH = 2.8;
    this.box(cx, cz, B, B, .08, '#55575a', { collide: false, layer: 1, style: 12 });
    this.fence(X(1), Z(1), X(B - 1), Z(1), FH, fc); this.fence(X(1), Z(B - 1), X(B - 1), Z(B - 1), FH, fc);
    this.fence(X(1), Z(1), X(1), Z(B - 1), FH, fc);
    this.fence(X(B - 1), Z(1), X(B - 1), cz - 3.6, FH, fc); this.fence(X(B - 1), cz + 3.6, X(B - 1), Z(B - 1), FH, fc);
    for (const s of [-1, 1]) this.box(X(B - 1), cz + s * 3.8, .45, .45, 3.6, '#3a3f44', { mapColor: '#3a3f44' });
    for (let x = 2; x < B - 1; x += 1.6) this.box(X(x), Z(1), .05, .05, .4, '#c9ccd0', { y: FH, collide: false, map: false });   // barbed wire
    // the shed with loading docks on the yard side
    const sh = 11;
    this.box(X(14), cz, 22, 44, sh, '#6e7d8a', { mapColor: '#5f6870', style: 4 });
    this.box(X(14), cz, 22.6, 44.6, .5, '#3a4048', { y: sh, collide: false, map: false });
    for (let k = -15; k <= 15; k += 7.5) {
      this.box(X(25.05), cz + k, .1, 4.2, 3.6, '#c9ccd0', { collide: false, map: false, style: 4 });                 // roller doors
      this.box(X(26.2), cz + k, 2.2, 4.6, 1.2, '#4a525a', { mapColor: '#4a525a' });                                  // dock
    }
    this.sign(X(25.2), 8.4, cz, 14, 2, Math.PI / 2, { kind: 'panel', text: 'CENTRAAL DEPOT', bg: '#003082', fg: '#ffc917' });
    this.sign(X(B - 1.3), 3.3, cz - 5.2, 3, .55, Math.PI / 2, { kind: 'panel', text: 'BEVEILIGD · 24/7', bg: '#f4f1ea', fg: '#b3261e', glow: false });
    // guard hut, floodlights, pallets of boxed e-bikes, the emergency power cabinet
    this.box(X(B - 5), cz - 9, 3, 3, 2.8, '#e6dcc5', { mapColor: '#8f6f5a', style: 3 });
    for (const [lx, lz] of [[30, 6], [30, B - 6], [B - 6, 8], [B - 6, B - 8]]) this.lamp(X(lx), Z(lz), 0);
    for (let k = 0; k < 6; k++) this.box(X(31 + (k % 3) * 3.2), Z(5 + Math.floor(k / 3) * 2.4), 2.4, 1.6, 1.6, '#a9875a', { style: 7, mapColor: '#8a6d4b' });
    this.box(X(27.4), Z(46), .8, 1.4, 2, '#3c4a3e', { mapColor: '#3c4a3e' });
    this.box(X(27.4), Z(46), .82, .5, .5, '#ffc917', { y: 1.4, collide: false, map: false });
    this.camSpots.push({ x: X(B - 2), z: cz - 5.5, base: Math.PI / 2 }, { x: X(29), z: Z(B - 3), base: Math.PI });
    this.spots.depot = {
      gate: this.collider(X(B - 1.2), X(B - .8), cz - 3.6, cz + 3.6, FH), x: X(B - 1), z: cz, w: 7.2,
      front: { x: X(B + 4), z: cz }, truck: { x: X(38), z: cz + 2 }, power: { x: X(28.4), z: Z(46) },
      bikes: [0, 1, 2, 3, 4].map(k => ({ x: X(31 + k * 1.5), z: Z(B - 10), rot: 0 })),
    };
    this.poi({ id: 'depot', type: 'depot', name: 'Centraal Depot', x: X(38), z: cz, minX: X(-1), maxX: X(B + 1), minZ: Z(-1), maxZ: Z(B + 1) });
  }

  // We Have Shoes (WHS): a big red sneaker store on the north street, the one from the billboards.
  // Walk in through the glass front; the till is at the back (shoes.js sells the pairs).
  shoeStore(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(B / 2), RED = '#d71920', H = 8;
    this.box(cx, Z(B / 2), B, B, .1, '#bfae92', { collide: false, layer: 1, style: 13 });
    const a = X(6), b = X(48), f = Z(1), k = Z(19), dw = 4.4;       // shell: west, east, front, back
    this.box(cx, (f + k) / 2, b - a, k - f, .12, '#ecebe6', { collide: false, layer: 2, style: 13, mapColor: '#f4d5d5' });
    const wall = (x, z, w, d, col = '#f4f1ea', o = {}) => this.box(x, z, w, d, H, col, { mapColor: RED, layer: 5, ...o });
    wall(a + .2, (f + k) / 2, .4, k - f); wall(b - .2, (f + k) / 2, .4, k - f); wall(cx, k - .2, b - a, .4);
    // glass front with a sliding door in the middle, red band with the name on top
    for (const [p, q] of [[a, cx - dw / 2], [cx + dw / 2, b]]) this.box((p + q) / 2, f + .15, q - p, .3, 5, '#3a4a55', { style: 3, mapColor: RED, layer: 5 });
    this.box(cx, f + .15, b - a, .4, H - 5, RED, { y: 5, collide: false, map: false });
    this.box(cx, f - .9, 12, 2, .25, '#1c1c1c', { y: 4.4, collide: false, map: false });                             // canopy over the door
    this.sign(cx + 2, 6.75, f - .1, 18, 1.7, Math.PI, { kind: 'panel', text: 'WE HAVE SHOES', bg: RED, fg: '#ffffff' });
    this.sign(a + 3.4, 6.5, f - .1, 3, 2.4, Math.PI, { kind: 'panel', text: 'WHS', bg: '#ffffff', fg: RED });
    this.sign(cx, 5.35, f - .1, 15, .5, Math.PI, { kind: 'panel', text: "WE WON'T BE BEATEN ON PRICE", bg: '#1c1c1c', fg: '#ffffff', glow: false });
    for (const ox of [-14, 14]) this.sign(cx + ox, 2.6, f - .05, 5, 1.1, Math.PI, { kind: 'panel', text: ox < 0 ? 'SALE −50%' : 'NIEUWE DROPS', bg: '#ffc917', fg: RED, glow: false });
    // roof slab, a giant sneaker on top, lights inside
    this.box(cx, (f + k) / 2, b - a + .4, k - f + .4, .4, '#3a3d42', { y: H, collide: false, map: false });
    this.ceiling(a + .3, b - .3, f + .3, k - .3, H - .1);
    const sx = X(38), sz = Z(9), sy = H + .4;
    this.box(sx, sz, 7.6, 2.8, .7, '#f4f1ea', { y: sy, collide: false, map: false });                                 // sole
    this.box(sx - .6, sz, 6.4, 2.6, 1.6, RED, { y: sy + .7, collide: false, map: false });                             // upper
    this.box(sx - 2.4, sz, 2.4, 2.5, 1.5, RED, { y: sy + 2.3, collide: false, map: false });                           // ankle
    this.box(sx + 2.6, sz, 1.6, 2.7, .7, '#f4f1ea', { y: sy + .7, collide: false, map: false });                       // toe cap
    for (let j = 0; j < 4; j++) this.box(sx - 1.2 + j * .8, sz, .2, 2.7, .1, '#f4f1ea', { y: sy + 2.32 - j * .05, collide: false, map: false });  // laces
    this.box(sx - .4, sz - 1.32, 3, .05, .5, '#f4f1ea', { y: sy + 1.3, collide: false, map: false, style: 14 });        // swoosh
    for (let x = a + 4; x < b - 2; x += 6) for (const z of [f + 5, k - 5]) this.box(x, z, 3, .5, .08, '#fffbe8', { y: H - .2, collide: false, map: false, style: 14 });
    // shoe walls: three shelves of pairs along both sides, display tables, the till at the back
    const SH = ['#f4f1ea', RED, '#1c1c1c', '#2b6cb0', '#ffc917', '#3ddc84', '#ff8fb1', '#8a6d4b', '#b47cff'];
    for (const wx of [a + .6, b - .6]) {
      this.box(wx, (f + k) / 2, .4, k - f - 3, 3, '#d8d2c4', { y: 0, collide: false, map: false });
      this.collider(wx - .45, wx + .45, f + 1.5, k - 1.5, 3);
      for (let r = 0; r < 3; r++) for (let z = f + 2.2; z < k - 2; z += .8) {
        this.box(wx + (wx < cx ? .3 : -.3), z, .34, .5, .03, '#b0a084', { y: .7 + r * .8, collide: false, map: false });
        this.box(wx + (wx < cx ? .3 : -.3), z, .3, .42, .16, this.pick(SH), { y: .73 + r * .8, collide: false, map: false, style: 14 });
      }
    }
    for (const [tx, tz] of [[cx - 9, f + 7], [cx + 9, f + 7], [cx - 9, f + 12.5], [cx + 9, f + 12.5]]) {
      this.box(tx, tz, 4, 1.6, .85, '#f4f1ea', { map: false });
      for (let j = 0; j < 4; j++) this.box(tx - 1.4 + j * .95, tz, .3, .5, .16, this.pick(SH), { y: .85, collide: false, map: false });
      this.box(tx, tz, 1.2, 1.2, .45, '#2b2e33', { y: -.0, collide: false, map: false });
    }
    for (const [bx, bz] of [[cx - 3, f + 9.5], [cx + 3, f + 9.5]]) this.box(bx, bz, 2.4, .6, .45, '#7a5a3a', { map: false, style: 7 });   // try-on benches
    const tx = cx + 13, tz = k - 2.2;
    this.box(tx, tz, 6, 1.2, 1.1, RED, { mapColor: RED });
    this.box(tx, tz, 6.2, 1.4, .08, '#f4f1ea', { y: 1.1, collide: false, map: false });
    this.box(tx - 1.5, tz, .5, .4, .35, '#1c1c1c', { y: 1.18, collide: false, map: false });                          // till
    this.box(tx, k - .45, 8, .1, 1.6, '#1c1c1c', { y: 2.6, collide: false, map: false, style: 14 });                    // screen above the till
    this.sign(tx, 3.4, k - .5, 6, .7, 0, { kind: 'panel', text: 'KASSA · PASSEN MAG', bg: RED, fg: '#ffffff' });
    this.spots.whs = { till: { x: tx, z: tz - 1.6 }, cashier: { x: tx + 1, z: tz + .95, rot: Math.PI } };
    // the rest of the block: a row of older shop houses on the south street, a bike stand in between
    for (let x = X(.5); x < X(B - .5) - 3;) {
      const w = Math.min(this.range(7, 10), X(B - .5) - x), h = this.range(9, 14), col = this.pick(FACADE);
      this.box(x + w / 2, Z(B - 7), w - .08, 13, h, col, { mapColor: '#8f6f5a', style: 2, party: 1 });
      if (this.rand() < .6) {
        const i = Math.floor(this.rand() * SHOPS.length), sw = Math.min(w * .7, 5);
        this.shopSigns.push({ x: x + w / 2, y: 3.75, z: Z(B - .5) + .06, w: sw, h: .75, rot: 0, i });
        this.glows.push({ x: x + w / 2, y: 3.75, z: Z(B - .5) + .66, c: SHOPS[i][1] });
      }
      x += w;
    }
    this.box(cx, Z(30), 20, 3, .12, '#a8987c', { collide: false, layer: 2, style: 13 });
    this.bikeSpots.push({ kind: 'rack', mix: 'centrum', x1: cx - 9, x2: cx + 9, z: Z(29) });
    for (const t of [X(8), X(46)]) this.tree(t, Z(30));
    this.bench(X(16), Z(24), 0); this.bench(X(38), Z(24), 0);
    this.poi({ id: 'whs', type: 'shoes', name: 'We Have Shoes', x: cx, z: Z(10), minX: a - 1, maxX: b + 1, minZ: f - 3, maxZ: k + .5, echo: .2,
      doors: [{ x: cx, z: f + 1.2 }], area: { minX: cx - 6, maxX: cx + 6, minZ: f + 3, maxZ: k - 4 }, exits: [{ x: cx, z: f - 2.5 }] });
  }

  // Club Flamingo: a neon gentlemen's club on the harbour edge, open day and night.
  // A bouncer at the door, a stage with two poles, a bar, booths and a DJ (club.js brings it to life).
  club(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(27), PINK = '#ff3fa4', H = 7.5;
    this.box(X(B / 2), Z(B / 2), B, B, .08, '#3a3d42', { collide: false, layer: 1, style: 12 });
    const a = X(7), b = X(47), f = Z(3), k = Z(31), dw = 2.4;
    const wall = (x, z, w, d) => this.box(x, z, w, d, H, '#2a1830', { mapColor: '#7a2a5a', layer: 5, style: 2 });
    wall(a + .25, (f + k) / 2, .5, k - f); wall(b - .25, (f + k) / 2, .5, k - f); wall((a + b) / 2, k - .25, b - a, .5);
    wall((a + cx - dw / 2) / 2, f + .25, cx - dw / 2 - a, .5); wall((cx + dw / 2 + b) / 2, f + .25, b - cx - dw / 2, .5);
    this.box((a + b) / 2, (f + k) / 2, b - a + .4, k - f + .4, .4, '#1a1018', { y: H, collide: false, map: false });
    this.box((a + b) / 2, (f + k) / 2, b - a, k - f, .1, '#140c12', { collide: false, layer: 2, mapColor: '#4a1a3a' });
    this.ceiling(a + .5, b - .5, f + .5, k - .5, H - .1);
    // facade: the neon name, a flamingo in pink tubes, a canopy, velvet rope and a bouncer's spot
    this.sign(cx, 5.6, f - .05, 14, 2.2, Math.PI, { kind: 'neon', text: 'CLUB FLAMINGO', fg: PINK });
    this.sign(a + 4, 3.2, f - .05, 4.4, .7, Math.PI, { kind: 'neon', text: 'LIVE DANCE', fg: '#2fb3ff' });
    this.sign(b - 4, 3.2, f - .05, 4.4, .7, Math.PI, { kind: 'neon', text: '18+ · 24/7', fg: '#ffc917' });
    const fl = (x, y, w, h) => this.box(X(41) + x, f - .1, w, .08, h, PINK, { y, collide: false, map: false, style: 14 });
    fl(0, 4.2, .12, 1.6); fl(.35, 4.2, .12, 1.4); fl(.2, 5.8, 1.4, .9); fl(-.8, 6.4, .16, 1); fl(-.9, 7.3, .5, .3); fl(-1.2, 7.25, .35, .12);   // legs, body, neck, head, beak
    this.box(cx, f - 1.4, 7, 2.6, .25, '#1a1018', { y: 3.6, collide: false, map: false });
    this.box(cx, f - 2.65, 7, .08, .25, PINK, { y: 3.55, collide: false, map: false, style: 14 });
    for (const ox of [-2.8, -1.4, 1.4, 2.8]) this.box(cx + ox, f - 2.4, .14, .14, .95, '#d8c08a', { map: false });
    for (const s of [-1, 1]) this.box(cx + s * 2.1, f - 2.4, 1.3, .06, .06, '#8e1a3a', { y: .8, collide: false, map: false });  // velvet rope
    this.lamp(a + 1, f - 3, Math.PI); this.lamp(b - 1, f - 3, Math.PI);
    // the door: a collider that club.js removes at opening time
    const door = this.collider(cx - dw / 2, cx + dw / 2, f, f + .5, H);
    this.box(cx, f + .25, dw, .1, 2.6, '#0e0a0e', { y: 0, collide: false, map: false });
    // inside: stage with two poles along the back wall, a catwalk, bar on the east side, booths on the west
    const sx = cx, sz = k - 6;
    this.box(sx, sz, 12, 6, .6, '#1c1c1c', { map: false });
    this.box(sx, sz - 3.05, 12, .08, .08, PINK, { y: .55, collide: false, map: false, style: 14 });
    this.box(sx, sz - 6, 2.4, 6, .6, '#1c1c1c', { map: false });                                        // catwalk
    for (let k2 = 0; k2 < 6; k2++) this.box(sx + (k2 % 2 ? 1.25 : -1.25), sz - 3.5 - k2 * .9, .06, .06, .06, '#ffc917', { y: .6, collide: false, map: false, style: 14 });
    this.box(sx, k - .55, 12, .1, 5, '#3a1530', { y: .6, collide: false, map: false, style: 14 });     // glowing back wall
    const poles = [{ x: sx - 3, z: sz }, { x: sx + 3, z: sz }, { x: sx, z: sz - 8 }];
    for (const p of poles) this.box(p.x, p.z, .08, .08, H - .7, '#e8e6df', { y: .6, collide: false, map: false, style: 14 });
    // bar
    const bx = b - 4;
    this.box(bx, (f + k) / 2 - 2, 1.2, 12, 1.1, '#5a2a4a', { mapColor: '#5a2a4a' });
    this.box(bx, (f + k) / 2 - 2, 1.4, 12.2, .08, '#e8e6df', { y: 1.1, collide: false, map: false });
    this.box(b - 1, (f + k) / 2 - 2, .5, 12, 2.6, '#2a1830', { y: .2, collide: false, map: false });
    for (let j = 0; j < 14; j++) this.box(b - .9, (f + k) / 2 - 7.6 + j * .8, .2, .2, .45, this.pick(['#3ddc84', '#ffc917', '#2fb3ff', '#ff6a2b', '#f4f1ea']), { y: 1.5 + (j % 2) * .7, collide: false, map: false, style: 14 });
    for (let j = 0; j < 6; j++) { const z = (f + k) / 2 - 7 + j * 2; this.box(bx - 1.2, z, .5, .5, .75, '#c0392b', { map: false }); }
    // booths: red sofas and low tables
    for (const z of [f + 6, f + 12, f + 18]) {
      this.box(a + 1.4, z, 1.2, 4, .5, '#8e1a3a', { map: false });
      this.box(a + .95, z, .3, 4, 1.2, '#8e1a3a', { collide: false, map: false });
      this.box(a + 3.2, z, 1.2, 1.8, .55, '#1c1c1c', { map: false });
      this.box(a + 3.2, z, .2, .2, .25, '#ffc917', { y: .55, collide: false, map: false, style: 14 });   // candle
    }
    // DJ booth in the corner, a disco ball, coloured ceiling lights (animated in club.js)
    this.box(a + 3, k - 3, 3.2, 1.6, 1.2, '#1c1c1c', { map: false });
    this.box(a + 3, k - 3.85, 3.2, .06, .3, '#2fb3ff', { y: .8, collide: false, map: false, style: 14 });
    this.spots.club = {
      door, doorAt: { x: cx, z: f - 1.2 }, bouncer: { x: cx + 2, z: f - 1.6, rot: Math.PI }, inside: { x: cx, z: f + 3 },
      poles, stage: { x: sx, z: sz - 9.4 }, bartender: { x: b - 2.4, z: (f + k) / 2 - 2, rot: -Math.PI / 2 },
      dj: { x: a + 3, z: k - 2, rot: Math.PI }, ball: { x: cx, y: H - 1.2, z: (f + k) / 2 },
      lights: [-12, -6, 0, 6, 12].map(o => ({ x: cx + o, y: H - .15, z: (f + k) / 2 })),
    };
    // a parking lot for the regulars' cars out back, some crates
    for (let x = X(6); x < X(48); x += 6) this.box(x, Z(B - 9), .12, 5, .02, '#e8e4da', { collide: false, map: false });
    for (const x of [X(9), X(21), X(33)]) this.car(x, Z(B - 9), 0);
    this.poi({ id: 'club', type: 'club', name: 'Club Flamingo', x: cx, z: Z(17), minX: a - 1, maxX: b + 1, minZ: f - 4, maxZ: k + .5, echo: .4,
      doors: [{ x: cx, z: f + 1.5 }], area: { minX: a + 5, maxX: bx - 2.5, minZ: f + 3, maxZ: sz - 10 }, exits: [{ x: cx, z: f - 3.5 }] });
  }

  // Casino De Gouden Gulden: gold facade, red carpet, a row of slot machines on the west wall,
  // a roulette and a blackjack table with croupiers (casino.js runs the games).
  casino(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, cx = X(B / 2), GOLD = '#d9a400', H = 9;
    this.box(cx, Z(B / 2), B, B, .1, '#bfae92', { collide: false, layer: 1, style: 13 });
    const a = X(5), b = X(49), f = Z(1), k = Z(27), dw = 4;
    this.box(cx, (f + k) / 2, b - a, k - f, .12, '#6a1424', { collide: false, layer: 2, mapColor: '#7a2a2a' });  // red carpet
    const wall = (x, z, w, d) => this.box(x, z, w, d, H, '#2a1a12', { mapColor: '#5a2a1a', layer: 5, style: 2, party: 2 });
    wall(a + .25, (f + k) / 2, .5, k - f); wall(b - .25, (f + k) / 2, .5, k - f); wall(cx, k - .25, b - a, .5);
    // front: dark glass either side of revolving doors, gold columns and a gold band with the name
    for (const [p, q] of [[a, cx - dw / 2], [cx + dw / 2, b]]) this.box((p + q) / 2, f + .2, q - p, .4, 5.2, '#1e1a16', { style: 3, mapColor: '#5a2a1a', layer: 5 });
    this.box(cx, f + .2, b - a, .5, H - 5.2, '#2a1a12', { y: 5.2, collide: false, map: false });
    for (let x = a + 2; x < b - 1; x += 6) this.box(x, f - .2, .5, .5, H, GOLD, { map: false });
    this.box(cx, f - 1.6, 10, 3.2, .3, '#2a1a12', { y: 4.4, collide: false, map: false });                          // canopy
    this.box(cx, f - 3.15, 10, .08, .3, GOLD, { y: 4.4, collide: false, map: false, style: 14 });
    for (const ox of [-4.6, 4.6]) this.box(cx + ox, f - 3, .16, .16, 4.4, GOLD, { map: false });
    this.box(cx, f - 1.6, 4, 4, .04, '#8e1a1a', { collide: false, map: false });                                        // red carpet out front
    this.sign(cx, 7.1, f - .1, 16, 2.2, Math.PI, { kind: 'neon', text: 'CASINO', fg: '#ffc917' });
    this.sign(cx, 5.75, f - .1, 14, .7, Math.PI, { kind: 'panel', text: 'DE GOUDEN GULDEN', bg: '#2a1a12', fg: '#ffc917' });
    this.sign(a + 4.5, 3.2, f - .05, 5, .7, Math.PI, { kind: 'neon', text: 'JACKPOT', fg: '#ff3fa4' });
    this.sign(b - 4.5, 3.2, f - .05, 5, .7, Math.PI, { kind: 'neon', text: '18+ · 24/7', fg: '#3ddc84' });
    this.lamp(a + 1, f - 3, Math.PI); this.lamp(b - 1, f - 3, Math.PI);
    this.box(cx, (f + k) / 2, b - a + .4, k - f + .4, .4, '#1a1210', { y: H, collide: false, map: false });
    this.ceiling(a + .5, b - .5, f + .5, k - .5, H - .1);
    // chandeliers
    for (const x of [cx - 12, cx, cx + 12]) {
      this.box(x, (f + k) / 2, 2.4, 2.4, .5, GOLD, { y: H - 1.4, collide: false, map: false });
      this.box(x, (f + k) / 2, 1.8, 1.8, .5, '#fff1c8', { y: H - 1.9, collide: false, map: false, style: 14 });
      this.glows.push({ x, y: H - 1.7, z: (f + k) / 2, c: '#ffd27a' });
    }
    // slot machines along the west wall: cabinet, glowing screen, a lit top
    const SLOT = ['#ff3fa4', '#2fb3ff', '#ffc917', '#3ddc84', '#ff6a2b', '#b47cff'];
    for (let z = f + 4, i = 0; z < k - 3; z += 2.1, i++) {
      this.box(a + 1.2, z, 1.2, 1.6, 1.9, '#1c1c1c', { mapColor: '#3a2a2a' });
      this.box(a + 1.83, z, .06, 1.2, .8, SLOT[i % SLOT.length], { y: .95, collide: false, map: false, style: 14 });
      this.box(a + 1.2, z, 1.2, 1.6, .35, SLOT[(i + 2) % SLOT.length], { y: 1.9, collide: false, map: false, style: 14 });
      this.box(a + 2.4, z, .5, .5, .55, '#8e1a1a', { map: false });                                                     // stool
    }
    // roulette: green felt, the wheel at the croupier's end
    const rx = cx - 6, rz = (f + k) / 2 + 2;
    this.box(rx, rz, 5.4, 2.6, .9, '#0f5a32', { mapColor: '#0f5a32' });
    this.box(rx, rz, 5.6, 2.8, .1, '#5a3a1a', { y: .9, collide: false, map: false });
    this.box(rx - 1.9, rz, 1.5, 1.5, .14, '#5a1a12', { y: 1, collide: false, map: false });
    this.box(rx - 1.9, rz, 1.1, 1.1, .05, '#d9a400', { y: 1.14, collide: false, map: false, style: 14 });
    for (let j = 0; j < 12; j++) this.box(rx - .5 + (j % 6) * .45, rz - .5 + Math.floor(j / 6) * .9, .4, .8, .02, j % 2 ? '#b3261e' : '#1c1c1c', { y: 1.01, collide: false, map: false });
    // blackjack: half-moon table (a box with a rounded felt), cards and chips
    const jx = cx + 7, jz = (f + k) / 2 + 2;
    this.box(jx, jz, 4.6, 2.4, .9, '#0f5a32', { mapColor: '#0f5a32' });
    this.box(jx, jz, 4.8, 2.6, .1, '#5a3a1a', { y: .9, collide: false, map: false });
    for (let j = 0; j < 5; j++) this.box(jx - 1.6 + j * .8, jz - .7, .3, .2, .02, '#f4f1ea', { y: 1.01, collide: false, map: false });
    for (let j = 0; j < 6; j++) this.box(jx + 1.6, jz + .5 - j * .1, .3, .08, .08, ['#b3261e', '#2b6cb0', '#1c1c1c'][j % 3], { y: 1 + (j % 3) * .08, collide: false, map: false });
    // the cashier at the back: chips in, chips out
    const kx = cx, kz = k - 2.2;
    this.box(kx, kz, 8, 1.2, 1.15, '#2a1a12', { mapColor: '#2a1a12' });
    this.box(kx, kz, 8.2, 1.4, .08, GOLD, { y: 1.15, collide: false, map: false });
    this.sign(kx, 3.6, k - .55, 6, .8, 0, { kind: 'neon', text: 'KASSA', fg: '#ffc917' });
    this.spots.casino = {
      slots: { x: a + 2.9, z: (f + k) / 2 }, roulette: { x: rx, z: rz - 2.1 }, blackjack: { x: jx, z: jz - 2 }, kassa: { x: kx, z: kz - 1.5 },
      staff: [{ x: rx, z: rz + 2, rot: Math.PI }, { x: jx, z: jz + 1.9, rot: Math.PI }, { x: kx, z: kz + 1.1, rot: Math.PI }],
      door: { x: cx, z: f - 2.5 },
    };
    // south street: older shop houses, a bike rack, trees
    for (let x = X(.5); x < X(B - .5) - 3;) {
      const w = Math.min(this.range(7, 10), X(B - .5) - x), h = this.range(9, 14), col = this.pick(FACADE);
      this.box(x + w / 2, Z(B - 7), w - .08, 13, h, col, { mapColor: '#8f6f5a', style: 2, party: 1 });
      if (this.rand() < .6) {
        const i = Math.floor(this.rand() * SHOPS.length), sw = Math.min(w * .7, 5);
        this.shopSigns.push({ x: x + w / 2, y: 3.75, z: Z(B - .5) + .06, w: sw, h: .75, rot: 0, i });
        this.glows.push({ x: x + w / 2, y: 3.75, z: Z(B - .5) + .66, c: SHOPS[i][1] });
      }
      x += w;
    }
    this.box(cx, Z(32.5), 20, 3, .12, '#a8987c', { collide: false, layer: 2, style: 13 });
    this.bikeSpots.push({ kind: 'rack', mix: 'centrum', x1: cx - 9, x2: cx + 9, z: Z(31.5) });
    for (const t of [X(8), X(46)]) this.tree(t, Z(32.5));
    this.poi({ id: 'casino', type: 'casino', name: 'Casino De Gouden Gulden', x: cx, z: Z(14), minX: a - 1, maxX: b + 1, minZ: f - 4, maxZ: k + .5, echo: .35,
      doors: [{ x: cx, z: f + 1.5 }], area: { minX: cx - 3, maxX: cx + 3, minZ: f + 3, maxZ: rz - 3 }, exits: [{ x: cx, z: f - 3.5 }] });
  }

  // A shop counter (loket) in front of a facade: keeper behind the counter, a canopy over you.
  // face: direction the shop looks (0 = +z). Registered in this.stores for stores.js.
  counter(id, x, z, face, w = 3, color = '#5a4a3a') {
    const sx = Math.sin(face), sz = Math.cos(face), along = Math.abs(sz) > .5;
    const cx = x + sx * .95, cz = z + sz * .95;
    this.box(cx, cz, along ? w : .6, along ? .6 : w, 1.05, color, { map: false });
    this.box(cx, cz, along ? w + .1 : .7, along ? .7 : w + .1, .06, '#d8d2c4', { y: 1.05, collide: false, map: false });
    const ox = x + sx * 1.6, oz = z + sz * 1.6;
    this.box(ox, oz, along ? w + 2 : 3.6, along ? 3.6 : w + 2, .14, '#2b3034', { y: 3.2, collide: false, map: false });
    this.ceiling(ox - (along ? w / 2 + 1 : 1.8), ox + (along ? w / 2 + 1 : 1.8), oz - (along ? 1.8 : w / 2 + 1), oz + (along ? 1.8 : w / 2 + 1), 3.2);
    this.box(x + sx * .3, z + sz * .3, along ? w : .1, along ? .1 : w, 1.6, '#fff6d8', { y: 1.3, collide: false, map: false, style: 14 });   // lit shop window behind the keeper
    this.stores[id] = { keeper: { x: x + sx * .45, z: z + sz * .45, rot: face }, till: { x: x + sx * 2.1, z: z + sz * 2.1 } };
  }

  // A shop you walk into, like WHS: four walls with a door, a roof (the camera and the rain stay
  // out), lights, the counter at the back with the keeper behind it facing the door, and the
  // inside furnished for what it sells. a..b: x extent; zf: the front (street side), zb: the back;
  // out: +1 when the street is on the +z side of the front.
  walkInShop(id, kind, a, b, zf, zb, out, H, doorX, col, floor) {
    const D = Math.abs(zf - zb), cx = (a + b) / 2, zc = (zf + zb) / 2, dw = 2.8, z0 = Math.min(zf, zb), z1 = Math.max(zf, zb);
    const zi = t => zf - out * t;                                                   // t metres in from the front
    const wall = (x, z, w, d, h = H, y = 0, o = {}) => this.box(x, z, w, d, h, col, { y, mapColor: '#8f6f5a', layer: 5, style: 2, ...o });
    const deco = (x, z, w, d, h, c, y = 0, o = {}) => this.box(x, z, w, d, h, c, { y, collide: false, map: false, ...o });
    this.box(cx, zc, b - a, D, .12, floor, { collide: false, layer: 2, style: 12, mapColor: '#d8d2c4' });
    wall(a + .2, zc, .4, D); wall(b - .2, zc, .4, D); wall(cx, zb + out * .2, b - a, .4);
    const fz = zf - out * .2, d0 = doorX - dw / 2, d1 = doorX + dw / 2;
    if (d0 - a > .1) wall((a + d0) / 2, fz, d0 - a, .4);
    if (b - d1 > .1) wall((d1 + b) / 2, fz, b - d1, .4);
    wall(doorX, fz, dw, .4, H - 3, 3, { collide: false, map: false });             // over the door
    deco(doorX, zf + out * .6, dw + 1.6, 1.2, .12, '#1c1c1c', 2.9);                 // little canopy
    deco(cx, zc, b - a + .3, D + .3, .35, '#4a3a30', H);                            // roof
    this.ceiling(a + .4, b - .4, z0 + .4, z1 - .4, H - .1);
    for (let x = a + 2.5; x < b - 1.5; x += 4.5) for (let t = 3; t < D - 2; t += 5) deco(x, zi(t), 2.2, .3, .08, '#fffbe8', H - .25, { style: 14 });
    // the counter at the back, the keeper behind it facing the door, you in front of it
    const kz = zb + out * 1.3, tz = kz + out * .95;
    this.box(cx, tz, 3.6, .7, 1.05, '#3a2a1e', { map: false });
    deco(cx, tz, 3.7, .8, .06, '#d8d2c4', 1.05);
    deco(cx - 1.1, tz, .45, .35, .32, '#1c1c1c', 1.11);                              // the till
    this.stores[id] = { keeper: { x: cx, z: kz, rot: out > 0 ? 0 : Math.PI }, till: { x: cx, z: kz + out * 2.3 } };
    // keep the way from the door to the counter clear
    const free = (x, t, w = 1) => Math.abs(x - doorX) > 1.6 + w / 2 && Math.abs(x - cx) > 2 + w / 2 || t > D - 3.2 || t < 1.2;
    const SH = ['#c0392b', '#2b6cb0', '#ffc917', '#3ddc84', '#e9e4d8', '#1c1c1c', '#ff8a2b', '#8e44ad'];
    if (kind === 'gun') {
      // rifles on boards along both side walls, glass cases with handguns, targets on the back wall
      for (const wx of [a + .45, b - .45]) {
        deco(wx, zi(D / 2), .1, D - 5, 2.1, '#2a2118', .7, { style: 7 });
        for (let t = 2.2; t < D - 3; t += .55) {
          deco(wx + (wx < cx ? .1 : -.1), zi(t), .06, .07, 1.35, '#5a3a22', 1.05);
          deco(wx + (wx < cx ? .12 : -.12), zi(t), .05, .05, .7, '#2a2d30', 1.7);
        }
      }
      for (const [x, t] of [[cx - 5.5, 6], [cx + 5.5, 6], [cx - 5.5, 11], [cx + 5.5, 11]]) if (free(x, t, 3)) {
        this.box(x, zi(t), 3, 1, .9, '#2a2d30', { map: false });
        deco(x, zi(t), 2.9, .9, .35, '#9fb6c2', .9, { style: 3 });
        for (let k = 0; k < 4; k++) deco(x - 1 + k * .65, zi(t), .32, .14, .08, '#1c1c1c', .95);
      }
      for (const ox of [-4, 4]) this.sign(cx + ox, 2.4, zb + out * .45, 1.6, 1.6, out > 0 ? 0 : Math.PI, { kind: 'panel', text: '◎', bg: '#f4f1ea', fg: '#c0392b', glow: false });
      this.sign(cx, 3.4, zb + out * .45, 6, .7, out > 0 ? 0 : Math.PI, { kind: 'panel', text: 'CONTANT · GEEN VRAGEN', bg: '#1c1c1c', fg: '#e3b11c' });
    } else if (kind === 'tools') {
      // aisles of tall shelves full of boxes, paint at the front
      for (let x = a + 2; x < b - 1.5; x += 3.4) {
        if (!free(x, D / 2, 1)) continue;
        for (const [t0, t1] of [[3, D / 2 - 1], [D / 2 + 1, D - 4]]) {
          if (t1 - t0 < 2) continue;
          this.box(x, zi((t0 + t1) / 2), .9, t1 - t0, 2.6, '#7d8287', { map: false, style: 4 });
          for (let r = 0; r < 3; r++) for (let t = t0 + .5; t < t1 - .3; t += .9) deco(x, zi(t), 1, .7, .5, this.pick(SH), .3 + r * .8);
        }
      }
      for (let k = 0; k < 5; k++) deco(a + 1.5 + k * .7, zi(1.8), .5, .5, .55, this.pick(['#c0392b', '#2b6cb0', '#ffc917', '#f4f1ea']), 0, { collide: true });
      this.sign(cx, H - 1.2, zb + out * .45, 8, .9, out > 0 ? 0 : Math.PI, { kind: 'panel', text: 'GEREEDSCHAP · TASSEN · KASSA', bg: '#ff6a00', fg: '#ffffff' });
    } else if (kind === 'telefoon') {
      // walls of lit phones, display tables, a poster
      for (const wx of [a + .45, b - .45]) {
        deco(wx, zi(D / 2), .1, D - 5, 2, '#f4f1ea', .6);
        for (let r = 0; r < 3; r++) for (let t = 2.6; t < D - 3; t += .7) deco(wx + (wx < cx ? .1 : -.1), zi(t), .04, .3, .5, '#5fb0ff', .9 + r * .6, { style: 14 });
      }
      for (const [x, t] of [[cx - 3.5, 6], [cx + 3.5, 6], [cx - 3.5, 10.5], [cx + 3.5, 10.5]]) if (free(x, t, 2.4)) {
        this.box(x, zi(t), 2.4, 1.2, .85, '#f4f1ea', { map: false });
        for (let k = 0; k < 4; k++) deco(x - .9 + k * .6, zi(t), .14, .26, .04, '#111', .86);
      }
      this.sign(cx, 3.2, zb + out * .45, 6, 1.2, out > 0 ? 0 : Math.PI, { kind: 'panel', text: 'JAMMERS · PHONES · RELAIS', bg: '#2fb3ff', fg: '#ffffff' });
    } else if (kind === 'fiets') {
      // bikes on stands, a wall of tyres, the workbench
      for (const sx of [-1, 1]) for (let t = 3; t < D - 4; t += 2.6) {
        const x = cx + sx * 3.2;
        if (!free(x, t, 1.8)) continue;
        this.box(x, zi(t), .5, 1.8, .2, '#3a3f44', { map: false });
        for (const o of [-.62, .62]) deco(x, zi(t) + o, .06, .7, .7, '#1c1c1c', .1);   // wheels
        deco(x, zi(t), .08, 1.2, .08, this.pick(['#c0392b', '#2b6cb0', '#3ddc84', '#ffc917', '#e9e4d8']), .65);
        deco(x, zi(t) - .45, .08, .08, .45, '#888', .65);
      }
      for (let r = 0; r < 4; r++) for (let t = 2; t < D - 3; t += .75) deco(a + .55, zi(t), .5, .7, .7, '#141414', .3 + r * .75);
      this.box(b - .9, zi(D - 4.5), 1.2, 3, .95, '#7a5a3a', { map: false, style: 7 });
      deco(b - .5, zi(D - 4.5), .1, 3.2, 1.4, '#5a6168', 1.3);
      this.sign(cx, 3.2, zb + out * .45, 5, .8, out > 0 ? 0 : Math.PI, { kind: 'panel', text: 'REPARATIE KLAAR TERWIJL U WACHT', bg: '#ffc917', fg: '#2b3a5a' });
    } else if (kind === 'shoes') {
      // walls of sneakers on three shelves, two display tables, a try-on bench
      for (const wx of [a + .5, b - .5]) {
        this.box(wx, zi(D / 2), .4, D - 5, 2.6, '#d8d2c4', { map: false });
        for (let r = 0; r < 3; r++) for (let t = 2.6; t < D - 3; t += .8) deco(wx + (wx < cx ? .3 : -.3), zi(t), .3, .42, .16, this.pick(SH), .73 + r * .8, { style: 14 });
      }
      for (const [x, t] of [[cx - 3.5, 5], [cx + 3.5, 5], [cx - 3.5, 9.5], [cx + 3.5, 9.5]]) if (free(x, t, 3) && t < D - 4) {
        this.box(x, zi(t), 3, 1.4, .85, '#f4f1ea', { map: false });
        for (let k = 0; k < 3; k++) deco(x - 1 + k, zi(t), .3, .5, .16, this.pick(SH), .85);
      }
      if (D > 9) this.box(cx, zi(D / 2 + 1), 2.4, .6, .45, '#7a5a3a', { map: false, style: 7 });
      this.sign(cx, 3.4, zb + out * .45, 6, .7, out > 0 ? 0 : Math.PI, { kind: 'panel', text: 'KASSA · PASSEN MAG', bg: '#d71920', fg: '#ffffff' });
    } else if (kind === 'tank') {
      // a petrol-station shop: two rows of snack shelves, drinks fridges on a side wall, a coffee corner
      for (const x of [cx - 3, cx + 3]) for (let t = 3; t < D - 4; t += 4.2) if (free(x, t, 1.2)) {
        this.box(x, zi(t + 1.2), 1.1, 3, 1.6, '#d8d2c4', { map: false });
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) deco(x, zi(t + .2 + k * .7), 1.15, .5, .18, this.pick(SH), .3 + r * .5);
      }
      deco(b - .55, zi(D / 2), .7, D - 5, 2.1, '#cfe3ea', 0, { style: 3 });                           // the fridges
      for (let t = 3; t < D - 3; t += .6) deco(b - .85, zi(t), .1, .35, .3, this.pick(['#c0392b', '#3ddc84', '#2b6cb0', '#ffc917']), 1.2);
      this.collider(b - .9, b - .2, Math.min(zi(2.5), zi(D - 2.5)), Math.max(zi(2.5), zi(D - 2.5)), 2.1);
      deco(a + .7, zi(3), .9, 1.4, 1, '#3a2a1e'); deco(a + .7, zi(3), .4, .4, .45, '#1c1c1c', 1);       // coffee machine
      this.sign(cx, 3.4, zb + out * .45, 7, .7, out > 0 ? 0 : Math.PI, { kind: 'panel', text: 'KOFFIE · BROODJES · SIGARETTEN', bg: '#d4231a', fg: '#ffffff' });
    }
  }

  // Bedrijvenstrip on the industrial estate, across the street from the heler's yard:
  // Wapenhandel De Jager (weapons) and Klusmarkt De Hamer (tools, backpacks). Both face south.
  // Tank & Go: a petrol station across from the heler, by the knooppunt. The street at −z: a wide
  // forecourt, a canopy over four pumps, a price totem, and the shop with the till (G with a
  // weapon = hold-up, gasstation.js). Built in block coordinates 6..48 × 1..37.
  tankstation(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, RED = '#d4231a', WHITE = '#f4f4f2', YEL = '#ffc917';
    this.box(X(27), Z(19), 42, 36, .06, '#3a3d40', { collide: false, layer: 2, style: 15, mapColor: '#4a4d52' });
    // the canopy: four posts, a white roof with a red band, lights underneath
    const cx = X(18), cz = Z(14), cw = 20, cd = 13;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(cx + sx * (cw / 2 - 1.5), cz + sz * (cd / 2 - 1.5), .5, .5, 5.2, '#d8d8d2', { mapColor: '#bdbdb6', layer: 4 });
    this.box(cx, cz, cw, cd, .55, WHITE, { y: 5.2, collide: false, mapColor: '#eceae4', layer: 5 });
    this.box(cx, cz, cw + .1, cd + .1, .35, RED, { y: 5.3, collide: false, map: false });
    for (let k = -1; k <= 1; k++) this.box(cx + k * 6, cz, 3, .4, .05, '#fffbe8', { y: 5.12, collide: false, map: false, style: 14 });
    this.sign(cx, 5.47, cz - cd / 2 - .06, 8, .5, Math.PI, { kind: 'panel', text: 'TANK & GO', bg: RED, fg: '#ffffff' });
    // pump islands: a kerb, two pumps each
    const pumps = [];
    for (const px of [cx - 4.5, cx + 4.5]) {
      this.box(px, cz, 1.4, 8, .18, '#9a9a94', { collide: false, map: false });
      for (const pz of [cz - 2.2, cz + 2.2]) {
        this.box(px, pz, .9, .6, 1.7, WHITE, { mapColor: RED, layer: 4 });
        this.box(px, pz, .92, .62, .3, RED, { y: 1.4, collide: false, map: false });
        this.box(px, pz, .5, .64, .35, '#1c2a33', { y: .95, collide: false, map: false });          // the display
        pumps.push({ x: px, z: pz });
      }
    }
    // the price totem by the street
    this.box(X(8), Z(3), .5, .5, 6.5, '#55595e', { mapColor: '#55595e', layer: 4 });
    this.box(X(8), Z(3), 2.6, .4, 3.2, RED, { y: 3.3, collide: false, map: false });
    this.sign(X(8), 5.9, Z(2.78), 2.4, .6, Math.PI, { kind: 'panel', text: 'TANK & GO', bg: RED, fg: '#ffffff' });
    this.sign(X(8), 4.9, Z(2.78), 2.3, .55, Math.PI, { kind: 'panel', text: 'E10  2,19', bg: '#111', fg: YEL, glow: false });
    this.sign(X(8), 4.2, Z(2.78), 2.3, .55, Math.PI, { kind: 'panel', text: 'DIESEL 1,89', bg: '#111', fg: YEL, glow: false });
    // the shop: the door to the forecourt, the till at the back
    this.walkInShop('tank', 'tank', X(32), X(46), Z(7), Z(21), -1, 4.6, X(37), WHITE, '#e9e4da');
    this.sign(X(39), 3.9, Z(6.94), 9, .9, Math.PI, { kind: 'panel', text: 'TANK & GO SHOP · 24/7', bg: RED, fg: '#ffffff' });
    this.spots.tank = { ...this.stores.tank, pumps }; delete this.stores.tank;
    for (const [u, v] of [[6.5, 1.5], [47.5, 1.5], [47.5, 36.5], [6.5, 36.5]]) this.lamp(X(u), Z(v));
    for (const u of [10, 14, 18]) this.box(X(u), Z(32), .1, 5, .045, '#e8e6dc', { collide: false, map: false });   // a few bays behind
    this.poi({ id: 'tankstation', type: 'tankstation', name: 'Tank & Go', x: X(27), z: Z(3), minX: X(6), maxX: X(48), minZ: Z(1), maxZ: Z(37) });
  }

  tradeStrip(x0, z0) {
    const X = v => x0 + v, Z = v => z0 + v, f = Z(B - 7);                 // shop fronts, 7 m back from the south street
    this.box(X(B / 2), Z(B / 2), B, B, .08, C.gravel, { collide: false, layer: 1 });
    this.box(X(B / 2), Z(B - 3.5), B, 7, .1, '#6a6d70', { collide: false, layer: 2 });   // forecourt
    // --- Wapenhandel De Jager: dark green, barred windows, a rifle rack in the window
    const ga = X(3), gb = X(24), gH = 6;
    this.walkInShop('wapens', 'gun', ga, gb, f, Z(22), 1, gH, (ga + gb) / 2, '#2f3d32', '#6a5a48');
    this.sign((ga + gb) / 2, 4.6, f + .06, 15, 1.3, 0, { kind: 'panel', text: 'WAPENHANDEL DE JAGER', bg: '#1c1c1c', fg: '#e3b11c' });
    this.sign(ga + 2.4, 2.4, f + .06, 2.6, .5, 0, { kind: 'panel', text: 'JACHT · SPORT', bg: '#e3b11c', fg: '#1c1c1c', glow: false });
    this.sign(gb - 2.6, 2.4, f + .06, 2.8, .5, 0, { kind: 'panel', text: 'VERGUNNING? NEE.', bg: '#c0392b', fg: '#ffffff', glow: false });
    for (const wx of [ga + 3.2, gb - 3.2]) {                                    // display windows with bars and rifles
      this.box(wx, f + .04, 3, .05, 1.5, '#1d2a30', { y: .9, collide: false, map: false, style: 3 });
      for (let k = 0; k < 7; k++) this.box(wx - 1.35 + k * .45, f + .12, .05, .05, 1.6, '#8a9298', { y: .85, collide: false, map: false });
      for (let k = 0; k < 3; k++) this.box(wx - .8 + k * .8, f + .08, .1, .02, 1.2, '#5a3a22', { y: 1.05, collide: false, map: false });
    }
    // a neon pistol over the door
    const px = (ga + gb) / 2, py = 5.6, nz = f + .1, neon = (x, y, w, h) => this.box(px + x, nz, w, .06, h, '#ff4d4d', { y: py + y, collide: false, map: false, style: 14 });
    neon(-.9, .35, 1.9, .14); neon(-.9, -.05, .14, .45); neon(.85, -.35, .14, .8); neon(.5, -.3, .7, .14); neon(1.05, .35, .14, .14);
    this.glows.push({ x: px, y: py, z: f + .7, c: '#ff4d4d' });
    this.camSpots.push({ x: gb - .6, z: f + .4, base: Math.PI * .1 });
    // --- Klusmarkt De Hamer: big orange box, pallets, ladders, trolleys
    const ka = X(28), kb = X(51), kH = 9;
    this.walkInShop('klus', 'tools', ka, kb, f, Z(12), 1, kH, (ka + kb) / 2, '#e0e0dc', '#b9b2a4');
    this.box((ka + kb) / 2, f + .05, kb - ka, .1, 1.4, '#ff6a00', { y: kH - 1.6, collide: false, map: false });
    this.sign((ka + kb) / 2, kH - .9, f + .12, 16, 1.4, 0, { kind: 'panel', text: 'KLUSMARKT DE HAMER', bg: '#ff6a00', fg: '#ffffff' });
    this.sign(kb - 3.4, 2.6, f + .06, 4, .6, 0, { kind: 'panel', text: 'GEREEDSCHAP · TASSEN', bg: '#ffffff', fg: '#ff6a00', glow: false });
    this.box(ka + 4, f + .04, 5, .05, 2.4, '#3a4a55', { y: .4, collide: false, map: false, style: 3 });
    for (let k = 0; k < 3; k++) {                                               // pallets of bags and tools outside
      const x = ka + 2 + k * 2.4;
      this.box(x, f + 4.2, 1.8, 1.2, .14, '#a9875a', { map: false });
      this.box(x, f + 4.2, 1.6, 1, .9, this.pick(['#5a6168', '#3c7a4d', '#2b3a5a', '#c0392b']), { y: .14, map: false });
    }
    for (const lx of [kb - 1.5, kb - 2.3]) this.box(lx, f + .4, .5, .08, 3.4, '#c9ccd0', { collide: false, map: false });   // ladders against the wall
    for (let k = 0; k < 4; k++) this.box(kb - 5 + k * .2, f + 2.8, .7, 1, .9, '#ff6a00', { collide: k === 0, map: false });  // trolleys
    this.lamp(X(26), Z(B - 2), 0);
    this.poi({ id: 'wapens', type: 'gunshop', name: 'Wapenhandel De Jager', x: (ga + gb) / 2, z: f + 2, minX: ga - 1, maxX: gb + 1, minZ: f - 2, maxZ: Z(B + 1) });
    this.poi({ id: 'klus', type: 'hardware', name: 'Klusmarkt De Hamer', x: (ka + kb) / 2, z: f + 2, minX: ka - 1, maxX: kb + 1, minZ: f - 2, maxZ: Z(B + 1) });
  }

  bench(x, z, rot) {
    const along = rot === 0;
    this.box(x, z, along ? 1.8 : .45, along ? .45 : 1.8, .08, '#7a5a3a', { y: .42, style: 7, collide: false, map: false });
    this.box(x, z + (along ? .22 : 0), along ? 1.8 : .08, along ? .08 : 1.8, .45, '#7a5a3a', { y: .5, style: 7, collide: false, map: false });
    for (const o of [-.75, .75]) this.box(x + (along ? o : 0), z + (along ? 0 : o), .08, .4, .42, '#2b2e33', { map: false });
  }

  // The green embankment round the town, with the motorway going out through three tunnels.
  buildBorder() {
    const t = 14, L = SIZE + 2 * t, G = 8.3, col = '#5e7a45';
    const hx = lineC(HWY_X), hz = lineC(HWY_Z);
    // north wall with a gap for A7, west and east walls with a gap for A42
    this.box((-L / 2 + hx - G) / 2, OFF - t / 2, hx - G + L / 2, t, 3.5, col);
    this.box((hx + G + L / 2) / 2, OFF - t / 2, L / 2 - hx - G, t, 3.5, col);
    this.box(0, -OFF + t / 2, L, t, 3.5, col);
    for (const x of [OFF - t / 2, -OFF + t / 2]) {
      this.box(x, (OFF + hz - G) / 2, t, hz - G - OFF, 3.5, col);
      this.box(x, (hz + G - OFF) / 2, t, -OFF - hz - G, 3.5, col);
    }
    this.tunnel(hx, OFF, false, -1, 'A7');
    this.tunnel(OFF, hz, true, -1, 'A42');
    this.tunnel(-OFF, hz, true, 1, 'A42');
  }
  // A tunnel mouth: the motorway runs on 46 m out of town between concrete walls under a roof and
  // ends in black (that is where the cars come from and go to). e: the inner face of the embankment.
  tunnel(ex, ez, alongX, dir, name) {
    const LT = 46, at = (t, o) => alongX ? [ex + dir * t, ez + o] : [ex + o, ez + dir * t];
    const dims = (a, b) => alongX ? [a, b] : [b, a];
    const [mx, mz] = at(LT / 2, 0);
    this.box(mx, mz, ...dims(LT, S), .13, HW.road, { collide: false, layer: 1, style: 15, mapColor: HW.map });
    this.hwyLines(mx, mz, LT, alongX);
    this.box(mx, mz, ...dims(LT, .5), .8, HW.barrier, { mapColor: '#8c887f', layer: 4, style: 12 });
    for (const s of [-1, 1]) this.box(...at(LT / 2, s * 8.8), ...dims(LT, 1), 7.4, '#6a6e72', { mapColor: '#4a4d52', style: 4, layer: 4 });
    this.box(mx, mz, ...dims(LT, 18.6), 1.2, '#55595e', { y: 6.4, collide: false, map: false, style: 4 });
    const [px, pz] = at(.5, 0);
    this.box(px, pz, ...dims(1, 22), 3.4, '#8f8b84', { y: 5.4, collide: false, map: false, style: 12 });           // portal
    const [dx, dz] = at(LT - 3, 0);
    this.box(dx, dz, ...dims(6, S), 6.4, '#050505', { mapColor: '#1c1c1c' });                                     // the dark
    for (let t = 4; t < LT - 6; t += 6) {
      const [lx, lz] = at(t, 0);
      for (const s of [-1, 1]) this.box(...(alongX ? [lx, lz + s * 4] : [lx + s * 4, lz]), ...dims(1.4, .3), .1, '#ffe9b0', { y: 6.3, collide: false, map: false, style: 14 });
    }
    const [ax, az] = at(0, -S / 2 - 1), [bx, bz] = at(LT, S / 2 + 1);
    this.ceiling(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), 6.3);
    // name over the mouth, facing into town
    const [sx, sz] = at(-.1, 0), rot = alongX ? (dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? Math.PI : 0);
    this.sign(sx, 7.1, sz, 7, 1.2, rot, { kind: 'panel', text: `${name} · TUNNEL`, bg: '#1d4f9c', fg: '#ffffff', glow: false });
  }

  // ---------- GPU instancing: whole city in a handful of draw calls ----------
  // Every item is laid out on the logical grid and placed into the curved street plan here
  // (warp.js): long pieces are cut into short sections so they can follow the bends.
  flush() {
    const m = new THREE.Matrix4(), col = new THREE.Color();
    const inst = (geo, mat, items, place, styled) => {
      if (styled) {                                   // per-instance facade style for the city shader
        geo = geo.clone();
        const a = new Float32Array(items.length * 3), lg = new Float32Array(items.length * 4);
        items.forEach((it, i) => { a[i * 3] = it.style; a[i * 3 + 1] = it.seed; a[i * 3 + 2] = it.party; lg.set([it.x, it.z, it.w, it.d], i * 4); });
        geo.setAttribute('aSty', new THREE.InstancedBufferAttribute(a, 3));
        geo.setAttribute('aLog', new THREE.InstancedBufferAttribute(lg, 4));
      }
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      items.forEach((it, i) => {
        place(it, m); mesh.setMatrixAt(i, m);
        it._mesh = mesh; it._i = i; (it._ms ||= []).push([mesh, i]);
        if ((it.color || it.c) && !mat.userData.noTint) mesh.setColorAt(i, col.set(it.color || it.c));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.userData.warped = true;
      this.scene.add(mesh);
      return mesh;
    };
    // Chunk streaming: every instanced batch is split into 64 m chunks; only chunks
    // within view distance are drawn (the fog hides the edge). Huge pieces stay always-on.
    this.chunks = [];
    const chunked = (geo, mat, items, set, ext = 2, shadow = true, styled = false) => {
      const groups = new Map();
      for (const it of items) {
        const key = Math.floor(it.x / CHUNK) + ',' + Math.floor(it.z / CHUNK);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(it);
      }
      for (const [, list] of groups) {
        const mesh = inst(geo, mat, list, set, styled);
        mesh.castShadow = shadow;
        let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
        for (const it of list) {
          const hw = (it.w ?? ext) / 2, hd = (it.d ?? ext) / 2;
          minX = Math.min(minX, it.x - hw); maxX = Math.max(maxX, it.x + hw);
          minZ = Math.min(minZ, it.z - hd); maxZ = Math.max(maxZ, it.z + hd);
        }
        this.chunks.push({ mesh, minX, maxX, minZ, maxZ });
      }
    };
    // cut long boxes into sections. Roads and bike paths only lengthwise (sections stay longer
    // than wide so the lane markings keep their direction); roof prisms only along the ridge.
    const SEG = 10;
    const split = (list, ridgeOnly) => {
      const out = [];
      for (const b of list) {
        let nx = 1, nz = 1;
        if (b.style === 10 || b.style === 11) {
          const L = Math.max(b.w, b.d), n = Math.max(1, Math.floor(L / Math.max(SEG * 1.6, Math.min(b.w, b.d) + 2)));
          if (b.w >= b.d) nx = n; else nz = n;
        } else {
          nx = Math.max(1, Math.ceil(b.w / SEG));
          nz = ridgeOnly ? 1 : Math.max(1, Math.ceil(b.d / SEG));
        }
        if (nx * nz === 1) { out.push(b); continue; }
        const w = b.w / nx, d = b.d / nz;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
          out.push({ ...b, x: b.x - b.w / 2 + w * (i + .5), z: b.z - b.d / 2 + d * (j + .5), w, d });
      }
      return out;
    };

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: '#7d8b6c', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
    ground.userData.noWarp = true;
    this.scene.add(ground);

    const along = (it, m) => placeMatrix(it.x, 0, it.z, it.rot, 1, 1, 1, m);
    chunked(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), cityMaterial(), split(this.boxes), (b, m) => boxMatrix(b.x, b.y, b.z, b.w, b.h, b.d, m), 2, true, true);

    const tri = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]);
    const prism = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2);
    chunked(prism, roofMaterial(), split(this.roofs, true), (r, m) => boxMatrix(r.x, r.y, r.z, r.w, r.h, r.d, m));

    // Dutch street lamp: tapered pole, base, curved arm, lantern
    const lampGeo = mergeColored([
      [cyl(.06, .1, 4.6, 0, 2.3, 0, 8), '#2b3034'], [cyl(.16, .18, .5, 0, .25, 0, 8), '#2b3034'],
      [tube(new THREE.Vector3(0, 4.5, 0), new THREE.Vector3(0, 4.85, .35), .04), '#2b3034'],
      [tube(new THREE.Vector3(0, 4.85, .35), new THREE.Vector3(0, 4.8, .75), .04), '#2b3034'],
      [cyl(.05, .22, .22, 0, 4.72, .78, 8), '#2b3034'],
    ]);
    chunked(lampGeo, VC(), this.lamps, along);
    chunked(cyl(.18, .14, .12, 0, 4.56, .78, 8), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), this.lamps, along, 2, false);

    // parked luxury cars in the business district (body is tinted per instance)
    if (this.cars.length) {
      const g = carGeometry(true), M = carMaterials();
      chunked(g.paint, M.paint, this.cars, along, 5);
      chunked(g.glass, M.glass, this.cars, along, 5, false);
      chunked(g.trim, M.trim, this.cars, along, 5);
      chunked(g.head, M.head, this.cars, along, 5, false);
      chunked(g.tail, M.tail, this.cars, along, 5, false);
    }

    // haaientanden (tip points at the traffic that has to give way)
    const tooth = new THREE.BufferGeometry();
    tooth.setAttribute('position', new THREE.Float32BufferAttribute([-.22, .156, -.3, 0, .156, .32, .22, .156, -.3], 3));
    tooth.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    chunked(tooth, new THREE.MeshStandardMaterial({ color: '#f0efe8', roughness: .7, side: THREE.DoubleSide }), this.teeth, along, 1, false);

    // lit signs and posters: one canvas each
    this.signMeshes = []; const signMats = {};
    for (const s of this.signs) {
      const key = [s.kind, s.text, s.bg, s.fg, s.w, s.h].join('|');                // identical signs (the trucks) share one canvas
      const mat = s.kind === 'panel' ? (signMats[key] ||= new THREE.MeshBasicMaterial({ map: signTexture(s), toneMapped: false })) : new THREE.MeshBasicMaterial({ map: signTexture(s), toneMapped: false });
      for (const back of s.double ? [false, true] : [false]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
        const off = back ? (s.back ? -.16 : -.01) : 0;
        m.position.set(s.x + Math.sin(s.rot) * off, s.y, s.z + Math.cos(s.rot) * off);
        m.rotation.y = s.rot + (back ? Math.PI : 0);
        bakeObject(m);
        this.scene.add(m); this.signMeshes.push(m);
      }
    }
    // shop boards: every name painted once on a shared canvas, all boards in one mesh
    if (this.shopSigns.length) {
      const n = SHOPS.length, RW = 512, RH = 80, cv = document.createElement('canvas');
      cv.width = RW; cv.height = RH * n;
      const g = cv.getContext('2d');
      SHOPS.forEach(([text, bg, fg], i) => paintPanel(g, 0, i * RH, RW, RH, text, bg, fg));
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const L = this.shopSigns.length, pos = new Float32Array(L * 12), uv = new Float32Array(L * 8), idx = [];
      this.shopSigns.forEach((s, k) => {
        const rx = Math.cos(s.rot) * s.w / 2, rz = -Math.sin(s.rot) * s.w / 2, hh = s.h / 2;
        pos.set([s.x - rx, s.y - hh, s.z - rz, s.x + rx, s.y - hh, s.z + rz, s.x + rx, s.y + hh, s.z + rz, s.x - rx, s.y + hh, s.z - rz], k * 12);
        const v0 = 1 - (s.i + 1) / n, v1 = 1 - s.i / n;
        uv.set([0, v0, 1, v0, 1, v1, 0, v1], k * 8);
        const b = k * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx); warpGeometry(geo);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.userData.warped = true;
      this.scene.add(m); this.signMeshes.push(m);
    }
    this.buildRides();
    // night glow: soft additive sprites on every lamp head and sign
    const glowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    const glowPoints = (list, size) => {
      const pos = new Float32Array(list.length * 3), cols = new Float32Array(list.length * 3);
      list.forEach((l, i) => { pos.set([l.x, l.y, l.z], i * 3); col.set(l.c); cols.set([col.r, col.g, col.b], i * 3); });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const mat = new THREE.PointsMaterial({ size, map: glowTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      warpGeometry(geo);
      const pts = new THREE.Points(geo, mat); pts.visible = false; pts.userData.warped = true;
      this.scene.add(pts);
      return pts;
    };
    this.glowLayers = [
      glowPoints(this.lamps.map(l => ({ x: l.x + Math.sin(l.rot) * .78, y: 4.45, z: l.z + Math.cos(l.rot) * .78, c: '#ffcf8a' })), 4.5),
      glowPoints(this.glows, 7),
    ];


    // Amsterdammertjes
    const bol = mergeColored([[cyl(.075, .085, .85, 0, .425, 0, 8), '#5a2a20'], [sph(.09, 0, .86, 0, 8, 6), '#5a2a20'], [cyl(.088, .088, .05, 0, .62, 0, 8), '#d8c9a8']]);
    chunked(bol, VC(), this.bollards, along, 1, false);

    // trees: trunk with a few branches, crown of three overlapping clumps
    const trunk = mergeColored([
      [cyl(.12, .2, 2.4, 0, 1.2, 0, 7), '#4a3a2c'],
      [tube(new THREE.Vector3(0, 2, 0), new THREE.Vector3(.6, 2.9, .2), .07), '#4a3a2c'],
      [tube(new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(-.5, 3.1, -.3), .06), '#4a3a2c'],
    ]);
    const tree = (t, m) => placeMatrix(t.x, 0, t.z, 0, t.s, t.s, t.s, m);
    chunked(trunk, VC(), this.trees.map(t => ({ ...t, c: null })), tree, 4);
    const crown = mergeColored([
      [new THREE.IcosahedronGeometry(1.5, 1).translate(0, 3.6, 0), '#ffffff'],
      [new THREE.IcosahedronGeometry(1.1, 1).translate(.8, 3.1, .3), '#e6e6e6'],
      [new THREE.IcosahedronGeometry(1.15, 1).translate(-.7, 3.3, -.4), '#d9d9d9'],
      [new THREE.IcosahedronGeometry(.9, 1).translate(.1, 4.6, .2), '#f2f2f2'],
    ]);
    chunked(crown, fadeNearCamera(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })), this.trees, tree, 4);
  }

  stream(cam) {
    let n = 0;
    for (const c of this.chunks) {
      const dx = Math.max(c.minX - cam.x, 0, cam.x - c.maxX), dz = Math.max(c.minZ - cam.z, 0, cam.z - c.maxZ);
      c.mesh.visible = dx * dx + dz * dz < VIEW * VIEW;
      if (c.mesh.visible) n++;
    }
    this.visibleChunks = n;
  }
  // dusk → night: signs light up, lamp heads get a halo
  setNight(n) {
    for (const m of this.signMeshes) m.material.color.setScalar(.8 + .2 * n);
    for (const p of this.glowLayers) { p.visible = n > .02; p.material.opacity = n * .85; }
    if (this.bulbMat) this.bulbMat.color.setScalar(.75 + .6 * n);
  }

  // ---------- the fair: moving rides ----------
  buildRides() {
    const R = this.rideSpecs; if (!R) return;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), mat = VC();
    const bulb = this.bulbMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const mesh = (parts, m = mat) => { const o = new THREE.Mesh(mergeColored(parts), m); o.castShadow = true; return o; };
    const add = (g, x, z, update) => { g.position.x = x; g.position.z = z; bakeObject(g); this.scene.add(g); this.rides.push({ g, x, z, update }); };
    const wedges = (r0, r1, h, y, n, a, b) => Array.from({ length: n }, (_, k) =>
      [new THREE.CylinderGeometry(r0, r1, h, 2, 1, false, k / n * Math.PI * 2, Math.PI * 2 / n).translate(0, y, 0), k % 2 ? a : b]);
    const ring = (r, y, n, size = .12) => Array.from({ length: n }, (_, k) =>
      [sph(size, Math.sin(k / n * Math.PI * 2) * r, y, Math.cos(k / n * Math.PI * 2) * r, 6, 4), POSTER[k % POSTER.length]]);

    // reuzenrad: 16 gondolas that stay level while the wheel turns about the x axis
    {
      const g = new THREE.Group(), H = 13, RAD = 10.5, NG = 16, legs = [], rim = [], lights = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push([tube(V(sx * 2.4, 0, sz * 4.2), V(sx * 1.1, H, 0), .16), '#e9ecef']);
      legs.push([cyl(.25, .25, 3, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(0, H, 0), '#5a6168']);
      g.add(mesh(legs));
      const pts = n => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; });
      for (const fx of [-.8, .8]) {
        const ps = pts(32);
        ps.forEach(([s, c], k) => { const [s2, c2] = ps[(k + 1) % 32]; rim.push([tube(V(fx, s * RAD, c * RAD), V(fx, s2 * RAD, c2 * RAD), .09, 5), '#f4f1ea']); });
        for (const [s, c] of pts(NG)) rim.push([tube(V(fx, 0, 0), V(fx, s * RAD, c * RAD), .05, 4), '#d8d2c4']);
        ps.forEach(([s, c], k) => lights.push([sph(.13, fx * 1.15, s * RAD, c * RAD, 6, 4), POSTER[k % POSTER.length]]));
        for (const [s, c] of pts(NG)) lights.push([sph(.1, fx * 1.1, s * RAD * .55, c * RAD * .55, 6, 4), '#ffe6a0']);
      }
      for (const [s, c] of pts(NG)) rim.push([tube(V(-.8, s * RAD, c * RAD), V(.8, s * RAD, c * RAD), .06, 4), '#f4f1ea']);
      const wheel = new THREE.Group(); wheel.position.y = H;
      wheel.add(mesh(rim)); wheel.add(mesh(lights, bulb));
      g.add(wheel);
      const cols = ['#c0392b', '#2b6cb0', '#e3b11c', '#3c7a4d', '#8e44ad', '#ff6a2b', '#2fb3ff', '#ff3fa4'];
      const gond = cols.map(c => mergeColored([
        [gbox(1.1, 1, 1.2, 0, -1.25, 0), c], [gbox(1.3, .12, 1.4, 0, -.68, 0), '#f4f1ea'], [gbox(1.15, .4, 1.25, 0, -1.65, 0), '#2b3034'],
        [cyl(.04, .04, .7, 0, -.35, 0, 5), '#2b3034'],
      ]));
      const gs = Array.from({ length: NG }, (_, k) => { const m = new THREE.Mesh(gond[k % cols.length], mat); m.castShadow = true; g.add(m); return m; });
      let a = 0;
      add(g, R.wheel.x, R.wheel.z, dt => {
        a += dt * .11; wheel.rotation.x = a;
        gs.forEach((m, k) => { const p = k / NG * Math.PI * 2 - a; m.position.set(0, H + Math.sin(p) * RAD, Math.cos(p) * RAD); });
      });
    }

    // draaimolen: striped roof, a platform of horses going up and down
    {
      const g = new THREE.Group(), spin = new THREE.Group();
      g.add(mesh([[cyl(5.3, 5.5, .5, 0, .25, 0, 24), '#5a3128'], [cyl(.5, .5, 4.4, 0, 2.6, 0, 12), '#c79a4a']]));
      spin.add(mesh([
        [cyl(5, 5, .2, 0, .6, 0, 24), '#e6dcc5'], ...wedges(.3, 5.6, 1.4, 4.9, 12, '#c0392b', '#f4f1ea'),
        [cyl(5.6, 5.6, .5, 0, 4, 0, 24), '#e3b11c'], [sph(.35, 0, 5.8, 0), '#e3b11c'],
        ...Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; return [cyl(.04, .04, 3.4, Math.sin(a) * 3.6, 2.3, Math.cos(a) * 3.6, 5), '#d8c9a8']; }),
      ]));
      spin.add(mesh(ring(5.65, 3.75, 32), bulb));
      const horseCols = ['#f4f1ea', '#1c1c1c', '#c79a4a', '#9c5a3c'];
      const horses = Array.from({ length: 8 }, (_, k) => {
        const c = horseCols[k % 4], a = k / 8 * Math.PI * 2;
        const m = mesh([
          [gbox(.34, .42, 1.1, 0, 0, 0), c], [gbox(.24, .5, .3, 0, .35, .55), c], [gbox(.22, .22, .45, 0, .62, .72), c],
          ...[[-.12, .4], [.12, .4], [-.12, -.4], [.12, -.4]].map(([lx, lz]) => [gbox(.08, .55, .08, lx, -.42, lz), c]),
          [gbox(.36, .1, .4, 0, .25, -.05), '#c0392b'],
        ]);
        m.position.set(Math.sin(a) * 3.6, 1.6, Math.cos(a) * 3.6); m.rotation.y = a + Math.PI / 2;
        spin.add(m); return m;
      });
      g.add(spin);
      let t = 0;
      add(g, R.carousel.x, R.carousel.z, dt => {
        t += dt; spin.rotation.y = t * .5;
        horses.forEach((m, k) => { m.position.y = 1.6 + Math.sin(t * 2.2 + k * 1.7) * .35; });
      });
    }

    // zweefmolen: the crown spins up, the chairs swing out, it slows down and stops
    {
      const g = new THREE.Group(), top = new THREE.Group(), TOP = 7, ARM = 2.8, CH = 4.8, NS = 12;
      g.add(mesh([[cyl(1.2, 1.4, .6, 0, .3, 0, 12), '#5a6168'], [cyl(.45, .55, TOP + 1, 0, (TOP + 1) / 2, 0, 12), '#2b6cb0']]));
      top.position.y = TOP;
      top.add(mesh([...wedges(.4, 3.4, 1.4, 1.2, 12, '#ffc917', '#2b6cb0'), [cyl(3.2, 3.2, .4, 0, .3, 0, 24), '#f4f1ea']]));
      top.add(mesh(ring(3.3, .05, 24), bulb));
      const seat = mergeColored([[cyl(.015, .015, CH, -.18, -CH / 2, 0, 3), '#8a9298'], [cyl(.015, .015, CH, .18, -CH / 2, 0, 3), '#8a9298'],
        [gbox(.5, .08, .45, 0, -CH, 0), '#c0392b'], [gbox(.5, .45, .06, 0, -CH + .24, -.2), '#c0392b']]);
      const arms = Array.from({ length: NS }, (_, k) => {
        const a = k / NS * Math.PI * 2, piv = new THREE.Group(), arm = new THREE.Group();
        piv.rotation.y = a; arm.position.z = ARM; piv.add(arm); top.add(piv);
        const m = new THREE.Mesh(seat, mat); m.castShadow = true; arm.add(m);
        return arm;
      });
      g.add(top);
      let t = 0, a = 0;
      add(g, R.swing.x, R.swing.z, dt => {
        t = (t + dt) % 40;
        const w = 1.6 * (t < 6 ? t / 6 : t < 26 ? 1 : t < 32 ? 1 - (t - 26) / 6 : 0);
        a += w * dt; top.rotation.y = a;
        const tilt = Math.atan(w * w * (ARM + 2) / 9.8);
        top.position.y = TOP + w * .6;
        for (const arm of arms) arm.rotation.x += (-tilt - arm.rotation.x) * Math.min(1, dt * 3);
      });
    }

    // botsauto's: six cars wandering the floor, each on its own looping path
    {
      const g = new THREE.Group(), cars = [];
      const cols = ['#c0392b', '#2b6cb0', '#e3b11c', '#3c7a4d', '#ff3fa4', '#ff6a2b'];
      cols.forEach((c, k) => {
        const m = mesh([[gbox(1.2, .45, 1.7, 0, .45, 0), c], [gbox(1.4, .25, 1.9, 0, .25, 0), '#1c1c1c'], [gbox(.9, .35, .5, 0, .85, -.45), c],
          [cyl(.025, .025, 3.6, 0, 2.6, -.55, 4), '#8a9298']]);
        g.add(m);
        cars.push({ m, ax: .35 + k * .07, az: .5 + k * .05, px: k * 1.3, pz: k * .7, last: null });
      });
      let t = 0;
      add(g, R.bumper.x, R.bumper.z, dt => {
        t += dt;
        for (const c of cars) {
          const x = Math.sin(t * c.ax + c.px) * 6.4, z = Math.sin(t * c.az + c.pz) * 5;
          if (c.last) { const dx = x - c.last[0], dz = z - c.last[1]; if (dx * dx + dz * dz > 1e-6) c.m.rotation.y = Math.atan2(dx, dz); }
          c.m.position.set(x, .15, z); c.last = [x, z];
        }
      });
    }
  }
  // rides move only when you are close enough to see them
  animate(dt, cam) {
    for (const r of this.rides) {
      const near = Math.hypot(r.x - cam.x, r.z - cam.z) < VIEW + 50;
      r.g.visible = near;
      if (near) r.update(dt);
    }
  }

  // The map is drawn in the curved city: every rectangle becomes a bent outline. mapPt() turns a
  // logical position into map pixels (anything drawn on the minimap or the phone goes through it).
  renderMap() {
    const k = this.mapScale, cv = document.createElement('canvas');
    const edge = rectOutline(0, 0, SIZE + 60, SIZE + 60, 10);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < edge.length; i++) { lo = Math.min(lo, edge[i]); hi = Math.max(hi, edge[i]); }
    const o = lo - 10;
    cv.width = cv.height = Math.ceil((hi - lo + 20) * k);
    const g = cv.getContext('2d');
    g.fillStyle = '#7d8b6c'; g.fillRect(0, 0, cv.width, cv.height);
    for (const r of [...this.mapRects].sort((a, b) => a.layer - b.layer)) {
      g.fillStyle = r.color;
      this.mapPath(g, r, o, k);
      g.fill();
    }
    this.mapOrigin = o;   // world coord at canvas pixel 0
    return cv;
  }
  mapPath(g, r, o, k, step = 8) {
    const pts = rectOutline(r.x, r.z, r.w, r.d, step);
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo((pts[i] - o) * k, (pts[i + 1] - o) * k);
    g.closePath();
  }
  mapPt(x, z) { const w = warp(x, z); return w; }
}
