import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, P, B, lineC, blockMin, districtAt, roadOk } from './world.js';
import { makeWalker, poseWalker } from './humans.js';
import { loadCitizens, makeCitizen } from './citizens.js';
import { show, snap, ease, slideMove } from './smooth.js';
import { nearestNode, nextNode, placeOnGraph, startPos, followGraph } from './altmap.js';
import { makeDog, updateDog } from './dogs.js';
import { SocialFeed } from './social.js';

// Walkers are drawn up to VIS m from the camera. Anything that makes them vanish or jump
// (switching off, respawning) only happens beyond HIDE, out of sight.
const VIS = 75, HIDE = 82;

// Citizens on the pavements who react to suspicious behaviour (NpcAI from the design doc).
// States: walk → witness (snitch meter fills) → point (BOA nearby) / call (phone) ; flee ; down
const SIDE = 6.95;                                    // pavement lane offset from the street centre
const DENSITY = { stad: 34, dorp: 22, villa: 8 };
// how fast a witness gets the call made: in Het Dorp everyone knows everyone and picks up the phone
const CALL_X = { dorp: .65, stad: .85, villa: 1.25, snelweg: 1 };
const SEE = 20, FOV = 1.1, CALL_TIME = 4, BOA_NEAR = 45, CROWD = 28;
const ROB_KNIFE = 2.8, ROB_GUN = 8, ROB_TIME = { knife: 2.2, gun: 1.5 };   // hold-up reach (m) and seconds until they pay
const SKIN = ['#e0b896', '#b07a52', '#8a5a3c', '#f0cfb0', '#6b4630', '#d4a582'];
const COAT = ['#2b3a5a', '#7a2e2a', '#3c6a4a', '#d8c7a1', '#1c1c1c', '#c98f2a', '#6d6f78', '#e9e4d8', '#4a5f8a', '#8a3a5a'];
const PANTS = ['#2f3d5a', '#1c1c1c', '#4a4a4a', '#6b5a45', '#8a8a8a', '#c8c2b5'];
const HAIR = ['#1a1410', '#4a3020', '#8a6a3a', '#c9a86a', '#2a2a2a', '#9a9a9a'];
const UMB = ['#1c1c1c', '#c0392b', '#2b3a5a', '#e3b11c', '#2f4f3e'];
const SPORT = ['#ff3b6b', '#19d3ff', '#c6ff1a', '#ff8a00', '#ffffff'];
// What someone is doing on the street (act): 'phone' (texting, now and then a call at the ear),
// 'jog' (running a route, sporty colours), 'dog' (a dog on a lead that stops at every lamppost),
// or null (just walking). Two people can also get into an argument (state 'argue').
// Filming: someone who sees you do something has a FILM chance to get the phone out instead of
// only staring; UPLOAD seconds of you in view and the clip is online (social.js).
const FILM = { stad: .55, dorp: .35, villa: .3, snelweg: .3, lowpoly: .5 }, UPLOAD = 4, FILM_R = 28;
const ARGUE = ['Jij hebt mijn fiets gepakt!', 'Dat was mijn parkeerplek!', 'Doe normaal, man!', 'Waar slaat dit nou op?!', 'Ik bel de politie, hoor!', 'Jij moet je mond houden!', 'Hoe durf je!'];
const STARTLE = ['Hé! Kijk uit, gek!', 'Wat doe jij nou?!', 'Rij eens normaal!', 'Ben je helemaal gek geworden?'];

const segOf = t => Math.max(0, Math.min(N - 1, Math.floor((t - lineC(0)) / P)));   // which stretch of a line t lies on
// what people on the street say (spoken by the browser's Dutch voice, see audio.js)
const CHAT = {
  any: ['Mijn fiets is alweer gejat. Derde keer dit jaar.', 'Zullen we zo nog een patatje halen?', 'Ik moet om zes uur bij mijn moeder zijn.', 'Heb je die nieuwe BOA\'s gezien? Overal staan ze.',
    'Drie sloten en nog jatten ze hem.', 'Gezellig, hè?', 'Ik ga zo even langs de markt.', 'Die fietsenmaker vraagt echt de hoofdprijs.', 'Wat eten we vanavond?', 'Ik zei het toch, je moet hem binnen zetten.',
    'Nee joh, dat meen je niet!', 'Echt waar, ik zweer het.', 'Heb je gisteren de wedstrijd gezien?', 'Ik heb nog geen tijd gehad, sorry.', 'Volgende week ben ik jarig, kom je ook?'],
  stad: ['Mijn trein heeft weer vertraging.', 'Die nieuwe boutique is echt onbetaalbaar.', 'Zullen we op het terras gaan zitten?', 'Mijn e-bike kostte meer dan mijn eerste auto.', 'Heb je gezien hoeveel camera\'s hier hangen?', 'Ik heb zo een afspraak bij de bank.'],
  dorp: ['De buren hebben alweer een nieuwe auto.', 'Ga je zaterdag ook naar de markt?', 'Hé, jij bent toch de zoon van Ria?', 'Bij de bakker hadden ze vandaag geen krentenbollen meer.', 'In dit dorp weet iedereen alles, hè.', 'De kinderen spelen buiten, lekker rustig.'],
  villa: ['De tuinman komt pas donderdag.', 'Heb je ons nieuwe zwembad al gezien?', 'De hond moet nog uit.', 'Het is hier zo heerlijk stil.'],
  rain: ['Het regent alweer. Ik ben zeiknat.', 'Paraplu vergeten, typisch.', 'Wat een rotweer weer.'],
  night: ['Laat, hè? Ik ga naar huis.', 'Rustig vanavond.', 'Ik moet morgen vroeg op.'],
  close: ['Pardon.', 'Sorry hoor.', 'Kijk uit waar je loopt!', 'Hé, let een beetje op!', 'Mag ik er even langs?'],
};
const SHOUT = {
  witness: ['Hé! Wat doe jij daar?', 'Is dat wel jouw fiets?', 'Hé! Daar blijf je af!'],
  point: ['Daar! Die daar! Hij steelt fietsen!', 'Meneer, die jongen daar, die was bezig met een fiets!'],
  call: ['Hallo, politie? Er wordt hier een fiets gestolen.', 'Ja, met de BOA\'s graag. Er is hier iemand bezig.'],
  robbed: ['Niet doen! Rustig, rustig!', 'Oké, oké, je krijgt het!', 'Alsjeblieft, ik heb kinderen!'],
  scream: ['Help!', 'Wegwezen, rennen!', 'Bel de politie!'],
  film: ['Ik film je, hoor!', 'Dit gaat online!', 'Haha, dit gaat viraal!', 'Lach eens naar de camera!'],
};

export class Civilians {
  constructor(scene, world, player, police, hud) {
    Object.assign(this, { scene, world, player, police, hud });
    this.rand = world.rand;
    this.list = [];
    this.visionT = 0;
    this.social = new SocialFeed(hud); this.jamT = 0; this.argueT = 8; this.missT = 0;
    for (const [d, n] of Object.entries(DENSITY)) for (let i = 0; i < n; i++) this.spawn(d).rank = this.rand();
    // a pool of extra people for crowds at landmarks (cinema, market, passage): parked 'off' until needed
    this.activeFrac = 1; this.visMul = 1;
    for (let i = 0; i < CROWD; i++) { const n = this.spawn('stad'); n.crowd = true; n.state = 'off'; n.w.root.visible = false; }
    this.iconLayer = document.getElementById('snitches');
    // the townspeople models load in the background; until then the drawn walkers fill the streets
    // no citizen models (citizens.js): everybody stays one of our own drawn walkers
    this.icons = Array.from({ length: 10 }, () => {
      const el = document.createElement('div'); el.className = 'snitch'; el.innerHTML = '<i></i><b></b>';
      this.iconLayer.appendChild(el); return el;
    });
  }

  // Another map (the low-poly test world): its own people on its own pavements; the city's
  // walkers leave the scene until you come back. alt: { nodes, walk (pavement offset), people }.
  useAlt(alt) {
    const out = n => { this.scene.remove(n.w.root); if (n.dog) { this.scene.remove(n.dog.root); this.scene.remove(n.dog.lead); } };
    const inn = n => { this.scene.add(n.w.root); if (n.dog) { this.scene.add(n.dog.root); this.scene.add(n.dog.lead); } };
    for (const n of this.list) out(n);
    const back = alt ? alt.npcs : this.cityList;
    if (alt) this.cityList = this.list; else if (this.alt) this.alt.npcs = this.list;
    this.alt = alt;
    if (back) { this.list = back; for (const n of this.list) inn(n); return; }
    this.list = [];
    for (let i = 0; i < (alt.people || 30); i++) this.spawn(i % 3 ? 'stad' : 'dorp').rank = this.rand();
    for (let i = 0; i < 8; i++) { const n = this.spawn('stad'); n.crowd = true; n.state = 'off'; n.w.root.visible = false; }
  }

  pick(a) { return a[Math.floor(this.rand() * a.length)]; }

  lane(district, awayFrom) {
    if (this.alt) {
      const a = {};
      for (let tries = 0; tries < 40; tries++) {
        placeOnGraph(this.alt, a, this.rand);
        const [x, z] = startPos(a, this.alt.walk);
        if (!awayFrom || Math.hypot(x - awayFrom.x, z - awayFrom.z) > HIDE * .6) break;
      }
      return { ...a, side: this.rand() < .5 ? -1 : 1, axis: null };
    }
    for (let tries = 0; tries < 300; tries++) {
      const axis = this.rand() < .5 ? 'x' : 'z', line = Math.floor(this.rand() * (N + 1)), k = Math.floor(this.rand() * N);
      const mid = blockMin(k) + B / 2, [x, z] = axis === 'x' ? [mid, lineC(line)] : [lineC(line), mid];
      if (!roadOk(axis, line, k)) continue;                                              // no walkers on the motorway or the stubs
      if (district && districtAt(x, z) !== district) continue;
      if (awayFrom && Math.hypot(x - awayFrom.x, z - awayFrom.z) < HIDE + 6) continue;   // appear out of sight
      return { axis, line, t: blockMin(k) + this.rand() * B, side: this.rand() < .5 ? -1 : 1, dir: this.rand() < .5 ? -1 : 1 };
    }
    return { axis: 'x', line: 0, t: blockMin(0) + 10, side: 1, dir: 1 };
  }

  // what this person is up to: joggers and dog walkers mostly in Het Dorp and by the villas,
  // phone people everywhere (more in the rush hours), fewer joggers and dogs at night
  pickAct(d) {
    const h = this.hour ?? 12, night = h < 6 || h >= 22, rush = (h >= 7.5 && h < 9.5) || (h >= 16.5 && h < 19);
    const jog = (d === 'stad' ? .06 : .14) * (night ? .2 : h < 10 || h > 17 ? 1.6 : 1);
    const dog = (d === 'villa' ? .2 : d === 'dorp' ? .15 : .06) * (night ? .4 : 1);
    const phone = rush ? .32 : .2, r = this.rand();
    return r < jog ? 'jog' : r < jog + dog ? 'dog' : r < jog + dog + phone ? 'phone' : null;
  }

  spawn(district, awayFrom, look) {
    const d = district;
    const act = look ? null : this.pickAct(d);
    const brief = d === 'stad' && !act && this.rand() < .3, shop = (d === 'stad' || d === 'dorp') && !act && this.rand() < .3 ? this.pick(['#e9e4d8', '#e3b11c', '#c0392b']) : null;
    const umbrella = !act && this.rand() < .3 ? this.pick(UMB) : null, bag = this.rand() < .2 ? this.pick(['#2a2a2a', '#c0392b', '#2b3a5a']) : null;
    const opts = { umbrella, bag, briefcase: brief, shopping: shop };
    // someone the story needs to recognise (look: the informant's red jacket) stays a drawn walker,
    // and so does a jogger (the sporty colours)
    const w = this.kinds && !look && act !== 'jog' ? makeCitizen(this.kinds[Math.floor(Math.random() * this.kinds.length)], opts) : makeWalker({
      skin: this.pick(SKIN), hair: this.pick(HAIR), shirt: act === 'jog' ? this.pick(SPORT) : this.pick(COAT), pants: act === 'jog' ? '#1c1c1c' : this.pick(PANTS),
      shoes: act === 'jog' || this.rand() < .5 ? '#e8e6df' : '#1c1c1c',
      hat: act === 'jog' ? null : this.rand() < .2 ? 'beanie' : this.rand() < .15 ? 'scarf' : null, hatColor: this.pick(['#7a2e2a', '#2b3a5a', '#c98f2a', '#3c6a4a']),
      ...opts,
      ...look,
    });
    this.scene.add(w.root);
    // how much someone carries: suits with a briefcase most, shoppers more than the rest
    const wealth = brief ? 1.8 : shop ? 1.3 : d === 'stad' ? 1.3 : d === 'villa' ? 1.5 : .85;
    const speed = act === 'jog' ? 2.9 + this.rand() * .8 : act === 'phone' ? .8 + this.rand() * .3 : act === 'dog' ? .85 + this.rand() * .2 : 1 + this.rand() * .5;
    const n = { w, opts, custom: !!look, district: d, ...this.lane(d, awayFrom), x: 0, z: 0, heading: 0, speed, phase: this.rand() * 6,
      state: 'walk', meter: 0, call: 0, sev: 1, timer: 0, pause: 0, sees: false, wealth, act, earT: 4 + this.rand() * 10 };
    [n.x, n.z] = this.lanePos(n);
    if (act === 'dog') {
      n.dog = makeDog(this.rand); n.dog.x = n.x; n.dog.z = n.z;
      this.scene.add(n.dog.root); this.scene.add(n.dog.lead);
    }
    this.list.push(n);
    return n;
  }

  // The citizen models have arrived (citizens.js): everyone already out there changes into one.
  useModels(kinds) {
    this.kinds = kinds;
    for (const n of this.list) {
      if (n.custom || n.w.model || n.act === 'jog') continue;
      const old = n.w, w = makeCitizen(kinds[Math.floor(Math.random() * kinds.length)], n.opts || {});
      w.root.position.copy(old.root.position); w.root.rotation.copy(old.root.rotation);
      w.root.visible = old.root.visible; Object.assign(w.root.userData, old.root.userData);
      this.scene.remove(old.root); this.scene.add(w.root);
      old.root.traverse(o => o.geometry?.dispose());
      n.w = w;
    }
  }

  lanePos(n) {
    if (this.alt) return startPos(n, this.alt.walk * n.side);
    return n.axis === 'x' ? [n.t, lineC(n.line) + SIDE * n.side] : [lineC(n.line) + SIDE * n.side, n.t];
  }

  walkLane(n, dt) {
    if (this.alt) {                                    // the low-poly pavements
      if (n.pause > 0) { n.pause -= dt; return 0; }
      if (n.act !== 'jog' && this.rand() < dt * (n.act === 'dog' ? .07 : .02)) n.pause = 1.5 + this.rand() * 3;   // dogs sniff, joggers don't stop
      if (!n.gA) placeOnGraph(this.alt, n, this.rand, n);
      followGraph(n, n.speed, dt, this.alt.walk * n.side, .9, this.rand, 7);
      return n.speed;
    }
    if (n.pause > 0) { n.pause -= dt; return 0; }
    if (n.act !== 'jog' && this.rand() < dt * (n.act === 'dog' ? .07 : .02)) n.pause = 1.5 + this.rand() * 3;   // stop for a moment (phone, window shopping, a dog at a lamppost)
    const prev = n.t;
    n.t += n.dir * n.speed * dt;
    // corners: decide at the corner of the pavement, before stepping onto the crossing street.
    // The new lane starts exactly where they stand, so there is no jump: they carry on, round the
    // corner and stay on the same block, or cross the street they were on. Only onto stretches
    // that are walkable (never along the motorway); at a dead end they turn back.
    for (let k = 0; k <= N; k++) {
      const c = lineC(k) - n.dir * SIDE;
      if ((prev - c) * (n.t - c) < 0) {
        const other = n.axis === 'x' ? 'z' : 'x', seg = d => d > 0 ? n.line : n.line - 1;
        const opts = [];
        if (roadOk(n.axis, n.line, n.dir > 0 ? k : k - 1)) opts.push(['go', 1]);
        if (roadOk(other, k, seg(n.side))) opts.push(['turn', .8]);
        if (roadOk(other, k, seg(-n.side))) opts.push(['cross', .2]);
        let r = this.rand() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0]?.[0];
        for (const o of opts) if ((r -= o[1]) <= 0) { pick = o[0]; break; }
        if (!pick) { n.t = c; n.dir *= -1; }
        else if (pick !== 'go') {
          const along = lineC(n.line) + SIDE * n.side, oldSide = n.side;
          n.axis = other; n.side = -n.dir; n.line = k; n.t = along;
          n.dir = pick === 'turn' ? oldSide : -oldSide;
        }
        break;
      }
    }
    if (n.t < lineC(0)) { n.t = lineC(0); n.dir = 1; }
    if (n.t > lineC(N)) { n.t = lineC(N); n.dir = -1; }
    // personal space: someone right in front (you or another walker) → step aside and ease off
    const fx = Math.sin(n.heading), fz = Math.cos(n.heading);
    let side = 0, slow = 1;
    const check = (x, z, r) => {
      const ox = x - n.x, oz = z - n.z, a = ox * fx + oz * fz;
      if (a <= 0 || a > 2.4) return;
      const lat = ox * -fz + oz * fx;                   // > 0: on their right
      if (Math.abs(lat) > r) return;
      side = lat > 0 ? -1 : 1;
      if (n.dodgeSide && Math.abs(lat) < .35) side = n.dodgeSide;   // head-on: stick to the side already chosen
      slow = Math.min(slow, a < 1 ? .45 : .75);
    };
    check(this.player.position.x, this.player.position.z, .9);
    for (const o of this.list) if (o !== n && o.state !== 'off' && Math.abs(o.x - n.x) < 3 && Math.abs(o.z - n.z) < 3) check(o.x, o.z, .65);
    // once someone has picked a side to step to, they keep it for a moment: when you shoot past,
    // you go from their left to their right within a few frames, and they used to hop back and forth
    n.dodgeLock = Math.max(0, (n.dodgeLock || 0) - dt);
    if (side && n.dodgeSide && side !== n.dodgeSide && n.dodgeLock > 0) side = n.dodgeSide;
    if (side) { if (side !== n.dodgeSide) n.dodgeLock = .9; n.dodgeSide = side; n.dodgeHold = 0; } else if ((n.dodgeHold = (n.dodgeHold || 0) + dt) > .8) n.dodgeSide = 0;
    n.dodge = (n.dodge || 0) + (side * .9 - (n.dodge || 0)) * Math.min(1, dt * 3);
    // steer toward a point a little ahead on the lane and always walk where you face:
    // corners become a short curve, and someone pushed off the lane walks back naturally
    const look = .9, [lx, lz] = this.lanePos({ ...n, t: n.t + n.dir * look });
    const px = n.axis === 'x' ? 0 : n.dir, pz = n.axis === 'x' ? -n.dir : 0;   // left of the lane direction
    const tx = lx - px * n.dodge, tz = lz - pz * n.dodge;                       // dodge < 0: step to the left
    const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
    if (d > .01) {
      this.turnTo(n, Math.atan2(dx, dz), dt * 7);
      const v = n.speed * slow * Math.min(1.6, Math.max(.6, d / look));          // keep pace with the lane point
      n.x += Math.sin(n.heading) * v * dt; n.z += Math.cos(n.heading) * v * dt;
    }
    return n.speed * slow;
  }

  turnTo(n, h, k) {
    let d = h - n.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    n.heading += d * Math.min(1, k);
  }

  // move freely (fleeing, backing off) with world collision, sliding along walls instead of grinding
  moveAway(n, from, speed, dt) {
    const dx = n.x - from.x, dz = n.z - from.z;
    this.turnTo(n, Math.atan2(dx, dz), dt * 5);
    const p = slideMove(this.world, n.x, n.z, n.heading, speed * dt, .35, n, dt);
    this.faceMove(n, p, dt);
    n.x = p.x; n.z = p.z;
  }
  // when a wall turned the step aside, look where you actually go
  faceMove(n, p, dt) {
    const mx = p.x - n.x, mz = p.z - n.z;
    if (n.slideT > 0 && mx * mx + mz * mz > 1e-6) this.turnTo(n, Math.atan2(mx, mz), dt * 6);
  }

  canSee(n) {
    const p = this.player.position, dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz);
    if (d > SEE * this.visMul) return false;
    if (d > 3 && n.state === 'walk') {
      let a = Math.atan2(dx, dz) - n.heading; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) > FOV) return false;
    }
    return this.world.los(n.x, 1.6, n.z, p.x, p.y + (this.player.bike ? 1.4 : 1.1), p.z);
  }

  nearestBoa(n) {
    let best = null, bd = BOA_NEAR;
    for (const b of this.police.boas) {
      if (b.state === 'down' || b.dead) continue;
      const d = Math.hypot(b.x - n.x, b.z - n.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  // the meter is full: tell the nearest BOA, or phone it in
  snitch(n, sev) {
    n.sev = Math.max(n.sev, sev);
    const boa = this.nearestBoa(n);
    if (boa) {
      n.state = 'point'; n.timer = 3; this.shout(n, 'point');
      this.police.tipOff(boa, this.player.position, n.sev);
      this.hud.toast('Een getuige wijst je aan bij de BOA!');
    } else if (n.state !== 'call') {
      n.state = 'call'; n.call = 0; this.shout(n, 'call');
      this.hud.toast('Een getuige pakt de telefoon…');
      this.world.audio?.play('phone', n.x, n.z);
    }
  }

  // stab/shot: everyone who saw it snitches at once, the rest run
  violence(pos, kind) {
    const R = kind === 'shot' ? 70 : 20;
    for (const n of this.list) {
      if (n.state === 'down' || n.state === 'off') continue;
      const d = Math.hypot(n.x - pos.x, n.z - pos.z);
      if (d > R) continue;
      const saw = d < SEE * 1.5 && this.world.los(n.x, 1.6, n.z, pos.x, (pos.y || 0) + 1.1, pos.z);
      if (saw) this.snitch(n, 2);
      else if (n.state !== 'call') { n.state = 'flee'; n.timer = 0; if (d < 25) this.shout(n, 'scream'); }
    }
  }

  // ---------- filming (social.js) ----------
  // someone noticed you: phone out and film (a FILM chance, more in town), or just stare (witness)
  notice(n, back, kind) {
    const busy = this.list.reduce((k, o) => k + (o.state === 'film'), 0);
    if (n.act !== 'jog' && !(n.filmCool > 0) && busy < 6 && this.rand() < (FILM[n.district] ?? .4)) this.film(n, back, kind);
    else { n.state = 'witness'; n.meter = .05; n.back = back; this.shout(n, 'witness'); }
  }
  film(n, back, kind) {
    Object.assign(n, { state: 'film', back, upload: 0, lost: 0, kind, pause: 0 });
    if (this.rand() < .5) this.shout(n, 'film');
  }
  // something you did that people film even without a crime meter: a crash, a smoking wreck,
  // speeding past people on the pavement, chasing a filmer off. Everyone around who sees it may film.
  spectacle(pos, kind, R = FILM_R, skip) {
    for (const n of this.list) {
      if (n === skip || !['walk', 'loiter', 'argue'].includes(n.state) || n.act === 'jog' || n.filmCool > 0) continue;
      const d = Math.hypot(n.x - pos.x, n.z - pos.z);
      if (d > R || !n.w.root.visible) continue;
      if (!this.world.los(n.x, 1.6, n.z, pos.x, 1.1, pos.z)) continue;
      if (this.rand() < (FILM[n.district] ?? .4) * 1.2) { if (n.partner) this.endArgue(n); this.film(n, n.state === 'loiter' ? 'loiter' : 'walk', kind); }
    }
  }
  // driving fast close past people (main.js calls this while you drive): they jump aside and film
  nearMiss(pos, speed) {
    if ((this.missT -= 1 / 60) > 0 || speed < 8) return;
    for (const n of this.list) {
      if (n.state === 'off' || n.state === 'down' || n.state === 'flee') continue;
      if (Math.abs(n.x - pos.x) > 3 || Math.abs(n.z - pos.z) > 3 || Math.hypot(n.x - pos.x, n.z - pos.z) > 2.8) continue;
      this.missT = 4;
      n.state = 'flee'; n.timer = 3; this.shoutLine(n, STARTLE);
      this.spectacle(pos, 'reckless', 30, n);
      return;
    }
  }
  // the clip is online: the feed shows it, and with a few clips in this district the BOA's know you
  posted(n) {
    n.filmCool = 50;
    const d = n.district || 'stad', v = this.social.post(n.kind || 'weapon', d);
    this.onClip?.(this.social.last);
    if (v >= 2 && this.rand() < Math.min(.9, (v - 1) * .35)) {
      this.police.report(this.player.position, 1);
      this.hud.toast(`${v} clips van jou online · de BOA's herkennen je van de video's`);
    }
  }

  // carjacking (cars.js): the driver lands on the pavement, stumbles, runs off and calls the BOA's;
  // whoever is around films it
  ejected(pos, heading) {
    const n = this.list.find(c => c.crowd && c.state === 'off');
    if (n) {
      Object.assign(n, { x: pos.x, z: pos.z, state: 'flee', timer: -.9, mustCall: true, meter: 0, call: 0, sev: 1, poi: null, partner: null, robbed: true });
      n.heading = heading; n.district = districtAt(pos.x, pos.z) || 'stad';
      this.shoutLine(n, ['Mijn auto! Hij pakt mijn auto!', 'Hé! Dat is mijn auto!', 'Help! Ik word uit mijn auto getrokken!']);
    }
    this.spectacle(pos, 'jack', 32, n);
    return n;
  }

  // ---------- arguments ----------
  // now and then two people out of sight start a row on the pavement; you come across them later
  arguments(dt, camPos) {
    if ((this.argueT -= dt) > 0 || this.alt) return;
    this.argueT = 18 + this.rand() * 20;
    if (this.list.filter(n => n.state === 'argue').length >= 4) return;
    const a = this.list.find(n => n.state === 'walk' && !n.crowd && !n.act && !n.partner && (() => { const f = Math.hypot(n.x - camPos.x, n.z - camPos.z); return f > HIDE && f < 150; })());
    const b = a && this.list.find(n => n.crowd && n.state === 'off');
    if (!b) return;
    b.x = a.x + Math.sin(a.heading) * 1.3; b.z = a.z + Math.cos(a.heading) * 1.3;
    b.district = a.district;
    for (const [m, o] of [[a, b], [b, a]]) Object.assign(m, { state: 'argue', partner: o, timer: 35 + this.rand() * 30, pause: 0, poi: null });
  }
  endArgue(n) {
    const o = n.partner;
    for (const m of [n, o]) if (m) {
      m.partner = null;
      if (m.state === 'argue') { m.state = 'walk'; if (m.crowd) { this.joinLane(m); m.ttl = 20 + this.rand() * 20; } }
    }
  }
  shoutLine(n, L) {
    const a = this.world.audio; if (!a || (n.shoutT || 0) > performance.now()) return;
    n.shoutT = performance.now() + 4000;
    const v = this.voiceOf(n), d = Math.hypot(n.x - this.player.position.x, n.z - this.player.position.z);
    if (!a.say(this.pick(L), { pitch: v.pitch * 1.08, rate: v.rate * 1.12, vol: 1 - d / 30, voice: v.id, urgent: true })) a.babble(n.x, n.z, v.pitch * 1.15, 6);
  }

  // G: scare off the nearest witness (works better with a weapon in hand); someone filming you
  // can be chased off from further away, but whoever else sees that films it in turn
  intimidate(armed) {
    const p = this.player.position;
    let best = null, bd = 4;
    for (const n of this.list) {
      if (n.state === 'down' || n.state === 'off') continue;
      const d = Math.hypot(n.x - p.x, n.z - p.z) * (n.state === 'film' ? .5 : 1);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best) { this.hud.toast('Niemand in de buurt'); return; }
    if (best.state === 'film') {
      best.state = 'flee'; best.timer = 0; best.upload = 0; best.filmCool = 60;
      this.hud.toast('"Oké, oké! Ik stop al!" · de clip is niet geüpload');
      this.spectacle(p, 'threat', 22, best);
      return;
    }
    if (armed || this.rand() < .6) {
      const wasCalling = best.state === 'call';
      best.state = 'flee'; best.timer = 0; best.meter = 0; best.call = 0;
      this.hud.toast(wasCalling ? 'Melding afgebroken: de getuige rent weg' : 'Wegwezen jij!');
    } else {
      this.hud.toast('"Ik bel gewoon hoor!"');
      this.snitch(best, 1);
    }
  }

  // G with a knife or pistol in hand: hold someone up. They raise their hands; stay close (knife)
  // or keep them covered (pistol) until they hand over their wallet. Then they run and call the BOAs.
  rob(weapon) {
    const p = this.player.position, h = this.player.heading, R = weapon === 'gun' ? ROB_GUN : ROB_KNIFE;
    let best = null, bd = R;
    for (const n of this.list) {
      if (['down', 'off', 'flee', 'robbed', 'leave', 'enter'].includes(n.state)) continue;
      const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - h; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (d < bd && (d < 3 || Math.abs(a) < 1.2)) { bd = d; best = n; }
    }
    if (!best) { this.hud.toast(weapon === 'gun' ? 'Richt op iemand die dichtbij staat' : 'Loop dichter naar iemand toe'); return; }
    // someone already on the phone or pointing at you: scare them off instead (a witness who is
    // only staring at your weapon can be held up: that is who you are pointing it at)
    if (best.state === 'call' || best.state === 'point') return this.intimidate(true);
    if (best.state === 'witness') best.state = best.back || 'walk';
    if (best.robbed) { this.hud.toast('"Ik heb niks meer! Je hebt alles al!"'); best.state = 'flee'; best.timer = 0; return; }
    if (this.rand() < (weapon === 'gun' ? .04 : .14)) {                // not everyone is scared
      this.hud.toast(weapon === 'gun' ? '"Je durft niet te schieten!"' : '"Met dat mesje? Rot op, ik bel de BOA\'s!"');
      this.snitch(best, 1);
      return;
    }
    Object.assign(best, { state: 'robbed', robT: 0, robW: weapon, meter: 0, call: 0, pause: 0, back: best.state === 'loiter' ? 'loiter' : 'walk' });
    this.shout(best, 'robbed');
    this.hud.toast(weapon === 'gun' ? '"Niet schieten! Rustig, rustig…"' : '"Oké, oké! Doe dat mes weg…"');
  }
  get robbing() { return this.list.some(n => n.state === 'robbed'); }
  loot(n) {
    if (this.rand() < .1) return 0;                                       // an empty wallet
    return Math.round((10 + this.rand() * 45) * (n.wealth || 1) * (n.robW === 'gun' ? 1.25 : 1));
  }

  knockDown(n) {
    n.state = 'down'; n.timer = 0; n.call = 0; n.meter = 0;
    this.world.audio?.play('thud', n.x, n.z);
  }

  targets() { return this.list.filter(n => n.state !== 'down' && n.state !== 'off'); }

  // ---------- talking ----------
  // Every second or two someone near you says something: mostly babble (you hear voices, not
  // words), now and then a real Dutch line when they are close enough to understand. What they
  // say depends on the district, the hour and the weather; witnesses, victims and callers shout.
  voiceOf(n) { return n.voice ||= { pitch: this.rand() < .5 ? .7 + this.rand() * .3 : 1.05 + this.rand() * .45, rate: .92 + this.rand() * .2, id: Math.floor(this.rand() * 8) }; }
  shout(n, kind) {
    const a = this.world.audio; if (!a || (n.shoutT || 0) > performance.now()) return;
    const L = SHOUT[kind]; if (!L) return;
    n.shoutT = performance.now() + 4000;
    const v = this.voiceOf(n), d = Math.hypot(n.x - this.player.position.x, n.z - this.player.position.z);
    if (!a.say(this.pick(L), { pitch: v.pitch * 1.08, rate: v.rate * 1.12, vol: 1 - d / 30, voice: v.id, urgent: true })) a.babble(n.x, n.z, v.pitch * 1.15, 6);
  }
  chat(dt, camPos) {
    const a = this.world.audio; if (!a) return;
    const p = this.player.position;
    this.sayT = (this.sayT ?? 4) - dt;
    if ((this.chatT = (this.chatT ?? 1) - dt) > 0) return;
    let near = 0;
    const cand = [];
    for (const n of this.list) {
      if (n.state === 'off' || n.state === 'down' || n.state === 'flee' || n.state === 'call' || n.state === 'film') continue;
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      if (d < 22) { near++; cand.push([n, d]); }
    }
    a.street(near / 9 * (1 - .35 * (this.night || 0)));
    this.chatT = (near > 6 ? .9 : 1.8) + this.rand() * 2.2;
    // the odd brommer, dog or laugh further off
    const r = this.rand();
    if (r < .06) { const ang = this.rand() * 6.28; a.play('scooter', p.x + Math.cos(ang) * 45, p.z + Math.sin(ang) * 45); }
    else if (r < .09 && !this.night) { const ang = this.rand() * 6.28; a.play('dog', p.x + Math.cos(ang) * 30, p.z + Math.sin(ang) * 30); }
    if (!cand.length) return;
    const [n, d] = cand[Math.floor(this.rand() * cand.length)], v = this.voiceOf(n);
    if (d < 9 && this.sayT <= 0 && this.rand() < .55) {
      const lines = n.state === 'argue' ? ARGUE : d < 2.6 ? CHAT.close : [...CHAT.any, ...(CHAT[n.district] || []), ...((this.rain || 0) > .5 ? CHAT.rain : []), ...((this.night || 0) > .5 ? CHAT.night : [])];
      if (a.say(this.pick(lines), { pitch: v.pitch, rate: v.rate, vol: 1 - d / 12, voice: v.id })) { this.sayT = 6 + this.rand() * 8; return; }
    }
    if (this.rand() < .12) a.babble(n.x, n.z, v.pitch, 7, true);       // somebody laughs
    else a.babble(n.x, n.z, v.pitch);
  }

  update(dt, camPos, crime, camera) {
    const p = this.player.position;
    this.visionT -= dt;
    const look = this.visionT <= 0;
    if (look) this.visionT = .1;
    const rate = crime.act ? .7 : crime.armed ? .9 : 0;
    const kind = this.robbing ? 'rob' : crime.act ? 'bike' : 'weapon';
    this.jamT = Math.max(0, this.jamT - dt);                 // Josh's Kraai jams the local signal: no uploads
    this.social.update(dt);
    this.arguments(dt, camPos);

    for (const n of this.list) {
      const far = Math.hypot(n.x - camPos.x, n.z - camPos.z);
      if (n.filmCool > 0) n.filmCool -= dt;
      // fewer people on the street at night and in the rain: switch walkers on/off out of sight
      if (n.state === 'off') {
        if (!n.crowd && (n.rank ?? 0) < this.activeFrac) this.respawn(n, camPos);
        else { n.w.root.visible = false; continue; }
      } else if (!n.crowd && n.state === 'walk' && far > HIDE && (n.rank ?? 0) >= this.activeFrac) {
        n.state = 'off'; n.w.root.visible = false; continue;
      }
      if (look && n.state !== 'down' && n.state !== 'flee') n.sees = far < 90 && this.canSee(n);
      let speed = 0, mode = 'walk';
      switch (n.state) {
        case 'walk':
          if (n.sees && rate > 0) { this.notice(n, 'walk', kind); break; }
          speed = this.walkLane(n, dt);
          if (!speed) mode = 'idle';
          if (n.act === 'jog' && speed) mode = 'run';
          if (n.act === 'phone') {                        // texting while walking, now and then a call at the ear
            if ((n.earT -= dt) <= 0) { n.ear = !n.ear; n.earT = n.ear ? 6 + this.rand() * 8 : 8 + this.rand() * 14; }
            mode = n.ear ? 'call' : 'text';
          }
          if (n.crowd && (n.ttl -= dt) < 0 && far > HIDE) { n.state = 'off'; n.w.root.visible = false; continue; }
          break;
        case 'argue': {                                  // a row on the pavement: face each other, gesture
          const o = n.partner;
          if (!o || o.state !== 'argue' || (n.timer -= dt) <= 0) { this.endArgue(n); break; }
          mode = 'argue';
          this.turnTo(n, Math.atan2(o.x - n.x, o.z - n.z), dt * 4);
          if (Math.hypot(o.x - n.x, o.z - n.z) > 1.5) { speed = .8; this.moveTo(n, o.x, o.z, .8, dt); mode = 'walk'; }
          // you come flying past (or are standing right there with a weapon): they turn on you
          const dp = Math.hypot(p.x - n.x, p.z - n.z), drv = this.cars?.driving ? this.cars : null;
          if (dp < 6 && ((drv && Math.abs(drv.speed) > 5) || crime.armed)) {
            this.shoutLine(n, STARTLE);
            for (const m of [n, o]) { m.partner = null; m.state = 'witness'; m.meter = .35; m.back = 'walk'; if (m.crowd) m.ttl = 20; }
          }
          break;
        }
        case 'film': {                                   // phone up at you; the upload bar fills while they can see you
          mode = 'film';
          const dp = Math.hypot(p.x - n.x, p.z - n.z);
          this.turnTo(n, Math.atan2(p.x - n.x, p.z - n.z), dt * 5);
          if (dp < 6) { this.moveAway(n, p, 1.2, dt); this.turnTo(n, Math.atan2(p.x - n.x, p.z - n.z), 1); }   // keep a safe distance
          if (n.sees) { n.lost = 0; if (this.jamT <= 0) n.upload += dt / UPLOAD; }
          else if ((n.lost += dt) > 2.5) { n.state = n.back || 'walk'; n.upload = 0; if (n.state === 'walk' && n.crowd) this.joinLane(n); break; }   // you got away
          if (n.upload >= 1) { n.upload = 0; this.posted(n); n.state = n.back || 'walk'; if (n.state === 'walk' && n.crowd) this.joinLane(n); }
          break;
        }
        case 'loiter':                                   // hanging around a landmark: wander, stop, chat
          if (n.sees && rate > 0) { this.notice(n, 'loiter', kind); break; }
          if ((n.timer -= dt) <= 0) { n.state = 'leave'; n.goal = this.pick(n.exits); break; }
          if (n.pause > 0) { n.pause -= dt; mode = 'idle'; break; }
          if (!n.goal || this.moveTo(n, n.goal.x, n.goal.z, .9, dt) < .6) {
            n.goal = this.spotIn(n.area); n.pause = 1.5 + this.rand() * 5;
          }
          speed = .9;
          break;
        case 'leave':                                    // walk out to the pavement, then join the street
          speed = 1.25;
          if (this.moveTo(n, n.goal.x, n.goal.z, speed, dt) < 1.2) { this.joinLane(n); n.state = 'walk'; n.ttl = 25 + this.rand() * 30; }
          break;
        case 'enter':                                    // walk in through a door and disappear inside
          speed = 1.3;
          if (this.moveTo(n, n.goal.x, n.goal.z, speed, dt) < .9) { n.state = 'off'; n.w.root.visible = false; continue; }
          break;
        case 'nosy':                                     // story: walks up to the job, stares, then calls it in
          if (!n.arrived && this.moveTo(n, n.goal.x, n.goal.z, 1.25, dt) < 1.4) n.arrived = true;
          if (!n.arrived) { speed = 1.25; break; }
          mode = 'idle';
          this.turnTo(n, Math.atan2(n.watch.x - n.x, n.watch.z - n.z), dt * 4);
          n.meter += dt / n.patience;
          if (n.meter >= 1) { n.meter = 0; this.snitch(n, 1); }
          break;
        case 'robbed': {                                 // hands up, facing you, wallet coming
          mode = 'hands';
          this.turnTo(n, Math.atan2(p.x - n.x, p.z - n.z), dt * 6);
          const d = Math.hypot(p.x - n.x, p.z - n.z), R = (n.robW === 'gun' ? ROB_GUN : ROB_KNIFE) * 1.4;
          if (!crime.armed || d > R) {                   // weapon away or you walked off: they run
            n.state = 'flee'; n.timer = 0; n.mustCall = true;
            this.hud.toast('Je slachtoffer rent weg…');
            break;
          }
          n.robT += dt;
          if (n.robT >= ROB_TIME[n.robW]) {
            const loot = this.loot(n);
            n.robbed = true; n.state = 'flee'; n.timer = 0; n.mustCall = true;
            this.onLoot?.(loot);
            this.hud.toast(loot ? `"Hier, pak maar alles!" · +€ ${loot}` : '"Ik heb echt niks, kijk dan!" · lege portemonnee');
            this.world.audio?.play(loot ? 'cash' : 'miss', n.x, n.z);
          }
          break;
        }
        case 'witness':
          mode = 'idle';
          this.turnTo(n, Math.atan2(p.x - n.x, p.z - n.z), dt * 5);
          n.meter += n.sees && rate > 0 ? dt * rate : -dt * .35;
          if (n.meter >= 1) this.snitch(n, 1);
          else if (n.meter <= 0) { n.state = n.back || 'walk'; n.meter = 0; if (n.state === 'walk' && n.crowd) this.joinLane(n); }
          break;
        case 'point':
          mode = 'point';
          this.turnTo(n, Math.atan2(p.x - n.x, p.z - n.z), dt * 6);
          if ((n.timer -= dt) <= 0) { n.state = 'flee'; n.timer = 0; }
          break;
        case 'call':
          mode = 'call';
          n.call += dt / (CALL_TIME * (CALL_X[districtAt(n.x, n.z)] || 1)) * (1 + .3 * this.social.level(n.district));   // known from the clips: they call faster
          this.moveAway(n, p, n.sev > 1 ? 3 : 1.1, dt);
          speed = n.sev > 1 ? 3 : 1.1;
          if (n.call >= 1) {
            this.police.report(p, n.sev);
            this.hud.toast(n.sev > 1 ? "Melding: geweld! BOA's en politie onderweg" : "Een getuige heeft je gemeld bij de BOA's");
            n.state = 'flee'; n.timer = 0; n.call = 0;
          }
          break;
        case 'flee':
          if (n.timer < 0) { n.timer += dt; mode = 'down'; break; }   // pulled out of the car: on the ground for a moment
          mode = 'run'; speed = 5.2;
          this.moveAway(n, p, speed, dt);
          n.timer += dt;
          // a robbery victim gets a few streets away, then calls the BOAs
          if (n.mustCall && n.timer > 2.5) { n.mustCall = false; n.state = 'call'; n.call = 0; n.sev = 1; this.hud.toast('Je slachtoffer belt de BOA\'s…'); this.world.audio?.play('phone', n.x, n.z); break; }
          if (n.timer > 6 && far > HIDE) this.respawn(n, camPos);
          break;
        case 'down':
          mode = 'down';
          n.timer += dt;
          if (n.timer > 30 && far > HIDE) this.respawn(n, camPos);
          break;
      }
      // render: smoothed position and heading; the stride blends in and out instead of popping
      const vis = far < VIS;
      n.w.root.visible = vis;
      if (!vis) { snap(n.w.root); continue; }
      n.phase += dt * Math.max(speed, .01) * 2.6;
      show(n.w.root, n.x, n.z, n.heading, dt);
      n.w.root.position.y = 0;
      n.amt = ease(n.amt ?? 0, speed > 0 ? Math.min(1, speed / 1.3) : 0, 8, dt);
      if (far < 60 || mode === 'down' || (this.frameN & 1) === (n.rank * 97 & 1)) poseWalker(n.w, n.phase, n.amt, mode);
    }
    // the dogs follow their owner (and vanish with them); when the owner runs, the dog runs along
    const t = performance.now() / 1000;
    for (const n of this.list) {
      const d = n.dog; if (!d) continue;
      const on = n.w.root.visible && n.state !== 'off' && n.state !== 'down';
      d.root.visible = on; d.lead.visible = on;
      if (on) updateDog(d, n, dt, n.state !== 'walk' || n.pause <= 0, t);
      else { d.x = n.x; d.z = n.z; }
    }
    this.frameN = (this.frameN || 0) + 1;
    this.chat(dt, camPos);
    this.drawIcons(camera);
  }

  respawn(n, camPos) {
    if (n.crowd) { n.state = 'off'; n.w.root.visible = false; n.meter = 0; n.call = 0; n.mustCall = false; n.robbed = false; n.partner = null; n.upload = 0; return; }
    Object.assign(n, this.lane(n.district, camPos), { state: 'walk', meter: 0, call: 0, sev: 1, timer: 0, mustCall: false, robbed: false, partner: null, upload: 0 });
    [n.x, n.z] = this.lanePos(n);
  }

  // ---------- crowds at landmarks (driven by citylife.js) ----------
  // Bring up to `count` people from the pool to a POI. mode 'loiter': appear at `from` points and hang
  // around in `area` for `dur` seconds, then leave via `exits`. mode 'enter': walk from the exits to a door.
  gather(poi, count, mode, dur = [20, 40]) {
    if (this.alt) return 0;                            // the city's landmarks are not on this map
    let k = 0;
    for (const n of this.list) {
      if (k >= count) break;
      if (!n.crowd || n.state !== 'off') continue;
      // doors: people come out of the building; otherwise they walk in from the street exit furthest from you
      const far = [...poi.exits].sort((a, b) => Math.hypot(b.x - this.player.position.x, b.z - this.player.position.z) - Math.hypot(a.x - this.player.position.x, a.z - this.player.position.z))[0];
      const from = mode === 'loiter' && poi.doors ? this.pick(poi.doors) : far;
      n.x = from.x + (this.rand() - .5) * 2.4; n.z = from.z + (this.rand() - .5) * 2.4;
      Object.assign(n, { state: mode, area: poi.area, exits: poi.exits, timer: dur[0] + this.rand() * (dur[1] - dur[0]),
        goal: mode === 'enter' ? this.pick(poi.doors) : this.spotIn(poi.area), pause: this.rand() * 2, meter: 0, call: 0, sev: 1, poi: poi.id, ttl: 40 });
      n.heading = this.rand() * Math.PI * 2;
      k++;
    }
    return k;
  }
  crowdAt(id) { return this.list.filter(n => n.poi === id && (n.state === 'loiter' || n.state === 'witness')).length; }
  // story: a passer-by from the pool walks from `from` to `goal`, then watches `watch` for `patience` s and snitches
  nosy(from, goal, watch, patience = 6) {
    const n = this.list.find(c => c.crowd && c.state === 'off'); if (!n) return null;
    Object.assign(n, { x: from.x, z: from.z, state: 'nosy', goal, watch, patience, arrived: false, meter: 0, call: 0, sev: 1, poi: null, timer: 0 });
    n.heading = Math.atan2(goal.x - from.x, goal.z - from.z);
    return n;
  }
  // Mylo's street magic: everyone watching or calling near pos forgets it and wanders off
  scatter(pos, r) {
    let k = 0;
    for (const n of this.list) {
      if (!['witness', 'call', 'point', 'nosy'].includes(n.state) || Math.hypot(n.x - pos.x, n.z - pos.z) > r) continue;
      n.state = 'flee'; n.timer = 0; n.meter = 0; n.call = 0; k++;
    }
    return k;
  }
  // how many people stand within r of a point (the player can blend in)
  countNear(pos, r) {
    let c = 0;
    for (const n of this.list) if ((n.state === 'loiter' || n.state === 'walk') && Math.abs(n.x - pos.x) < r && Math.abs(n.z - pos.z) < r && Math.hypot(n.x - pos.x, n.z - pos.z) < r) c++;
    return c;
  }
  spotIn(a) {
    for (let i = 0; i < 12; i++) {
      const x = a.minX + this.rand() * (a.maxX - a.minX), z = a.minZ + this.rand() * (a.maxZ - a.minZ);
      if (!this.world.blocked(x, .5, z)) return { x, z };
    }
    return { x: (a.minX + a.maxX) / 2, z: (a.minZ + a.maxZ) / 2 };
  }
  moveTo(n, tx, tz, speed, dt) {
    const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
    if (d < .05) return 0;
    this.turnTo(n, Math.atan2(dx, dz), dt * 5);
    const p = slideMove(this.world, n.x, n.z, n.heading, Math.min(speed * dt, d), .32, n, dt);
    this.faceMove(n, p, dt);
    // stuck for a while (goal behind a wall): give up on this goal, the caller picks a new one
    n.stuckT = Math.hypot(p.x - n.x, p.z - n.z) < speed * dt * .2 ? (n.stuckT || 0) + dt : 0;
    n.x = p.x; n.z = p.z;
    return n.stuckT > 1.5 ? (n.stuckT = 0, .01) : d;
  }
  // step onto the nearest pavement lane and carry on as a normal walker
  joinLane(n) {
    if (this.alt) {
      const A = nearestNode(this.alt, n.x, n.z);
      Object.assign(n, { gA: A, gB: A.nb[Math.floor(this.rand() * A.nb.length)], side: this.rand() < .5 ? -1 : 1, poi: null });
      n.gC = nextNode(n.gB, n.gA, this.rand, n); n.spin = 0;
      return;
    }
    let best = null, bd = 1e9;
    for (let line = 0; line <= N; line++) for (const side of [-1, 1]) {
      const c = lineC(line) + SIDE * side;
      const tx = Math.max(lineC(0), Math.min(lineC(N), n.x)), tz = Math.max(lineC(0), Math.min(lineC(N), n.z));
      if (Math.abs(n.z - c) < bd && roadOk('x', line, segOf(tx))) { bd = Math.abs(n.z - c); best = { axis: 'x', line, side, t: tx }; }
      if (Math.abs(n.x - c) < bd && roadOk('z', line, segOf(tz))) { bd = Math.abs(n.x - c); best = { axis: 'z', line, side, t: tz }; }
    }
    if (!best) best = this.lane(n.district);
    Object.assign(n, best, { dir: this.rand() < .5 ? -1 : 1, poi: null });
  }

  // DOM icons above witnesses: 👁 meter, 📞 call progress, 👉 pointing
  drawIcons(camera) {
    const busy = this.list.filter(n => (n.state === 'witness' || n.state === 'film' || n.state === 'call' || n.state === 'point' || n.state === 'robbed' || (n.state === 'nosy' && n.arrived)) && n.w.root.visible);
    const v = new THREE.Vector3();
    this.icons.forEach((el, i) => {
      const n = busy[i];
      if (!n) { el.style.display = 'none'; return; }
      v.set(n.x, 2.25, n.z).project(camera);
      if (v.z > 1) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px';
      el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
      const f = n.state === 'call' ? n.call : n.state === 'film' ? n.upload : n.state === 'robbed' ? n.robT / ROB_TIME[n.robW] : n.state === 'witness' || n.state === 'nosy' ? n.meter : 1;
      el.className = 'snitch ' + (n.state === 'nosy' ? 'witness' : n.state === 'robbed' ? 'robbed' : n.state);
      el.style.setProperty('--p', (f * 100).toFixed(0));
      el.querySelector('b').textContent = n.state === 'film' ? (this.jamT > 0 ? '📵' : '📱') : n.state === 'call' ? '📞' : n.state === 'point' ? '👉' : n.state === 'robbed' ? '💶' : '👁';
    });
  }
}
