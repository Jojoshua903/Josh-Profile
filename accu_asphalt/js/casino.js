import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeHuman, poseStand } from './humans.js';

// Casino De Gouden Gulden (De Rijke Stad). Walk up to the slot machines, the roulette table, the
// blackjack table or the cashier and press E. Three games for your cash, and like every casino
// the house keeps a little in the long run: slots return about 89%, roulette 97.3% (one green
// zero), blackjack close to even if you play it well.
const REACH = 2.4;
const BETS = [10, 50, 100, 500];
const euro = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
const pick = a => a[Math.floor(Math.random() * a.length)];

// slots: symbol, weight on each reel, pays × stake for three in a row
const SYM = [['🍒', 5, 5], ['🍋', 4, 8], ['🔔', 3, 15], ['⭐', 2, 30], ['7️⃣', 1.2, 80], ['💎', .8, 150]];
const W = SYM.reduce((s, x) => s + x[1], 0);
const roll = () => { let r = Math.random() * W; for (const s of SYM) if ((r -= s[1]) <= 0) return s[0]; return SYM[0][0]; };

// European roulette
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const RBETS = {
  rood:  { label: 'Rood', pays: 2, win: n => RED.has(n) },
  zwart: { label: 'Zwart', pays: 2, win: n => n > 0 && !RED.has(n) },
  even:  { label: 'Even', pays: 2, win: n => n > 0 && n % 2 === 0 },
  oneven: { label: 'Oneven', pays: 2, win: n => n % 2 === 1 },
  laag:  { label: '1–18', pays: 2, win: n => n >= 1 && n <= 18 },
  hoog:  { label: '19–36', pays: 2, win: n => n >= 19 },
  d1:    { label: '1e 12', pays: 3, win: n => n >= 1 && n <= 12 },
  d2:    { label: '2e 12', pays: 3, win: n => n >= 13 && n <= 24 },
  d3:    { label: '3e 12', pays: 3, win: n => n >= 25 },
};
const colorOf = n => n === 0 ? 'groen' : RED.has(n) ? 'rood' : 'zwart';

// blackjack: six decks, dealer stands on all 17s, blackjack pays 3:2
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const value = hand => {
  let v = 0, aces = 0;
  for (const c of hand) { if (c.r === 'A') { aces++; v += 11; } else v += 'JQK'.includes(c.r) || c.r === '10' ? 10 : +c.r; }
  while (v > 21 && aces) { v -= 10; aces--; }
  return v;
};
const LINES = {
  slots: ['De lampjes knipperen. Je portemonnee ook.', 'Nog één keer. Dat zegt iedereen.', 'Drie diamanten heeft hier ooit iemand gehad. Zeggen ze.'],
  roulette: ['"Faites vos jeux." De croupier kijkt verveeld.', 'Rood of zwart. Of die ene groene nul.', 'Het balletje rolt. Het huis glimlacht.'],
  blackjack: ['"Kaart of pas, meneer?"', 'De dealer schudt zes stokken. Tellen heeft geen zin.', 'Eenentwintig. Of drieëntwintig.'],
  kassa: ['"Fiches wisselen? Gewoon contant hier, geen vragen."', 'Het huis wint altijd. Maar vanavond misschien niet.', 'Gratis koffie bij de kassa. De verliezen niet.'],
};

export class Casino {
  constructor(scene, world, player, economy, hud, audio) {
    Object.assign(this, { scene, world, player, economy, hud, audio });
    this.open = false; this.game = 'slots'; this.bet = 10; this.net = 0;
    this.reels = ['🍒', '🍋', '🔔']; this.spinning = false; this.msg = '';
    this.rBet = 'rood'; this.rNum = 17; this.rLast = []; this.rShow = null;
    this.shoe = []; this.bj = null;
    this.el = document.getElementById('casino');
    this.el.addEventListener('click', e => this.onClick(e));
    this.el.addEventListener('change', e => { if (e.target.id === 'rNum') { this.rNum = Math.max(0, Math.min(36, +e.target.value || 0)); this.rBet = 'num'; this.render(); } });
    this.staff = [];
    this.useSpot(world.spots.casino);
  }
  // the casino on this map (the low-poly city has its own); the staff go along
  useSpot(spot) {
    this.spot = spot || null;
    const list = spot ? spot.staff : [];
    // croupiers and the cashier: white shirt, black waistcoat, red bow tie
    while (this.staff.length < list.length) {
      const h = makeHuman({ skin: pick(['#c89b78', '#8a5a3c', '#e0b896', '#5c3a24']), hair: pick(['#1a1410', '#3a2a1e', '#2a2420']), shirt: '#1c1c1c', sleeve: '#f4f1ea', pants: '#1c1c1c', shoes: '#111',
        extras: tp => tp.push([new THREE.BoxGeometry(.14, .06, .04).translate(0, .52, .14), '#b3261e'], [new THREE.BoxGeometry(.1, .3, .02).translate(0, .3, .135), '#f4f1ea']) });
      this.scene.add(h.root); this.staff.push(h);
    }
    this.staff.forEach((h, i) => {
      const s = list[i];
      h.root.visible = !!s;
      if (s) { h.root.position.set(s.x, 0, s.z); h.root.rotation.y = s.rot; }
    });
  }

  // which station you are standing at: 'slots' | 'roulette' | 'blackjack' | 'kassa' | null
  near() {
    if (!this.spot || this.player.bike) return null;
    const p = this.player.position;
    for (const k of ['slots', 'roulette', 'blackjack', 'kassa']) {
      const s = this.spot[k];
      if (Math.hypot(p.x - s.x, p.z - s.z) < (k === 'slots' ? 3.2 : REACH)) return k;
    }
    return null;
  }
  label(k) { return { slots: 'Gokkast spelen', roulette: 'Roulette spelen', blackjack: 'Blackjack spelen', kassa: 'Casino · kassa' }[k]; }
  update(t) { for (const h of this.staff) poseStand(h, t); }

  show(k) {
    this.open = true;
    this.game = k === 'kassa' ? this.game : k;
    this.line = pick(LINES[k]);
    this.msg = '';
    this.render();
    this.el.classList.add('on');
    this.audio.play('tap');
  }
  hide() {
    if (this.bj && !this.bj.done) this.standBJ(true);          // walking away from the table: the hand is played out as it stands
    this.open = false; this.el.classList.remove('on');         // a reel or ball still rolling finishes and pays out on its own
  }

  // ---------- money ----------
  canPay(n) { return this.economy.cash >= n; }
  pay(n) { this.economy.cash -= n; this.net -= n; this.economy.save(); this.hud.cash(this.economy.cash, false); }
  win(n) { if (n <= 0) return; this.economy.cash += n; this.net += n; this.economy.save(); this.hud.cash(this.economy.cash, true); this.audio.play('cash'); }

  // ---------- slots ----------
  spin() {
    if (this.spinning || !this.canPay(this.bet)) return;
    this.pay(this.bet); this.spinning = true; this.msg = '';
    const final = [roll(), roll(), roll()], stopAt = [9, 14, 19];
    let tick = 0;
    this.audio.play('click');
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      tick++;
      for (let i = 0; i < 3; i++) this.reels[i] = tick >= stopAt[i] ? final[i] : roll();
      if (stopAt.includes(tick)) this.audio.play('tap');
      if (tick >= stopAt[2]) {
        clearInterval(this.timer); this.spinning = false;
        const [a, b, c] = final, cherries = final.filter(s => s === '🍒').length;
        let mul = 0;
        if (a === b && b === c) mul = SYM.find(s => s[0] === a)[2];
        else if (cherries === 2) mul = 2;
        const won = this.bet * mul;
        this.msg = mul >= 30 ? `JACKPOT! ${a}${b}${c} · + ${euro(won)}` : mul ? `${a}${b}${c} · + ${euro(won)}` : 'Niks. De machine piept vrolijk.';
        this.win(won);
        if (!mul) this.audio.play('miss');
        if (mul >= 30) this.hud.toast(`Jackpot in het casino! + ${euro(won)}`);
      }
      this.render();
    }, 70);
    this.render();
  }

  // ---------- roulette ----------
  spinRoulette() {
    if (this.spinning || !this.canPay(this.bet)) return;
    this.pay(this.bet); this.spinning = true; this.msg = '';
    const result = Math.floor(Math.random() * 37), bet = this.rBet, num = this.rNum, stake = this.bet;
    let tick = 0, delay = 40;
    this.audio.play('click');
    const step = () => {
      tick++;
      this.rShow = tick < 28 ? Math.floor(Math.random() * 37) : result;
      this.render();
      if (tick < 28) { delay *= 1.08; this.timer = setTimeout(step, delay); return; }
      this.spinning = false;
      const ok = bet === 'num' ? result === num : RBETS[bet].win(result), pays = bet === 'num' ? 36 : RBETS[bet].pays;
      this.rLast.unshift(result); this.rLast.length = Math.min(this.rLast.length, 10);
      this.msg = `${result} ${colorOf(result)} · ` + (ok ? `gewonnen! + ${euro(stake * pays)}` : 'verloren');
      if (ok) this.win(stake * pays); else this.audio.play('miss');
      this.render();
    };
    clearTimeout(this.timer); this.timer = setTimeout(step, delay);
  }

  // ---------- blackjack ----------
  draw() {
    if (this.shoe.length < 30) {
      this.shoe = [];
      for (let d = 0; d < 6; d++) for (const s of SUITS) for (const r of RANKS) this.shoe.push({ r, s });
      for (let i = this.shoe.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.shoe[i], this.shoe[j]] = [this.shoe[j], this.shoe[i]]; }
    }
    return this.shoe.pop();
  }
  dealBJ() {
    if ((this.bj && !this.bj.done) || !this.canPay(this.bet)) return;
    this.pay(this.bet);
    this.bj = { stake: this.bet, me: [this.draw(), this.draw()], dealer: [this.draw(), this.draw()], done: false };
    this.msg = ''; this.audio.play('tap');
    const me = value(this.bj.me), dv = value(this.bj.dealer);
    if (me === 21 || dv === 21) this.settleBJ();
    this.render();
  }
  hitBJ() {
    const b = this.bj; if (!b || b.done) return;
    b.me.push(this.draw()); this.audio.play('tap');
    if (value(b.me) > 21) this.settleBJ(); else if (value(b.me) === 21) this.standBJ();
    this.render();
  }
  doubleBJ() {
    const b = this.bj; if (!b || b.done || b.me.length !== 2 || !this.canPay(b.stake)) return;
    this.pay(b.stake); b.stake *= 2;
    b.me.push(this.draw());
    if (value(b.me) > 21) this.settleBJ(); else this.standBJ();
    this.render();
  }
  standBJ(quiet) {
    const b = this.bj; if (!b || b.done) return;
    while (value(b.dealer) < 17) b.dealer.push(this.draw());
    this.settleBJ(quiet);
  }
  settleBJ(quiet) {
    const b = this.bj; b.done = true;
    const me = value(b.me), dv = value(b.dealer), bjMe = me === 21 && b.me.length === 2, bjD = dv === 21 && b.dealer.length === 2;
    let back = 0, text;
    if (me > 21) text = `Dood (${me}). De dealer pakt je fiches.`;
    else if (bjMe && !bjD) { back = b.stake * 2.5; text = 'BLACKJACK! Uitbetaling 3 : 2'; }
    else if (bjD && !bjMe) text = 'De dealer heeft blackjack.';
    else if (dv > 21) { back = b.stake * 2; text = `Dealer dood (${dv}). Jij wint!`; }
    else if (me > dv) { back = b.stake * 2; text = `${me} tegen ${dv}. Jij wint!`; }
    else if (me === dv) { back = b.stake; text = `${me} tegen ${dv}. Gelijkspel, inzet terug.`; }
    else text = `${me} tegen ${dv}. De bank wint.`;
    this.msg = back > b.stake ? `${text} + ${euro(back)}` : text;
    if (back) this.win(back); else if (!quiet) this.audio.play('miss');
  }

  // ---------- panel ----------
  render() {
    const cash = this.economy.cash, g = this.game;
    const tabs = [['slots', '🎰 Gokkast'], ['roulette', '🎡 Roulette'], ['blackjack', '🃏 Blackjack']]
      .map(([k, t]) => `<button class="tab ${g === k ? 'on' : ''}" data-tab="${k}" ${this.spinning || (this.bj && !this.bj.done) ? 'disabled' : ''}>${t}</button>`).join('');
    const bets = BETS.map(b => `<button class="chip ${this.bet === b ? 'on' : ''}" data-bet="${b}" ${this.spinning || (this.bj && !this.bj.done) ? 'disabled' : ''}>${b}</button>`).join('');
    let body = '';
    if (g === 'slots') {
      body = `<div class="reels ${this.spinning ? 'spin' : ''}">${this.reels.map(r => `<span>${r}</span>`).join('')}</div>
        <button class="go" data-act="spin" ${this.spinning || cash < this.bet ? 'disabled' : ''}>${this.spinning ? 'Draait…' : cash < this.bet ? 'Te weinig geld' : `Trek aan de hendel · ${euro(this.bet)}`}</button>
        <p class="pays">${SYM.map(s => `${s[0]}${s[0]}${s[0]} ×${s[2]}`).join(' · ')} · 🍒🍒 ×2</p>`;
    } else if (g === 'roulette') {
      const n = this.rShow;
      const opts = Object.entries(RBETS).map(([k, v]) => `<button class="rb ${this.rBet === k ? 'on' : ''} ${k}" data-rbet="${k}" ${this.spinning ? 'disabled' : ''}>${v.label}<small>×${v.pays}</small></button>`).join('');
      body = `<div class="wheel ${n == null ? '' : colorOf(n)} ${this.spinning ? 'spin' : ''}"><b>${n ?? '?'}</b></div>
        <div class="rbets">${opts}<label class="rb ${this.rBet === 'num' ? 'on' : ''}">Getal <input id="rNum" type="number" min="0" max="36" value="${this.rNum}" ${this.spinning ? 'disabled' : ''}><small>×36</small></label></div>
        <button class="go" data-act="roulette" ${this.spinning || cash < this.bet ? 'disabled' : ''}>${this.spinning ? 'Rien ne va plus…' : cash < this.bet ? 'Te weinig geld' : `Draaien · ${euro(this.bet)} op ${this.rBet === 'num' ? this.rNum : RBETS[this.rBet].label}`}</button>
        <p class="pays">Laatste: ${this.rLast.map(x => `<i class="${colorOf(x)}">${x}</i>`).join('') || '·'}</p>`;
    } else {
      const b = this.bj, card = (c, hidden) => hidden ? '<i class="card back"></i>' : `<i class="card ${'♥♦'.includes(c.s) ? 'red' : ''}">${c.r}<small>${c.s}</small></i>`;
      const hideHole = b && !b.done;
      body = b ? `<div class="hand"><small>Dealer ${hideHole ? '' : '· ' + value(b.dealer)}</small><div>${b.dealer.map((c, i) => card(c, hideHole && i === 1)).join('')}</div></div>
        <div class="hand"><small>Jij · ${value(b.me)}${b.stake > this.bet ? ' · verdubbeld' : ''}</small><div>${b.me.map(c => card(c)).join('')}</div></div>` : '<p class="empty">Zet je inzet en vraag om kaarten.</p>';
      body += b && !b.done
        ? `<div class="acts"><button class="go" data-act="hit">Kaart</button><button class="go" data-act="stand">Pas</button><button class="go" data-act="double" ${b.me.length !== 2 || cash < b.stake ? 'disabled' : ''}>Verdubbel</button></div>`
        : `<button class="go" data-act="deal" ${cash < this.bet ? 'disabled' : ''}>${cash < this.bet ? 'Te weinig geld' : `Delen · ${euro(this.bet)}`}</button>`;
      body += '<p class="pays">Dealer stopt op 17 · blackjack betaalt 3 : 2 · gelijk = inzet terug</p>';
    }
    this.el.innerHTML = `<div class="box">
      <header><div class="logo"><b>🪙</b><span>DE GOUDEN GULDEN<small>CASINO · 18+ · 24/7</small></span></div>
        <div class="wallet"><small>Op zak</small>${euro(cash)}<em class="${this.net >= 0 ? 'up' : 'down'}">vanavond ${this.net >= 0 ? '+' : '−'} ${euro(Math.abs(this.net))}</em></div></header>
      <p class="quote">${this.line}</p>
      <nav>${tabs}</nav>
      <div class="table">${body}<p class="msg">${this.msg}</p></div>
      <div class="bets"><small>Inzet</small>${bets}</div>
      <footer><span>Speel met mate · het huis wint altijd een beetje</span><button data-close>Weglopen (E)</button></footer></div>`;
  }

  onClick(e) {
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    if (t.hasAttribute('data-close')) return this.onClose?.();
    if (t.dataset.tab) { this.game = t.dataset.tab; this.msg = ''; this.line = pick(LINES[this.game]); this.audio.play('tap'); }
    if (t.dataset.bet) { this.bet = +t.dataset.bet; this.audio.play('click'); }
    if (t.dataset.rbet) { this.rBet = t.dataset.rbet; this.audio.play('click'); }
    const a = t.dataset.act;
    if (a === 'spin') return this.spin();
    if (a === 'roulette') return this.spinRoulette();
    if (a === 'deal') return this.dealBJ();
    if (a === 'hit') return this.hitBJ();
    if (a === 'stand') { this.standBJ(); return this.render(); }
    if (a === 'double') return this.doubleBJ();
    this.render();
  }
}
