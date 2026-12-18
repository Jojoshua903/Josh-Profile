import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeHuman } from './humans.js';
import { makeCar } from './models/car.js';
import { makeSupercar } from './models/supercar.js';
import { loadSong } from './song.js';
import { mobileWanted, setMobile } from './touch.js';

// Title screen, before the city is built: a sunny dike road along the sea, a man in an orange
// supercar flat out at ~250 km/h, your own song (picked in the settings) playing, the name of the
// game fading in, then three save slots. Choosing a slot builds the city (main.js) for that slot.

// ---------- save slots ----------
// Slot 1 uses the original keys (so earlier progress lives there); slots 2 and 3 get a suffix.
const SLOT_KEYS = ['accu-asphalt-v1', 'accu-asphalt-intro-seen', 'accu-asphalt-phone', 'accu-asphalt-shoes', 'accu-asphalt-look', 'accu-asphalt-story'];
const META_KEY = 'accu-asphalt-slots';
const sfx = n => n === 1 ? '' : '#slot' + n;
const get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const meta = () => { try { return JSON.parse(get(META_KEY) || '{}'); } catch (_) { return {}; } };
function slotInfo(n) {
  let eco = null; try { eco = JSON.parse(get(SLOT_KEYS[0] + sfx(n)) || 'null'); } catch (_) {}
  const used = !!(eco || get(SLOT_KEYS[1] + sfx(n)));
  return { n, used, cash: eco?.cash || 0, tools: (eco?.owned || []).length, played: meta()[n] };
}
function wipeSlot(n) {
  try { for (const k of SLOT_KEYS) localStorage.removeItem(k + sfx(n)); const m = meta(); delete m[n]; localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (_) {}
}
// From here on every save key of the game reads and writes the chosen slot.
function useSlot(n) {
  try { const m = meta(); m[n] = Date.now(); localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (_) {}
  if (n === 1) return;
  const S = Storage.prototype, map = k => SLOT_KEYS.includes(k) ? k + sfx(n) : k;
  for (const f of ['getItem', 'setItem', 'removeItem']) { const o = S[f]; S[f] = function (k, ...a) { return o.call(this, map(k), ...a); }; }
}

// ---------- DOM ----------
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const root = el('div', '', ''); root.id = 'tl';
const cv = el('canvas'); root.append(cv);
const tap = el('div', 'tl-tap', `<div class="tl-press">Klik of druk op een toets</div>
  <div class="tl-song tl-mob"><span>Op telefoon</span><em id="tlMobTxt">uit</em><button type="button" id="tlMob">Aan / uit</button></div>
  <p class="tl-note">Muziek: Flower in a Hurricane · Voetgangers: Citizen NPC Pack 1 door 00amza (Sketchfab, CC-BY 4.0) · BOA: UE4 Dutch Police Surveillant · Politieauto: Pony cartoon (Sketchfab)</p>`);
const title = el('div', 'tl-title', `<div class="tl-kick">Een stad · een omafiets · geen plan</div>
  <h1><span class="a">Accu</span><span class="amp">&amp;</span><span class="b">Asphalt</span></h1>`);
const slots = el('div', 'tl-slots');
const load = el('div', 'tl-load', '<i class="loader" aria-label="Laden"></i>');
const hint = el('div', 'tl-hint', 'Klik of druk op een toets om door te gaan');
const flash = el('div', 'tl-flash');
root.append(tap, title, flash, slots, load, hint);
document.body.append(root);

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const HORIZON = new THREE.Color('#d4e6ee');
scene.fog = new THREE.Fog(HORIZON, 250, 1900);
const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 3200);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
const aniso = renderer.capabilities.getMaxAnisotropy();
const SUN_DIR = new THREE.Vector3(-.45, .55, .7).normalize();

// sky: summer blue overhead, hazy at the horizon, a warm glow around the sun
{
  const g = new THREE.SphereGeometry(2600, 40, 20), p = g.attributes.position, col = [], c = new THREE.Color(), v = new THREE.Vector3();
  const TOP = new THREE.Color('#2f78c4'), GLOW = new THREE.Color('#fff4d6');
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    c.copy(HORIZON).lerp(TOP, Math.pow(Math.max(0, v.y), .5));
    const s = Math.max(0, v.dot(SUN_DIR));
    c.lerp(GLOW, Math.pow(s, 8) * .6 + Math.pow(s, 200) * .4);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  var sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; scene.add(sky);
}
scene.add(new THREE.HemisphereLight('#eaf4ff', '#7d8a5a', 1.25));
const sun = new THREE.DirectionalLight('#fff3dc', 3.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 260 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);

// canvas textures that scroll with the car, so road and fields seem endless
function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
const noise = (g, w, h, a, n = 4000) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const ROAD_W = 9, ROAD_L = 2400, PAT = 48;
const roadTex = canvasTex(128, 512, (g, w, h) => {
  g.fillStyle = '#4a4d52'; g.fillRect(0, 0, w, h); noise(g, w, h, .12, 6000);
  const px = w / ROAD_W;
  g.fillStyle = '#f2f2ec';
  for (const x of [-3.6, 3.6]) g.fillRect(w / 2 + x * px - 2, 0, 4, h);              // edge lines
  for (let z = 0; z < PAT; z += 12) g.fillRect(w / 2 - 2, z / PAT * h, 4, 3 / PAT * h); // 3 m dash, 9 m gap
  g.fillStyle = '#5f6266'; g.fillRect(0, 0, w / 2 - 3.6 * px - 4, h); g.fillRect(w / 2 + 3.6 * px + 4, 0, w, h);   // shoulders
}, 1, ROAD_L / PAT);
const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: roadTex, roughness: .85 }));
const ROAD_Y = .03;                                             // just above the fields, so they never flicker through
road.position.y = ROAD_Y;
road.receiveShadow = true; scene.add(road);

// polder: long strips of fields with ditches, a yellow one now and then
const FIELD = 200, GROUND_W = 1400, GROUND_L = 3000;
const fieldTex = canvasTex(512, 512, (g, w, h) => {
  const greens = ['#6f9a3c', '#7fa647', '#5f8a34', '#8ab052', '#6a9440'];
  for (let x = 0; x < w;) {
    const ww = 30 + Math.random() * 70;
    g.fillStyle = Math.random() < .12 ? '#d9c23a' : greens[Math.floor(Math.random() * greens.length)];
    g.fillRect(x, 0, ww, h);
    g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 0; y < h; y += 6) g.fillRect(x, y, ww, 2);   // furrows
    g.fillStyle = '#4f7a8a'; g.fillRect(x + ww - 2, 0, 3, h);                                  // ditch
    x += ww;
  }
  noise(g, w, h, .08, 5000);
}, GROUND_W / FIELD, GROUND_L / FIELD);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND_W, GROUND_L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 1 }));
ground.receiveShadow = true; scene.add(ground);
const GX = -ROAD_W / 2 - GROUND_W / 2;                             // polder runs from the left road edge inland
const verge = new THREE.Mesh(new THREE.PlaneGeometry(40 - ROAD_W / 2, GROUND_L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7ea84a', roughness: 1 }));
// grass from the right road edge to the dike stones
verge.position.set((40 + ROAD_W / 2) / 2, 0, 0); verge.receiveShadow = true; scene.add(verge);
const stones = new THREE.Mesh(new THREE.BoxGeometry(6, .7, GROUND_L), new THREE.MeshStandardMaterial({ color: '#9a9384', roughness: .95 }));
stones.position.set(43, .1, 0); scene.add(stones);
const waveTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#2d77a6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .22})`; g.fillRect(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 1.5); }
}, 30, 40);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, GROUND_L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: waveTex, roughness: .22, metalness: .15 }));
sea.position.set(46 + 1500, -.25, 0); scene.add(sea);

// props that come round again once they fall behind the car: { obj, span }
const props = [];
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
function turbine() {
  const t = new THREE.Group(), white = std('#f2f3f0', { roughness: .5 });
  t.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 90, 12).translate(0, 45, 0), white));
  const hub = new THREE.Group(); hub.position.set(0, 90, 2.5);
  hub.add(new THREE.Mesh(new THREE.BoxGeometry(3, 3, 7).translate(0, 0, -2.5), white));
  for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 40, .5).translate(0, 21, 0), white); b.rotation.z = k * Math.PI * 2 / 3; hub.add(b); }
  t.add(hub); t.userData.rotor = hub; t.rotation.y = .3;
  return t;
}
for (let i = 0; i < 9; i++) { const t = turbine(); t.position.set(-140 - Math.random() * 280, 0, i * 260); t.userData.rotor.rotation.z = Math.random() * 6; scene.add(t); props.push({ obj: t, span: 9 * 260 }); }
function farm() {
  const f = new THREE.Group();
  const barn = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 24).translate(0, 3, 0), std('#7a3a2a')); f.add(barn);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 24.4, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, .45, 1).translate(0, 7.6, 0), std('#3a3d40')); f.add(roof);
  const house = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 9).translate(14, 2.5, 6), std('#efe9dc')); f.add(house);
  const hr = new THREE.Mesh(new THREE.ConeGeometry(7, 4, 4).rotateY(Math.PI / 4).scale(1, 1, 1.1).translate(14, 7, 6), std('#8a3b2a')); f.add(hr);
  f.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return f;
}
for (let i = 0; i < 6; i++) { const f = farm(); f.position.set(-55 - Math.random() * 70, 0, 60 + i * 330); f.rotation.y = (Math.random() - .5) * .4; scene.add(f); props.push({ obj: f, span: 6 * 330 }); }
function boat() {
  const b = new THREE.Group();
  b.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 8).translate(0, .3, 0), std('#f4f4f0')));
  b.add(new THREE.Mesh(new THREE.BoxGeometry(.15, 11, .15).translate(0, 6, .5), std('#ccc')));
  const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.5, .7), new THREE.Vector3(0, 11, .7), new THREE.Vector3(0, 1.5, -3.6)]), std('#fbfaf5', { side: THREE.DoubleSide }));
  sail.geometry.computeVertexNormals(); b.add(sail);
  return b;
}
for (let i = 0; i < 6; i++) { const b = boat(); b.position.set(120 + Math.random() * 500, 0, i * 340); b.rotation.y = Math.random() * 6; scene.add(b); props.push({ obj: b, span: 6 * 340, drift: 3 + Math.random() * 3 }); }

// rows of trees along the ditches and reflector posts along the road, instanced
const TREES = 90, POSTS = 100;
const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .35, 5, 6).translate(0, 2.5, 0), std('#5a4632'), TREES);
const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.4, 1).scale(1, 1.25, 1).translate(0, 7, 0), std('#4f7a32', { flatShading: true }), TREES);
crown.castShadow = trunk.castShadow = true;
const trees = Array.from({ length: TREES }, (_, i) => ({ x: i % 2 ? -16 - Math.random() * 3 : -34 - Math.random() * 6, z: Math.floor(i / 2) * 40 + Math.random() * 12, s: .8 + Math.random() * .5 }));
const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, 1, .12).translate(0, .5, 0), std('#f4f4f0'), POSTS);
const postZ = Array.from({ length: POSTS }, (_, i) => ({ x: i % 2 ? 5.1 : -5.1, z: Math.floor(i / 2) * 25 }));
scene.add(trunk, crown, posts);

// slower traffic in the right lane, to overtake
const slow = ['#e9ecef', '#2f4f6f', '#8a8f94'].map((c, i) => {
  const m = makeCar(c); scene.add(m.group); m.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { m, z: 300 + i * 700, v: 30 };
});

// the supercar and the man behind the wheel
const SC = makeSupercar('#ff5a00');
const car = new THREE.Group(); car.add(SC.group); scene.add(car);
const man = makeHuman({ skin: '#c08a62', hair: '#151210', shirt: '#f1efe8', sleeve: '#f1efe8', pants: '#2b2f36', shoes: '#111' });
man.root.position.set(.38, -.2, -.55); man.root.scale.setScalar(.9);
man.hips.position.y = .5;
for (const l of man.legs) { l.hip.rotation.x = -1.5; l.knee.rotation.x = 1.15; }
for (const a of man.arms) { a.shoulder.rotation.set(-1.15, 0, a.s * -.1); a.elbow.rotation.x = -.5; }
man.torso.rotation.x = -.22;
man.head.add(new THREE.Mesh(new THREE.BoxGeometry(.18, .045, .03).translate(0, .13, .105), new THREE.MeshStandardMaterial({ color: '#0a0a0a', metalness: .8, roughness: .1 })));   // sunglasses
car.add(man.root);
const wheel = new THREE.Mesh(new THREE.TorusGeometry(.16, .022, 6, 16), std('#1a1a1a')); wheel.position.set(.38, .8, .12); wheel.rotation.x = -.6; car.add(wheel);

// ---------- motion ----------
const V = 70;                                        // ~250 km/h
const S = { z: 0, x: 1.75, vx: 0, t: 0 };
const C = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p3 = new THREE.Vector3();
function drive(dt) {
  S.t += dt; S.z += V * dt;
  // Every 1200 m everything moves back by 1200 m, so the numbers stay small and precise.
  // 1200 is a whole number of road (48), field (200) and wave (75) patterns, so nothing jumps.
  if (S.z > 1200) {
    const D = 1200; S.z -= D;
    for (const p of props) p.obj.position.z -= D;
    for (const t of trees) t.z -= D;
    for (const p of postZ) p.z -= D;
    for (const c of slow) c.z -= D;
    if (shotState.at) shotState.at.z -= D;
  }
  // overtake whatever is ahead in the right lane, then pull back in
  const ahead = slow.some(c => c.z - S.z > -9 && c.z - S.z < 95);
  const want = ahead ? -1.75 : 1.75;
  const ax = (want - S.x) * 3.2 - S.vx * 2.6;
  S.vx += ax * dt; S.x += S.vx * dt;
  car.position.set(S.x, ROAD_Y, S.z);
  car.rotation.set(0, Math.atan2(S.vx, V), 0);
  SC.group.rotation.z = -S.vx * .025 + Math.sin(S.t * 31) * .0015;      // body roll and road buzz
  SC.group.rotation.x = Math.sin(S.t * 23) * .001;
  for (const w of SC.wheels) w.rotation.x += V * dt / .34;
  wheel.rotation.z = -S.vx * .25;
  man.head.rotation.y = -S.vx * .08 + Math.sin(S.t * .6) * .06;
  C.set(S.x, 0, S.z);

  // the world follows the car: endless road, fields and sea
  const z = S.z;
  road.position.z = ground.position.z = verge.position.z = stones.position.z = sea.position.z = z;
  ground.position.x = GX;
  // the planes lie flat with texture v pointing along -z, so world-fixed patterns scroll by -z
  roadTex.offset.y = (-z / PAT) % 1;                 // kept small: large offsets lose precision and shimmer
  fieldTex.offset.y = (-z / FIELD) % 1;
  waveTex.offset.set((S.t * .004) % 1, (-z / (GROUND_L / 40) + S.t * .002) % 1);
  sky.position.copy(cam.position);
  sun.position.copy(C).addScaledVector(SUN_DIR, 120); sun.target.position.copy(C); sun.target.updateMatrixWorld();
  for (const p of props) {
    if (p.obj.position.z < z - 400) p.obj.position.z += p.span;
    if (p.obj.userData.rotor) p.obj.userData.rotor.rotation.z += dt * .9;
    if (p.drift) p.obj.position.z += p.drift * dt;
  }
  trees.forEach((t, i) => {
    if (t.z < z - 300) t.z += TREES / 2 * 40;
    m4.compose(p3.set(t.x, 0, t.z), q.identity(), sc.setScalar(t.s));
    trunk.setMatrixAt(i, m4); crown.setMatrixAt(i, m4);
  });
  trunk.instanceMatrix.needsUpdate = crown.instanceMatrix.needsUpdate = true;
  postZ.forEach((p, i) => { if (p.z < z - 200) p.z += POSTS / 2 * 25; posts.setMatrixAt(i, m4.makeTranslation(p.x, 0, p.z)); });
  posts.instanceMatrix.needsUpdate = true;
  for (const c of slow) {
    c.z += c.v * dt;
    if (c.z < z - 300) c.z += 2100;
    c.m.group.position.set(1.75, ROAD_Y, c.z);
    for (const w of c.m.wheels) w.spin.rotation.x += c.v * dt / .34;
  }
}
// trunk/crown/posts are recycled every frame, so their bounds have to cover the whole run
for (const im of [trunk, crown, posts]) im.frustumCulled = false;

// ---------- camera shots (all relative to the car C) ----------
const rel = (x, y, z) => C.clone().add(new THREE.Vector3(x, y, z));
const SHOTS = [
  // a long lens beside the road: he comes out of the heat haze and flashes past
  { dur: 4.6, fov: 22, start: s => { s.at = new THREE.Vector3(-6.8, 1.2, S.z + V * 3.7); }, pos: s => s.at, look: () => rel(0, .7, 0) },
  // low at the front wheel
  { dur: 3.2, fov: 48, shake: .02, pos: (s, u) => rel(2.7, .42, 1.6 - u * 1.4), look: () => rel(.2, .45, 1.9) },
  // at the driver's window: the man, sunglasses, one hand on the wheel
  { dur: 3.4, fov: 40, shake: .012, pos: (s, u) => rel(2.3, 1.02, -.1 + u * .5), look: () => rel(.35, .98, -.25) },
  // chase cam, low behind the ducktail
  { dur: 3.4, fov: 55, shake: .03, pos: (s, u) => rel(.5, .85 + u * .5, -6.8 - u * 2), look: () => rel(0, .8, 8) },
  // helicopter alongside: the polder, the turbines, the sea behind him
  { dur: 4.2, fov: 38, pos: (s, u) => rel(-30 + u * 6, 15 - u * 4, 14 - u * 26), look: () => rel(0, 0, 6) },
  // standing on the hard shoulder as he blasts by
  { dur: 3.3, fov: 60, start: s => { s.at = new THREE.Vector3(6.2, .55, S.z + V * 1.6); }, pos: s => s.at, look: () => rel(0, .6, 0) },
  // the title shot: a slow crane up and away while the name comes in
  { dur: 13, fov: 45, title: true, pos: (s, u) => rel(12 + u * 10, 4 + u * 10, -20 + u * 4), look: () => rel(0, 1 + u0() * 4, 45) },
];
let shot = -1, shotT = 0, shotState = {}, order = [0, 1, 2, 3, 4, 5, 6], oi = -1, curDur = 1;
const u0 = () => Math.min(1, shotT / curDur);
function startShot(i, dur) {
  shot = i; shotT = 0; shotState = {}; curDur = dur ?? SHOTS[i].dur;
  const s = SHOTS[i];
  s.start?.(shotState);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  if (s.title) showTitle();
}
function nextShot(force) {
  oi = force ?? oi + 1;
  if (oi >= order.length) { order = [6, 4, 1, 3, 2, 0, 5]; oi = 0; }     // keep cutting behind the menu
  startShot(order[oi]);
}

// ---------- the drop ----------
// The title has to slam in exactly on the drop of the song. The film before it runs on the song's
// own clock (song.currentTime), with the six shots stretched to end right on the drop.
const PRE = [0, 1, 2, 3, 4, 5], PRE_LEN = PRE.reduce((a, i) => a + SHOTS[i].dur, 0);   // 22.1 s
let DROP = PRE_LEN, plan = [], planI = -1;
function makePlan() {
  const reps = Math.max(1, Math.round(DROP / PRE_LEN)), k = DROP / (PRE_LEN * reps);
  plan = []; let t = 0;
  for (let r = 0; r < reps; r++) for (const i of PRE) { const dur = SHOTS[i].dur * k; plan.push({ shot: i, start: t, dur }); t += dur; }
  planI = -1;
}
makePlan();
function syncFilm() {
  if (titled || !song || song.paused || !(song.currentTime > 0)) return false;
  const ft = song.currentTime;
  if (ft >= DROP - .01) { oi = 6; startShot(6); return true; }
  let k = plan.findIndex(p => ft < p.start + p.dur); if (k < 0) k = plan.length - 1;
  if (k !== planI) { planI = k; startShot(plan[k].shot, plan[k].dur); }
  shotT = ft - plan[k].start;
  return true;
}
// Find the drop in Intro.mp3 itself: the moment the bass and the loudness jump up the most
// (2 s after vs. 4 s before), then sharpened to the strongest bass hit right there.
// Remembered per file size, so it only has to be worked out once.
const DROP_KEY = 'accu-asphalt-drop';
async function findDrop(url) {
  const res = await fetch(url); const buf = await res.arrayBuffer();
  try { const c = JSON.parse(get(DROP_KEY) || 'null'); if (c && c.size === buf.byteLength) return c.t; } catch (_) {}
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const audio = await new Promise((ok, fail) => { const p = new Off(1, 2, 44100).decodeAudioData(buf, ok, fail); p?.then?.(ok, fail); });
  const sr = audio.sampleRate, a = audio.getChannelData(0), b = audio.numberOfChannels > 1 ? audio.getChannelData(1) : a;
  const W = Math.round(sr * .01), n = Math.floor(a.length / W);                    // 10 ms frames
  const full = new Float32Array(n), low = new Float32Array(n), lp = 2 * Math.PI * 150 / sr;
  let y = 0;
  for (let i = 0; i < n; i++) {
    let sf = 0, sl = 0;
    for (let j = i * W, e = j + W; j < e; j++) { const x = (a[j] + b[j]) * .5; y += lp * (x - y); sf += x * x; sl += y * y; }
    full[i] = Math.sqrt(sf / W); low[i] = Math.sqrt(sl / W);
  }
  const mean = (arr, s, e) => { let t = 0; s = Math.max(0, s); e = Math.min(arr.length, e); for (let i = s; i < e; i++) t += arr[i]; return t / Math.max(1, e - s); };
  const mf = mean(full, 0, n) || 1, ml = mean(low, 0, n) || 1;
  let best = -1, bs = -1e9;
  for (let i = 600; i < Math.min(n - 300, 12000); i += 5) {                      // between 6 s and 120 s
    const s = (mean(low, i, i + 200) - mean(low, i - 400, i)) / ml + .5 * (mean(full, i, i + 200) - mean(full, i - 400, i)) / mf;
    if (s > bs) { bs = s; best = i; }
  }
  if (best < 0) return null;
  let hit = best, hs = -1e9;                                                    // sharpen: biggest bass jump within ±0.4 s
  for (let i = best - 40; i < best + 40; i++) { const d = mean(low, i, i + 3) - mean(low, i - 6, i); if (d > hs) { hs = d; hit = i; } }
  const t = hit * W / sr;
  try { localStorage.setItem(DROP_KEY, JSON.stringify({ size: buf.byteLength, t })); } catch (_) {}
  return t;
}
findDrop('Intro.mp3').then(t => { if (t && t > 3 && !titled) { DROP = t; makePlan(); } }).catch(() => {});

function camera(dt) {
  if (!syncFilm()) { shotT += dt; if (shotT > curDur) nextShot(); }
  const s = SHOTS[shot], u = u0();
  cam.position.copy(s.pos(shotState, u));
  if (s.shake) cam.position.add(p3.set((Math.random() - .5) * s.shake, (Math.random() - .5) * s.shake, 0));
  if (s.title && shotT < .7) { const k = (1 - shotT / .7) * .35; cam.position.add(p3.set((Math.random() - .5) * k, (Math.random() - .5) * k, 0)); }   // the drop hits
  cam.lookAt(s.look(shotState, u));
}

// ---------- sound: engine and wind (with doppler as he passes), music ----------
let ac = null, eng = null, song = null, songName = null;
function settingsVol() { try { const s = JSON.parse(get('accu-asphalt-settings') || '{}'); return (s.vol ?? 80) / 100; } catch (_) { return .8; } }
function startSound() {
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const out = ac.createGain(); out.gain.value = settingsVol(); out.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = ac.createGain(); g.gain.value = 0; lp.connect(g); g.connect(out);
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
    o1.frequency.value = 118; o2.frequency.value = 59; o1.connect(lp);
    const g2 = ac.createGain(); g2.gain.value = .35; o2.connect(g2); g2.connect(lp);
    o1.start(); o2.start();
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .6;
    const wg = ac.createGain(); wg.gain.value = 0; ns.connect(bp); bp.connect(wg); wg.connect(out); ns.start();
    eng = { o1, o2, g, wg, out, lastD: 0 };

  } catch (_) {}
}
// engine: louder and higher as he comes at the camera, lower as he goes away
function sound(dt) {
  if (!eng || song) return;                    // with the song (Intro.mp3) you only hear the song: no engine or wind
  const d = cam.position.distanceTo(C), close = (d - eng.lastD) / Math.max(dt, 1e-3);
  eng.lastD = d;
  const doppler = Math.min(1.35, Math.max(.7, 343 / (343 + close)));
  const base = song ? .22 : .32, gain = base * Math.min(1, 9 / (d + 2)) + base * .15;
  const t = ac.currentTime;
  eng.g.gain.setTargetAtTime(gain, t, .05);
  eng.wg.gain.setTargetAtTime(gain * .6, t, .05);
  const rev = 118 + Math.sin(S.t * 1.7) * 4;
  eng.o1.frequency.setTargetAtTime(rev * doppler, t, .04); eng.o2.frequency.setTargetAtTime(rev * .5 * doppler, t, .04);
}

// the intro song: always Intro.mp3 from the game folder
const useAudio = (url, name) => {
  song = new Audio(url); song.preload = 'auto'; songName = name;
  // file missing or unplayable: then the film just plays without music
  const a = song;
  a.addEventListener('error', () => {
    if (song !== a) return;
    song = null;
  });
};
const songReady = loadSong().then(s => { if (s && !song) useAudio(s.url, s.name); });

// ---------- flow: tap → film → title → slots → build the city ----------
let phase = 'tap', titled = false, last = performance.now();
const tl = cls => root.classList.add(cls);
function begin() {
  if (phase !== 'tap') return;
  phase = 'film'; tl('run');
  startSound();
  if (song) { song.currentTime = 0; song.volume = Math.min(1, .9 * settingsVol()); song.play().catch(() => {}); }
  nextShot(0);
}
function showTitle() {
  if (titled) return; titled = true; tl('titled');
  setTimeout(() => { if (phase === 'film') { phase = 'slots'; renderSlots(); tl('slotted'); } }, 4800);
}
function skipToTitle() {
  if (phase !== 'film') return;
  if (!titled) { if (song && !song.paused) song.currentTime = DROP; nextShot(6); }    // jump to the drop together with the title
  else { phase = 'slots'; renderSlots(); tl('slotted'); }
}
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
const when = ts => ts ? new Date(ts).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
let sel = 0;
function renderSlots() {
  slots.innerHTML = '<div class="tl-sh">Kies een slot</div><div class="tl-row"></div><div class="tl-keys">← → kiezen · Enter spelen · 1 2 3</div>';
  const row = slots.querySelector('.tl-row');
  [1, 2, 3].forEach((n, i) => {
    const s = slotInfo(n), c = el('button', 'tl-slot' + (s.used ? '' : ' empty'));
    c.innerHTML = `<i>${n}</i><b>${s.used ? euro(s.cash) : 'Leeg slot'}</b>
      <span>${s.used ? `${s.tools} stuks gereedschap${s.played ? ' · ' + when(s.played) : ''}` : 'Nieuw verhaal, begint met de intro'}</span>
      <em>${s.used ? 'Verder spelen' : 'Nieuw spel'}</em>${s.used ? '<u data-wipe>Wissen</u>' : ''}`;
    c.addEventListener('mouseenter', () => focus(i));
    c.addEventListener('click', e => {
      const w = e.target.closest('[data-wipe]');
      if (w) {
        e.stopPropagation();
        if (w.dataset.armed) { wipeSlot(n); renderSlots(); focus(i); return; }
        w.dataset.armed = 1; w.textContent = 'Zeker? Klik nog eens';
        setTimeout(() => { if (w.isConnected) { delete w.dataset.armed; w.textContent = 'Wissen'; } }, 3000);
        return;
      }
      pick(n);
    });
    row.append(c);
  });
  focus(sel);
}
function focus(i) { sel = i; slots.querySelectorAll('.tl-slot').forEach((c, k) => c.classList.toggle('on', k === i)); }

let picked = 0;
async function pick(n) {
  if (phase !== 'slots') return;
  phase = 'loading'; picked = n; tl('loading');
  const fresh = !slotInfo(n).used;
  useSlot(n);
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 60)));   // let the loading spinner show first
  try {
    await import('./main.js');
  } catch (err) { root.remove(); window.showErr?.(err.message); return; }
  // hand the song over to the game, so it keeps playing into the intro
  if (song) window.__titleMusic = { el: song, name: songName };
  load.innerHTML = `<b>Klaar</b><small>Klik of druk op een toets om ${fresh ? 'te beginnen' : 'verder te spelen'}</small>`;
  phase = 'ready'; root.classList.add('ready');
}
function enter() {
  if (phase !== 'ready') return;
  phase = 'done';

  if (eng) { eng.out.gain.setTargetAtTime(0, ac.currentTime, .4); setTimeout(() => ac.close(), 2000); }
  const g = window.__game;
  g?.adopt?.(window.__titleMusic);
  g?.begin(!g.introSeen());
  root.classList.add('out');
  setTimeout(() => { root.remove(); renderer.dispose(); renderer.forceContextLoss?.(); }, 900);
}

root.addEventListener('click', () => { if (phase === 'tap') begin(); else if (phase === 'film') skipToTitle(); else if (phase === 'ready') enter(); });
addEventListener('keydown', e => {
  if (!root.isConnected || phase === 'done') return;
  e.stopImmediatePropagation();                     // the game underneath must not react yet
  if (e.repeat) return;
  if (phase === 'tap') { begin(); return; }
  if (phase === 'film') { skipToTitle(); return; }
  if (phase === 'ready') { e.preventDefault(); enter(); return; }
  if (phase !== 'slots') return;
  if (e.code === 'ArrowRight' || e.code === 'ArrowDown') focus((sel + 1) % 3);
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') focus((sel + 2) % 3);
  else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); pick(sel + 1); }
  else if (/^Digit[123]$/.test(e.code)) pick(+e.code.slice(5));
}, true);

// ---------- loop ----------
function loop(now) {
  if (!root.isConnected) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (phase !== 'loading' && phase !== 'ready' && phase !== 'done') {
    drive(dt);
    if (shot < 0) { cam.position.copy(rel(14, 6, -18)); cam.lookAt(rel(0, 1, 30)); } else camera(dt);
    sound(dt);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(loop);
}
drive(0);
requestAnimationFrame(loop);

// phone mode switch on the first screen too (touch.js): on a touch screen it starts switched on
const mobTxt = () => { document.getElementById('tlMobTxt').textContent = mobileWanted() ? 'aan · aanraakknoppen' : 'uit'; };
document.getElementById('tlMob').addEventListener('click', e => { e.stopPropagation(); setMobile(!mobileWanted()); mobTxt(); });
mobTxt();
