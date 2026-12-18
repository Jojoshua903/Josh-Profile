import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeHuman } from './humans.js';
import { makeCar } from './models/car.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

// Automated intro: camera splines (CatmullRomCurve3) through four shots,
// ending with the camera sinking in behind the player in the real city.
export class Intro {
  constructor(mainScene, mainCamera, audio, finalView) {
    Object.assign(this, { mainScene, mainCamera, audio, finalView });
    this.cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .5, 1400);
    this.active = false; this.t = 0; this.shot = -1;
    this.caption = document.getElementById('caption');
    this.title = document.getElementById('title');
    this.fade = document.getElementById('fade');
    this.build();
    addEventListener('resize', () => { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); });
  }

  // ---------- the set ----------
  build() {
    const s = this.scene = new THREE.Scene();
    s.fog = new THREE.FogExp2('#e8a06a', .0028);
    s.background = new THREE.Color('#e8a06a');
    this.hemi = new THREE.HemisphereLight('#ffd6a8', '#5a4a3a', 1.2);
    this.sun = new THREE.DirectionalLight('#ffb070', 2);
    this.sun.position.set(-200, 60, -120);
    s.add(this.hemi, this.sun);
    const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, flatShading: true });

    // sea with gentle waves
    const seaGeo = new THREE.PlaneGeometry(1600, 1600, 70, 70).rotateX(-Math.PI / 2);
    this.sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#2c5f7c', roughness: .35, metalness: .1, flatShading: true }));
    this.seaBase = Float32Array.from(seaGeo.attributes.position.array);
    s.add(this.sea);

    // Tanger: terraced hillside of white houses above the harbour
    const land = std('#c2a77c');
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(80, 6 + k * 9, 420), land); m.position.set(-190 - k * 70, (6 + k * 9) / 2 - 1, 0); s.add(m); }
    const houses = [], cols = ['#f4f0e6', '#efe4cc', '#e8dcc2', '#f6f2ea', '#dfe6ea'];
    for (let i = 0; i < 700; i++) {
      const x = -160 - Math.random() * 400, z = (Math.random() - .5) * 380, k = Math.min(5, Math.floor((-160 - x) / 70));
      const w = 5 + Math.random() * 6, h = 4 + Math.random() * 7, d = 5 + Math.random() * 6;
      houses.push({ x, y: 6 + k * 9 - 1, z, w, h, d, c: cols[Math.floor(Math.random() * cols.length)] });
    }
    const towers = [[-260, 22, -40], [-330, 31, 70], [-420, 40, -10]];
    for (const [x, y, z] of towers) houses.push({ x, y, z, w: 4, h: 22, d: 4, c: '#efe4cc' }, { x, y: y + 22, z, w: 2.6, h: 4, d: 2.6, c: '#5f8f7a' });
    this.instBoxes(houses);

    // harbour: quay, cranes
    const quay = new THREE.Mesh(new THREE.BoxGeometry(30, 4, 200), std('#8a8279')); quay.position.set(-140, 1, 10); s.add(quay);
    for (const z of [-40, 60]) {
      const c = new THREE.Group(), m = std('#c0392b');
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2, 34, 2), m); leg.position.y = 17;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 40), m); arm.position.set(0, 34, 12);
      c.add(leg, arm); c.position.set(-140, 3, z); c.rotation.y = -.6; s.add(c);
    }

    // the ferry
    const f = this.ferry = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(70, 9, 14), std('#1f3550')); hull.position.y = 3;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(46, 9, 12), std('#f2f2ee')); deck.position.set(-6, 12, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 12.4), std('#f2f2ee')); bridge.position.set(8, 18, 0);
    const funnel = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 4), std('#c0392b')); funnel.position.set(-18, 19.5, 0);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(44, 1.2, 12.2), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); windows.position.set(-6, 13, 0);
    f.add(hull, deck, bridge, funnel, windows);
    f.position.set(-110, 0, 20); s.add(f);

    // the rock across the strait
    const rock = new THREE.Mesh(new THREE.ConeGeometry(90, 160, 7), std('#7d7a72')); rock.position.set(260, 60, -330); rock.scale.set(1.6, 1, .8); s.add(rock);
    const coast = new THREE.Mesh(new THREE.BoxGeometry(900, 20, 120), std('#9a8f75')); coast.position.set(300, 0, -420); s.add(coast);

    // night border crossing, far away from the harbour (hidden in fog)
    const B = this.border = new THREE.Group(); B.position.set(0, 0, 3000);
    const road = new THREE.Mesh(new THREE.BoxGeometry(14, .2, 600), std('#2b2e33')); B.add(road);
    const verge = new THREE.Mesh(new THREE.BoxGeometry(400, .1, 600), std('#3a4330')); verge.position.y = -.1; B.add(verge);
    const glow = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
    for (let z = -280; z < 300; z += 30) for (const x of [-9, 9]) {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(.3, 8, .3), std('#555')); pole.position.set(x, 4, z);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, .3, .6), glow); lamp.position.set(x * .85, 8, z);
      B.add(pole, lamp);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 16), std('#d9d6cf')); canopy.position.set(0, 7, 140); B.add(canopy);
    const booth = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 4), std('#e9e6df')); booth.position.set(-9, 1.6, 140); B.add(booth);
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.05, 1.2, 3), new THREE.MeshBasicMaterial({ color: '#bfe3ff' })); win.position.set(-9, 2.2, 140); B.add(win);
    const pivot = this.barrier = new THREE.Group(); pivot.position.set(-6.5, 1.1, 146);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(12, .25, .25), new THREE.MeshBasicMaterial({ color: '#e0533d' })); arm.position.x = 6; pivot.add(arm); B.add(pivot);
    const bus = this.bus = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 12), std('#e9e6df')); body.position.y = 1.9;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.65, .9, 10.5), new THREE.MeshBasicMaterial({ color: '#ffe8b0' })); strip.position.set(0, 2.5, -.4);
    const lights = new THREE.Mesh(new THREE.BoxGeometry(2.2, .3, .1), new THREE.MeshBasicMaterial({ color: '#ffffff' })); lights.position.set(0, 1, 6.05);
    bus.add(body, strip, lights); bus.position.set(2.5, 0, 0); B.add(bus);
    s.add(B);
    this.buildHighway();
  }

  // ---------- cold open: Binas on the A15 at night ----------
  // A long motorway far from the other sets; the car drives along +z, the world stays put.
  buildHighway() {
    const s = this.scene, H = this.hw = new THREE.Group(); H.position.set(4000, 0, -1200);
    const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
    const glow = c => new THREE.MeshBasicMaterial({ color: c });
    const L = 2600;
    const road = new THREE.Mesh(new THREE.BoxGeometry(22, .2, L), std('#1c1e22')); road.position.z = L / 2 - 200; H.add(road);
    const verge = new THREE.Mesh(new THREE.BoxGeometry(600, .1, L), std('#1a2018')); verge.position.set(0, -.15, L / 2 - 200); H.add(verge);
    // lane dashes, edge lines, guard rails, the central barrier
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(.18, .02, 4), glow('#d8d8d0'), 2 * Math.ceil(L / 12));
    const m = new THREE.Matrix4(); let k = 0;
    for (let z = -200; z < L - 200; z += 12) for (const x of [-3.6, 3.6]) dash.setMatrixAt(k++, m.makeTranslation(x, .11, z));
    dash.count = k; H.add(dash);
    for (const x of [-10.4, 10.4]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.18, .02, L), glow('#e8e8e0')); e.position.set(x, .11, L / 2 - 200); H.add(e); }
    for (const x of [-11.6, 11.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.12, .35, L), std('#9aa0a6')); r.position.set(x, .7, L / 2 - 200); H.add(r); }
    // street lights both sides every 40 m: pole, arm and a warm lamp
    const n = Math.ceil(L / 40) * 2;
    const poles = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 10, .2).translate(0, 5, 0), std('#5a6168'), n);
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, .18, .5), glow('#ffcf8a'), n);
    k = 0;
    for (let z = -200; z < L - 200; z += 40) for (const s2 of [-1, 1]) {
      poles.setMatrixAt(k, m.makeTranslation(s2 * 12.4, 0, z));
      lamps.setMatrixAt(k, m.makeTranslation(s2 * 11.4, 9.9, z)); k++;
    }
    H.add(poles, lamps);
    // an overhead gantry with the route sign
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
    const g = cv.getContext('2d');
    g.fillStyle = '#1f5f3a'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 144);
    g.fillStyle = '#c0392b'; g.fillRect(28, 34, 96, 56); g.fillStyle = '#fff'; g.font = '900 40px Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('A15', 76, 64); g.textAlign = 'left'; g.font = '800 44px Arial, sans-serif'; g.fillText('Rotterdam', 150, 56); g.font = '700 30px Arial, sans-serif'; g.fillText('Haven · Maasvlakte', 150, 108);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    for (const gz of [260, 900]) {
      const gantry = new THREE.Group(); gantry.position.z = gz;
      for (const x of [-12.6, 12.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.4, 7.5, .4).translate(0, 3.75, 0), std('#8a9298')); p.position.x = x; gantry.add(p); }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(25.6, .5, .5), std('#8a9298')); beam.position.y = 7.4; gantry.add(beam);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.8), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); board.position.set(-5, 6, -.3); board.rotation.y = Math.PI; gantry.add(board);
      H.add(gantry);
    }
    // the port on the horizon: cranes and lit windows far away
    const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), glow('#ffd98a'), 160);
    for (let i = 0; i < 160; i++) {
      const side = i % 2 ? 1 : -1, x = side * (60 + Math.random() * 220), z = Math.random() * L - 200, h = 4 + Math.random() * 30;
      city.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(2 + Math.random() * 4, h, 2 + Math.random() * 4)));
    }
    city.material.color.set('#3a3020'); H.add(city);
    const winTex = new THREE.InstancedMesh(new THREE.BoxGeometry(.6, .4, .1), glow('#ffd98a'), 600);
    for (let i = 0; i < 600; i++) { const side = i % 2 ? 1 : -1; winTex.setMatrixAt(i, m.makeTranslation(side * (55 + Math.random() * 230), 2 + Math.random() * 28, Math.random() * L - 200)); }
    H.add(winTex);
    for (let i = 0; i < 6; i++) {                                                     // port cranes with red aircraft lights
      const c = new THREE.Group(), z = 300 + i * 340, x = (i % 2 ? 1 : -1) * (140 + Math.random() * 60);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2, 40, 2).translate(0, 20, 0), std('#2a2c30')); c.add(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 50), std('#2a2c30')); arm.position.set(0, 40, 14); c.add(arm);
      const red = new THREE.Mesh(new THREE.SphereGeometry(.8, 8, 6), glow('#ff2a2a')); red.position.y = 42; c.add(red);
      c.position.set(x, 0, z); H.add(c);
    }
    // slower traffic to overtake: trucks and a few cars with red tail lights
    this.traffic = [];
    const mkTruck = (col) => {
      const t = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.2, 11).translate(0, 2.1, 0), std(col)); t.add(box);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.6, 2.2).translate(0, 1.8, 6.6), std('#e8e4da')); t.add(cab);
      for (const x of [-1, 1]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(.3, .25, .05), glow('#ff2a2a')); tl.position.set(x, .9, -5.55); t.add(tl); }
      return t;
    };
    const mkCar = (col) => {
      const m = makeCar(col); m.lights(true);
      return m.group;
    };
    for (const [lane, z, v, truck, col] of [[-7.2, 60, 22, true, '#2f6c8f'], [-7.2, 210, 23, true, '#e8e4da'], [0, 140, 30, false, '#8a8f94'], [-7.2, 380, 22, true, '#c0392b'], [0, 330, 31, false, '#3a0f14'], [0, 520, 29, false, '#e9ecef']]) {
      const t = truck ? mkTruck(col) : mkCar(col); t.position.set(lane, 0, z); H.add(t);
      this.traffic.push({ t, z0: z, v });
    }
    // the gangster's car: a black sedan with tinted glass, chrome, xenon headlights
    const car = this.car = new THREE.Group();
    const sedan = makeCar('#0b0c0e', { glassOpacity: .5 });         // tinted glass you can just see him through
    sedan.lights(true);
    sedan.group.scale.setScalar(1.06);
    car.add(sedan.group);
    this.wheels = sedan.wheels.map(w => w.spin);
    for (const x of [-.66, .66]) {                                                     // light beams on the road
      const beam = new THREE.Mesh(new THREE.ConeGeometry(3, 26, 16, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 13),
        new THREE.MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: .08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.set(x, .75, 2.5); beam.rotation.x = .05; car.add(beam);
    }
    // the man behind the wheel: Binas, heavy black coat, gold chains, cap
    const d = makeHuman({ skin: '#b07a52', hair: '#111', shirt: '#151515', sleeve: '#151515', pants: '#1c1c1c', shoes: '#111', hat: 'cap', capColor: '#111',
      extras: tp => tp.push([new THREE.TorusGeometry(.12, .014, 6, 18).rotateX(1.35).translate(0, .5, .05), '#e3b11c'], [new THREE.TorusGeometry(.1, .01, 6, 16).rotateX(1.3).translate(0, .45, .07), '#e3b11c']) });
    d.root.position.set(.42, .05, -.45); d.root.scale.setScalar(.92);                 // left-hand drive: driver on the +x side
    d.hips.position.y = .5;
    for (const l of d.legs) { l.hip.rotation.x = -1.45; l.knee.rotation.x = 1.3; }
    for (const a of d.arms) { a.shoulder.rotation.set(-1.1, 0, a.s * -.12); a.elbow.rotation.x = -.55; }
    d.torso.rotation.x = -.12;
    car.add(d.root); this.driver = d;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 6, 16), std('#222')); wheel.position.set(.42, 1.02, .28); wheel.rotation.x = -.5; car.add(wheel);
    this.steer = wheel;
    H.add(car);
    s.add(H);
  }

  instBoxes(list) {
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach((b, i) => { m.compose(V(b.x, b.y, b.z), q, V(b.w, b.h, b.d)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(b.c)); });
    this.scene.add(mesh);
  }

  // ---------- the shots ----------
  get shots() {
    const carAt = () => this.car.getWorldPosition(V(0, 0, 0));
    return this._shots || (this._shots = [
      // cold open: low beside the front wheel, along the driver's window, up and behind as he pulls away
      { id: 'road', dur: 9, text: 'Binas. A15, richting de haven. Hij wacht op niemand.', sky: '#0a0f1e', fog: .0042, sun: ['#9fb3d9', .35], hemi: ['#3a4a6a', .6], amb: { engine: 1.6, wind: .8, rumble: .7 },
        pos: new THREE.CatmullRomCurve3([V(2.6, .55, 7.5), V(3.4, 1.1, 1.2), V(2.9, 1.5, -2.5), V(1.2, 3.2, -10), V(0, 5.5, -19)]), anchor: carAt,
        look: u => carAt().add(V(.3, 1 - u * .2, 1.5 + u * 6)) },
      { id: 'tanger', dur: 8, text: 'Tanger. Een laatste blik op de haven.', sky: '#e8a06a', fog: .0028, sun: ['#ffb070', 2], hemi: ['#ffd6a8', 1.2], amb: { sea: 1 },
        pos: new THREE.CatmullRomCurve3([V(-20, 30, 170), V(-70, 20, 110), V(-95, 13, 70)]),
        look: t => V(-200 + t * 80, 18 - t * 8, -10 + t * 30) },
      { id: 'ferry', dur: 8, text: 'De overtocht. Aan de overkant ligt Europa.', sky: '#9a7a8a', fog: .0022, sun: ['#ff9a70', 1.2], hemi: ['#c9b0c8', 1], amb: { sea: 1, rumble: .5 },
        pos: new THREE.CatmullRomCurve3([V(-40, 9, 34), V(0, 16, 40), V(50, 30, -10)]), anchor: () => this.ferry.position,
        look: () => this.ferry.position.clone().add(V(10, 8, 0)) },
      { id: 'border', dur: 7, text: 'Weken onderweg. Grens na grens.', sky: '#0e1626', fog: .006, sun: ['#6a7ab0', .25], hemi: ['#3a4a6a', .5], amb: { engine: 1 },
        pos: new THREE.CatmullRomCurve3([V(16, 3.5, 3080), V(12, 3, 3125), V(10, 6, 3170)]),
        look: () => this.bus.getWorldPosition(V(0, 0, 0)).add(V(0, 2, 0)) },
    ]);
  }

  start() {
    this.active = true; this.t = 0; this.shot = -1; this.phase = 'logo';
    this.title.classList.remove('on');
    this.ferry.position.set(-110, 0, 20); this.bus.position.z = 0; this.barrier.rotation.z = 0;
    this.car.position.set(0, 0, 0); this.roadT = 0;
    // studio card first, on black
    this.studio = document.getElementById('studio');
    this.studio.classList.remove('out'); this.studio.classList.add('on');
    this.audio.setAmbience({});
    if (!this.music) this.audio.play('thud');
    // the intro song (Intro.mp3 from the game folder); if the title screen already
    // started it, it just keeps playing
    if (this.music) {
      clearInterval(this.fadeT);
      this.music.volume = Math.min(1, .9 * (this.audio.musicVol ?? 1));
      if (this.music.paused) { this.music.currentTime = 0; this.music.play().catch(() => {}); }
    }
  }

  // fade the song out over a couple of seconds, then stop it
  fadeMusic() {
    const m = this.music; if (!m || m.paused) return;
    clearInterval(this.fadeT);
    this.fadeT = setInterval(() => {
      m.volume = Math.max(0, m.volume - .04);
      if (m.volume <= 0) { m.pause(); clearInterval(this.fadeT); }
    }, 80);
  }

  setShot(i) {
    this.shot = i;
    const s = this.shots[i];
    this.scene.background.set(s.sky); this.scene.fog.color.set(s.sky); this.scene.fog.density = s.fog;
    this.sun.color.set(s.sun[0]); this.sun.intensity = s.sun[1];
    this.hemi.color.set(s.hemi[0]); this.hemi.intensity = s.hemi[1];
    this.audio.setAmbience(s.amb);
    if (s.id !== 'road') this.audio.wind?.(0);
    this.say(s.text);
  }

  say(text) {
    this.caption.classList.remove('on');
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => { this.caption.textContent = text; this.caption.classList.add('on'); }, 250);
  }

  flash(cb) {
    this.fade.classList.add('on');
    setTimeout(() => { cb(); this.fade.classList.remove('on'); }, 650);
  }

  skip() {
    if (!this.active || this.skipping) return;
    this.skipping = true;
    this.flash(() => { this.finish(); this.skipping = false; });
  }

  finish() {
    this.active = false;
    clearTimeout(this.sayT);
    this.caption.classList.remove('on');
    this.title.classList.remove('on');
    this.studio?.classList.remove('on', 'out');
    this.fadeMusic();
    this.audio.setAmbience({ rain: 1, rumble: 1 });
    this.onDone?.();
  }

  // the motorway: Binas pulls out of the middle lane and blasts past the trucks at ~170 km/h
  driveRoad(dt) {
    const T = this.roadT += dt, V0 = 47;
    const lane = 7.2 * Math.min(1, Math.max(0, (T - 1.6) / 1.4)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (T - 1.6) / 1.4)));
    this.car.position.set(lane, 0, T * V0);
    this.car.rotation.y = lane > .05 && lane < 7.15 ? .06 : 0;
    this.car.rotation.z = Math.sin(T * 9) * .004;
    for (const w of this.wheels) w.rotation.x += V0 * dt / .36;
    this.steer.rotation.z = lane > .05 && lane < 7.15 ? .5 : Math.sin(T * 1.3) * .05;
    this.driver.head.rotation.y = Math.sin(T * .7) * .15 + (T > 6 ? .35 : 0);    // glances at the camera near the end
    for (const c of this.traffic) c.t.position.z = c.z0 + T * c.v;
    this.audio.wind?.(13);                                  // wind roar over the engine
  }

  // returns what to render this frame
  update(dt) {
    this.t += dt;
    if (this.phase === 'logo') {                           // IBRAHIM INTERACTIVE on black, then into the first shot
      if (this.t > 2.6 && !this.studio.classList.contains('out')) this.studio.classList.add('out');
      if (this.t > 3.4) { this.studio.classList.remove('on', 'out'); this.phase = 'A'; this.t = 0; }
      this.cam.position.set(0, -50, 0);
      return { scene: this.scene, camera: this.cam };
    }
    if (this.phase === 'A') {
      let acc = 0, i = 0;
      while (i < this.shots.length && this.t > acc + this.shots[i].dur) acc += this.shots[i++].dur;
      if (i >= this.shots.length) {                        // into the real city
        this.phase = 'wait';
        this.flash(() => { if (!this.active) return; this.phase = 'B'; this.t = 0; this.startB(); });
        return { scene: this.scene, camera: this.cam };
      }
      if (i !== this.shot) this.setShot(i);
      const s = this.shots[i], u = (this.t - acc) / s.dur, at = this.shots.findIndex(x => x.id === 'ferry');
      // props
      const pos = this.sea.geometry.attributes.position, a = pos.array, b = this.seaBase, tt = performance.now() / 1000;
      for (let k = 0; k < a.length; k += 3) a[k + 1] = Math.sin(b[k] * .05 + tt) * .7 + Math.cos(b[k + 2] * .06 + tt * .8) * .5;
      pos.needsUpdate = true;
      if (s.id === 'road') this.driveRoad(dt);
      if (i >= at) { const fu = i === at ? u : 1; this.ferry.position.x = -110 + ease(fu) * 260; this.ferry.position.y = Math.sin(tt) * .4; this.ferry.rotation.z = Math.sin(tt * .8) * .02; }
      if (s.id === 'border') {
        this.bus.position.z = -10 + u * 200;
        this.barrier.rotation.z = Math.min(1.3, Math.max(0, (this.bus.position.z - 110) / 20));
      }
      const p = s.pos.getPoint(s.id === 'road' ? u : ease(u));
      if (s.anchor) p.add(s.anchor());
      this.cam.position.copy(p);
      this.cam.lookAt(s.look(u));
      return { scene: this.scene, camera: this.cam };
    }
    if (this.phase === 'wait') return { scene: this.scene, camera: this.cam };

    // B: drone shot over the rainy city, sinking in behind the player
    const u = Math.min(1, this.t / this.durB);
    const e = ease(u);
    this.mainCamera.position.copy(this.pathB.getPoint(e));
    // keep the look target too: the city is drawn curved (warp.js) and the camera has to aim at the warped spot
    this.lookB = this.lookFrom.clone().lerp(this.finalView().target, Math.min(1, e * 1.25));
    this.mainCamera.lookAt(this.lookB);
    if (this.t > 3.6 && !this.titled) { this.titled = true; this.title.classList.add('on'); this.say('Een omafiets van de kringloop. En een tip: bij knooppunt De Knoop, onder de A42, zit iemand die accu\'s koopt.'); }
    if (u >= 1) this.finish();
    return { scene: this.mainScene, camera: this.mainCamera, look: this.lookB };
  }

  startB() {
    const f = this.finalView(), p = f.target;
    this.durB = 9; this.titled = false;
    this.lookFrom = V(p.x + 120, 0, p.z - 60);
    this.pathB = new THREE.CatmullRomCurve3([V(p.x - 160, 95, p.z + 190), V(p.x - 70, 50, p.z + 80), V(p.x - 18, 14, p.z + 18), f.position.clone()]);
    this.audio.setAmbience({ rain: 1, rumble: 1 });
    this.say('Nederland. Regen. Geen geld, geen netwerk.');
  }
}
