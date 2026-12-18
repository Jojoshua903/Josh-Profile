import { TITLES, REWARD, CAST } from './story.js';
import { UPGRADES } from './economy.js';

// The pause menu once you're playing (GTA style): the game stays visible, blurred and dark, behind
// a tab bar. KAART is the phone's city map, big (drag, scroll, click for a waypoint); VERHAAL the
// eight chapters of Hoogspanning; CREW who you know and what they do for you; STATS what you've
// done; and the menu's own panels (Uiterlijk, Instellingen, Besturing) are borrowed from the title
// screen while this is open, so all their wiring keeps working. Q / E or ← → switch tabs.
const TABS = [['map', 'Kaart'], ['story', 'Verhaal'], ['crew', 'Crew'], ['stats', 'Stats'], ['look', 'Uiterlijk'], ['settings', 'Instellingen'], ['controls', 'Besturing']];
const BORROW = { look: 'panel-look', settings: 'panel-settings', controls: 'panel-controls' };
const DIST = { dorp: 'Het Dorp', stad: 'De Rijke Stad', villa: 'De Vrijstaande Huizen', snelweg: 'De Snelweg', lowpoly: 'Blokstad' };
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CREW = [
  ['renas', 'De onderwereld. Regelt de deals en betaalt de hoofdstukken.', s => s.flags.metBinas, 'Klussen via je telefoon (P)'],
  ['thomas', 'Informant. Tips voor geld, en altijd een eigen spel.', s => s.flags.metThomas, 'Tips via de telefoon'],
  ['josh', 'Hacker met drone Kraai. Ziet alles wat Adam ziet.', s => s.crew.josh, 'T · camera\'s en telefoons uit · F: sloten op afstand'],
  ['lars', 'Klein, snel, brutaal. Door elke kier.', s => s.crew.lars, 'Rugzak: één accu extra'],
  ['milo', 'Tovenaar. Rook, licht en misleiding.', s => s.crew.milo, 'V · rook: getuigen vergeten je, BOA\'s zoeken verkeerd'],
  ['adam', 'Commandant Handhaving. Wordt strenger met elk hoofdstuk.', s => s.flags.adam || s.ch > 2, 'Vijand'],
];

export class PauseMenu {
  constructor(o) {
    Object.assign(this, o);               // phone, story, economy, police, player, life, acts, npcs, looks, audio, lowpoly, districtAt, onResume, onMainMenu
    this.el = document.getElementById('pm');
    this.tab = 'map'; this.on = false; this.home = {};
    this.el.addEventListener('click', e => {
      const t = e.target.closest('[data-tab]'); if (t) { this.show(t.dataset.tab); this.audio.play('toast'); return; }
      const a = e.target.closest('[data-pm]'); if (!a) return;
      if (a.dataset.pm === 'resume') this.onResume();
      if (a.dataset.pm === 'main') this.onMainMenu();
      if (a.dataset.pm === 'zin') { this.phone.zoomMap(1.4); this.drawMap(); }
      if (a.dataset.pm === 'zout') { this.phone.zoomMap(1 / 1.4); this.drawMap(); }
      if (a.dataset.pm === 'me') { this.phone.mapPan = null; this.drawMap(); }
      if (a.dataset.pm === 'nowp') { this.phone.waypoint = null; this.phone.save?.(); this.drawMap(); }
    });
  }

  open() {
    this.on = true; this.el.classList.add('on');
    this.zoom0 = this.phone.mapZoom; this.phone.mapZoom = 1.4; this.phone.mapPan = null;
    this.show(this.tab);
    this.tick();
  }
  close() {
    if (!this.on) return;
    this.on = false; this.el.classList.remove('on');
    this.giveBack();
    this.phone.mapZoom = this.zoom0 ?? this.phone.mapZoom; this.phone.mapPan = null;
    cancelAnimationFrame(this.raf);
  }
  // the title screen's panels come over into the body, and go home again afterwards
  giveBack() {
    for (const [, id] of Object.entries(BORROW)) {
      const p = document.getElementById(id), h = this.home[id];
      if (p && h && p.parentNode !== h.parent) { h.parent.insertBefore(p, h.next); p.classList.remove('open'); }
    }
  }
  show(tab) {
    this.tab = tab; this.giveBack();
    this.el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const body = this.el.querySelector('.pm-body');
    if (BORROW[tab]) {
      const p = document.getElementById(BORROW[tab]);
      this.home[p.id] ||= { parent: p.parentNode, next: p.nextSibling };
      body.innerHTML = ''; body.appendChild(p); p.classList.add('open');
      if (tab === 'look') this.looks.show();
      body.className = 'pm-body borrowed';
      return;
    }
    body.className = 'pm-body ' + tab;
    body.innerHTML = this['ui_' + tab]();
    if (tab === 'map') {
      const cv = body.querySelector('canvas'); this.phone.bindMap(cv);
      const click = cv.onclick; cv.onclick = e => { click(e); if (this.phone.waypoint) this.show('map'); };   // a new waypoint: the side panel shows it
      this.drawMap();
    }
  }
  key(e) {
    const i = TABS.findIndex(t => t[0] === this.tab);
    if (e.code === 'KeyQ' || e.code === 'ArrowLeft') { this.show(TABS[(i + TABS.length - 1) % TABS.length][0]); this.audio.play('toast'); return true; }
    if (e.code === 'KeyE' || e.code === 'ArrowRight') { this.show(TABS[(i + 1) % TABS.length][0]); this.audio.play('toast'); return true; }
    return false;
  }

  // the header strip: who, where, when, money, wanted
  head() {
    const p = this.player.position, d = this.lowpoly?.on ? 'lowpoly' : this.districtAt(p.x, p.z), lv = this.police.level;
    this.el.querySelector('.pm-top').innerHTML = `
      <div class="pm-me"><i>${'🧍'}</i><div><b>Jij</b><small>${DIST[d] || 'Onderweg'}${this.life.place ? ' · ' + esc(this.life.place) : ''}</small></div></div>
      <div class="pm-chips"><span>🕒 ${this.life.timeText}</span><span class="cash">${euro(this.economy.cash)}</span>
      <span class="stars">${Array.from({ length: 5 }, (_, k) => `<i class="${k < lv ? 'on' : ''}">★</i>`).join('')}</span></div>`;
  }
  tick() {
    if (!this.on) return;
    this.head();
    if (this.tab === 'map') this.drawMap();
    this.raf = setTimeout(() => requestAnimationFrame(() => this.tick()), 250);
  }

  // ---------- Kaart ----------
  ui_map() {
    const s = this.story, g = this.phone.goal;
    const obj = s.step && s.cardState?.text ? s.cardState.text : g ? (g.title || 'Klus voor Binas') : 'Vrij rondrijden';
    return `<div class="pm-mapwrap"><canvas width="900" height="900"></canvas>
      <div class="pm-zoom"><button data-pm="zin">+</button><button data-pm="zout">−</button><button data-pm="me">⌖</button></div></div>
      <div class="pm-side">
        <h4>Nu</h4><p class="obj">${esc(typeof obj === 'string' ? obj : '')}</p>
        <h4>Waypoint</h4><p>Klik op de kaart om een route te zetten.</p>
        ${this.phone.waypoint ? '<button data-pm="nowp">Waypoint weghalen</button>' : ''}
        <h4>Legenda</h4>
        <ul class="leg"><li><i style="background:#c0392b">B</i>Binas</li><li><i style="background:#ffc917;color:#003082">€</i>Heler</li>
        <li><i style="background:#003082">H</i>Fietstaxi-halte</li><li><i style="background:#ffc917;color:#12161c">!</i>Doel van de missie</li>
        <li><i style="background:#d94f8a">✕</i>Jouw waypoint</li><li><i style="background:#fff;color:#12161c">▲</i>Jij</li></ul>
        <p class="hint">Slepen = schuiven · scrollen = zoomen</p>
      </div>`;
  }
  drawMap() { const cv = this.el.querySelector('.pm-mapwrap canvas'); if (cv) this.phone.drawCity(cv); }

  // ---------- Verhaal ----------
  ui_story() {
    const s = this.story;
    const rows = TITLES.slice(1).map((t, k) => {
      const n = k + 1, done = s.done || n < s.ch, now = !s.done && n === s.ch;
      return `<li class="${done ? 'done' : now ? 'now' : 'lock'}"><b>${n}</b><div><strong>${done || now ? esc(t) : '???'}</strong>
        <small>${done ? 'Voltooid' : now ? esc(s.partName || 'Wacht op een bericht van Binas') : 'Nog niet vrijgespeeld'}</small></div><em>${done || now ? euro(REWARD[n]) : ''}</em></li>`;
    }).join('');
    const pct = Math.round(((s.done ? 8 : s.ch - 1) / 8) * 100);
    return `<div class="pm-story"><div class="pm-ttl"><small>Verhaal</small><h2>Hoogspanning</h2>
      <div class="bar"><i style="width:${pct}%"></i></div><p>${pct}% voltooid · ${s.done ? 'het verhaal is uit, de stad is van jou' : 'hoofdstuk ' + s.ch + ' van 8'}</p>
      ${s.cardState?.text && s.steps ? `<div class="goal"><small>Doel</small>${esc(s.cardState.text)}</div>` : ''}</div>
      <ol class="pm-ch">${rows}</ol></div>`;
  }

  // ---------- Crew ----------
  ui_crew() {
    const s = this.story;
    return `<div class="pm-crew">${CREW.map(([k, txt, known, perk]) => {
      const c = CAST[k], on = known(s);
      return `<div class="card ${on ? '' : 'lock'} ${k === 'adam' ? 'foe' : ''}" style="--c:${c.color}"><i>${on ? c.init : '?'}</i>
        <b>${on ? c.name : 'Onbekend'}</b><small>${on ? esc(c.role) : 'Kom je later in het verhaal tegen'}</small>
        ${on ? `<p>${esc(txt)}</p><em>${esc(perk)}</em>` : ''}</div>`;
    }).join('')}</div>`;
  }

  // ---------- Stats ----------
  ui_stats() {
    const e = this.economy, a = this.acts?.state || { gym: {}, houses: {} }, soc = this.npcs.social;
    const tools = UPGRADES.filter(u => !u.repeat);
    const houses = Object.keys(a.houses || {}).filter(k => a.houses[k]).map(k => k === 'villa' ? 'Villa' : 'Rijtjeshuis');
    const tiles = [
      ['Op zak', euro(e.cash)], ['Totaal verdiend', euro(e.earned)], ['Kogels', e.has('pistool') ? e.ammo : '·'],
      ['Gereedschap', `${tools.filter(u => e.has(u.id)).length} / ${tools.length}`], ['Klussen voor Binas', this.phone.mi || 0],
      ['Clips online', soc?.total?.() ?? 0], ['Sprint (gym)', `${a.gym?.sprint || 0} / 5`], ['Sprong (gym)', `${a.gym?.jump || 0} / 5`],
      ['Tijdrit-record', a.best ? a.best.toFixed(1) + ' s' : '·'], ['Huizen', houses.join(' + ') || 'geen'],
    ];
    return `<div class="pm-stats">${tiles.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
      <h4>Gereedschap</h4><div class="pm-owned">${tools.map(u => `<span class="${e.has(u.id) ? '' : 'no'}">${esc(u.name)}</span>`).join('')}</div>`;
  }
}
