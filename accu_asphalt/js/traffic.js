import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, B, lineC, blockMin, roadOk } from './world.js';
import { makeBikeMesh, spinBike, TYPES } from './bikes.js';
import { makeHuman, poseRide } from './humans.js';
import { box } from './geo.js';
import { show, snap, ease } from './smooth.js';

export const LANE = 5.1;
const CULL = 120;
const SKIN = ['#e0b896', '#b07a52', '#8a5a3c', '#f0cfb0', '#6b4630', '#d4a582'];
const CLOTH = ['#2b3a5a', '#7a2e2a', '#3c6a4a', '#d8c7a1', '#1c1c1c', '#c98f2a', '#6d6f78', '#9c5a3c', '#e9e4d8', '#4a5f8a'];
const PANTS = ['#2f3d5a', '#1c1c1c', '#4a4a4a', '#6b5a45', '#2b3a2f', '#8a8a8a'];
const HAIR = ['#1a1410', '#4a3020', '#8a6a3a', '#c9a86a', '#2a2a2a', '#9a9a9a'];
const pick = (a, r) => a[Math.floor(r() * a.length)];

// A seated cyclist built from the jointed human. Shared with the BOAs.
export function makeRider(o) {
  const h = makeHuman(o);
  h.root.position.set(0, .06, -.14);
  poseRide(h, 0);
  const g = new THREE.Group();
  g.add(h.root);
  g.userData.h = h;
  return g;
}
export function randomRider(rand) {
  const hat = rand() < .25 ? 'beanie' : rand() < .15 ? 'cap' : null;
  const coat = pick(CLOTH, rand);
  return makeRider({
    skin: pick(SKIN, rand), hair: pick(HAIR, rand), shirt: coat, pants: pick(PANTS, rand),
    shoes: rand() < .5 ? '#1c1c1c' : '#e8e6df', hat, capColor: pick(['#7a2e2a', '#2b3a5a', '#1c1c1c', '#c98f2a'], rand),
    zip: rand() < .5 ? '#2a2a2a' : null, shadow: false,
    extras: rand() < .35 ? (tp) => tp.push([box(.3, .36, .15, 0, .3, -.18), pick(['#2a2a2a', '#c0392b', '#2b3a5a', '#e3b11c'], rand)]) : null,
  });
}

// A segment of bike path exists between two intersections unless it is motorway, canal, or a
// dead-end stub up to the motorway guardrail (world.js decides).
export const segmentOk = roadOk;

export class Traffic {
  constructor(scene, world, count = 34) {
    this.scene = scene; this.world = world; this.rand = world.rand;
    this.riders = [];
    for (let i = 0; i < count; i++) this.spawn();
  }

  spawn() {
    let axis, line, k, tries = 0;
    do {
      axis = this.rand() < .5 ? 'x' : 'z';
      line = Math.floor(this.rand() * (N + 1)); k = Math.floor(this.rand() * N);
    } while (!segmentOk(axis, line, k) && ++tries < 50);
    const type = this.rand() < .35 ? 'ebike' : this.rand() < .15 ? 'fat' : 'stad';
    const spec = TYPES[type];
    const g = new THREE.Group();
    g.add(makeBikeMesh(type, spec.colors[Math.floor(this.rand() * spec.colors.length)], true));
    g.add(randomRider(this.rand));
    this.scene.add(g);
    const dir = this.rand() < .5 ? 1 : -1;
    const t = blockMin(k) + this.rand() * B;
    const r = { g, axis, line, dir, t, speed: 0, cruise: Math.min(spec.max * .62, 3.6 + this.rand() * 3), x: 0, z: 0, heading: 0, pedal: this.rand() * 6 };
    this.place(r, true);
    this.riders.push(r);
  }

  // logical lane position (right-hand traffic)
  lanePos(r) {
    return r.axis === 'x' ? [r.t, lineC(r.line) + LANE * r.dir] : [lineC(r.line) - LANE * r.dir, r.t];
  }
  place(r, snap) {
    const [x, z] = this.lanePos(r);
    const h = r.axis === 'x' ? (r.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (r.dir > 0 ? 0 : Math.PI);
    if (snap) { r.x = x; r.z = z; r.heading = h; }
    r.tx = x; r.tz = z; r.th = h;
  }

  // At an intersection: carry on, turn left, or turn right, if a path exists.
  turn(r, k) {
    const opts = [];
    const ahead = r.dir > 0 ? k : k - 1;
    if (segmentOk(r.axis, r.line, ahead)) opts.push({ axis: r.axis, line: r.line, dir: r.dir, w: 3 });
    const other = r.axis === 'x' ? 'z' : 'x';
    for (const d of [-1, 1]) if (segmentOk(other, k, d > 0 ? r.line : r.line - 1)) opts.push({ axis: other, line: k, dir: d, w: 1 });
    if (!opts.length) { r.dir *= -1; return; }
    let pick = this.rand() * opts.reduce((s, o) => s + o.w, 0), o = opts[0];
    for (const c of opts) if ((pick -= c.w) <= 0) { o = c; break; }
    if (o.axis !== r.axis) { r.t = lineC(r.line); r.line = o.line; r.axis = o.axis; }
    r.dir = o.dir;
  }

  update(dt, player, camPos) {
    const p = player.position;
    for (const r of this.riders) {
      // brake for the player (or a bike the player is on) in front
      const fx = Math.sin(r.heading), fz = Math.cos(r.heading);
      const dx = p.x - r.x, dz = p.z - r.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      const blocked = ahead > 0 && ahead < 4 && side < 1.2 && p.y < 1;
      // annoyed cyclists ring their bell at you (classic Dutch)
      r.bellT = Math.max(0, (r.bellT || 0) - dt);
      if (blocked && r.bellT <= 0 && r.speed > 1.5) { r.bellT = 4; this.world.audio?.play('bell', r.x, r.z); }
      // other cyclists: keep a gap to the one in front, and give way to traffic from the right
      // ("rechts heeft voorrang") when someone is about to cross your path
      let gap = Infinity, yieldTo = false;
      const rx = -fz, rz = fx;                                       // your right-hand side
      for (const o of this.riders) {
        if (o === r) continue;
        const ox = o.x - r.x, oz = o.z - r.z, a = ox * fx + oz * fz;
        if (a <= 0 || a > 9) continue;
        const lat = ox * rx + oz * rz, ofx = Math.sin(o.heading), ofz = Math.cos(o.heading);
        if (ofx * fx + ofz * fz > .7) { if (Math.abs(lat) < 1.2) gap = Math.min(gap, a); }
        else if (a < 6.5 && lat > .5 && lat < 7 && o.speed > .6 && ofx * rx + ofz * rz < -.5) yieldTo = true;
      }
      const follow = gap < Infinity ? Math.max(0, (gap - 2.4) * 1.3) : Infinity;
      const target = blocked || yieldTo ? 0 : Math.min(r.cruise, follow);
      r.speed += (target - r.speed) * Math.min(1, dt * (blocked || target < r.speed ? 5 : 1.2));

      const prev = r.t;
      r.t += r.dir * r.speed * dt;
      for (let k = 0; k <= N; k++) {
        const c = lineC(k);
        if ((prev - c) * (r.t - c) < 0 || (prev !== c && r.t === c)) { r.t = c; this.turn(r, k); break; }
      }
      // steer toward a point a bike length or so ahead on the lane and ride where the wheel points:
      // turns become real curves (tight to the right, wide to the left) instead of sliding sideways
      const LOOK = 2.6, [ax, az] = this.lanePos({ ...r, t: r.t + r.dir * LOOK });
      const ddx = ax - r.x, ddz = az - r.z, dd = Math.hypot(ddx, ddz);
      let dh = Math.atan2(ddx, ddz) - r.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      r.heading += dh * Math.min(1, dt * 3.5);
      const v = r.speed * Math.min(1.4, Math.max(.5, dd / LOOK));
      r.x += Math.sin(r.heading) * v * dt; r.z += Math.cos(r.heading) * v * dt;

      const far = Math.hypot(r.x - camPos.x, r.z - camPos.z) > CULL;
      r.g.visible = !far;
      // lean and handlebars ease toward the turn: the aim point hops at every crossing, and
      // in a U-turn dh flips between +π and −π, so set directly they would twitch every frame
      r.lean = ease(r.lean || 0, Math.max(-1, Math.min(1, -dh)), 5, dt);
      if (far) { snap(r.g); continue; }
      show(r.g, r.x, r.z, r.heading, dt);
      r.g.position.y = 0;
      r.g.rotation.z = r.lean * .35;                                      // lean into the turn
      r.pedal += r.speed * dt / .35 / 1.8;
      if (Math.hypot(r.x - camPos.x, r.z - camPos.z) < 60) { poseRide(r.g.children[1].userData.h, r.pedal, r.lean); spinBike(r.g.children[0], r.pedal); }

      // push the player out of the way so we never ride through each other
      const d2 = dx * dx + dz * dz, rad = player.bike ? 1.2 : .9;
      if (d2 < rad * rad && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rad - d) / d; p.x += dx * k; p.z += dz * k; }
    }
  }

  // positions for the minimap
  dots() { return this.riders; }
}
