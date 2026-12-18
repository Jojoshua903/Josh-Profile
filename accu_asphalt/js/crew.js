import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeHuman, poseStand, poseWalk } from './humans.js';
import { mergeColored, box, cyl, sph } from './geo.js';

// The story cast (story.js): Binas, Josh and his drone Kraai, Lars the gnome, Milo the wizard,
// and commandant Evil Adam. All of them are the jointed people from humans.js with a few extras.
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
const part = (parts, shadow = true) => { const m = new THREE.Mesh(mergeColored(parts), MAT); m.castShadow = shadow; return m; };
const shades = (c = '#111') => part([[box(.1, .035, .02, -.048, .145, .118), c], [box(.1, .035, .02, .048, .145, .118), c], [box(.2, .012, .012, 0, .155, .118), '#2a2a2a']], false);

const MAKERS = {
  renas() {
    const h = makeHuman({ skin: '#b07a52', hair: '#16110d', hairStyle: 'buzz', beard: 'full', shirt: '#161616', sleeve: '#161616', pants: '#23272e', shoes: '#0b0b0b', sole: '#111', zip: '#8a8a8a',
      extras: tp => tp.push([new THREE.TorusGeometry(.085, .012, 6, 16).rotateX(Math.PI / 2.3).translate(0, .5, .05), '#e3b11c']) });
    h.head.add(shades());
    return h;
  },
  josh() {
    const h = makeHuman({ skin: '#e0b896', hair: '#6b4a2a', hairStyle: 'curly', shirt: '#2c6e49', pants: '#2b2f36', shoes: '#e9e6df', sole: '#fff',
      extras: tp => tp.push([box(.3, .36, .14, 0, .3, -.17), '#1b1f24']) });                       // backpack with the controller
    h.head.add(part([[box(.1, .03, .02, -.048, .145, .118), '#1a1a1a'], [box(.1, .03, .02, .048, .145, .118), '#1a1a1a'],    // glasses
      [new THREE.TorusGeometry(.135, .014, 6, 14, Math.PI).translate(0, .16, 0), '#20242a'],                                 // headphones
      [cyl(.035, .035, .04, -.13, .12, 0, 8).rotateZ(Math.PI / 2), '#2fb3e0'], [cyl(.035, .035, .04, .13, .12, 0, 8).rotateZ(Math.PI / 2), '#2fb3e0']], false));
    const pad = part([[box(.22, .02, .14, 0, 0, 0), '#20242a'], [box(.18, .005, .1, 0, .012, 0), '#5fd0ff']], false);  // the drone controller
    pad.position.set(.215, -.52, .14); h.torso.add(pad);
    return h;
  },
  lars() {
    const h = makeHuman({ skin: '#e8b996', hair: '#f2f0ea', hairStyle: 'bald', beard: 'full', shirt: '#2f6fb3', pants: '#6a4428', shoes: '#3a2a1c', sole: '#2a1e14', belt: '#2a1e14', gloves: '#5a3a22' });
    h.head.add(part([[new THREE.ConeGeometry(.15, .46, 12).translate(0, .45, -.02).rotateX(-.12), '#c62f22'], [cyl(.152, .152, .04, 0, .22, -.01, 14), '#a8261c'],
      [sph(.04, -.05, .1, .12, 6, 4), '#f0a090'], [sph(.04, .05, .1, .12, 6, 4), '#f0a090']]));   // pointy red hat, rosy cheeks
    h.root.scale.setScalar(.56);
    return h;
  },
  milo() {
    const h = makeHuman({ skin: '#d9a982', hair: '#c8c8cc', hairStyle: 'long', beard: 'full', shirt: '#4b2a7a', sleeve: '#4b2a7a', pants: '#2a1e3a', shoes: '#1d1424' });
    const stars = [];
    for (let k = 0; k < 6; k++) { const a = k * 1.1, y = .3 + k * .07; stars.push([sph(.018, Math.cos(a) * (.13 - k * .016), y, Math.sin(a) * (.13 - k * .016), 5, 3), '#ffd84a']); }
    h.head.add(part([[cyl(.26, .26, .02, 0, .23, -.01, 18), '#3a1f60'],
      [new THREE.ConeGeometry(.14, .58, 14).translate(0, .52, 0).rotateX(-.18).translate(0, 0, -.03), '#3a1f60'], ...stars]));
    // the long cloak hangs from the shoulders to the ankles
    const cloak = new THREE.Mesh(new THREE.CylinderGeometry(.2, .44, 1.42, 14, 1, true, Math.PI * .2, Math.PI * 1.6).translate(0, -.19, -.03),
      new THREE.MeshStandardMaterial({ color: '#2a1550', roughness: .85, side: THREE.DoubleSide }));
    cloak.castShadow = true; h.torso.add(cloak);
    h.torso.add(part([[new THREE.TorusGeometry(.17, .03, 6, 14).rotateX(Math.PI / 2).translate(0, .52, 0), '#ffd84a']]));
    // the staff in his left hand
    const staff = part([[cyl(.018, .022, 1.5, 0, -.2, 0, 6), '#5a3a22'], [sph(.05, 0, .58, 0, 8, 6), '#9fe8ff']]);
    staff.position.set(0, -.3, .06); h.arms[0].elbow.add(staff);
    h.staff = staff;
    return h;
  },
  // Thomas: the informant. Slick hair, a shiny grey jacket over a white shirt, pointy shoes, a phone
  // that never leaves his hand
  thomas() {
    const h = makeHuman({ skin: '#e6c2a2', hair: '#3a2a1e', hairStyle: 'short', beard: 'stubble', shirt: '#8d949c', sleeve: '#8d949c', pants: '#2b2f36', shoes: '#5a3a22', sole: '#2a1e14',
      extras: tp => tp.push([box(.12, .3, .02, 0, .34, .126), '#f4f1ea'], [box(.03, .22, .012, 0, .32, .132), '#7a1a1a']) });   // shirt front, thin tie
    const phone = part([[box(.07, .14, .015, 0, 0, 0), '#111'], [box(.06, .12, .002, 0, 0, .009), '#5fb0ff']], false);
    phone.position.set(0, -.3, .08); h.arms[1].elbow.add(phone);
    return h;
  },
  adam() {
    const h = makeHuman({ skin: '#e6c2a2', hair: '#2a2420', hat: 'cap', capColor: '#0d1b3a', shirt: '#0d1b3a', sleeve: '#0d1b3a', pants: '#0d1b3a', shoes: '#0a0a0a', sole: '#111', belt: '#111', gloves: '#111',
      extras: tp => tp.push(
        [box(.1, .03, .1, -.2, .5, 0), '#e3b11c'], [box(.1, .03, .1, .2, .5, 0), '#e3b11c'],         // gold epaulettes
        [box(.06, .07, .01, -.08, .42, .125), '#e3b11c'], [box(.16, .05, .01, .05, .46, .127), '#c62f22'],   // badge, name tag
        [box(.4, .035, .27, 0, .22, 0), '#d7f03a']) });
    h.head.add(shades('#0a0a0a'));
    h.root.scale.setScalar(1.08);
    return h;
  },
};

// One cast member standing or walking somewhere in the city. Walks in straight lines (story paths
// are short and laid out by hand); crawl = flat on the belly, Lars under a fence.
export class Actor {
  constructor(scene, kind) {
    this.kind = kind; this.h = MAKERS[kind]();
    this.root = new THREE.Group(); this.root.add(this.h.root); scene.add(this.root);
    this.x = 0; this.y = 0; this.z = 0; this.heading = 0; this.path = []; this.phase = 0; this.amt = 0;
    this.speed = kind === 'lars' ? 2.1 : 1.6; this.talk = 0; this.wave = 0;
    this.root.visible = false;
  }
  place(x, z, heading = 0, y = 0) { Object.assign(this, { x, z, heading, y }); this.path = []; this.root.visible = true; return this; }
  hide() { this.root.visible = false; this.path = []; }
  go(...pts) { this.path.push(...pts); return this; }
  get busy() { return this.path.length > 0; }
  face(x, z) { this.heading = Math.atan2(x - this.x, z - this.z); }
  update(dt, t, look) {
    if (!this.root.visible) return;
    const w = this.path[0];
    let moving = false, crawl = false;
    if (w) {
      const dx = w.x - this.x, dz = w.z - this.z, d = Math.hypot(dx, dz), v = (w.crawl ? 1.5 : this.speed) * dt;
      crawl = !!w.crawl;
      if (d <= v) { this.x = w.x; this.z = w.z; if (w.y !== undefined) this.y = w.y; this.path.shift(); }
      else { this.x += dx / d * v; this.z += dz / d * v; moving = true; let a = Math.atan2(dx, dz) - this.heading; this.heading += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 10); }
    } else if (look) {
      let a = Math.atan2(look.x - this.x, look.z - this.z) - this.heading;
      this.heading += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3);
    }
    this.amt += ((moving ? 1 : 0) - this.amt) * Math.min(1, dt * 8);
    if (this.amt > .02) { this.phase += dt * (crawl ? 5 : this.speed * 4.2); poseWalk(this.h, this.phase, this.amt); }
    else poseStand(this.h, t + this.x);
    // talking: little nods and a gesture with the right hand
    if (this.talk > 0) {
      this.talk -= dt;
      this.h.head.rotation.x = Math.sin(t * 9) * .06;
      this.h.arms[1].shoulder.rotation.x = -.5 - Math.sin(t * 3) * .2; this.h.arms[1].elbow.rotation.x = -.9;
    }
    if (this.wave > 0) { this.wave -= dt; this.h.arms[1].shoulder.rotation.set(-2.6, 0, .3 + Math.sin(t * 10) * .25); }
    if (this.kind === 'milo' && this.amt < .5) { this.h.arms[0].shoulder.rotation.x = -.35; this.h.arms[0].elbow.rotation.x = -.6; }
    this.h.hips.rotation.x = crawl ? 1.35 : this.h.hips.rotation.x;
    this.h.hips.position.y = crawl ? .22 : this.h.hips.position.y;
    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.y = this.heading;
  }
  // where the camera looks during a conversation
  headPos(v = new THREE.Vector3()) { const s = this.h.root.scale.y; return v.set(this.x, this.y + 1.6 * s, this.z); }
}

// Kraai, Josh's drone: four rotors, a camera ball and a blue LED. Flies by easing toward a target.
export class Drone {
  constructor(scene) {
    this.g = new THREE.Group();
    const dark = '#1f242a';
    this.g.add(part([[box(.34, .08, .34), dark], [box(.18, .05, .18, 0, .06, 0), '#2fb3e0'],
      [box(.62, .03, .05).rotateY(Math.PI / 4), dark], [box(.62, .03, .05).rotateY(-Math.PI / 4), dark],
      [sph(.07, 0, -.08, .1, 8, 6), '#0c0e10'], [sph(.03, 0, -.09, .16, 6, 4), '#5fd0ff']]));
    this.rotors = [];
    const disc = new THREE.MeshBasicMaterial({ color: '#c9d2da', transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide });
    for (const [x, z] of [[.22, .22], [-.22, .22], [.22, -.22], [-.22, -.22]]) {
      const r = new THREE.Group(); r.position.set(x, .05, z);
      r.add(new THREE.Mesh(new THREE.CircleGeometry(.14, 14).rotateX(-Math.PI / 2), disc));
      r.add(part([[box(.27, .01, .03), '#3a4048']], false));
      this.g.add(r); this.rotors.push(r);
    }
    this.led = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), new THREE.MeshBasicMaterial({ color: '#2fb3e0' }));
    this.led.position.set(0, -.02, -.18); this.g.add(this.led);
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 18, 1, true).translate(0, -2.5, 0),
      new THREE.MeshBasicMaterial({ color: '#5fd0ff', transparent: true, opacity: .08, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.visible = false; this.g.add(this.beam);
    this.pos = new THREE.Vector3(); this.target = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.g.visible = false; scene.add(this.g);
  }
  place(x, y, z) { this.pos.set(x, y, z); this.target.copy(this.pos); this.vel.set(0, 0, 0); this.g.visible = true; }
  hide() { this.g.visible = false; this.beam.visible = false; }
  get near() { return this.pos.distanceTo(this.target) < 1.2; }
  update(dt, t) {
    if (!this.g.visible) return;
    // a critically damped spring: no overshoot, no jitter, speed capped at ~16 m/s
    const k = 3.2, d = this.target.clone().sub(this.pos);
    this.vel.addScaledVector(d, k * k * dt).multiplyScalar(Math.exp(-2 * k * dt));
    if (this.vel.length() > 16) this.vel.setLength(16);
    this.pos.addScaledVector(this.vel, dt);
    this.g.position.copy(this.pos).y += Math.sin(t * 2.3) * .08;
    this.g.rotation.set(this.vel.z * .03, t * .15, -this.vel.x * .03);          // leans into the flight, turns slowly
    for (const r of this.rotors) r.rotation.y += dt * 60;
    this.led.material.color.set(Math.sin(t * 8) > 0 ? '#2fb3e0' : '#0d3a4a');
  }
}

// A crate (Lars stands on one), a sliding gate, a red-white barrier for Evil Adam's roadblocks.
export function makeCrate() { return part([[box(.9, .6, .7, 0, .3, 0), '#9a7a4a'], [box(.92, .06, .72, 0, .58, 0), '#6e5530'], [box(.06, .62, .72, -.43, .3, 0), '#6e5530'], [box(.06, .62, .72, .43, .3, 0), '#6e5530']]); }
export function makeGate(w, h, color, alongZ) {
  const parts = [[box(w, .08, .08, 0, h - .1, 0), color], [box(w, .08, .08, 0, .15, 0), color], [box(w, .06, .06, 0, h / 2, 0), color]];
  for (let x = -w / 2 + .1; x <= w / 2 - .05; x += .22) parts.push([box(.035, h - .1, .035, x, h / 2, 0), color]);
  parts.push([box(.5, .3, .02, 0, h * .6, .05), '#f4f1ea'], [box(.4, .06, .025, 0, h * .6, .06), '#b3261e']);   // PRIVÉ plate
  const g = new THREE.Group(); const m = part(parts); if (alongZ) m.rotation.y = Math.PI / 2; g.add(m);
  return g;
}
export function makeBarrier(len, alongZ) {
  const parts = [];
  for (let k = 0, n = Math.round(len / .6); k < n; k++) parts.push([box(.6, .22, .08, -len / 2 + .3 + k * .6, .85, 0), k % 2 ? '#f4f1ea' : '#c62f22']);
  for (const s of [-1, 1]) parts.push([box(.08, .9, .08, s * (len / 2 - .2), .45, 0), '#3a3f44'], [box(.5, .05, .4, s * (len / 2 - .2), .02, 0), '#3a3f44'],
    [sph(.06, s * (len / 2 - .2), 1.02, 0, 6, 4), '#ff8a2b']);
  const g = new THREE.Group(); const m = part(parts); if (alongZ) m.rotation.y = Math.PI / 2; g.add(m);
  g.userData.lights = m;
  return g;
}

// Milo's smoke: a cluster of grey puffs that swell and fade, plus a line-of-sight blocker in world.smokes
export class Smoke {
  constructor(scene, world, x, z, r = 4.5, life = 9) {
    Object.assign(this, { scene, world, life, t: 0, r });
    this.g = new THREE.Group(); this.g.position.set(x, 0, z);
    this.mat = new THREE.MeshStandardMaterial({ color: '#b9b4c4', roughness: 1, transparent: true, opacity: 0, depthWrite: false });
    this.puffs = [];
    for (let k = 0; k < 16; k++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), this.mat);
      const a = Math.random() * Math.PI * 2, d = Math.random() * r * .7;
      m.position.set(Math.cos(a) * d, .6 + Math.random() * 2.2, Math.sin(a) * d);
      m.userData.s = .8 + Math.random() * 1.2; this.g.add(m); this.puffs.push(m);
    }
    scene.add(this.g);
    this.blocker = { x, y: 1.4, z, r: r * .85 };
    world.smokes.push(this.blocker);
  }
  update(dt) {
    this.t += dt;
    const f = this.t / this.life, grow = Math.min(1, this.t / .6);
    this.mat.opacity = Math.min(.85, this.t * 3) * (1 - Math.max(0, (f - .7) / .3));
    for (const p of this.puffs) { p.scale.setScalar(p.userData.s * (.3 + grow * .9 + f * .5)); p.position.y += dt * .25; p.rotation.y += dt * .3; }
    if (this.t >= this.life) { this.dispose(); return false; }
    return true;
  }
  dispose() {
    this.scene.remove(this.g);
    const i = this.world.smokes.indexOf(this.blocker); if (i >= 0) this.world.smokes.splice(i, 1);
  }
}
