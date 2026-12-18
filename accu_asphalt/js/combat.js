import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { mergeColored, box, VC } from './geo.js';
import { warp } from './warp.js';

// CombatSystem from the design doc.
//  knife: melee, silent, wanted rises step by step through witnesses
//  pistol: raycast from the camera, loud bang (noise r 70): straight to 3+ stars
const STAB_RANGE = 1.8, STAB_ARC = .9, GUN_RANGE = 60, SHOT_NOISE = 70;

export class Combat {
  constructor(scene, world, player, npcs, police, hud, economy) {
    Object.assign(this, { scene, world, player, npcs, police, hud, economy });
    this.weapon = 'none'; this.aiming = false; this.cool = 0; this.anim = 0;
    // weapon models in the right hand (arms[0] is the right arm)
    const hand = player.human.arms[0].elbow;
    this.knife = new THREE.Mesh(mergeColored([[box(.03, .1, .035, 0, -.31, .03), '#1a1a1a'], [box(.012, .16, .03, 0, -.44, .03), '#d9dde0']]), VC());
    this.gun = new THREE.Mesh(mergeColored([[box(.035, .06, .11, 0, -.3, .06), '#1a1a1a'], [box(.035, .19, .045, 0, -.4, .02), '#2a2a2a'], [box(.01, .02, .01, 0, -.49, .02), '#111']]), VC());
    for (const m of [this.knife, this.gun]) { m.visible = false; hand.add(m); }
    // tracer + muzzle flash
    this.tracer = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#fff2b0', transparent: true }));
    this.tracer.visible = false; this.tracer.frustumCulled = false; this.tracer.userData.noWarp = true; scene.add(this.tracer);
    this.flash = new THREE.PointLight('#ffcc66', 0, 12); scene.add(this.flash);
    this.flashT = 0; this.tracerT = 0;
  }

  get armed() { return this.weapon !== 'none' && !this.player.bike; }

  select(w) {
    if (w === 'knife' && !this.economy.has('mes')) { this.hud.toast('Koop eerst een zakmes bij Wapenhandel De Jager'); return; }
    if (w === 'gun' && !this.economy.has('pistool')) { this.hud.toast('Koop eerst een pistool bij Wapenhandel De Jager'); return; }
    this.weapon = this.weapon === w ? 'none' : w;
    if (this.weapon !== 'none' && this.player.bike) this.hud.toast('Op de fiets blijft het wapen in je zak');
    else if (this.weapon !== 'none' && !this.robTip) { this.robTip = true; this.hud.toast('G bij iemand in de buurt = beroven'); }
  }

  reset() { this.weapon = 'none'; this.aiming = false; }

  attack(camera) {
    if (this.cool > 0 || this.player.bike) { if (this.player.bike && this.weapon !== 'none') this.hud.toast('Eerst afstappen (F)'); return; }
    if (this.weapon === 'knife') this.stab();
    else if (this.weapon === 'gun') this.shoot(camera);
  }

  // nearest target in a short arc in front of the player
  stab() {
    this.cool = .7; this.anim = .35;
    this.world.audio?.play('stab');
    const p = this.player.position, h = this.player.heading;
    let best = null, bd = STAB_RANGE, kind = null;
    const test = (x, z, ref, k) => {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - h; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (d < bd && Math.abs(a) < STAB_ARC) { bd = d; best = ref; kind = k; }
    };
    for (const n of this.npcs.targets()) test(n.x, n.z, n, 'npc');
    for (const b of this.police.targets()) test(b.x, b.z, b, 'boa');
    if (!best) return;
    if (kind === 'npc') this.npcs.knockDown(best); else this.police.attackBoa(best);
    this.npcs.violence(p, 'stab');
    this.police.violenceSeen();
  }

  shoot(camera) {
    if (this.economy.ammo <= 0) { this.hud.toast('Geen kogels meer'); this.world.audio?.play('click'); return; }
    this.economy.ammo--; this.economy.save();
    this.cool = .28; this.anim = .15;
    const o = camera.position.clone(), dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    // closest target along the ray (body + head spheres)
    let best = null, bt = GUN_RANGE, kind = null;
    const v = new THREE.Vector3();
    const test = (x, z, ref, k, y0) => {
      for (const [y, r] of [[y0 + 1.0, .38], [y0 + 1.6, .22]]) {
        v.set(x - o.x, y - o.y, z - o.z);
        const t = v.dot(dir);
        if (t < 0 || t > bt) continue;
        if (v.lengthSq() - t * t < r * r) { bt = t; best = ref; kind = k; }
      }
    };
    for (const n of this.npcs.targets()) test(n.x, n.z, n, 'npc', 0);
    for (const b of this.police.targets()) test(b.x, b.z, b, 'boa', .25);
    // walls stop the bullet
    let end = bt;
    for (let t = 1; t < bt; t += .4) {
      v.copy(o).addScaledVector(dir, t);
      if (v.y < 0 || this.world.blocked(v.x, v.y, v.z)) { end = t; best = null; break; }
    }
    if (best) { if (kind === 'npc') this.npcs.knockDown(best); else this.police.attackBoa(best); }
    this.hud.crossShot?.(!!best);
    // effects
    const muzzle = new THREE.Vector3(); this.gun.getWorldPosition(muzzle);
    const hit = o.clone().addScaledVector(dir, end);
    // the tracer is drawn straight into the curved city (both ends warped, see warp.js)
    const wm = warp(muzzle.x, muzzle.z), wh = warp(hit.x, hit.z);
    this.tracer.geometry.setFromPoints([new THREE.Vector3(wm.x, muzzle.y, wm.z), new THREE.Vector3(wh.x, hit.y, wh.z)]);
    this.tracer.visible = true; this.tracerT = .06;
    this.flash.position.copy(muzzle); this.flash.intensity = 30; this.flashT = .05;
    this.world.audio?.play('shot', muzzle.x, muzzle.z);
    this.world.noise.push({ x: muzzle.x, z: muzzle.z, r: SHOT_NOISE, t: performance.now() });
    this.npcs.violence(this.player.position, 'shot');
    this.police.gunshot(this.player.position);
  }

  update(dt) {
    this.cool = Math.max(0, this.cool - dt); this.anim = Math.max(0, this.anim - dt);
    const onFoot = !this.player.bike;
    this.knife.visible = onFoot && this.weapon === 'knife';
    this.gun.visible = onFoot && this.weapon === 'gun';
    this.player.aiming = onFoot && this.weapon === 'gun' && this.aiming;
    this.player.armedPose = onFoot && this.weapon !== 'none';
    this.player.attackT = this.anim;
    if ((this.flashT -= dt) <= 0) this.flash.intensity = 0;
    if ((this.tracerT -= dt) <= 0) this.tracer.visible = false;
  }
}
