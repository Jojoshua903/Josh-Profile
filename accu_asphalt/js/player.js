import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { TYPES, spinBike } from './bikes.js';
import { makeHuman, poseWalk, poseRide, poseStand, poseCrouch, poseJump } from './humans.js';
import { box } from './geo.js';
import { loadLook, humanOpts } from './looks.js';

const WALK = 4.2, SPRINT = 7.4, ACCEL = 12, AIR = 2.5, JUMP = 7.2, R_FOOT = 0.38, R_BIKE = 0.55;

export class Player {
  constructor(scene, world, bikes) {
    this.world = world; this.bikes = bikes;
    this.vel = new THREE.Vector3();
    this.heading = Math.PI / 2;
    this.bob = 0; this.lean = 0;
    this.bike = null; this.speedB = 0;     // current bike & its forward speed
    this.backpack = []; this.capacity = 2; // batteries
    this.bumped = 0;

    const g = this.mesh = new THREE.Group();
    // your look from the menu (looks.js): orange hoodie, jeans, white sneakers and a backpack by default
    this.setLook(loadLook());
    this.crouch = false;
    scene.add(g);
  }

  // (re)build the body with a new look; weapons in the hand and the current pose carry over
  setLook(look) {
    this.look = look;
    const old = this.human, h = makeHuman(humanOpts(look));
    if (old) {
      for (const c of old.arms[0].elbow.children.slice(1)) h.arms[0].elbow.add(c);    // knife / pistol (combat.js)
      h.root.position.copy(old.root.position); h.root.rotation.copy(old.root.rotation); h.root.visible = old.root.visible;
      this.mesh.remove(old.root);
      old.root.traverse(m => m.geometry?.dispose());
    }
    this.human = h; this.avatar = h.root; this.mesh.add(h.root);
    this.shoeVerts = null;
    if (this.shoeCols) this.setShoes(...this.shoeCols);
    if (this.bike) poseRide(h, this.bob); else poseStand(h, 0);
  }

  get position() { return this.mesh.position; }
  get speed() { return this.bike ? Math.abs(this.speedB) : Math.hypot(this.vel.x, this.vel.z); }

  // new pair of shoes (shoes.js): repaint the upper and the sole on both feet
  setShoes(upper, sole) {
    this.shoeCols = [upper, sole];
    const up = new THREE.Color(upper), so = new THREE.Color(sole);
    if (!this.shoeVerts) {
      // first time: remember which vertices are shoe and which are sole (by their starting colour)
      const SHOE = new THREE.Color('#e8e6df'), SOLE = new THREE.Color('#cfcac0'), c = new THREE.Color();
      this.shoeVerts = this.human.legs.map(l => {
        const col = l.knee.children[0].geometry.attributes.color, kind = [];
        for (let i = 0; i < col.count; i++) {
          c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
          kind.push(Math.abs(c.r - SHOE.r) + Math.abs(c.g - SHOE.g) + Math.abs(c.b - SHOE.b) < .02 ? 1 : Math.abs(c.r - SOLE.r) + Math.abs(c.g - SOLE.g) + Math.abs(c.b - SOLE.b) < .02 ? 2 : 0);
        }
        return kind;
      });
    }
    this.human.legs.forEach((l, j) => {
      const col = l.knee.children[0].geometry.attributes.color;
      this.shoeVerts[j].forEach((k, i) => { if (k) { const c = k === 1 ? up : so; col.setXYZ(i, c.r, c.g, c.b); } });
      col.needsUpdate = true;
    });
  }

  mount(b) {
    const mesh = this.bikes.makeDynamic(b);
    b.riding = true;
    this.bike = b; this.speedB = 0;
    this.position.set(b.x, b.y || 0, b.z);
    this.heading = b.rot;
    this.mesh.add(mesh); mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0);
    this.avatar.position.set(0, .06, -.14);
    poseRide(this.human, this.bob);
  }

  dismount() {
    const b = this.bike; if (!b) return;
    const mesh = b.mesh;
    this.mesh.remove(mesh); this.mesh.parent.add(mesh);
    b.x = this.position.x; b.z = this.position.z; b.rot = this.heading; b.riding = false;
    b.y = this.position.y;
    mesh.position.set(b.x, b.y, b.z); mesh.rotation.set(0, b.rot, 0);
    // step off to the left side
    const lx = Math.cos(this.heading), lz = -Math.sin(this.heading);
    this.position.x += lx * .8; this.position.z += lz * .8;
    this.collide(this.position, R_FOOT);
    this.vel.set(0, 0, 0);
    this.bike = null;
    this.avatar.position.set(0, 0, 0); this.avatar.rotation.set(0, 0, 0);
    this.mesh.rotation.z = 0;
    poseStand(this.human);
  }

  update(dt, input, camYaw) {
    if (this.bike) this.ride(dt, input); else this.walk(dt, input, camYaw);
    this.fall(dt);
  }

  // Space on foot: a jump of about 1.1 m (enough for a bin, a hedge or a low wall).
  // A sprint jump carries you further because you keep your speed in the air.
  jump() {
    if (this.bike || this.crouch || this.airborne) return false;
    this.vy = JUMP * (this.jumpMul || 1); this.airborne = true;
    return true;
  }

  // Height: walk up stairs and onto roofs, drop off edges, jump.
  fall(dt) {
    const p = this.position, g = this.world.groundAt(p.x, p.z, p.y);
    if (!(this.vy > 0) && p.y - g < .2) { p.y += (g - p.y) * Math.min(1, dt * 18); this.vy = 0; this.airborne = false; return; }
    this.airborne = true;
    this.vy = (this.vy || 0) - 24 * dt;
    p.y = Math.max(g, p.y + this.vy * dt);
    if (p.y <= g) { this.landed = -this.vy; this.vy = 0; this.airborne = false; }
  }

  // animation only (also used while frozen during a minigame)
  animate(t) {
    if (this.bike) return;
    if (this.crouch) poseCrouch(this.human, t);
    else if (this.airborne && this.vy) poseJump(this.human, this.vy);                          // legs together in the air
    else if (this.speed > .25) poseWalk(this.human, this.bob, Math.min(1, this.speed / 3), Math.max(0, (this.speed - 4.5) / 3));
    else poseStand(this.human, t);
    // weapon in hand: arm poses layered on top
    const [R, L] = this.human.arms;
    if (this.aiming) {
      R.shoulder.rotation.set(-1.5 + (this.attackT || 0) * 2.5, 0, -.12); R.elbow.rotation.x = 0;
      L.shoulder.rotation.set(-1.35, 0, -.45); L.elbow.rotation.x = -.45;
      this.human.torso.rotation.y = .15;
    } else if (this.attackT > 0) {                       // knife thrust
      const k = Math.sin((1 - this.attackT / .35) * Math.PI);
      R.shoulder.rotation.set(-.6 - k * 1.0, 0, -.1); R.elbow.rotation.x = -1.2 + k * 1.1;
      this.human.torso.rotation.y = -k * .3;
    } else if (this.armedPose) {
      R.shoulder.rotation.x = -.35; R.elbow.rotation.x = -.7;
    }
  }

  walk(dt, input, camYaw) {
    const f = (input.fwd ? 1 : 0) - (input.back ? 1 : 0);
    const s = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    // camera sits at +(sin yaw, cos yaw) from the player, so "forward" points away from it
    let wx = -Math.sin(camYaw) * f + Math.cos(camYaw) * s;
    let wz = -Math.cos(camYaw) * f - Math.sin(camYaw) * s;
    const len = Math.hypot(wx, wz), top = this.aiming ? WALK * .6 : input.sprint ? SPRINT * (this.sprintMul || 1) : WALK;
    if (len > 0) { wx = wx / len * top; wz = wz / len * top; }
    const a = 1 - Math.exp(-(this.airborne ? AIR : ACCEL) * dt);          // little steering in the air
    this.vel.x += (wx - this.vel.x) * a;
    this.vel.z += (wz - this.vel.z) * a;

    const p = this.position;
    const ox = p.x, oz = p.z;
    // in steps of at most 15 cm, so a sprint at a low frame rate cannot jump through a thin wall or fence
    const n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .15));
    for (let i = 0; i < n; i++) { p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n; this.collide(p, R_FOOT); }
    // against a wall: the velocity becomes what really happened (sliding along it), so you do not
    // run on the spot, the legs and the facing stop twitching and the next step starts from the slide
    if (dt > 0) {
      const mx = (p.x - ox) / dt, mz = (p.z - oz) / dt, was = Math.hypot(this.vel.x, this.vel.z), now = Math.hypot(mx, mz);
      const k = now > was && now > 0 ? was / now : 1;            // a push out of a wall never speeds you up
      this.vel.x = mx * k; this.vel.z = mz * k;
    }

    const sp = this.speed;
    if (this.aiming) {                                   // face where the camera looks
      let d = camYaw + Math.PI - this.heading;
      this.heading += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 15);
    } else if (sp > .2) {
      let d = Math.atan2(this.vel.x, this.vel.z) - this.heading;
      this.heading += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 12);
    }
    this.mesh.rotation.y = this.heading;
    this.bob += dt * sp * 2.2;
    this.mesh.rotation.z = 0;
  }

  // Arcade bike handling: W pedals, S brakes / slow reverse, A/D steer.
  // Each bike type has its own top speed, acceleration and turn rate.
  ride(dt, input) {
    const b = this.bike, t = TYPES[b.type], top = this.bikes.topSpeed(b);
    const toward = (v, target, rate) => v < target ? Math.min(target, v + rate) : Math.max(target, v - rate);
    if (input.fwd) this.speedB = toward(this.speedB, top * (input.sprint ? 1 : .82), t.accel * dt);
    else if (input.back) this.speedB = toward(this.speedB, this.speedB > .3 ? 0 : -1.5, 9 * dt);
    else this.speedB = toward(this.speedB, 0, 1.4 * dt);
    if (this.speedB > top) this.speedB = toward(this.speedB, top, 4 * dt);

    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const grip = Math.min(1, Math.max(.35, Math.abs(this.speedB) / 3)) * Math.sign(this.speedB || 1);
    this.heading += steer * t.turn * dt * grip;

    const p = this.position, ox = p.x, oz = p.z;
    p.x += Math.sin(this.heading) * this.speedB * dt;
    p.z += Math.cos(this.heading) * this.speedB * dt;
    this.collide(p, R_BIKE);
    const moved = Math.hypot(p.x - ox, p.z - oz), expected = Math.abs(this.speedB) * dt;
    // head-on into something: a real bump (once); scraping along a wall just costs the lost part of the step
    if (expected > .02 && moved < expected * .95) {
      const keep = moved / expected;
      if (keep < .35) { if (this.bumped <= 0) { this.speedB *= .4; this.bumped = .3; } }
      else this.speedB *= 1 - (1 - keep) * Math.min(1, dt * 6);
    }

    b.x = p.x; b.z = p.z; b.rot = this.heading;
    this.lean += (-steer * Math.min(1, Math.abs(this.speedB) / 6) * .3 - this.lean) * Math.min(1, dt * 6);
    this.mesh.rotation.set(0, this.heading, this.lean);
    // crank turns with the rear wheel (wheel r .35 m, ~1.8 gear ratio)
    this.bob += dt * this.speedB / .35 / 1.8;
    poseRide(this.human, this.bob, steer);
    spinBike(b.mesh, this.bob);
    this.bumped = Math.max(0, this.bumped - dt);
  }

  // Circle vs. axis-aligned boxes, two relaxation passes.
  collide(p, r) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.world.query(p.x, p.z, r + .5)) {
        if (c.off || (c.walk && c.top <= p.y + .75)) continue;     // a roof or ledge you are standing on (or stepping up to)
        if (c.top <= p.y && !c.water) continue;         // jumping clean over something low (never over water)
        const nx = Math.max(c.minX, Math.min(p.x, c.maxX));
        const nz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
        const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), push = (r - d) / d;
          p.x += dx * push; p.z += dz * push;
        } else {
          const pen = [p.x - c.minX, c.maxX - p.x, p.z - c.minZ, c.maxZ - p.z];
          const i = pen.indexOf(Math.min(...pen));
          if (i === 0) p.x = c.minX - r; else if (i === 1) p.x = c.maxX + r;
          else if (i === 2) p.z = c.minZ - r; else p.z = c.maxZ + r;
        }
      }
    }
  }
}
