import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, lineC } from './world.js';
import { makeHuman, poseWalk, poseStand } from './humans.js';
import { mergeColored, box, VC } from './geo.js';
import { show, snap, slideMove } from './smooth.js';
import { warp } from './warp.js';
import { dressBoa, poseBoa, boaLod } from './boamodel.js';

// Agenten te voet. From two stars on, officers on foot join the chase. They don't run you down:
// they hold off at a distance (KEEP), keep a clear line on you, and shoot. Every hit takes a bite
// out of your life bar; empty and you are picked up. Behind a wall, round a corner or far
// enough away they can't hit you, and the faster you move the more they miss. They can be
// stabbed or shot down like a BOA (with the same consequences).
const KEEP = [10, 18], RANGE = 32, EYE = 1.6;
const WALK = 2.2, RUN = 4.8, DAMAGE = 9, CAR_DAMAGE = 4;
const PER_LEVEL = [0, 0, 0, 1, 2, 3];

export class FootAgents {
  constructor(scene, world, player, police, hud, audio) {
    Object.assign(this, { scene, world, player, police, hud, audio });
    this.list = []; this.spawnT = 2; this.said = false;
    // one shared tracer and muzzle flash
    this.tracer = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#fff2b0', transparent: true }));
    this.tracer.visible = false; this.tracer.frustumCulled = false; this.tracer.userData.noWarp = true; scene.add(this.tracer);
    this.flash = new THREE.PointLight('#ffcc66', 0, 12); scene.add(this.flash);
    this.tracerT = 0; this.flashT = 0;
  }

  make() {
    const h = makeHuman({
      skin: ['#c89b78', '#8a5a3c', '#e0b896', '#b07a52'][Math.floor(Math.random() * 4)], hair: '#2a2420',
      shirt: '#0d1b3a', pants: '#1a2236', shoes: '#111', sole: '#222', hat: 'cap', capColor: '#0d1b3a', belt: '#111', gloves: '#141414', shadow: true,
      extras: (tp) => {
        tp.push(
          [new THREE.CapsuleGeometry(.16, .26, 4, 10).scale(1.25, 1, .82).translate(0, .32, 0), '#f2d22e'],     // hi-vis vest
          [box(.4, .035, .27, 0, .22, 0), '#1a3c8f'], [box(.4, .035, .27, 0, .38, 0), '#1a3c8f'],
          [box(.16, .05, .01, 0, .46, .128), '#1d2a44'],                                                      // POLITIE patch
          [box(.06, .1, .04, -.1, .44, .13), '#111'], [box(.012, .08, .012, -.085, .52, .13), '#111']);     // portofoon
      },
    });
    const g = new THREE.Group(); g.add(h.root);
    const gun = new THREE.Mesh(mergeColored([[box(.035, .06, .11, 0, -.3, .06), '#1a1a1a'], [box(.035, .19, .045, 0, -.4, .02), '#2a2a2a']]), VC());
    h.arms[0].elbow.add(gun);
    g.userData.h = h; g.userData.gun = gun;
    dressBoa(g);                                   // the uniform model (boamodel.js), once loaded
    return g;
  }

  // in from a crossing you can't see, 40 to 80 m away, somewhere they can walk to you
  spawn(camPos) {
    const p = this.player.position, nav = this.police.nav, cand = [];
    if (nav && this.police.alt) for (const n of this.police.alt.nodes) {         // the low-poly streets
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      if (d > 35 && d < 80 && Math.hypot(n.x - camPos.x, n.z - camPos.z) > 30 && nav.free(n.x, n.z)) cand.push([n.x, n.z]);
    }
    else
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = lineC(i), z = lineC(j), d = Math.hypot(x - p.x, z - p.z);
      if (d > 40 && d < 80 && Math.hypot(x - camPos.x, z - camPos.z) > 35 && nav.free(x, z)) cand.push([x, z]);
    }
    if (!cand.length) return;
    const [x, z] = cand[Math.floor(Math.random() * cand.length)];
    const g = this.make(); this.scene.add(g);
    const a = { g, x, z, heading: Math.atan2(p.x - x, p.z - z), speed: 0, state: 'chase', foot: true, cool: 1.5 + Math.random(), phase: 0, side: Math.random() < .5 ? 1 : -1, sideT: 0, life: 0 };
    snap(g); this.list.push(a);
    if (!this.said) { this.said = true; this.hud.toast('Agenten te voet · ze blijven op afstand en schieten. Zoek dekking!'); }
    this.audio?.play('radio', x, z);
  }
  remove(a) { this.scene.remove(a.g); a.g.traverse(o => o.geometry?.dispose()); a.gone = true; }
  live() { return this.list.filter(a => a.state !== 'down'); }
  knock(a) { a.state = 'down'; a.downT = 0; a.speed = 0; }

  sees(a) {
    const p = this.player.position;
    return this.world.los(a.x, EYE, a.z, p.x, p.y + (this.player.bike ? 1.4 : 1.1), p.z);
  }
  move(a, h, v, dt) {
    a.heading += Math.atan2(Math.sin(h - a.heading), Math.cos(h - a.heading)) * Math.min(1, dt * 6);
    a.speed += (v - a.speed) * Math.min(1, dt * 5);
    const q = slideMove(this.world, a.x, a.z, h, a.speed * dt, .4, a, dt);
    a.x = q.x; a.z = q.z;
  }

  fire(a, d, p) {
    a.cool = 1.1 + Math.random() * .7;
    const driving = !this.player.avatar.visible;
    const mv = Math.hypot(this.police.pv.x, this.police.pv.z);
    const chance = Math.max(.12, Math.min(.7, .78 - d * .016 - mv * .045));
    const hit = Math.random() < chance;
    // effects: tracer from the muzzle to you (or just past you), flash, the bang
    const m = new THREE.Vector3(a.x + Math.sin(a.heading) * .6, 1.45, a.z + Math.cos(a.heading) * .6);   // the muzzle, in game space
    const miss = hit ? 0 : (Math.random() < .5 ? -1 : 1) * (.8 + Math.random());
    const tx = p.x + Math.cos(a.heading) * miss, tz = p.z - Math.sin(a.heading) * miss, ty = p.y + 1.1 + (hit ? 0 : Math.random() * .6);
    const wm = warp(m.x, m.z), wt = warp(tx, tz);
    this.tracer.geometry.setFromPoints([new THREE.Vector3(wm.x, m.y, wm.z), new THREE.Vector3(wt.x, ty, wt.z)]);
    this.tracer.visible = true; this.tracerT = .06;
    this.flash.position.set(m.x, m.y, m.z); this.flash.intensity = 30; this.flashT = .05;
    this.audio?.play('shot', a.x, a.z);
    this.world.noise.push({ x: a.x, z: a.z, r: 50, t: performance.now() });
    // people nearby run for it (they don't report anybody: it's the police shooting)
    for (const n of this.npcs?.list || []) if ((n.state === 'walk' || n.state === 'loiter') && Math.hypot(n.x - a.x, n.z - a.z) < 30) { n.state = 'flee'; n.timer = 0; }
    if (!hit || this.police.bustT > 0) return;
    const pl = this.player;
    pl.hp = Math.max(0, pl.hp - (driving ? CAR_DAMAGE : DAMAGE)); pl.safeT = 0;
    this.police.hurtBy = 'shot';
    this.audio?.play('thud', p.x, p.z);
    this.hud.lives(pl.hp, 100, true); this.hitT = .35;
  }

  update(dt, camPos) {
    const p = this.player.position, pol = this.police;
    this.tracerT -= dt; if (this.tracerT <= 0) this.tracer.visible = false;
    this.flashT -= dt; if (this.flashT <= 0) this.flash.intensity = 0;
    const active = pol.level >= 2 && pol.bustT <= 0;
    const want = active ? PER_LEVEL[pol.level] + (pol.violent ? 1 : 0) : 0;
    if (this.live().length < want && (this.spawnT -= dt) <= 0) { this.spawnT = 4; this.spawn(camPos); }
    if (pol.level < 2) this.said = false;

    for (const a of this.list) {
      const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), far = Math.hypot(a.x - camPos.x, a.z - camPos.z);
      if (a.state === 'down') {
        if ((a.downT += dt) > 25 && far > 50) this.remove(a);
      } else if (!active) {
        // the chase is off: walk away and vanish out of sight
        if (pol.bustT > 0 && far > 30) { this.remove(a); continue; }
        this.move(a, Math.atan2(-dx, -dz), WALK, dt);
        if ((a.life += dt) > 4 && far > 45) this.remove(a);
      } else {
        a.cool -= dt;
        a.seeT = (a.seeT || 0) - dt;
        if (a.seeT <= 0) { a.seeT = .15; a.los = d < RANGE + 10 && this.sees(a); }
        const toYou = Math.atan2(dx, dz);
        if (!a.los || d > KEEP[1]) {
          // walk (or run, when far) toward you along the streets
          const la = d > 12 ? pol.nav.lookahead(pol.chaseField, a.x, a.z, 5) : null;
          const h = la && !a.los ? Math.atan2(la.x - a.x, la.z - a.z) : toYou;
          this.move(a, h, d > 25 || !a.los ? RUN : WALK, dt);
          a.aim = false;
        } else if (d < KEEP[0]) {
          // too close: back off while facing you
          this.move(a, toYou + Math.PI, WALK, dt); a.heading = toYou;
          a.aim = true;
        } else {
          // in range with a clear line: stand, side-step now and then, shoot
          if ((a.sideT -= dt) <= 0) { a.sideT = 1.5 + Math.random() * 2; a.side = Math.random() < .4 ? 0 : Math.random() < .5 ? 1 : -1; }
          if (a.side) this.move(a, toYou + a.side * Math.PI / 2, 1.1, dt); else a.speed *= Math.max(0, 1 - dt * 6);
          a.heading = toYou;
          a.aim = true;
        }
        if (a.aim && a.los && d < RANGE && a.cool <= 0 && p.y < 6) this.fire(a, d, p);
        // never walk through you
        if (d < .8 && d > 1e-4) { p.x = a.x + dx / d * .8; p.z = a.z + dz / d * .8; }
      }
      // draw
      const g = a.g;
      g.visible = far < 140;
      if (!g.visible || a.gone) { snap(g); continue; }
      show(g, a.x, a.z, a.heading, dt);
      const down = a.state === 'down';
      g.rotation.z = down ? Math.PI / 2 * .92 : 0; g.position.y = down ? .15 : 0;
      boaLod(g, far < 45);
      if (far < 60 && !down) {
        const h = g.userData.h, run = a.speed > 3 ? 1 : 0;
        a.phase += dt * Math.max(a.speed, .01) * 2.6;
        if (a.speed > .3) poseWalk(h, a.phase, Math.min(1, a.speed / 1.3), run); else poseStand(h, a.phase);
        if (a.aim) {                                    // pistol up, both hands, straight at you
          const up = Math.atan2(p.y + 1.1 - 1.45, Math.max(1, d));
          h.arms[0].shoulder.rotation.set(-Math.PI / 2 + .08 - up, 0, -.15); h.arms[0].elbow.rotation.set(0, 0, 0);
          h.arms[1].shoulder.rotation.set(-Math.PI / 2 + .25 - up, 0, .45); h.arms[1].elbow.rotation.set(-.3, 0, 0);
        }
        poseBoa(g);
      }
    }
    this.list = this.list.filter(a => !a.gone);
  }
}
