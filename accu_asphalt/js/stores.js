import { makeHuman, poseStand } from './humans.js';
import { UPGRADES } from './economy.js';

// Shops where you spend your money. The heler only buys; tools, weapons and gear come from here.
// Each shop has a counter (world.counter): walk up to it and press E.
const REACH = 2.2;
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
export const STORES = {
  wapens: {
    name: 'Wapenhandel De Jager', kick: 'De Knoop · naast de heler', items: ['mes', 'pistool', 'kogels'],
    theme: { bg: '#1f2326', fg: '#e9e6df', accent: '#e3b11c', line: 'rgba(233,230,223,.18)' }, noStars: true,
    keeper: { skin: '#e0b896', hair: '#6a6a6a', shirt: '#4a5a3a', sleeve: '#4a5a3a', pants: '#3a3226', shoes: '#2a2116', hat: 'cap', capColor: '#4a5a3a' },
    quotes: ['Jacht en sport, staat op de gevel. Wat jij ermee doet, wil ik niet weten.', 'Contant. En je bent hier nooit geweest.', 'Met een pistool heb je binnen tien seconden de hele stad achter je aan. Gewoon zodat je het weet.', 'Mes is stiller. Ik zeg het maar.'],
  },
  klus: {
    name: 'Klusmarkt De Hamer', kick: 'De Knoop · bouwmarkt', items: ['schaar', 'handen', 'slijptol', 'rugzak1', 'rugzak2'],
    theme: { bg: '#fff7ef', fg: '#2a2116', accent: '#ff6a00', line: 'rgba(42,33,22,.15)' },
    keeper: { skin: '#d2a07c', hair: '#3a2a1e', shirt: '#ff6a00', sleeve: '#ff6a00', pants: '#2b3a5a', shoes: '#2a2116' },
    quotes: ['Betonschaar? Voor je… schuur, zeker.', 'Klant is koning. Ook als de klant er verdacht uitziet.', 'Slijptol is in de aanbieding. Oordoppen niet.', 'Grotere rugzak? Voor de boodschappen, hè.'],
  },
  telefoon: {
    name: 'Tel-O-Foon', kick: 'Passage De Kroon · reparatie & accessoires', items: ['jammer', 'relais'],
    theme: { bg: '#0b1a2a', fg: '#e9f6ff', accent: '#2fb3ff', line: 'rgba(233,246,255,.15)' },
    keeper: { skin: '#b07a52', hair: '#111', shirt: '#2fb3ff', sleeve: '#2fb3ff', pants: '#1c1c1c', shoes: '#e8e6df' },
    quotes: ['Scherm kapot? Nee? Dan wil je zeker het ándere kastje.', 'Wat onder de toonbank ligt, is niet te koop. Behalve voor jou.', 'Camera\'s houden niet van dit ding. Ik ook niet, eerlijk gezegd.'],
  },
  fiets: {
    name: 'Fietsenmaker Jan', kick: 'Passage De Kroon · sinds 1987', items: ['fatbike'],
    theme: { bg: '#f2ead8', fg: '#2b3a5a', accent: '#2f4f3e', line: 'rgba(43,58,90,.18)' },
    keeper: { skin: '#f0cfb0', hair: '#c9c3b6', shirt: '#2f4f3e', sleeve: '#2f4f3e', pants: '#3a3226', shoes: '#2a2116' },
    quotes: ['Een fatbike mét papieren. Dan hoef je nooit meer weg te rennen.', 'Ik verkoop alleen fietsen die van míj zijn. Dat is tegenwoordig bijzonder.', 'Mijn rek heeft een alarm, mocht je op ideeën komen.'],
  },
};

export class Stores {
  constructor(scene, world, player, economy, police, hud, audio) {
    Object.assign(this, { scene, world, player, economy, police, hud, audio });
    this.el = document.getElementById('store');
    this.el.addEventListener('click', e => this.onClick(e));
    this.open = null;
    this.keepers = [];
    this.useSpots(world.stores);
  }
  // the counters on this map (the low-poly city has its own shops); every keeper goes along
  useSpots(stores) {
    for (const [id, s] of Object.entries(STORES)) {
      const spot = stores[id];
      let k = this.keepers.find(q => q.id === id);
      if (!k && !spot) continue;
      if (!k) { k = { id, h: makeHuman(s.keeper), spot }; this.scene.add(k.h.root); this.keepers.push(k); }
      k.spot = spot || null;
      k.h.root.visible = !!spot;
      if (spot) { k.h.root.position.set(spot.keeper.x, 0, spot.keeper.z); k.h.root.rotation.y = spot.keeper.rot; }
    }
  }

  // which shop's counter are you standing at?
  near() {
    if (this.player.bike) return null;
    const p = this.player.position;
    for (const [id, spot] of Object.entries(this.world.stores)) if (STORES[id] && Math.hypot(p.x - spot.till.x, p.z - spot.till.z) < REACH) return id;
    return null;
  }
  label(id) { return `Winkelen bij ${STORES[id].name}`; }

  show(id) {
    const s = STORES[id];
    if (s.noStars && this.police.level > 0) { this.hud.toast(`${s.name}: "Met BOA's op je hielen? Rot op, kom straks maar terug."`); return false; }
    this.open = id;
    this.quote = s.quotes[Math.floor(Math.random() * s.quotes.length)];
    this.render();
    this.el.classList.add('on');
    this.audio.play('tap');
    return true;
  }
  hide() { this.open = null; this.el.classList.remove('on'); }

  render() {
    const s = STORES[this.open], e = this.economy, t = s.theme;
    const rows = s.items.map(id => UPGRADES.find(u => u.id === id)).filter(Boolean).map(u => {
      const own = !u.repeat && e.has(u.id), locked = u.req && !e.has(u.req), poor = e.cash < u.price;
      const label = own ? 'In bezit' : locked ? (u.req === 'pistool' ? 'Eerst pistool' : 'Eerst rugzak') : poor ? 'Te duur' : 'Koop';
      const extra = u.id === 'kogels' && e.has('pistool') ? ` · je hebt er ${e.ammo}` : '';
      return `<li class="${own ? 'own' : ''}"><div><strong>${u.name}</strong><small>${u.desc}${extra}</small></div><b>${euro(u.price)}</b>
        <button data-buy="${u.id}" ${own || locked || poor ? 'disabled' : ''}>${label}</button></li>`;
    }).join('');
    this.el.style.cssText = `--bg:${t.bg};--fg:${t.fg};--ac:${t.accent};--ln:${t.line}`;
    this.el.innerHTML = `<div class="box">
      <header><div><div class="kick">${s.kick}</div><h3>${s.name}</h3></div><div class="wallet"><small>Op zak</small>${euro(e.cash)}</div></header>
      <p class="quote">"${this.quote}"</p>
      <ul>${rows}</ul>
      <footer><span>Verkopen? Dat doe je bij de heler.</span><button data-close>Naar buiten (E)</button></footer></div>`;
  }

  onClick(ev) {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    if (b.hasAttribute('data-close')) return this.onClose?.();
    if (b.dataset.buy && this.economy.buy(b.dataset.buy)) {
      const u = UPGRADES.find(x => x.id === b.dataset.buy);
      this.hud.toast(`Gekocht: ${u.name}`);
      this.render();
    }
  }

  update(t) {
    const p = this.player.position;
    for (const k of this.keepers) {
      if (!k.spot) continue;
      const d =Math.hypot(p.x - k.spot.keeper.x, p.z - k.spot.keeper.z);
      k.h.root.visible = d < 110;
      if (!k.h.root.visible) continue;
      poseStand(k.h, t + k.spot.keeper.x);
      // look at you when you come close
      const want = d < 8 ? Math.atan2(p.x - k.spot.keeper.x, p.z - k.spot.keeper.z) : k.spot.keeper.rot;
      let a = want - k.h.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
      k.h.root.rotation.y += a * .08;
    }
  }
}
