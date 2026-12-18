import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeCar, WHEEL_R } from './models/car.js';
import { makeSupercar } from './models/supercar.js';
import { ease } from './smooth.js';
import { CarDamage, stage } from './cardamage.js';
import { makeScooter, makeVan, makeBoat, mooredBoats, inCanal, CANAL, Wake } from './vehicles.js';
import { makePlane, parkedPlanes, flyPlane } from './plane.js';
import { poseRide, poseStand } from './humans.js';

// Car theft. Parked cars are keyless; with the relaisbox (Tel-O-Foon) you catch the key signal
// from the owner's house and the car opens. Stand at the driver's door and hold F for a few
// seconds; one in four sets off the alarm. Then W/S throttle and brake, A/D steer, F to get out.
// No relaisbox, no car: a window you can't smash quietly is not worth the trouble.
const REACH = 2.6, RELAY = 3.2, ALARM = .25;
// Not every car is the same: a rusty koekblik barely gets to 60, a supercar does over 150.
// The type follows from where the car stands (the same car is always the same type); a supercar
// is rare, gets the low supercar model (models/supercar.js) as soon as you come near it, and its
// alarm goes off more often. top m/s, acc and brake m/s², grip how sharply it turns.
const TYPES = {
  koekblik: { name: 'Koekblik',   top: 17, acc: 6,  brake: 16, grip: 2.0, alarm: .1,  w: 22 },
  gezin:    { name: 'Gezinsauto', top: 23, acc: 9,  brake: 20, grip: 2.1, alarm: .25, w: 32 },
  hatch:    { name: 'Hatchback',  top: 27, acc: 12, brake: 22, grip: 2.4, alarm: .25, w: 26 },
  sport:    { name: 'Sportwagen', top: 36, acc: 17, brake: 27, grip: 2.7, alarm: .4,  w: 14 },
  super:    { name: 'Supercar',   top: 44, acc: 22, brake: 30, grip: 3.0, alarm: .6,  w: 6, color: ['#ff5a00', '#ffd400', '#e10600', '#1fd2ff'] },
  // the other vehicles (vehicles.js). frag: how fast it gets damaged (cardamage.js); R, nose, nr: the
  // collision circles; engine: where the smoke and fire come from (m from the centre, + = front);
  // box: the parked footprint (length, width). A scooter is quick and nimble but breaks fast and
  // you sit in the open; a busje is slow and heavy but takes a beating.
  scooter:  { name: 'Scooter', top: 16, acc: 14, brake: 18, grip: 3.6, alarm: .05, w: 9, frag: 2.2, R: .5, nose: .6, nr: .4, engine: -.55, box: [1.9, .8], open: true,
    color: ['#e3b11c', '#e9ecef', '#c0392b', '#2fb3e0', '#111417', '#3c6a4a'] },
  busje:    { name: 'Busje',   top: 21, acc: 6.5, brake: 13, grip: 1.6, alarm: .2, w: 9, frag: .45, R: 1.25, nose: 1.6, nr: 1.0, engine: 2.1, box: [5.4, 2.2],
    color: ['#f2f2ee', '#f2f2ee', '#f2f2ee', '#1d2a3a', '#e3b11c'] },
  boot:     { name: 'Speedboot', top: 30, acc: 9, brake: 0, grip: 1.3, alarm: 0, w: 0, frag: .8, engine: -2.4, boat: true },
  // a small sports plane (plane.js): flies, so the top speed and grip here are only for the HUD
  vliegtuig: { name: 'Sportvliegtuig', top: 64, acc: 13, brake: 9, grip: 1, alarm: 0, w: 0, frag: .7, engine: 1.9, box: [6.5, 2], plane: true },
};
const VAN_LOGO = ['#c0392b', '#2b4a8a', '#e3b11c', null];
const TYPE_LIST = Object.entries(TYPES), TYPE_SUM = TYPE_LIST.reduce((a, [, t]) => a + t.w, 0);
export function carType(c) {
  if (!c.kind) {
    const h = Math.abs(Math.sin(c.x * 12.9898 + c.z * 78.233) * 43758.5453) % 1;
    let r = h * TYPE_SUM;
    c.kind = TYPE_LIST.find(([, t]) => (r -= t.w) <= 0)?.[0] || 'gezin';
    // already a normal car model (P-Centrum, a hijacked car): it stays a car
    if (c.dyn && (c.kind === 'super' || c.kind === 'scooter' || c.kind === 'busje')) c.kind = 'sport';
    const t = TYPES[c.kind];
    if (t.color) c.color = t.color[Math.floor(h * 997) % t.color.length];
    if (c.kind === 'busje') c.logo = VAN_LOGO[Math.floor(h * 331) % VAN_LOGO.length];
  }
  const t = TYPES[c.kind];
  c.frag = t.frag ?? 1; c.engine = t.engine ?? 1.6;
  return t;
}
// the supercar model with the same handles as a normal car (wheels that steer and spin, lights)
function supercarModel(color) {
  const m = makeSupercar(color);
  m.wheels = m.wheels.map((w, i) => {
    const pivot = new THREE.Group(); pivot.position.copy(w.position); w.position.set(0, 0, 0);
    m.group.remove(w); pivot.add(w); m.group.add(pivot);
    return { pivot, spin: w, front: i < 2 };
  });
  m.lights = (on, brake = 0) => { m.mats.head.color.setScalar(on ? 1.8 : .45); m.mats.tail.color.setScalar(brake ? 2.4 : on ? 1.2 : .5); };   // the lenses glow brighter
  return m;
}
const modelFor = c => {
  const t = carType(c);
  return t === TYPES.super ? supercarModel(c.color) : t === TYPES.boot ? makeBoat(c.color) : t === TYPES.vliegtuig ? makePlane(c.color) : t === TYPES.scooter ? makeScooter(c.color) : t === TYPES.busje ? makeVan(c.color, c.logo) : makeCar(c.color);
};
const SPECIAL = [TYPES.super, TYPES.scooter, TYPES.busje];       // parked as a normal car, swapped for their own model nearby
const kmh = t => Math.round(t.top * 3.6 / 5) * 5;
const TOP = 26, REV = 7, ACC = 11, BRAKE = 22, DRAG = .5, GRIP = 2.2, R = 1.15;

export class CarTheft {
  constructor(scene, world, player, economy, police, hud, audio) {
    Object.assign(this, { scene, world, player, economy, police, hud, audio });
    this.car = null;                     // the car you are in
    this.hold = 0; this.target = null; this.speed = 0;
    this.left = [];                      // stolen cars parked somewhere: { mesh, x, z, rot, col }
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this.wrecks = []; this.puffs = [];                    // write-offs smoking until they're towed, and their smoke
    this.puffGeo = new THREE.IcosahedronGeometry(.45, 1);
    this.damage = new CarDamage(scene, audio);         // dents, cracked glass, smoke and fire (cardamage.js)
    this.boats = mooredBoats(scene);                    // speedboats at the jetties on the canal (vehicles.js)
    this.planes = parkedPlanes(scene);                  // a plane on the A42 (plane.js); Blokstad adds one at its airfield
    this.wake = new Wake(scene);
    this.jack = null;                                   // pulling a driver out of a street car: { sc, t }
  }

  get driving() { return !!this.car; }
  get has() { return this.economy.has('relais'); }

  // the parked car (or one you left) next to you; a boat counts from the quay or the jetty
  nearest() {
    const p = this.player.position;
    let best = null, bd = REACH + 1.2;
    for (const c of [...this.world.cars, ...this.left, ...this.boats, ...this.planes]) {
      if (c.gone || c.wrecked) continue;                     // a write-off can't be driven or relayed
      const d = Math.hypot(c.x - p.x, c.z - p.z) - (c.boat ? 1.2 : c.plane ? 2.6 : 0);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  // a car in the traffic with somebody at the wheel (streetcars.js) right next to you
  nearestDriven() {
    const p = this.player.position;
    let best = null, bd = 3.4;
    for (const sc of this.street?.list || []) {
      if (sc.sleep || !sc.m.group.visible || this.lowpoly?.on) continue;
      const d = Math.hypot(sc.x - p.x, sc.z - p.z);
      if (d < bd) { bd = d; best = sc; }
    }
    // the low-poly city has its own traffic (lowpoly.js carList, in that map's frame): same deal
    if (this.lowpoly?.on) for (const t of this.lowpoly.carList || []) {
      if (!t.A || !t.g.visible) continue;
      t.g.getWorldPosition(this.jv ||= new THREE.Vector3());
      const d = Math.hypot(this.jv.x - p.x, this.jv.z - p.z) - Math.max(0, (t.len || 4.7) - 4.7) * .3;
      if (d < bd) { bd = d; best = { lp: t, x: this.jv.x, z: this.jv.z, h: t.h, speed: t.v, color: '#c9ccd0' }; }
    }
    return best;
  }

  // F pressed on foot: returns true when it was about a car
  pressF() {
    if (this.car) { this.exit(); return true; }
    if (this.player.bike || this.jack) return false;
    const c = this.nearest();
    if (!c) {
      const sc = this.nearestDriven(); if (!sc) return false;
      if (sc.speed > 5) { this.hud.toast('Te snel om de deur open te trekken! Ga voor hem staan, dan remt hij'); return true; }
      this.startJack(sc); return true;
    }
    if (c.free) { this.enter(c); return true; }
    if (!c.mine && !this.has) { this.hud.toast('Op slot. Met een relaisbox van Tel-O-Foon krijg je keyless auto\'s open'); return true; }
    if (c.mine) { this.enter(c); return true; }
    return false;                                           // hold F (update) to relay
  }

  // ---------- carjacking (GTA) ----------
  // F at a car in the traffic that stands still or crawls: the driver brakes (sc.held), you walk to
  // the driver's door, pull them out onto the pavement (they run off and call it in, people film it),
  // get in and drive off. Worse than a parked car: the BOA's get a stolen-car report straight away.
  startJack(sc) {
    sc.held = true; sc.speed = 0; if (sc.lp) sc.lp.held = true;
    const door = { x: sc.x + Math.cos(sc.h) * 1.5, z: sc.z - Math.sin(sc.h) * 1.5 };
    this.jack = { sc, t: 0, from: this.player.position.clone(), door };
    this.audio.play('thud', sc.x, sc.z);
    this.hud.toast('"Hé! Wat doe je?!" · je trekt de deur open');
  }
  tickJack(dt) {
    const j = this.jack, p = this.player, sc = j.sc;
    j.t += dt;
    const k = Math.min(1, j.t / .45);                          // step to the door
    p.position.x = j.from.x + (j.door.x - j.from.x) * k; p.position.z = j.from.z + (j.door.z - j.from.z) * k;
    p.heading = Math.atan2(sc.x - p.position.x, sc.z - p.position.z);
    if (j.t < .8) return;
    // out you go: the driver stumbles onto the pavement, the car is yours
    this.jack = null; sc.held = false;
    const out = { x: sc.x + Math.cos(sc.h) * 2.8, z: sc.z - Math.sin(sc.h) * 2.8 };
    this.onJack?.(out, sc);                                   // main.js: the ejected driver (npcs), report, filming
    const took = sc.lp ? this.lowpoly.take(sc.lp) : (this.street.take(sc), { model: sc.m, color: sc.color });
    const c = { x: sc.x, z: sc.z, rot: sc.h, color: took.color, model: took.model, dyn: took.model.group, kind: Math.random() < .5 ? 'gezin' : 'hatch', jacked: true };
    this.enter(c);
    this.hud.toast(`Carjacking! ${carType(c).name} gekaapt · de bestuurder belt de BOA's (kenteken ${this.plate()})`);
  }
  plate() { const L = 'BDFGHJKLNPRSTXZ', r = n => Array.from({ length: n }, () => L[Math.floor(Math.random() * L.length)]).join(''); return `${r(2)}-${100 + Math.floor(Math.random() * 900)}-${r(1)}`; }

  update(dt, keys, input) {
    this.showSupercars();
    this.tickWrecks(dt);
    this.damage.update(dt, performance.now() / 1000, this.player.position, c => this.boom(c));
    this.wake.update(dt);
    for (const b of this.boats) if (b !== this.car && !b.gone) {               // moored boats bob on the water
      const t = performance.now() / 1000 + b.x;
      b.dyn.position.y = (b.wy || 0) + .02 + Math.sin(t * 1.3) * .04; b.dyn.rotation.z = Math.sin(t * .9) * .02;
    }
    if (this.car) return this.drive(dt, input);
    if (this.jack) { this.tickJack(dt); return true; }
    const p = this.player;
    this.target = p.bike ? null : this.nearest();
    const c = this.target;
    if (!c) {
      if (this.hold) { this.hold = 0; this.hud.holdProgress(0); } this.relaying = false;
      const sc = !p.bike && this.nearestDriven();
      if (sc) this.hud.prompt([['F', sc.speed > 5 ? 'Te snel · ga voor hem staan zodat hij remt' : 'Bestuurder eruit trekken (carjacking)']]);
      return;
    }
    const t = carType(c), what = `${t.name} · tot ${kmh(t)} km/u`;
    if (c.free) { this.hud.prompt([['F', `Instappen · ${t.name.toLowerCase()} (sleutel zit erin) · tot ${kmh(t)} km/u`]]); return; }
    if (c.mine) { this.hud.prompt([['F', `Instappen · gejatte ${t.name.toLowerCase()} (${kmh(t)} km/u)`]]); return; }
    if (!this.has) { this.hud.prompt([['F', `${what} · op slot (relaisbox nodig)`]]); return; }
    this.hud.prompt([['F', `Vasthouden · keyless signaal opvangen · ${what}`]]);
    this.relaying = !!keys.KeyF && p.speed < .6;
    if (this.relaying) {
      if (this.hold === 0) this.audio.play('tap');
      this.hold += dt;
      this.hud.holdProgress(this.hold / RELAY);
      if (this.hold >= RELAY) {
        this.hold = 0; this.hud.holdProgress(0); this.relaying = false;
        // the relaisbox burns out after one car: buy a new one at Tel-O-Foon
        this.economy.owned.delete('relais'); this.economy.save();
        if (Math.random() < (t.alarm ?? ALARM)) {
          this.audio.play('alarm', c.x, c.z);
          this.police.alarm?.(new THREE.Vector3(c.x, 0, c.z), 'Autoalarm! Iemand belt de BOA\'s');
          this.hud.toast('Autoalarm! Rijden, nu! (relaisbox opgebrand)');
        } else this.hud.toast('Klik. Hij is open. De relaisbox is opgebrand.');
        this.enter(c);
      }
    } else if (this.hold) { this.hold = 0; this.hud.holdProgress(0); }
  }

  // swap the parked instance for a moving car and put the player in the driver's seat
  // a parked supercar looks like one: the normal car it was drawn as is swapped for the supercar
  // model when you come within 80 m (checked every half second)
  showSupercars() {
    const p = this.player.position;
    if ((this.scT = (this.scT || 0) - 1 / 60) > 0) return;
    this.scT = .5;
    for (const c of this.world.cars) {
      if (c.dyn || c.gone || c.wrecked || Math.abs(c.x - p.x) > 80 || Math.abs(c.z - p.z) > 80) continue;
      if (!SPECIAL.includes(carType(c))) continue;
      const m = modelFor(c);
      c.model = m; c.dyn = m.group;
      m.group.position.set(c.x, 0, c.z); m.group.rotation.y = c.rot;
      m.lights(false);
      this.scene.add(m.group);
      for (const [im, i] of c._ms || []) { im.setMatrixAt(i, this.zero); im.instanceMatrix.needsUpdate = true; }
    }
  }

  // swap the parked instance for a moving car and put the player in the driver's seat
  enter(c) {
    let mesh = c.dyn;
    if (!mesh) {
      const car = modelFor(c);
      mesh = car.group; c.model = car;
      this.scene.add(mesh);
      for (const [im, i] of c._ms || []) { im.setMatrixAt(i, this.zero); im.instanceMatrix.needsUpdate = true; }
      c.dyn = mesh;
    }
    c.model.lights(true);
    if (c.col) c.col.off = true;
    c.mine = true;
    if (!this.left.includes(c)) this.left.push(c);
    mesh.position.set(c.x, c.boat ? (c.wy || 0) + .02 : c.plane ? (c.y || 0) : 0, c.z); mesh.rotation.y = c.rot;
    this.car = c; this.speed = 0; this.dir = null; this.lastV = 0;
    // a speedboat from the harbour (lowpoly.js): stolen, and the harbour master calls it in
    if (c.harbour && !c.stolen) { c.stolen = true; this.police.report(this.player.position.clone(), 1); setTimeout(() => this.hud.toast('Speedboot gestolen! De havenmeester belt de BOA'), 1400); }
    // a plane from the motorway or the airfield (plane.js): two stars straight away, the tower saw it
    if (c.planeSpot && !c.stolen) { c.stolen = true; this.police.report(this.player.position.clone(), 2); setTimeout(() => this.hud.toast('Vliegtuig gestolen! De verkeerstoren slaat alarm'), 1400); }
    const p = this.player;
    p.position.set(c.x, 0, c.z); p.heading = c.rot;
    p.vel?.set(0, 0, 0);
    p.inCar = true;
    const t = carType(c); this.spec = t;
    // on a scooter you sit in the open, at the wheel of a speedboat you stand: you stay visible
    this.seat = t.open ? 'ride' : t.boat ? 'stand' : null;
    p.avatar.visible = !!this.seat;
    if (this.seat) this.placeRider();
    this.hud.toast(t.plane ? `${t.name} · W/S gas · A/D sturen · Spatie neus omhoog (opstijgen vanaf 95 km/u) · Shift neus omlaag · F uitstappen aan de grond`
      : t.boat ? `${t.name} · tot ${kmh(t)} km/u · W gas · S tegengas · A/D sturen · F aanmeren bij de kade`
      : `${t.name} · tot ${kmh(t)} km/u · W gas · S rem/achteruit · A/D sturen · spatie handrem (driften) · F uitstappen`);
  }
  // the player on the scooter saddle or behind the boat's console, moving with it
  placeRider() {
    const c = this.car, p = this.player, a = p.avatar;
    p.mesh.position.set(c.x, c.dyn.position.y, c.z); p.mesh.rotation.set(c.dyn.rotation.x, c.rot, c.dyn.rotation.z);
    if (this.seat === 'ride') { a.position.set(0, .12, -.32); poseRide(p.human, 1.2, this.steerV || 0); }
    else { a.position.set(0, .5, -.25); poseStand(p.human, 0); }
  }

  exit(force, stay) {
    const c = this.car; if (!c) return;
    if (c.plane && c.air && !force) { this.hud.toast('Eerst landen!'); return; }
    if (!force && Math.abs(this.speed) > (c.boat ? 3 : 4)) { this.hud.toast(c.boat ? 'Eerst vaart minderen' : 'Eerst afremmen'); return; }
    if (c.plane) {                                            // forced out in the air: the plane is put down where it is
      c.air = false; c.thr = 0; c.pitch = c.roll = 0; c.y = Math.max(0, this.world.groundAt ? this.world.groundAt(c.x, c.z, 0) : 0);
      c.dyn.position.y = c.y; c.dyn.rotation.set(0, c.rot, 0);
    }
    const p = this.player, h = c.rot, t = this.spec || TYPES.gezin;
    if (c.boat) {
      // moor: on the canal step onto the quay on the nearest side; at sea onto the nearest bit of
      // quay or jetty (lowpoly.js). The boat stays where it floats.
      if (inCanal(c.x, c.z) || !this.lowpoly?.on) {
        const s = c.z > CANAL.z ? 1 : -1;
        p.position.set(Math.max(CANAL.x0 + 1, Math.min(CANAL.x1 - 1, c.x)), 0, CANAL.z + s * 6.6);
      } else {
        const q = this.lowpoly.shoreNear(c.x, c.z) || (force ? c.dock : null);
        if (!q) { this.hud.toast('Te ver van de kant · vaar naar de kade of de steiger om aan te meren'); return; }
        p.position.set(q.x, q.y || 0, q.z);
      }
    } else {
      // park it where it stands: new collider, step out on the driver's side
      const [L, Wd] = t.box || [4.7, 2], along = Math.abs(Math.sin(h)) > .7, [w, d] = along ? [L, Wd] : [Wd, L];
      c.col = this.world.collider(c.x - w / 2, c.x + w / 2, c.z - d / 2, c.z + d / 2, t.open ? 1 : 1.45);
      const sx = Math.cos(h), sz = -Math.sin(h), off = t.open ? 1 : 1.6;
      if (!stay) p.position.set(c.x + sx * off, 0, c.z + sz * off);
    }
    this.world.collideCircle(p.position, .4);
    p.avatar.visible = true; p.inCar = false;
    if (this.seat) { p.avatar.position.set(0, 0, 0); p.mesh.rotation.set(0, p.heading, 0); poseStand(p.human, 0); this.seat = null; }
    c.model?.lights(false);
    this.hud.speedo(null);
    this.car = null; this.speed = 0;
    this.audio.play('thud', c.x, c.z);
  }

  // ---------- the speedboat ----------
  // No brakes, only reverse thrust and the water holding you back. It glides: the way it moves
  // trails well behind where the bow points. It bobs on the waves, the bow lifts when you open it
  // up, it leans into a turn, and white foam spreads behind it. Bow, stern and sides have to stay
  // on the canal (vehicles.js CANAL) or the sea around Blokstad (lowpoly.js): at the quay it stops with a bump (and dents).
  onWater(x, z) { return inCanal(x, z) || !!this.lowpoly?.seaAt(x, z); }
  sail(dt, input, S, weak, hp) {
    const c = this.car, p = this.player, t = performance.now() / 1000, top = S.top * weak;
    if (input.fwd) this.speed += S.acc * weak * (1 - .6 * Math.max(0, this.speed) / top) * dt;
    else if (input.back) this.speed -= S.acc * .55 * dt;
    this.speed -= this.speed * (input.fwd || input.back ? .12 : .45) * dt;
    this.speed = Math.max(-5, Math.min(top * (input.sprint ? 1.1 : 1), this.speed));
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const turn = steer * S.grip * Math.min(1, Math.abs(this.speed) / 3);
    c.rot += turn * dt * Math.sign(this.speed || 1);
    if (this.dir == null || this.speed < 0) this.dir = c.rot;
    const slipA = Math.atan2(Math.sin(c.rot - this.dir), Math.cos(c.rot - this.dir));
    this.dir += slipA * Math.min(1, dt * 1.6);
    const mx = Math.sin(this.dir), mz = Math.cos(this.dir), step = this.speed * dt;
    const nx = c.x + mx * step, nz = c.z + mz * step, fx = Math.sin(c.rot), fz = Math.cos(c.rot);
    const hull = [[2.7, 0], [-2.4, 0], [0, 1.05], [0, -1.05], [1.8, .7], [1.8, -.7], [-2.2, .95], [-2.2, -.95]];
    if (hull.every(([a, b]) => this.onWater(nx + fx * a + fz * b, nz + fz * a - fx * b))) { c.x = nx; c.z = nz; }
    else {
      const crash = Math.abs(this.speed), before = stage(c);
      if (crash > 3) {
        const dmg = this.damage.hit(c, crash, .8, { x: mx * Math.sign(this.speed), z: mz * Math.sign(this.speed) });
        if (dmg > 12) this.onCrash?.(c, dmg);
        this.audio.play('thud', c.x, c.z);
      }
      this.speed *= -.25;
      if (this.afterHit(c, before)) return true;
      if (inCanal(c.x, c.z)) c.z += Math.sign(CANAL.z - c.z) * .04;                     // drift back off the quay wall
    }
    // on the water: bobbing, the bow up at speed, leaning into the turn
    const fast = Math.max(0, this.speed) / top;
    this.roll = ease(this.roll || 0, -turn * .06 * Math.min(1, Math.abs(this.speed) / 10) + Math.sin(t * 1.1) * .02, 3, dt);
    this.pitch = ease(this.pitch || 0, -fast * .12 + Math.sin(t * 1.4) * .015, 2, dt);
    c.dyn.position.set(c.x, (c.wy || 0) + .02 + Math.sin(t * 1.7) * .05 + Math.sin(t * 2.9) * .02 + fast * .12, c.z);
    c.dyn.rotation.set(this.pitch, c.rot, this.roll);
    if (Math.abs(this.speed) > 2.5 && (this.wakeT = (this.wakeT || 0) - dt) <= 0) {
      this.wakeT = .07;
      const sx = c.x - fx * 2.5, sz = c.z - fz * 2.5;
      this.wake.add(sx + (Math.random() - .5) * .5, sz + (Math.random() - .5) * .5, .7 + fast * 1.4, c.wy || 0);
      if (fast > .4) for (const s of [-1, 1]) this.wake.add(c.x + fx * 1.2 + fz * s * 1.1, c.z + fz * 1.2 - fx * s * 1.1, .5, c.wy || 0);   // spray at the bow
    }
    c.model.lights(true);
    p.position.set(c.x, 0, c.z); p.heading = c.rot;
    this.placeRider();
    this.audio.wind?.(Math.abs(this.speed) * .8);
    this.hud.speedo(Math.abs(this.speed) * 3.6, this.speed < -.3 ? 'R' : this.speed > .3 ? 'D' : 'N');
    this.hud.carHp?.(hp);
    this.hud.prompt([['F', Math.abs(this.speed) > 3 ? 'Vaart minderen om aan te meren' : 'Aanmeren · op de kade stappen']]);
    return true;
  }

  // ---------- your garage (activities.js) ----------
  // put the car you drive away: it's gone from the street, kept as { kind, color } in the save
  stash() {
    const c = this.car; if (!c || c.boat) return null;
    const g = { kind: c.kind, color: c.color, logo: c.logo || null, name: carType(c).name };
    this.exit(true);
    this.scene.remove(c.dyn); c.gone = true;
    if (c.col) c.col.off = true;
    this.left.splice(this.left.indexOf(c), 1);
    this.damage.cars.delete(c);
    return g;
  }
  // get one out: a fresh car on the street in front of the house, and you're in it
  takeOut(g, x, z, rot) {
    const c = { x, z, rot, color: g.color, kind: g.kind, logo: g.logo, mine: true };
    this.enter(c);
  }
  // the garage fixes everything: a new body (no dents), clean glass, full condition
  repair() {
    const c = this.car; if (!c) return;
    const old = c.dyn, m = modelFor(c);
    m.group.position.copy(old.position); m.group.rotation.copy(old.rotation);
    this.scene.remove(old); this.scene.add(m.group);
    c.model = m; c.dyn = m.group; c.hp = 100;
    c.cracked = c.shattered = c.ownGeo = false; c.cracks = null;
    this.damage.cars.delete(c);
    m.lights(true);
  }

  // ---------- damage ----------
  // after a hit: tell the player when the car goes into a worse stage; on fire you're out at once
  afterHit(c, before) {
    const st = stage(c);
    if (st === before) return false;
    if (st === 3) {
      this.exit(true); c.dyn.position.set(c.x, 0, c.z);
      this.player.position.x += Math.cos(c.rot) * .8; this.player.position.z -= Math.sin(c.rot) * .8;
      this.hud.toast('Je auto staat in brand! Wegwezen, hij gaat zo ontploffen!');
      return true;
    }
    this.hud.toast(st === 2 ? 'Rook uit de motorkap! Hij wordt traag. Nog een harde klap en hij vliegt in brand'
      : 'Deuk erin en een barst in de ruit · hij trekt een beetje scheef');
    return false;
  }
  // hit by traffic while driving (main.js): damage from the side or the back
  impact(speed) {
    const c = this.car; if (!c) return;
    const before = stage(c);
    const a = c.rot + Math.PI / 2 * (Math.random() < .5 ? 1 : -1) + (Math.random() < .3 ? Math.PI / 2 : 0);
    this.damage.hit(c, speed + 4, .7, { x: Math.sin(a), z: Math.cos(a) });
    this.afterHit(c, before);
  }
  // BOOM (cardamage.js): it hurts within 7 m, the car is a black husk and the tow truck comes later
  boom(c) {
    const p = this.player, d = Math.hypot(p.position.x - c.x, p.position.z - c.z);
    if (d < 7 && p.hp != null) {
      p.hp = Math.max(1, p.hp - (7 - d) * 9); p.safeT = 0; this.hud.lives?.(p.hp, 100, true);
      this.hud.toast('BOEM! Je stond te dichtbij');
    } else this.hud.toast('BOEM! Daar gaat je auto');
    const m = c.model.mats;
    m.paint.color.set('#1a1816'); m.paint.roughness = 1; m.paint.clearcoat = 0; m.paint.metalness = 0;
    m.glass.opacity = 0; m.glass.transparent = true;
    if (c.cracks) c.cracks.visible = false;
    c.model.lights(false);
    c.mine = false; c.wreckT = 22; c.puffT = 0;
    if (!this.wrecks.includes(c)) this.wrecks.push(c);
  }

  // ---------- write-offs ----------
  // A hard crash: you scramble out (and it hurts), the car is dented, dark and dead, smoke pours
  // from the bonnet, and after a while the tow truck has taken it: the car is gone for good.
  wreck(c, kmh) {
    this.exit(true);
    const p = this.player;
    c.mine = false; c.wrecked = true; c.wreckT = 7; c.puffT = 0;
    const m = c.model.mats;
    m.paint.color.multiplyScalar(.32); m.paint.roughness = .95; m.paint.clearcoat = 0; m.paint.metalness = .2;
    m.glass.opacity = .55; m.glass.transparent = true; m.glass.color.set('#3a3f44');
    c.model.lights(false);
    c.dyn.rotation.set(-.07, c.rot, .06);                             // nose dipped, a bit skewed
    for (const w of c.model.wheels) if (w.front) w.pivot.rotation.y = .5;
    if (p.hp != null) { p.hp = Math.max(1, p.hp - Math.min(45, kmh * .35)); p.safeT = 0; }
    this.audio.play('thud', c.x, c.z); setTimeout(() => this.audio.play('thud', c.x, c.z), 110);
    this.hud.toast(`Total loss! Vol op een muur met ${Math.round(kmh)} km/u. Je auto is kapot`);
    this.wrecks.push(c);
  }
  tickWrecks(dt) {
    for (const c of this.wrecks) {
      c.wreckT -= dt;
      // grey smoke from the bonnet: puffs that rise, swell and fade
      if (c.wreckT > 0 && (c.puffT -= dt) <= 0) {
        c.puffT = .14;
        const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: c.wreckT > 5 ? '#3a3a3a' : '#7a7a76', transparent: true, opacity: .55, depthWrite: false }));
        puff.position.set(c.x + Math.sin(c.rot) * 1.6 + (Math.random() - .5) * .5, 1, c.z + Math.cos(c.rot) * 1.6 + (Math.random() - .5) * .5);
        puff.userData = { t: 0, vx: (Math.random() - .5) * .4, vz: (Math.random() - .5) * .4 };
        this.scene.add(puff); this.puffs.push(puff);
      }
      if (c.wreckT <= 0 && !c.gone) {                                 // towed away
        this.scene.remove(c.dyn); c.gone = true;
        if (c.col) c.col.off = true;
        this.left.splice(this.left.indexOf(c), 1);
        this.hud.toast('Je kapotte auto is weggesleept');
      }
    }
    this.wrecks = this.wrecks.filter(c => !c.gone);
    for (const s of this.puffs) {
      const u = s.userData; u.t += dt;
      s.position.y += dt * 1.4; s.position.x += u.vx * dt; s.position.z += u.vz * dt;
      s.scale.setScalar(.6 + u.t * 1.1);
      s.material.opacity = Math.max(0, .55 * (1 - u.t / 2.4));
      if (u.t > 2.4) { this.scene.remove(s); s.material.dispose(); }
    }
    this.puffs = this.puffs.filter(s => s.userData.t <= 2.4);
  }

  drive(dt, input) {
    const c = this.car, p = this.player;
    // throttle / brake / reverse
    // a badly damaged car (under 40%) loses top speed and pulling power
    const hp = c.hp ?? 100, weak = hp < 40 ? .55 + .45 * hp / 40 : 1;
    const S = this.spec || TYPES.gezin, top = S.top * weak, acc = S.acc * weak * (1 - .55 * Math.max(0, this.speed) / top), brk = S.brake;
    if (S.boat) return this.sail(dt, input, S, weak, hp);
    if (S.plane) return flyPlane(this, dt, input);
    if (input.fwd) this.speed += (this.speed < 0 ? brk : acc) * dt;
    else if (input.back) this.speed -= (this.speed > 0 ? brk : S.acc * .6) * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), DRAG * 6 * dt);
    this.speed = Math.max(-REV, Math.min(top * (input.sprint ? 1.15 : 1), this.speed));
    // steering: needs speed, a bit tighter when slow
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const turn = steer * S.grip * Math.min(1, Math.abs(this.speed) / 6) * (1 - Math.min(.5, Math.abs(this.speed) / 60));
    // handbrake (space): the back lets go, the car turns faster and slides; the way it moves (dir)
    // trails behind the way it points (c.rot), and catches up again when you let go: a drift
    const hand = input.hand && Math.abs(this.speed) > 6;
    c.rot += turn * dt * Math.sign(this.speed || 1) * (hand ? 1.75 : 1);
    // a bent axle: under 70% the car pulls to one side, more the worse it is
    if (hp < 70) c.rot += (c.pull || 1) * (70 - hp) / 70 * .07 * Math.min(1, Math.abs(this.speed) / 10) * dt * Math.sign(this.speed);
    if (hand) this.speed -= Math.sign(this.speed) * 5 * dt;
    if (this.dir == null || this.speed < 0) this.dir = c.rot;
    const slipA = Math.atan2(Math.sin(c.rot - this.dir), Math.cos(c.rot - this.dir));
    this.dir += slipA * Math.min(1, dt * (hand ? 1.3 : 7));
    const slip = Math.abs(slipA);
    if (slip > .22 && Math.abs(this.speed) > 7) {
      this.speed -= Math.sign(this.speed) * slip * 3 * dt;                 // sliding costs speed
      if ((this.skidT = (this.skidT || 0) - dt) <= 0) { this.skidT = .38; this.audio.play('skid', c.x, c.z); }
      if ((this.smokeT = (this.smokeT || 0) - dt) <= 0) {                  // tyre smoke from the rear wheels
        this.smokeT = .05;
        for (const sx of [-.85, .85]) {
          const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: '#d9d7d2', transparent: true, opacity: .45, depthWrite: false }));
          puff.position.set(c.x - Math.sin(c.rot) * 1.4 + Math.cos(c.rot) * sx, .35, c.z - Math.cos(c.rot) * 1.4 - Math.sin(c.rot) * sx);
          puff.scale.setScalar(.5); puff.userData = { t: .6, vx: (Math.random() - .5) * .6, vz: (Math.random() - .5) * .6 };
          this.scene.add(puff); this.puffs.push(puff);
        }
      }
    }
    // Move in small steps (at most 25 cm each): at 100 km/h a car covers more than a metre per frame
    // and would jump straight through a wall or fence into a building, where you'd never see it again.
    const NOSE = S.nose ?? 1.3, fx = Math.sin(c.rot) * NOSE, fz = Math.cos(c.rot) * NOSE, mx = Math.sin(this.dir), mz = Math.cos(this.dir), CR = S.R ?? R;
    const total = this.speed * dt, steps = Math.max(1, Math.ceil(Math.abs(total) / .25));
    let lost = 0, head = 0, hitX = 0, hitZ = 0;                                          // head: how much of the step was stopped (1 = full on)
    const wasIn = this.world.blocked(c.x, .6, c.z);                // already wedged in: let it drive out
    const stepLen = Math.abs(total / steps) || 1;
    for (let k = 0; k < steps; k++) {
      const nx = c.x + mx * total / steps, nz = c.z + mz * total / steps;
      // bump into walls and quay edges: body, nose and tail circles are pushed out
      const q = { x: nx, z: nz };
      this.world.collideCircle(q, CR);
      for (const s of [1, -1]) {
        const end = { x: q.x + fx * s, z: q.z + fz * s };
        this.world.collideCircle(end, S.nr ?? .9);
        q.x = end.x - fx * s; q.z = end.z - fz * s;
      }
      this.world.collideCircle(q, CR);
      // still stuck inside something (squeezed between two walls): stay where you were
      if (!wasIn && this.world.blocked(q.x, .6, q.z)) { lost += stepLen; head = 1; hitX = mx * Math.sign(total); hitZ = mz * Math.sign(total); break; }
      const l = Math.hypot(q.x - nx, q.z - nz);
      c.x = q.x; c.z = q.z;
      if (l > .02) { lost += l; head = Math.min(1, l / stepLen); hitX = (nx - q.x) / l; hitZ = (nz - q.z) / l; break; }   // hit something: the rest of this frame's motion is gone
    }
    if (lost > .02) {
      const crash = Math.abs(this.speed);
      // the harder and the more head on, the more damage (cardamage.js); a scrape does little
      const before = stage(c), dmg = this.damage.hit(c, crash, head, { x: hitX, z: hitZ });
      if (dmg > 12) this.onCrash?.(c, dmg);                                // people film it (npcs.spectacle)
      if (dmg > 25 && p.hp != null) { p.hp = Math.max(1, p.hp - Math.min(35, dmg * .4)); p.safeT = 0; this.hud.lives?.(p.hp, 100, true); }
      if (crash > 8 && (this.bumpT || 0) <= 0) { this.audio.play('thud', c.x, c.z); this.bumpT = .6; }
      if (this.afterHit(c, before)) return true;
      this.speed *= Math.max(0, 1 - Math.max(lost, .05) * 4 - (crash > 16.7 ? .3 : 0));
    }
    this.bumpT = (this.bumpT || 0) - dt;
    c.dyn.position.set(c.x, 0, c.z); c.dyn.rotation.y = c.rot;
    // body roll eases in and out: A/D are on/off keys, and a roll that snaps reads as a glitch
    this.roll = ease(this.roll || 0, -turn * (S.open ? .07 : .02) * Math.abs(this.speed) / 10 - Math.sign(slipA) * Math.min(.06, slip * .1), 6, dt);
    // nose dips under braking and lifts when you floor it
    const dv = (this.speed - (this.lastV ?? this.speed)) / Math.max(dt, 1e-3); this.lastV = this.speed;
    this.pitch = ease(this.pitch || 0, Math.max(-.05, Math.min(.05, -dv * .0035)), 5, dt);
    c.dyn.rotation.x = this.pitch;
    c.dyn.rotation.z = this.roll;
    for (const w of c.model.wheels) {
      w.spin.rotation.x += this.speed * dt / (c.model.wheelR || WHEEL_R);
      if (w.front) w.pivot.rotation.y += (steer * .45 - w.pivot.rotation.y) * Math.min(1, dt * 10);
    }
    c.model.lights(true, input.back && this.speed > .5);
    p.position.set(c.x, 0, c.z); p.heading = c.rot;
    if (this.seat) { this.steerV = steer; this.placeRider(); }
    this.audio.wind?.(Math.abs(this.speed) * .7);
    const kmh = Math.abs(this.speed) * 3.6;
    this.hud.speedo(kmh, this.speed < -.3 ? 'R' : this.speed > .3 ? 'D' : 'N');
    this.hud.carHp?.(hp);
    this.hud.prompt([['F', Math.abs(this.speed) > 4 ? 'Afremmen om uit te stappen' : 'Uitstappen']]);
    return true;
  }
}
