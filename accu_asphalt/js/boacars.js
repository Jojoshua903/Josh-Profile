import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, lineC, roadOk, hwySeg, districtAt } from './world.js';
import { makeCar } from './models/car.js';
import { loadPoliceCar, makePoliceCar } from './policecar.js';
import { show, snap } from './smooth.js';
import { nearestNode as altNearest, chooseTurn } from './altmap.js';

// Three stars and up: Handhaving comes out in cars (one, two at four stars, three at five). No search light, no cone: they don't look for you,
// they come for you. A car drives the street network toward you (the motorway too), and close by
// it comes alongside. Stay next to one for CATCH seconds and you are pinned: busted. Get away
// (a steeg, a garden, the other side of the guardrail) and the bar runs back.
// Below three stars they are still out there: PATROLS cars cruise the streets around you, light
// bar off, at the speed of normal traffic. One that sees you while you're wanted (or stealing)
// radios it in; at three stars every patrol car turns and joins the chase.
const CATCH = 3, NEAR = 3.8, VMAX = 17, CULL = 200, FROM = 3;
const PATROLS = 2, SEE = 28, CRUISE = { dorp: 3.4, stad: 8, villa: 8, snelweg: 12, lowpoly: 7 };

// a white car with the blue and yellow Handhaving stripes and a blue light bar on the roof
let sideTex = null;
function makeBoaCar() {
  const c = makeCar('#f2f2ee');
  if (!sideTex) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
    const g = cv.getContext('2d');
    g.fillStyle = '#1d3f8f'; g.fillRect(0, 0, 512, 64);
    for (let x = 0; x < 512; x += 64) { g.fillStyle = '#ffd200'; g.fillRect(x, 0, 32, 32); g.fillRect(x + 32, 32, 32, 32); }
    g.fillStyle = '#1d3f8f'; g.fillRect(150, 8, 212, 48);
    g.fillStyle = '#ffffff'; g.font = '900 34px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('HANDHAVING', 256, 34);
    sideTex = new THREE.CanvasTexture(cv); sideTex.colorSpace = THREE.SRGBColorSpace;
  }
  const side = new THREE.MeshBasicMaterial({ map: sideTex });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .42), side);
    m.position.set(s * .975, .72, -.1); m.rotation.y = s * Math.PI / 2; c.group.add(m);
  }
  const blue = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#1a2a66', toneMapped: false }));
  c.group.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, .1, .28).translate(0, 1.43, -.35), new THREE.MeshStandardMaterial({ color: '#1c1c1c' })));
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.48, .12, .24).translate(s * .27, 1.53, -.35), blue[s < 0 ? 0 : 1]);
    c.group.add(m);
  }
  c.blue = blue;
  return c;
}

export class BoaCars {
  constructor(scene, world, player, police, hud, audio) {
    Object.assign(this, { scene, world, player, police, hud, audio });
    // no car model (policecar.js): the BOAs drive our own drawn patrol car
    this.list = []; this.spawnT = 0; this.fieldT = 0; this.dist = null; this.t = 0;
    // the progress bar while one rides next to you
    this.bar = document.createElement('div');
    this.bar.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);width:240px;padding:8px 12px;border-radius:10px;background:rgba(10,14,30,.78);color:#fff;font:800 12px/1.2 system-ui,sans-serif;letter-spacing:.06em;text-align:center;display:none;z-index:40;pointer-events:none';
    this.bar.innerHTML = 'BOA-AUTO NAAST JE · RIJD WEG<div style="margin-top:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd200,#e0533d)"></i></div>';
    document.body.appendChild(this.bar);
    this.fill = this.bar.querySelector('i');
  }

  // can a car drive this stretch? Every street and the motorway, not the canal or a dead-end stub
  edgeOk(axis, line, k) { return roadOk(axis, line, k) || (k >= 0 && k < N && hwySeg(axis, line, k)); }
  neighbours(i, j) {
    const out = [];
    if (this.edgeOk('x', j, i)) out.push([i + 1, j]);
    if (this.edgeOk('x', j, i - 1)) out.push([i - 1, j]);
    if (this.edgeOk('z', i, j)) out.push([i, j + 1]);
    if (this.edgeOk('z', i, j - 1)) out.push([i, j - 1]);
    return out;
  }
  nearestNode(x, z) {
    let best = null, bd = Infinity;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      if (!this.neighbours(i, j).length) continue;
      const d = Math.hypot(lineC(i) - x, lineC(j) - z);
      if (d < bd) { bd = d; best = [i, j]; }
    }
    return best;
  }
  // On another map (the low-poly test world, police.alt) the cars use its street graph: a node
  // there is an object { x, z, nb }, here a pair [i, j]. These four hide the difference.
  get alt() { return this.police.alt; }
  nodeXZ(n) { return this.alt ? [n.x, n.z] : [lineC(n[0]), lineC(n[1])]; }
  nodeKey(n) { return this.alt ? n : n[0] + ',' + n[1]; }
  nodeNb(n) { return this.alt ? n.nb : this.neighbours(n[0], n[1]); }
  closest(x, z) { return this.alt ? altNearest(this.alt, x, z) : this.nearestNode(x, z); }
  allNodes() {
    if (this.alt) return this.alt.nodes;
    const out = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) out.push([i, j]);
    return out;
  }

  // steps from every crossing to the crossing nearest to you
  field() {
    const p = this.player.position, s = this.closest(p.x, p.z), D = new Map(), q = [s];
    D.set(this.nodeKey(s), 0);
    while (q.length) {
      const n = q.shift(), d = D.get(this.nodeKey(n));
      for (const m of this.nodeNb(n)) if (!D.has(this.nodeKey(m))) { D.set(this.nodeKey(m), d + 1); q.push(m); }
    }
    this.dist = D;
  }

  // patrol: in somewhere out of sight (40 to 160 m off), on any street that goes somewhere
  spawn(camPos, patrol = false) {
    const p = this.player.position, cand = [], lo = patrol ? 40 : this.alt ? 55 : 90, hi = patrol ? 160 : 170;
    for (const n of this.allNodes()) {
      const [x, z] = this.nodeXZ(n), d = Math.hypot(x - p.x, z - p.z), dc = Math.hypot(x - camPos.x, z - camPos.z);
      if (d > lo && d < hi && dc > 45 && (patrol ? this.nodeNb(n).length : this.dist?.has(this.nodeKey(n)))) cand.push(n);
    }
    if (!cand.length) return;
    const node = cand[Math.floor(Math.random() * cand.length)], [x0, z0] = this.nodeXZ(node);
    const m = makePoliceCar() || makeBoaCar();
    this.scene.add(m.group);
    const c = { m, x: x0, z: z0, h: Math.atan2(p.x - x0, p.z - z0), v: 0, node, next: null, pin: 0, life: 0, patrol };
    if (patrol) { c.prev = node; c.node = this.wander(node, null); const [X, Z] = this.nodeXZ(c.node); c.h = Math.atan2(X - x0, Z - z0); }
    snap(m.group);
    this.list.push(c);
    if (patrol) return;
    if (!this.said) { this.said = true; this.hud.toast("Handhaving komt met auto's · laat ze niet naast je rijden!"); }
    this.audio?.play('radio', c.x, c.z);
  }
  // at a crossing: never back, straight on mostly, no turn right after a turn (altmap.js chooseTurn)
  wander(n, from, mem = null) {
    const fk = from && this.nodeKey(from), all = this.nodeNb(n), opts = all.filter(m => this.nodeKey(m) !== fk);
    if (!opts.length) return from || all[0] || n;
    const [X, Z] = this.nodeXZ(n);
    if (!from) return opts[Math.floor(Math.random() * opts.length)];
    const [FX, FZ] = this.nodeXZ(from), o = opts.map(m => { const [x, z] = this.nodeXZ(m); return { x, z, m }; });
    return chooseTurn(o, X, Z, FX, FZ, Math.random, mem)?.m || from;
  }
  // where a patrol car heads: the right-hand lane toward its next crossing; a gentle speed, and a
  // gap to whatever drives or walks in front of it
  cruise(c, dt, depth = 0) {
    const [FX, FZ] = this.nodeXZ(c.prev), [X, Z] = this.nodeXZ(c.node);
    let dx = X - FX, dz = Z - FZ, L = Math.hypot(dx, dz) || 1;
    if (((c.x - FX) * dx + (c.z - FZ) * dz) / L > L - 3 || Math.hypot(X - c.x, Z - c.z) < 3.5) {
      const n = this.peek(c); c.prev = c.node; c.node = n; c.spin = 0;
      if (depth < 2) return this.cruise(c, dt, depth + 1);
    }
    const zone = this.alt ? 'lowpoly' : districtAt(c.x, c.z);
    const off = this.alt ? 2.8 : zone === 'villa' ? 2.7 : 2.05, ux = dx / L, uz = dz / L;
    let tx = X - uz * off, tz = Z + ux * off;
    if (Math.hypot(X - c.x, Z - c.z) < 9) {          // round the corner: aim a little past the crossing
      const [NX, NZ] = this.nodeXZ(this.peek(c)), ex = NX - X, ez = NZ - Z, E = Math.hypot(ex, ez) || 1;
      tx = X + ex / E * 4 - ez / E * off; tz = Z + ez / E * 4 + ex / E * off;
    }
    let vmax = CRUISE[zone] ?? 8;
    const fx = Math.sin(c.h), fz = Math.cos(c.h), p = this.player.position;
    const ahead = (x, z, w) => {
      const ox = x - c.x, oz = z - c.z, a = ox * fx + oz * fz;
      if (a <= 0 || a > 16 || Math.abs(-ox * fz + oz * fx) > w) return;
      vmax = Math.min(vmax, Math.sqrt(2 * 4 * Math.max(0, a - 4.5)));
    };
    if (p.y < 3) ahead(p.x, p.z, 1.6);
    for (const o of this.list) if (o !== c) ahead(o.x, o.z, 1.8);
    for (const o of this.street?.list || []) ahead(o.x, o.z, 1.8);
    const O = this.lowpoly?.O ?? 5000;
    if (this.alt) for (const o of this.lowpoly?.carList || []) ahead(o.x + O, o.z + O, 1.8);
    // stuck behind something that won't move: after a while it just goes
    if (c.v < .3) { if ((c.stuck = (c.stuck || 0) + dt) > 4) c.ghostT = 2; } else c.stuck = 0;
    if ((c.ghostT = Math.max(0, (c.ghostT || 0) - dt)) > 0) vmax = Math.max(vmax, 3);
    return [tx, tz, vmax];
  }
  peek(c) { return c.after && c.afterOf === c.node ? c.after : (c.afterOf = c.node, c.after = this.wander(c.node, c.prev, c)); }
  remove(c) { this.scene.remove(c.m.group); if (!c.m.shared) c.m.group.traverse(o => o.geometry?.dispose()); this.list.splice(this.list.indexOf(c), 1); }

  update(dt, camPos) {
    this.t += dt;
    const p = this.player.position;
    // your real speed, on foot, on a bike or in a stolen car alike
    if (this.last && dt > 0) this.pv += (Math.min(40, Math.hypot(p.x - this.last.x, p.z - this.last.z) / dt) - this.pv) * Math.min(1, dt * 6);
    this.last = { x: p.x, z: p.z }; this.pv ||= 0;
    const pol = this.police, active = pol.level >= FROM && pol.bustT <= 0;
    if (pol.bustT > 0) {                         // picked up: everybody off the street for a moment
      for (const c of [...this.list]) this.remove(c);
      this.bar.style.display = 'none'; this.patrolT = 8;
      return;
    }
    if (pol.level < FROM) this.said = false;
    for (const c of this.list) {
      if (active && c.patrol) { c.patrol = false; c.next = null; }                    // three stars: they all come
      if (!active && !c.patrol) {                                                      // the chase is off: back on patrol
        c.patrol = true; c.pin = 0; c.prev = this.closest(c.x, c.z); c.node = this.wander(c.prev, null); c.after = null;
      }
    }
    if (active) {
      if ((this.fieldT -= dt) <= 0) { this.fieldT = .6; this.field(); }
      const want = pol.level - FROM + 1 + (pol.violent ? 1 : 0);
      if (this.list.length < want && (this.spawnT -= dt) <= 0) { this.spawnT = 5; this.spawn(camPos); }
    } else {
      // keep PATROLS of them around you; one far off and out of sight goes, a new one comes in
      for (const c of [...this.list]) if (Math.hypot(c.x - p.x, c.z - p.z) > 240 && Math.hypot(c.x - camPos.x, c.z - camPos.z) > 70) this.remove(c);
      for (const c of [...this.list]) if (this.list.length > PATROLS && Math.hypot(c.x - camPos.x, c.z - camPos.z) > 70) this.remove(c);
      if (this.list.length < PATROLS && (this.patrolT = (this.patrolT ?? 1) - dt) <= 0) { this.patrolT = 2.5; this.spawn(camPos, true); }
    }
    this.seenT = Math.max(0, (this.seenT || 0) - dt);

    let pin = 0;
    for (const c of this.list) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
      // where to: on patrol, its lane; close by, a spot right next to you; further away, the next crossing toward you
      let tx, tz, vmax = VMAX;
      if (c.patrol) {
        [tx, tz, vmax] = this.cruise(c, dt);
        // a patrol car that spots you while you're wanted (or busy stealing) calls it in
        if (d < SEE && this.seenT <= 0 && (c.lookT = (c.lookT || 0) - dt) <= 0) {
          c.lookT = .3;
          const t = pol.theft, busy = t && (t.mini || t.hold > 0);
          if ((pol.level > 0 || busy) && this.world.los(c.x, 1.4, c.z, p.x, p.y + 1.1, p.z)) {
            this.seenT = 4;
            pol.report(p.clone ? p.clone() : { ...p }, pol.level > 0 ? 0 : 1);
            this.hud.toast('Een BOA-auto heeft je gezien · hij geeft het door');
            this.audio?.play('radio', c.x, c.z);
          }
        }
      } else if (d < 32) {
        const ux = -dx / (d || 1), uz = -dz / (d || 1);
        tx = p.x + ux * 2.7; tz = p.z + uz * 2.7;
        vmax = Math.min(VMAX, Math.hypot(tx - c.x, tz - c.z) * 2.2 + this.pv + 1);
      } else {
        const [X, Z] = this.nodeXZ(c.node);
        if (Math.hypot(X - c.x, Z - c.z) < 4 || !c.next) {
          const opts = this.nodeNb(c.node), here = this.dist.get(this.nodeKey(c.node)) ?? 99;
          let best = opts.filter(n => (this.dist.get(this.nodeKey(n)) ?? 99) < here);
          if (!best.length) best = opts;
          if (best.length) c.node = best[Math.floor(Math.random() * best.length)];
          c.next = true;
        }
        [tx, tz] = this.nodeXZ(c.node);
        if (Math.hypot(tx - c.x, tz - c.z) > 75) c.node = this.closest(c.x, c.z);
      }
      // steer and drive, slower in sharp turns, slide along walls
      let a = Math.atan2(tx - c.x, tz - c.z) - c.h; a = Math.atan2(Math.sin(a), Math.cos(a));
      const turned = Math.max(-2.6 * dt, Math.min(2.6 * dt, a));
      c.h += turned;
      // a patrol car that went round anyway: on from the crossing nearest to it, the way it faces
      if (c.patrol && (c.spin = (c.spin || 0) + Math.abs(turned)) > Math.PI * 1.6) {
        const here = this.closest(c.x, c.z), fx = Math.sin(c.h), fz = Math.cos(c.h), [HX, HZ] = this.nodeXZ(here);
        let best = null, bd = -2;
        for (const m of this.nodeNb(here)) { const [mx, mz] = this.nodeXZ(m), dot = ((mx - HX) * fx + (mz - HZ) * fz) / (Math.hypot(mx - HX, mz - HZ) || 1); if (dot > bd) { bd = dot; best = m; } }
        if (best) { c.prev = here; c.node = best; c.after = null; c.since = 0; }
        c.spin = 0;
      }
      const target = vmax * Math.max(.3, Math.cos(a));
      c.v += Math.max(-10 * dt, Math.min(6 * dt, target - c.v));
      const q = { x: c.x + Math.sin(c.h) * c.v * dt, z: c.z + Math.cos(c.h) * c.v * dt };
      this.world.collideCircle(q, 1.15);
      c.x = q.x; c.z = q.z;
      // never drive through you: you get nudged aside
      const ex = p.x - c.x, ez = p.z - c.z, e = Math.hypot(ex, ez);
      if (e < 1.7 && e > 1e-4 && p.y < 1.5) { p.x = c.x + ex / e * 1.7; p.z = c.z + ez / e * 1.7; }
      // pinned: right next to you, on the ground (a roof or a staircase is out of reach)
      c.pin = !c.patrol && d < NEAR && p.y < 1.2 ? c.pin + dt : Math.max(0, c.pin - dt * .7);
      pin = Math.max(pin, c.pin);
      // draw
      const g = c.m.group, near = Math.hypot(c.x - camPos.x, c.z - camPos.z) < CULL;
      g.visible = near;
      if (near) {
        show(g, c.x, c.z, c.h, dt); g.position.y = 0;
        for (const w of c.m.wheels) w.spin.rotation.x += c.v * dt / .34;
        const f = c.patrol ? -1 : Math.floor(this.t * 6) % 2;        // the light bar only flashes in a chase
        c.m.blue[0].color.set(f > 0 ? '#3a6bff' : '#101a44'); c.m.blue[1].color.set(f === 0 ? '#3a6bff' : '#101a44');
      }
    }
    this.bar.style.display = pin > .15 ? 'block' : 'none';
    this.fill.style.width = Math.min(100, pin / CATCH * 100) + '%';
    if (pin >= CATCH) {
      this.bar.style.display = 'none';
      for (const c of [...this.list]) this.remove(c);
      this.police.bust('Een BOA-auto reed naast je en zette je klem');
    }
  }
}
