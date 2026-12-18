import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { lineC, OFF, HWY_X, HWY_Z, EXITS } from './world.js';
import { makeCar, WHEEL_R } from './models/car.js';
import { mergeColored, box, cyl } from './geo.js';
import { bakeObject } from './warp.js';

// De snelweg: cars and Simon Loos trucks on A7 and A42, out of one tunnel and into another,
// with traffic lights at the four exits. Every vehicle follows a fixed path (a polyline that
// bends through knooppunt De Knoop), keeps its distance to whatever is in its lane ahead (another
// car, you, a walker on the zebra) and stops for a red light. Walk into the lane and they brake
// and hoot; stand still in front of one doing 100 and it hurts.
const L1 = 2.25, L2 = 5.55;                  // lane centres from the middle: fast lane, slow lane
const END = 42;                              // vehicles appear and vanish this far out, in the dark of the tunnels
const CYCLE = 32, GREEN = 19, AMBER = 2.5;   // motorway green 0-19 s, amber, then red; side streets green 22.5-31
const STOP = 10.5;                           // stop line, from the middle of the crossing
const CARS = 16, TRUCKS = 5, VIS = 230;
const PAINT = ['#111417', '#1d2a3a', '#e9ecef', '#5a6168', '#7a1a1a', '#0f2a1f', '#c9ccd0', '#2b4a8a', '#8a6a3a'];

export function lightPhase(t) {
  const c = ((t % CYCLE) + CYCLE) % CYCLE;
  return { hwy: c < GREEN ? 'green' : c < GREEN + AMBER ? 'amber' : 'red', cross: c > GREEN + AMBER + 1 && c < CYCLE - 1 ? 'green' : 'red' };
}

// ---------- paths ----------
function bez(out, a, c, b, n = 8) {
  for (let k = 1; k <= n; k++) {
    const t = k / n, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
}
function routes() {
  const hx = lineC(HWY_X), hz = lineC(HWY_Z), far = END - OFF;          // far: |coordinate| of a tunnel end
  const list = [];
  // No left turns at De Knoop, so no two routes cross: A7 southbound bends right into A42 west
  // (giving way to the westbound lane it merges into), A42 westbound can bend right up A7 north,
  // and both A42 directions run straight through.
  for (const L of [L1, L2]) {
    const R = L === L1 ? 9 : 6;
    { const p = [[hx - L, -far], [hx - L, hz - L - R]]; bez(p, p[1], [hx - L, hz - L], [hx - L - R, hz - L]); p.push([-far, hz - L]);
      list.push({ p, L, w: 1.5, merge: { s: hz - L - R + far, x0: hx - L - R - 4, x1: hx + 40, z: hz - L } }); }
    list.push({ p: [[-far, hz + L], [far, hz + L]], L, w: 2 });
    list.push({ p: [[far, hz - L], [-far, hz - L]], L, w: 2 });
    { const p = [[far, hz - L], [hx + L + R, hz - L]]; bez(p, p[1], [hx + L, hz - L], [hx + L, hz - L - R]); p.push([hx + L, -far]); list.push({ p, L, w: 1.5 }); }
  }
  // cumulative lengths, and where each route crosses an exit (s of its stop line)
  for (const r of list) {
    r.s = [0];
    for (let k = 1; k < r.p.length; k++) r.s.push(r.s[k - 1] + Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1]));
    r.len = r.s[r.s.length - 1];
    r.stops = [];
    for (const [i, j] of EXITS) {
      const X = lineC(i), Z = lineC(j);
      for (let k = 1; k < r.p.length; k++) {
        const [ax, az] = r.p[k - 1], [bx, bz] = r.p[k], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((X - ax) * dx + (Z - az) * dz) / l2));
        if (Math.hypot(ax + dx * t - X, az + dz * t - Z) < 7.5) { r.stops.push(r.s[k - 1] + t * Math.sqrt(l2) - STOP); break; }
      }
    }
  }
  return list;
}

// ---------- vehicles ----------
let truckGeo = null, truckSign = null;
function makeTruck() {
  const W = '#f4f4f2', BLUE = '#0a3d8f', RED = '#e63312', T = '#151515';
  truckGeo ||= mergeColored([
    [box(2.55, 2.75, 13.6, 0, 2.62, -1.6), W], [box(2.57, .22, 13.6, 0, 1.43, -1.6), RED], [box(2.57, .1, 13.6, 0, 4.0, -1.6), BLUE],
    [box(2, .35, 15.4, 0, .9, -.4), '#2a2d30'],
    [box(2.5, 2.65, 2.4, 0, 2.22, 6.9), W], [box(2.52, .75, 2.42, 0, .93, 6.9), BLUE], [box(2.3, .5, .2, 0, 3.7, 6.5), W],
    [box(2.2, 1.05, .04, 0, 2.7, 8.12), '#24323e'], [box(1.6, .3, .04, 0, 1.0, 8.12), '#3a3f44'],
    [box(.35, .14, .04, .95, .85, 8.13), '#fff6d8'], [box(.35, .14, .04, -.95, .85, 8.13), '#fff6d8'],
    [box(2.5, .25, .1, 0, 1.05, -8.45), '#c62f22'],
    ...[7.6, 6.1, -5.6, -6.9, -8.0].map(z => [box(2.6, .95, .95, 0, .475, z), T]),
  ]);
  if (!truckSign) {
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 108;
    const g = cv.getContext('2d');
    g.fillStyle = W; g.fillRect(0, 0, 768, 108);
    g.fillStyle = BLUE; g.font = '900 78px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SIMON LOOS', 384, 58);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    truckSign = new THREE.MeshBasicMaterial({ map: tex });
  }
  const g = new THREE.Group(), body = new THREE.Mesh(truckGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }));
  body.castShadow = true; g.add(body);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.27), truckSign);
    m.position.set(s * 1.29, 2.75, -1.6); m.rotation.y = s * Math.PI / 2; g.add(m);
  }
  return { group: g, wheels: [], lights: () => {} };
}

export class Highway {
  constructor(scene, world, audio) {
    Object.assign(this, { scene, world, audio });
    this.routes = routes();
    this.total = this.routes.reduce((s, r) => s + r.w, 0);
    this.t = 0; this.v = [];
    for (let k = 0; k < CARS + TRUCKS; k++) {
      const truck = k >= CARS, m = truck ? makeTruck() : makeCar(PAINT[k % PAINT.length]);
      scene.add(m.group);
      const v = { m, truck, len: truck ? 16.6 : 4.7, x: 0, z: 0, h: 0, speed: 0, s: 0, wait: 0, honk: 0, braking: false, lit: -1 };
      this.pick(v);
      v.s = Math.random() * v.r.len * .9;                         // spread out along the roads at the start
      this.v.push(v);
    }
    this.buildLights();
  }

  pick(v) {
    let r;
    do {
      let x = Math.random() * this.total;
      for (r of this.routes) if ((x -= r.w) <= 0) break;
    } while (v.truck && r.L !== L2);                              // trucks keep right
    v.r = r; v.s = 0; v.k = 1;
    v.cruise = v.truck ? 18 + Math.random() * 3 : r.L === L1 ? 26 + Math.random() * 5 : 21 + Math.random() * 3;
    v.speed = v.cruise;
  }

  // position and heading at distance s along the route
  at(r, s, out) {
    let k = 1;
    while (k < r.s.length - 1 && r.s[k] < s) k++;
    const a = r.p[k - 1], b = r.p[k], t = Math.max(0, Math.min(1, (s - r.s[k - 1]) / (r.s[k] - r.s[k - 1] || 1)));
    out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t;
    return out;
  }

  // one traffic light per approach at every exit: the motorway lights on the ends of the middle
  // barrier, the side-street lights on the right-hand pavement corner
  buildLights() {
    const mat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    this.lampMats = { hwy: [mat('#ff2a1a'), mat('#ffb000'), mat('#22e05a')], cross: [mat('#ff2a1a'), mat('#ffb000'), mat('#22e05a')] };
    const pole = mergeColored([[cyl(.07, .08, 3.4, 0, 1.7, 0, 8), '#2b3034'], [box(.38, 1.05, .3, 0, 3.6, 0), '#1c1c1c'], [box(.5, 1.2, .04, 0, 3.6, -.17), '#f4f1ea']]);
    const dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 });
    const lamp = new THREE.SphereGeometry(.11, 10, 6);
    const add = (x, z, rot, kind) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(pole, dark));
      this.lampMats[kind].forEach((m, k) => { const s = new THREE.Mesh(lamp, m); s.position.set(0, 3.95 - k * .34, .16); g.add(s); });
      g.position.set(x, 0, z); g.rotation.y = rot;
      bakeObject(g); this.scene.add(g);
    };
    for (const [i, j] of EXITS) {
      const X = lineC(i), Z = lineC(j);
      if (j === HWY_Z) {          // A42: east-west motorway, side street north-south
        add(X - 9, Z, -Math.PI / 2, 'hwy'); add(X + 9, Z, Math.PI / 2, 'hwy');
        add(X - 7.3, Z - 10.8, Math.PI, 'cross'); add(X + 7.3, Z + 10.8, 0, 'cross');
      } else {                    // A7: north-south motorway, side street east-west
        add(X, Z - 9, Math.PI, 'hwy'); add(X, Z + 9, 0, 'hwy');
        add(X - 10.8, Z + 7.3, -Math.PI / 2, 'cross'); add(X + 10.8, Z - 7.3, Math.PI / 2, 'cross');
      }
    }
  }
  setLights(ph) {
    const on = { red: 0, amber: 1, green: 2 }, BRIGHT = ['#ff2a1a', '#ffb000', '#22e05a'], DIM = ['#3a0d0a', '#3a2a00', '#0a2a12'];
    for (const kind of ['hwy', 'cross']) this.lampMats[kind].forEach((m, k) => m.color.set(k === on[ph[kind]] ? BRIGHT[k] : DIM[k]));
  }

  // o: { player, npcs, traffic, police, camPos, night, onHit }
  update(dt, o) {
    this.t += dt;
    const ph = lightPhase(this.t);
    if (ph.hwy !== this.lastHwy || ph.cross !== this.lastCross) { this.lastHwy = ph.hwy; this.lastCross = ph.cross; this.setLights(ph); }
    const p = o.player.position, ahead = { x: 0, z: 0 }, hx = lineC(HWY_X), hz = lineC(HWY_Z);
    const nearRoad = (x, z) => Math.abs(z - hz) < 9 || (Math.abs(x - hx) < 9 && z < hz + 9);
    // everything a driver brakes for: other vehicles, you, walkers, cyclists, BOAs
    const obst = [];
    if (p.y < 2.5) obst.push({ x: p.x, z: p.z, r: 1, you: true });
    for (const n of o.npcs?.list || []) if (n.state !== 'off' && nearRoad(n.x, n.z)) obst.push({ x: n.x, z: n.z, r: .5 });
    for (const r of o.traffic?.riders || []) if (nearRoad(r.x, r.z)) obst.push({ x: r.x, z: r.z, r: .7 });
    for (const b of o.police?.boas || []) if (!b.gone && nearRoad(b.x, b.z)) obst.push({ x: b.x, z: b.z, r: .7 });
    for (const c of o.streetCars?.list || []) if (!c.sleep && nearRoad(c.x, c.z)) obst.push({ x: c.x, z: c.z, r: 2.3 });     // a car from town crossing at an exit
    for (const v of this.v) {
      if (v.wait > 0) { v.wait -= dt; v.m.group.visible = false; continue; }
      const r = v.r;
      this.at(r, v.s, v); this.at(r, Math.min(r.len, v.s + 2.5), ahead);
      const hdx = ahead.x - v.x, hdz = ahead.z - v.z, hl = Math.hypot(hdx, hdz) || 1, fx = hdx / hl, fz = hdz / hl;
      // the gap to the nearest thing in this lane ahead
      let gap = Infinity, you = false;
      const look = Math.max(30, v.speed * 2.2);
      const test = (x, z, half, isYou) => {
        const dx = x - v.x, dz = z - v.z, a = dx * fx + dz * fz;
        if (a <= -1 || a > look) return;
        if (Math.abs(dx * fz - dz * fx) > 1.5 + half) return;
        const g = a - v.len / 2 - half;
        if (g < gap) { gap = g; you = !!isYou; }
      };
      for (const w of this.v) if (w !== v && w.wait <= 0) {
        const dx = w.x - v.x, dz = w.z - v.z;
        if (dx * dx + dz * dz < look * look && (Math.sin(w.h) * fx + Math.cos(w.h) * fz) > .3) test(w.x, w.z, w.len / 2);
      }
      for (const b of obst) test(b.x, b.z, b.r, b.you);
      // red (or amber, if there is still room to stop) at the next exit: front bumper on the line
      if (ph.hwy !== 'green') for (const sl of r.stops) {
        const d = sl - v.s - v.len / 2;
        if (d < 0) continue;
        if (d < 90 && (ph.hwy === 'red' || d > v.speed * v.speed / 12)) gap = Math.min(gap, d);
        break;
      }
      // merging into A42 west at De Knoop: wait while something comes along that lane
      if (r.merge) {
        const d = r.merge.s - v.s - v.len / 2;
        if (d > -.5 && d < 45 && this.v.some(w => w !== v && w.wait <= 0 && !w.r.merge && Math.abs(w.z - r.merge.z) < 1.2 && w.x > r.merge.x0 && w.x < r.merge.x1 && Math.sin(w.h) < -.5))
          gap = Math.min(gap, Math.max(0, d));
      }
      const allowed = gap === Infinity ? v.cruise : Math.sqrt(2 * 7 * Math.max(0, gap - 2.5));
      const target = Math.min(v.cruise * (this.jam ?? 1), allowed);                // rush hour: it crawls
      v.braking = target < v.speed - .5;
      v.speed = target < v.speed ? Math.max(target, v.speed - 9 * dt) : Math.min(target, v.speed + 3 * dt);
      if (you && gap < 22 && v.speed > 4 && v.honk <= 0) { v.honk = 3; this.audio?.play('horn', v.x, v.z); }
      v.honk = Math.max(0, v.honk - dt);
      // run into you anyway: you get thrown aside
      const dx = p.x - v.x, dz = p.z - v.z, a = dx * fx + dz * fz, lat = dx * fz - dz * fx;
      if (p.y < 2 && Math.abs(a) < v.len / 2 + .5 && Math.abs(lat) < 1.35) {
        const side = lat >= 0 ? 1 : -1, push = 1.45 - Math.abs(lat);
        p.x += fz * side * push; p.z -= fx * side * push;
        if (v.speed > 6 && (this.hitCool || 0) <= 0) { this.hitCool = 1.5; o.onHit?.(v.speed); }
        v.speed = Math.min(v.speed, 2);
      }
      v.s += v.speed * dt;
      if (v.s >= r.len) {                                          // into the dark: come back out somewhere else
        this.pick(v); v.wait = .5 + Math.random() * 3 + (1 - (this.busy ?? 1)) * Math.random() * 40;   // quiet hours: long gaps (citylife busy)
        const [sx, sz] = v.r.p[0];
        if (this.v.some(w => w !== v && w.wait <= 0 && w.r.p[0][0] === sx && w.r.p[0][1] === sz && w.r.L === v.r.L && w.s < 30)) v.wait += 3;
        continue;
      }
      v.h = Math.atan2(fx, fz);
      const g = v.m.group, near = Math.hypot(v.x - o.camPos.x, v.z - o.camPos.z) < VIS;
      g.visible = near;
      if (!near) continue;
      g.position.set(v.x, 0, v.z); g.rotation.set(0, v.h, 0);
      for (const w of v.m.wheels) w.spin.rotation.x += v.speed * dt / WHEEL_R;
      const lit = (o.night > .3 ? 1 : 0) + (v.braking ? 2 : 0);
      if (lit !== v.lit) { v.lit = lit; v.m.lights(lit & 1, lit & 2); }
    }
    this.hitCool = Math.max(0, (this.hitCool || 0) - dt);
  }

  // for the minimap
  dots() { return this.v.filter(v => v.wait <= 0); }
}
