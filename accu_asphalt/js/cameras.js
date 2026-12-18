import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { blockMin, lineC, B, N, ST0, ST1, HWY_X, HWY_Z } from './world.js';

const RANGE = 18, FOV = Math.PI / 6, H = 4.4, JAM_R = 50;

// CCTV at Centraal Station. A camera that sees a theft calls it in to the BOAs.
export class Cameras {
  constructor(scene, world, player, theft, police, hud) {
    Object.assign(this, { scene, world, player, theft, police, hud });
    this.list = [];
    this.jamCooldown = 0;
    this.meter = 0;
    for (const ix of [ST0, ST1]) {
      const sx = blockMin(ix) + B / 2, sz = blockMin(3) + B / 2;           // bike parking
      this.add(sx, blockMin(2) + B / 2 + 9.6, 0);                         // station hall front, looking south
      if (ix === ST1) continue;                                           // the parking at ST1 is the dark fietsenstalling
      this.add(sx - 25, sz - 25, Math.PI / 4);
      this.add(sx + 25, sz + 25, -3 * Math.PI / 4);
    }
    // De Rijke Stad watches its crossings: a camera on the corner of every other one
    for (let i = HWY_X + 1; i < N; i++) for (let j = 0; j < HWY_Z; j++)
      if ((i + j) % 2 === 0) this.add(lineC(i) + 7.3, lineC(j) + 7.3, -3 * Math.PI / 4);
    for (const c of world.camSpots) this.add(c.x, c.z, c.base);           // e.g. the fietsenmaker
  }

  add(x, z, base) {
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: '#2b3034', roughness: .6 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, H, 6).translate(0, H / 2, 0), dark);
    const head = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(.22, .2, .45), new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: .5 }));
    body.position.z = .2;
    const led = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
    led.position.set(0, .06, .44);
    head.add(body, led); head.position.y = H; head.rotation.x = .35;
    const coneGeo = new THREE.CircleGeometry(RANGE, 16, -Math.PI / 2 - FOV, FOV * 2).rotateX(-Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: '#ff4d6d', transparent: true, opacity: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    cone.position.y = .23;
    const sweep = new THREE.Group(); sweep.add(head, cone);
    g.add(pole, sweep); g.position.set(x, 0, z);
    pole.castShadow = true;
    this.scene.add(g);
    this.world.collider(x - .1, x + .1, z - .1, z + .1, H);
    this.list.push({ x, z, base, angle: base, phase: Math.random() * 6, sweep, cone, led, jammed: 0, cool: 0 });
  }

  jam() {
    if (this.jamCooldown > 0) { this.hud.toast(`Jammer laadt nog · ${Math.ceil(this.jamCooldown)}s`); return; }
    const p = this.player.position;
    let n = 0;
    for (const c of this.list) if (Math.hypot(c.x - p.x, c.z - p.z) < JAM_R) { c.jammed = 20; n++; }
    this.jamCooldown = 40;
    this.hud.toast(n ? `${n} camera${n > 1 ? "'s" : ''} 20 seconden uit` : 'Geen camera in de buurt (jammer toch verbruikt)');
  }

  update(dt) {
    this.jamCooldown = Math.max(0, this.jamCooldown - dt);
    const p = this.player.position, t = performance.now() / 1000;
    const act = !!(this.theft.mini || this.theft.hold > 0);
    let meter = 0;
    for (const c of this.list) {
      c.jammed = Math.max(0, c.jammed - dt); c.cool = Math.max(0, c.cool - dt);
      const on = c.jammed <= 0;
      if (on) c.angle = c.base + Math.sin(t * .45 + c.phase) * .55;
      c.sweep.rotation.y = c.angle;
      c.cone.visible = on;
      c.led.material.color.set(on ? (Math.sin(t * 6) > 0 ? '#ff2a2a' : '#5a0d0d') : '#333');
      if (!on || c.cool > 0) { c.meter = 0; continue; }

      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - c.angle; a = Math.atan2(Math.sin(a), Math.cos(a));
      const sees = d < RANGE && Math.abs(a) < FOV && this.world.los(c.x, H - .3, c.z, p.x, p.y + 1.1, p.z);
      c.cone.material.opacity = sees ? .22 : .1;
      if (sees && this.police.level > 0) { this.police.lastKnown.copy(p); this.police.searchT = 0; }
      c.meter = sees && act ? (c.meter || 0) + dt : 0;
      if (c.meter >= 1) { c.meter = 0; c.cool = 8; this.police.alarm(p); }
      meter = Math.max(meter, c.meter);
    }
    this.meter = meter;
  }
}
