import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, lineC, districtAt, hwyNode, HWY_X, HWY_Z } from './world.js';
import { Actor, Drone, Smoke, makeCrate, makeGate, makeBarrier } from './crew.js';
import { STORY_JOBS } from './phone.js';

// The story "Hoogspanning": you arrive from Morocco with nothing, and work your way up between
// Binas (the underworld), Thomas (the informant you can never quite trust), Josh + drone Kraai,
// Lars (small, through every gap), Milo (smoke and illusions) and commandant Adam (the handhaving).
// Eight chapters, each split into parts: a part is a cutscene and/or a mission, a list of steps
// (say / sms / cut / go / hold / until / wait / do / title). Progress is saved per part: getting
// busted restarts only the part you were on.
//   cut: a cinematic shot list (crane, orbit, dolly) with subtitles, letterbox on, Space skips
export const STORY_KEY = 'accu-asphalt-hoogspanning';
export const TITLES = ['', 'Oversteek & Eerste Vonken', 'Ogen in de Lucht', 'Door het Kiergat', 'Rook & Spiegelbeeld',
  'Snelweg onder Druk', 'Dubbelspel', 'Storm op Alle Fronten', 'Eindafrekening'];
export const REWARD = [0, 300, 900, 1400, 1800, 2500, 2200, 3000, 6000];
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = k => k * k * (3 - 2 * k);

export const CAST = {
  renas:  { name: 'Binas', role: 'De onderwereld', color: '#c0392b', init: 'B', voice: { pitch: .75, rate: .95, voice: 1 }, bab: .75 },
  thomas: { name: 'Thomas', role: 'Informant', color: '#8d949c', init: 'T', voice: { pitch: 1.05, rate: 1.2, voice: 2 }, bab: 1.05 },
  josh:   { name: 'Josh', role: 'Hacker · drone Kraai', color: '#2fb3e0', init: 'J', voice: { pitch: 1.15, rate: 1.15, voice: 0 }, bab: 1.15 },
  lars:   { name: 'Lars', role: 'Klein, snel, brutaal', color: '#e0533d', init: 'L', voice: { pitch: 1.9, rate: 1.2, voice: 2 }, bab: 1.7 },
  milo:   { name: 'Milo', role: 'Tovenaar · rook en licht', color: '#7b3fe4', init: 'M', voice: { pitch: .9, rate: .85, voice: 1 }, bab: .9 },
  adam:   { name: 'Adam', role: 'Commandant Handhaving', color: '#1d2a44', init: 'A', voice: { pitch: .5, rate: .9, voice: 3 }, bab: .6 },
  me:     { name: 'Jij', role: '', color: '#3ddc84', init: '·' },
};

// ---------- the conversation box over the game (speaker, typewriter text, Space to continue) ----------
class Dialogue {
  constructor(audio, player) {
    this.audio = audio; this.player = player; this.on = false;
    this.el = document.createElement('div'); this.el.id = 'dlg';
    this.el.innerHTML = '<div class="sp"><i></i><div><b></b><small></small></div></div><p></p><span class="nx"><b>Spatie</b> verder</span>';
    document.body.appendChild(this.el);
    [this.av, this.nm, this.via, this.tx] = ['.sp i', '.sp b', '.sp small', 'p'].map(s => this.el.querySelector(s));
  }
  start(lines, { radio = false, cine = false, done } = {}) {
    this.stop();
    this.lines = lines.filter(Boolean).map(l => typeof l[1] === "function" ? [l[0], l[1](), l[2]] : l); this.i = -1; this.radio = radio; this.done = done; this.on = true;
    this.el.classList.add('on'); this.el.classList.toggle('radio', radio && !cine); this.el.classList.toggle('cine', cine);
    this.next();
  }
  next() {
    if (++this.i >= this.lines.length) return this.end();
    const [who, text, via] = this.lines[this.i], c = CAST[who];
    Object.assign(this, { who, text, shown: 0, t: 0 });
    this.av.textContent = c.init; this.av.style.background = c.color;
    this.nm.textContent = c.name; this.via.textContent = via || c.role;
    this.el.style.setProperty('--c', c.color);
    this.tx.textContent = '';
    if (c.voice) {
      const v = via ? { ...c.voice, vol: .8 } : c.voice;
      if (!this.audio.say(text, { ...v, urgent: true })) this.audio.babble(this.player.position.x, this.player.position.z, c.bab, Math.min(16, 4 + text.split(' ').length));
    }
  }
  key() {
    if (!this.on || this.radio) { this.onSkip?.(); return; }          // a cutscene: Space skips it (story.js)
    if (this.shown < this.text.length) this.shown = this.text.length;
    else { this.audio.play('tap'); this.next(); }
  }
  update(dt) {
    if (!this.on) return;
    this.t += dt;
    const n = Math.min(this.text.length, this.shown + dt * 46);
    if ((n | 0) !== (this.shown | 0)) this.tx.textContent = this.text.slice(0, n | 0);
    this.shown = n;
    if (this.radio && this.t > 1.8 + this.text.length * .055) this.next();
  }
  end() { this.on = false; this.el.classList.remove('on'); const d = this.done; this.done = null; d?.(); }
  stop() { if (!this.on) return; this.on = false; this.done = null; this.el.classList.remove('on'); }
}

// ---------- commandant Adam: escalation on top of the BOAs ----------
// From three stars on (two during a story escape) he closes the crossing ahead of you: a red-white
// barrier plus two BOAs on post. Once you are clean for a while the roadblocks are cleared again.
class Commandant {
  constructor(s) { this.s = s; this.blocks = []; this.cool = 6; this.calm = 0; this.said = 0; }
  update(dt) {
    const { police, player } = this.s;
    if (!this.s.flags.adam) return;
    this.cool -= dt;
    // in De Rijke Stad Adam closes the roads one star sooner
    const inStad = districtAt(player.position.x, player.position.z) === 'stad';
    const want = police.level >= 3 || (police.level >= 2 && (this.s.escape || inStad));
    if (want && this.cool <= 0 && this.blocks.length < (police.level >= 4 ? 3 : 2)) this.cool = this.place() ? 20 - police.level * 2 : 3;
    if (police.level === 0) { if ((this.calm += dt) > 12 && this.blocks.length) this.clear(); } else this.calm = 0;
    const p = player.position;
    for (const b of [...this.blocks]) if (Math.hypot(b.x - p.x, b.z - p.z) > 170) this.remove(b);
    if (this.adam.root.visible) this.adam.update(dt, performance.now() / 1000, p);
  }
  get adam() { return this.s.cast.adam; }
  // the crossing 30–85 m ahead of where you are heading
  place() {
    const { police, player, world } = this.s, p = player.position;
    let dx = police.pv.x, dz = police.pv.z, sp = Math.hypot(dx, dz);
    if (sp < 1) { dx = Math.sin(player.heading); dz = Math.cos(player.heading); sp = 1; }
    dx /= sp; dz /= sp;
    let best = null, bs = -1e9;
    const alt = this.s.alt, spots = [];
    if (alt) for (const n of alt.nodes) { if (n.nb.length >= 3) spots.push({ x: n.x, z: n.z, ok: true }); }   // the low-poly crossings
    else for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) spots.push({ x: lineC(i), z: lineC(j), ok: !hwyNode(i, j) });
    for (const sp of spots) {
      const x = sp.x, z = sp.z, ox = x - p.x, oz = z - p.z, d = Math.hypot(ox, oz);
      if (!sp.ok || d < 30 || d > 85 || this.blocks.some(b => Math.hypot(b.x - x, b.z - z) < 20)) continue;
      const dot = (ox * dx + oz * dz) / d;
      if (dot < .55) continue;
      const sc = dot * 2 - Math.abs(d - 55) / 40;
      if (sc > bs) { bs = sc; best = { x, z, ox, oz }; }
    }
    if (!best) return false;
    // the barrier stands across the arm you come in on, 9 m before the middle of the crossing
    const alongX = Math.abs(best.ox) > Math.abs(best.oz), sg = alongX ? Math.sign(best.ox) : Math.sign(best.oz);
    const bx = alongX ? best.x - sg * 9 : best.x, bz = alongX ? best.z : best.z - sg * 9, L = 10.5;
    const mesh = makeBarrier(L, alongX); mesh.position.set(bx, 0, bz); this.s.scene.add(mesh);
    const col = alongX ? world.collider(bx - .2, bx + .2, bz - L / 2, bz + L / 2, 1.1) : world.collider(bx - L / 2, bx + L / 2, bz - .2, bz + .2, 1.1);
    const face = alongX ? (sg > 0 ? -Math.PI / 2 : Math.PI / 2) : (sg > 0 ? Math.PI : 0);
    const posts = [-1, 1].map(s => {
      const px = alongX ? bx + sg * 1.4 : bx + s * (L / 2 + 1.2), pz = alongX ? bz + s * (L / 2 + 1.2) : bz + sg * 1.4;
      return police.addPost(px, pz, face);
    });
    const b = { x: bx, z: bz, mesh, col, posts };
    this.blocks.push(b);
    if (!this.adam.root.visible) {                          // the commandant himself stands at the first one
      const ax = alongX ? bx + sg * 2.6 : bx + 2, az = alongX ? bz + 2 : bz + sg * 2.6;
      this.adam.place(ax, az, face); b.adam = true;
    }
    const lines = ['Wegversperring staat. Hij komt er niet door.', 'Kruising is dicht. Alle eenheden: insluiten.', 'Ik zie hem op de camera. Zet de weg dicht.'];
    const line = lines[this.said++ % lines.length];
    this.s.hud.toast(`Adam: "${line}"`);
    this.s.audio.play('radio', bx, bz);
    this.s.audio.say(line, { ...CAST.adam.voice, vol: .7 });
    return true;
  }
  remove(b) {
    this.s.scene.remove(b.mesh); b.col.off = true;
    for (const p of b.posts) p.keep = false;
    if (b.adam) this.adam.hide();
    this.blocks.splice(this.blocks.indexOf(b), 1);
  }
  clear() { for (const b of [...this.blocks]) this.remove(b); }
}

export class Story {
  constructor(o) {
    Object.assign(this, o);       // scene, world, player, police, phone, economy, npcs, hud, audio, cameras, bikes, cars, theft
    this.ch = 1; this.part = 0; this.done = false; this.crew = { josh: false, lars: false, milo: false }; this.flags = {};
    this.load();
    this.t = 0; this.nextAt = 5; this.steps = null; this.si = 0; this.mission = false; this.view = null; this.cutting = null;
    this.escape = false; this.working = false; this.temp = []; this.smokes = []; this.cool = { josh: 0, milo: 0, unlock: 0 };
    this.dlg = new Dialogue(this.audio, this.player);
    this.dlg.onSkip = () => this.skipCut();
    this.cmd = new Commandant(this);
    this.cast = {}; for (const k of ['renas', 'thomas', 'josh', 'lars', 'milo', 'adam']) this.cast[k] = new Actor(this.scene, k);
    this.drone = new Drone(this.scene);
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
    this.where();
    this.buildProps();
    this.buildDom();
    // Adam's heavier patrols: one extra BOA for every chapter you got past
    for (let k = 3; k < Math.min(this.ch, 9); k += 2) this.police.spawnPatrol((k >> 1) % 2 ? 'dorp' : 'stad');
    if (this.crew.lars) { this.player.crewBonus = 1; this.economy.apply(); }
    // Josh's drone opens locks from a distance (theft.js asks before the lock minigame)
    this.theft.remoteUnlock = () => {
      if (!this.crew.josh || this.cool.unlock > 0) return false;
      this.cool.unlock = 25; this.droneTo(this.player.position, 3.2, 2);
      return true;
    };
    this.hangouts();
  }
  get act() { return this.ch; }                                   // older code asks for the act

  // ---------- places ----------
  where() {
    const sp = this.world.spots, ph = this.phone, fs = (x, z) => ph.freeSpot(x, z);
    const k = sp.koer, d = sp.depot;
    this.L = {
      safe: ph.places.safe,
      busje: sp.busje ? fs(sp.busje.x - 2.6, sp.busje.z) : ph.places.safe,
      fire: sp.fireEscape || ph.places.kluis,
      roof: sp.roof || null,
      koerOut: k ? k.out : ph.places.safe, koerIn: k ? k.inside : ph.places.safe,
      pond: sp.pond || ph.places.hide,
      depotFront: d ? d.front : ph.places.heler,
    };
    if (k) { const x0 = k.x - 8, z0 = k.z - .5; this.L.koer = { x0, z0, crate: { x: k.out.x + 3.2, z: k.out.z - 1.2 } }; }
    // Thomas' side street: a free spot a little way from the fire escape in the old alleys
    const f = this.L.fire; this.L.side = fs(f.x + 9, f.z + 3);
  }
  // a landmark of the map you are on (pois.js type), or a fallback
  poiName(type) { return this.world.pois.find(q => q.type === type)?.name || ''; }
  poi(type, fb) { const p = this.world.pois.find(q => q.type === type); return p ? (p.src || { x: p.x, z: p.z }) : (fb || this.L.safe); }
  buildProps() {
    const sp = this.world.spots;
    if (this.L.koer) {
      this.crate = makeCrate(); this.crate.position.set(this.L.koer.crate.x, 0, this.L.koer.crate.z); this.scene.add(this.crate);
      this.world.collider(this.L.koer.crate.x - .45, this.L.koer.crate.x + .45, this.L.koer.crate.z - .35, this.L.koer.crate.z + .35, .6);
    }
    this.gates = {};
    if (sp.koer) this.gates.koer = this.gate(sp.koer, false);
    if (sp.depot) this.gates.depot = this.gate(sp.depot, true);
    if (this.flags.koerOpen) this.openGate('koer', true);
    if (this.flags.depotOpen) this.openGate('depot', true);
    if (this.beacon) return;
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 8, 28, 1, true),
      new THREE.MeshBasicMaterial({ color: '#b48cff', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }));
    this.beacon.visible = false; this.scene.add(this.beacon);
  }
  gate(s, alongZ) {
    const g = makeGate(s.w - .1, alongZ ? 2.8 : 2.5, alongZ ? '#8b9298' : '#4a5560', alongZ);
    g.position.set(s.x, 0, s.z); this.scene.add(g);
    return { g, s, alongZ, open: 0, want: 0 };
  }
  openGate(id, now) {
    const g = this.gates[id]; if (!g) return;
    g.s.gate.off = true; g.want = 1; if (now) g.open = 1;
    this.flags[id + 'Open'] = true; this.save();
    if (!now) this.audio.play('clank', g.s.x, g.s.z);
  }
  closeGate(id) {
    const g = this.gates[id]; if (!g || !g.want) return;
    g.s.gate.off = false; g.want = 0;
    this.flags[id + "Open"] = false; this.save();
    this.audio.play("clank", g.s.x, g.s.z);
  }
  // Another map (the low-poly test world): its own places, yard and depot (world.spots and the
  // phone's places are already swapped by lowpoly.js). A job in progress is called off; the gates
  // follow what the story has saved, the crew moves to their spots on this map.
  useAlt(alt) {
    if (this.mission) this.fail('Missie afgebroken · je bent van stad gewisseld');
    this.dlg.stop(); this.steps = null; this.onEnd = null; this.view = null;
    this.cmd.clear();
    for (const g of Object.values(this.gates)) this.scene.remove(g.g);
    if (this.crate) this.scene.remove(this.crate);
    const keep = { L: this.L, gates: this.gates, crate: this.crate };
    const back = alt ? alt.story : this.cityProps;
    if (alt) this.cityProps = keep; else if (this.alt) this.alt.story = keep;
    this.alt = alt;
    if (back) {
      Object.assign(this, back);
      for (const g of Object.values(this.gates)) this.scene.add(g.g);
      if (this.crate) this.scene.add(this.crate);
    } else { this.crate = null; this.where(); this.buildProps(); }
    for (const [id, g] of Object.entries(this.gates)) {
      const open = !!this.flags[id + 'Open'];
      g.s.gate.off = open; g.want = g.open = open ? 1 : 0;
      const o = open ? g.s.w - .3 : 0;
      if (g.alongZ) g.g.position.z = g.s.z + o; else g.g.position.x = g.s.x - o;
    }
    for (const c of Object.values(this.cast)) c.hide();
    this.drone.hide();
    this.hangouts();
  }

  // the crew where you can find them between jobs
  hangouts() {
    const c = this.cast;
    if (this.flags.metBinas) c.renas.place(this.L.busje.x, this.L.busje.z, 0);
    if (this.flags.metThomas && !this.flags.thomasGone) c.thomas.place(this.L.side.x, this.L.side.z, Math.PI / 2);
    if (this.crew.josh && this.L.roof) c.josh.place(this.L.roof.x, this.L.roof.z, 0, this.L.roof.y);
    if (this.crew.lars && this.L.koer) c.lars.place(this.L.koer.crate.x, this.L.koer.crate.z, Math.PI, .6);
    if (this.crew.milo) c.milo.place(this.L.pond.x, this.L.pond.z, Math.PI / 2);
    if (this.crew.josh) { const p = this.player.position; this.drone.place(p.x, p.y + 6, p.z); }
  }

  // ---------- DOM: objective card, crew chips, big title ----------
  buildDom() {
    const hud = document.getElementById('hud');
    this.card = document.createElement('div'); this.card.id = 'storyCard'; hud.appendChild(this.card);
    this.chips = document.createElement('div'); this.chips.id = 'crew'; hud.appendChild(this.chips);
    this.big = document.createElement('div'); this.big.id = 'bigtitle'; document.body.appendChild(this.big);
  }
  title(text, sub) {
    this.big.innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    this.big.classList.remove('on'); void this.big.offsetWidth; this.big.classList.add('on');
    clearTimeout(this.bigT); this.bigT = setTimeout(() => this.big.classList.remove('on'), 3600);
    this.audio.play('chime');
  }

  // ---------- running steps ----------
  get talking() { return (this.dlg.on && !this.dlg.radio) || !!this.cutting; }
  // Binas' phone jobs: the first two are mission 1A; after that they wait until the story is done
  get holdJobs() { return !this.done && !(this.ch === 1 && this.part <= 1); }
  run(steps, mission) { this.steps = steps.filter(Boolean); this.si = -1; this.mission = mission; this.next(); }
  next() {
    this.stepT = 0; this.prog = 0;
    while (this.steps && ++this.si < this.steps.length) {
      const s = this.steps[this.si];
      if (s.do) { s.do(); if (!this.steps) return; continue; }
      if (s.title) { this.title(s.title, s.sub); continue; }
      if (s.sms) { this.phone.later(s.sms, s.lines, 1.4, s.wait ? () => this.next() : null, true); if (s.wait) return; continue; }
      if (s.cut) { this.startCut(s); return; }
      if (s.say) {
        if (!s.radio) { if (this.cars.driving) this.cars.exit(true); if (this.phone.open) this.phone.close(); }
        this.dlg.start(s.say, { radio: s.radio, done: () => this.next() });
        if (!s.radio) { this.camPos.copy(this.lastCam || this.player.position); this.camLook.copy(this.player.position).y += 1.5; }
        return;
      }
      return;                                                   // go / hold / until / wait: ticked in update()
    }
    if (this.steps) { const end = this.onEnd; this.steps = null; this.onEnd = null; end?.(); }
  }
  get step() { return this.steps?.[this.si]; }
  dist(q) { const p = this.player.position; return q ? Math.hypot(p.x - q.x, p.z - q.z) : 1e9; }

  // ---------- cutscenes ----------
  // s.cut(): a list of shots { dur, at(k) → { pos, look } }; s.lines: subtitles that run along (and
  // are spoken). It ends when both the shots and the lines are through; Space skips the lot.
  startCut(s) {
    if (this.phone.open) this.phone.close();
    if (s.park && this.cars.driving) this.cars.exit(true);
    const shots = s.cut().filter(Boolean);
    this.cutting = { shots, i: 0, t: 0, lines: !s.lines?.length };
    if (s.chapter) this.title(`Hoofdstuk ${this.ch}`, TITLES[this.ch]);
    if (s.lines?.length) this.dlg.start(s.lines, { radio: true, cine: true, done: () => { if (this.cutting) this.cutting.lines = true; } });
  }
  skipCut() { if (!this.cutting) return; this.dlg.stop(); this.endCut(); }
  endCut() { this.cutting = null; this.view = null; this.next(); }
  cutCam(dt) {
    const c = this.cutting, sh = c.shots[Math.min(c.i, c.shots.length - 1)];
    if (!sh) { if (c.lines) this.endCut(); return; }
    c.t += dt;
    const k = ease(Math.min(1, c.t / sh.dur)), v = sh.at(k);
    this.view = { pos: v.pos, look: v.look };
    if (c.t >= sh.dur) {
      if (c.i < c.shots.length - 1) { c.i++; c.t = 0; }
      else if (c.lines) this.endCut();
      else c.t = sh.dur;                                      // hold the last frame until the lines are done
    }
  }
  // shot helpers: around a point, from one place to another, straight down onto a point
  orbit(c, r, h, a0, a1, dur, ly = 1.4) { return { dur, at: k => { const a = a0 + (a1 - a0) * k; return { pos: V(c.x + Math.cos(a) * r, (c.y || 0) + h, c.z + Math.sin(a) * r), look: V(c.x, (c.y || 0) + ly, c.z) }; } }; }
  dolly(from, to, look, dur, look2) { const l2 = look2 || look; return { dur, at: k => ({ pos: from.clone().lerp(to, k), look: look.clone().lerp(l2, k) }) }; }
  crane(c, h0, h1, r, a, dur) { return { dur, at: k => { const h = h0 + (h1 - h0) * k, rr = r * (.4 + .6 * k); return { pos: V(c.x + Math.cos(a) * rr, h, c.z + Math.sin(a) * rr), look: V(c.x, 1.2, c.z) }; } }; }
  me() { const p = this.player.position; return { x: p.x, z: p.z, y: p.y }; }
  mid(a, b) { return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; }

  tick(dt) {
    this.working = false;
    const s = this.step; if (!s || this.cutting || this.dlg.on && !this.dlg.radio) return;
    if (s.say || s.sms || s.cut) return;
    this.stepT += dt;
    const lvl = this.police.level;
    if (s.wait !== undefined) { if (this.stepT >= s.wait) this.next(); return; }
    if (s.go) {
      const q = s.pos(), d = this.dist(q);
      this.cardState = { text: s.go, d, warn: s.clean && lvl > 0 && d < 30 ? "Eerst de BOA's kwijt" : s.need && !s.need() ? s.needText : '' };
      if (d < (s.r || 4) && (!s.clean || lvl === 0) && (!s.need || s.need())) this.next();
      return;
    }
    if (s.hold) {
      const q = s.pos(), d = this.dist(q), inside = d < s.r;
      if (inside) { this.prog += dt / s.time; this.working = !!s.act; s.tick?.(dt, this.prog); }
      this.cardState = { text: s.hold, d, prog: this.prog, warn: inside ? '' : 'Blijf dichterbij' };
      if (this.prog >= 1) { s.done?.(); this.next(); }
      return;
    }
    if (s.until) {
      const q = s.pos?.();
      this.cardState = { text: typeof s.until === 'function' ? s.until() : s.until, d: q ? this.dist(q) : null, warn: s.warn?.() || '' };
      if (s.test(dt)) this.next();
    }
  }

  // ---------- chapters and their parts ----------
  parts(n) { return this['ch' + n]?.() || []; }
  get partName() { return this.curName || ''; }
  startPart() {
    const list = this.parts(this.ch), P = list[this.part];
    if (!P) { this.finishChapter(); return; }
    this.curName = P.name;
    this.save();
    if (this.ch >= 4 && this.part === 0 && !this.addedFor?.[this.ch]) { (this.addedFor ||= {})[this.ch] = true; this.police.spawnPatrol(this.ch % 2 ? 'dorp' : 'stad'); }
    this.gatesAtStart = Object.fromEntries(Object.keys(this.gates).map(id => [id, !!this.flags[id + 'Open']]));
    this.onEnd = () => this.finishPart();
    this.run(P.steps, P.mission !== false);
  }
  finishPart() {
    this.cleanup(); this.mission = false;
    const list = this.parts(this.ch);
    if (this.part + 1 < list.length) {
      const P = list[this.part];
      this.part++; this.nextAt = this.t + 8; this.save();
      if (P.mission !== false && /Missie/.test(P.name)) this.hud.passed?.('Missie geslaagd', P.name);
      return;
    }
    this.finishChapter();
  }
  finishChapter() {
    const n = this.ch, pay = REWARD[n];
    if (pay) { this.economy.cash += pay; this.economy.earned += pay; this.economy.save(); this.hud.cash(this.economy.cash, true); this.audio.play('cash'); }
    if (n >= 8) { this.done = true; this.hud.passed?.('Hoogspanning · verhaal voltooid', `+${euro(pay)}`); }
    else { this.ch = n + 1; this.part = 0; this.nextAt = this.t + 35; this.hud.passed?.(`Hoofdstuk ${n} voltooid`, `${TITLES[n]} · +${euro(pay)}`); }
    this.save();
    this.phone.nextAt = this.phone.t + 60;
  }
  fail(why) {
    if (!this.mission) return;
    this.dlg.stop(); this.view = null; this.cutting = null; this.steps = null; this.onEnd = null; this.mission = false;
    this.cleanup(true);
    // gates the failed job opened slide shut again, so a retry starts like the first try
    for (const id of Object.keys(this.gates)) if (!this.gatesAtStart?.[id]) this.closeGate(id);
    this.nextAt = this.t + 15;
    setTimeout(() => this.hud.toast(why || 'Missie mislukt · Binas belt je zo terug'), 3200);
  }
  onBust() { this.fail('Missie mislukt · Adam had je te pakken. Binas belt je zo.'); }
  // posts, smoke, the prototype bike if you lost it: everything of a job goes back
  cleanup(failed) {
    for (const b of this.temp) b.keep = false;
    this.temp = [];
    this.escape = false; this.working = false; this.cardState = null;
    for (const c of this.cameras.list) if (c.jammed > 60) c.jammed = 3;
    if (failed && this.proto && !this.proto.owned) {
      if (this.player.bike === this.proto) this.player.dismount();
      this.scene.remove(this.proto.mesh); this.bikes.list.splice(this.bikes.list.indexOf(this.proto), 1); this.proto = null;
    }
    this.hangoutsReset();
  }
  hangoutsReset() {
    const c = this.cast;
    for (const k of ['lars', 'milo']) if (!this.crew[k]) c[k].hide();
    if (!this.flags.metThomas || this.flags.thomasGone) c.thomas.hide();
    if (!this.flags.metBinas) c.renas.hide();
    if (!this.crew.josh) { c.josh.hide(); this.drone.hide(); }
    this.hangouts();
  }
  post(x, z, tx, tz) { const b = this.police.addPost(x, z, Math.atan2(tx - x, tz - z)); this.temp.push(b); return b; }
  poof(x, z, r = 2.2, life = 3.5) { this.smokes.push(new Smoke(this.scene, this.world, x, z, r, life)); this.audio.play('stab', x, z); }
  droneTo(q, y = 5.5, hold = 0) { this.drone.task = { x: q.x, z: q.z, y: (q.y || 0) + y, until: this.t + hold }; this.drone.beam.visible = true; }
  droneFollow() { this.drone.task = null; this.drone.beam.visible = false; }
  dusk() { const c = this.phone.clock, h = (c / 60) % 24; if (h < 19.5 || h > 23.5) this.phone.clock = c - h * 60 + (h > 23.5 ? 24 * 60 : 0) + 20 * 60; }

  // ======================= Hoofdstuk 1 · Oversteek & Eerste Vonken (Het Dorp) =======================
  ch1() {
    const L = this.L, c = this.cast, ph = this.phone;
    const market = () => this.poi('market', L.fire);
    return [
      { name: 'Cutscene · De Aankomst', mission: false, steps: [
        { cut: () => { const m = this.me(); return [this.crane(m, 34, 6, 28, .7, 6.5), this.orbit(m, 4.2, 1.7, .7, 2.3, 7), this.dolly(V(m.x + 9, 1.2, m.z - 6), V(m.x + 3, 1.5, m.z - 2), V(m.x, 1.5, m.z), 5.5)]; },
          chapter: true, lines: [['me', 'Tanger. Drie weken geleden. Een bootje, veertig man, één motor die het bijna niet hield.', 'herinnering'],
            ['me', 'Nu sta ik hier. Regen. Klinkers. Een telefoon met één nummer erin.', 'herinnering'],
            ['me', 'Geen dak boven mijn hoofd. Geen netwerk. Alleen de straat.', 'herinnering']] },
        { do: () => this.hud.toast('Je telefoon trilt · druk P') },
      ] },
      { name: 'Missie 1A · Kleingeld op Klinkers', mission: false, steps: [
        { until: () => `Doe klussen voor Binas via je telefoon (P) · ${Math.min(2, ph.mi)}/2`, test: () => ph.mi >= Math.min(2, STORY_JOBS) },
      ] },
      { name: 'Missie 1B · De Tip van Thomas', steps: [
        { go: 'Iemand fluit naar je vanuit een zijstraat in de oude steegjes', pos: () => L.side, r: 4, clean: true },
        { do: () => { const p = this.player.position; c.thomas.place(L.side.x + 1.6, L.side.z + .8, 0); c.thomas.face(p.x, p.z); } },
        { cut: () => [this.orbit(this.mid(this.me(), c.thomas), 4.6, 1.7, -.4, .9, 5.5)], lines: [['thomas', 'Psst. Jij. Ja, jij, met die natte schoenen.']] },
        { say: [['thomas', 'Thomas. Ik hoor dingen, ik zie dingen. En soms verkoop ik ze.'],
          ['me', 'Wat wil je van mij?'],
          ['thomas', 'Op de markt staat een e-bike met een accu van zeshonderd euro. De eigenaar zit aan de koffie.'],
          ['thomas', 'Tien procent voor mij. En kijk uit: hier filmt iedereen alles.']] },
        { do: () => { this.flags.metThomas = true; this.save(); this.bp0 = this.player.backpack.length;
          if (this.bp0 >= this.player.capacity) this.hud.toast('Je rugzak is vol · verkoop eerst iets bij de heler'); } },
        { until: 'Jat een accu bij de markt', pos: market, test: () => this.player.backpack.length > this.bp0 && this.dist(market()) < 70,
          warn: () => this.player.backpack.length >= this.player.capacity ? 'Rugzak vol · eerst verkopen' : '' },
        { say: [['thomas', 'Mooi. Zag je die telefoons? Morgen sta je online. Wegwezen.', 'telefoon']], radio: true },
        { go: 'Breng de accu naar het zwarte busje bij de lounge', pos: () => L.busje, r: 6, clean: true },
        { do: () => c.renas.place(L.busje.x, L.busje.z, 0) },
        { cut: () => [this.orbit(L.busje, 8, 2.4, 2.2, 3.4, 5), this.dolly(V(L.busje.x - 5, 1.3, L.busje.z + 4), V(L.busje.x - 2.5, 1.6, L.busje.z + 2), V(L.busje.x, 1.6, L.busje.z), 4)],
          lines: [['me', 'Een zwart busje. Getinte ramen. De motor draait.', 'binnen']] },
        { say: [['renas', 'Jij bent de nieuwe. Uit Tanger, hoor ik.'],
          ['renas', 'Je hand trilde niet bij die markt. Dat zie ik graag.'],
          ['me', 'Ik wil werken.'],
          ['renas', 'Werken doet iedereen. Ik zoek iemand die koel blijft als het heet wordt.'],
          ['renas', 'Het echte werk begint pas als je tegen druk kunt. En die Thomas: gebruik hem. Vertrouw hem nooit.']] },
        { do: () => { this.flags.metBinas = true; this.save(); } },
      ] },
    ];
  }

  // ======================= Hoofdstuk 2 · Ogen in de Lucht (De Rijke Stad) =======================
  ch2() {
    const L = this.L, c = this.cast;
    const st = this.poi('station', L.fire);
    const cams = this.cameras.list.filter(k => districtAt(k.x, k.z) === 'stad').sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z));
    const pick = (cams.length >= 3 ? cams : [...this.cameras.list].sort((a, b) => this.dist(a) - this.dist(b))).slice(0, 3);
    const camSteps = i => { const cam = pick[i]; return cam ? [
      { do: () => this.droneTo(cam, 5, 1e9) },
      { hold: `Blijf bij Kraai · camera ${i + 1}/3 op zwart`, pos: () => cam, r: 14, time: 6, act: true, done: () => { cam.jammed = 900; this.audio.play('click'); this.hud.toast(`Camera ${i + 1}/3 is blind`); } },
    ] : []; };
    const c3 = pick[2] || pick[0] || st;
    return [
      { name: 'Missie 2A · Dode Hoeken', steps: [
        { sms: 'renas', lines: ['Ik stuur je naar iemand. Josh. Hij ziet alles wat Adam ziet, en meer.', 'Hij zit op een dak in de oude steegjes. Loop naar de brandtrap.'] },
        { do: () => { if (L.roof) c.josh.place(L.roof.x, L.roof.z, 0, L.roof.y); this.drone.place(L.roof ? L.roof.x + 1 : L.fire.x, (L.roof?.y || 0) + .4, L.roof ? L.roof.z : L.fire.z); this.drone.task = { ...(L.roof || L.fire), y: (L.roof?.y || 0) + .4, until: 1e9 }; } },
        { go: 'Ga naar de brandtrap in de oude steegjes', pos: () => L.fire, r: 4, clean: true },
        { do: () => this.droneTo({ x: L.fire.x, z: L.fire.z, y: (L.roof?.y || 0) }, 14, 8) },
        { cut: () => { const r = L.roof || L.fire; return [this.crane({ x: r.x, z: r.z }, 3, 26, 14, 1.1, 6), this.orbit(this.drone.pos, 6, 3, 0, 1.4, 5, 0)]; }, chapter: true,
          lines: [['josh', 'Kraai, opstijgen.'], ['josh', 'Kijk. Elke camera, elke voorbijganger met een telefoon. Zo snel pikken ze je op.']] },
        { say: [['josh', 'Yo. Ik ben Josh. En dat daarboven is Kraai.'],
          ['me', 'En wat moet ik doen?'],
          ['josh', 'Rond het station hangen drie camera\'s die Adam vorige week heeft laten ophangen. Jij loopt waar Kraai vliegt.'],
          ['josh', 'Blijf dichtbij, dan zet ik ze één voor één op zwart. En doe normaal: als een BOA je ziet rondhangen, is het klaar.']] },
        ...camSteps(0), ...camSteps(1),
        // Cutscene 5: a post that was not in the plan
        { do: () => { this.post(c3.x + 9, c3.z + 4, c3.x, c3.z); this.post(c3.x + 10.5, c3.z + 2, c3.x, c3.z); this.droneTo(c3, 7, 4); } },
        { cut: () => { const m = this.me(); return [this.dolly(V(m.x, 2, m.z), V((m.x + c3.x) / 2, 6, (m.z + c3.z) / 2), V(c3.x + 9, 1.4, c3.z + 3), 4.5)]; },
          lines: [['josh', 'Wacht. Stop. Er staat een post bij camera drie die niet in het plan stond.', 'via Kraai'], ['josh', 'Gooi je route om. Kom er van de andere kant bij, niet langs die twee.', 'via Kraai']] },
        ...camSteps(2),
        { do: () => this.droneFollow() },
      ] },
      { name: 'Missie 2B · Snelle Afvoer', steps: [
        // a mild alarm: one star, and Kraai keeps the cameras around the station dark while you get away
        { do: () => { this.police.alarm(this.player.position, 'Een getuige belt: iemand rommelt aan de camera\'s!'); this.police.level = 1;
          for (const k of this.cameras.list) if (Math.hypot(k.x - st.x, k.z - st.z) < 160) k.jammed = Math.max(k.jammed || 0, 90); } },
        { say: [['josh', 'Drie op zwart, maar een getuige heeft je gezien. Ik hou de camera\'s nog even dicht. Wegwezen bij het station!', 'via Kraai']], radio: true },
        { until: "Smeer 'm · schud de BOA weg en ga ver van het station", test: () => this.police.level === 0 && this.dist(c3) > 70 && this.dist(st) > 70,
          warn: () => this.police.level ? "Schud eerst de BOA af" : 'Nog verder weg van het station' },
        { do: () => { this.escape = false; } },
        // Cutscene 6: Adam tightens the reins
        { cut: () => [this.crane(st, 40, 18, 30, 2.4, 6), this.orbit(st, 22, 9, 2.4, 3.2, 6, 2)],
          lines: [['adam', 'Centrale, hier commandant Adam. Drie camera\'s bij het station tegelijk op zwart.', 'portofoon'],
            ['adam', 'Dat is geen storing. Strengere controles in alle drukke wijken. Vanaf nu.', 'portofoon'],
            ['adam', 'En iemand gaat mij een naam geven.', 'portofoon']] },
        { do: () => { this.flags.adam = true; this.crew.josh = true; this.police.spawnPatrol('stad'); this.save(); } },
        { sms: 'josh', lines: ['Kraai blijft bij je in de buurt. Druk T: camera\'s en telefoons om je heen gaan even uit.', 'En druk je F bij een slot, dan klikt Kraai hem open. Eén keer per halve minuut.'] },
      ] },
    ];
  }

  // ======================= Hoofdstuk 3 · Door het Kiergat (Het Dorp & industriekant) =======================
  ch3() {
    const L = this.L, c = this.cast, K = L.koer, out = L.koerOut;
    if (!K) return [{ name: 'Missie 3A · Binnen van Binnenuit', steps: [{ do: () => this.hud.toast('Koer niet gevonden · hoofdstuk overgeslagen') }] }];
    return [
      { name: 'Missie 3A · Binnen van Binnenuit', steps: [
        { do: () => { if (this.flags.koerOpen) this.closeGate('koer'); } },
        { sms: 'renas', lines: ['Achter de bioscoop is een koer. Daar staan accu\'s die Adam in beslag heeft genomen. Van óns.', 'De poort zit potdicht. Ik stuur iemand die klein genoeg is. Ga naar het pleintje achter de bioscoop.'] },
        { go: 'Ga naar het pleintje achter de bioscoop', pos: () => out, r: 4, clean: true },
        { do: () => c.lars.place(K.x0 + 3, K.z0 - 1.6, 0) },
        { cut: () => { const g = { x: K.x0 + 3, z: K.z0 }; return [this.dolly(V(g.x - 6, 1, g.z - 5), V(g.x - 3, .7, g.z - 3), V(g.x, .5, g.z - 1), 4), this.orbit(g, 3.2, .9, -1.2, -.2, 4.5, .4)]; }, chapter: true,
          lines: [['lars', 'Dicht? Voor jou misschien.'], ['lars', 'Kijk niet zo. Ja, ik ben klein. Daarom ben ik de beste.']] },
        { do: () => c.lars.go({ x: K.x0 + 3, z: K.z0 + 1.6, crawl: true }, { x: K.x0 + 7, z: K.z0 + 1.8 }) },
        { say: [['lars', 'Lars. Hekken, ventilatieschachten, kieren. Jij houdt de buitenkant en de tijd in de gaten.', 'door het hek'],
          this.crew.josh && ['josh', 'Kraai kijkt mee. Twee BOA\'s twee straten verder. Nog wel.', 'via Kraai']], radio: true },
        { until: 'Hou de buitenkant in de gaten · Lars kruipt naar binnen', pos: () => out, test: () => !c.lars.busy && this.dist(out) < 50, warn: () => this.dist(out) > 50 ? 'Blijf in de buurt van Lars' : '' },
        { do: () => { this.openGate('koer'); this.audio.play('unlock', out.x, out.z); c.lars.go({ x: K.x0 + 5, z: K.z0 + 4 }); } },
        { say: [['lars', 'Klik. Open! De accu\'s staan bij de kratten. Snel.']], radio: true },
        { go: "Pak de accu's bij de kratten in de koer", pos: () => L.koerIn, r: 2.2 },
        { do: () => { this.hud.toast("Drie accu's ingepakt"); this.audio.play('buy');
          c.lars.go({ x: K.x0 + 7, z: K.z0 + 1.5 }, { x: out.x, z: out.z - 1 }, { x: out.x - 1.2, z: out.z + 1 }); } },
      ] },
      { name: 'Missie 3B · De Aflevering', steps: [
        { go: 'Terug naar het pleintje · Lars wacht', pos: () => out, r: 5 },
        { do: () => { c.lars.place(out.x - 1.2, out.z + 1, 0); c.thomas.place(out.x + 1.6, out.z + 1.4, 0); c.thomas.face(c.lars.x, c.lars.z); c.lars.face(c.thomas.x, c.thomas.z); } },
        // Cutscene 8: who took the risk?
        { cut: () => [this.orbit(this.mid(c.lars, c.thomas), 3.6, 1.3, .3, 1.4, 5, .9)], lines: [['thomas', 'Mooi werk, jongens. Mijn tip, mijn tien procent.']] },
        { say: [['lars', 'Jouw tip? Ík lag in de modder onder dat hek!'],
          ['thomas', 'Zonder mij wist je niet eens dat die koer bestond.'],
          ['lars', 'Zonder mij stond je nu nog te kloppen.'],
          ['me', 'Genoeg. Eerst die accu\'s weg, daarna praten we.']] },
        { do: () => { c.thomas.go({ x: L.side.x, z: L.side.z }); c.lars.place(K.crate.x, K.crate.z, Math.PI, .6);
          this.police.alarm(this.player.position, "Een buurvrouw ziet mensen met accu's sjouwen"); this.police.level = Math.max(1, this.police.level); this.escape = true; } },
        { until: "Raak de achtervolgers en getuigen kwijt", test: () => this.police.level === 0 },
        { do: () => { this.escape = false; } },
        { go: "Breng de accu's naar Binas' busje", pos: () => L.busje, r: 6, clean: true },
        { do: () => c.renas.place(L.busje.x, L.busje.z, 0) },
        { say: [['renas', 'Adams eigen buit. Die gaat schuimbekken.'],
          ['renas', 'Die kleine is goed. Lars werkt voortaan met ons.'],
          ['lars', 'En Thomas krijgt vijf procent. Niet tien.', 'telefoon']] },
        { do: () => { this.crew.lars = true; this.player.crewBonus = 1; this.economy.apply(); this.save(); } },
        { sms: 'lars', lines: ['Ik sjouw voortaan een accu extra voor je. Je rugzak kan er één meer hebben.', 'Je vindt me achter de bioscoop. Op mijn krat.'] },
      ] },
    ];
  }

  // ======================= Hoofdstuk 4 · Rook & Spiegelbeeld (uitgaans- & winkelzone) =======================
  ch4() {
    const L = this.L, c = this.cast, out = L.koerOut, pond = L.pond, mx = pond.x + 1.6, mz = pond.z + .6;
    const shops = () => this.poi('shops', this.poi('club', L.koerOut));
    // Adam's fuik: the four corners of the cinema block and one on the yard's street
    const fuik = () => {
      if (this.alt) {
        const cr = this.alt.nodes.filter(n => n.nb.length >= 3).sort((a, b) => Math.hypot(a.x - out.x, a.z - out.z) - Math.hypot(b.x - out.x, b.z - out.z)).slice(0, 4);
        for (const n of cr) this.post(n.x + Math.sign(out.x - n.x) * 4, n.z + Math.sign(out.z - n.z) * 4, out.x, out.z);
        this.post(out.x - 14, out.z - 5, out.x, out.z);
        return;
      }
      const i0 = Math.round((out.x - lineC(0)) / 70 - .5), j0 = Math.round((out.z - lineC(0)) / 70);
      const cx = lineC(i0) + 35, cz = lineC(j0) + 35;
      for (const [x, z] of [[lineC(i0), lineC(j0)], [lineC(i0 + 1), lineC(j0)], [lineC(i0), lineC(j0 + 1)], [lineC(i0 + 1), lineC(j0 + 1)]]) this.post(x + Math.sign(cx - x) * 4, z + Math.sign(cz - z) * 4, cx, cz);
      this.post(out.x - 14, out.z - 5, out.x, out.z);
    };
    return [
      { name: 'Missie 4A · Afleiding op Tijd', steps: [
        { sms: 'renas', lines: ['Er is iemand die je moet ontmoeten. Ze noemen hem de tovenaar. Ik meen het.', 'Bankje bij de vijver in het park. Vanavond.'] },
        { do: () => this.dusk() },
        { go: 'Ga naar het bankje bij de vijver', pos: () => pond, r: 3.5, clean: true },
        { do: () => { this.poof(mx, mz, 2.4, 4); c.milo.place(mx, mz, 0); } },
        // Cutscene 9: smoke, light, and nobody is sure what they saw
        { cut: () => [this.orbit({ x: mx, z: mz }, 5, 1.2, 0, 1.8, 6, 1.6), this.crane({ x: mx, z: mz }, 1.4, 9, 8, 1.8, 4)], chapter: true,
          lines: [['milo', 'Ah. Precies op tijd. Ik zag je al aankomen. In de rook.'], ['milo', 'Milo. Ik doe licht, rook en dingen die mensen liever niet zien.']] },
        { say: [['me', 'Kun je BOA\'s laten verdwijnen?'],
          ['milo', 'Nee. Maar ik kan ze laten denken dat jij ergens anders bent.'],
          ['milo', 'Druk V. Dan gooi ik rook, vergeten de getuigen je en rijden de BOA\'s de verkeerde kant op.']] },
        { do: () => { this.crew.milo = true; this.save(); this.poof(c.milo.x, c.milo.z, 2.2, 3.5); c.milo.hide(); } },
        { sms: 'renas', lines: [`${this.alt ? 'Bij de winkels' : 'In de Winkelpassage'} ligt een envelop bij een contact van me. Druk, veel ogen.`, 'Pak hem, en laat Milo de rest doen.'] },
        { go: this.alt ? `Ga naar ${this.poiName('shops') || 'de winkels'}` : 'Ga naar de Winkelpassage', pos: shops, r: 9 },
        { hold: "Pak de envelop van Binas' contact", pos: shops, r: 8, time: 5, act: true },
        { do: () => { this.police.alarm(this.player.position, 'Diefstal in de passage!'); this.police.level = Math.max(2, this.police.level); this.escape = true; } },
        { say: [['milo', 'Nu. V. Laat ze de verkeerde kant op kijken.', 'in je hoofd']], radio: true },
        { until: "Glip weg uit het zicht · V = Milo's rook", test: () => this.police.level === 0 },
        { do: () => { this.escape = false; } },
      ] },
      { name: 'Missie 4B · Schaduwspel', steps: [
        // Cutscene 10: Adam is furious about the clips going round
        { cut: () => [this.crane(out, 36, 14, 26, .4, 5.5), this.orbit(out, 18, 7, .4, 1.4, 5)],
          lines: [['adam', () => `${Math.max(1, this.npcs.social.total())} filmpjes. Van één man. In míjn stad.`, 'portofoon'],
            ['adam', 'Extra eenheden. Elke hoek rond de bioscoop bewaakt. Niemand komt erin of eruit.', 'portofoon']] },
        { do: () => { if (!this.flags.koerOpen) this.openGate('koer', true); fuik(); } },
        { sms: 'renas', lines: ['In de envelop zat een code. Adams sleutelkaart van het Centraal Depot ligt achter in de bioscoop.', 'Hij heeft alles dichtgezet. Door de koer, en dan stil.'] },
        { go: 'Haal de sleutelkaart uit de achterkamer van de bioscoop · via de koer', pos: () => L.koerIn, r: 2.2 },
        { do: () => { this.hud.toast('Sleutelkaart van het Centraal Depot!'); this.audio.play('buy');
          this.police.alarm(this.player.position, 'Adam: "Daar is hij! Pak hem!"'); this.police.level = Math.max(this.police.level, 2); this.escape = true; } },
        { say: [['adam', 'De kaart is weg. Alle eenheden naar de bioscoop!', 'portofoon'], ['milo', 'Dit zou een goed moment zijn voor V.', 'in je hoofd']], radio: true },
        { until: "Ontsnap uit de afgesloten zone · V = Milo's rook", test: () => this.police.level === 0 },
        { do: () => { this.escape = false; } },
        { go: "Breng de sleutelkaart naar Binas' busje", pos: () => L.busje, r: 4.5, clean: true },
        { do: () => { c.renas.place(L.busje.x, L.busje.z, 0); this.poof(L.busje.x + 1.8, L.busje.z + 1.4); c.milo.place(L.busje.x + 1.8, L.busje.z + 1.4, 0); } },
        { say: [['renas', 'Een tovenaar. Ik geloofde het pas toen ik het zag.'], ['milo', 'Niemand gelooft het. Daarom werkt het.'],
          ['renas', 'Met die kaart gaat er straks een deur open. Maar eerst heb ik een rit voor je.']] },
        { do: () => { this.poof(c.milo.x, c.milo.z); c.milo.hide(); } },
      ] },
    ];
  }

  // ======================= Hoofdstuk 5 · Snelweg onder Druk (De Snelweg & De Vrijstaande Huizen) =======================
  ch5() {
    const L = this.L, c = this.cast, X = lineC(HWY_X), Z = lineC(HWY_Z);
    const hw1 = { x: X, z: lineC(1) + 35 }, hw2 = { x: X, z: lineC(3) + 35 }, hw3 = { x: lineC(6) + 35, z: Z };
    const v1 = { x: lineC(6), z: lineC(7) }, v2 = { x: lineC(2), z: lineC(6) };
    const car = () => this.cars.driving;
    return [
      { name: 'Missie 5A · Vol Gas over het Asfalt', steps: [
        { sms: 'renas', lines: ['Kom naar het busje. Iedereen. Grote rit vannacht.'] },
        { go: "Ga naar Binas' busje", pos: () => L.busje, r: 5, clean: true },
        { do: () => { const b = L.busje; c.renas.place(b.x, b.z, 0); c.thomas.place(b.x + 2, b.z + 1.5, 0); c.thomas.go({ x: b.x + 3.5, z: b.z + 1.5 }, { x: b.x + 2, z: b.z + 1.5 }, { x: b.x + 3.5, z: b.z + 1.5 }, { x: b.x + 2, z: b.z + 1.5 });
          if (this.crew.lars) c.lars.place(b.x - 1.6, b.z + 1.4, 0); } },
        // Cutscene 11: the big ride, and Thomas can't stand still
        { cut: () => [this.orbit(L.busje, 7, 2.2, 1, 2.2, 6), this.dolly(V(c.thomas.x + 3, 1.6, c.thomas.z + 2), V(c.thomas.x + 1.6, 1.6, c.thomas.z + 1), V(c.thomas.x, 1.6, c.thomas.z), 4)], chapter: true,
          lines: [['renas', 'Een overdracht. Vannacht. Over de A7, de A42 en dan langs de villa\'s.'],
            ['thomas', 'Moet dat echt over de snelweg? Er is ook een route binnendoor…'], ['renas', 'Over de snelweg.']] },
        { say: [['renas', 'Achterin ligt een tas. Die moet naar een adres in De Vrijstaande Huizen. Snel, en zonder stoppen.'],
          ['me', 'Waarmee?'], ['renas', 'Met deze. Maak er geen kras op.']] },
        { do: () => { const b = L.busje; c.thomas.hide(); this.cars.takeOut({ kind: 'sport', color: '#111417' }, b.x + 4, b.z - 3, Math.PI / 2); } },
        { go: 'Rij de A7 op · checkpoint 1/3', pos: () => hw1, r: 16, need: car, needText: 'In de auto blijven!' },
        { go: 'Vol gas over de A7 · checkpoint 2/3', pos: () => hw2, r: 16, need: car, needText: 'In de auto blijven!' },
        { go: 'De A42 op, richting de villa\'s · checkpoint 3/3', pos: () => hw3, r: 18, need: car, needText: 'In de auto blijven!' },
        // Cutscene 12: the trap
        { do: () => { this.post(hw3.x + 34, Z - 3, hw3.x, Z); this.post(hw3.x + 34, Z + 3, hw3.x, Z);
          this.police.alarm(this.player.position, 'Adam: "Daar is hij. Precies op tijd."'); this.police.level = Math.max(3, this.police.level); this.escape = true; this.cmd.cool = 0; } },
        { cut: () => [this.dolly(V(hw3.x + 6, 3, Z + 6), V(hw3.x + 20, 4, Z + 4), V(hw3.x + 34, 1.2, Z), 4)],
          lines: [['adam', 'Hallo. Ik wist dat je zou komen. Over de snelweg, zoals afgesproken.', 'portofoon'],
            this.crew.josh && ['josh', 'Ze wisten van de route. Iemand heeft gepraat!', 'via Kraai']] },
        { do: () => { this.curName = 'Missie 5B · Door de Kavels'; this.hud.passed?.('Missie geslaagd', 'Missie 5A · Vol Gas over het Asfalt'); } },
        { go: 'Wijk uit: de afrit naar De Vrijstaande Huizen', pos: () => v1, r: 12 },
        { until: 'Raak Adam kwijt tussen de heggen en de kavels', test: () => this.police.level === 0 },
        { do: () => { this.escape = false; } },
        { go: 'Lever de tas af bij het adres in De Vrijstaande Huizen', pos: () => v2, r: 8, clean: true },
        { do: () => { this.hud.toast('Tas afgeleverd'); this.audio.play('buy'); } },
      ] },
      { name: 'Cutscene · Verdenkingen', steps: [
        { go: "Terug naar Binas' busje", pos: () => L.busje, r: 5, clean: true },
        { do: () => { if (this.cars.driving) this.cars.exit(true); const b = L.busje; c.renas.place(b.x, b.z, 0); c.thomas.place(b.x + 2.2, b.z + 1.2, 0); c.thomas.face(b.x, b.z); c.renas.face(c.thomas.x, c.thomas.z); } },
        { cut: () => [this.orbit(this.mid(c.renas, c.thomas), 3.4, 1.5, 2.6, 3.5, 5)], lines: [['renas', 'Ze stonden op ons te wachten.']] },
        { say: [['renas', 'Wie wist van de route? Jij. Ik. En Thomas.'],
          ['thomas', 'Ík? Ik zei nog: neem binnendoor!'],
          ['renas', 'Precies.'],
          ['josh', 'Vlak voor de val pikte Kraai vreemde signalen op. Iemand zat op Adams kanaal.', 'via Kraai']] },
        { do: () => c.thomas.go({ x: L.side.x, z: L.side.z }) },
      ] },
    ];
  }

  // ======================= Hoofdstuk 6 · Dubbelspel & Scheuren in de Crew =======================
  ch6() {
    const L = this.L, c = this.cast, out = L.koerOut, pond = L.pond;
    const st = () => this.poi('station', L.fire), tank = () => this.poi('tankstation', L.busje), trucks = () => this.poi('trucks', L.depotFront);
    return [
      { name: 'Missie 6A · Eigen Speurtocht', steps: [
        { sms: 'renas', lines: ['Achter de bioscoop. Nu.'] },
        { go: 'Ga naar het pleintje achter de bioscoop', pos: () => out, r: 4.5, clean: true },
        { do: () => { c.renas.place(out.x - 2.2, out.z - 1.6, 0); c.thomas.place(out.x + 1.8, out.z + .6, 0); if (this.crew.lars && this.L.koer) c.lars.place(out.x - .4, out.z + 1.8, 0); c.thomas.face(c.renas.x, c.renas.z); } },
        // Cutscene 14: confrontation
        { cut: () => [this.orbit(out, 5, 1.8, 0, 1.3, 5.5), this.dolly(V(c.thomas.x + 2.6, 1.5, c.thomas.z + 1.6), V(c.thomas.x + 1.4, 1.6, c.thomas.z + .8), V(c.thomas.x, 1.6, c.thomas.z), 3.5)], chapter: true,
          lines: [['thomas', 'Ik zweer het op mijn moeder. Ik heb niemand iets verteld!']] },
        { say: [['lars', 'Leugenaar! Je ruikt naar BOA-koffie!'],
          ['thomas', 'Hou die kabouter bij me weg!'],
          ['renas', 'Rustig. Allebei.'],
          ['renas', 'We zoeken het uit. Op mijn manier. En tot die tijd zegt niemand iets tegen Thomas.']] },
        { do: () => { c.thomas.go({ x: L.side.x, z: L.side.z }); if (this.crew.lars && this.L.koer) c.lars.place(this.L.koer.crate.x, this.L.koer.crate.z, Math.PI, .6); } },
        { sms: 'josh', lines: ['Ik volg dat signaal. Op twee plekken piekte het: bij het station en bij de Tank & Go.', 'Ga erheen en blijf even staan, dan luistert Kraai mee.'] },
        { do: () => this.droneTo(st(), 7, 1e9) },
        { hold: 'Kraai luistert mee bij het station', pos: st, r: 18, time: 5, act: true },
        { do: () => this.droneTo(tank(), 7, 1e9) },
        { hold: 'Kraai luistert mee bij de Tank & Go', pos: tank, r: 16, time: 5, act: true },
        { do: () => this.droneFollow() },
        { say: [['josh', 'Het signaal komt van een telefoon met Thomas z\'n nummer. Maar er zit nog een tweede kanaal op.', 'via Kraai']], radio: true },
        { sms: 'renas', lines: ['Regel een eigen voertuig. Niet die van mij. Ik vertrouw niks meer.'] },
        { until: 'Regel een eigen voertuig · stelen, kapen of een speedboot', test: () => this.cars.driving },
      ] },
      { name: 'Missie 6B · Dubbele Bodem', steps: [
        { go: 'Milo wil je spreken · het bankje bij de vijver', pos: () => pond, r: 4, clean: true },
        { do: () => { if (this.cars.driving) this.cars.exit(true); this.poof(pond.x + 1.6, pond.z + .6, 2.2, 3); c.milo.place(pond.x + 1.6, pond.z + .6, 0); } },
        // Cutscene 15: Milo reads between the lines
        { cut: () => [this.orbit(pond, 4.5, 1.3, 1.5, 2.6, 6, 1.5)], lines: [['milo', 'Kijk de volgende keer naar zijn schoenen. Bruin leer, gepoetst.'], ['milo', 'Die koop je niet van tien procent.']] },
        { say: [['milo', 'Thomas speelt een eigen spel. En Adam ook. Ze denken allebei dat ze de ander gebruiken.'],
          ['me', 'En wat doe ik?'], ['milo', 'Jij doet alsof je niks weet. Dat is de beste goocheltruc die er is.']] },
        { do: () => { this.poof(c.milo.x, c.milo.z); c.milo.hide(); } },
        { sms: 'thomas', lines: ['Ik maak het goed met je. Op de truckparking staat vannacht een vrachtwagen vol accu\'s.', 'Geen bewaking. Echt niet.'] },
        { go: 'Ga naar de truckparking', pos: trucks, r: 12 },
        { hold: 'Doorzoek de vrachtwagen', pos: trucks, r: 10, time: 5, act: true },
        { do: () => { const e = this.economy; e.cash += 600; e.earned += 600; e.save(); this.hud.cash(e.cash, true); this.audio.play('cash');
          const p = this.player.position; this.post(p.x + 14, p.z + 6, p.x, p.z); this.post(p.x - 14, p.z - 6, p.x, p.z);
          this.police.alarm(p, 'Adam: "Hij is er. Net zoals Thomas zei."'); this.police.level = Math.max(2, this.police.level); this.escape = true; } },
        { say: [['milo', 'Zie je? Een echte buit, én een fuik. Hij speelt op twee borden.', 'in je hoofd']], radio: true },
        { until: 'Ontsnap uit de fuik op de truckparking', test: () => this.police.level === 0 },
        { do: () => { this.escape = false; } },
      ] },
    ];
  }

  // the yellow prototype fatbike in the depot (chapter 8)
  spawnProto(pos) {
    if (this.proto) return;
    const b = { type: 'fat', x: pos.x, z: pos.z, rot: Math.PI / 2, district: 'villa', color: '#ffc917', locked: false, battery: true, mesh: null, inst: -1, batInst: -1, owned: false, story: true };
    this.bikes.list.push(b); this.bikes.makeDynamic(b); this.proto = b;
  }
  // the depot raid both chapters share: Kraai blinds the cameras, Lars crawls to the power box
  depotIn(front, D) {
    const c = this.cast;
    return [
      { go: 'Rij naar de poort van het Centraal Depot', pos: () => front, r: 8 },
      { do: () => { c.lars.place(front.x + 1.5, front.z + 2.5, -Math.PI / 2); this.droneTo(D ? { x: D.x, z: D.z } : front, 6, 1e9); } },
      { hold: "Kraai legt de camera's van het depot plat", pos: () => front, r: 14, time: 5,
        done: () => { for (const k of this.cameras.list) if (Math.hypot(k.x - front.x, k.z - front.z) < 70) k.jammed = 900; this.audio.play('click'); } },
      { say: [['josh', 'Camera\'s zijn blind. Lars, jouw beurt.', 'via Kraai'], ['lars', 'Als er een kier is…']], radio: true },
      { do: () => { const gx = D ? D.x : front.x - 5, gz = D ? D.z + 5.2 : front.z, pw = D ? D.power : front;
        c.lars.go({ x: gx + 1.2, z: gz }, { x: gx - 1.4, z: gz, crawl: true }, { x: pw.x + 1.2, z: pw.z }); } },
      { until: 'Dek Lars · hij kruipt naar de noodstroomkast', pos: () => front, test: () => !c.lars.busy && this.dist(front) < 30, warn: () => this.dist(front) > 30 ? 'Blijf bij de poort' : '' },
      { do: () => { this.openGate('depot'); this.droneFollow(); } },
    ];
  }

  // ======================= Hoofdstuk 7 · Storm op Alle Fronten =======================
  ch7() {
    const L = this.L, c = this.cast, out = L.koerOut, D = this.world.spots.depot, front = L.depotFront, srv = D ? D.bikes[2] : front;
    return [
      { name: 'Missie 7A · Gecoördineerde Inval', steps: [
        { do: () => { if (this.flags.depotOpen) this.closeGate('depot'); } },
        { sms: 'renas', lines: ['Achter de bioscoop. Iedereen. Dit is het moment.'] },
        { go: 'Ga naar het pleintje achter de bioscoop', pos: () => out, r: 4.5, clean: true },
        { do: () => { this.dusk(); c.renas.place(out.x - 2.2, out.z - 1.6, 0); if (this.L.koer) c.lars.place(this.L.koer.crate.x, this.L.koer.crate.z, Math.PI, .6);
          this.poof(out.x + 1.2, out.z - 2.6, 2.6, 4); c.milo.place(out.x + 1.2, out.z - 2.6, 0); this.droneTo(out, 5, 1e9); } },
        // Cutscene 16: everyone knows their role
        { cut: () => [this.crane(out, 22, 4, 16, 2, 5.5), this.orbit(out, 5.5, 1.6, 2, 3.6, 7)], chapter: true,
          lines: [['renas', 'Adams server staat in het Centraal Depot. Alle routes, alle posten, alle namen.'],
            ['josh', 'Ik dek het luchtruim en de camera\'s.', 'via Kraai'], ['lars', 'Ik neem de smalste weg naar binnen.'],
            ['milo', 'En ik zorg dat niemand weet wat hij gezien heeft.']] },
        { title: 'MISSIE START', sub: 'Hoofdstuk 7 · Gecoördineerde Inval' },
        { do: () => { this.droneFollow(); this.poof(c.milo.x, c.milo.z); c.milo.hide(); c.renas.hide(); c.lars.hide(); } },
        ...this.depotIn(front, D),
        { say: [['lars', 'Poort is open! De server staat achterin bij de pallets.']], radio: true },
        { hold: 'Kopieer Adams patrouilleplannen van de server', pos: () => srv, r: 4, time: 7, act: true },
        // Cutscene 17: Adam strikes back
        { do: () => { this.escape = true; for (let k = 0; k < 3; k++) this.police.alarm(this.player.position, 'Alarm in het Centraal Depot!');
          this.police.level = Math.max(4, this.police.level); this.police.spawnPatrol('stad'); this.police.spawnPatrol('dorp'); this.cmd.cool = 0; } },
        { cut: () => [this.crane(D || front, 46, 20, 34, 1.2, 5), this.orbit(D || front, 26, 10, 1.2, 2, 4.5)],
          lines: [['adam', 'Genoeg. Ik doe het zelf.', 'portofoon'], ['adam', 'Alle zones dicht. Elke kruising, elke brug. Hij komt hier niet weg.', 'portofoon']] },
        { do: () => { this.curName = 'Missie 7B · Overleven in de Storm'; this.hud.passed?.('Missie geslaagd', 'Missie 7A · Gecoördineerde Inval'); } },
        { until: 'Overleef de storm · schud alle sterren af', test: () => this.police.level === 0 },
        { do: () => { this.escape = false; } },
        { go: 'Breng de data naar Binas', pos: () => L.busje, r: 5, clean: true },
        { do: () => c.renas.place(L.busje.x, L.busje.z, 0) },
        { say: [['renas', 'Met dit in handen weet ik waar Adam staat voor hij het zelf weet.'],
          ['josh', 'Er staat nog iets in die bestanden. Een informant. Codenaam: Grijze Jas.', 'via Kraai'],
          ['renas', 'Grijze jas. Zeg het tegen niemand.']] },
      ] },
    ];
  }

  // ======================= Hoofdstuk 8 · Eindafrekening =======================
  ch8() {
    const L = this.L, c = this.cast, D = this.world.spots.depot, front = L.depotFront, protoPos = D ? D.bikes[2] : front;
    const onProto = () => this.proto && this.player.bike === this.proto;
    return [
      { name: 'Missie 8A · De Laatste Klus', steps: [
        { do: () => { if (this.flags.depotOpen) this.closeGate('depot'); } },
        { sms: 'renas', lines: ['Vanavond. Het busje. De laatste.'] },
        { go: "Ga naar Binas' busje", pos: () => L.busje, r: 5, clean: true },
        { do: () => { this.dusk(); const b = L.busje; c.renas.place(b.x, b.z, 0); c.thomas.place(b.x + 2.4, b.z + 1, 0); c.lars.place(b.x - 1.6, b.z + 1.4, 0);
          this.poof(b.x + 1.2, b.z - 2.4); c.milo.place(b.x + 1.2, b.z - 2.4, 0); this.droneTo(b, 4, 1e9); } },
        // Cutscene 18: the night before the big one
        { cut: () => [this.orbit(L.busje, 7.5, 2.4, 0, 1.8, 7), this.dolly(V(c.thomas.x + 2.4, 1.6, c.thomas.z + 1.8), V(c.thomas.x + 1.2, 1.6, c.thomas.z + .9), V(c.thomas.x, 1.6, c.thomas.z), 4)], chapter: true,
          lines: [['renas', 'Morgen is het wij, of Adam. Er is geen derde keer.'], ['thomas', '…'], ['milo', 'Iedereen staat voor een keuze. Sommigen weten het alleen nog niet.']] },
        { say: [['renas', 'Het prototype in het depot: de gele fatbike. Daarin zit de chip die al zijn e-bikes en sloten aanstuurt.'],
          ['thomas', 'Ik ga mee. Ik sta bij de poort.'],
          ['renas', 'Jij staat bij de poort, Thomas. We zullen zien aan welke kant.'],
          ['me', 'Laten we gaan.']] },
        { title: 'MISSIE START', sub: 'Hoofdstuk 8 · Eindafrekening' },
        { do: () => { this.droneFollow(); this.poof(c.milo.x, c.milo.z); c.milo.hide(); c.renas.hide(); c.lars.hide(); c.thomas.hide(); } },
        ...this.depotIn(front, D),
        { do: () => this.spawnProto(protoPos) },
        { say: [['lars', 'Poort is open! Het prototype staat bij de pallets.']], radio: true },
        { until: 'Spring op de gele fatbike bij de pallets (F)', pos: () => this.proto, test: () => onProto() },
        // Cutscene 19: Adam, and Thomas' real game
        { do: () => { this.escape = true; for (let k = 0; k < 3; k++) this.police.alarm(this.player.position, 'Alarm in het Centraal Depot!');
          this.police.level = Math.max(3, this.police.level); this.cmd.cool = 2; c.thomas.place(front.x + 3, front.z - 2, 0); } },
        { cut: () => [this.dolly(V(front.x + 10, 3, front.z - 8), V(front.x + 6, 2, front.z - 4), V(front.x + 3, 1.6, front.z - 2), 4.5)],
          lines: [['adam', 'Thomas. Je zei dat hij via de achterkant zou komen.', 'portofoon'],
            ['thomas', 'Klopt, Adam. Ik heb je de verkeerde poort gegeven.', 'portofoon'],
            ['thomas', 'Ik heb jullie allebei verkocht. Maar vanavond kies ik één kant.', 'portofoon'],
            ['adam', 'Verrader! Alle eenheden: pak ze allebei!', 'portofoon']] },
        { do: () => { const n = this.police.holdUp(front, 40, 14); this.hud.toast(`Thomas blokkeert de poort met Adams eigen wagen · ${n} BOA's staan stil`);
          this.curName = 'Missie 8B · De Laatste Ontsnapping'; this.hud.passed?.('Missie geslaagd', 'Missie 8A · De Laatste Klus'); } },
        { say: [['milo', 'Nu ben jij aan de beurt. En vergeet mijn rook niet. V.', 'in je hoofd']], radio: true },
        { until: 'De laatste ontsnapping · schud alle sterren af', test: () => this.police.level === 0, warn: () => onProto() ? '' : 'Pak het prototype weer!', pos: () => onProto() ? null : this.proto },
        { do: () => { this.escape = false; } },
        { go: "Breng het prototype naar Binas' safehouse", pos: () => onProto() ? L.safe : this.proto, r: 5, clean: true, need: onProto, needText: 'Op het prototype, niet zonder' },
      ] },
      { name: 'Epiloog', steps: [
        { do: () => { const ph = this.phone, m = ph.clock % 1440; ph.clock += ((6.5 * 60 - m) + 1440) % 1440;
          const s = L.safe; c.renas.place(s.x + 1.6, s.z + 1, 0); c.lars.place(s.x - 1.4, s.z + 1.2, 0); c.thomas.place(s.x + 3, s.z - .8, 0); this.poof(s.x - 2.6, s.z - 1); c.milo.place(s.x - 2.6, s.z - 1, 0); this.droneTo(s, 3.5, 1e9);
          if (this.proto) { this.proto.owned = true; this.proto.story = false; } } },
        // Cutscene 20: the city at first light
        { cut: () => { const s = L.safe; return [this.orbit(s, 6, 2, 0, 1.4, 6), this.crane(s, 3, 60, 70, 1.4, 8), this.dolly(V(s.x - 120, 70, s.z - 120), V(s.x + 120, 55, s.z - 80), V(0, 0, 0), 9)]; },
          lines: [['renas', 'Daar is ze. Met die chip gaan driehonderd sloten open wanneer ik dat wil.'],
            ['josh', 'Adam zit al een uur op de portofoon. Niemand luistert meer.', 'via Kraai'],
            ['thomas', 'Ik ben nu van niemand. Dat voelt beter dan ik dacht.'],
            ['lars', 'Mag ik die fatbike dan?'],
            ['milo', 'De stad wordt wakker. En ze kent je naam.'],
            ['me', 'Drie maanden geleden had ik niks. Nu is deze stad van mij.', 'binnen']] },
        { title: 'HOOGSPANNING', sub: `Verhaal voltooid · Binas betaalt ${euro(REWARD[8])} · de stad is van jou` },
        { do: () => { this.droneFollow(); this.poof(c.milo.x, c.milo.z); c.milo.hide(); } },
      ] },
    ];
  }

  // ---------- crew abilities: T = Josh's drone, V = Milo's smoke (Lars is a passive: one battery more) ----------
  ability(who) {
    if (this.talking) return;
    const p = this.player.position;
    if (who === 'josh') {
      if (!this.crew.josh) return this.hud.toast('Je kent nog geen hacker');
      if (this.cool.josh > 0) return this.hud.toast(`Kraai laadt op · ${Math.ceil(this.cool.josh)} s`);
      const near = this.cameras.list.filter(k => Math.hypot(k.x - p.x, k.z - p.z) < 55);
      for (const k of near) k.jammed = Math.max(k.jammed, 25);
      const boas = this.police.live().filter(b => Math.hypot(b.x - p.x, b.z - p.z) < 60).length;
      this.cool.josh = 45; this.droneTo(near[0] || p, 5, 4);
      if (this.npcs) this.npcs.jamT = 25;                                // and the local signal: no uploads for a while
      this.audio.play('click');
      this.hud.toast(`Kraai: ${near.length} camera${near.length === 1 ? '' : "'s"} 25 s uit · telefoons gestoord · ${boas} BOA${boas === 1 ? '' : "'s"} binnen 60 m`);
    }
    if (who === 'milo') {
      if (!this.crew.milo) return this.hud.toast('Je kent nog geen tovenaar');
      if (this.cool.milo > 0) return this.hud.toast(`Milo verzamelt rook · ${Math.ceil(this.cool.milo)} s`);
      this.cool.milo = 50;
      this.smokes.push(new Smoke(this.scene, this.world, p.x, p.z, 4.8, 9));
      // the illusion: you are seen running off the other way, 60–80 m from here
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 20;
      const n = this.police.decoy(new THREE.Vector3(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d));
      const w = this.npcs.scatter(p, 26);
      this.audio.play('stab', p.x, p.z);
      this.hud.toast(`Milo: "Kijk daar!"${n ? ` · ${n} BOA${n > 1 ? "'s" : ''} op het verkeerde spoor` : ''}${w ? ` · ${w} getuige${w > 1 ? 'n' : ''} vergeten je` : ''}`);
    }
  }

  // ---------- per frame ----------
  update(dt, cam) {
    this.t += dt;
    for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - dt);
    this.lastCam = cam.position;
    this.dlg.update(dt);
    this.cardState = this.step && (this.step.go || this.step.hold || this.step.until) ? this.cardState : null;
    this.tick(dt);
    if (!this.steps) {
      if (!this.done && this.t > this.nextAt && this.police.level === 0 && !this.phone.goal && !this.phone.traveling) this.startPart();
    }
    this.cmd.update(dt);

    // cast, drone, gates, smoke
    const t = performance.now() / 1000, p = this.player.position;
    for (const k of ['renas', 'thomas', 'josh', 'lars', 'milo']) {
      const a = this.cast[k];
      if (this.talking && this.dlg.who === k) a.talk = .2;
      a.update(dt, t, this.dist(a) < 12 ? p : null);
    }
    if (this.drone.g.visible) {
      const tk = this.drone.task;
      if (tk && tk.until < this.t) this.droneFollow();
      if (this.drone.task) this.drone.target.set(this.drone.task.x, this.drone.task.y, this.drone.task.z);
      else this.drone.target.set(p.x - Math.sin(this.player.heading) * 2.5, p.y + 4.8, p.z - Math.cos(this.player.heading) * 2.5);
      if (this.drone.pos.distanceTo(p) > 120) this.drone.place(p.x, p.y + 6, p.z);
      this.drone.update(dt, t);
    }
    for (const g of Object.values(this.gates)) {
      if (g.open === g.want) continue;
      g.open = g.want > g.open ? Math.min(g.want, g.open + dt * .45) : Math.max(g.want, g.open - dt * .45);   // slides open or shut
      const o = g.open * g.open * (3 - 2 * g.open) * (g.s.w - .3);
      if (g.alongZ) g.g.position.z = g.s.z + o; else g.g.position.x = g.s.x - o;
    }
    this.smokes = this.smokes.filter(s => s.update(dt));

    this.sceneCam(dt);
    this.drawCard();
  }

  // During a conversation the camera looks over your shoulder at whoever talks (or at you when you do).
  sceneCam(dt) {
    if (this.cutting) { this.cutCam(dt); return; }
    if (!this.talking) { this.view = null; return; }
    const p = this.player.position, me = new THREE.Vector3(p.x, p.y + 1.55, p.z);
    const a = this.cast[this.dlg.who];
    let spk = a && a.root.visible && this.dist(a) < 35 ? a.headPos() : this.dlg.who === 'josh' && this.drone.g.visible ? this.drone.pos.clone() : null;
    let from = me, look = spk || me;
    if (this.dlg.who === 'me' || !spk) {
      const other = Object.values(this.cast).find(c => c.root.visible && this.dist(c) < 12);
      from = other ? other.headPos() : new THREE.Vector3(p.x + Math.sin(this.player.heading) * 3, p.y + 1.5, p.z + Math.cos(this.player.heading) * 3);
      look = me;
    }
    const d = new THREE.Vector3(look.x - from.x, 0, look.z - from.z);
    if (d.lengthSq() < .01) d.set(0, 0, 1);
    d.normalize();
    const side = new THREE.Vector3(d.z, 0, -d.x), up = look.y - from.y > 3;
    const pos = from.clone().addScaledVector(d, up ? -3.2 : -2.4).addScaledVector(side, 1.1);
    pos.y = from.y + (up ? .1 : .35);
    // keep it out of walls: slide toward the shoulder point
    for (let k = 0; k < 6 && this.world.blockedCam(pos.x, pos.y, pos.z); k++) pos.lerp(from, .35);
    const f = 1 - Math.exp(-4 * dt);
    this.camPos.lerp(pos, f); this.camLook.lerp(look, f);
    this.view = { pos: this.camPos, look: this.camLook };
  }

  drawCard() {
    const s = this.cardState;
    let html = '';
    if (s && this.steps) {
      html = `<small>Hoofdstuk ${this.ch} · ${esc(this.partName)}</small><strong>${esc(s.text)}</strong>` +
        `${s.prog != null ? `<div class="bar"><i style="width:${Math.min(100, s.prog * 100).toFixed(0)}%"></i></div>` : ''}` +
        `${s.warn ? `<em>${esc(s.warn)}</em>` : ''}`;
    }
    if (html !== this.lastCard) { this.lastCard = html; this.card.innerHTML = html; this.card.classList.toggle('on', !!html); }
    const g = this.goalPos();
    this.beacon.visible = !!g;
    if (g) { this.beacon.position.set(g.x, 4, g.z); this.beacon.material.opacity = .22 + Math.sin(this.t * 4) * .08; }
    // crew chips
    const chip = (key, k, name, cd) => `<div class="${cd > 0 ? 'cd' : ''}" style="--c:${CAST[k].color}"><b>${key}</b>${name}${cd > 0 ? ` · ${Math.ceil(cd)}` : ''}</div>`;
    const ch = (this.crew.josh ? chip('T', 'josh', 'Kraai', this.cool.josh) : '') + (this.crew.milo ? chip('V', 'milo', 'Rook', this.cool.milo) : '') + (this.crew.lars ? '<div style="--c:#e0533d"><b>+1</b>Lars draagt</div>' : '');
    if (ch !== this.lastChips) { this.lastChips = ch; this.chips.innerHTML = ch; }
  }
  goalPos() {
    const s = this.step;
    if (!s || !this.steps || this.cutting || this.dlg.on && !this.dlg.radio) return null;
    if (s.go || s.hold) return s.pos();
    if (s.until && s.pos) return s.pos();
    return null;
  }
  markers() {
    const m = [];
    const g = this.goalPos(); if (g) m.push({ x: g.x, z: g.z, color: '#b48cff', glyph: '★', big: true, clamp: true });
    for (const [k, glyph] of [['josh', 'J'], ['lars', 'L'], ['milo', 'M'], ['thomas', 'T']]) if ((this.crew[k] || k === 'thomas') && this.cast[k].root.visible) m.push({ x: this.cast[k].x, z: this.cast[k].z, color: CAST[k].color, glyph });
    for (const b of this.cmd.blocks) m.push({ x: b.x, z: b.z, color: '#e0533d', glyph: 'A', clamp: false });
    return m;
  }

  // ---------- save ----------
  save() {
    try { localStorage.setItem(STORY_KEY, JSON.stringify({ ch: this.ch, part: this.part, done: this.done, crew: this.crew, flags: this.flags })); } catch (_) {}
  }
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORY_KEY) || 'null'); if (!s) return;
      this.ch = Math.max(1, Math.min(8, s.ch || 1)); this.part = Math.max(0, s.part || 0); this.done = !!s.done;
      Object.assign(this.crew, s.crew || {}); Object.assign(this.flags, s.flags || {});
    } catch (_) {}
  }
}
