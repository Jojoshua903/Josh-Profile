import { N, B, lineC, blockMin, roadOk, districtAt, hwyNode, exitAt } from './world.js';
import { makeCar, WHEEL_R } from './models/car.js';
import { lightPhase } from './highway.js';

// Auto's in de straten: residents driving through town on every street (not the motorway itself,
// they only cross it at the exits, on green). Right-hand traffic in the middle of the road, the
// bike paths stay for the cyclists. Het Dorp is a woonerf: they creep along at walking-bike
// pace. In De Rijke Stad and among the villas it is 30. They slow down for every crossing, give
// way to the right, wait at the motorway lights, and stop for whatever is in front of them:
// you, a walker crossing, a cyclist turning, a BOA, another car.
const COUNT = 22, LEN = 4.7, CULL = 160, STOP = 10.5;
const SPEED = { dorp: 3.4, stad: 8.3, villa: 8.3, snelweg: 6 };    // m/s: 12 km/h in the village, 30 elsewhere
const CORNER = { dorp: 2.2, stad: 3.6, villa: 3.6, snelweg: 3.6 };  // through a crossing
const PAINT = ['#111417', '#1d2a3a', '#e9ecef', '#5a6168', '#7a1a1a', '#0f2a1f', '#c9ccd0', '#2b4a8a', '#8a6a3a', '#3b5d4a'];
const laneOff = (x, z) => districtAt(x, z) === 'villa' ? 2.7 : 2.05;

export class StreetCars {
  constructor(scene, world, audio) {
    Object.assign(this, { scene, world, audio });
    this.rand = world.rand;
    this.list = [];
    for (let k = 0; k < COUNT; k++) this.spawn(PAINT[k % PAINT.length]);
  }

  // a free spot on some street, away from you and from the other cars
  place(c, from) {
    for (let tries = 0; tries < 80; tries++) {
      const axis = this.rand() < .5 ? 'x' : 'z', line = Math.floor(this.rand() * (N + 1)), k = Math.floor(this.rand() * N);
      if (!roadOk(axis, line, k)) continue;
      Object.assign(c, { axis, line, dir: this.rand() < .5 ? 1 : -1, t: blockMin(k) + 6 + this.rand() * (B - 12) });
      const [x, z] = this.lanePos(c);
      if (from && Math.hypot(x - from.x, z - from.z) < 90) continue;
      if (this.list.some(o => o !== c && Math.hypot(o.x - x, o.z - z) < 14)) continue;
      c.x = x; c.z = z; c.h = this.laneHeading(c); c.speed = 0; c.stuck = 0;
      return true;
    }
    return false;
  }
  spawn(color) {
    const m = makeCar(color);
    this.scene.add(m.group);
    const c = { m, color, x: 0, z: 0, h: 0, speed: 0, lit: -1, honk: 0, wait: 0, stuck: 0, ghost: 0, rank: this.list.length / COUNT };
    this.place(c);
    this.list.push(c);
  }

  lanePos(c, t = c.t) {
    const L = c.axis === 'x' ? laneOff(t, lineC(c.line)) : laneOff(lineC(c.line), t);
    return c.axis === 'x' ? [t, lineC(c.line) + L * c.dir] : [lineC(c.line) - L * c.dir, t];
  }
  laneHeading(c) { return c.axis === 'x' ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI); }
  // the crossing ahead: its index along the street and the node (i, j) in the grid
  nextNode(c) {
    const u = (c.t - lineC(0)) / (lineC(1) - lineC(0));          // standing on a crossing counts as past it
    const k = Math.max(0, Math.min(N, c.dir > 0 ? Math.floor(u + 1e-6) + 1 : Math.ceil(u - 1e-6) - 1));
    return { k, d: (lineC(k) - c.t) * c.dir, node: c.axis === 'x' ? [k, c.line] : [c.line, k] };
  }

  // at a crossing: straight on most of the time, sometimes left or right; a dead end turns back
  turn(c, k) {
    const opts = [], ahead = c.dir > 0 ? k : k - 1;
    if (roadOk(c.axis, c.line, ahead)) opts.push({ axis: c.axis, line: c.line, dir: c.dir, w: 3 });
    const other = c.axis === 'x' ? 'z' : 'x';
    for (const d of [-1, 1]) if (roadOk(other, k, d > 0 ? c.line : c.line - 1)) opts.push({ axis: other, line: k, dir: d, w: 1.2 });
    if (!opts.length) { c.dir *= -1; return; }
    let pick = this.rand() * opts.reduce((s, o) => s + o.w, 0), o = opts[0];
    for (const q of opts) if ((pick -= q.w) <= 0) { o = q; break; }
    if (o.axis !== c.axis) { c.t = lineC(c.line); c.line = o.line; c.axis = o.axis; }
    c.dir = o.dir;
  }

  // o: { player, driving (the stolen car you're in, or null), npcs, traffic, police, boaCars, highway, camPos, night, onHit }
  update(dt, o) {
    this.camPos = o.camPos;
    const p = o.player.position, drv = o.driving;
    const cross = lightPhase(o.highway?.t || 0).cross;
    // everything a driver brakes for
    const obst = [];
    if (p.y < 2.5) obst.push({ x: p.x, z: p.z, r: drv ? 2.3 : .9, you: true });
    for (const n of o.npcs?.list || []) if (n.state !== 'off' && n.w.root.visible) obst.push({ x: n.x, z: n.z, r: .45 });
    for (const r of o.traffic?.riders || []) obst.push({ x: r.x, z: r.z, r: .7 });
    for (const b of o.police?.boas || []) if (!b.gone) obst.push({ x: b.x, z: b.z, r: .7 });
    for (const b of o.boaCars?.list || []) obst.push({ x: b.x, z: b.z, r: 2.3 });
    for (const v of o.highway?.v || []) if (v.wait <= 0) obst.push({ x: v.x, z: v.z, r: v.len / 2 });

    for (const c of this.list) {
      // quiet hours (citylife busy): some cars stay off the road; switched only out of sight
      if (Math.hypot(c.x - o.camPos.x, c.z - o.camPos.z) > CULL + 10) c.sleep = c.rank >= (this.busy ?? 1) * 1.15;
      if (c.sleep) { c.m.group.visible = false; continue; }
      if (c.held) { c.speed = 0; c.braking = true; continue; }          // the driver is being pulled out (cars.js carjacking)
      const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = -fz, rz = fx;
      const zone = districtAt(c.x, c.z), cruise = SPEED[zone] ?? 8;
      // the gap to the nearest thing in our path
      let gap = Infinity, you = false, yieldTo = false;
      const look = 9 + c.speed * 2.5;
      const test = (x, z, half, isYou) => {
        const dx = x - c.x, dz = z - c.z, a = dx * fx + dz * fz;
        if (a <= 0 || a > look + half) return;
        if (Math.abs(dx * rx + dz * rz) > 1.25 + Math.min(half, 1.2)) return;
        const g = a - LEN / 2 - half;
        if (g < gap) { gap = g; you = !!isYou; }
      };
      for (const b of obst) test(b.x, b.z, b.r, b.you);
      if (c.ghost <= 0) for (const w of this.list) {
        if (w === c || w.sleep) continue;
        const dx = w.x - c.x, dz = w.z - c.z, a = dx * fx + dz * fz;
        if (a <= 0 || a > look + 3) continue;
        test(w.x, w.z, LEN / 2 - .3);
        // rechts heeft voorrang: someone coming in from the right, about to cross our path
        const lat = dx * rx + dz * rz, wfx = Math.sin(w.h), wfz = Math.cos(w.h);
        if (a < 14 && lat > 1 && lat < 12 && w.speed > .3 && wfx * rx + wfz * rz < -.6) yieldTo = true;
      }
      c.ghost = Math.max(0, c.ghost - dt);
      // the crossing ahead: slow down for it, and at the motorway wait for green
      const nx = this.nextNode(c);
      let allowed = Math.sqrt(CORNER[zone] ** 2 + 2 * 1.6 * Math.max(0, nx.d - 6));
      if (hwyNode(...nx.node) && exitAt(...nx.node) && cross !== 'green') {
        const d = nx.d - STOP - LEN / 2;
        if (d > -1) gap = Math.min(gap, Math.max(0, d) + 1.5);
      }
      if (yieldTo && nx.d < 16 && nx.d > 4) gap = Math.min(gap, Math.max(0, nx.d - 9));
      if (gap < Infinity) allowed = Math.min(allowed, Math.sqrt(2 * 4 * Math.max(0, gap - 1.5)));
      const target = Math.min(cruise, allowed);
      c.braking = target < c.speed - .3;
      c.speed = target < c.speed ? Math.max(target, c.speed - 7 * dt) : Math.min(target, c.speed + 1.6 * dt);
      // waiting behind you for a while: a hoot (not in the village, there they just wait)
      if (you && c.speed < .5 && zone !== 'dorp') { if ((c.wait += dt) > 2.5 && c.honk <= 0) { c.honk = 5; this.audio?.play('horn', c.x, c.z); } }
      else c.wait = 0;
      c.honk = Math.max(0, c.honk - dt);
      // two cars waiting for each other at a crossing: one of them goes
      if (c.speed < .2 && !you) { if ((c.stuck += dt) > 4) { c.ghost = 1.5; c.stuck = 0; } } else c.stuck = 0;

      // along the lane; at a crossing, pick the next street
      const prev = c.t;
      c.t += c.dir * c.speed * dt;
      if ((prev - lineC(nx.k)) * (c.t - lineC(nx.k)) <= 0 && prev !== c.t) { c.t = lineC(nx.k); this.turn(c, nx.k); }
      // steer toward a point a little ahead on the lane, so corners are real curves
      const LOOK = 4.5, [ax, az] = this.lanePos(c, c.t + c.dir * LOOK);
      const ddx = ax - c.x, ddz = az - c.z, dd = Math.hypot(ddx, ddz);
      let dh = Math.atan2(ddx, ddz) - c.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      c.h += dh * Math.min(1, dt * 3.2);
      const v = c.speed * Math.min(1.3, Math.max(.5, dd / LOOK));
      c.x += Math.sin(c.h) * v * dt; c.z += Math.cos(c.h) * v * dt;
      c.steer = dh;

      // bumping into you: on foot you are pushed aside (and it hurts if it was going fast);
      // in a stolen car both of you stop
      const ex = p.x - c.x, ez = p.z - c.z, along = ex * fx + ez * fz, side = ex * rx + ez * rz;
      if (p.y < 2 && Math.abs(along) < LEN / 2 + (drv ? 2.2 : .5) && Math.abs(side) < (drv ? 2 : 1.35)) {
        if (drv) {
          const d = Math.hypot(ex, ez) || 1, push = Math.max(0, 3.2 - d) * .5;
          drv.car.x += ex / d * push; drv.car.z += ez / d * push;
          if (Math.abs(drv.speed) > 4) this.audio?.play('thud', c.x, c.z);
          drv.impact?.(Math.abs(drv.speed) * .6 + c.speed);                     // dents (cardamage.js)
          drv.speed *= .4;
        } else {
          const s = side >= 0 ? 1 : -1, push = 1.45 - Math.abs(side);
          p.x += rx * s * push; p.z += rz * s * push;
          if (c.speed > 5 && (this.hitCool || 0) <= 0) { this.hitCool = 1.5; o.onHit?.(c.speed); }
        }
        c.speed = Math.min(c.speed, .5);
      }

      // stuck somewhere out of sight for long: start again on another street
      const far = Math.hypot(c.x - o.camPos.x, c.z - o.camPos.z);
      c.stuckFar = c.speed < .2 && far > 110 ? (c.stuckFar || 0) + dt : 0;
      if (c.stuckFar > 20) { c.stuckFar = 0; this.place(c, o.camPos); }

      const g = c.m.group;
      g.visible = far < CULL;
      if (!g.visible) continue;
      g.position.set(c.x, 0, c.z); g.rotation.set(0, c.h, 0);
      for (const w of c.m.wheels) {
        w.spin.rotation.x += c.speed * dt / WHEEL_R;
        if (w.front) w.pivot.rotation.y += (Math.max(-.5, Math.min(.5, c.steer * 1.5)) - w.pivot.rotation.y) * Math.min(1, dt * 6);
      }
      const lit = (o.night > .3 ? 1 : 0) + (c.braking || c.speed < .3 ? 2 : 0);
      if (lit !== c.lit) { c.lit = lit; c.m.lights(lit & 1, lit & 2); }
    }
    this.hitCool = Math.max(0, (this.hitCool || 0) - dt);
  }

  // for the minimap
  dots() { return this.list.filter(c => !c.sleep); }
  // carjacked: the car (and its model) leaves the traffic for good; a fresh car joins somewhere out of sight
  take(c) {
    this.list.splice(this.list.indexOf(c), 1);
    this.spawn(PAINT[Math.floor(this.rand() * PAINT.length)]);
    const n = this.list[this.list.length - 1]; n.rank = c.rank;
    this.place(n, this.camPos);
  }
}
