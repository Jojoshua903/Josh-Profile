import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, B, lineC, blockMin, districtAt } from './world.js';
import { makeBikeMesh, spinBike } from './bikes.js';
import { show, snap, slideMove } from './smooth.js';
import { makeRider, segmentOk, LANE } from './traffic.js';
import { poseRide } from './humans.js';
import { box } from './geo.js';
import { NavGrid } from './nav.js';
import { loadBoaModel, dressBoa, poseBoa, boaLod } from './boamodel.js';
import { nearestNode, nextNode, placeOnGraph, startPos, followGraph } from './altmap.js';

// Tuning, straight from the design doc
const FOV = Math.PI / 4;          // half-angle: 90° cone
const RANGE = 30, CHASE_RANGE = 40, EYE = 1.75;
const V = { patrol: 4.6, suspicious: 3, pursuit: 10.2, search: 7.8, return: 5 };
const DETECT_TIME = 2.4;          // seconds of being watched before a BOA acts
const SEARCH_TIME = l => 22 + l * 6;
const REINFORCE = [0, 1, 3, 5, 7, 10];   // extra BOAs per wanted level
const PATROLS = { stad: 3, dorp: 2, villa: 1 };        // De Rijke Stad is watched the most
const COLOR = { post: '#3ddc84', patrol: '#3ddc84', suspicious: '#ffc917', pursuit: '#e0533d', search: '#ff8a2b', return: '#3ddc84', down: '#666666' };
const FAR = 65535;

export function makeBoaMesh(kind = 'boa') {
  const pol = kind === 'politie';
  const g = new THREE.Group();
  // politie (escalation after violence) ride white e-bikes; BOAs ride navy city bikes
  const bike = makeBikeMesh(pol ? 'ebike' : 'stad', pol ? '#f2f2ee' : '#1d2a44', pol);
  const bag = new THREE.MeshStandardMaterial({ color: pol ? '#1a3c8f' : '#f2f2ee', roughness: .6 });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .32, .4), bag);
    p.position.set(s * .2, .62, -.42); bike.add(p);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(.125, .06, .41), new THREE.MeshBasicMaterial({ color: pol ? '#e0533d' : '#2856c9' }));
    stripe.position.set(s * .2, .66, -.42); bike.add(stripe);
  }
  g.add(bike);
  g.add(makeRider({
    skin: ['#c89b78', '#8a5a3c', '#e0b896', '#b07a52'][Math.floor(Math.random() * 4)], hair: '#2a2420',
    shirt: pol ? '#0d1b3a' : '#1d2a44', pants: '#1a2236', shoes: '#111', sole: '#222', hat: pol ? 'cap' : 'boa', capColor: '#0d1b3a',
    belt: '#111', gloves: '#141414', shadow: true,
    extras: (tp) => {
      tp.push(
        [new THREE.CapsuleGeometry(.16, .26, 4, 10).scale(1.25, 1, .82).translate(0, .32, 0), pol ? '#f2d22e' : '#d7f03a'],   // hi-vis vest
        [box(.4, .035, .27, 0, .22, 0), pol ? '#1a3c8f' : '#d9dde0'], [box(.4, .035, .27, 0, .38, 0), pol ? '#1a3c8f' : '#d9dde0'],
        [box(.16, .05, .01, 0, .46, .128), '#1d2a44'],                                                         // HANDHAVING / POLITIE patch
        [box(.06, .1, .04, -.1, .44, .13), '#111'], [box(.012, .08, .012, -.085, .52, .13), '#111'],        // portofoon + antenna
        [box(.22, .26, .04, 0, .3, -.14), '#1d2a44']);
      if (pol) for (let i = 0; i < 5; i++) tp.push([box(.06, .06, .275, -.16 + i * .08, .3, 0), i % 2 ? '#1a3c8f' : '#f2d22e']);  // Battenburg band
    },
  }));
  // vision cone on the ground: fair stealth means you can see what they see
  const coneGeo = new THREE.CircleGeometry(RANGE, 24, -Math.PI / 2 - FOV, FOV * 2).rotateX(-Math.PI / 2);
  const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: COLOR.patrol, transparent: true, opacity: .13, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  cone.position.y = .22; cone.renderOrder = 2;
  const icon = new THREE.Mesh(new THREE.OctahedronGeometry(.18), new THREE.MeshBasicMaterial({ color: COLOR.patrol }));
  icon.position.y = 2.45;
  g.add(cone, icon);
  g.userData = { cone, icon, h: g.children[1].userData.h };
  dressBoa(g);                                   // the uniform model (boamodel.js), once it has loaded
  return g;
}

export class Police {
  constructor(scene, world, player, theft, hud, bikes) {
    Object.assign(this, { scene, world, player, theft, hud, bikes });
    this.rand = world.rand;
    this.nav = new NavGrid(world);
    // one field toward every patrol intersection, so any BOA can find its way back to its route
    const seeds = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) if (this.patrolDirs(i, j).length) seeds.push(this.nav.idx(lineC(i), lineC(j)));
    this.returnField = this.nav.bfs(seeds);
    this.chaseField = new Uint16Array(this.nav.size);
    this.fieldT = 0; this.fieldAt = new THREE.Vector3(1e9, 0, 1e9);

    this.level = 0; this.lastKnown = new THREE.Vector3();
    this.pv = { x: 0, z: 0 }; this.pp = null; this.seenNow = false;   // player velocity (smoothed), for leading and guessing
    this.searchT = 0; this.seenT = 0; this.loiter = 0; this.spawnT = 0;
    this.noiseSeen = 0; this.bustT = 0;
    this.visionT = 0; this.detect = 0;
    this.boas = [];
    for (const [d, count] of Object.entries(PATROLS)) for (let k = 0; k < count; k++) this.spawnPatrol(d);
    // no uniform model (boamodel.js): the BOAs stay our own drawn officers
  }

  // ---------- another map (the low-poly test world) ----------
  // alt: { nodes, lane, nav } or null for the city. Each map keeps its own BOAs and fields; the
  // other map's BOAs are taken out of the scene until you come back.
  useAlt(alt) {
    const keep = { boas: this.boas, nav: this.nav, returnField: this.returnField, chaseField: this.chaseField, alt: this.alt };
    for (const b of this.boas) this.scene.remove(b.g);
    this.clearWanted();
    const back = alt ? alt.police : this.cityState;
    if (alt) this.cityState = keep; else if (this.alt) this.alt.police = keep;
    if (back) {
      Object.assign(this, back);
      for (const b of this.boas) this.scene.add(b.g);
    } else {
      this.alt = alt; this.boas = []; this.nav = alt.nav;
      this.returnField = this.nav.bfs(alt.nodes.filter(n => n.nb.length).map(n => this.nav.idx(n.x, n.z)));
      this.chaseField = new Uint16Array(this.nav.size);
      for (let k = 0; k < Math.ceil((alt.patrols || 6) / 2); k++) this.spawnPatrol('stad');
      for (const b of this.boas) dressBoa(b.g);                 // the uniform model, if it has loaded
    }
    this.alt = alt;
    this.fieldAt.set(1e9, 0, 1e9); this.lastKnown.set(0, 0, 0); this.pp = null;
  }

  // ---------- patrol routes (same bike paths as the traffic) ----------
  patrolDirs(i, j) {
    const out = [];
    if (segmentOk('x', j, i)) out.push({ axis: 'x', line: j, dir: 1, t: lineC(i) });
    if (segmentOk('x', j, i - 1)) out.push({ axis: 'x', line: j, dir: -1, t: lineC(i) });
    if (segmentOk('z', i, j)) out.push({ axis: 'z', line: i, dir: 1, t: lineC(j) });
    if (segmentOk('z', i, j - 1)) out.push({ axis: 'z', line: i, dir: -1, t: lineC(j) });
    return out;
  }
  lanePos(b) { return b.axis === 'x' ? [b.t, lineC(b.line) + LANE * b.dir] : [lineC(b.line) - LANE * b.dir, b.t]; }

  spawnPatrol(district) {
    if (this.alt) {                                   // on the low-poly streets: anywhere on the graph
      const b = this.add(0, 0, false);
      placeOnGraph(this.alt, b, this.rand);
      [b.x, b.z] = startPos(b, this.alt.lane);
      b.heading = Math.atan2(b.gB.x - b.gA.x, b.gB.z - b.gA.z);
      return;
    }
    let axis, line, k, tries = 0, mid;
    do {
      axis = this.rand() < .5 ? 'x' : 'z'; line = Math.floor(this.rand() * (N + 1)); k = Math.floor(this.rand() * N);
      mid = blockMin(k) + B / 2;
    } while ((!segmentOk(axis, line, k) || districtAt(...(axis === 'x' ? [mid, lineC(line)] : [lineC(line), mid])) !== district) && ++tries < 200);
    const b = this.add(0, 0, false);
    Object.assign(b, { axis, line, dir: this.rand() < .5 ? 1 : -1, t: blockMin(k) + this.rand() * B });
    [b.x, b.z] = this.lanePos(b);
    b.heading = axis === 'x' ? (b.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (b.dir > 0 ? 0 : Math.PI);
  }

  add(x, z, temp, kind = 'boa') {
    const g = makeBoaMesh(kind);
    this.scene.add(g);
    const b = { g, x, z, heading: 0, speed: 0, state: 'patrol', temp, kind, meter: 0, sees: false, lost: 0, interest: new THREE.Vector3(), catchT: 0, pedal: 0, look: 0, boost: 0, downT: 0 };
    this.boas.push(b);
    return b;
  }

  setState(b, s) {
    if (b.state === s) return;
    b.state = s; b.lost = 0; b.sweep = null;
    b.g.userData.cone.material.color.set(COLOR[s]);
    b.g.userData.cone.material.opacity = s === 'patrol' || s === 'return' ? .13 : .2;
    b.g.userData.icon.material.color.set(COLOR[s]);
  }

  // ---------- what is the player doing? ----------
  suspicion(dt) {
    const p = this.player, t = this.theft;
    if (t.mini || t.hold > 0 || this.extraAct) return { rate: 1 / .8, act: true };     // extraAct: story work (sabotage, guarding a job)
    let rate = 0;
    if (p.bike && !p.bike.owned && (p.bike.type === 'ebike' || p.bike.type === 'fat') && p.speed > 7) rate = 1 / DETECT_TIME;
    if (!p.bike && p.speed > 6 && p.backpack.length) rate = 1 / DETECT_TIME;
    this.loiter = !p.bike && t.target && p.speed < .3 ? this.loiter + dt : 0;
    if (this.loiter > 3) rate = 1 / DETECT_TIME;
    if (this.armedFlag) rate = Math.max(rate, 1 / 1.2);          // a drawn weapon is noticed fast
    return { rate, act: false };
  }

  canSee(b) {
    const p = this.player.position, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz);
    const chasing = b.state === 'pursuit' || b.state === 'search';
    if (d > (chasing ? CHASE_RANGE : RANGE) * (this.visMul ?? 1)) return false;       // visMul: darkness, rain (citylife.js)
    if (this.player.inCrowd && d > 9) return false;                                  // lost in the crowd on the market
    if (d > 3 && !chasing) {                         // patrols don't look behind them
      let a = Math.atan2(dx, dz) - b.heading;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) > FOV) return false;
    } else if (d > 3) {
      let a = Math.atan2(dx, dz) - b.heading;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) > FOV * 1.8) return false;
    }
    return this.world.los(b.x, EYE, b.z, p.x, p.y + (this.player.bike ? 1.5 : 1.1), p.z);
  }

  // is the player inside the cone drawn on the ground (25 m, 90°), with a clear view?
  inCone(b) {
    const p = this.player.position, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz);
    if (d > RANGE) return false;
    let a = Math.atan2(dx, dz) - b.heading; a = Math.atan2(Math.sin(a), Math.cos(a));
    if (d > 1.2 && Math.abs(a) > FOV) return false;
    return this.world.los(b.x, EYE, b.z, p.x, p.y + 1.1, p.z);
  }

  startPursuit(b, bump) {
    const was = this.level;
    this.level = Math.min(5, Math.max(1, this.level + (bump ? 1 : 0)));
    this.lastKnown.copy(this.player.position);
    this.searchT = 0;
    this.setState(b, 'pursuit');
    this.actFlag = !!(this.theft.mini || this.theft.hold > 0);
    // radio call: nearby BOAs join in
    this.callNearby(b);
    if (!was) {
      this.hud.toast('BOA: "Hé! Blijven staan!"'); this.world.audio?.play('whistle', b.x, b.z);
      const d = Math.hypot(b.x - this.player.position.x, b.z - this.player.position.z);
      setTimeout(() => this.world.audio?.say(this.rand() < .5 ? 'Handhaving! Blijven staan!' : 'Hé jij! Stoppen, nu!', { pitch: .75, rate: 1.1, vol: 1 - d / 40, voice: 3, urgent: true }), 500);
    }
    else if (this.level > was) this.hud.toast(`Wanted level ${this.level}`);
    this.world.audio?.play('radio', b.x, b.z);
  }

  // A camera saw a theft: +1 star, the three nearest BOAs ride to the spot.
  alarm(pos, msg = "Camera! BOA's zijn onderweg") {
    this.level = Math.min(5, this.level + 1);
    this.lastKnown.copy(pos); this.searchT = 0; this.actFlag = true;
    const free = this.live().filter(b => b.state !== 'pursuit' && b.state !== 'search')
      .sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z));
    for (const b of free.slice(0, 3)) this.setState(b, 'pursuit');
    this.hud.toast(msg);
  }

  clearWanted() {
    this.level = 0; this.searchT = 0; this.seenT = 0; this.violent = false; this.seenNow = false;
    for (const b of this.boas) { b.meter = 0; if (b.state !== 'patrol' && b.state !== 'down' && b.state !== 'post') this.setState(b, 'return'); }
  }

  // ---------- story hooks (story.js / crew.js) ----------
  // a BOA standing at a checkpoint; keep = not cleaned up while the job runs
  addPost(x, z, heading) {
    const b = this.add(x, z, true);
    Object.assign(b, { heading, base: heading, post: true, keep: true, home: { x, z } });
    this.setState(b, 'post');
    return b;
  }
  // Mylo's illusion: every BOA that is after you rides off to the wrong spot
  decoy(pos) {
    if (!this.level) return 0;
    let n = 0;
    this.lastKnown.copy(pos); this.searchT = Math.max(this.searchT, 1); this.fieldT = 0;
    for (const b of this.live()) if (b.state === 'pursuit' || b.state === 'search' || b.state === 'suspicious') { this.setState(b, 'search'); b.sees = false; n++; }
    return n;
  }
  // Binas' Mercedes cuts them off: BOAs near you stop for a while
  holdUp(pos, r, t) {
    let n = 0;
    for (const b of this.live()) if (Math.hypot(b.x - pos.x, b.z - pos.z) < r) { b.holdT = t; b.speed = 0; b.catchT = 0; n++; }
    return n;
  }

  // ---------- witnesses & violence (from npcs.js / combat.js) ----------
  live() { return this.boas.filter(b => b.state !== 'down' && !b.dead); }
  callNearby(b, r = 60) {
    for (const o of this.live()) if (o !== b && o.state !== 'pursuit' && Math.hypot(o.x - b.x, o.z - b.z) < r) this.setState(o, 'pursuit');
  }
  // a witness points you out to a BOA right there: it races at you
  tipOff(b, pos, sev) {
    this.level = Math.min(5, Math.max(1, this.level + (sev > 1 ? 2 : 0)));
    if (sev > 1) this.violent = true;
    this.lastKnown.copy(pos); this.searchT = 0;
    this.setState(b, 'pursuit'); b.boost = 8;
    this.callNearby(b);
    this.world.audio?.play('radio', b.x, b.z);
  }
  // a phoned-in report: stars go up, nearest units ride to the last known spot
  report(pos, sev) {
    this.level = Math.min(5, Math.max(1, this.level + sev));
    if (sev > 1) this.violent = true;
    this.lastKnown.copy(pos); this.searchT = 1;
    const free = this.live().filter(b => b.state !== 'pursuit' && b.state !== 'search')
      .sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z));
    for (const b of free.slice(0, sev > 1 ? 5 : 3)) this.setState(b, 'search');
  }
  // the gunshot is heard by everyone nearby: straight to 3+ stars
  gunshot(pos) {
    const was = this.level;
    this.level = Math.min(5, Math.max(3, this.level + 2));
    this.violent = true;
    this.lastKnown.copy(pos); this.searchT = 0;
    for (const b of this.live()) if (Math.hypot(b.x - pos.x, b.z - pos.z) < 90) this.setState(b, 'pursuit');
    if (this.level > was) this.hud.toast(`Schoten gehoord! Wanted level ${this.level}`);
  }
  // stabbing seen by a BOA
  violenceSeen() {
    const seers = this.live().filter(b => this.canSee(b));
    if (!seers.length) return;
    this.level = Math.min(5, this.level + 1 + (this.level ? 0 : 1)); this.violent = true;
    this.lastKnown.copy(this.player.position); this.searchT = 0;
    for (const b of seers) { this.setState(b, 'pursuit'); this.callNearby(b); }
  }
  attackBoa(b) {
    if (b.foot) this.foot.knock(b); else { this.setState(b, 'down'); b.downT = 0; b.speed = 0; b.sees = false; }
    this.level = Math.min(5, Math.max(3, this.level + 2)); this.violent = true;
    this.lastKnown.copy(this.player.position); this.searchT = 0;
    this.callNearby(b, 70);
    this.hud.toast(`BOA neergestoken! Wanted level ${this.level}`);
    this.world.audio?.play('radio', b.x, b.z);
  }
  targets() { return [...this.live(), ...(this.foot?.live() || [])]; }     // foot: agents.js

  // ---------- movement ----------
  steer(b, tx, tz, vmax, dt, stop = 0) {
    const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    let dh = Math.atan2(dx, dz) - b.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    b.heading += Math.max(-3.2 * dt, Math.min(3.2 * dt, dh));
    const target = d < stop ? 0 : vmax * Math.max(.25, 1 - Math.abs(dh) / 1.6);
    b.speed += Math.max(-8 * dt, Math.min(5 * dt, target - b.speed));
    this.advance(b, dt);
    return d;
  }
  advance(b, dt) {
    // slide along walls instead of grinding into them (a corner of a building used to make them shake)
    const p = slideMove(this.world, b.x, b.z, b.heading, b.speed * dt, .55, b, dt);
    if (b.slideT > 0) {
      const mx = p.x - b.x, mz = p.z - b.z;
      if (mx * mx + mz * mz > 1e-6) { let d = Math.atan2(mx, mz) - b.heading; b.heading += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 4); }
    }
    b.x = p.x; b.z = p.z;
  }
  followField(b, field, vmax, dt, fallback) {
    const la = this.nav.lookahead(field, b.x, b.z, 5);
    if (la) { this.steer(b, la.x, la.z, vmax, dt, 0); return la.d; }
    if (fallback) this.steer(b, fallback.x, fallback.z, vmax * .5, dt, 2);
    return FAR;
  }

  patrolMove(b, dt) {
    if (this.alt) {
      if (!b.gA) placeOnGraph(this.alt, b, this.rand, b);
      b.speed += (V.patrol - b.speed) * Math.min(1, dt * 2);
      followGraph(b, b.speed, dt, this.alt.lane, 2.6, this.rand);
      return;
    }
    const prev = b.t;
    b.speed += (V.patrol - b.speed) * Math.min(1, dt * 2);
    b.t += b.dir * b.speed * dt;
    for (let k = 0; k <= N; k++) {
      const c = lineC(k);
      if ((prev - c) * (b.t - c) < 0) {
        b.t = c;
        const [i, j] = b.axis === 'x' ? [k, b.line] : [b.line, k];
        const opts = this.patrolDirs(i, j).filter(o => !(o.axis === b.axis && o.dir === -b.dir));
        const o = opts.length ? opts[Math.floor(this.rand() * opts.length)] : { axis: b.axis, line: b.line, dir: -b.dir, t: c };
        Object.assign(b, o);
        break;
      }
    }
    // ride toward a point a bike length ahead on the lane, always where the wheel points:
    // round corners instead of sliding sideways onto the new street
    const LOOK = 2.6, [tx, tz] = this.lanePos({ ...b, t: b.t + b.dir * LOOK });
    const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    if (d > .01) {
      let dh = Math.atan2(dx, dz) - b.heading;
      b.heading += Math.atan2(Math.sin(dh), Math.cos(dh)) * Math.min(1, dt * 3.5);
    }
    const v = b.speed * Math.min(1.4, Math.max(.5, d / LOOK));
    b.x += Math.sin(b.heading) * v * dt; b.z += Math.cos(b.heading) * v * dt;
  }

  // Searching: once at the last known spot, every BOA checks its own corner nearby instead of
  // all circling the same point. A spot counts when it is rideable and visible from where you
  // were last seen (the corner you could have turned).
  sweepPoint(b) {
    const L = this.lastKnown, r0 = 8 + Math.min(18, this.searchT * .8);
    for (let tries = 0; tries < 14; tries++) {
      const a = this.rand() * Math.PI * 2, r = r0 * (.6 + this.rand() * .6);
      const x = L.x + Math.sin(a) * r, z = L.z + Math.cos(a) * r;
      if (this.nav.free(x, z) && this.world.los(L.x, 1, L.z, x, 1, z)) return { x, z };
    }
    return { x: L.x + (this.rand() - .5) * 6, z: L.z + (this.rand() - .5) * 6 };
  }
  // where the player will be in t seconds, stopped at the first wall
  ahead(t) {
    const p = this.player.position, v = this.pv;
    let x = p.x, z = p.z;
    const n = Math.ceil(t * Math.hypot(v.x, v.z) / .5);
    for (let k = 1; k <= n; k++) {
      const nx = p.x + v.x * t * k / n, nz = p.z + v.z * t * k / n;
      if (!this.nav.free(nx, nz)) break;
      x = nx; z = nz;
    }
    return { x, z };
  }

  // Back on the route: arrive at the nearest intersection and pick a direction.
  rejoin(b) {
    if (this.alt) {
      const A = nearestNode(this.alt, b.x, b.z);
      b.gA = A; b.gB = A.nb[Math.floor(this.rand() * A.nb.length)]; b.gC = nextNode(b.gB, A, this.rand, b); b.spin = 0;
      this.setState(b, 'patrol');
      return;
    }
    let best = null, bd = 1e9;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const d = Math.hypot(lineC(i) - b.x, lineC(j) - b.z);
      if (d < bd && this.patrolDirs(i, j).length) { bd = d; best = [i, j]; }
    }
    const opts = this.patrolDirs(...best);
    Object.assign(b, opts[Math.floor(this.rand() * opts.length)]);
    this.setState(b, 'patrol');
  }

  // ---------- busted ----------
  bust(reason) {
    const p = this.player, lost = p.backpack.length, stolen = p.bike && !p.bike.owned ? p.bike : null;
    p.backpack.length = 0;
    if (stolen) { p.dismount(); stolen.mesh.visible = false; this.bikes.list.splice(this.bikes.list.indexOf(stolen), 1); }
    else if (p.bike) p.dismount();
    const own = this.bikes.list.find(b => b.owned && b.type === 'fat') || this.bikes.list.find(b => b.owned);
    const s = this.world.spawn;
    own.x = s.x; own.z = s.z; own.rot = Math.PI / 2;
    own.mesh.position.set(s.x, 0, s.z); own.mesh.rotation.set(0, own.rot, 0);
    p.position.set(s.x, 0, s.z);
    p.mount(own);
    this.theft.endLock();
    this.hud.busted(lost, stolen, reason);
    this.world.audio?.play('busted');
    this.bustT = 3;
    this.clearWanted();
    this.onBust?.();
    for (const b of this.boas) if (b.temp) b.dead = true;
  }

  // ---------- main update ----------
  update(dt, camPos) {
    if (this.bustT > 0) { this.bustT -= dt; if (this.bustT <= 0) this.hud.busted(null); }
    const p = this.player.position;
    const { rate, act } = this.suspicion(dt);
    // how fast and which way the player is going (a jump = teleport, travel: no velocity)
    if (this.pp) {
      const vx = (p.x - this.pp.x) / Math.max(dt, 1e-3), vz = (p.z - this.pp.z) / Math.max(dt, 1e-3), ok = Math.hypot(vx, vz) < 40;
      this.pv.x += ((ok ? vx : 0) - this.pv.x) * Math.min(1, dt * 4); this.pv.z += ((ok ? vz : 0) - this.pv.z) * Math.min(1, dt * 4);
    }
    this.pp = { x: p.x, z: p.z };

    // vision at 10 Hz
    this.visionT -= dt;
    const look = this.visionT <= 0;
    if (look) this.visionT = .1;

    // fresh noise events get investigated
    const fresh = this.world.noise.filter(n => n.t > this.noiseSeen);
    if (fresh.length) this.noiseSeen = fresh[fresh.length - 1].t;

    let anySees = false, maxMeter = 0;
    for (const b of this.boas) {
      if (b.state === 'down') { b.downT += dt; b.sees = false; if (b.downT > 25) b.dead = true; continue; }
      // held up by Binas' Mercedes (crew.js): no moving, no looking
      if (b.holdT > 0) { b.holdT -= dt; b.sees = false; b.speed = 0; continue; }
      b.boost = Math.max(0, b.boost - dt);
      if (look) b.sees = this.bustT <= 0 && this.canSee(b);
      for (const n of fresh) if ((b.state === 'patrol' || b.state === 'return' || b.state === 'post') && Math.hypot(n.x - b.x, n.z - b.z) < n.r + 4) {
        this.setState(b, 'suspicious'); b.interest.set(n.x, 0, n.z); b.meter = Math.max(b.meter, .25);
      }

      switch (b.state) {
        case 'post':                                     // a checkpoint of the fuik (story act 4): stand still and look around
          if (b.sees && this.level > 0) { this.startPursuit(b, false); break; }
          if (b.sees && rate > 0) { this.setState(b, 'suspicious'); b.interest.copy(p); break; }
          b.speed = 0; b.look += dt;
          b.heading = b.base + Math.sin(b.look * .5 + b.x) * .9;
          break;
        case 'patrol':
        case 'return':
          if (b.sees && this.level > 0) { this.startPursuit(b, false); break; }
          if (b.sees && rate > 0) { this.setState(b, 'suspicious'); b.interest.copy(p); }
          if (b.state === 'patrol') this.patrolMove(b, dt);
          else if (b.post) { if (this.steer(b, b.home.x, b.home.z, V.return, dt, 1) < 1.5) this.setState(b, 'post'); }
          else if (this.followField(b, this.returnField, V.return, dt) <= 3) this.rejoin(b);
          break;

        case 'suspicious': {
          if (b.sees) {
            b.interest.copy(p); b.lost = 0;
            if (this.level > 0) { this.startPursuit(b, false); break; }
            b.meter += dt * rate - (rate ? 0 : dt * .15);
            if (b.meter >= 1) { this.startPursuit(b, act); break; }
          } else { b.lost += dt; b.meter = Math.max(0, b.meter - dt * .25); }
          const d = this.steer(b, b.interest.x, b.interest.z, V.suspicious, dt, 4);
          if (!b.sees) { b.look += dt; b.heading += Math.sin(b.look * 1.4) * dt * .8; }
          if (b.lost > 9 || (b.lost > 4.5 && d < 5 && b.meter <= 0)) { b.meter = 0; this.setState(b, 'return'); }
          break;
        }

        case 'pursuit':
        case 'search': {
          if (b.sees) { anySees = true; b.sweep = null; if (b.state === 'search') this.setState(b, 'pursuit'); }
          const close = Math.hypot(p.x - b.x, p.z - b.z);
          const mul = (b.kind === 'politie' ? 1.28 : 1) * (b.boost > 0 ? 1.2 : 1);
          const vChase = V.pursuit * mul + (this.level >= 3 ? .6 : 0);
          // in sight and close: cut you off where you are going (lead), not where you are.
          // Which of the three they follow (you, your lead point, the street route) is held for
          // at least .4 s, so they don't swap aims every frame and wobble.
          const lead = b.sees && close < 16 ? this.ahead(Math.min(1.1, close / vChase)) : null;
          let aim = b.sees && close < 7 && this.nav.free(p.x, p.z) ? 'direct'
            : lead && this.world.los(b.x, .8, b.z, lead.x, .8, lead.z) && this.nav.free(lead.x, lead.z) ? 'lead' : 'route';
          b.aimT = (b.aimT || 0) - dt;
          if (aim !== b.aim && b.aimT > 0 && (b.aim !== 'lead' || lead)) aim = b.aim;
          if (aim !== b.aim) { b.aim = aim; b.aimT = .4; }
          if (aim === 'direct') this.steer(b, p.x, p.z, V.pursuit * mul, dt, 0);
          else if (aim === 'lead' && lead) this.steer(b, lead.x, lead.z, vChase, dt, 0);
          else if (b.state === 'search' && b.sweep) {
            b.sweepT -= dt;
            const d = this.steer(b, b.sweep.x, b.sweep.z, V.search * mul * .85, dt, 1.5);
            if (d < 2.5 || b.sweepT <= 0) { b.sweep = null; b.speed *= .5; }
            else if (d < 5) { b.look += dt; b.heading += Math.sin(b.look * 2) * dt; }      // peek round the corner
          } else {
            const d = this.followField(b, this.chaseField, b.state === 'pursuit' ? vChase : V.search * mul, dt, this.lastKnown);
            if (b.state === 'search' && d < 6) { b.sweep = this.sweepPoint(b); b.sweepT = 7; }
          }
          break;
        }
      }
      if (b.sees && b.state === 'suspicious') maxMeter = Math.max(maxMeter, b.meter);
    }

    // separation between BOAs, and keep them from riding through the player
    for (let i = 0; i < this.boas.length; i++) {
      const a = this.boas[i];
      for (let j = i + 1; j < this.boas.length; j++) {
        const o = this.boas[j], dx = o.x - a.x, dz = o.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 < 1.44 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (1.2 - d) / d * .5; a.x -= dx * k; a.z -= dz * k; o.x += dx * k; o.z += dz * k; }
      }
      const dx = p.x - a.x, dz = p.z - a.z, d2 = dx * dx + dz * dz, rad = this.player.bike ? 1.1 : .9;
      if (d2 < rad * rad && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rad - d) / d; p.x += dx * k; p.z += dz * k; }
    }

    // ---------- wanted level ----------
    if (this.level > 0) {
      if (anySees) {
        this.lastKnown.copy(p); this.searchT = 0; this.seenT += dt; this.seenNow = true;
        if (this.seenT > 18 && this.level < 5) { this.seenT = 0; this.level++; this.hud.toast(`Wanted level ${this.level} · meer BOA's onderweg`); }
        // stealing again right in front of them: one extra star per new theft
        if (act && !this.actFlag && this.level < 5) { this.level++; this.hud.toast(`Wanted level ${this.level}`); }
      } else {
        // just lost sight: they guess where you were heading, a couple of seconds on, not where you stood
        if (this.seenNow) { this.seenNow = false; const a = this.ahead(1.8); this.lastKnown.set(a.x, 0, a.z); this.fieldT = 0; }
        this.searchT += dt * (this.coolMul ?? 1);         // hiding spots (park, garage, maze) make them give up sooner
        if (this.searchT > .8) for (const b of this.boas) if (b.state === 'pursuit') this.setState(b, 'search');
        if (this.searchT > SEARCH_TIME(this.level)) { this.clearWanted(); this.hud.toast('Je bent ze kwijt'); }
      }
      // chase field toward the last known position
      this.fieldT -= dt;
      if (this.fieldT <= 0 && this.lastKnown.distanceTo(this.fieldAt) > 1) {
        this.fieldT = .35; this.fieldAt.copy(this.lastKnown);
        this.nav.bfs(this.nav.seedsNear(this.lastKnown.x, this.lastKnown.z), this.chaseField);
      }
      // reinforcements come in from intersections out of sight
      this.spawnT -= dt;
      const temps = this.boas.filter(b => b.temp && !b.dead).length;
      if (this.spawnT <= 0 && temps < REINFORCE[this.level]) { this.spawnT = 1.5; this.reinforce(); }
    }

    // ---------- visuals ----------
    for (const b of this.boas) {
      const far = Math.hypot(b.x - camPos.x, b.z - camPos.z);
      if ((b.dead || (b.temp && !b.keep && this.level === 0)) && far > 70) {
        this.scene.remove(b.g); b.gone = true;
        if (!b.temp) this.respawnPatrols = (this.respawnPatrols || 0) + 1;   // a regular patrol is replaced
        continue;
      }
      b.g.visible = far < 140;
      if (!b.g.visible) { snap(b.g); continue; }
      show(b.g, b.x, b.z, b.heading, dt);
      const down = b.state === 'down';
      b.g.rotation.z = down ? Math.PI / 2 * .92 : 0; b.g.position.y = down ? .05 : 0;
      b.g.userData.icon.visible = !down;
      b.pedal += b.speed * dt / .35 / 1.8;
      boaLod(b.g, far < 45);
      if (far < 60 && !down) { poseRide(b.g.userData.h, b.pedal); poseBoa(b.g); spinBike(b.g.children[0], b.pedal); }
      const ic = b.g.userData.icon;
      ic.rotation.y += dt * 3;
      ic.scale.setScalar(b.state === 'suspicious' ? 1 + b.meter * 1.2 : b.state === 'pursuit' ? 1.5 + Math.sin(performance.now() / 90) * .3 : 1);
      b.g.userData.cone.visible = far < 80 && !down;
    }
    this.boas = this.boas.filter(b => !b.gone);
    while (this.respawnPatrols > 0) { this.respawnPatrols--; this.spawnPatrol(this.pickDistrict()); }
    // The search light is how a BOA on a bike picks you up: in the red light of a chasing BOA your
    // life bar runs down (main.js); empty and you are caught.
    this.inRed = this.bustT <= 0 && this.live().some(b => b.state === 'pursuit' && this.inCone(b));
    this.detect = maxMeter;
    this.actFlag = act && (anySees || this.actFlag);
  }

  reinforce() {
    const p = this.player.position, cand = [];
    if (this.alt) for (const n of this.alt.nodes) {
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      if (d > 40 && d < 90 && n.nb.length && this.nav.free(n.x, n.z)) cand.push([n.x, n.z]);
    }
    else
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = lineC(i), z = lineC(j), d = Math.hypot(x - p.x, z - p.z);
      if (d > 45 && d < 90 && this.patrolDirs(i, j).length && this.nav.free(x, z) && this.returnField[this.nav.idx(x, z)] !== FAR) cand.push([x, z]);
    }
    if (!cand.length) return;
    const [x, z] = cand[Math.floor(this.rand() * cand.length)];
    // after violence, heavier response: politie on fast e-bikes join in
    const kind = this.violent && this.level >= 3 && this.rand() < .6 ? 'politie' : 'boa';
    const b = this.add(x, z, true, kind);
    b.heading = Math.atan2(p.x - x, p.z - z);
    this.setState(b, this.searchT > .8 ? 'search' : 'pursuit');
    if (kind === 'politie' && !this.politieSaid) { this.politieSaid = true; this.hud.toast('De politie komt erbij'); }
  }
  pickDistrict() { const r = this.rand(); return r < .5 ? 'stad' : r < .85 ? 'dorp' : 'villa'; }
}
