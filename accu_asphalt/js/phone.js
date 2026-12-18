import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { lineC, blockMin, ST0 } from './world.js';
import { mergeColored, box, VC } from './geo.js';
import { POI_TYPES } from './pois.js';
import { warp, unwarp, headingAt } from './warp.js';

// The burner phone (P): messages with Binas and his jobs, contacts, city map,
// fietstaxi + OV fast travel, and three minigames (hack, crypto, snake).
const SAVE_KEY = 'accu-asphalt-phone';
const SIDE = 6.2, REACH = 4, STOP_REACH = 15, OV_FARE = 3.4, SKIP_FEE = 25, CHAUFFEUR_LOY = 2;
const euro = n => '€ ' + (Math.round(n * 100) / 100).toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const rnd = a => a[Math.floor(Math.random() * a.length)];

const CONTACTS = {
  renas: { name: 'Binas', role: 'De onderwereld · De Kolk, Het Dorp', color: '#c0392b', init: 'B' },
  thomas: { name: 'Thomas', role: 'Informant · altijd een tip', color: '#8d949c', init: 'T' },
  heler: { name: 'De Heler', role: 'Busje · knooppunt De Knoop', color: '#e3b11c', init: 'H' },
  taxi:  { name: 'Fietstaxi Centrale', role: 'Bakfiets, dag en nacht', color: '#2fb35a', init: 'T' },
  mama:  { name: 'Mama', role: 'Tanger', color: '#5a8dee', init: 'M' },
  josh:  { name: 'Josh', role: 'Hacker · drone Kraai', color: '#2fb3e0', init: 'J' },
  lars:  { name: 'Lars', role: 'Klein, snel, brutaal', color: '#e0533d', init: 'L' },
  milo:  { name: 'Milo', role: 'Tovenaar · rook en licht', color: '#7b3fe4', init: 'M' },
  adam:  { name: 'Onbekend nummer', role: 'Afzender verborgen', color: '#1d2a44', init: '?' },
};
const APPS = [
  ['msgs', 'Berichten', '💬', '#2fb35a'], ['contacts', 'Contacten', '👤', '#5d6470'], ['map', 'Kaart', '🗺️', '#2b6cb0'],
  ['taxi', 'Fietstaxi', '🚲', '#d9a400'], ['ov', 'OV', '🚇', '#003082'], ['hack', 'Hack', '💻', '#15191e'],
  ['crypto', 'WitWas', '📈', '#7b3fe4'], ['arcade', 'Arcade', '👾', '#d94f8a'], ['settings', 'Instellingen', '⚙️', '#3a4049'],
];
const DISTRICT_LABEL = [['Het Dorp', 'D1 · Binas z\'n buurt · klinkers', -150, -150, .03], ['De Rijke Stad', 'D2 · Centraal Station · camera\'s', 150, -150, -.03], ['De Vrijstaande Huizen', 'D3 · villa\'s · de heler', 120, 205, .02], ['A42', 'de snelweg', -230, 70, 0]];

// ---------- Binas' jobs: three answers each, the choice sets the route ----------
const MISSIONS = [
  { say: ['Salam. Je neef zei dat je net bent aangekomen.', 'Ik ben Binas. In deze stad regel ik dingen. Jij gaat dingen voor mij regelen.'],
    options: [
      { t: 'Ik ben er. Zeg maar wat ik moet doen.', tag: 'Loyaliteit +1', loy: 1, reply: 'Goed zo. Kom naar mijn safehouse in De Kolk, de shisha lounge aan het plein. Staat op je kaart.', goal: { type: 'goto', place: 'safe' }, reward: 50 },
      { t: 'Wie ben jij eigenlijk?', tag: 'Neutraal', loy: 0, reply: 'Iemand die je beter te vriend kunt houden. Safehouse, De Kolk. Nu.', goal: { type: 'goto', place: 'safe' }, reward: 50 },
      { t: 'Ik werk voor niemand.', tag: 'Loyaliteit −1', loy: -1, reply: 'Iedereen werkt voor iemand. Kom langs als je honger krijgt.', goal: { type: 'goto', place: 'safe' }, reward: 20 },
    ],
    done: 'Mooi, je weet me te vinden. {r} voor de moeite. Ik app je.' },
  { say: ["Een klant wil accu's. Twee stuks, geen vragen.", 'Breng ze naar het safehouse. Niet naar die heler.'],
    options: [
      { t: 'Komt goed, baas.', tag: 'Loyaliteit +1', loy: 1, reply: 'Zo hoor ik het graag.', goal: { type: 'steal', n: 2, place: 'safe' }, reward: 320 },
      { t: 'Wat krijg ik ervoor?', tag: 'Meer geld · 5 min tijd', loy: 0, reply: 'Brutaal. €400, maar dan binnen vijf minuten.', goal: { type: 'steal', n: 2, place: 'safe', time: 300 }, reward: 400 },
      { t: 'Ik heb het druk met die andere zaak.', tag: 'Loyaliteit −2', loy: -2, reply: 'Druk. Ik onthoud dit.', decline: true },
    ],
    done: 'Netjes. {r} staat voor je klaar.' },
  { say: ['Die informant in District 4 praat te veel. Weet jij wat je te wachten staat?'],
    options: [
      { t: 'Geen probleem, baas. Ik regel het vanavond nog.', tag: 'Loyaliteit +1 · directe actie', loy: 1, reply: 'Hij loopt in De Rijke Stad. Rode jas, zwarte muts. Ik zet hem op je kaart.', goal: { type: 'hit' }, reward: 600 },
      { t: 'Kunnen we hem niet omkopen in plaats van uitschakelen?', tag: 'Kost €250 · alternatieve route', loy: 0, reply: 'Jij betaalt. €250 uit eigen zak. Loop naar hem toe en druk E.', goal: { type: 'bribe', cost: 250 }, reward: 450 },
      { t: 'Ik heb het druk met die andere zaak.', tag: 'Risico · slechte relatie', loy: -2, reply: 'Dan regel ik het zelf. En dat ga jij voelen.', decline: true, risk: { chance: .6, fine: 200 } },
    ],
    done: 'Het is stil in District 4. Goed werk: {r}.' },
  { say: ['Bij het station staat een kantoorkluis met de dagopbrengst van de stalling.', 'Kraak hem. Het alarm geeft je een paar seconden per code, meer niet.'],
    options: [
      { t: 'Ik kraak hem.', tag: 'Loyaliteit +1 · moeilijke hack', loy: 1, reply: 'Kantoor bij het station. E bij de kluis, je telefoon doet de rest.', goal: { type: 'hack', place: 'kluis', level: 2 }, reward: 900 },
      { t: 'Stuur me eerst de halve code.', tag: 'Makkelijker · minder buit', loy: 0, reply: 'Hier. Minder buit, minder risico.', goal: { type: 'hack', place: 'kluis', level: 1 }, reward: 600 },
      { t: "Te heet daar. BOA's bij elke deur.", tag: 'Loyaliteit −1', loy: -1, reply: 'Bang? Prima. Volgende keer vraag ik iemand anders.', decline: true },
    ],
    done: 'De kluis is leeg en jij bent rijker: {r}.' },
  { say: ['Bij de heler ligt een pakketje voor mij. Haal het op en breng het naar het safehouse.', "Geen sterren. Met BOA's achter je kom je niet naar mij."],
    options: [
      { t: 'Ben al onderweg.', tag: 'Loyaliteit +1 · 2:30 na ophalen', loy: 1, reply: 'Klok loopt zodra je het hebt.', goal: { type: 'courier', time: 150 }, reward: 700 },
      { t: 'Mag het iets rustiger?', tag: 'Meer tijd · minder geld', loy: 0, reply: 'Drie minuten. Taxi betaal je zelf.', goal: { type: 'courier', time: 180 }, reward: 550 },
      { t: 'Pakketjes zijn niks voor mij.', tag: 'Loyaliteit −1', loy: -1, reply: 'Ok. Maar onthoud wie jou je eerste klus gaf.', decline: true },
    ],
    done: 'Goed bezorgd. {r}. Jij en ik gaan het ver schoppen.' },
];
export const STORY_JOBS = MISSIONS.length;     // story.js takes over after these (acts 2 to 5)
// after the story: endless side jobs
function sideJob() {
  const r = Math.random();
  if (r < .45) {
    const n = 2 + Math.floor(Math.random() * 3);
    return { say: [rnd(['Klant belt.', 'Werk voor je.', 'Iemand in Rotterdam heeft haast.']) + ` ${n} accu's, vandaag nog.`],
      options: [
        { t: 'Komt goed.', tag: 'Loyaliteit +1', loy: 1, reply: 'Safehouse. Je weet de weg.', goal: { type: 'steal', n, place: 'safe' }, reward: n * 150 },
        { t: `Alleen voor €${n * 190}.`, tag: 'Meer geld · 5 min tijd', loy: 0, reply: 'Ok. Maar binnen vijf minuten.', goal: { type: 'steal', n, place: 'safe', time: 300 }, reward: n * 190 },
        { t: 'Vandaag niet.', tag: 'Loyaliteit −1', loy: -1, reply: 'Dan iemand anders.', decline: true },
      ], done: 'Top. {r}.' };
  }
  if (r < .75) return { say: ['De kluis bij het station is weer gevuld. Je kent het kunstje.'],
    options: [
      { t: 'Ik ga.', tag: 'Moeilijke hack', loy: 1, reply: 'Snel en stil.', goal: { type: 'hack', place: 'kluis', level: 2 }, reward: 750 },
      { t: 'Met halve code.', tag: 'Makkelijker', loy: 0, reply: 'Hier.', goal: { type: 'hack', place: 'kluis', level: 1 }, reward: 480 },
      { t: 'Te heet.', tag: 'Loyaliteit −1', loy: -1, reply: 'Hm.', decline: true },
    ], done: 'Lekker. {r}.' };
  return { say: ['Pakketje bij de heler. Je weet wat je moet doen.'],
    options: [
      { t: 'Onderweg.', tag: '2:30 na ophalen', loy: 1, reply: 'Klok loopt.', goal: { type: 'courier', time: 150 }, reward: 600 },
      { t: 'Rustig aan?', tag: '3:00 · minder geld', loy: 0, reply: 'Drie minuten.', goal: { type: 'courier', time: 180 }, reward: 450 },
      { t: 'Nee.', tag: 'Loyaliteit −1', loy: -1, reply: 'Jammer.', decline: true },
    ], done: 'Bezorgd. {r}.' };
}

const MAMA = [
  'Ben je veilig aangekomen? Bel me als je kan ❤️',
  'Eet je wel genoeg? Daar regent het altijd, toch?',
  'Je oom vraagt of je al werk hebt gevonden.',
  'Ik heb voor je gebeden. Doe geen domme dingen.',
];
const NEWS_UP = ['Influencer noemt STROOM "de toekomst"', 'Grote koper gespot op Telegram', 'STROOM genoteerd op een nieuwe beurs'];
const NEWS_DOWN = ['Gerucht: oprichter is ondergedoken', 'Exchange tijdelijk offline', 'FIOD kijkt mee, zegt een anonieme bron'];
const HACK_DIRS = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const ARROWS = ['↑', '→', '↓', '←'];

export class Phone {
  constructor(o) {
    Object.assign(this, o);     // scene, world, player, police, economy, npcs, hud, audio, theft
    this.open = false; this.app = 'home'; this.sub = null;
    this.t = 0; this.clock = 15 * 60 + 30;          // the game starts on a rainy afternoon
    this.threads = Object.fromEntries(Object.keys(CONTACTS).map(k => [k, []]));
    this.unread = Object.fromEntries(Object.keys(CONTACTS).map(k => [k, 0]));
    this.loyalty = 0; this.mi = 0; this.offer = null; this.goal = null; this.nextAt = 16;
    this.queue = []; this.mamaN = 0;
    this.prefs = { wall: 'regen', ring: true, buzz: true };
    this.coin = { price: 100, units: 0, spent: 0, news: 'Rustige markt' };
    this.hi = 0; this.waypoint = null; this.taxi = null; this.hack = null; this.hackCool = 0; this.chaufCool = 0;
    this.found = new Set(['hide']);
    this.call = null; this.sel = null; this.traveling = false;
    this.load();
    this.coin.hist = Array.from({ length: 70 }, () => this.coin.price);
    this.coinT = 0; this.mapT = 0;

    const P = (name, glyph, color, x, z) => ({ name, glyph, color, ...this.freeSpot(x, z) });
    this.places = {
      hide:  P('Jouw schuilplaats', '⌂', '#3ddc84', this.world.spawn.x, this.world.spawn.z),
      safe:  P("Binas' safehouse", 'R', '#c0392b', blockMin(1) + 27, lineC(3) + SIDE),
      heler: P('De Heler', '€', '#ffc917', this.world.dealer.x, this.world.dealer.z + 3),
      kluis: P('Kluis · stationskantoor', '▣', '#9b59ff', blockMin(ST0) + 27, lineC(2) + SIDE),
    };
    this.stops = [
      ['Centraal Station', lineC(ST0) + SIDE, blockMin(2) + 27], ['De Kolk', lineC(2) + SIDE, blockMin(3) + 27],
      ['Dorpsplein', lineC(1) + SIDE, blockMin(1) + 27], ['De Knoop', lineC(3) - SIDE, blockMin(6) + 27],
    ].map(([name, x, z]) => ({ name, ...this.freeSpot(x, z) }));
    this.buildProps();
    this.buildDom();
  }

  // ---------- world bits: bus stop signs and the mission beacon ----------
  freeSpot(x, z) {
    for (let r = 0; r < 14; r += 1) for (let a = 0; a < 8; a++) {
      const px = x + Math.cos(a / 8 * Math.PI * 2) * r, pz = z + Math.sin(a / 8 * Math.PI * 2) * r;
      if (!this.world.blocked(px, .4, pz) && !this.world.blocked(px, 1.2, pz)) return { x: px, z: pz };
      if (!r) break;
    }
    return { x, z };
  }
  buildProps() {
    const geo = mergeColored([
      [box(.08, 2.8, .08, 0, 1.4, 0), '#8a9298'],
      [box(.6, .6, .06, 0, 2.55, 0), '#ffc917'], [box(.44, .2, .07, 0, 2.62, 0), '#003082'], [box(.5, .06, .07, 0, 2.38, 0), '#003082'],
      [box(1.6, .06, .42, .95, .46, 0), '#3a3f45'], [box(.06, .46, .06, .3, .23, 0), '#555'], [box(.06, .46, .06, 1.6, .23, 0), '#555'],
      [box(1.7, .05, .9, .95, 2.3, -.2), '#2a3038'], [box(.05, 2.3, .05, .15, 1.15, -.55), '#8a9298'], [box(.05, 2.3, .05, 1.75, 1.15, -.55), '#8a9298'],
      [box(1.6, 1.5, .03, .95, 1.4, -.6), '#9fb4c0'],
    ]);
    for (const s of this.stops) {
      const m = new THREE.Mesh(geo, VC()); m.castShadow = true;
      m.position.set(s.x, 0, s.z); this.scene.add(m);
    }
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 8, 28, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffc917', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }));
    this.beacon.visible = false; this.scene.add(this.beacon);
  }

  // ---------- DOM ----------
  buildDom() {
    const $ = id => document.getElementById(id);
    this.el = $('phone'); this.view = $('phView'); this.peek = $('phonePeek'); this.tab = $('phoneTab'); this.ms = $('mission');
    this.el.addEventListener('click', e => this.onClick(e));
    this.peek.addEventListener('click', () => this.toggle());
    this.tab.addEventListener('click', () => this.toggle());
    this.el.querySelector('.homebar').addEventListener('click', () => this.app === 'home' ? this.close() : this.go('home'));
    this.updateTab();
  }

  toggle() { this.open ? this.close() : this.openPhone(); }
  openPhone() {
    if (this.traveling) return;
    this.open = true;
    if (this.peek.classList.contains('on') && this.peekFrom) { this.app = 'chat'; this.sub = this.peekFrom; }
    this.peek.classList.remove('on');
    this.el.classList.add('on');
    this.onOpen?.();
    this.audio.play('tap');
    this.render();
  }
  close() {
    if (!this.open) return;
    this.open = false;
    if (this.hack && this.hack.state === 'play') this.hack = null;
    if (this.snake) this.snake.paused = true;
    this.el.classList.remove('on');
    this.onClose?.();
  }
  go(app, sub = null) { this.app = app; this.sub = sub; this.sel = null; this.audio.play('tap'); this.render(); }
  back() {
    if (this.app === 'home') return this.close();
    if (this.app === 'chat' || this.app === 'card') return this.go(this.app === 'card' ? 'contacts' : 'msgs');
    if (this.app === 'call') { this.call = null; return this.go('contacts'); }
    this.go('home');
  }

  // ---------- keyboard while the phone is out ----------
  key(e) {
    e.phoneHandled = true;
    const c = e.code;
    if (c === 'KeyP') return this.close();
    if (c === 'Escape' || c === 'Backspace') return this.back();
    if (this.app === 'arcade' && this.snake) {
      const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c];
      if (d && !(d[0] === -this.snake.dir[0] && d[1] === -this.snake.dir[1])) { this.snake.next = d; this.snake.paused = false; }
      if ((c === 'Space' || c === 'Enter') && this.snake.over) this.newSnake();
      return;
    }
    if (this.app === 'hack' && this.hack && this.hack.state === 'play' && c in HACK_DIRS) return this.hackKey(HACK_DIRS[c]);
    if (this.app === 'hack' && (c === 'Space' || c === 'Enter') && (!this.hack || this.hack.state !== 'play')) return this.startHack(this.hackMission() ? 'mission' : 'free');
    if (this.app === 'chat' && this.sub === 'renas' && this.offer) {
      const i = { Digit1: 0, Digit2: 1, Digit3: 2, KeyA: 0, KeyB: 1, KeyC: 2 }[c];
      if (i !== undefined) this.choose(i);
    }
  }

  // ---------- messages ----------
  time() { const m = Math.floor(this.clock) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  post(from, text, me = false, sound = 'msg') {
    const th = this.threads[from];
    th.push({ me, text, time: this.time() });
    if (th.length > 80) th.shift();
    if (!me) {
      const reading = this.open && this.app === 'chat' && this.sub === from;
      if (!reading) this.unread[from]++;
      this.notify(from, text, sound);
    }
    this.save();
    this.updateTab();
    if (this.open && (this.app === 'chat' || this.app === 'msgs' || this.app === 'home')) this.render();
  }
  // messages arrive one by one, with a typing pause
  later(from, lines, gap = 1.5, then, ring = false) {
    let at = Math.max(this.t, ...this.queue.map(q => q.at));
    lines.forEach((text, i) => { at += gap + text.length * .02; this.queue.push({ at, from, text, sound: i === 0 && ring ? 'ring' : 'msg' }); });
    if (then) this.queue.push({ at: at + .1, fn: then });
  }
  typing(from) { return this.queue.some(q => q.from === from); }

  notify(from, text, sound) {
    if (this.prefs.ring || sound === 'msg') this.audio.play(sound === 'ring' && this.prefs.ring ? 'ring' : 'msg');
    if (this.prefs.buzz) { this.audio.play('buzz'); this.shake(); }
    const c = CONTACTS[from];
    const html = `<i style="background:${c.color}">${c.init}</i><div><b>${esc(c.name)}</b><p>${esc(text)}</p></div>`;
    if (this.open) {
      if (this.app === 'chat' && this.sub === from) return;
      const b = document.getElementById('phBanner');
      b.innerHTML = html; b.dataset.from = from;
      b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
      clearTimeout(this.bannerT); this.bannerT = setTimeout(() => b.classList.remove('on'), 3500);
    } else {
      this.peekFrom = from;
      this.peek.innerHTML = `<div class="pk">${html}</div><small>P · openen</small>`;
      this.peek.classList.remove('on'); void this.peek.offsetWidth; this.peek.classList.add('on');
      clearTimeout(this.peekT); this.peekT = setTimeout(() => this.peek.classList.remove('on'), 6500);
    }
  }
  shake() {
    for (const el of [this.el, this.peek, this.tab]) { el.classList.remove('buzz'); void el.offsetWidth; el.classList.add('buzz'); }
  }
  updateTab() {
    const n = Object.values(this.unread).reduce((a, b) => a + b, 0) + (this.offer && !this.unread.renas ? 1 : 0);
    this.tab.innerHTML = `<span>📱</span><b>P</b>${n ? `<em>${n}</em>` : ''}`;
  }

  // ---------- Binas' jobs ----------
  offerNext() {
    if (this.loyalty <= -3 && !this.threatened) {
      this.threatened = true;
      this.later('renas', ['Jij en ik moeten praten.', 'Je hebt me te vaak laten zitten. Ik heb €150 van je rekening gehaald. Volgende keer is het meer.'], 1.5,
        () => this.fine(150));
    }
    const m = this.mi < MISSIONS.length ? MISSIONS[this.mi] : sideJob();
    this.later('renas', m.say, 1.6, () => { this.offer = m; this.updateTab(); if (this.open && this.app === 'chat') this.render(); }, true);
  }
  choose(i) {
    const m = this.offer, opt = m?.options[i];
    if (!opt) return;
    this.offer = null;
    this.post('renas', opt.t, true);
    this.loyalty = Math.max(-5, Math.min(5, this.loyalty + opt.loy));
    this.later('renas', [opt.reply], 1.2, () => {
      if (opt.decline) {
        if (opt.risk && Math.random() < opt.risk.chance) this.later('renas', [`Mijn mensen hebben het opgelost. Dat kostte me ${euro(opt.risk.fine)}. Die haal ik bij jou weg.`], 6, () => this.fine(opt.risk.fine));
        this.mi++; this.nextAt = this.t + 45; this.save();
      } else this.startGoal(m, opt);
    });
    this.updateTab();
  }
  fine(n) {
    this.economy.cash = Math.max(0, this.economy.cash - n);
    this.hud.cash(this.economy.cash, true); this.economy.save();
    this.hud.toast(`Binas: −${euro(n)}`);
  }
  startGoal(m, opt) {
    this.goal = { ...opt.goal, reward: opt.reward, done: m.done, left: opt.goal.type === 'courier' ? 0 : (opt.goal.time || 0), stage: 0 };
    if (this.goal.type === 'hit' || this.goal.type === 'bribe') {
      this.inf = this.npcs.spawn('stad', this.player.position, { shirt: '#b3261e', hat: 'beanie', hatColor: '#111', umbrella: null, bag: null, shopping: null });
      this.inf.informant = true; this.inf.speed = .8;
    }
    this.hud.toast('Nieuwe klus · zie je kaart');
    this.save();
  }
  goalPos() {
    const g = this.goal; if (!g) return null;
    if (g.type === 'hit' || g.type === 'bribe') return this.inf;
    if (g.type === 'hack') return this.places.kluis;
    if (g.type === 'courier') return g.stage ? this.places.safe : this.places.heler;
    return this.places[g.place];
  }
  goalText() {
    const g = this.goal; if (!g) return '';
    switch (g.type) {
      case 'goto': return `Ga naar ${this.places[g.place].name}`;
      case 'steal': return `Breng ${g.n} accu's naar het safehouse · ${Math.min(this.player.backpack.length, g.n)}/${g.n}`;
      case 'hit': return 'Schakel de informant uit · rode jas, De Rijke Stad';
      case 'bribe': return `Koop de informant om · ${euro(g.cost)} · rode jas, De Rijke Stad`;
      case 'hack': return 'Kraak de kluis bij het station';
      case 'courier': return g.stage ? 'Breng het pakketje naar het safehouse · zonder sterren' : 'Haal het pakketje op bij de heler';
    }
  }
  complete() {
    const g = this.goal;
    const pay = Math.round(g.reward * (1 + .06 * this.loyalty));
    this.economy.cash += pay; this.economy.earned += pay;
    this.hud.cash(this.economy.cash, true); this.economy.save();
    this.audio.play('cash');
    this.hud.passed ? this.hud.passed('Klus geslaagd', `+${euro(pay)}`) : this.hud.toast(`Klus gelukt · +${euro(pay)}`);
    this.endGoal();
    this.later('renas', [g.done.replace('{r}', euro(pay))], 1.2);
  }
  fail(text, loy = -1) {
    if (!this.goal) return;
    this.loyalty = Math.max(-5, this.loyalty + loy);
    this.hud.toast('Klus mislukt');
    this.endGoal();
    this.later('renas', [text], 1);
  }
  endGoal() {
    if (this.inf) { this.inf.informant = false; this.inf.speed = 1.1; this.inf = null; }
    this.goal = null; this.mi++; this.nextAt = this.t + 40;
    this.save();
  }
  onBust() {
    const g = this.goal;
    if (g?.type === 'courier' && g.stage) { this.fail("Pakket kwijt aan de BOA's. Dat ga je terugbetalen.", -1); this.fine(150); }
  }
  // E near a job target: pay off the informant or start on the safe
  useE() {
    const g = this.goal; if (!g || this.open) return false;
    const tp = this.goalPos(), p = this.player.position;
    if (!tp) return false;
    const d = Math.hypot(p.x - tp.x, p.z - tp.z);
    if (g.type === 'bribe' && d < 2.8 && this.inf.state !== 'down') {
      if (this.police.level > 0) { this.hud.toast("Niet met BOA's achter je aan"); return true; }
      if (this.economy.cash < g.cost) { this.hud.toast(`Je hebt ${euro(g.cost)} nodig`); return true; }
      this.economy.cash -= g.cost; this.hud.cash(this.economy.cash, false); this.economy.save();
      this.inf.state = 'walk';
      this.hud.toast('"Ik heb niks gezien. Nooit."');
      this.complete();
      return true;
    }
    if (g.type === 'hack' && d < 3) {
      if (this.police.level > 0) { this.hud.toast("Eerst die BOA's kwijt"); return true; }
      this.openPhone(); this.app = 'hack'; this.startHack('mission');
      return true;
    }
    return false;
  }
  hackMission() {
    const g = this.goal; if (!g || g.type !== 'hack') return false;
    const tp = this.places.kluis, p = this.player.position;
    return Math.hypot(p.x - tp.x, p.z - tp.z) < 3;
  }

  track(dt) {
    const g = this.goal; if (!g) return;
    if (g.left) { g.left -= dt; if (g.left <= 0) return this.fail('Te laat. Ik had je gezegd: snel.'); }
    const tp = this.goalPos(), p = this.player.position;
    const d = Math.hypot(p.x - tp.x, p.z - tp.z);
    g.dist = d;
    switch (g.type) {
      case 'goto': if (d < REACH) this.complete(); break;
      case 'steal':
        if (d < REACH) {
          if (this.player.backpack.length >= g.n) { this.player.backpack.splice(0, g.n); this.complete(); }
          else if (!g.warned) { g.warned = true; this.hud.toast(`Binas wil ${g.n} accu's · je hebt er ${this.player.backpack.length}`); }
        } else g.warned = false;
        break;
      case 'hit': if (this.inf.state === 'down') this.complete(); break;
      case 'bribe': if (this.inf.state === 'down') this.fail('Omkopen, zei jij. Niet neerslaan. Nu heb ik een probleem.', -2); break;
      case 'courier':
        if (!g.stage && d < REACH) { g.stage = 1; g.left = g.time; this.audio.play('buy'); this.hud.toast('Pakketje opgehaald · naar het safehouse'); }
        else if (g.stage && d < REACH) {
          if (this.police.level > 0) { if (!g.warned) { g.warned = true; this.hud.toast("Binas: \"Niet met BOA's achter je aan!\""); } }
          else this.complete();
        } else g.warned = false;
        break;
    }
  }

  // ---------- travel ----------
  // Fast travel only goes to places you have been: walk past a stop or a location once to unlock it.
  destinations(all = false) {
    const list = [];
    for (const [key, pl] of Object.entries(this.places)) if (key !== 'kluis' || this.goal?.type === 'hack') list.push({ key, name: pl.name, x: pl.x, z: pl.z });
    this.stops.forEach((s, i) => list.push({ key: 'stop' + i, name: 'Halte ' + s.name, x: s.x, z: s.z }));
    const p = this.player.position;
    for (const d of list) { d.dist = Math.hypot(d.x - p.x, d.z - p.z); d.price = Math.round(4 + d.dist * .045); d.found = this.found.has(d.key); }
    return all ? list : list.filter(d => d.found);
  }
  discover(dt) {
    if ((this.discT = (this.discT || 0) + dt) < .5) return;
    this.discT = 0;
    const p = this.player.position;
    for (const d of this.destinations(true)) {
      if (d.found || d.dist > (d.key.startsWith('stop') ? STOP_REACH : 12)) continue;
      this.found.add(d.key); this.save();
      this.hud.toast(`Ontdekt: ${d.name} · fast travel vrijgespeeld`);
      this.audio.play('msg');
    }
  }
  get chauffeur() { return this.loyalty >= CHAUFFEUR_LOY; }
  canTravel() {
    if (this.police.level > 0) return "Met BOA's achter je rijdt niemand je";
    if (this.theft.busy || this.theft.mini) return 'Je bent nog bezig';
    if (this.player.position.y > .5) return 'Kom eerst naar beneden';
    return null;
  }
  nearStop() {
    const p = this.player.position;
    let best = null, bd = 1e9;
    this.stops.forEach((s, i) => { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; best = i; } });
    return { i: best, d: bd };
  }
  pay(n) {
    if (this.economy.cash < n) { this.hud.toast(`Je hebt ${euro(n)} nodig`); return false; }
    this.economy.cash -= n; this.hud.cash(this.economy.cash, false); this.economy.save();
    return true;
  }
  orderTaxi(d, boss = false) {
    const why = this.canTravel(); if (why) return this.hud.toast(why);
    if (boss && this.chaufCool > 0) return this.hud.toast(`De chauffeur is bezig · ${Math.ceil(this.chaufCool)} s`);
    if (!boss && this.economy.cash < d.price) return this.hud.toast(`Je hebt ${euro(d.price)} nodig`);
    const p = this.player.position, a = Math.random() * Math.PI * 2;
    this.taxi = { dest: d, price: boss ? 0 : d.price, boss, t: 0, total: boss ? 7 : 9 + Math.random() * 5, sx: p.x + Math.cos(a) * 140, sz: p.z + Math.sin(a) * 140,
      driver: boss ? 'Dilan, de chauffeur van Binas' : rnd(['Mo', 'Sanne', 'Yusuf', 'Kees', 'Fatima']) };
    if (boss) { this.chaufCool = 180; this.post('renas', `Dilan komt je halen. Hij brengt je naar ${d.name}. Niet in de auto roken.`); }
    else this.post('taxi', `Rit naar ${d.name} bevestigd. ${this.taxi.driver} komt eraan met de bakfiets.`);
    this.render();
  }
  skipTaxi(d) {
    const why = this.canTravel(); if (why) return this.hud.toast(why);
    if (!this.pay(d.price + SKIP_FEE)) return;
    this.taxi = null;
    this.travel(d, `Fietstaxi · ${d.name}`, `${euro(d.price + SKIP_FEE)} afgerekend`, 2.2);
  }
  taxiPos() {
    const x = this.taxi; if (!x) return null;
    const f = Math.min(1, x.t / x.total), e = f * f * (3 - 2 * f), p = this.player.position;
    return { x: x.sx + (p.x - x.sx) * e, z: x.sz + (p.z - x.sz) * e };
  }
  rideOV(i) {
    const why = this.canTravel(); if (why) return this.hud.toast(why);
    const near = this.nearStop();
    if (near.d > STOP_REACH) return this.hud.toast('Loop eerst naar een halte');
    if (!this.found.has('stop' + i)) return this.hud.toast('Die halte ken je nog niet');
    if (!this.pay(OV_FARE)) return;
    const s = this.stops[i];
    this.travel(s, `Volgende halte: ${s.name}`, `OV-chipkaart · ${euro(OV_FARE)}`, 2.4);
  }
  travel(d, title, paid, secs) {
    if (this.traveling) return;
    this.traveling = true;
    this.close();
    const fade = document.getElementById('fade'), tr = document.getElementById('travel');
    tr.innerHTML = `<small>Onderweg</small><b>${esc(title)}</b><div><i style="animation-duration:${secs}s"></i></div>`;
    fade.classList.add('on'); tr.classList.add('on');
    setTimeout(() => {
      const s = this.freeSpot(d.x, d.z), p = this.player;
      p.position.set(s.x, 0, s.z);
      if (p.bike) { p.bike.x = s.x; p.bike.z = s.z; p.bike.y = 0; p.speedB = 0; }
      p.vy = 0;
      p.vel?.set(0, 0, 0);
      this.onTravel?.();
    }, 700);
    setTimeout(() => {
      fade.classList.remove('on'); tr.classList.remove('on');
      this.traveling = false;
      this.hud.toast(paid);
    }, secs * 1000);
  }

  // ---------- hack minigame ----------
  startHack(mode) {
    if (mode === 'free' && this.hackCool > 0) { this.render(); return; }
    const lvl = mode === 'mission' ? this.goal.level : 1;
    const lens = lvl > 1 ? [5, 6, 7] : [4, 5, 6];
    this.hack = { mode, lvl, lens, round: 0, i: 0, seq: this.seq(lens[0]), time: lvl > 1 ? 5.5 : 7, state: 'play' };
    this.hack.left = this.hack.time;
    this.audio.play('tap');
    this.render();
  }
  seq(n) { return Array.from({ length: n }, () => Math.floor(Math.random() * 4)); }
  hackKey(d) {
    const h = this.hack;
    if (h.seq[h.i] !== d) return this.hackEnd(false);
    h.i++; this.audio.play('tap');
    if (h.i >= h.seq.length) {
      h.round++;
      if (h.round >= h.lens.length) return this.hackEnd(true);
      h.seq = this.seq(h.lens[h.round]); h.i = 0; h.left = h.time;
      this.audio.play('toast');
    }
    this.render();
  }
  hackEnd(ok) {
    const h = this.hack; h.state = ok ? 'win' : 'lose';
    this.audio.play(ok ? 'unlock' : 'miss');
    if (h.mode === 'mission') {
      if (ok) this.complete();
      else { this.police.alarm(this.player.position); this.hud.toast('Alarm! Kluis op slot · probeer het zo weer'); }
    } else if (ok) {
      h.prize = 25 + Math.floor(Math.random() * 40);
      this.economy.cash += h.prize; this.economy.earned += h.prize; this.hud.cash(this.economy.cash, true); this.economy.save();
      this.hackCool = 90; this.audio.play('cash');
    } else this.hackCool = 30;
    this.render();
  }

  // ---------- crypto ----------
  tickCoin() {
    const c = this.coin;
    let s = (Math.random() + Math.random() + Math.random() - 1.5) * .05 + (100 - c.price) * .0005;
    if (Math.random() < .03) { const up = Math.random() < .5; s += up ? .16 : -.18; c.news = rnd(up ? NEWS_UP : NEWS_DOWN); }
    c.price = Math.max(4, c.price * Math.exp(s));
    c.hist.push(c.price); if (c.hist.length > 70) c.hist.shift();
  }
  buyCoin(amt) {
    amt = Math.min(amt, this.economy.cash); if (amt < 1) return this.hud.toast('Geen cash');
    this.economy.cash -= amt; this.hud.cash(this.economy.cash, false); this.economy.save();
    this.coin.units += amt * .985 / this.coin.price; this.coin.spent += amt;
    this.audio.play('buy'); this.save(); this.render();
  }
  sellCoin() {
    const c = this.coin; if (!c.units) return;
    const got = c.units * c.price * .985;
    this.economy.cash += got; if (got > c.spent) this.economy.earned += got - c.spent;
    this.hud.cash(this.economy.cash, true); this.economy.save();
    this.hud.toast(`Witgewassen: ${euro(Math.round(got))}`);
    c.units = 0; c.spent = 0; this.audio.play('cash'); this.save(); this.render();
  }

  // ---------- snake ----------
  newSnake() {
    this.snake = { body: [[8, 8], [7, 8], [6, 8]], dir: [1, 0], next: [1, 0], food: [12, 8], score: 0, acc: 0, speed: .15, over: false, paused: true };
    this.render();
  }
  stepSnake(dt) {
    const s = this.snake; if (!s || s.over || s.paused) return;
    s.acc += dt; if (s.acc < s.speed) return; s.acc = 0;
    s.dir = s.next;
    const h = [s.body[0][0] + s.dir[0], s.body[0][1] + s.dir[1]];
    if (h[0] < 0 || h[1] < 0 || h[0] > 15 || h[1] > 15 || s.body.some(b => b[0] === h[0] && b[1] === h[1])) {
      s.over = true; this.audio.play('miss');
      if (s.score > this.hi) { this.hi = s.score; this.save(); }
      return this.render();
    }
    s.body.unshift(h);
    if (h[0] === s.food[0] && h[1] === s.food[1]) {
      s.score++; s.speed = Math.max(.06, s.speed * .96); this.audio.play('toast');
      do s.food = [Math.floor(Math.random() * 16), Math.floor(Math.random() * 16)]; while (s.body.some(b => b[0] === s.food[0] && b[1] === s.food[1]));
      const sc = document.getElementById('snkScore'); if (sc) sc.textContent = s.score;
    } else s.body.pop();
    this.drawSnake();
  }
  drawSnake() {
    const cv = document.getElementById('snk'), s = this.snake; if (!cv || !s) return;
    const g = cv.getContext('2d'), W = cv.width, c = W / 16;
    g.fillStyle = '#0c1a10'; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(61,220,132,.06)';
    for (let i = 0; i < 16; i++) for (let j = (i % 2); j < 16; j += 2) g.fillRect(i * c, j * c, c, c);
    g.fillStyle = '#ff3b30'; g.beginPath(); g.arc((s.food[0] + .5) * c, (s.food[1] + .5) * c, c * .38, 0, Math.PI * 2); g.fill();
    s.body.forEach((b, i) => { g.fillStyle = i ? '#3ddc84' : '#b9ffd6'; g.fillRect(b[0] * c + 1, b[1] * c + 1, c - 2, c - 2); });
  }

  // ---------- markers for the minimap ----------
  markers() {
    const m = [{ ...this.places.safe, color: '#c0392b', glyph: 'R' }];
    const g = this.goalPos();
    if (g) m.push({ x: g.x, z: g.z, color: this.goal.type === 'hit' ? '#ff3b30' : '#ffc917', glyph: '!', big: true, clamp: true });
    if (this.waypoint) m.push({ ...this.waypoint, color: '#d94f8a', glyph: '✕', clamp: true });
    const tp = this.taxiPos(); if (tp) m.push({ ...tp, color: '#2fb35a', glyph: 'T', clamp: true });
    for (const s of this.stops) m.push({ x: s.x, z: s.z, color: '#003082', glyph: 'H' });
    return m;
  }

  // ---------- per frame ----------
  update(dt) {
    // nights are short: the clock runs 5x faster while it's dark (about 4 real minutes of night per day)
    this.t += dt; this.clock += dt * .5 * (1 + 4 * (this.life?.night ?? 0));
    // message queue
    while (this.queue.length && this.queue[0].at <= this.t) {
      const q = this.queue.shift();
      if (q.fn) q.fn(); else this.post(q.from, q.text, false, q.sound);
    }
    if (this.mamaN < MAMA.length && this.t > 8 + this.mamaN * 240) { this.later('mama', [MAMA[this.mamaN]], .5); this.mamaN++; }
    if (!this.goal && !this.offer && !this.story?.holdJobs && !this.typing('renas') && this.t > this.nextAt) { this.nextAt = 1e9; this.offerNext(); }
    this.track(dt);
    this.discover(dt);
    this.hackCool = Math.max(0, this.hackCool - dt);
    this.chaufCool = Math.max(0, this.chaufCool - dt);

    // taxi on its way
    if (this.taxi) {
      this.taxi.t += dt;
      const why = this.canTravel();
      if (why) { this.post(this.taxi.boss ? 'renas' : 'taxi', (this.taxi.boss ? 'Dilan keert om. ' : 'Rit geannuleerd. ') + why + '.'); this.taxi = null; }
      else if (this.taxi.t >= this.taxi.total) {
        const x = this.taxi; this.taxi = null;
        if (x.boss) this.travel(x.dest, `Achterin bij Dilan · ${x.dest.name}`, 'Binas betaalt deze rit', 2);
        else if (this.pay(x.price)) this.travel(x.dest, `Fietstaxi met ${x.driver} · ${x.dest.name}`, `Fietstaxi · ${euro(x.price)} afgerekend`, 1.8);
      }
    }
    if ((this.coinT += dt) > 1.4) { this.coinT = 0; this.tickCoin(); if (this.open && this.app === 'crypto') this.renderCoinLive(); }
    if (this.open) {
      if (this.app === 'arcade') this.stepSnake(dt);
      if (this.app === 'hack' && this.hack?.state === 'play') {
        this.hack.left -= dt;
        const bar = document.getElementById('hkBar'); if (bar) bar.style.width = Math.max(0, this.hack.left / this.hack.time * 100) + '%';
        if (this.hack.left <= 0) this.hackEnd(false);
      }
      if ((this.mapT += dt) > .1) {
        this.mapT = 0;
        const cv = document.getElementById('phMap'); if (cv) this.drawCity(cv);
        if (this.app === 'taxi' && this.taxi) { const el = document.getElementById('txEta'); if (el) el.textContent = Math.max(0, Math.ceil(this.taxi.total - this.taxi.t)) + ' s'; }
      }
      if (this.app === 'call' && this.call && !this.call.up && (this.call.t += dt) > 2.2) { this.call.up = true; this.render(); }
      document.getElementById('phClock').textContent = this.time();
    }
    // beacon + job card
    const gp = this.goalPos();
    this.beacon.visible = !!gp;
    if (gp) {
      this.beacon.position.set(gp.x, 4, gp.z);
      this.beacon.material.color.set(this.goal.type === 'hit' ? '#ff3b30' : '#ffc917');
      this.beacon.material.opacity = .22 + Math.sin(this.t * 4) * .08;
    }
    this.missionCard();
  }
  missionCard() {
    const g = this.goal;
    let html = '';
    if (g) {
      let key = '';
      if (g.dist < 2.8 && g.type === 'bribe') key = `<em><b>E</b> omkopen · ${euro(g.cost)}</em>`;
      if (g.dist < 3 && g.type === 'hack') key = '<em><b>E</b> kluis kraken</em>';
      html = `<small>Binas · klus</small><strong>${esc(this.goalText())}</strong>${g.left > 0 ? `<span><i>${mmss(g.left)}</i></span>` : ''}${key}`;
    } else if (this.offer) html = '<small>Binas</small><strong>Nieuw bericht · druk P</strong>';
    if (html !== this.lastCard) { this.lastCard = html; this.ms.innerHTML = html; this.ms.classList.toggle('on', !!html); }
  }

  // ---------- rendering ----------
  header(title, sub = '') { return `<div class="ah"><button data-act="back">‹</button><div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`; }
  avatar(k, big) { const c = CONTACTS[k]; return `<i class="av${big ? ' big' : ''}" style="background:${c.color}">${c.init}</i>`; }
  loyaltyLabel() { const l = this.loyalty; return l >= 3 ? 'Vertrouweling' : l >= 1 ? 'Betrouwbaar' : l > -2 ? 'Neutraal' : l > -4 ? 'Wantrouwig' : 'Op de lijst'; }

  render() {
    if (!this.open) return;
    this.el.querySelector('.screen').className = 'screen wall-' + this.prefs.wall + (this.app === 'home' ? ' home' : '');
    const f = { home: this.rHome, msgs: this.rMsgs, chat: this.rChat, contacts: this.rContacts, card: this.rCard, call: this.rCall, map: this.rMap,
      taxi: this.rTaxi, ov: this.rOV, hack: this.rHack, crypto: this.rCrypto, arcade: this.rArcade, settings: this.rSettings }[this.app];
    this.view.innerHTML = f.call(this);
    if (this.app === 'chat') {
      this.unread[this.sub] = 0; this.updateTab(); this.save();
      const l = this.view.querySelector('.thread'); if (l) l.scrollTop = l.scrollHeight;
    }
    const cv = document.getElementById('phMap');
    if (cv) { this.drawCity(cv); this.bindMap(cv); }
    if (this.app === 'crypto') this.drawCoin();
    if (this.app === 'arcade') this.drawSnake();
    document.getElementById('phClock').textContent = this.time();
  }

  rHome() {
    const day = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][(Math.floor(this.clock / 1440)) % 7];
    const badge = k => {
      const n = k === 'msgs' ? Object.values(this.unread).reduce((a, b) => a + b, 0) : k === 'taxi' && this.taxi ? '•' : 0;
      return n ? `<em>${n}</em>` : '';
    };
    return `<div class="hm"><div class="os">BURNER/OS · prepaid</div><div class="big">${this.time()}</div><div class="dt">${day} · ${this.life ? `${this.life.weatherText} · ${this.life.temp}°` : "regen · 9°"}</div>
      ${this.goal ? `<div class="widget"><small>Klus van Binas</small>${esc(this.goalText())}</div>` : this.offer ? '<div class="widget hot"><small>Binas</small>Heeft een klus voor je</div>' : ''}
      <div class="grid">${APPS.map(([k, n, ic, col]) => `<button data-act="open:${k}"><span class="ic" style="background:${col}">${ic}${badge(k)}</span>${n}</button>`).join('')}</div></div>`;
  }

  rMsgs() {
    const rows = Object.keys(CONTACTS).filter(k => this.threads[k].length || this.typing(k)).map(k => {
      const last = this.threads[k][this.threads[k].length - 1];
      return `<button class="li" data-act="chat:${k}">${this.avatar(k)}<div><b>${CONTACTS[k].name}</b><small>${this.typing(k) ? '<i>typt…</i>' : last ? esc((last.me ? 'Jij: ' : '') + last.text) : ''}</small></div>
        <span class="r">${last ? last.time : ''}${this.unread[k] ? `<em>${this.unread[k]}</em>` : ''}</span></button>`;
    }).join('');
    return this.header('Berichten') + `<div class="list">${rows || '<p class="empty">Nog geen berichten.</p>'}</div>`;
  }

  rChat() {
    const k = this.sub, c = CONTACTS[k];
    const sub = k === 'renas' ? `Relatie: ${this.loyaltyLabel()}` : c.role;
    const msgs = this.threads[k].map(m => `<div class="bub ${m.me ? 'me' : 'them'}">${esc(m.text)}<small>${m.time}</small></div>`).join('');
    const typing = this.typing(k) ? '<div class="bub them typing"><span></span><span></span><span></span></div>' : '';
    const opts = k === 'renas' && this.offer
      ? `<div class="opts">${this.offer.options.map((o, i) => `<button data-act="choose:${i}"><b>${'ABC'[i]}</b><span>${esc(o.t)}<small>${esc(o.tag)}</small></span></button>`).join('')}</div>`
      : `<div class="noreply">${k === 'renas' && this.goal ? esc(this.goalText()) : 'Je kunt niet zelf typen op deze burner.'}</div>`;
    return `<div class="ah chat"><button data-act="back">‹</button>${this.avatar(k)}<div><b>${c.name}</b><small>${sub}</small></div></div>
      <div class="thread">${msgs}${typing}</div>${opts}`;
  }

  rContacts() {
    return this.header('Contacten') + `<div class="list">${Object.keys(CONTACTS).map(k => `<button class="li" data-act="card:${k}">${this.avatar(k)}<div><b>${CONTACTS[k].name}</b><small>${CONTACTS[k].role}</small></div><span class="r">›</span></button>`).join('')}</div>`;
  }
  rCard() {
    const k = this.sub, c = CONTACTS[k];
    const loy = k === 'renas' ? `<div class="loy"><small>Relatie · ${this.loyaltyLabel()}</small><div class="bar">${Array.from({ length: 11 }, (_, i) => `<i class="${i - 5 === this.loyalty ? 'on' : ''} ${i < 5 ? 'neg' : i > 5 ? 'pos' : ''}"></i>`).join('')}</div>
      <p>Hogere loyaliteit = ${this.loyalty >= 0 ? '+' : ''}${this.loyalty * 6}% op elke klus.</p>
      ${this.chauffeur ? `<button class="pbtn boss wide" data-act="open:taxi">🚘 Chauffeur laten komen${this.chaufCool > 0 ? ` · ${Math.ceil(this.chaufCool)} s` : ''}</button>` : `<p>Bij loyaliteit ${CHAUFFEUR_LOY}+ stuurt hij zijn chauffeur.</p>`}</div>` : '';
    return this.header('') + `<div class="card">${this.avatar(k, true)}<h3>${c.name}</h3><p>${c.role}</p>
      <div class="row2"><button class="pbtn" data-act="chat:${k}">💬 Bericht</button><button class="pbtn go" data-act="call:${k}">📞 Bellen</button></div>${loy}</div>`;
  }
  rCall() {
    const k = this.call.who, c = CONTACTS[k];
    return `<div class="callv">${this.avatar(k, true)}<h3>${c.name}</h3><p>${this.call.up ? '00:0' + Math.min(9, Math.floor(this.call.t)) : 'Bellen…'}</p>
      ${this.call.up ? `<blockquote>"${esc(this.call.line)}"</blockquote>` : '<div class="dots"><span></span><span></span><span></span></div>'}
      ${this.call.up && k === 'taxi' ? '<button class="pbtn" data-act="open:taxi">Rit bestellen</button>' : ''}
      <button class="hang" data-act="hang">✕</button></div>`;
  }
  callLine(k) {
    if (k === 'renas') return this.goal ? `${this.goalText()}. Waarom bel je dan nog?` : this.offer ? 'Lees je berichten.' : 'Ik bel jou. Niet andersom.';
    if (k === 'heler') return "Busje staat op mijn erf bij knooppunt De Knoop, net onder de A42. Ik koop accu's en fietsen, ik verkoop niks. Wapens haal je bij De Jager hiernaast. Geen BOA's meenemen.";
    if (k === 'taxi') return 'Fietstaxi Centrale, zeg het maar. Bestellen gaat via de app.';
    if (k === 'josh') return 'Kraai hangt boven je, maat. Druk T als je haar nodig hebt.';
    if (k === 'lars') return 'Ik zit op mijn krat achter de bioscoop. Niet storen tijdens mijn dutje.';
    if (k === 'milo') return 'Ik wist dat je zou bellen. Druk V, dan doe ik de rest.';
    if (k === 'adam') return 'Dit nummer is niet in gebruik. Of wel?';
    return rnd(['Mijn jongen! Eet je wel? Bel je zondag weer?', 'Het is hier 24 graden. Daar regent het zeker weer.', 'Je tante zegt dat Nederland koud is. Draag je jas!']);
  }

  rMap() {
    const s = this.sel;
    let info = '<p class="hint">Tik op de kaart voor een waypoint · tik op een halte <b>H</b> voor het OV. Je kunt alleen reizen naar plekken waar je al bent geweest.</p>';
    if (s?.stop !== undefined) {
      const st = this.stops[s.stop], near = this.nearStop(), found = this.found.has('stop' + s.stop);
      info = `<div class="selbox"><b>Halte ${st.name}</b>${!found ? '<small>Nog niet ontdekt · fiets er een keer langs om hem vrij te spelen</small>'
        : near.d <= STOP_REACH ? `<button class="pbtn go" data-act="ov:${s.stop}">Reis hierheen · ${euro(OV_FARE)}</button>` : `<small>Loop naar een halte (${Math.round(near.d)} m) om te reizen</small>`}
        ${found ? `<button class="pbtn" data-act="taxi:to:stop${s.stop}">Fietstaxi hierheen</button>` : ''}</div>`;
    } else if (this.waypoint) {
      info = `<div class="selbox"><b>Waypoint</b><small>${Math.round(Math.hypot(this.waypoint.x - this.player.position.x, this.waypoint.z - this.player.position.z))} m · staat op je minimap. Hierheen moet je zelf fietsen.</small>
        <button class="pbtn" data-act="wpclear">Wissen</button></div>`;
    }
    const all = this.destinations(true);
    const legend = Object.entries(this.places).filter(([k]) => k !== 'kluis' || this.goal?.type === 'hack')
      .map(([k, p]) => `<span class="${this.found.has(k) ? '' : 'lk'}"><i style="background:${p.color};${k === 'heler' ? 'color:#003082' : ''}">${p.glyph}</i>${p.name}</span>`).join('') +
      '<span><i style="background:#003082">H</i>OV-halte</span>' + (this.goal ? '<span><i style="background:#ffc917;color:#111">!</i>Klus</span>' : '') +
      this.world.pois.filter(p => p.marker && POI_TYPES[p.type]).map(p => `<span><i style="background:${POI_TYPES[p.type].color}">${POI_TYPES[p.type].icon}</i>${p.name}</span>`).join('');
    return `<div class="mapv">${this.header('Kaart', 'Tik op de kaart voor een waypoint')}<div class="mapbox"><canvas id="phMap" width="540" height="540"></canvas><div class="mapzoom"><button data-act="mz:in" title="Inzoomen">+</button><button data-act="mz:out" title="Uitzoomen">−</button><button data-act="mz:me" title="Naar jou">⌖</button></div></div>${info}
      <p class="found">Ontdekt: ${all.filter(d => d.found).length} / ${all.length} reisdoelen</p><div class="legend">${legend}</div></div>`;
  }
  mapClick(e, cv) {
    if (this.app === 'taxi') return;
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * cv.width, py = (e.clientY - r.top) / r.height * cv.height;
    const { k, ox, oz } = this.mapXf(cv), T = { x: 0, z: 0 };
    const hit = this.stops.findIndex(s => { warp(s.x, s.z, T); return Math.hypot((T.x - ox) * k - px, (T.z - oz) * k - py) < 22; });
    if (hit >= 0) this.sel = { stop: hit };
    else { this.sel = null; const w = unwarp(px / k + ox, py / k + oz); this.waypoint = { x: w.x, z: w.z }; this.save(); }
    this.audio.play('tap');
    this.render();
  }
  // The map is zoomed in (+ / − / scroll) and follows you, unless you dragged it somewhere else
  // (⌖ brings it back). Positions on it are in map space (warp.js): ox, oz is its top-left corner.
  mapXf(cv) {
    const w = this.world, W = cv.width, k = w.mapScale * W / w.mapCanvas.width * (this.mapZoom ??= 2.2), c = this.mapCentre(k, W);
    return { k, ox: c.x - W / 2 / k, oz: c.z - W / 2 / k };
  }
  mapCentre(k, W) {
    const w = this.world, p = this.player.position, c = this.mapPan || warp(p.x, p.z, { x: 0, z: 0 });
    const lo = w.mapOrigin, hiX = lo + w.mapCanvas.width / w.mapScale, hiZ = lo + w.mapCanvas.height / w.mapScale, half = W / 2 / k;
    const clamp = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));
    return { x: clamp(c.x, lo + half, hiX - half), z: clamp(c.z, lo + half, hiZ - half) };
  }
  zoomMap(f) { this.mapZoom = Math.min(8, Math.max(1, (this.mapZoom ?? 2.2) * f)); }
  // drag to move the map, scroll to zoom; a click that was a drag sets no waypoint
  bindMap(cv) {
    let drag = null;
    cv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture?.(e.pointerId); };
    cv.onpointermove = e => {
      if (!drag) return;
      const r = cv.getBoundingClientRect(), s = cv.width / r.width, dx = (e.clientX - drag.x) * s, dy = (e.clientY - drag.y) * s;
      if (!drag.moved && Math.hypot(dx, dy) < 8) return;
      drag.moved = true;
      const { k } = this.mapXf(cv), c = this.mapCentre(k, cv.width);
      this.mapPan = { x: c.x - dx / k, z: c.z - dy / k };
      drag.x = e.clientX; drag.y = e.clientY;
      this.drawCity(cv);
    };
    cv.onpointerup = cv.onpointercancel = () => { this.dragged = !!drag?.moved; drag = null; };
    cv.onclick = e => { if (this.dragged) { this.dragged = false; return; } this.mapClick(e, cv); };
    cv.onwheel = e => { e.preventDefault(); this.zoomMap(e.deltaY < 0 ? 1.25 : 1 / 1.25); this.drawCity(cv); };
  }

  drawCity(cv) {
    const g = cv.getContext('2d'), W = cv.width, { k, ox, oz } = this.mapXf(cv), mc = this.world.mapCanvas, ms = this.world.mapScale, mo = this.world.mapOrigin;
    const T = { x: 0, z: 0 }, PX = (x, z) => (warp(x, z, T).x - ox) * k, PZ = (x, z) => (warp(x, z, T).z - oz) * k;   // curved city (warp.js)
    // the very same map as the minimap (hud.js): its ground colour, the world's map canvas on top
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#7d8b6c'; g.fillRect(0, 0, W, W);
    g.drawImage(mc, (mo - ox) * k, (mo - oz) * k, mc.width * k / ms, mc.height * k / ms);
    // district names: white with a dark edge, readable on the map colours
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const [t, , x, z] of DISTRICT_LABEL) {
      g.font = '800 17px system-ui, sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(18,22,28,.75)'; g.fillStyle = '#fff';
      g.strokeText(t.toUpperCase(), PX(x, z), PZ(x, z)); g.fillText(t.toUpperCase(), PX(x, z), PZ(x, z));
    }
    // markers as on the minimap: a coloured disc with a dark ring and a white letter
    const pin = (x, z, color, glyph, r = 9, ink = '#fff', locked = false) => {
      const X = PX(x, z), Y = PZ(x, z);
      g.fillStyle = locked ? '#5b626b' : color; g.strokeStyle = '#12161c'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(X, Y, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = locked ? '#c9ced4' : ink; g.font = `900 ${Math.round(r * 1.2)}px sans-serif`;
      g.fillText(locked ? '?' : glyph, X, Y + .5);
    };
    // the dealer: the yellow € diamond, as on the minimap
    const dl = this.world.dealer;
    if (dl) {
      const X = PX(dl.x, dl.z), Y = PZ(dl.x, dl.z), s = 10;
      g.fillStyle = '#ffc917'; g.strokeStyle = '#003082'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(X, Y - s); g.lineTo(X + s, Y); g.lineTo(X, Y + s); g.lineTo(X - s, Y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#003082'; g.font = '900 12px sans-serif'; g.fillText('€', X, Y + .5);
    }
    this.stops.forEach((s, i) => pin(s.x, s.z, this.sel?.stop === i ? '#ffc917' : '#003082', 'H', 7.5, this.sel?.stop === i ? '#003082' : '#fff', !this.found.has('stop' + i)));
    for (const [key, p] of Object.entries(this.places)) if (key !== 'kluis' || this.goal?.type === 'hack') pin(p.x, p.z, p.color, p.glyph, 9, key === 'heler' ? '#003082' : '#fff');
    // landmarks: their icon in a white disc ringed in their colour, name underneath
    for (const p of this.world.pois) {
      if (!p.marker || !POI_TYPES[p.type]) continue;
      const t = POI_TYPES[p.type], X = PX(p.x, p.z), Y = PZ(p.x, p.z);
      g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = t.color; g.lineWidth = 2.5;
      g.beginPath(); g.arc(X, Y, 10, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = '12px sans-serif'; g.fillText(t.icon, X, Y + 1);
      const name = p.name.replace(/ · .*/, '').replace(/ & .*/, '');
      g.font = '700 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(18,22,28,.75)'; g.fillStyle = '#fff';
      g.strokeText(name, X, Y + 19); g.fillText(name, X, Y + 19);
    }
    if (this.waypoint) pin(this.waypoint.x, this.waypoint.z, '#d94f8a', '✕', 8);
    const tp = this.taxiPos(); if (tp) pin(tp.x, tp.z, this.taxi.boss ? '#1c1c1c' : '#2fb35a', 'T', 8.5);
    const gp = this.goalPos();
    if (gp) {
      g.strokeStyle = this.goal.type === 'hit' ? '#ff3b30' : '#ffc917'; g.lineWidth = 2.5; g.setLineDash([6, 5]);
      g.beginPath(); g.arc(PX(gp.x, gp.z), PZ(gp.x, gp.z), 17 + Math.sin(this.t * 5) * 3, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      pin(gp.x, gp.z, this.goal.type === 'hit' ? '#ff3b30' : '#ffc917', '!', 10, '#12161c');
    }
    // you: the white arrow of the minimap
    const p = this.player.position;
    g.save(); g.translate(PX(p.x, p.z), PZ(p.x, p.z)); g.rotate(Math.PI - this.player.heading - headingAt(p.x, p.z));
    g.fillStyle = '#fff'; g.strokeStyle = '#12161c'; g.lineWidth = 2.2;
    const a = 9;
    g.beginPath(); g.moveTo(0, -a * 1.3); g.lineTo(a, a); g.lineTo(0, a * .45); g.lineTo(-a, a); g.closePath(); g.fill(); g.stroke();
    g.restore();
    // north, top edge
    g.fillStyle = '#12161c'; g.beginPath(); g.arc(W / 2, 18, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '800 14px sans-serif'; g.fillText('N', W / 2, 19);
  }

  rTaxi() {
    const why = this.canTravel();
    if (this.taxi) {
      const x = this.taxi;
      return `<div class="mapv taxiv">${this.header(x.boss ? 'Chauffeur' : 'Fietstaxi', 'Rit onderweg')}<canvas id="phMap" width="540" height="540"></canvas>
        <div class="selbox"><b>${esc(x.driver)} komt eraan · <span id="txEta">${Math.ceil(x.total - x.t)} s</span></b><small>${x.boss ? 'Zwarte Mercedes · gratis' : 'Bakfiets · ' + euro(x.price)} · naar ${esc(x.dest.name)}</small>
        <button class="pbtn" data-act="taxi:cancel">Annuleren</button></div></div>`;
    }
    if (this.sel?.dest) {
      const d = this.destinations().find(z => z.key === this.sel.dest); if (!d) { this.sel = null; return this.rTaxi(); }
      const boss = this.chauffeur ? `<button class="opt" style="border-left-color:#c0392b" data-act="taxi:boss:${d.key}" ${why || this.chaufCool > 0 ? 'disabled' : ''}><b>Chauffeur van Binas · gratis</b><small>${this.chaufCool > 0 ? `Dilan is bezig · ${Math.ceil(this.chaufCool)} s` : 'Omdat Binas je vertrouwt'}</small></button>` : '';
      return this.header('Fietstaxi', d.name) + `<div class="taxi-pick"><div class="dest"><small>Bestemming</small><b>${esc(d.name)}</b><span>${Math.round(d.dist)} m</span></div>
        ${why ? `<p class="warn">${why}</p>` : ''}
        <button class="opt" data-act="taxi:order:${d.key}" ${why ? 'disabled' : ''}><b>Bestellen · ${euro(d.price)}</b><small>Zie je fietstaxi op de kaart naar je toe rijden</small></button>
        <button class="opt hot" data-act="taxi:skip:${d.key}" ${why ? 'disabled' : ''}><b>Skip naar bestemming · ${euro(d.price + SKIP_FEE)}</b><small>Direct weg, +${euro(SKIP_FEE)} spoedtoeslag</small></button>
        ${boss}<button class="pbtn" data-act="taxi:list">Andere bestemming</button></div>`;
    }
    const all = this.destinations(true).filter(d => d.dist > 20);
    const rows = all.map(d => d.found
      ? `<button class="li" data-act="taxi:to:${d.key}"><i class="av sm" style="background:#2fb35a">🚲</i><div><b>${esc(d.name)}</b><small>${Math.round(d.dist)} m</small></div><span class="r">${euro(d.price)}</span></button>`
      : `<div class="li lockrow"><i class="av sm" style="background:#3a4049">🔒</i><div><b>${esc(d.name)}</b><small>Nog niet ontdekt · kom er eerst zelf langs</small></div></div>`).join('');
    const tip = this.chauffeur ? '<p class="hint">Binas vertrouwt je: zijn chauffeur rijdt je gratis rond.</p>' : `<p class="hint">Loyaliteit ${CHAUFFEUR_LOY}+ bij Binas = gratis chauffeur.</p>`;
    return this.header('Fietstaxi', 'Waarheen?') + (why ? `<p class="warn">${why}</p>` : '') + `<div class="list">${rows}${tip}</div>`;
  }

  rOV() {
    const near = this.nearStop(), why = this.canTravel(), at = near.d <= STOP_REACH;
    const rows = this.stops.map((s, i) => {
      if (i === near.i && at) return '';
      const found = this.found.has('stop' + i), dist = Math.round(Math.hypot(s.x - this.player.position.x, s.z - this.player.position.z));
      return `<button class="li ${found ? '' : 'lockrow'}" data-act="ov:${i}" ${!at || why || !found ? 'disabled' : ''}><i class="av sm" style="background:${found ? '#003082' : '#3a4049'}">${found ? 'H' : '🔒'}</i><div><b>${s.name}</b><small>${found ? dist + ' m' : 'Nog niet ontdekt'}</small></div><span class="r">${found ? euro(OV_FARE) : ''}</span></button>`;
    }).join('');
    return this.header('OV', 'Bus & metro') + `<div class="ovcard ${at ? 'at' : ''}"><small>${at ? 'Je staat bij' : 'Dichtstbijzijnde halte'}</small><b>${this.stops[near.i].name}</b><span>${at ? 'Kies je bestemming' : `${Math.round(near.d)} m lopen · staat op je kaart als H`}</span></div>
      ${why ? `<p class="warn">${why}</p>` : ''}<div class="list">${rows}<p class="hint">Haltes worden vrijgespeeld zodra je er een keer langs bent gekomen.</p></div>`;
  }

  rHack() {
    const h = this.hack, mission = this.hackMission();
    if (!h || h.state !== 'play') {
      const res = h?.state === 'win' ? `<div class="hk-res ok">TOEGANG VERLEEND${h.prize ? `<small>+${euro(h.prize)} uit de parkeerautomaat</small>` : ''}</div>`
        : h?.state === 'lose' ? `<div class="hk-res bad">ALARM${h.mode === 'mission' ? "<small>BOA's onderweg</small>" : ''}</div>` : '';
      const free = this.hackCool > 0 ? `<small>Automaten zijn even op hun hoede · ${Math.ceil(this.hackCool)} s</small>` : '<small>€25–65 · geen risico</small>';
      return this.header('Hack', 'root@burner') + `<div class="hk">${res}<pre>&gt; scan omgeving…\n&gt; ${mission ? 'KLUIS gevonden · stationskantoor' : 'parkeerautomaat in de buurt'}\n&gt; wacht op invoer_</pre>
        ${mission ? '<button class="opt hot" data-act="hack:mission"><b>Kluis kraken</b><small>Fout of te laat = alarm</small></button>' : ''}
        <button class="opt" data-act="hack:free" ${this.hackCool > 0 ? 'disabled' : ''}><b>Parkeerautomaat kraken</b>${free}</button>
        <p class="hint">Toets de pijlen in de juiste volgorde voordat de tijd op is. Pijltjes of WASD.</p></div>`;
    }
    return this.header('Hack', `Ronde ${h.round + 1}/${h.lens.length}`) + `<div class="hk play"><div class="tbar"><i id="hkBar"></i></div>
      <div class="seq">${h.seq.map((d, i) => `<span class="${i < h.i ? 'ok' : i === h.i ? 'cur' : ''}">${ARROWS[d]}</span>`).join('')}</div>
      <div class="pad">${[0, 3, 2, 1].map(d => `<button data-act="hk:${d}">${ARROWS[d]}</button>`).join('')}</div></div>`;
  }

  rCrypto() {
    const c = this.coin;
    return this.header('WitWas', 'STROOM ⚡ / EUR') + `<div class="cx"><div class="px"><b id="cxPrice">${euro(c.price)}</b><span id="cxChg"></span></div>
      <canvas id="cxChart" width="540" height="240"></canvas><div class="news" id="cxNews">📰 ${esc(c.news)}</div>
      <div class="hold" id="cxHold"></div>
      <div class="row3"><button class="pbtn" data-act="cx:50">Koop €50</button><button class="pbtn" data-act="cx:250">Koop €250</button><button class="pbtn" data-act="cx:all">Alles</button></div>
      <button class="pbtn go wide" data-act="cx:sell">Verkoop alles · witwassen</button><p class="hint">1,5% witwaskosten per transactie. Koers kan alle kanten op.</p></div>`;
  }
  renderCoinLive() {
    const c = this.coin, h = c.hist, ch = (c.price / h[Math.max(0, h.length - 21)] - 1) * 100;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = v; };
    set('cxPrice', euro(c.price));
    set('cxChg', `<span class="${ch >= 0 ? 'up' : 'dn'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(1)}%</span>`);
    set('cxNews', '📰 ' + esc(c.news));
    const val = c.units * c.price;
    set('cxHold', c.units ? `<small>Jouw STROOM</small><b>${euro(Math.round(val))}</b><span class="${val >= c.spent ? 'up' : 'dn'}">${val >= c.spent ? '+' : ''}${euro(Math.round(val - c.spent))}</span>` : `<small>Op zak</small><b>${euro(this.economy.cash)}</b><span>nog geen STROOM</span>`);
    this.drawCoin();
  }
  drawCoin() {
    const cv = document.getElementById('cxChart'); if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, h = this.coin.hist;
    const lo = Math.min(...h) * .97, hi = Math.max(...h) * 1.03;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, H * i / 4); g.lineTo(W, H * i / 4); g.stroke(); }
    const up = h[h.length - 1] >= h[0], col = up ? '#3ddc84' : '#ff5b4f';
    g.beginPath();
    h.forEach((v, i) => { const x = i / (h.length - 1) * W, y = H - (v - lo) / (hi - lo) * H; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = col; g.lineWidth = 4; g.stroke();
    g.lineTo(W, H); g.lineTo(0, H); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.fill();
    if (!document.getElementById('cxHold').innerHTML) this.renderCoinLive();
  }

  rArcade() {
    if (!this.snake) this.newSnake();
    const s = this.snake;
    return this.header('Arcade', 'SNAKE · rugzak-editie') + `<div class="arc"><div class="sc"><span>Score <b id="snkScore">${s.score}</b></span><span>Record <b>${this.hi}</b></span></div>
      <canvas id="snk" width="480" height="480"></canvas>
      ${s.over ? '<div class="over">GAME OVER<small>Spatie of tik voor opnieuw</small><button class="pbtn go" data-act="snake:new">Opnieuw</button></div>' : s.paused ? '<p class="hint">Pijltjes of WASD om te starten</p>' : ''}</div>`;
  }

  rSettings() {
    const tg = (k, label) => `<button class="li tg" data-act="pref:${k}"><div><b>${label}</b></div><span class="sw ${this.prefs[k] ? 'on' : ''}"><i></i></span></button>`;
    return this.header('Instellingen') + `<div class="list"><h5>Achtergrond</h5><div class="walls">${['regen', 'tanger', 'neon'].map(w => `<button class="w wall-${w} ${this.prefs.wall === w ? 'on' : ''}" data-act="wall:${w}">${w}</button>`).join('')}</div>
      <h5>Meldingen</h5>${tg('ring', 'Ringtone')}${tg('buzz', 'Trillen')}
      <h5>Over</h5><p class="about">BURNER/OS 2.1 · prepaid<br>Telefoon openen en sluiten: <b>P</b> · terug: <b>Esc</b><br>Nummer onbekend. Zo hoort het.</p></div>`;
  }

  onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) { const bn = e.target.closest('#phBanner'); if (bn?.dataset.from) this.go('chat', bn.dataset.from); return; }
    if (b.disabled) return;
    const [a, x, y] = b.dataset.act.split(':');
    switch (a) {
      case 'back': return this.back();
      case 'open':
        if (x === 'arcade' && this.snake?.over) this.newSnake();
        if (x === 'hack' && this.hack && this.hack.state !== 'play') this.hack = null;
        return this.go(x);
      case 'chat': return this.go('chat', x);
      case 'card': return this.go('card', x);
      case 'choose': return this.choose(+x);
      case 'call': this.call = { who: x, t: 0, up: false, line: this.callLine(x) }; this.audio.play('phone'); return this.go('call');
      case 'hang': this.call = null; return this.go('contacts');
      case 'wpclear': this.waypoint = null; this.save(); return this.render();
      case 'mz': {
        if (x === 'me') this.mapPan = null; else this.zoomMap(x === 'in' ? 1.5 : 1 / 1.5);
        const cv = document.getElementById('phMap'); if (cv) this.drawCity(cv);
        return;
      }
      case 'ov': return this.rideOV(+x);
      case 'taxi': {
        if (x === 'cancel') { const b = this.taxi?.boss; this.taxi = null; if (b) this.chaufCool = 0; else this.post('taxi', 'Rit geannuleerd.'); return this.render(); }
        if (x === 'list') { this.sel = null; return this.render(); }
        const d = this.destinations().find(z => z.key === y);
        if (x === 'to') { this.app = 'taxi'; this.sel = { dest: y }; this.audio.play('tap'); return this.render(); }
        if (d && x === 'order') return this.orderTaxi(d);
        if (d && x === 'boss') return this.orderTaxi(d, true);
        if (d && x === 'skip') return this.skipTaxi(d);
        return;
      }
      case 'hack': return this.startHack(x);
      case 'hk': return this.hack?.state === 'play' && this.hackKey(+x);
      case 'cx': return x === 'sell' ? this.sellCoin() : this.buyCoin(x === 'all' ? this.economy.cash : +x);
      case 'snake': return this.newSnake();
      case 'pref': this.prefs[x] = !this.prefs[x]; this.save(); this.audio.play('tap'); return this.render();
      case 'wall': this.prefs.wall = x; this.save(); this.audio.play('tap'); return this.render();
    }
  }

  // ---------- save ----------
  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ loyalty: this.loyalty, mi: this.mi, threads: this.threads, unread: this.unread, prefs: this.prefs,
        coin: { price: this.coin.price, units: this.coin.units, spent: this.coin.spent }, hi: this.hi, waypoint: this.waypoint, mamaN: this.mamaN, threatened: !!this.threatened, found: [...this.found] }));
    } catch (_) {}
  }
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!s) return;
      Object.assign(this, { loyalty: s.loyalty || 0, mi: s.mi || 0, hi: s.hi || 0, waypoint: s.waypoint || null, mamaN: s.mamaN || 0, threatened: !!s.threatened });
      if (s.found) this.found = new Set(['hide', ...s.found]);
      if (s.threads) for (const k in this.threads) this.threads[k] = s.threads[k] || [];
      if (s.unread) for (const k in this.unread) this.unread[k] = s.unread[k] || 0;
      Object.assign(this.prefs, s.prefs || {}); Object.assign(this.coin, s.coin || {});
      if (this.mamaN) this.mamaN = Math.max(this.mamaN, 1);
    } catch (_) {}
  }
}
export const PHONE_KEY = SAVE_KEY;
