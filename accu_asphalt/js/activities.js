import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, B, lineC, blockMin, roadOk, districtAt } from './world.js';
import { OPTIONS, loadLook, saveLook } from './looks.js';
import { SHOES } from './shoes.js';

// Things to do between the missions (E at the ring on the pavement, the race starts from the car):
//   gym       timing bar: 3 good reps out of 5 = a level of sprint or jump (max 5 each)
//   darts     301 against Ome Joop in Café De Gouden Pijl, with a bet (win = twice your bet back)
//   race      a checkpoint time trial through the streets, in a car; cash and a personal record
//   barber    hair, beard and colour on your own character; the new look makes you harder to recognise
//   boutique  tops and colours, paid per piece you change
//   house     a rijtjeshuis in Het Dorp and a villa: sleep (save, wanted gone, morning), a garage to
//             park cars in and get them back later, and a free repair for the car you drive in with
// Everything is kept in localStorage (KEY); your look goes through looks.js like the menu.
const KEY = 'accu-asphalt-activities';
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
const SPECS = {
  gym:      { district: 'dorp', name: 'Sportschool IJzersterk', short: 'GYM', icon: '🏋️', color: '#e3b11c', type: 'gym' },
  darts:    { district: 'dorp', name: 'Café De Gouden Pijl', short: 'CAFÉ · DARTS', icon: '🎯', color: '#2c6e49', type: 'cafe' },
  barber:   { district: 'stad', name: 'Kapsalon Fadez', short: 'BARBER', icon: '💈', color: '#c0392b', type: 'barber' },
  boutique: { district: 'stad', name: 'Boutique Noor', short: 'BOUTIQUE', icon: '👕', color: '#7d5ba6', type: 'boutique' },
  race:     { district: 'stad', name: 'Tijdrit Ringweg', short: 'TIJDRIT', icon: '🏁', color: '#ff5a00', type: 'race', road: true },
  dorpshuis:{ district: 'dorp', name: 'Rijtjeshuis Het Dorp', short: 'TE KOOP', icon: '🏠', color: '#1d3f8f', type: 'house', price: 2500, cars: 1 },
  villa:    { district: 'villa', name: 'Villa De Vrijstaande Huizen', short: 'TE KOOP', icon: '🏡', color: '#1d3f8f', type: 'house', price: 15000, cars: 3 },
};
const GYM = { sprint: { name: 'Sprinttraining', sub: 'loopband · harder rennen', step: .05 }, jump: { name: 'Springtraining', sub: 'box jumps · hoger springen', step: .06 } };
const GYM_PRICE = 20, GYM_MAX = 5, BARBER_PRICE = 25;
const CLOTHES = { top: 60, shirt: 30, sleeves: 15, pants: 40, hat: 25, accent: 10, bag: 35 };
const BOARD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

// ---------- where things go: a free bit of pavement in the right district ----------
function hash(i) { return Math.abs(Math.sin(i * 91.17 + 7.3) * 43758.5453) % 1; }
function findSpot(world, district, used, seed, road) {
  const cands = [];
  for (let line = 0; line <= N; line++) for (let k = 0; k < N; k++) for (const axis of ['x', 'z']) {
    if (!roadOk(axis, line, k)) continue;
    for (const side of [-1, 1]) for (const f of [.32, .5, .68]) {
      const t = blockMin(k) + B * f, off = side * (road ? 3.6 : 7.3);
      const [x, z] = axis === 'x' ? [t, lineC(line) + off] : [lineC(line) + off, t];
      if (districtAt(x, z) === district) cands.push({ x, z, axis, line, side, k, r: hash(cands.length + seed * 13) });
    }
  }
  cands.sort((a, b) => a.r - b.r);
  for (const c of cands) {
    if (world.blocked(c.x, .5, c.z)) continue;
    if (world.pois.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 26)) continue;
    if (used.some(u => Math.hypot(u.x - c.x, u.z - c.z) < 45)) continue;
    if ((world.cars || []).some(p => Math.hypot(p.x - c.x, p.z - c.z) < 5)) continue;
    return c;
  }
  return cands[0];
}

// a sign with the name, painted on a canvas
function signTexture(s) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = s.color; g.fillRect(0, 0, 512, 192);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 150, 512, 42);
  g.font = '96px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(s.icon, 22, 92);
  g.fillStyle = '#fff'; g.font = '900 52px system-ui, sans-serif'; g.fillText(s.short, 140, 70);
  g.font = '700 28px system-ui, sans-serif'; g.globalAlpha = .9; g.fillText(s.name.slice(0, 28), 140, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class Activities {
  constructor(o) {
    Object.assign(this, o);                     // scene, world, player, economy, hud, audio, police, cars, shoes, npcs, phone, life
    this.open = null; this.race = null; this.load();
    this.el = document.getElementById('act');
    this.el.addEventListener('click', e => this.onClick(e));
    this.el.addEventListener('mousemove', e => this.onMove(e));
    this.raceEl = document.getElementById('racebox');
    // gym levels on top of whatever shoes you wear (shoes.js sets the base multipliers)
    const wear = this.shoes.wear.bind(this.shoes);
    this.shoes.wear = (id, quiet) => { wear(id, quiet); this.applyGym(); };
    this.applyGym();
    this.build();
  }

  // ---------- the places ----------
  build() {
    this.spots = {};
    const used = [], ringGeo = new THREE.RingGeometry(1.1, 1.35, 32).rotateX(-Math.PI / 2);
    Object.entries(SPECS).forEach(([id, s], i) => {
      const c = findSpot(this.world, s.district, used, i + 1, s.road); if (!c) return;
      used.push(c);
      const normal = c.axis === 'x' ? { x: 0, z: c.side } : { x: c.side, z: 0 };   // from the street to the houses
      const spot = { id, ...s, ...c, normal };
      // a ring on the ground that pulses, and (on the pavement) a projecting sign on two posts at the facade
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: .8, toneMapped: false, depthWrite: false }));
      ring.position.set(c.x, .06, c.z); if (s.road) ring.scale.setScalar(2.6);
      this.scene.add(ring); spot.ring = ring;
      if (!s.road) {
        const g = new THREE.Group(), post = new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: .6 });
        for (const dx of [-1.25, 1.25]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.3, 6), post); p.position.set(dx, 1.65, 0); g.add(p); }
        const board = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.0), new THREE.MeshBasicMaterial({ map: signTexture(s), side: THREE.DoubleSide, toneMapped: false }));
        board.position.y = 2.75; g.add(board);
        const mat = new THREE.Mesh(new THREE.BoxGeometry(1.6, .03, .9), new THREE.MeshStandardMaterial({ color: s.color, roughness: .9 }));
        mat.position.set(0, .02, -.25); g.add(mat);
        g.position.set(c.x + normal.x * .7, 0, c.z + normal.z * .7);
        g.rotation.y = Math.atan2(-normal.x, -normal.z);               // the sign faces the street
        this.scene.add(g); spot.sign = g;
      }
      this.world.poi({ id: 'act-' + id, type: s.type, name: s.name, x: c.x, z: c.z, minX: c.x - 4, maxX: c.x + 4, minZ: c.z - 4, maxZ: c.z + 4 });
      this.spots[id] = spot;
    });
    this.buildRoute();
  }

  // the time trial: from the start, along a chain of crossings that never turns straight back
  buildRoute() {
    const s = this.spots.race; if (!s) return;
    let i = s.axis === 'x' ? s.k : s.line, j = s.axis === 'x' ? s.line : s.k, prev = null;
    if (s.axis === 'x') { prev = [i, j]; i += 1; } else { prev = [i, j]; j += 1; }
    const nodes = [], seen = new Set([prev.join()]);
    for (let n = 0; n < 9; n++) {
      nodes.push([i, j]); seen.add(i + ',' + j);
      const opts = [];
      if (roadOk('x', j, i)) opts.push([i + 1, j]);
      if (roadOk('x', j, i - 1)) opts.push([i - 1, j]);
      if (roadOk('z', i, j)) opts.push([i, j + 1]);
      if (roadOk('z', i, j - 1)) opts.push([i, j - 1]);
      const fresh = opts.filter(o => !seen.has(o.join()));
      const pick = (fresh.length ? fresh : opts.filter(o => o.join() !== prev.join()))[Math.floor(hash(n + 31) * (fresh.length || opts.length - 1 || 1))] || opts[0];
      if (!pick) break;
      prev = [i, j]; [i, j] = pick;
    }
    this.route = nodes.map(([a, b]) => ({ x: lineC(a), z: lineC(b) }));
    const geo = new THREE.CylinderGeometry(4.2, 4.2, 7, 24, 1, true);
    this.gates = this.route.map(p => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffb000', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
      m.position.set(p.x, 3.5, p.z); m.visible = false; this.scene.add(m); return m;
    });
  }

  near() {
    if (this.open || this.race) return null;
    const p = this.player.position, driving = this.cars.driving;
    for (const s of Object.values(this.spots)) {
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (s.road ? driving && d < 7 : d < (driving && s.type === 'house' ? 7 : 2.4)) return s;
    }
    return null;
  }

  // E (main.js): open what you stand at; true if it was ours
  pressE() {
    const s = this.near(); if (!s) return false;
    if (s.road) { if (Math.abs(this.cars.speed) > 3) { this.hud.toast('Eerst stilstaan in de startvak'); return true; } this.startRace(); return true; }
    if (this.cars.driving && s.type !== 'house') return false;
    this.show(s.id);
    return true;
  }

  show(id) {
    this.open = id; this.msg = '';
    if (id === 'barber' || id === 'boutique') { this.look0 = { ...this.player.look }; this.look1 = { ...this.player.look }; }
    if (id === 'darts') this.darts = null;
    if (id === 'gym') this.gym = null;
    this.render();
    this.el.classList.add('on');
    this.onOpen?.();
    this.audio.play('tap');
  }
  close() {
    if (!this.open) return;
    if ((this.open === 'barber' || this.open === 'boutique') && this.look0) { this.player.setLook(this.look0); this.look0 = null; }
    if (this.open === 'darts' && this.darts && !this.darts.over) this.hud.toast(`Opgegeven · je inzet van ${euro(this.darts.bet)} is voor Ome Joop`);
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.open = null; this.el.classList.remove('on');
    this.onClose?.();
  }
  key(e) {
    if (e.code === 'Escape' || (e.code === 'KeyE' && !(this.gym?.active))) return this.close();
    if (e.code === 'Space') { e.preventDefault(); if (this.gym?.active) this.gymHit(); else if (this.darts && !this.darts.over && this.darts.turn === 'you') this.throwDart(); }
  }
  pay(n) {
    if (this.economy.cash < n) { this.msg = `Te weinig geld · je hebt ${euro(this.economy.cash)}`; this.render(); return false; }
    this.economy.cash -= n; this.economy.save(); this.hud.cash(this.economy.cash, false); this.audio.play('cash');
    return true;
  }
  earn(n) {
    const e = this.economy; e.cash += Math.round(n); e.earned = (e.earned || 0) + Math.round(n); e.save(); this.hud.cash(e.cash, true);
  }

  // ---------- rendering the overlay ----------
  render() {
    const s = SPECS[this.open]; if (!s) return;
    const body = this['ui_' + (s.type === 'house' ? 'house' : this.open)]?.(s) || '';
    this.el.innerHTML = `<div class="box" style="--c:${s.color}">
      <header><span class="ic">${s.icon}</span><div><b>${s.name}</b><small>${{ dorp: 'Het Dorp', stad: 'De Rijke Stad', villa: 'De Vrijstaande Huizen' }[s.district] || ''}</small></div>
        <div class="wallet"><small>Op zak</small>${euro(this.economy.cash)}</div></header>
      ${this.msg ? `<p class="msg">${this.msg}</p>` : ''}${body}
      <footer><button data-close>Sluiten (Esc)</button></footer></div>`;
    if (this.open === 'darts' && this.darts) this.drawBoard();
  }
  onClick(e) {
    const b = e.target.closest('[data-a]');
    if (e.target.closest('[data-close]')) return this.close();
    if (this.open === 'darts' && e.target.id === 'board' && this.darts?.turn === 'you') return this.throwDart();
    if (this.open === 'gym' && this.gym?.active && e.target.closest('.gymbar')) return this.gymHit();
    if (!b || b.disabled) return;
    const [a, v, w] = b.dataset.a.split(':');
    this.msg = '';
    this['do_' + a]?.(v, w);
  }

  // ---------- gym ----------
  applyGym() {
    const shoe = SHOES.find(x => x.id === this.shoes.worn) || SHOES[0];
    this.player.sprintMul = (shoe.sprint || 1) * (1 + GYM.sprint.step * this.state.gym.sprint);
    this.player.jumpMul = (shoe.jump || 1) * (1 + GYM.jump.step * this.state.gym.jump);
  }
  ui_gym() {
    const g = this.gym, L = this.state.gym;
    if (g?.active || g?.done) {
      return `<p class="lead">${GYM[g.ex].name} · druk op <b>spatie</b> (of klik) als de streep in het groene vak staat · ${g.reps}/3 goed · poging ${Math.min(5, g.tries + 1)}/5</p>
        <div class="gymbar"><i class="zone" style="left:${g.z0 * 100}%;width:${g.zw * 100}%"></i><i class="needle" style="left:${g.pos * 100}%"></i></div>
        <div class="pips">${Array.from({ length: 5 }, (_, k) => `<i class="${k < g.log.length ? (g.log[k] ? 'ok' : 'no') : ''}"></i>`).join('')}</div>
        ${g.done ? `<p class="result">${g.done}</p><div class="row"><button data-a="gymstart:${g.ex}">Nog een sessie (${euro(GYM_PRICE)})</button></div>` : ''}`;
    }
    return `<p class="lead">Een sessie kost ${euro(GYM_PRICE)}. Drie goede herhalingen van de vijf: een level erbij. Hoe hoger je level, hoe sneller de streep en hoe smaller het vak.</p>
      <div class="cards">${Object.entries(GYM).map(([k, x]) => `<div class="card"><b>${x.name}</b><small>${x.sub}</small>
        <div class="lv">${Array.from({ length: GYM_MAX }, (_, i) => `<i class="${i < L[k] ? 'on' : ''}"></i>`).join('')}</div>
        <small>+${Math.round(x.step * L[k] * 100)}% nu</small>
        <button data-a="gymstart:${k}" ${L[k] >= GYM_MAX ? 'disabled' : ''}>${L[k] >= GYM_MAX ? 'Maximaal' : `Trainen · ${euro(GYM_PRICE)}`}</button></div>`).join('')}</div>`;
  }
  do_gymstart(ex) {
    if (this.state.gym[ex] >= GYM_MAX) return;
    if (!this.pay(GYM_PRICE)) return;
    const lv = this.state.gym[ex], zw = .2 - lv * .025;
    this.gym = { ex, active: true, reps: 0, tries: 0, log: [], pos: 0, dir: 1, speed: .8 + lv * .22, zw, z0: .2 + Math.random() * (.6 - zw), done: '' };
    this.render();
    let last = performance.now();
    const tick = now => {
      const g = this.gym; if (!g?.active || this.open !== 'gym') return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      g.pos += g.dir * g.speed * dt;
      if (g.pos > 1) { g.pos = 1; g.dir = -1; } if (g.pos < 0) { g.pos = 0; g.dir = 1; }
      const n = this.el.querySelector('.needle'); if (n) n.style.left = (g.pos * 100) + '%';
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  gymHit() {
    const g = this.gym; if (!g?.active) return;
    const ok = g.pos >= g.z0 && g.pos <= g.z0 + g.zw;
    g.tries++; g.log.push(ok); if (ok) g.reps++;
    this.audio.play(ok ? 'click' : 'miss');
    g.z0 = .15 + Math.random() * (.7 - g.zw);
    if (g.reps >= 3 || g.tries - g.reps > 2) {
      g.active = false; cancelAnimationFrame(this.raf);
      if (g.reps >= 3) {
        this.state.gym[g.ex]++; this.save(); this.applyGym();
        g.done = `Level ${this.state.gym[g.ex]}! ${GYM[g.ex].name}: nu +${Math.round(GYM[g.ex].step * this.state.gym[g.ex] * 100)}%`;
        this.hud.passed?.('Sterker geworden', `${GYM[g.ex].name} · level ${this.state.gym[g.ex]}`);
      } else g.done = 'Niet gehaald. Even uitpuffen en opnieuw.';
    }
    this.render();
  }

  // ---------- darts: 301 against Ome Joop ----------
  ui_darts() {
    const d = this.darts;
    if (!d) return `<p class="lead">301 tegen <b>Ome Joop</b>, stamgast sinds 1987. Jullie gooien om de beurt drie pijlen; wie precies op nul uitkomt, wint. Onder nul? Dan telt die beurt niet (bust).
      Win je, dan krijg je twee keer je inzet terug.</p>
      <div class="row">${[20, 50, 100].map(b => `<button data-a="dartbet:${b}" ${this.economy.cash < b ? 'disabled' : ''}>Inzet ${euro(b)}</button>`).join('')}</div>`;
    return `<div class="darts"><canvas id="board" width="320" height="320"></canvas>
      <div class="score"><div class="${d.turn === 'you' ? 'on' : ''}"><small>Jij</small><b>${d.you}</b></div><div class="${d.turn === 'joop' ? 'on' : ''}"><small>Ome Joop</small><b>${d.joop}</b></div>
      <p>${d.over ? d.over : d.turn === 'you' ? `Jouw beurt · pijl ${d.dart + 1}/3 · richt met de muis, klik of spatie om te gooien` : 'Ome Joop gooit…'}</p>
      <p class="log">${d.log.slice(-4).join('<br>')}</p>
      ${d.over ? `<button data-a="dartbet:${d.bet}" ${this.economy.cash < d.bet ? 'disabled' : ''}>Nog een potje (${euro(d.bet)})</button>` : ''}</div></div>`;
  }
  do_dartbet(b) {
    b = +b; if (!this.pay(b)) return;
    this.darts = { bet: b, you: 301, joop: 301, turn: 'you', dart: 0, turnStart: 301, hits: [], log: [`Inzet ${euro(b)} · jij begint`], aim: { x: 0, y: -.6 }, over: '' };
    this.render();
    let t0 = performance.now();
    const tick = now => {
      if (this.open !== 'darts' || !this.darts) return;
      this.swayT = (now - t0) / 1000; this.drawBoard(); this.raf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(tick);
  }
  onMove(e) {
    const c = e.target.id === 'board' ? e.target : null; if (!c || !this.darts) return;
    const r = c.getBoundingClientRect();
    this.darts.aim = { x: ((e.clientX - r.left) / r.width - .5) * 2.4, y: ((e.clientY - r.top) / r.height - .5) * 2.4 };
  }
  sway() { const t = this.swayT || 0; return { x: Math.sin(t * 1.7) * .13 + Math.sin(t * 4.1) * .04, y: Math.sin(t * 2.3 + 1) * .13 + Math.cos(t * 3.7) * .04 }; }
  scoreAt(x, y) {
    const r = Math.hypot(x, y); if (r > 1) return [0, 'mis'];
    if (r < .037) return [50, 'bull!'];
    if (r < .094) return [25, '25'];
    const deg = (Math.atan2(x, -y) * 180 / Math.PI + 360 + 9) % 360, n = BOARD[Math.floor(deg / 18)];
    if (r > .582 && r < .629) return [n * 3, 'T' + n];
    if (r > .953) return [n * 2, 'D' + n];
    return [n, String(n)];
  }
  throwDart() {
    const d = this.darts; if (!d || d.over || d.turn !== 'you') return;
    const s = this.sway(), x = d.aim.x + s.x + (Math.random() - .5) * .05, y = d.aim.y + s.y + (Math.random() - .5) * .05;
    this.landDart('you', x, y);
  }
  landDart(who, x, y) {
    const d = this.darts, [pts, label] = this.scoreAt(x, y);
    d.hits.push({ x, y, who }); if (d.hits.length > 6) d.hits.shift();
    this.audio.play('tap');
    const left = d[who] - pts;
    const name = who === 'you' ? 'Jij' : 'Ome Joop';
    if (left < 0) { d.log.push(`${name}: ${label} · bust! Terug naar ${d.turnStart}`); d[who] = d.turnStart; return this.nextTurn(); }
    d[who] = left; d.log.push(`${name}: ${label}${pts ? ` (${pts})` : ''}`);
    if (left === 0) {
      if (who === 'you') { this.earn(d.bet * 2); d.over = `Gewonnen! +${euro(d.bet * 2)} · "Beginnersgeluk," bromt Ome Joop`; this.hud.passed?.('Darts gewonnen', `+${euro(d.bet * 2)}`); }
      else d.over = `Ome Joop wint. Je inzet van ${euro(d.bet)} is weg. "Volgende keer beter, jongen."`;
      return this.render();
    }
    if (++d.dart >= 3) return this.nextTurn();
    this.render();
    if (who === 'joop') setTimeout(() => this.joopThrow(), 650);
  }
  nextTurn() {
    const d = this.darts; d.dart = 0; d.turn = d.turn === 'you' ? 'joop' : 'you'; d.turnStart = d[d.turn];
    this.render();
    if (d.turn === 'joop') setTimeout(() => this.joopThrow(), 800);
  }
  joopThrow() {
    const d = this.darts; if (!d || d.over || d.turn !== 'joop' || this.open !== 'darts') return;
    const rem = d.joop, at = n => { const k = BOARD.indexOf(n), a = (k * 18) * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; };
    let tx = 0, ty = -.605;                                           // treble 20
    if (rem <= 20) { const [x, y] = at(rem); tx = x * .8; ty = y * .8; }
    else if (rem <= 40 && rem % 2 === 0) { const [x, y] = at(rem / 2); tx = x * .976; ty = y * .976; }
    else if (rem <= 60 && rem % 3 === 0) { const [x, y] = at(rem / 3); tx = x * .605; ty = y * .605; }
    else if (rem < 60) { const [x, y] = at(Math.min(20, rem - 20)); tx = x * .8; ty = y * .8; }
    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * .17;
    this.landDart('joop', tx + g(), ty + g());
  }
  drawBoard() {
    const c = this.el.querySelector('#board'); if (!c) return;
    const g = c.getContext('2d'), R = 120, cx = 160, cy = 160, d = this.darts;
    g.clearRect(0, 0, 320, 320);
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(cx, cy, R * 1.22, 0, 7); g.fill();
    for (let k = 0; k < 20; k++) {
      const a0 = (k * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + Math.PI / 10, dark = k % 2 === 0;
      const ring = (r0, r1, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, R * r1, a0, a1); g.arc(cx, cy, R * r0, a1, a0, true); g.fill(); };
      ring(.094, .582, dark ? '#16130f' : '#efe2c2'); ring(.582, .629, dark ? '#c0392b' : '#2c6e49');
      ring(.629, .953, dark ? '#16130f' : '#efe2c2'); ring(.953, 1, dark ? '#c0392b' : '#2c6e49');
      const am = (k * 18 - 90) * Math.PI / 180;
      g.fillStyle = '#fff'; g.font = '700 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(BOARD[k], cx + Math.cos(am) * R * 1.12, cy + Math.sin(am) * R * 1.12);
    }
    g.fillStyle = '#2c6e49'; g.beginPath(); g.arc(cx, cy, R * .094, 0, 7); g.fill();
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(cx, cy, R * .037, 0, 7); g.fill();
    if (!d) return;
    for (const h of d.hits) { g.fillStyle = h.who === 'you' ? '#ffd400' : '#3fa7ff'; g.beginPath(); g.arc(cx + h.x * R, cy + h.y * R, 4, 0, 7); g.fill(); }
    if (d.turn === 'you' && !d.over) {                               // your aim, wobbling
      const s = this.sway(), x = cx + (d.aim.x + s.x) * R, y = cy + (d.aim.y + s.y) * R;
      g.strokeStyle = '#ffd400'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, 7); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.moveTo(x, y - 14); g.lineTo(x, y + 14); g.stroke();
    }
  }

  // ---------- barber and boutique: live on your own character ----------
  lookRows(keys) {
    const L = this.look1;
    return keys.map(k => {
      const o = OPTIONS.find(x => x.key === k); if (!o) return '';
      const items = o.colors ? o.colors.map(c => `<button class="sw ${L[k] === c ? 'on' : ''}" style="background:${c}" data-a="look:${k}:${c}"></button>`).join('')
        : o.choices.map(([v, n]) => `<button class="${L[k] === v ? 'on' : ''}" data-a="look:${k}:${v}">${n}</button>`).join('');
      return `<div class="opt"><small>${o.label}${this.open === 'boutique' ? ` · ${euro(CLOTHES[k])}` : ''}</small><div>${items}</div></div>`;
    }).join('');
  }
  changed() { return Object.keys(this.look1).filter(k => this.look1[k] !== this.look0[k]); }
  ui_barber() {
    const ch = this.changed().length;
    return `<p class="lead">"Even bijwerken?" Kies hieronder, je ziet het meteen op jezelf. Een knipbeurt kost ${euro(BARBER_PRICE)}. Met een nieuwe kop herkennen minder mensen je van de video's, en de BOA's twijfelen even.</p>
      ${this.lookRows(['style', 'beard', 'hair'])}
      <div class="row"><button class="go" data-a="lookbuy" ${ch ? '' : 'disabled'}>Knippen · ${euro(BARBER_PRICE)}</button></div>`;
  }
  ui_boutique() {
    const cost = this.changed().reduce((s, k) => s + (CLOTHES[k] || 0), 0);
    return `<p class="lead">Pas aan en kijk meteen hoe het staat. Je betaalt per stuk dat je verandert.</p>
      ${this.lookRows(['top', 'shirt', 'sleeves', 'pants', 'hat', 'accent', 'bag'])}
      <div class="row"><button class="go" data-a="lookbuy" ${cost ? '' : 'disabled'}>Afrekenen · ${euro(cost)}</button></div>`;
  }
  do_look(k, v) { this.look1[k] = v; this.player.setLook({ ...this.look1 }); this.audio.play('click'); this.render(); }
  do_lookbuy() {
    const ch = this.changed(); if (!ch.length) return;
    const cost = this.open === 'barber' ? BARBER_PRICE : ch.reduce((s, k) => s + (CLOTHES[k] || 0), 0);
    if (!this.pay(cost)) return;
    saveLook(this.look1); this.look0 = { ...this.look1 };
    if (this.open === 'barber') {
      // a new head: half the clips stop matching, and a BOA search without a chase cools down a star
      const v = this.npcs.social.viral; for (const d in v) v[d] = Math.floor(v[d] / 2);
      const chased = this.police.live?.().some(b => b.state === 'pursuit');
      if (this.police.level > 0 && !chased) this.police.level = Math.max(0, this.police.level - 1);
      this.msg = 'Strak! Minder mensen herkennen je nu van de video\'s.';
    } else this.msg = 'Afgerekend. Staat je goed.';
    this.render();
  }

  // ---------- houses and garages ----------
  ui_house(s) {
    const own = this.state.houses[this.open], cars = this.state.garage[this.open] || [], drv = this.cars.driving;
    if (!own) return `<p class="lead">${s.name}. Je eigen plek: slapen en opslaan, je wanted level kwijt, en een garage voor ${s.cars} ${s.cars === 1 ? 'auto' : "auto's"} waar je je auto ook gratis laat repareren.</p>
      <div class="row"><button class="go" data-a="buyhouse" ${this.economy.cash < s.price ? 'disabled' : ''}>Kopen · ${euro(s.price)}</button></div>`;
    const c = this.cars.car, hp = Math.round(c?.hp ?? 100);
    return `<p class="lead">Thuis. ${drv ? `Je staat voor de deur met een ${this.cars.spec?.name?.toLowerCase() || 'auto'} (${hp}%).` : ''}</p>
      <div class="row"><button data-a="sleep" ${drv ? 'disabled' : ''}>Slapen tot 8:00 · opslaan · wanted weg</button></div>
      <h4>Garage · ${cars.length}/${s.cars}</h4>
      <ul class="garage">${cars.map((g, i) => `<li><i style="background:${g.color}"></i>${g.name}<button data-a="takeout:${i}" ${drv ? 'disabled' : ''}>Ophalen</button></li>`).join('') || '<li class="empty">Leeg</li>'}</ul>
      ${drv ? `<div class="row"><button data-a="repair" ${hp >= 100 ? 'disabled' : ''}>Repareren (gratis)</button><button data-a="stash" ${cars.length >= s.cars || this.cars.spec?.boat ? 'disabled' : ''}>In de garage zetten</button></div>` : ''}`;
  }
  do_buyhouse() {
    const s = SPECS[this.open]; if (this.state.houses[this.open]) return;
    if (!this.pay(s.price)) return;
    this.state.houses[this.open] = true; this.state.garage[this.open] = []; this.save();
    this.hud.passed?.('Huis gekocht', s.name);
    this.render();
  }
  do_sleep() {
    if (this.police.live?.().some(b => b.state === 'pursuit')) { this.msg = 'Je wordt achtervolgd! Schud ze eerst af.'; return this.render(); }
    const ph = this.phone, m = ph.clock % 1440;
    ph.clock += ((8 * 60 - m) + 1440) % 1440 || 1440;
    this.police.clearWanted?.();
    if (this.player.hp != null) this.player.hp = 100;
    this.economy.save(); this.save();
    this.close();
    this.hud.passed?.('Uitgeslapen', 'Opgeslagen · wanted level weg');
  }
  do_repair() { this.cars.repair(); this.msg = 'Gerepareerd: als nieuw.'; this.audio.play('cash'); this.render(); }
  do_stash() {
    const list = this.state.garage[this.open] ||= [], s = SPECS[this.open];
    if (list.length >= s.cars) return;
    const g = this.cars.stash(); if (!g) return;
    list.push(g); this.save();
    this.close(); this.hud.toast(`${g.name} staat in de garage`);
  }
  do_takeout(i) {
    const list = this.state.garage[this.open] || [], g = list[+i], s = this.spots[this.open]; if (!g) return;
    list.splice(+i, 1); this.save();
    // on the street in front of the house, pointing along it
    const off = s.side * 3.6, [x, z] = s.axis === 'x' ? [s.x, lineC(s.line) + off] : [lineC(s.line) + off, s.z];
    const rot = s.axis === 'x' ? (s.side > 0 ? -Math.PI / 2 : Math.PI / 2) : (s.side > 0 ? Math.PI : 0);
    this.close();
    this.cars.takeOut(g, x, z, rot);
  }

  // ---------- time trial ----------
  startRace() {
    if (!this.route?.length) return;
    let len = 0, prev = this.player.position;
    for (const p of this.route) { len += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p; }
    const limit = Math.round(len / 15 + 10);
    this.race = { k: 0, t: 0, limit, count: 3 };
    this.gates.forEach(g => { g.visible = true; g.material.opacity = .12; });
    this.hud.toast(`Tijdrit! ${this.route.length} checkpoints in ${limit} s · record ${this.state.best ? this.state.best.toFixed(1) + ' s' : 'nog geen'}`);
    this.audio.play('bell');
  }
  endRace(msg, win) {
    const r = this.race; this.race = null;
    this.gates.forEach(g => { g.visible = false; });
    this.raceEl.classList.remove('on');
    if (!win) { this.hud.toast(msg); this.audio.play('miss'); return; }
    const left = r.limit - r.t, prize = Math.round(150 + left * 20), rec = !this.state.best || r.t < this.state.best;
    if (rec) { this.state.best = r.t; this.save(); }
    this.earn(prize);
    this.hud.passed?.(rec ? 'Nieuw record!' : 'Tijdrit gehaald', `${r.t.toFixed(1)} s · +${euro(prize)}`);
  }
  updateRace(dt) {
    const r = this.race;
    if (!this.cars.driving) return this.endRace('Tijdrit afgebroken: je stapte uit');
    if (r.count > 0) {
      const before = Math.ceil(r.count); r.count -= dt;
      if (Math.ceil(r.count) !== before && r.count > 0) this.audio.play('tap');
      this.raceEl.innerHTML = `<b>${Math.max(1, Math.ceil(r.count))}</b>`; this.raceEl.classList.add('on');
      if (r.count <= 0) this.audio.play('bell');
      return;
    }
    r.t += dt;
    const p = this.player.position, g = this.route[r.k];
    this.gates.forEach((m, i) => { m.material.opacity = i === r.k ? .45 + Math.sin(r.t * 6) * .1 : i === r.k + 1 ? .16 : 0; m.visible = i >= r.k; });
    if (Math.hypot(p.x - g.x, p.z - g.z) < 7) {
      r.k++; this.audio.play('click');
      if (r.k >= this.route.length) return this.endRace('', true);
    }
    const left = r.limit - r.t;
    if (left <= 0) return this.endRace('Tijd op! Tijdrit mislukt');
    this.raceEl.innerHTML = `<small>TIJDRIT</small><b>${left.toFixed(1)}</b><span>checkpoint ${r.k + 1}/${this.route.length} · ${Math.round(Math.hypot(p.x - g.x, p.z - g.z))} m</span>${this.state.best ? `<em>record ${this.state.best.toFixed(1)} s</em>` : ''}`;
    this.raceEl.classList.toggle('low', left < 8);
  }

  // ---------- every frame ----------
  update(dt, t) {
    for (const s of Object.values(this.spots)) {                 // the rings pulse
      const k = 1 + Math.sin(t * 3 + s.x) * .06;
      s.ring.scale.setScalar((s.road ? 2.6 : 1) * k);
      s.ring.visible = !this.race;
    }
    if (this.race) return this.updateRace(dt);
    const s = this.near(); if (!s) return;
    const label = s.road ? 'Tijdrit starten' : s.type === 'house' ? (this.state.houses[s.id] ? 'Naar binnen · slapen · garage' : `${s.name} · te koop`)
      : s.type === 'gym' ? 'Trainen' : s.type === 'cafe' ? 'Darten met Ome Joop' : s.type === 'barber' ? 'Naar de kapper' : 'Kleding kopen';
    this.hud.prompt([['E', label]]);
  }

  load() {
    let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
    this.state = { gym: { sprint: 0, jump: 0, ...(s.gym || {}) }, best: s.best || 0, houses: s.houses || {}, garage: s.garage || {} };
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (_) {} }
}
export const ACT_KEY = KEY;
