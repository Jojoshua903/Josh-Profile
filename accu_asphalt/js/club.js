import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeHuman, poseStand } from './humans.js';

// Club Flamingo (harbour edge): open day and night. The bouncer lets you in any time but keeps it
// shut for anyone with a weapon in hand. Inside: dancers at the poles, a bartender, a DJ and disco
// lights. E at the edge of the catwalk throws a tip (€10). Dark and loud: a good place to lose the BOAs.
const TIP = 10, REACH = 2.4;
const OUTFITS = [
  { skin: '#8a5a3c', hair: '#1a1410', shirt: '#ff3fa4', pants: '#ff3fa4', shoes: '#f4f1ea' },
  { skin: '#f0cfb0', hair: '#c9a86a', shirt: '#2fb3ff', pants: '#1c1c1c', shoes: '#2fb3ff' },
  { skin: '#b07a52', hair: '#4a3020', shirt: '#ffc917', pants: '#ffc917', shoes: '#1c1c1c' },
];
const LINES = ['"Dankjewel, schat!"', '"Nog eentje en ik draai er twee rondjes bij."', '"Big spender!"', '"Lief van je. Fooi gaat naar mijn studie."'];

export class StripClub {
  constructor(scene, world, player, economy, hud, audio) {
    Object.assign(this, { scene, world, player, economy, hud, audio });
    this.s = null;
    this.open = false; this.t = 0; this.bills = []; this.told = false;
    this.useSpot(world.spots.club);
  }
  // the club on this map (the low-poly city has its own Flamingo): everybody goes along
  useSpot(S) {
    this.s = S || null;
    if (!this.bouncer) { if (S) this.build(S); return; }
    const all = [this.bouncer, this.bartender, this.dj, ...this.dancers.map(d => d.h)];
    if (!S) { for (const h of all) h.root.visible = false; this.ball.visible = false; for (const b of this.beams) b.m.visible = false; return; }
    for (const h of all) h.root.visible = true; this.ball.visible = true; for (const b of this.beams) b.m.visible = true;
    const put = (h, p) => { h.root.position.set(p.x, 0, p.z); h.root.rotation.y = p.rot || 0; };
    put(this.bouncer, S.bouncer); put(this.bartender, S.bartender); put(this.dj, S.dj);
    this.dancers.forEach((d, i) => { d.pole = S.poles[i % S.poles.length]; });
    this.ball.position.set(S.ball.x, S.ball.y, S.ball.z);
    this.beams.forEach((b, i) => { const l = S.lights[i % S.lights.length]; b.m.position.set(l.x, l.y, l.z); });
  }
  build(S) {
    const scene = this.scene;
    const place = (h, p, y = 0) => { h.root.position.set(p.x, y, p.z); h.root.rotation.y = p.rot || 0; scene.add(h.root); return h; };
    this.bouncer = place(makeHuman({ skin: '#6b4630', hair: '#111', shirt: '#111417', pants: '#111417', shoes: '#111', sleeve: '#111417',
      extras: tp => tp.push([new THREE.BoxGeometry(.05, .3, .01).translate(-.08, .32, .13), '#e8e6df']) }), S.bouncer);
    this.bouncer.root.scale.setScalar(1.12);
    this.bartender = place(makeHuman({ skin: '#e0b896', hair: '#2a2420', shirt: '#f4f1ea', pants: '#1c1c1c', shoes: '#1c1c1c',
      extras: tp => tp.push([new THREE.BoxGeometry(.18, .06, .02).translate(0, .52, .13), '#8e1a3a']) }), S.bartender);
    this.dj = place(makeHuman({ skin: '#8a5a3c', hair: '#111', shirt: '#2b2e33', pants: '#2f3d5a', shoes: '#e8e6df', hat: 'cap', capColor: '#ff3fa4' }), S.dj);
    // dancers: glitter outfits, long hair in a ponytail
    this.dancers = S.poles.map((p, i) => {
      const o = OUTFITS[i % OUTFITS.length];
      const h = makeHuman({ ...o, sleeve: o.skin, sole: o.shoes, shadow: false,
        extras: tp => tp.push([new THREE.BoxGeometry(.16, .34, .07).translate(0, .62, -.14), o.hair]) });
      h.root.position.set(p.x, i < 2 ? .6 : .6, p.z); scene.add(h.root);
      return { h, pole: p, a: i * 2.1, spin: 0, i };
    });
    // disco ball and sweeping light cones
    const ball = this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), new THREE.MeshStandardMaterial({ color: '#d8dde2', metalness: 1, roughness: .15, flatShading: true }));
    ball.position.set(S.ball.x, S.ball.y, S.ball.z); scene.add(ball);
    this.beams = S.lights.map((l, i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6, 16, 1, true).translate(0, -3, 0),
        new THREE.MeshBasicMaterial({ color: '#ff3fa4', transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(l.x, l.y, l.z); scene.add(m);
      return { m, i };
    });
    const billGeo = new THREE.PlaneGeometry(.16, .08), billMat = new THREE.MeshBasicMaterial({ color: '#7ed37a', side: THREE.DoubleSide });
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(billGeo, billMat); m.visible = false; scene.add(m); this.bills.push({ m, t: 9 }); }
  }

  get doorPos() { return this.s?.doorAt; }
  near() {
    if (!this.s || !this.open || this.player.bike) return false;
    const p = this.player.position, q = this.s.stage;
    return Math.hypot(p.x - q.x, p.z - q.z) < REACH;
  }

  tip() {
    if (this.economy.cash < TIP) { this.hud.toast(`Je hebt € ${TIP} nodig voor een fooi`); return; }
    this.economy.cash -= TIP; this.economy.save(); this.hud.cash(this.economy.cash, false);
    const p = this.player.position;
    const d = this.dancers.slice().sort((a, b) => Math.hypot(a.pole.x - p.x, a.pole.z - p.z) - Math.hypot(b.pole.x - p.x, b.pole.z - p.z))[0];
    d.spin = 2.2;
    this.audio.play('cash');
    this.hud.toast(LINES[Math.floor(Math.random() * LINES.length)]);
    // a little rain of banknotes onto the catwalk
    for (const b of this.bills) if (b.t >= 1.6) {
      Object.assign(b, { t: 0, x: p.x, y: 1.3, z: p.z, vx: (d.pole.x - p.x) * .55 + (Math.random() - .5), vz: (d.pole.z - p.z) * .55 + (Math.random() - .5), vy: 3 + Math.random() * 1.5, r: Math.random() * 6 });
      b.m.visible = true;
      if (this.bills.filter(x => x.t < 1.6).length >= 6) break;
    }
  }

  update(dt, hour, armed) {
    if (!this.s) return;
    this.t += dt;
    const S = this.s, p = this.player.position;
    const open = true;                                   // open 24/7
    this.open = open;
    // the bouncer decides: no weapons inside
    const letIn = open && !armed;
    S.door.off = letIn;                                  // an 'off' collider blocks nobody
    const atDoor = Math.hypot(p.x - S.doorAt.x, p.z - S.doorAt.z) < 2.6;
    if (atDoor && !this.told) {
      this.told = true;
      this.hud.toast(armed ? 'Uitsmijter: "Wapen weg, anders kom je er niet in."' : 'Uitsmijter: "Gedraag je. Veel plezier binnen."');
    } else if (!atDoor) this.told = false;

    const far = Math.hypot(p.x - S.inside.x, p.z - S.inside.z);
    const vis = far < 90;
    for (const h of [this.bartender, this.dj, ...this.dancers.map(d => d.h)]) h.root.visible = vis && open;
    this.bouncer.root.visible = vis && open;
    this.ball.visible = vis; for (const b of this.beams) b.m.visible = vis && open;
    if (!vis) return;

    const t = this.t;
    if (open) {
      poseStand(this.bouncer, t * .5);
      this.bouncer.root.rotation.y = S.bouncer.rot + (atDoor ? Math.atan2(Math.sin(Math.atan2(p.x - S.bouncer.x, p.z - S.bouncer.z) - S.bouncer.rot), Math.cos(Math.atan2(p.x - S.bouncer.x, p.z - S.bouncer.z) - S.bouncer.rot)) * .8 : 0);
      poseStand(this.bartender, t);
      const [bR] = this.bartender.arms; bR.shoulder.rotation.x = -.9 + Math.sin(t * 3) * .25; bR.elbow.rotation.x = -1.2;   // polishing a glass
      poseStand(this.dj, t);
      this.dj.head.rotation.x = Math.sin(t * 8.4) * .15;                                                                         // nodding to the beat
      for (const a of this.dj.arms) { a.shoulder.rotation.x = -.8 + Math.sin(t * 4.2 + a.s) * .1; a.elbow.rotation.x = -1; }
      for (const d of this.dancers) this.dance(d, dt, t);
    }
    // disco: the ball turns, cones sweep and change colour
    this.ball.rotation.y += dt * .8;
    for (const b of this.beams) {
      b.m.rotation.x = Math.sin(t * .9 + b.i * 1.3) * .55; b.m.rotation.z = Math.cos(t * .7 + b.i * 2.1) * .55;
      b.m.material.color.setHSL(((t * .08 + b.i * .2) % 1), 1, .55);
    }
    // banknotes
    for (const b of this.bills) {
      if (b.t >= 1.6) { b.m.visible = false; continue; }
      b.t += dt; b.vy -= 7 * dt;
      b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(.62, b.y + b.vy * dt);
      if (b.y <= .62) { b.vx *= .8; b.vz *= .8; }
      b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.r + b.t * 6, b.t * 4, 0);
    }
  }

  // circling the pole, one hand on it; after a tip a fast spin
  dance(d, dt, t) {
    const h = d.h, p = d.pole;
    poseStand(h, t);
    d.spin = Math.max(0, d.spin - dt);
    d.a += dt * (.55 + (d.spin > 0 ? 3.2 : 0));
    const r = .42, x = p.x + Math.sin(d.a) * r, z = p.z + Math.cos(d.a) * r;
    h.root.position.set(x, .6, z);
    h.root.rotation.y = d.a + Math.PI / 2;
    const beat = t * 2.1 + d.i;
    h.hips.rotation.z = Math.sin(beat) * .14; h.torso.rotation.z = -Math.sin(beat) * .1;
    h.hips.position.y = .95 - (Math.sin(beat * .5) * .5 + .5) * (d.spin > 0 ? .02 : .18);           // slow dips
    h.head.rotation.y = Math.sin(beat * .5) * .4;
    const [R, L] = h.arms;                                                                              // R holds the pole (on the inside)
    R.shoulder.rotation.set(-2.6, 0, .35); R.elbow.rotation.x = -.3;
    L.shoulder.rotation.set(-.6 + Math.sin(beat) * .5, 0, -.9 - (d.spin > 0 ? .5 : 0)); L.elbow.rotation.x = -.4;
    const [lR, lL] = h.legs;
    lL.hip.rotation.x = -.25 - (Math.sin(beat * .5) * .5 + .5) * .35; lL.knee.rotation.x = .3 + (Math.sin(beat * .5) * .5 + .5) * .5;
    lR.knee.rotation.x = .05;
  }
}
