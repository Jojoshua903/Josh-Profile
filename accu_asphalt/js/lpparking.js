import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeCar } from './models/car.js';

const O = 5000;                          // where the low-poly world lies (lowpoly.js)

// P-Centrum: a big car park in the low-poly city, along one of its streets. Cars drive round its
// one-way aisle, look for a free bay, park nose in, stand there a while (then they are like any
// parked car: hold F with a relaisbox to steal one), back out and go round again.
// Everything moves in the lot's own frame (u along the street, v away from it, the entrance at
// u = LW/2, v = 0); lpshops.js puts that frame on the map (s.at, s.T).
export const LW = 36, LD = 30;
const BAY = 2.6, AISLE_LO = 7.5, AISLE_HI = LD - 7, SIDE = 4, MID0 = 11;
const CRUISE = 3.6, MANEUVER = 1.6, GAP = 6.5, CARS = 18;
const COLORS = ['#111417', '#1d2a3a', '#e9ecef', '#5a6168', '#3a0f14', '#0f2a1f', '#8a1c1c', '#c9b27a', '#2b4a7a', '#d8d8d2'];

// the drawn part: asphalt, the lines of every bay, the island kerb, lamps, a ticket barrier and the sign
export function drawLot(s) {
  const E = LW / 2;
  s.box(E, LD / 2, LW, LD, .03, '#3b3e42', { collide: false, mapColor: '#4a4d52', layer: 2, style: 0 });
  const line = (u, v, w, d) => s.box(u, v, w, d, .045, '#e8e6dc', { collide: false, map: false });
  for (const b of bays()) {                                                   // the bay lines
    line(b.u - BAY / 2, b.v, .1, 5);
    line(b.u + BAY / 2, b.v, .1, 5);
  }
  line(E, (AISLE_LO + AISLE_HI) / 2, .14, 1.4);                                // arrows in the aisle: one way
  s.box(E, MID0 + 5.2, LW - 14 - .4, .3, .14, '#9a9a94', { collide: false, map: false });   // the island kerb
  for (const [u, v] of [[1, 1], [LW - 1, 1], [1, LD - 1], [LW - 1, LD - 1], [E, MID0 + 5.2]]) s.lamp(u, v);
  // the barrier at the entrance and the pay machine
  s.box(E + 3.1, 1.2, .5, .5, 1.1, '#ffc917', { mapColor: '#ffc917', layer: 3 });            // the barrier post (the arm: ParkingLot)
  s.box(E - 3.2, 1.2, .7, .5, 1.5, '#2b3a5a', { layer: 3 });
  s.sign(E - 5.4, 3.4, .2, 4.2, 1.4, Math.PI, { kind: 'panel', text: 'P · CENTRUM', bg: '#1f5fbf', fg: '#ffffff' });
  s.poi({ id: 'parking', type: 'parking', name: 'P-Centrum', x: E, z: -1.5, minX: 0, maxX: LW, minZ: 0, maxZ: LD });
}

// bays: { u, v (centre), h (heading parked, nose in), aisle v, row }
function bays() {
  const list = [];
  const row = (u0, u1, v, h, av) => { const n = Math.floor((u1 - u0) / BAY); for (let k = 0; k < n; k++) list.push({ u: u0 + (u1 - u0 - n * BAY) / 2 + (k + .5) * BAY, v, h, av }); };
  row(SIDE + 2.5, LW - SIDE - 2.5, LD - 2.6, 0, AISLE_HI);                    // the back row, from the top aisle
  row(7, LW - 7, MID0 + 5.2 + 2.6, Math.PI, AISLE_HI);                        // the island, top side
  row(7, LW - 7, MID0 + 2.6, 0, AISLE_LO);                                    // the island, bottom side
  return list;
}

// the aisle: a closed loop with rounded corners, sampled every half metre
function loop() {
  const E = LW / 2, C = [[E, AISLE_LO], [LW - SIDE, AISLE_LO], [LW - SIDE, AISLE_HI], [SIDE, AISLE_HI], [SIDE, AISLE_LO]], R = 3.2, pts = [];
  const n = C.length;
  for (let i = 0; i < n; i++) {
    const A = C[(i + n - 1) % n], B = C[i], D = C[(i + 1) % n];
    if (i === 0) { pts.push(B); continue; }                                    // the entrance: straight on
    const a = Math.hypot(B[0] - A[0], B[1] - A[1]), d = Math.hypot(D[0] - B[0], D[1] - B[1]);
    const P0 = [B[0] - (B[0] - A[0]) / a * R, B[1] - (B[1] - A[1]) / a * R], P2 = [B[0] + (D[0] - B[0]) / d * R, B[1] + (D[1] - B[1]) / d * R];
    for (let t = 0; t <= 1; t += .2) pts.push(bez(P0, B, P2, t));
  }
  pts.push(pts[0]);
  const out = [], cum = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, av] = pts[i], [bx, bv] = pts[i + 1], L = Math.hypot(bx - ax, bv - av), m = Math.max(1, Math.ceil(L / .5));
    for (let k = 0; k < m; k++) out.push([ax + (bx - ax) * k / m, av + (bv - av) * k / m]);
  }
  for (let i = 1; i <= out.length; i++) { const [a, b] = out[i - 1], [c, d] = out[i % out.length]; cum.push(cum[i - 1] + Math.hypot(c - a, d - b)); }
  return { pts: out, cum, len: cum[out.length] };
}
const bez = (a, b, c, t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]];
const bezD = (a, b, c, t) => [2 * (1 - t) * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), 2 * (1 - t) * (b[1] - a[1]) + 2 * t * (c[1] - b[1])];

export class ParkingLot {
  // s: the builder with the lot's frame (s.T) still on; lp: the low-poly map
  constructor(s, lp) {
    this.lp = lp; this.w = lp.world; this.T = { ...s.T };
    this.at = (u, v) => { const T = this.T, du = u - T.uc, dv = v - T.v0; return [T.px + du * T.c + dv * T.s, T.pz - du * T.s + dv * T.c]; };
    this.L = loop();
    this.bays = bays().map(b => {
      const [x, z] = this.at(b.u, b.v), along = Math.abs(Math.sin(b.h + this.T.a)) > .7, [cw, cd] = along ? [4.7, 2] : [2, 4.7];
      const col = this.w.collider(x - cw / 2, x + cw / 2, z - cd / 2, z + cd / 2, 1.45); col.off = true;
      return { ...b, col, car: null, s: this.sAt(b.u, b.av) };
    });
    this.list = [];
    // the barrier arm: a red and white pole on the post at the entrance lane, lifted in update
    const E = LW / 2, post = new THREE.Group(), [ax, az] = this.at(E + 3.1, 1.2);
    post.position.set(ax, 1.05, az); post.rotation.y = this.T.a;
    this.arm = new THREE.Group(); post.add(this.arm);
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(.85, .1, .1).translate(-.425 - k * .85, 0, 0), new THREE.MeshStandardMaterial({ color: k % 2 ? '#f4f1ea' : '#e23b2e' }));
      m.castShadow = true; this.arm.add(m);
    }
    lp.extra.add(post); this.lift = 0;
    const free = [...this.bays].sort(() => Math.random() - .5);
    for (let i = 0; i < CARS; i++) {
      const m = makeCar(COLORS[i % COLORS.length]);
      lp.extra.add(m.group);
      const c = { model: m, dyn: m.group, color: COLORS[i % COLORS.length], x: 0, z: 0, rot: 0, gone: true, lot: true, v: 0 };
      if (i < CARS - 5 && free.length) {                                       // most start parked
        const b = free.pop(); b.car = c; c.bay = b; this.park(c, Math.random() * 25);
      } else { c.state = 'cruise'; c.s = (i * 9) % this.L.len; c.want = null; }
      this.list.push(c);
    }
  }
  // nearest point of the loop to (u, v), as a distance along it
  sAt(u, v) {
    let best = 0, bd = Infinity;
    this.L.pts.forEach(([a, b], i) => { const d = (a - u) ** 2 + (b - v) ** 2; if (d < bd) { bd = d; best = i; } });
    return this.L.cum[best];
  }
  pointAt(s) {
    const L = this.L; s = ((s % L.len) + L.len) % L.len;
    let i = 0; while (i < L.pts.length - 1 && L.cum[i + 1] <= s) i++;
    const [a, b] = L.pts[i], [c, d] = L.pts[(i + 1) % L.pts.length], f = (s - L.cum[i]) / ((L.cum[i + 1] - L.cum[i]) || 1);
    return [a + (c - a) * f, b + (d - b) * f];
  }
  park(c, wait, bay) {
    if (bay) c.bay = bay;
    const b = c.bay;
    c.state = 'park'; c.wait = wait; c.u = b.u; c.vv = b.v; c.hl = b.h;
    b.col.off = false; c.col = b.col; c.gone = false;                          // now it can be stolen
  }
  // ---------- in and out from the street ----------
  // The driveway has two lanes: in on the right (u = E + 1.4), out on the left (u = E − 1.4). A car
  // that leaves goes round to the exit, out onto the street and into the map's traffic; one that
  // has been away long enough turns in again when it passes the entrance, waits at the barrier
  // until the aisle is clear and looks for a bay. Far from you, a car that wandered off comes
  // straight back (you can't see that happen).
  local(x, z) { const T = this.T, dx = x - T.px, dz = z - T.pz; return [T.uc + dx * T.c - dz * T.s, T.v0 + dx * T.s + dz * T.c]; }
  street() {
    if (this.st !== undefined) return this.st;
    const lp = this.lp, S = lp.S || 11.4, E = LW / 2, [x, z] = this.at(E, -(S / 2 + 1.6));
    let n = lp.cellAt?.(x - O, z - O);
    if (!n) { let bd = 400; for (const m of lp.net?.values() || []) { const d = (m.x + O - x) ** 2 + (m.z + O - z) ** 2; if (d < bd) { bd = d; n = m; } } }
    const along = (n?.nb || []).filter(m => { const du = (m.x - n.x) * this.T.c - (m.z - n.z) * this.T.s, dv = (m.x - n.x) * this.T.s + (m.z - n.z) * this.T.c; return Math.abs(du) > Math.abs(dv); });
    return this.st = n && along.length ? { n, along, v: this.local(n.x + O, n.z + O)[1] } : null;
  }
  // a run of quadratic curves, driven at speed v; then done()
  follow(c, curves, v, done) { c.state = 'path'; c.curves = curves; c.ci = 0; c.t = 0; c.pv = v; c.done = done; }
  stepPath(c, dt) {
    const P = c.curves[c.ci], L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) + Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) || 1;
    c.t = Math.min(1, c.t + c.pv * dt / L);
    const [u, v] = bez(...P, c.t), [du, dv] = bezD(...P, c.t);
    c.u = u; c.vv = v; if (Math.hypot(du, dv) > 1e-4) c.hl = Math.atan2(du, dv);
    if (c.t >= 1) { c.t = 0; c.onLoop = c.ci === 0 && c.onLoop > 5 ? null : c.onLoop; if (++c.ci >= c.curves.length) c.done(); }
  }
  // the aisle near the entrance is clear (for a car coming in, or one waiting at the barrier)
  clear(s0, s1, me) {
    const len = this.L.len;
    return !this.list.some(o => o !== me && !o.mine && (o.state === 'cruise' || o.state === 'out') && (o.s - s0 + len) % len < s1 - s0);
  }
  // on the street: hand the car to the map's traffic
  toStreet(c) {
    const st = this.street(); if (!st) { this.enterLot(c); return; }
    const B = st.along[Math.floor(Math.random() * st.along.length)], lp = this.lp, m = c.model;
    lp.group.add(c.dyn);                                                       // into the map's own frame
    const t = { g: c.dyn, wheels: m.wheels.map(w => ({ m: w.spin, r: .34 })), x: c.x - O, z: c.z - O, h: c.rot, v: 2, len: 4.7, wid: 2, stuck: 0, ghost: 0,
      cruise: 7 + Math.random() * 1.5, A: st.n, B, C: lp.pickNext(B, st.n), y0: lp.lvl, lotCar: c, lotT: 0 };
    c.state = 'street'; c.tr = t; c.gone = true;
    m.lights(true);
    lp.adopt(t);
  }
  // asked by the traffic every frame for a car of ours: is this where it turns in?
  wantsBack(t) {
    const c = t.lotCar, E = LW / 2, st = this.street();
    if (!st || c.mine) return false;
    const [u, v] = this.local(t.x + O, t.z + O), p = this.lp.player.position;
    const far = Math.hypot(p.x - t.x - O, p.z - t.z - O) > 90 && Math.hypot(p.x - this.at(E, 0)[0], p.z - this.at(E, 0)[1]) > 70;
    if (t.lotT > 150 && far && this.free() && this.list.filter(o => o.state === 'street').length > 3) { t.teleport = true; return true; }
    if (t.lotT < 35 || !this.free()) return false;
    const fu = Math.sin(t.h - this.T.a), ahead = (E + 1.4 - u) * Math.sign(fu);
    return Math.abs(v - st.v) < 5 && Math.abs(fu) > .8 && ahead > 3 && ahead < 11;
  }
  takeBack(t) {
    const c = t.lotCar, E = LW / 2;
    this.lp.extra.add(c.dyn); c.tr = null;
    if (t.teleport) { this.park(c, 5 + Math.random() * 20, this.grab(c)); this.place(c); return; }
    const [u, v] = this.local(t.x + O, t.z + O);
    c.u = u; c.vv = v; c.hl = t.h - this.T.a;
    this.follow(c, [[[u, v], [E + 1.4, v], [E + 1.4, -.6]]], 3, () => this.atBarrier(c));
  }
  free() { return this.bays.some(b => !b.car); }
  grab(c) { const f = this.bays.filter(b => !b.car); const b = f[Math.floor(Math.random() * f.length)]; b.car = c; return b; }
  // at the barrier: up it goes when the aisle is clear, then on into the car park
  atBarrier(c) {
    c.state = 'barrier'; c.wait = 1.2;
  }
  enterLot(c) {
    const E = LW / 2;
    c.onLoop = 4;
    this.follow(c, [[[E + 1.4, -.6], [E + 1.4, AISLE_LO], this.pointAt(5)]], 2.6, () => { c.onLoop = null; c.state = 'cruise'; c.s = 5; c.v = 2; c.want = null; c.laps = 0; c.leave = false; });
  }
  // leaving: from the aisle out through the exit lane onto the street
  leaveLot(c) {
    const E = LW / 2;
    c.onLoop = this.L.len - 5;
    this.follow(c, [[this.pointAt(this.L.len - 5), [E - 1.4, AISLE_LO], [E - 1.4, 2]], [[E - 1.4, 2], [E - 1.4, -1], [E - 1.4, -2.2]]], 2.6, () => this.toStreet(c));
  }
  place(c) { const [x, z] = this.at(c.u, c.vv); c.x = x; c.z = z; c.rot = c.hl + this.T.a; c.dyn.position.set(x, 0, z); c.dyn.rotation.set(0, c.rot, 0); }
  // the path into a bay (forward) or out of it (backward): a curve from the aisle to the bay
  path(b) {
    const back = this.pointAt(b.s - 4.5), acc = [b.u, b.av], end = [b.u, b.v + (b.h === 0 ? -.4 : .4)];
    return [back, acc, end];
  }
  // where every car is on the aisle loop that cars behind it must stop for
  blockers() {
    const out = [];
    for (const c of this.list) {
      if (c.mine || c.state === 'street') continue;
      if (c.state === 'cruise') out.push({ c, s: c.s });
      else if (c.state === 'in' || c.state === 'out') out.push({ c, s: c.bay.s - (c.state === 'in' ? 4.5 * (1 - c.t) : 4.5 * c.t) });
      else if (c.state === 'path' && c.onLoop != null) out.push({ c, s: c.onLoop });
    }
    return out;
  }
  update(dt) {
    const p = this.lp.player.position, T = this.T;
    const pdx = p.x - T.px, pdz = p.z - T.pz, pu = T.uc + pdx * T.c - pdz * T.s, pv = T.v0 + pdx * T.s + pdz * T.c;
    const len = this.L.len, block = this.blockers();
    for (const c of this.list) {
      if (c.mine) { if (c.bay) { c.bay.car = null; c.bay = null; } continue; }  // stolen: not ours any more
      if (c.state === 'street') continue;                                    // out in the traffic (lowpoly.js drive)
      const me = Math.hypot(pu - c.u, pv - c.vv);
      if (c.state === 'barrier') {
        // the barrier goes up when the aisle by the entrance is clear
        if ((c.wait -= dt) <= 0 && me > 3 && !this.list.some(o => o !== c && !o.mine && o.state === 'cruise' && (o.s + 7) % len < 15)) this.enterLot(c);
      } else if (c.state === 'path') {
        if (me > 3) this.stepPath(c, dt);                                     // you in the way: it waits
      } else if (c.state === 'park') {
        if ((c.wait -= dt) > 0) continue;
        // back out when the aisle behind is clear
        const s0 = c.bay.s;
        if (block.some(o => o.c !== c && o.c.state === 'cruise' && ((s0 - o.s + len) % len < 11 || (o.s - s0 + len) % len < 2))) { c.wait = .5; continue; }
        if (me < 5) { c.wait = .5; continue; }
        c.bay.col.off = true; c.gone = true; c.state = 'out'; c.t = 0; c.P = this.path(c.bay);
      } else if (c.state === 'in' || c.state === 'out') {
        if (me < 3) continue;                                                   // you're in the way: wait
        const P = c.P, len2 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) + Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
        c.t = Math.min(1, c.t + MANEUVER * dt / len2 * (c.state === 'out' ? 1.4 : 1));
        const t = c.state === 'in' ? c.t : 1 - c.t, [u, v] = bez(...P, t), [du, dv] = bezD(...P, t);
        c.u = u; c.vv = v; c.hl = Math.atan2(du, dv);
        if (c.t >= 1) {
          if (c.state === 'in') this.park(c, 12 + Math.random() * 30);
          else { c.state = 'cruise'; c.s = c.bay.s - 4.5; c.bay.car = null; c.bay = null; c.want = null; c.laps = Math.random() < .5 ? 1 : 0; c.leave = !!this.street() && Math.random() < .55; }
        }
      } else {
        // cruise: keep a gap to whatever is ahead on the loop, and to you
        let v = CRUISE;
        for (const o of block) {
          if (o.c === c) continue;
          const gap = (o.s - c.s + len) % len;
          if (gap > 0 && gap < GAP + 3) v = Math.min(v, Math.max(0, (gap - GAP) * 1.2));
        }
        const fx = Math.sin(c.hl), fv = Math.cos(c.hl), ou = pu - c.u, ov = pv - c.vv, ahead = ou * fx + ov * fv;
        if (p.y < 3 && ahead > 0 && ahead < 6 && Math.abs(ou * fv - ov * fx) < 1.6) v = 0;
        c.v += (v - c.v) * Math.min(1, dt * 3);
        // a bay to go for: a free one ahead (after a lap now and then)
        if (!c.want && !(c.laps > 0) && !c.leave) {
          const cand = this.bays.filter(b => !b.car && (b.s - c.s + len) % len > 6);
          if (cand.length && Math.random() < .5) { c.want = cand[Math.floor(Math.random() * cand.length)]; c.want.car = c; }
        }
        const prev = c.s;
        c.s = (c.s + c.v * dt) % len;
        if (c.s < prev) c.laps = Math.max(0, (c.laps || 0) - 1);                 // passed the entrance
        const b = c.want;
        if (c.leave && (len - 5 - prev + len) % len < c.v * dt + .05) {         // going home: out through the exit
          this.leaveLot(c);
        } else if (b && (b.s - 4.5 - c.s + len) % len < c.v * dt + .05) {      // there: turn in
          c.bay = b; c.want = null; c.state = 'in'; c.t = 0; c.P = this.path(b);
        } else {
          const [u, v2] = this.pointAt(c.s), [u2, v3] = this.pointAt(c.s + 1.5);
          c.u = u; c.vv = v2; c.hl = Math.atan2(u2 - u, v3 - v2);
        }
      }
    }
    // draw: from the lot's frame onto the map
    for (const c of this.list) {
      if (c.mine || c.state === 'street') continue;
      const [x, z] = this.at(c.u, c.vv);
      c.x = x; c.z = z; c.rot = c.hl + T.a;
      c.dyn.position.set(x, 0, z); c.dyn.rotation.y = c.rot;
      const sp = c.state === 'cruise' ? c.v : c.state === 'path' ? c.pv : c.state === 'park' || c.state === 'barrier' ? 0 : MANEUVER * (c.state === 'out' ? -1 : 1);
      for (const wh of c.model.wheels) wh.spin.rotation.x += sp * dt / .34;
      c.model.lights(c.state !== 'park', (c.state === 'cruise' && c.v < 1) || c.state === 'barrier' ? 1 : 0);
    }
    // the barrier arm: up while a car comes in
    const E = LW / 2, up = this.list.some(c => !c.mine && (c.state === 'barrier' ? c.wait <= .6 : c.state === 'path' && c.u > E && c.u < E + 3 && c.vv > -2 && c.vv < 4));
    this.lift += ((up ? 1 : 0) - this.lift) * Math.min(1, dt * 2.5);
    this.arm.rotation.z = -this.lift * 1.45;
  }
}
