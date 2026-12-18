import { UPGRADES } from './economy.js';
import { districtAt } from './world.js';

// Dev menu (F2 or `): a side panel for testing. The city keeps running behind it, so you can
// watch the time of day or the weather change. Money, gear, health, BOAs, time, weather,
// teleports and a car on the spot. Nothing here is saved except money and gear.
export class DevMenu {
  constructor(g) {
    this.g = g;                         // { player, economy, police, npcs, life, phone, world, cars, hud, maxHp }
    this.open = false;
    this.god = false; this.ghost = false; this.turbo = false; this.freeze = null;
    this.infoT = 0;
    this.build();
  }

  build() {
    const el = this.el = document.createElement('aside');
    el.id = 'dev';
    const btn = (act, label) => `<button data-act="${act}">${label}</button>`;
    const tog = (act, label) => `<button class="tog" data-act="${act}">${label}</button>`;
    const spots = this.spots();
    el.innerHTML = `
      <header><b>DEV</b><span>Accu &amp; Asphalt</span><button data-act="close" title="Sluiten (F2)">×</button></header>
      <pre id="devInfo"></pre>
      <h4>Geld &amp; spullen</h4>
      <div class="row">${btn('cash:1000', '+ € 1.000')}${btn('cash:10000', '+ € 10.000')}${btn('cash:100000', '+ € 100.000')}</div>
      <div class="row">${btn('gear', 'Alle spullen')}${btn('ammo', '+ 60 kogels')}${btn('relais', 'Relaisbox')}</div>
      <h4>Speler</h4>
      <div class="row">${btn('heal', 'Levensbalk vol')}${tog('god', 'Onsterfelijk')}${tog('turbo', 'Turbo')}</div>
      <div class="row">${btn('car', 'Auto hier')}</div>
      <h4>BOA's</h4>
      <div class="row">${tog('ghost', 'Onzichtbaar')}${btn('clear', 'Wanted wissen')}</div>
      <h4>Tijd</h4>
      <div class="row range"><input type="range" id="devHour" min="0" max="23.75" step=".25"><output id="devHourOut"></output></div>
      <div class="row">${btn('hour:8', 'Ochtend')}${btn('hour:14', 'Middag')}${btn('hour:21', 'Schemer')}${btn('hour:1', 'Nacht')}</div>
      <div class="row">${tog('freeze', 'Tijd stilzetten')}</div>
      <h4>Weer</h4>
      <div class="row">${btn('rain:0', 'Droog')}${btn('rain:.35', 'Motregen')}${btn('rain:1', 'Regen')}</div>
      <h4>Wereld</h4>
      <div class="row">${tog('lowpoly', 'Low-poly stad (test)')}</div>
      <h4>Teleport</h4>
      <div class="tp">${spots.map((s, i) => `<button data-act="tp:${i}">${s.name}</button>`).join('')}</div>`;
    document.body.appendChild(el);
    this.tpList = spots;
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      this.act(b.dataset.act);
      b.blur();
    });
    const hour = el.querySelector('#devHour');
    hour.addEventListener('input', () => this.setHour(+hour.value));
    // keys typed into the panel must not walk the player around
    el.addEventListener('keydown', e => { if (e.code !== 'F2' && e.code !== 'Backquote' && e.code !== 'Escape') e.stopPropagation(); });
  }

  // landmarks from the map, plus the heler and the shops
  spots() {
    const w = this.g.world, out = [], seen = new Set();
    for (const p of w.pois) {
      const x = p.x ?? (p.minX + p.maxX) / 2, z = p.z ?? (p.minZ + p.maxZ) / 2;
      if (!p.name || x == null || seen.has(p.name)) continue;
      seen.add(p.name); out.push({ name: p.name, x, z });
    }
    if (w.dealer?.x != null) out.unshift({ name: 'De heler', x: w.dealer.x, z: w.dealer.z });
    return out;
  }

  act(a) {
    const { player, economy, police, life, hud, cars } = this.g;
    const [k, v] = a.split(':');
    if (k === 'close') return this.toggle(false);
    if (k === 'cash') { economy.cash += +v; economy.save(); hud.cash(economy.cash, true); hud.toast(`Dev · + € ${(+v).toLocaleString('nl-NL')}`); }
    if (k === 'gear') {
      for (const u of UPGRADES) if (!u.repeat) economy.owned.add(u.id);
      economy.ammo += 60; economy.apply?.(); economy.save(); hud.toast('Dev · alle spullen');
    }
    if (k === 'ammo') { economy.owned.add('pistool'); economy.ammo += 60; economy.save(); hud.toast(`Dev · ${economy.ammo} kogels`); }
    if (k === 'relais') { economy.owned.add('relais'); economy.save(); hud.toast('Dev · relaisbox (eenmalig)'); }
    if (k === 'heal') { player.hp = this.g.maxHp; player.safeT = 99; }
    if (k === 'god') { this.god = !this.god; hud.toast(this.god ? 'Dev · onsterfelijk' : 'Dev · weer sterfelijk'); }
    if (k === 'turbo') {
      this.turbo = !this.turbo;
      if (this.turbo) { this.saved = [player.sprintMul, player.jumpMul]; player.sprintMul = 2.6; player.jumpMul = 1.8; }
      else [player.sprintMul, player.jumpMul] = this.saved || [1, 1];
    }
    if (k === 'ghost') { this.ghost = !this.ghost; if (this.ghost) police.clearWanted(); hud.toast(this.ghost ? "Dev · BOA's en mensen zien je niet" : 'Dev · weer zichtbaar'); }
    if (k === 'clear') { police.clearWanted(); hud.toast('Dev · wanted gewist'); }
    if (k === 'hour') this.setHour(+v);
    if (k === 'freeze') { this.freeze = this.freeze == null ? this.g.phone.clock : null; }
    if (k === 'rain') { life.rain = life.rainTarget = +v; life.nextWeather = this.g.phone.clock + 600; }
    if (k === 'car') this.spawnCar();
    if (k === 'tp') { if (this.g.lowpoly?.on) { hud.toast('Eerst terug naar de stad (Wereld)'); return; } this.teleport(this.tpList[+v]); }
    if (k === 'lowpoly') this.g.lowpoly.toggle().then(() => this.marks());
    if (k === 'car' && cars.driving) this.toggle(false);
    this.marks();
  }

  setHour(h) {
    const ph = this.g.phone, day = Math.floor(ph.clock / 1440);
    ph.clock = day * 1440 + h * 60;
    if (this.freeze != null) this.freeze = ph.clock;
  }

  teleport(s) {
    if (!s) return;
    const { player: p, phone, cars } = this.g;
    if (cars.driving) cars.exit(true, true);
    const f = phone.freeSpot(s.x, s.z);
    p.position.set(f.x, 0, f.z);
    if (p.bike) { p.bike.x = f.x; p.bike.z = f.z; p.bike.y = 0; p.speedB = 0; }
    p.vy = 0; p.vel?.set(0, 0, 0);
    this.g.hud.toast(`Dev · ${s.name}`);
  }

  // a car of your own, parked beside you and already open
  spawnCar() {
    const { player: p, phone, cars } = this.g;
    if (cars.driving || p.bike) { this.g.hud.toast(p.bike ? 'Eerst afstappen (F)' : 'Je zit al in een auto'); return; }
    const h = p.heading, f = phone.freeSpot(p.position.x + Math.cos(h) * 3, p.position.z - Math.sin(h) * 3);
    const colors = ['#111417', '#1d2a3a', '#e9ecef', '#5a6168', '#3a0f14', '#0f2a1f', '#c0392b', '#e3b11c'];
    const c = { x: f.x, z: f.z, rot: h, color: colors[Math.floor(Math.random() * colors.length)], mine: true };
    cars.enter(c);
  }

  marks() {
    const on = { god: this.god, ghost: this.ghost, turbo: this.turbo, freeze: this.freeze != null, lowpoly: !!this.g.lowpoly?.on };
    for (const b of this.el.querySelectorAll('.tog')) b.classList.toggle('on', !!on[b.dataset.act]);
  }

  toggle(force) {
    this.open = force ?? !this.open;
    this.el.classList.toggle('open', this.open);
    if (this.open) { this.marks(); this.info(); this.g.onOpen?.(); } else this.g.onClose?.();
  }

  info() {
    const { player: p, life, police, economy } = this.g;
    const x = p.position.x, z = p.position.z;
    this.el.querySelector('#devInfo').textContent =
      `x ${x.toFixed(1)}  z ${z.toFixed(1)}  y ${p.position.y.toFixed(1)}\n` +
      `${this.g.lowpoly?.on ? 'low-poly stad' : districtAt(x, z) || '·'} · ${life.timeText} · ${life.weatherText}\n` +
      `wanted ${police.level ?? 0} · € ${Math.round(economy.cash).toLocaleString('nl-NL')} · ${Math.round(this.fps || 0)} fps`;
    const hour = this.el.querySelector('#devHour');
    if (document.activeElement !== hour) hour.value = life.hour;
    this.el.querySelector('#devHourOut').textContent = life.timeText;
  }

  // every frame, after the city has updated
  tick(dt) {
    const { player, police, npcs } = this.g;
    this.fps = this.fps ? this.fps + (1 / Math.max(dt, 1e-3) - this.fps) * .05 : 60;
    if (this.god) { player.hp = this.g.maxHp; player.safeT = 99; }
    if (this.ghost) { police.visMul = 0; npcs.visMul = 0; if (police.level > 0) police.clearWanted(); }
    if (this.freeze != null) this.g.phone.clock = this.freeze;
    if (this.open && (this.infoT -= dt) <= 0) { this.infoT = .25; this.info(); }
  }
}
