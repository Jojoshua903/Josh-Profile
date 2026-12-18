import { lineC, DISTRICTS } from './world.js';
import { CANAL } from './vehicles.js';

// The trailer (promo.html): the real city is built exactly like the game does, then this director
// plays about 80 seconds of shots after the shot list (cold open → the world → chaos → story and
// crew → activities → finale → logo). Each shot sets the clock and the weather, puts you, a car,
// the crew or the BOAs where they need to be, presses the keys (W, Shift, A/D) and holds the
// camera. Nothing is saved: promo.html switches localStorage writes off before the game loads.
const lc = lineC, $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = k => k * k * (3 - 2 * k);
let G, V, music, T = 0, si = -1, sh = null, st = {}, running = false;

// ---------- helpers the shots share ----------
const P = () => G.cars.car?.dyn?.position || G.player.position;            // the drawn spot of you or your car
const H = () => G.cars.car?.dyn ? G.cars.car.dyn.rotation.y : G.player.heading;
const fwd = (d = 1) => V(Math.sin(H()) * d, 0, Math.cos(H()) * d);
const side = (d = 1) => V(Math.cos(H()) * d, 0, -Math.sin(H()) * d);
function clean() {
  const { cars, player, police, story } = G;
  if (cars.car) cars.exit(true, true);
  if (player.bike) player.dismount();
  police.clearWanted(); story.cmd.clear();
  for (const a of Object.values(story.cast)) a.hide();
  story.drone.hide(); story.dlg.stop();
  for (const k in G.keys) G.keys[k] = false;
}
function stand(x, z, h = 0) { clean(); G.player.position.set(x, 0, z); G.player.heading = h; G.player.vel?.set(0, 0, 0); }
function drive(kind, color, x, z, rot) {
  clean(); G.player.position.set(x, 0, z);
  G.cars.takeOut({ kind, color }, x, z, rot);
  G.yaw = rot + Math.PI;
  return G.cars.car;
}
function speak(who, text, via) { G.story.dlg.start([[who, text, via]], { radio: true, cine: true }); }
function chase(back, up, sideOff = 0, ahead = 6, ly = 1) {
  const p = P();
  return { pos: p.clone().addScaledVector(fwd(), -back).add(side(sideOff)).setY(p.y + up), look: p.clone().add(fwd(ahead)).setY(p.y + ly) };
}
const L = () => G.story.L;

// ---------- the shot list ----------
// dur in seconds · hour on the in-game clock · rain 0..1 · go(): set up · tick(t, dt) · cam(t, k) → { pos, look, fov }
// card: big text [title, sub] · cap: a voice-over line at the bottom
const SHOTS = [
  // ===== Fase 1 · cold open =====
  { dur: 3.6, hour: 6.2, rain: .45,
    go: () => stand(-170, lc(1) + 5.1, -Math.PI / 2),
    cam: (t, k) => ({ pos: V(-252 + 46 * k, .45 + .7 * k, lc(1) + 1.5), look: V(-200 + 40 * k, 1.2 + .8 * k, lc(1) + 2.5), fov: 54 }),
    cap: 'Je komt binnen met lege handen…' },
  { dur: 3.4, hour: 6.4, rain: .4,
    go: () => drive('sport', '#ff5a00', -258, lc(1) + 2.3, Math.PI / 2),
    keys: { KeyW: 1, ShiftLeft: 1 },
    cam: () => ({ pos: V(-222, .7, lc(1) - 4.6), look: P().clone().setY(.9), fov: 46 }) },
  { dur: 4, hour: 20.2, rain: .2,
    go: () => { const b = L().busje; stand(b.x + 5, b.z + 4, 0); G.story.cast.renas.place(b.x, b.z, 0); },
    tick: () => { const a = G.story.cast.renas, c = G.camera.position; a.face(c.x, c.z); },
    cam: (t, k) => { const a = G.story.cast.renas, h = a.headPos(V(0, 0, 0)), d = 3.4 - 1.7 * ease(k);
      return { pos: V(h.x + d * .8, h.y - .25 + .1 * k, h.z + d * .6), look: h.clone().setY(h.y - .05), fov: 40 - 6 * k }; },
    card: ['Drie gebieden.', 'Eén snelweg.'] },

  // ===== Fase 2 · de wereld =====
  { dur: 4, hour: 11, rain: 0,
    go: () => stand(-92, lc(1) + 5.1, Math.PI / 2),
    cam: (t, k) => { const a = .55 + .5 * k; return { pos: V(lc(3) + Math.cos(a) * 36, 15 + 4 * k, lc(1) + Math.sin(a) * 36), look: V(lc(3), 2, lc(1)) }; },
    card: [DISTRICTS.dorp.name, DISTRICTS.dorp.sub] },
  { dur: 4, hour: 15.5, rain: .15,
    go: () => stand(lc(7) + 5.5, -150, 0),
    cam: (t, k) => ({ pos: V(lc(7) - 1, 6 + 3 * k, -195 + 70 * k), look: V(lc(7) + 2, 9 + 4 * k, -150 + 70 * k), fov: 58 }),
    card: [DISTRICTS.stad.name, DISTRICTS.stad.sub] },
  { dur: 3.6, hour: 18.6, rain: 0,
    go: () => stand(lc(5) + 5.5, lc(6) + 30, 0),
    cam: (t, k) => { const c = { x: lc(5) + 35, z: lc(6) + 35 }, h = 10 + 34 * ease(k), r = 52 * (.45 + .55 * k);
      return { pos: V(c.x + Math.cos(2.3) * r, h, c.z + Math.sin(2.3) * r), look: V(c.x, 1.5, c.z) }; },
    card: [DISTRICTS.villa.name, DISTRICTS.villa.sub] },
  { dur: 4, hour: 17.3, rain: 0,
    go: () => drive('sport', '#111417', -205, lc(5) + 2.25, Math.PI / 2),
    keys: { KeyW: 1, ShiftLeft: 1 },
    cam: (t, k) => { const p = P(); return { pos: V(p.x - 14 + 12 * k, 6.5 - 2 * k, p.z + 13), look: V(p.x + 8, 1, p.z) }; },
    card: ['Alles verbonden', 'door de snelweg'] },

  // ===== Fase 3 · levende stad en chaos =====
  { dur: 4, hour: 17.6, rain: 0,
    go: () => stand(40, lc(6) - 5.5, 0),
    tick: t => { if (t > 2 && !st.night) { st.night = true; flash(); } },
    hourAt: t => t > 2 ? 23.4 : 17.6,
    cam: (t, k) => ({ pos: V(46 - 6 * k, 30, 112), look: V(0, 0, 66) }),
    cap: "In de spits staat het vol. 's Nachts is het stil." },
  { dur: 4, hour: 12.5, rain: 0,
    go: () => { stand(-100, lc(1) + 5.1, Math.PI / 2); st.f = 0; },
    tick: (t, dt) => { if ((st.f -= dt) <= 0) { st.f = 1.3; G.npcs.spectacle(G.player.position, 'crash', 40); }
      if (t > 1.1 && !st.post) { st.post = true; social('sanne.vlog', 'Chaos in Het Dorp, wie is deze gast?? 😱', '12,4K'); } },
    cam: (t, k) => { const p = G.player.position, a = 1.2 + 1.3 * k; return { pos: V(p.x + Math.cos(a) * 6.5, 2.3, p.z + Math.sin(a) * 6.5), look: V(p.x, 1.2, p.z), fov: 50 }; },
    card: ['Elke actie', 'wordt gefilmd'] },
  { dur: 4.5, hour: 21.5, rain: .3,
    go: () => { st.part = -1; },
    tick: t => {
      const part = Math.min(2, Math.floor(t / 1.5));
      if (part === st.part) return; st.part = part; if (part) flash(.25);
      if (part === 0) drive('scooter', '#e0533d', -250, lc(3) + 2.3, Math.PI / 2);
      if (part === 1) drive('busje', '#f4f1ea', -60, lc(3) + 2.3, Math.PI / 2);
      if (part === 2) drive('boot', '#c9302c', CANAL.x0 + 20, CANAL.z, Math.PI / 2);
    },
    keys: { KeyW: 1 },
    cam: t => t < 1.5 ? chase(4.2, 1.6, 2.4, 6, 1) : t < 3 ? chase(7.5, 2.6, -2, 8, 1.4) : chase(6, 2.4, 3, 10, .6),
    card: ['Fiets. Scooter. Busje.', 'Of de speedboot.'] },
  { dur: 4.2, hour: 21, rain: .6,
    go: () => { const c = drive('hatch', '#3d6fa5', lc(4) + 80, lc(3) + 2.3, Math.PI / 2); st.c = c; st.cam = V(lc(4) + 140, .8, lc(3) + 6);
      G.cars.damage.hit(c, 18, 1, { x: 1, z: 0 }); },
    keys: t => t < 2.6 ? { KeyW: 1 } : {},
    tick: t => { if (t > 2.6 && !st.fire) { st.fire = true; const c = st.c; G.cars.exit(true); G.cars.damage.ignite(c); G.npcs.spectacle(G.player.position, 'smoke', 30); } },
    cam: (t, k) => ({ pos: st.cam, look: (st.c?.dyn?.position || P()).clone().setY(1), fov: 42 }),
    cap: 'Deuken. Rook. Vuur. Wegwezen.' },
  { dur: 4, hour: 23, rain: 1,
    go: () => { drive('sport', '#c0392b', lc(7) + 2.3, -262, 0); const { police } = G;
      for (let i = 0; i < 3; i++) police.alarm(G.player.position, ''); police.level = Math.max(3, police.level); st.block = 0; },
    tick: t => { if (t > .05 && !st.block) { st.block = 1; G.story.cmd.place(); } },
    keys: t => ({ KeyW: 1, ShiftLeft: 1, KeyA: t > 2.1 && t < 2.6 ? 1 : 0, KeyD: t > 2.75 && t < 3.1 ? 1 : 0 }),
    cam: t => { const v = chase(6.5, 2, Math.sin(t * 7) * .15, 10, 1); v.fov = 66; return v; },
    card: ['De straat', 'kijkt terug'] },

  // ===== Fase 4 · story, crew en tegenstanders =====
  { dur: 4.2, hour: 20.5, rain: .3,
    go: () => { const o = L().koerOut, c = G.story.cast; stand(o.x, o.z + 3.2, Math.PI);
      c.renas.place(o.x - 1.2, o.z, 0); c.thomas.place(o.x + 1.2, o.z, 0); c.renas.face(o.x + 1.2, o.z); c.thomas.face(o.x - 1.2, o.z);
      speak('renas', 'Wie wist van de route? Jij, ik… en Thomas.'); },
    cam: (t, k) => { const o = L().koerOut, a = 2.3 + .7 * k; return { pos: V(o.x + Math.cos(a) * 3.8, 1.6, o.z + Math.sin(a) * 3.8), look: V(o.x, 1.5, o.z), fov: 44 }; },
    card: ['Vertrouw', 'niet iedereen'] },
  { dur: 4.2, hour: 21, rain: .2,
    go: () => { st.part = -1; },
    tick: t => {
      const part = Math.min(2, Math.floor(t / 1.4)), s = G.story, c = s.cast, l = L();
      if (part === st.part) return; st.part = part; if (part) flash(.2);
      if (part === 0) { const q = l.roof || l.busje; stand(q.x + 6, q.z + 6, 0); c.josh.place(q.x, q.z, 0, q.y || 0); s.drone.place(q.x, (q.y || 0) + 6, q.z); s.droneTo(q, 5.5, 1e9); st.q = q; }
      if (part === 1) { const cr = l.koer ? l.koer.crate : l.busje; stand(cr.x + 3, cr.z + 3, 0); c.lars.place(cr.x, cr.z, Math.PI, .6); st.q = cr; }
      if (part === 2) { const q = l.pond; stand(q.x + 5, q.z + 4, 0); c.milo.place(q.x + 1.6, q.z + .6, 0); s.poof(q.x + 1.6, q.z + .6, 2.6, 3); st.q = { x: q.x + 1.6, z: q.z + .6 }; }
    },
    cam: t => { const q = st.q || L().busje, s = G.story;
      if (t < 1.4) { const d = s.drone.pos; return { pos: V(q.x + 5, (q.y || 0) + 1.8, q.z + 5), look: d.clone(), fov: 50 }; }
      if (t < 2.8) return { pos: V(q.x + 1.8, 1, q.z + 1.6), look: V(q.x, .9, q.z), fov: 48 };
      const a = .6 + (t - 2.8); return { pos: V(q.x + Math.cos(a) * 5, 2, q.z + Math.sin(a) * 5), look: V(q.x, 1.3, q.z) }; },
    card: ['Bouw je crew', 'Josh · Lars · Milo'] },
  { dur: 4.2, hour: 23.2, rain: .5,
    go: () => { const f = L().depotFront, a = G.story.cast.adam; stand(f.x + 7, f.z + 7, 0); a.place(f.x, f.z, 0);
      speak('adam', 'Alle zones dicht. Elke kruising, elke brug.', 'portofoon'); },
    tick: (t, dt) => { const a = G.story.cast.adam, c = G.camera.position; a.face(c.x, c.z); a.update(dt, performance.now() / 1000, null); },
    cam: (t, k) => { const a = G.story.cast.adam, h = a.headPos(V(0, 0, 0)), d = 5 - 3.1 * ease(k);
      return { pos: V(h.x - d * .7, h.y - .55, h.z + d * .7), look: h.clone(), fov: 38 }; },
    card: ['De Handhaving', 'sluit aan'] },
  { dur: 4, hour: 23.4, rain: .5,
    go: () => { const f = L().depotFront, c = G.story.cast; stand(f.x - 6, f.z + 6, 0); c.thomas.place(f.x + 3, f.z - 2, 0);
      speak('thomas', 'Ik heb jullie allebei verkocht.', 'portofoon'); G.police.alarm(G.player.position, ''); },
    tick: t => { if (t > 3.2 && !st.fl) { st.fl = true; flash(.5, '#c0392b'); } },
    cam: (t, k) => { const f = L().depotFront, th = G.story.cast.thomas; return { pos: V(f.x + 10 - 7 * ease(k), 3 - 1.4 * k, f.z - 8 + 6 * ease(k)), look: V(th.x, 1.5, th.z), fov: 46 }; },
    cap: 'Thomas weet meer dan hij zegt.' },

  // ===== Fase 5 · activiteiten, finale, outro =====
  { dur: 5, hour: 14, rain: 0,
    go: () => { st.part = -1; st.list = ['gym', 'darts', 'barber', 'boutique', 'villa'].map(id => G.acts.spots[id]).filter(Boolean); },
    tick: t => {
      const n = st.list.length || 1, part = Math.min(n - 1, Math.floor(t / (5 / n)));
      if (part === st.part || !st.list.length) return; st.part = part; if (part) flash(.15);
      const s = st.list[part]; stand(s.x - s.normal.x * 3 + (s.normal.z ? 2 : 0), s.z - s.normal.z * 3 + (s.normal.x ? 2 : 0), 0);
      $('prCardP').textContent = s.name;
    },
    cam: t => { const s = st.list[Math.max(0, st.part)]; if (!s) return null;
      const n = s.normal, k = (t % (5 / st.list.length)) / (5 / st.list.length), d = 5.2 - 1.4 * k, gx = s.x + n.x * .7, gz = s.z + n.z * .7;
      return { pos: V(gx - n.x * d + n.z * 1.5, 2.3, gz - n.z * d + n.x * 1.5), look: V(gx, 2.6, gz), fov: 48 }; },
    card: ['Naast de missies', ''] },
  { dur: 7.2, hour: 23.6, rain: 1,
    go: () => { drive('super', '#ffc917', -250, lc(5) + 2.25, Math.PI / 2); const { police } = G;
      for (let i = 0; i < 4; i++) police.alarm(G.player.position, ''); police.level = 4; st.part = -1; },
    keys: { KeyW: 1, ShiftLeft: 1 },
    tick: t => { const part = Math.floor(t / 1.8); if (part !== st.part) { st.part = part; if (part) flash(.18); } },
    cam: t => { const p = P(), part = Math.floor(t / 1.8), u = (t % 1.8) / 1.8;
      if (part === 0) return { pos: p.clone().add(fwd(9 - 4 * u)).add(side(3)).setY(.5), look: p.clone().setY(.7), fov: 56 };
      if (part === 1) { const v = chase(3.4, .6, -1.4, 12, .8); v.fov = 74; return v; }
      if (part === 2) return { pos: p.clone().add(fwd(-6 + 10 * u)).setY(16), look: p.clone().add(fwd(4)), fov: 60 };
      return { pos: p.clone().add(side(-5 + 3 * u)).add(fwd(2)).setY(1.1), look: p.clone().add(fwd(3)).setY(.8), fov: 64 }; } },
  { dur: 8, hour: 23.8, rain: .8, outro: true,
    go: () => { black(true); fadeMusic(6); },
    keys: { KeyW: 1 },
    cam: (t, k) => { const v = chase(8 + 6 * k, 3 + 4 * k, 0, 10, 1); return v; } },
];

// ---------- the overlay ----------
function setCard(c) {
  const el = $('prCard');
  el.classList.remove('on'); void el.offsetWidth;
  if (!c) return;
  $('prCardH').textContent = c[0]; $('prCardP').textContent = c[1] || '';
  el.classList.add('on');
}
function setCap(t) { const el = $('prCap'); el.classList.remove('on'); void el.offsetWidth; if (t) { el.textContent = t; el.classList.add('on'); } }
function flash(dur = .3, color = '#fff') { const el = $('prFlash'); el.style.background = color; el.style.setProperty('--d', dur + 's'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
function social(user, text, views) {
  const el = $('prPost'); el.querySelector('b').textContent = '@' + user; el.querySelector('span').textContent = text; el.querySelector('em').textContent = views + ' views';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
function black(on) { $('prBlack').classList.toggle('on', on); $('prEnd').classList.toggle('on', on); }
function fadeMusic(sec) {
  if (!music) return;
  const v0 = music.volume, t0 = performance.now();
  const f = () => { const k = (performance.now() - t0) / (sec * 1000); music.volume = Math.max(0, v0 * (1 - k)); if (k < 1) requestAnimationFrame(f); else music.pause(); };
  f();
}

// ---------- the director ----------
function next() {
  si++; sh = SHOTS[si]; st = { t: 0 };
  if (!sh) { running = false; for (const k in G.keys) G.keys[k] = false; document.body.classList.remove('rolling'); return; }
  setCard(sh.card); setCap(sh.cap);
  $('prPost').classList.remove('on');
  sh.go?.();
}
function stepShot(dt) {
  if (!running) return;
  T += dt; st.t += dt;
  if (st.t >= sh.dur) { next(); if (!sh) return; }
  const t = st.t, { phone, life, player, police, keys } = G;
  // the clock and the weather, held where the shot wants them
  const hour = sh.hourAt ? sh.hourAt(t) : sh.hour, day = Math.floor(phone.clock / 1440);
  phone.clock = day * 1440 + hour * 60;
  life.rain = life.rainTarget = sh.rain; life.nextWeather = phone.clock + 600;
  player.hp = G.maxHp; player.safeT = 99; police.bustT = 0;
  const k = typeof sh.keys === 'function' ? sh.keys(t) : sh.keys || {};
  for (const c of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft']) keys[c] = !!k[c];
  sh.tick?.(t, dt);
  $('prBar').style.width = (100 * T / TOTAL).toFixed(2) + '%';
}
function viewShot() {
  if (!running || !sh?.cam) return null;
  return sh.cam(st.t, clamp(st.t / sh.dur));
}
const TOTAL = SHOTS.reduce((s, x) => s + x.dur, 0);

function play() {
  T = 0; si = -1; running = true;
  black(false); $('prStart').classList.remove('on'); document.body.classList.add('rolling');
  if (music) { music.currentTime = 0; music.volume = .9; music.play().catch(() => {}); }
  G.audio.setMusic(.12);                                // the car radio stays under the trailer song
  next();
}
function stop() { running = false; for (const k in G.keys) G.keys[k] = false; black(true); document.body.classList.remove('rolling'); fadeMusic(.8); }

// ---------- start: the city gets built after the first click (sound needs that click) ----------
async function boot() {
  const btn = $('prGo');
  btn.disabled = true; btn.querySelector('span').textContent = 'Stad wordt gebouwd…';
  music = new Audio('Intro.mp3'); music.preload = 'auto';
  try { await import('./main.js'); } catch (err) { window.showErr?.(err.message); return; }
  G = window.__game.promo; V = (x, y, z) => new G.THREE.Vector3(x, y, z);
  G.start();
  G.police.bust = () => {};                              // nobody gets picked up in a trailer
  G.story.done = true; G.story.steps = null;             // and the story keeps its own missions to itself
  G.step = stepShot; G.view = viewShot;
  document.body.classList.add('ready');
  play();
}
$('prGo').addEventListener('click', boot);
$('prAgain').addEventListener('click', () => { if (G) play(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && running) stop(); });
