import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// The street plan. The game simulates the city on a simple logical grid (that is what keeps
// the BOAs, cyclists and walkers on their lanes and the collisions exact), and this warp turns
// that grid into the city you actually see:
//   1. rings: east-west streets become concentric arcs around a far-away centre to the north,
//      north-south streets fan out from it, like a Dutch grachtengordel;
//   2. rounding: the square outline is pulled towards a disc, so the corners curve away;
//   3. meander: a gentle irregular wobble so no street is a perfect arc.
// Everything that is drawn goes through warp(): instanced buildings and streets (rotated to
// follow the street they stand on), people, bikes, BOAs, the camera and both maps.
const R0 = 2200;           // radius of the ring through the middle of town (m)
const RN = 300;            // half-size used to normalise the rounding
const BETA = .55;          // 0 = square city, 1 = fully round
const H = .5;              // finite-difference step for the local frame (m)

// Flat: the low-poly test world (lowpoly.js) is a real, straight city of its own; while you are
// in it nothing is bent (warp is the identity, so frameAt, the camera and the maps are too).
let FLAT = false;
export const setFlat = v => { FLAT = v; };

export function warp(x, z, out = { x: 0, z: 0 }) {
  if (FLAT) { out.x = x; out.z = z; return out; }
  const r = R0 - z, phi = x / R0;
  let X = r * Math.sin(phi), Z = R0 - r * Math.cos(phi);
  const u = X / RN, v = Z / RN;
  const eu = u * Math.sqrt(Math.max(.05, 1 - v * v / 2)), ev = v * Math.sqrt(Math.max(.05, 1 - u * u / 2));
  X += (eu - u) * RN * BETA; Z += (ev - v) * RN * BETA;
  const mx = 5 * Math.sin(Z / 83 + 1.3) + 2.5 * Math.sin((X + Z) / 47 + .7);
  const mz = 5 * Math.sin(X / 97 + .4) + 2.5 * Math.sin((X - Z) / 53 + 2.1);
  out.x = X + mx; out.z = Z + mz;
  return out;
}

const _a = { x: 0, z: 0 }, _b = { x: 0, z: 0 }, _c = { x: 0, z: 0 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Local frame at a logical point: where it lands, what the logical x and z axes become
// (a = image of +x, b = image of +z, both per metre) and th, the heading rotation to add
// to anything standing there (rotation.y += th).
export function frameAt(x, z, f = {}) {
  warp(x, z, _c); warp(x + H, z, _a); warp(x, z + H, _b);
  f.x = _c.x; f.z = _c.z;
  f.ax = (_a.x - _c.x) / H; f.az = (_a.z - _c.z) / H;
  f.bx = (_b.x - _c.x) / H; f.bz = (_b.z - _c.z) / H;
  const tx = Math.atan2(f.ax, f.az) - Math.PI / 2, tz = Math.atan2(f.bx, f.bz);
  f.thx = tx; f.thz = tz; f.th = tz + wrap(tx - tz) / 2;
  f.la = Math.hypot(f.ax, f.az); f.lb = Math.hypot(f.bx, f.bz);
  f.sin = Math.abs(f.ax * f.bz - f.az * f.bx) / (f.la * f.lb || 1);
  return f;
}
export const headingAt = (x, z) => frameAt(x, z, _f).th;
const _f = {};

// world → logical (for clicks on the map): Newton steps on the local frame
export function unwarp(X, Z, out = { x: 0, z: 0 }) {
  let x = X, z = Z;
  for (let i = 0; i < 8; i++) {
    const f = frameAt(x, z, _f), ex = f.x - X, ez = f.z - Z;
    if (ex * ex + ez * ez < 1e-6) break;
    const det = f.ax * f.bz - f.bx * f.az || 1;
    x -= (f.bz * ex - f.bx * ez) / det;
    z -= (-f.az * ex + f.ax * ez) / det;
  }
  out.x = x; out.z = z;
  return out;
}

// Instance transform for a box (x, y, z, size w×h×d, optional own rotation): long boxes line up
// with the street they run along and are stretched to the local scale, so the joints between
// neighbouring pieces stay closed on a curve.
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export function boxMatrix(x, y, z, w, h, d, out, scaled = true) {
  const f = frameAt(x, z, _f);
  let ry, sw = w, sd = d;
  if (w >= d) { ry = f.thx; if (scaled) { sw = w * f.la; sd = d * f.lb * f.sin; } }
  else { ry = f.thz; if (scaled) { sd = d * f.lb; sw = w * f.la * f.sin; } }
  return (out || M).compose(P.set(f.x, y, f.z), Q.setFromAxisAngle(UP, ry), S.set(sw, h, sd));
}
// a thing with its own heading (lamp, car, tree): moved and turned with the street, not stretched
export function placeMatrix(x, y, z, rot, sx, sy, sz, out) {
  const f = frameAt(x, z, _f);
  return (out || M).compose(P.set(f.x, y, f.z), Q.setFromAxisAngle(UP, (rot || 0) + f.th), S.set(sx, sy, sz));
}

// Re-place an instance matrix that was composed in logical space (position + yaw + scale)
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export function warpMatrix(m) {
  m.decompose(_p, _q, _s);
  if (_s.x === 0 && _s.y === 0 && _s.z === 0) return m;
  const f = frameAt(_p.x, _p.z, _f);
  _q.premultiply(Q.setFromAxisAngle(UP, f.th));
  return m.compose(_p.set(f.x, _p.y, f.z), _q, _s);
}
export function warpInstances(im) {
  const m = new THREE.Matrix4();
  for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); im.setMatrixAt(i, warpMatrix(m)); }
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.userData.warped = true;
}

// bend every vertex of a geometry that was built in logical world coordinates
export function warpGeometry(geo) {
  const p = geo.attributes.position, o = { x: 0, z: 0 };
  for (let i = 0; i < p.count; i++) { warp(p.getX(i), p.getZ(i), o); p.setX(i, o.x); p.setZ(i, o.z); }
  p.needsUpdate = true;
  geo.computeBoundingSphere();
  geo.computeBoundingBox?.();
}

// a static scene object placed in logical coordinates: move it once and leave it there
export function bakeObject(o) {
  const f = frameAt(o.position.x, o.position.z, _f);
  o.position.x = f.x; o.position.z = f.z;
  o.quaternion.premultiply(Q.setFromAxisAngle(UP, f.th));
  o.userData.warped = true;
}

// ---------- render pass: the simulation lives in logical space, the picture in warped space ----------
// Every top-level object that is not baked is moved into the warped city right before the
// frame is drawn and put back afterwards, so game code never sees warped coordinates.
// The turn goes back as the exact Euler angles the game set, not as a quaternion: rebuilding the
// angles from a quaternion turns a heading past 90° into (180°, 180° − h, 180°), and the next
// `rotation.y = heading` on top of that faces the other way. That made people (and you) flip
// between two headings from one frame to the next.
const saved = [];
export function pushWarp(scene) {
  saved.length = 0;
  for (const o of scene.children) {
    if (o.userData.warped || o.userData.noWarp) continue;
    if (o.isInstancedMesh) { warpInstances(o); continue; }      // late instanced batches: bake once
    const r = o.rotation;
    saved.push(o, o.position.x, o.position.z, r.x, r.y, r.z);
    const f = frameAt(o.position.x, o.position.z, _f);
    o.position.x = f.x; o.position.z = f.z;
    o.quaternion.premultiply(Q.setFromAxisAngle(UP, f.th));
  }
}
export function popWarp() {
  for (let i = 0; i < saved.length; i += 6) {
    const o = saved[i];
    o.position.x = saved[i + 1]; o.position.z = saved[i + 2];
    o.rotation.set(saved[i + 3], saved[i + 4], saved[i + 5]);
  }
  saved.length = 0;
}

// the camera: moved rigidly with the piece of city around the player (pivot)
const camSave = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
// The camera: its logical spot (already checked against the walls in main.js) is warped exactly
// like the city, so wherever it was clear in the game it is clear in the picture too. It then
// looks at the warped target (the player's head), so the player stays in the middle of the view.
// Without a target (intro drone shots) it keeps its own view, turned with the street below it.
const _t = { x: 0, z: 0 }, _look = new THREE.Vector3();
export function pushCamera(cam, px, pz, look) {
  camSave.p.copy(cam.position); camSave.q.copy(cam.quaternion);
  const f = frameAt(cam.position.x, cam.position.z, _f), th = f.th;
  cam.position.x = f.x; cam.position.z = f.z;
  if (look) {
    warp(look.x, look.z, _t);
    cam.lookAt(_look.set(_t.x, look.y, _t.z));
  } else cam.quaternion.premultiply(Q.setFromAxisAngle(UP, th));
  cam.updateMatrixWorld();
  return frameAt(px, pz, _f);                            // frame at the player, for the sun
}
export function popCamera(cam) {
  cam.position.copy(camSave.p); cam.quaternion.copy(camSave.q);
  cam.updateMatrixWorld();
}

// polygon outline of a logical rectangle, edges subdivided so they follow the curves
export function rectOutline(cx, cz, w, d, step = 6) {
  const nx = Math.max(1, Math.ceil(w / step)), nz = Math.max(1, Math.ceil(d / step)), pts = [], o = { x: 0, z: 0 };
  const x0 = cx - w / 2, z0 = cz - d / 2;
  const add = (x, z) => { warp(x, z, o); pts.push(o.x, o.z); };
  for (let i = 0; i < nx; i++) add(x0 + w * i / nx, z0);
  for (let j = 0; j < nz; j++) add(x0 + w, z0 + d * j / nz);
  for (let i = nx; i > 0; i--) add(x0 + w * i / nx, z0 + d);
  for (let j = nz; j > 0; j--) add(x0, z0 + d * j / nz);
  return pts;
}
