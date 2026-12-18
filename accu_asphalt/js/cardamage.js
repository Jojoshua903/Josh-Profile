import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// Car damage. Every car has a condition (c.hp, 100 = new) and four stages:
//   100–70  fine
//    69–40  dents where it was hit, a crack in the windscreen, it pulls a little to one side
//    39–1   deep dents, the windscreen shatters, smoke from the bonnet (lighter, then darker);
//           slower and weaker
//        0  it catches fire: you're thrown out, and after a few seconds it explodes
// Damage follows the impact: soft taps under MIN_IMPACT do nothing, hard and head-on ones do a lot,
// and one wall only counts once per COOL seconds (otherwise scraping along it stacks up every frame).
const MIN_IMPACT = 4, COOL = .35, BURN = 8, AFTER = 6;
export const stage = c => { const h = c.hp ?? 100; return h <= 0 ? 3 : h < 40 ? 2 : h < 70 ? 1 : 0; };

export class CarDamage {
  constructor(scene, audio) {
    this.scene = scene; this.audio = audio;
    this.cars = new Set();                         // damaged cars that smoke or burn
    this.puffs = []; this.shards = [];
    this.puffGeo = new THREE.IcosahedronGeometry(.45, 1);
    this.shardGeo = new THREE.TetrahedronGeometry(.05);
    this.shardMat = new THREE.MeshBasicMaterial({ color: '#cfe6ee', transparent: true, opacity: .85 });
    this.flameGeo = new THREE.ConeGeometry(.32, 1, 7).translate(0, .5, 0);
    // one fire light for the nearest burning car: always in the scene (intensity 0), so lighting up
    // a fire doesn't change the number of lights and make every material recompile
    this.light = new THREE.PointLight('#ff7a2a', 0, 16, 1.6);
    scene.add(this.light);
    this.ray = new THREE.Raycaster();
  }

  // speed m/s, head 0..1 (1 = straight on), dir: world direction the hit came from (or null)
  hit(c, speed, head, dir) {
    if (c.burning || !c.model || speed < MIN_IMPACT) return 0;
    const now = performance.now() / 1000;
    if (now - (c.hitAt || 0) < COOL) return 0;
    c.hitAt = now;
    const dmg = (speed - MIN_IMPACT) * (.35 + head) * 3.4 * (c.frag ?? 1);          // a scooter breaks fast, a busje takes a beating
    c.hp = Math.max(0, (c.hp ?? 100) - dmg);
    c.pull ??= Math.random() < .5 ? -1 : 1;
    this.cars.add(c);
    this.dent(c, dir, Math.min(.24, .03 + dmg * .006));
    const st = stage(c);
    if (st >= 1 && !c.cracked) this.crack(c);
    if (st >= 2 && !c.shattered) this.shatter(c);
    if (c.hp <= 0) this.ignite(c);
    return dmg;
  }

  part(c, key) { return c.model.group.children.find(m => m.material === c.model.mats[key]); }

  // push the paint inwards around the impact point (in the car's own frame: +z is the nose)
  dent(c, dir, depth) {
    const mesh = this.part(c, 'paint'); if (!mesh) return;
    if (!c.ownGeo) { mesh.geometry = mesh.geometry.clone(); c.ownGeo = true; }   // the shape is shared between cars
    let lx, lz;
    if (dir) {                                     // world → car frame
      const r = c.rot, cs = Math.cos(r), sn = Math.sin(r);
      lx = dir.x * cs - dir.z * sn; lz = dir.x * sn + dir.z * cs;
    } else { const a = Math.random() * Math.PI * 2; lx = Math.sin(a); lz = Math.cos(a); }
    const t = 1 / Math.max(Math.abs(lx) / .95, Math.abs(lz) / 2.25, 1e-3);
    const px = lx * t, pz = lz * t, py = .65 + Math.random() * .25, R = .95;
    const il = Math.hypot(px, pz) || 1, ix = -px / il, iz = -pz / il;
    const a = mesh.geometry.attributes.position, v = a.array;
    for (let i = 0; i < v.length; i += 3) {
      const d = Math.hypot(v[i] - px, v[i + 1] - py, v[i + 2] - pz);
      if (d >= R) continue;
      const f = (1 - d / R) ** 2 * depth;
      v[i] += ix * f; v[i + 2] += iz * f; v[i + 1] -= f * .3;
    }
    a.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
  }

  // a star of cracks on the windscreen: find it by shooting a ray at the glass from in front
  crack(c) {
    c.cracked = true;
    const g = c.model.group, glass = this.part(c, 'glass'); if (!glass) return;
    g.updateMatrixWorld(true);
    const o = g.localToWorld(new THREE.Vector3(0, 1.15, 6)), d = new THREE.Vector3(0, -.06, -1).applyQuaternion(g.quaternion).normalize();
    this.ray.set(o, d);
    const side = glass.material.side; glass.material.side = THREE.DoubleSide;
    const hit = this.ray.intersectObject(glass, false)[0];
    glass.material.side = side;
    const m = c.model.mats.glass; m.roughness = .35; m.color.set('#2c353d');
    if (!hit) return;
    const p = g.worldToLocal(hit.point.clone()), n = hit.face.normal.clone();
    const t1 = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize();
    if (t1.lengthSq() < .1) t1.set(1, 0, 0);
    const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
    const pts = [], at = (r, a) => p.clone().addScaledVector(t1, Math.cos(a) * r).addScaledVector(t2, Math.sin(a) * r).addScaledVector(n, .015);
    const rays = 9;
    for (let k = 0; k < rays; k++) {               // jagged rays out from the impact
      let a = k / rays * Math.PI * 2 + Math.random() * .4, r = 0, prev = at(0, a);
      const len = .3 + Math.random() * .4;
      while (r < len) { r += .07 + Math.random() * .08; a += (Math.random() - .5) * .25; const q = at(r, a); pts.push(prev, q); prev = q; }
    }
    for (const rr of [.1, .2]) for (let k = 0; k < rays; k++) pts.push(at(rr, k / rays * Math.PI * 2), at(rr * (1 + Math.random() * .2), (k + 1) / rays * Math.PI * 2));   // rings between them
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#eef6f8', transparent: true, opacity: .8 }));
    g.add(lines); c.cracks = lines;
  }

  // the windscreen gives way: milky and see-through, glass splinters fly off
  shatter(c) {
    c.shattered = true;
    const m = c.model.mats.glass; m.transparent = true; m.opacity = .45; m.color.set('#4a545c'); m.roughness = .6;
    if (c.cracks) c.cracks.material.opacity = 1;
    const fx = Math.sin(c.rot), fz = Math.cos(c.rot);
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Mesh(this.shardGeo, this.shardMat);
      s.position.set(c.x + fx * .9 + (Math.random() - .5) * 1.2, 1.15, c.z + fz * .9 + (Math.random() - .5) * 1.2);
      s.userData = { vx: fx * 2 + (Math.random() - .5) * 3, vy: 1 + Math.random() * 2.5, vz: fz * 2 + (Math.random() - .5) * 3, t: 0, spin: Math.random() * 10 };
      this.scene.add(s); this.shards.push(s);
    }
    this.audio?.play('glass', c.x, c.z);
  }

  // 0%: fire at the bonnet, a flickering orange light, dark smoke; BURN seconds later it explodes
  ignite(c) {
    c.burning = true; c.wrecked = true; c.fireT = 0;
    const f = new THREE.Group();
    f.position.set(0, c.kind === 'scooter' ? .45 : .75, (c.engine ?? 1.6) * .85);   // the engine: bonnet, under the scooter seat, the outboard
    for (let i = 0; i < 8; i++) {
      const fl = new THREE.Mesh(this.flameGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? '#ff7a1a' : '#ffd23a', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      fl.position.set((Math.random() - .5) * 1.3, 0, (Math.random() - .5) * .9);
      fl.userData.ph = Math.random() * 10;
      f.add(fl);
    }
    c.model.group.add(f); c.fire = f;
    this.cars.add(c);
    this.audio?.play('fire', c.x, c.z);
  }

  puff(x, y, z, color, size = 1, life = 2.4) {
    const s = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55, depthWrite: false }));
    s.position.set(x, y, z); s.scale.setScalar(.6 * size);
    s.userData = { t: 0, vx: (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, size, life };
    this.scene.add(s); this.puffs.push(s);
  }

  // onBoom(c): the car exploded (cars.js hurts whoever is close and has it towed)
  update(dt, t, camPos, onBoom) {
    let near = null, nd = 1e9;
    for (const c of this.cars) {
      if (c.gone) { if (c.fire) c.fire.visible = false; this.cars.delete(c); continue; }
      const e = c.engine ?? 1.6, bx = c.x + Math.sin(c.rot) * e, bz = c.z + Math.cos(c.rot) * e;
      // bonnet smoke: from 39% down, thicker and darker the worse it gets
      if (!c.burning && stage(c) >= 2 && (c.smokeT = (c.smokeT || 0) - dt) <= 0) {
        const k = c.hp / 40;
        c.smokeT = .07 + k * .25;
        const col = new THREE.Color('#2a2a2a').lerp(new THREE.Color('#a4a4a0'), k);
        this.puff(bx + (Math.random() - .5) * .4, 1, bz + (Math.random() - .5) * .4, col, .8 + (1 - k) * .5);
      }
      if (!c.burning) continue;
      c.fireT += dt;
      const live = c.fireT < BURN + AFTER;
      if (c.fire) {
        c.fire.visible = live;
        const big = c.fireT > BURN ? 1.6 * Math.max(0, 1 - (c.fireT - BURN) / AFTER) + .3 : Math.min(1, .4 + c.fireT * .3);
        for (const fl of c.fire.children) {
          const u = fl.userData, w = .75 + .35 * Math.sin(t * 17 + u.ph) + .2 * Math.sin(t * 31 + u.ph * 2);
          fl.scale.set(big * (.8 + .2 * w), big * (.9 + w * .9), big * (.8 + .2 * w));
        }
      }
      if (live && (c.smokeT = (c.smokeT || 0) - dt) <= 0) {
        c.smokeT = .06;
        this.puff(bx + (Math.random() - .5) * .6, 1.6, bz + (Math.random() - .5) * .6, '#151515', 1.4, 3.2);
      }
      if (c.fireT >= BURN && !c.boomed) {
        c.boomed = true;
        this.audio?.play('boom', c.x, c.z);
        this.flash = 1;
        for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * 2.5; this.puff(c.x + Math.cos(a) * r, .5 + Math.random() * 2.5, c.z + Math.sin(a) * r, i % 3 ? '#1b1b1b' : '#ff8a2a', 2 + Math.random() * 1.5, 2.8); }
        c.dyn.position.y = .15; c.dyn.rotation.z += (Math.random() - .5) * .25;
        onBoom?.(c);
      }
      const d = Math.hypot(c.x - camPos.x, c.z - camPos.z);
      if (live && d < nd) { nd = d; near = c; }
    }
    // the fire light flickers on the nearest fire, and flares up when it explodes
    this.flash = Math.max(0, (this.flash || 0) - dt * 1.8);
    if (near) {
      this.light.position.set(near.x + Math.sin(near.rot) * (near.engine ?? 1.6) * .8, 1.6, near.z + Math.cos(near.rot) * (near.engine ?? 1.6) * .8);
      this.light.intensity = (near.fireT > BURN ? 2.2 : 3.4) * (.75 + .25 * Math.sin(t * 23) * Math.sin(t * 7.3)) + this.flash * 60;
    } else this.light.intensity = this.flash * 60;
    for (const s of this.puffs) {
      const u = s.userData; u.t += dt;
      s.position.y += dt * 1.4; s.position.x += u.vx * dt; s.position.z += u.vz * dt;
      s.scale.setScalar(u.size * (.6 + u.t * 1.1));
      s.material.opacity = Math.max(0, .55 * (1 - u.t / u.life));
      if (u.t > u.life) { this.scene.remove(s); s.material.dispose(); }
    }
    this.puffs = this.puffs.filter(s => s.userData.t <= s.userData.life);
    for (const s of this.shards) {
      const u = s.userData; u.t += dt;
      if (s.position.y > .03) { u.vy -= 9.8 * dt; s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; s.rotation.x += u.spin * dt; }
      else s.position.y = .03;
      if (u.t > 6) this.scene.remove(s);
    }
    this.shards = this.shards.filter(s => s.userData.t <= 6);
  }
}
