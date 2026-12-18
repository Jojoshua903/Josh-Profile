import { makeHuman, poseStand } from './humans.js';

// We Have Shoes (WHS), De Rijke Stad: walk up to the till and press E. Every pair changes the colour
// of your sneakers; the better ones make you sprint a little faster or jump a little higher.
const SAVE_KEY = 'accu-asphalt-shoes';
const REACH = 2.6;
export const SHOES = [
  { id: 'gympen',  name: 'Kringloop-gympen',     brand: 'je eigen',        price: 0,   upper: '#e8e6df', sole: '#cfcac0', sprint: 1,    jump: 1,    desc: 'Waar je mee uit Tanger kwam. Grijs, versleten, trouw.' },
  { id: 'slides',  name: 'WHS Badslippers',      brand: 'WHS',             price: 15,  upper: '#2b6cb0', sole: '#1c1c1c', sprint: .94,  jump: .92,  desc: 'Comfortabel voor de shisha lounge. Rennen? Liever niet.' },
  { id: 'runner',  name: 'Lobon Runner',         brand: 'Lobon Sportswear', price: 90, upper: '#f4f1ea', sole: '#d71920', sprint: 1.05, jump: 1,    desc: 'Lichte hardloopschoen. Sprinten +5%.' },
  { id: 'high',    name: 'Hinterland High-Top',  brand: 'Hinterland',      price: 140, upper: '#d71920', sole: '#f4f1ea', sprint: 1.04, jump: 1.1,  desc: 'Hoge basketbalschoen met veel demping. Springen +10%, sprinten +4%.' },
  { id: 'rearwall', name: 'Rearwall Drop "Nacht"', brand: 'Rearwall',      price: 260, upper: '#1c1c1c', sole: '#3ddc84', sprint: 1.08, jump: 1.08, desc: 'Limited drop, zwarte upper, groene zool. Sprinten +8%, springen +8%.' },
  { id: 'boots',   name: 'Callus Werkschoen',    brand: 'Callus',          price: 180, upper: '#6b4a2a', sole: '#2a2116', sprint: 1,    jump: 1.04, desc: 'Stalen neus, grip op natte containers. Springen +4%.' },
];
const QUOTES = ['Maat 43? Die hebben we. We hebben alles. We Have Shoes.', 'Passen mag, rennen zonder te betalen niet.', 'Deze week: tweede paar halve prijs. Grapje, gewoon volle prijs.', 'Pas op, de BOA\'s winkelen hier ook.'];
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');

export class ShoeStore {
  constructor(scene, world, player, economy, hud, audio) {
    Object.assign(this, { scene, world, player, economy, hud, audio });
    this.owned = new Set(['gympen']); this.worn = 'gympen';
    this.open = false;
    this.el = document.getElementById('whs');
    this.el.addEventListener('click', e => this.onClick(e));
    this.load();
    this.wear(this.worn, true);
    this.useSpot(world.spots.whs);
  }
  // the shop on this map (the low-poly city has its own WHS); the cashier goes along
  useSpot(spot) {
    this.spot = spot || null;
    if (!spot) { if (this.cashier) this.cashier.root.visible = false; return; }
    // the cashier behind the till: white shirt, red WHS cap
    if (!this.cashier) {
      this.cashier = makeHuman({ skin: '#8a5a3c', hair: '#1a1410', shirt: '#f4f1ea', pants: '#1c1c1c', shoes: '#d71920', hat: 'cap', capColor: '#d71920' });
      this.scene.add(this.cashier.root);
    }
    const c = spot.cashier;
    this.cashier.root.position.set(c.x, 0, c.z); this.cashier.root.rotation.y = c.rot; this.cashier.root.visible = true;
  }

  near() { return !!this.spot && !this.player.bike && Math.hypot(this.player.position.x - this.spot.till.x, this.player.position.z - this.spot.till.z) < REACH; }

  update(t) { if (this.cashier) poseStand(this.cashier, t); }

  wear(id, quiet) {
    const s = SHOES.find(x => x.id === id) || SHOES[0];
    this.worn = s.id;
    this.player.setShoes(s.upper, s.sole);
    this.player.sprintMul = s.sprint; this.player.jumpMul = s.jump;
    if (!quiet) { this.audio.play('buy'); this.hud.toast(`Je draagt nu: ${s.name}`); }
    this.save();
  }

  show() {
    this.open = true;
    this.quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    this.render();
    this.el.classList.add('on');
    this.audio.play('tap');
  }
  hide() { this.open = false; this.el.classList.remove('on'); }

  render() {
    const cash = this.economy.cash;
    const rows = SHOES.map(s => {
      const own = this.owned.has(s.id), on = this.worn === s.id;
      const btn = on ? '<button disabled>Aan je voeten</button>'
        : own ? `<button data-wear="${s.id}">Aantrekken</button>`
        : `<button data-buy="${s.id}" ${cash < s.price ? 'disabled' : ''}>${cash < s.price ? 'Te duur' : 'Kopen'}</button>`;
      return `<li class="${on ? 'on' : ''}"><i class="pair" style="--u:${s.upper};--s:${s.sole}"><span></span><span></span></i>
        <div><strong>${s.name}</strong><small>${s.brand} · ${s.desc}</small></div><b>${own ? (s.price ? 'In bezit' : '·') : euro(s.price)}</b>${btn}</li>`;
    }).join('');
    this.el.innerHTML = `<div class="box">
      <header><div class="logo"><b>WHS</b><span>WE HAVE SHOES</span></div><div class="wallet"><small>Op zak</small>${euro(cash)}</div></header>
      <p class="tag">"We won't be beaten on price"</p>
      <p class="quote">${this.quote}</p>
      <ul>${rows}</ul>
      <footer><span>De Rijke Stad · open 9–21 uur</span><button data-close>Naar buiten (E)</button></footer></div>`;
  }

  onClick(e) {
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    if (t.hasAttribute('data-close')) return this.onClose?.();
    if (t.dataset.wear) { this.wear(t.dataset.wear); this.render(); }
    if (t.dataset.buy) {
      const s = SHOES.find(x => x.id === t.dataset.buy);
      if (!s || this.economy.cash < s.price) return;
      this.economy.cash -= s.price; this.economy.save(); this.hud.cash(this.economy.cash, false);
      this.owned.add(s.id); this.audio.play('cash');
      this.wear(s.id); this.render();
    }
  }

  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ owned: [...this.owned], worn: this.worn })); } catch (_) {} }
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!s) return;
      this.owned = new Set(['gympen', ...(s.owned || [])]); this.worn = this.owned.has(s.worn) ? s.worn : 'gympen';
    } catch (_) {}
  }
}
export const SHOES_KEY = SAVE_KEY;
