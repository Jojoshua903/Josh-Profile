import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { TYPES } from './bikes.js';
import { makeHuman, poseStand } from './humans.js';
import { mergeColored, box, VC } from './geo.js';

const SAVE_KEY = 'accu-asphalt-v1';
const REACH = 4;
export const UPGRADES = [
  { id: 'schaar',   name: 'Stille betonschaar',        price: 250,  desc: 'Sloten openbreken maakt de helft minder herrie.' },
  { id: 'handen',   name: 'Grip-werkhandschoenen',     price: 300,  desc: 'Accu strippen in 1,5 s in plaats van 2,5 s.' },
  { id: 'rugzak1',  name: 'Grotere rugzak',            price: 400,  desc: "Ruimte voor 4 accu's." },
  { id: 'slijptol', name: 'Accu-slijptol',             price: 650,  desc: 'Geel vak 60% breder en één slag minder per slot.' },
  { id: 'jammer',   name: 'Camera-jammer',             price: 800,  desc: "Druk J: stationscamera's binnen 50 m gaan 20 s uit." },
  { id: 'rugzak2',  name: 'Koeriersrugzak',            price: 1000, desc: "Ruimte voor 6 accu's.", req: 'rugzak1' },
  { id: 'fatbike',  name: 'Eigen fatbike, mét papieren', price: 2500, desc: "49 km/u en legaal. BOA's kijken er niet naar om." },
  { id: 'relais',   name: 'Relaisbox (keyless)',       price: 2000, desc: 'Eenmalig: F vasthouden bij een geparkeerde auto en hij is van jou. Daarna brandt hij op. 1 op 4 gaat het alarm af.' },
  { id: 'mes',      name: 'Zakmes',                    price: 150,  desc: 'Toets 2. Stil, alleen van dichtbij. Getuigen die het zien bellen meteen.', weapon: true },
  { id: 'pistool',  name: 'Pistool + 12 kogels',       price: 1400, desc: 'Toets 3. Op afstand, maar de knal hoort iedereen: direct 3+ sterren.', weapon: true },
  { id: 'kogels',   name: 'Doosje kogels (12)',        price: 90,   desc: 'Bijvullen.', req: 'pistool', repeat: true, weapon: true },
];
const QUOTES = [
  'Niks gezien, niks gehoord. Wat heb je?',
  'Snel een beetje, de buurman doet aan buurtpreventie.',
  'Accu\'s graag zonder GPS-tracker, hè.',
  'Fatbikes doen het goed. Die jongens van veertien betalen alles.',
  'Ik betaal cash. Bonnetje? Nooit van gehoord.',
];
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');

export class Economy {
  constructor(scene, world, player, bikes, theft, police, hud) {
    Object.assign(this, { scene, world, player, bikes, theft, police, hud });
    this.cash = 0; this.earned = 0; this.owned = new Set(); this.ammo = 0;
    this.open = false; this.mood = 1;
    this.el = document.getElementById('shop');
    this.el.addEventListener('click', e => this.onClick(e));
    this.load();
    this.apply();
    this.makeDealer();
    this.hud.cash(this.cash, false);
  }

  // ---------- the dealer and his van ----------
  makeDealer() {
    const d = this.world.dealer, vx = d.x - 2.6, vz = d.z;
    this.scene.add(this.makeVan(vx, vz));
    this.dealerH = makeHuman({
      skin: '#d2a07c', hair: '#3a2a1e', shirt: '#5a5f66', sleeve: '#5a5f66', pants: '#4a4f56', shoes: '#e8e6df', hat: 'cap', capColor: '#111',
      zip: '#e9e6df',
      extras: (tp) => tp.push(
        [new THREE.TorusGeometry(.11, .012, 6, 18).rotateX(1.35).translate(0, .5, .05), '#e3b11c'],     // gold chain
        [box(.012, .4, .005, -.19, .3, .1), '#e9e6df'], [box(.012, .4, .005, .19, .3, .1), '#e9e6df'],  // tracksuit stripes
        [box(.08, .1, .02, .07, .18, .13), '#1a1a1a']),                                                   // bulging pocket
    });
    const g = new THREE.Group(); g.add(this.dealerH.root);
    g.position.set(d.x + .6, 0, d.z + 1.5);
    this.scene.add(g);
    this.world.collider(d.x + .3, d.x + .9, d.z + 1.2, d.z + 1.8, 2);
    this.dealerMesh = g;
  }

  makeVan(x, z) {
    const W = '#e8e4da', GL = '#1e2a33', DK = '#2a2c30';
    const parts = [
      [box(2.1, 1.75, 3.9, 0, 1.28, -.55), W],                                  // cargo box
      [box(2.06, .9, 1.25, 0, .95, 1.95), W],                                   // bonnet
      [box(2.06, .85, .9, 0, 1.75, 1.45), W],                                   // cab
      [box(.02, .55, .75, 1.045, 1.8, 1.45), GL], [box(.02, .55, .75, -1.045, 1.8, 1.45), GL],
      [box(2.14, .22, .2, 0, .5, 2.62), DK], [box(2.14, .22, .2, 0, .5, -2.55), DK],   // bumpers
      [box(1.4, .28, .02, 0, 1.0, 2.58), '#1c1c1c'],                            // grille
      [box(.32, .16, .03, .78, 1.08, 2.58), '#fffbe0'], [box(.32, .16, .03, -.78, 1.08, 2.58), '#fffbe0'],
      [box(.52, .12, .02, 0, .62, 2.73), '#f2c200'],                            // Dutch yellow plate
      [box(.4, .05, .025, 0, .62, 2.745), '#1c1c1c'],
      [box(.52, .12, .02, 0, .62, -2.66), '#f2c200'],
      [box(.16, .3, .03, .95, 1.1, -2.51), '#c0392b'], [box(.16, .3, .03, -.95, 1.1, -2.51), '#c0392b'],
      [box(1.9, 1.55, .02, 0, 1.3, -2.505), '#14120f'],                         // dark open cargo hold
      [box(.04, .9, 1.5, 1.06, .9, -.9), '#c9c3b6'],                            // sliding door seam
      [box(.04, .5, .05, 1.06, 1.4, -.2), '#555'],                              // door handle rail
      [box(.04, .35, 1.6, 1.065, .55, -1.2), '#a0703a'], [box(.04, .25, .8, -1.065, .5, .3), '#a0703a'],  // rust
      [box(.04, .4, 1.1, -1.065, 1.5, -1.5), '#d94f8a'],                        // tag on the side
      [box(.25, .12, .08, 1.12, 1.75, 1.75), DK], [box(.25, .12, .08, -1.12, 1.75, 1.75), DK],         // mirrors
    ];
    for (const [wx, wz] of [[1, 1.7], [-1, 1.7], [1, -1.7], [-1, -1.7]]) {
      parts.push([new THREE.CylinderGeometry(.37, .37, .26, 16).rotateZ(Math.PI / 2).translate(wx * .95, .37, wz), '#151515']);
      parts.push([new THREE.CylinderGeometry(.2, .2, .27, 10).rotateZ(Math.PI / 2).translate(wx * .95, .37, wz), '#8a8f94']);
      parts.push([box(.3, .5, 1.0, wx * .98, .55, wz), DK]);                  // wheel arch
    }
    // rear doors swung open
    for (const s of [-1, 1]) parts.push([box(1.02, 1.6, .05, s * .5, 0, 0).rotateY(s * 1.9).translate(s * 1.05, 1.3, -2.52), W]);
    // pallet with batteries, folding table, crate, camping chair
    parts.push([box(1.2, .14, .8, 1.4, .07, -3.6), '#a9875a']);
    for (let i = 0; i < 6; i++) parts.push([box(.32, .14, .2, 1.05 + (i % 3) * .36, .21 + Math.floor(i / 3) * .15, -3.45 - (i % 2) * .22), '#2a323a'], [box(.33, .02, .21, 1.05 + (i % 3) * .36, .29 + Math.floor(i / 3) * .15, -3.45 - (i % 2) * .22), '#3ddc84']);
    parts.push([box(1.1, .04, .6, -1.1, .75, -3.4), '#d8d2c4'], [box(.04, .73, .04, -1.6, .37, -3.15), '#888'], [box(.04, .73, .04, -.6, .37, -3.65), '#888']);
    parts.push([box(.25, .2, .2, -1.3, .87, -3.4), '#2a323a'], [box(.06, .25, .06, -.8, .9, -3.35), '#fff2b0']);   // battery + lamp
    parts.push([box(.5, .05, .45, 2.1, .42, 1), '#2f4f3e'], [box(.5, .45, .05, 2.1, .66, .78), '#2f4f3e'], [box(.04, .42, .04, 2.3, .2, 1.2), '#555'], [box(.04, .42, .04, 1.9, .2, 1.2), '#555']);
    const mesh = new THREE.Mesh(mergeColored(parts), VC());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(x, 0, z);
    // tilt the windscreen: a separate thin mesh so it can lean back
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.92, .78, .05), new THREE.MeshStandardMaterial({ color: GL, roughness: .1, metalness: .3 }));
    ws.position.set(0, 1.72, 1.92); ws.rotation.x = -.45;
    mesh.add(ws);
    return mesh;
  }

  near() { return Math.hypot(this.player.position.x - this.world.dealer.x, this.player.position.z - this.world.dealer.z) < REACH; }

  update(dt) {
    const p = this.player.position, g = this.dealerMesh;
    poseStand(this.dealerH, performance.now() / 1000);
    if (Math.hypot(p.x - g.position.x, p.z - g.position.z) < 15) {
      let d = Math.atan2(p.x - g.position.x, p.z - g.position.z) - g.rotation.y;
      g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3);
    }
  }

  // ---------- upgrades feed into the other systems ----------
  has(id) { return this.owned.has(id); }
  apply() {
    this.theft.mods = {
      stripTime: this.has('handen') ? 1.5 : 2.5,
      zoneMul: this.has('slijptol') ? 1.6 : 1,
      hitsMinus: this.has('slijptol') ? 1 : 0,
      noiseMul: this.has('schaar') ? .5 : 1,
    };
    this.player.capacity = (this.has('rugzak2') ? 6 : this.has('rugzak1') ? 4 : 2) + (this.player.crewBonus || 0);   // Lars carries one more
    if (this.has('fatbike') && !this.bikes.list.some(b => b.owned && b.type === 'fat')) {
      const t = this.world.stores.fiets?.till;                 // parked in front of Fietsenmaker Jan
      const d = this.world.dealer;
      const b = t ? this.bikes.addOwned('fat', t.x - 3, t.z - .6, Math.PI / 2) : this.bikes.addOwned('fat', d.x + 3.5, d.z - 2, 0);
      b.color = '#e3b11c'; b.battery = true;
      b.mesh.children[0].material.color.set('#e3b11c');
      if (b.mesh.userData.battery) b.mesh.userData.battery.visible = true;
    }
  }

  // ---------- what can be sold here ----------
  // a bike without its battery is worth exactly the battery less: stripping it first doesn't pay extra
  bikeValue(b) { const t = TYPES[b.type]; return t.battery && !b.battery ? t.value - t.battery : t.value; }
  // The heler can only move so much: every item sold lowers his price by 7% (down to half),
  // and that wears off again over a few minutes. Spread your sales, or take what he offers.
  glutNow() {
    const t = performance.now() / 1000;
    this.glut = (this.glut || 0) * Math.exp(-(t - (this.glutT ?? t)) / 200); this.glutT = t;
    return this.glut;
  }
  updateRate() { this.full = Math.max(.5, 1 - .07 * this.glutNow()); this.rate = this.mood * this.full; }
  sellableBikes() {
    const d = this.world.dealer;
    return this.bikes.list.filter(b => !b.owned && b.counted && Math.hypot(b.x - d.x, b.z - d.z) < 10);
  }

  show() {
    if (this.police.level > 0) { this.hud.toast('Heler: "Eerst die BOA\'s kwijt, dan praten we."'); return false; }
    this.open = true;
    this.mood = .9 + Math.random() * .2;
    this.updateRate();
    this.quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    this.render();
    this.el.classList.add('on');
    return true;
  }
  hide() { this.open = false; this.el.classList.remove('on'); }

  render() {
    const p = this.player, pct = Math.round((this.mood - 1) * 100);
    const bats = p.backpack.map((x, i) => [`bat:${i}`, `Accu · ${TYPES[x.type].name}`, x.value * this.rate]);
    const bikes = this.sellableBikes().map(b => [`bike:${this.bikes.list.indexOf(b)}`, `${TYPES[b.type].name}${TYPES[b.type].battery && !b.battery ? ' (zonder accu)' : ''}${b === p.bike ? ' · waar je op zit' : ''}`, this.bikeValue(b) * this.rate]);
    const items = [...bats, ...bikes];
    const total = items.reduce((s, x) => s + x[2], 0);
    const sell = items.length
      ? items.map(([id, name, v]) => `<li><span>${name}</span><b>${euro(v)}</b><button data-sell="${id}">Verkoop</button></li>`).join('') +
        `<li class="all"><span>Alles in één keer</span><b>${euro(total)}</b><button data-sell="all">Deal</button></li>`
      : `<li class="empty">Niks bij je. Accu's in je rugzak en gejatte fietsen naast het busje kun je hier kwijt.</li>`;
    // the heler only buys; what you need, you buy in the shops
    const where = [['🔫', 'Wapenhandel De Jager', 'messen, pistolen, kogels · aan de overkant'], ['🔨', 'Klusmarkt De Hamer', 'scharen, slijptollen, handschoenen, rugzakken · aan de overkant'],
      ['📱', 'Tel-O-Foon, Passage De Kroon', 'camera-jammer'], ['🔧', 'Fietsenmaker Jan, Passage De Kroon', 'fatbike mét papieren']];
    const tools = where.map(([i, n, d]) => `<li class="where"><div><strong>${i} ${n}</strong><small>${d}</small></div></li>`).join('');
    this.el.innerHTML = `
      <div class="van">
        <header><div><div class="kick">De Knoop · achter het busje</div><h3>De Heler</h3></div>
          <div class="wallet"><small>Op zak</small>${euro(this.cash)}</div></header>
        <p class="quote">"${this.full < .95 ? 'Rustig aan, ik zit al vol. Minder geld voor de rest.' : this.quote}" <em>${pct >= 0 ? `Goede bui: +${pct}%` : `Slechte bui: ${pct}%`}${this.full < .95 ? ` · vol: −${Math.round((1 - this.full) * 100)}%` : ''}</em></p>
        <div class="cols">
          <section><h4>Verkopen</h4><ul class="sell">${sell}</ul></section>
          <section><h4>Ik verkoop niks. Ga naar:</h4><ul class="tools">${tools}</ul></section>
        </div>
        <footer><span>Totaal verdiend: ${euro(this.earned)}</span><button data-close>Wegwezen (E)</button></footer>
      </div>`;
  }

  onClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-close')) { this.onClose?.(); return; }
    if (t.dataset.sell) this.sell(t.dataset.sell);
  }

  sell(id) {
    const p = this.player;
    let gain = 0, n = 0;
    const sellBike = b => {
      if (b === p.bike) p.dismount();
      if (b.mesh) { b.mesh.parent?.remove(b.mesh); }
      this.bikes.list.splice(this.bikes.list.indexOf(b), 1);
      gain += this.bikeValue(b) * this.rate; n++;
    };
    if (id === 'all') {
      gain += p.backpack.reduce((s, x) => s + x.value * this.rate, 0); n += p.backpack.length; p.backpack.length = 0;
      for (const b of this.sellableBikes()) sellBike(b);
    } else if (id.startsWith('bat:')) {
      const [x] = p.backpack.splice(+id.slice(4), 1); if (x) { gain += x.value * this.rate; n++; }
    } else {
      const b = this.bikes.list[+id.slice(5)]; if (b) sellBike(b);
    }
    gain = Math.round(gain);
    if (!gain) return;
    this.glutNow(); this.glut += n; this.updateRate();
    this.cash += gain; this.earned += gain;
    this.onSale?.(gain);
    this.world.audio?.play('cash');
    // sold the bike you rode in on? the dealer has your own bike brought round
    if (!p.bike) {
      const d = this.world.dealer;
      const own = this.bikes.list.filter(b => b.owned).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
      if (own && Math.hypot(own.x - d.x, own.z - d.z) > 30) {
        own.x = d.x + 3.5; own.z = d.z + 2.5; own.rot = 0;
        own.mesh.position.set(own.x, 0, own.z); own.mesh.rotation.set(0, 0, 0);
        this.hud.toast('Je eigen fiets staat naast het busje');
      }
    }
    this.hud.cash(this.cash, true);
    this.save(); this.render();
  }

  // called by the shops (stores.js)
  buy(id) {
    const u = UPGRADES.find(x => x.id === id);
    if (!u || (!u.repeat && this.has(id)) || this.cash < u.price || (u.req && !this.has(u.req))) return false;
    this.cash -= u.price;
    if (u.repeat) this.ammo += 12; else this.owned.add(id);
    if (id === 'pistool') this.ammo += 12;
    this.world.audio?.play('buy');
    this.apply();
    if (id === 'fatbike') this.hud.toast('Je fatbike staat voor de deur bij Fietsenmaker Jan');
    this.hud.cash(this.cash, false);
    this.save();
    return true;
  }

  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ cash: this.cash, earned: this.earned, owned: [...this.owned], ammo: this.ammo })); } catch (_) {} }
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (s) { this.cash = s.cash || 0; this.earned = s.earned || 0; this.owned = new Set(s.owned || []); this.ammo = s.ammo || 0; }
    } catch (_) {}
  }
  reset() { this.cash = 0; this.earned = 0; this.ammo = 0; this.owned.clear(); this.save(); }
  // busted: the police take your weapons
  confiscate() {
    const had = this.has('mes') || this.has('pistool');
    this.owned.delete('mes'); this.owned.delete('pistool'); this.ammo = 0; this.save();
    return had;
  }
}
