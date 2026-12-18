import { POI_TYPES, poiAt } from './pois.js';
import { districtAt } from './world.js';

// The living city: clock, day/night, weather, cinema shows, the market crowd,
// hiding spots and the ambience of every place. Time comes from the phone clock
// (1 game minute = 2 s by day; at night the clock runs 5x faster, so a day lasts about 33 minutes).
const SHOWS = [13, 15.5, 18, 20.5, 23];        // film start times (hours)
const FILM = 1.75, ARRIVE = .4, OUT = .3;        // running time, arrival and exit windows (hours)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// busyness over the day (hour, 0..1): cars on the roads and people on the pavements
const CARS = [[0, .1], [5, .1], [6.5, .35], [7.5, 1], [9.5, 1], [10.3, .6], [16, .6], [16.6, 1], [19, 1], [20, .45], [22.5, .3], [23.3, .1], [24, .1]];
const WALK = [[0, .12], [5.5, .1], [7, .6], [8, .9], [9.5, .8], [16, .85], [17, 1], [19, .9], [21, .55], [23, .15], [24, .12]];
const curve = (k, h) => { for (let i = 1; i < k.length; i++) if (h <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + (vb - va) * (h - a) / (b - a); } return k[k.length - 1][1]; };

export class CityLife {
  constructor({ world, npcs, bikes, police, player, hud, audio, phone }) {
    Object.assign(this, { world, npcs, bikes, police, player, hud, audio, phone });
    this.setPois();
    this.rain = 1; this.rainTarget = 1; this.nextWeather = phone.clock + 150;
    this.zoneT = 0; this.crowdT = 0; this.place = null; this.lastPhase = null; this.told = {};
    this.night = 0; this.dusk = 0;
    // cinema bikes: present if a film is running when the game starts
    const ph = this.cinemaPhase();
    for (const b of bikes.pool('cinema')) bikes.setPresent(b, ph.name === 'film' || ph.name === 'out' ? true : Math.random() < .3);
  }

  // the landmarks of the map you are on (the low-poly city swaps in its own)
  setPois() {
    const pois = this.world.pois;
    this.byId = Object.fromEntries(pois.map(p => [p.id, p]));
    this.station = (pois.find(p => p.type === 'station') || {}).src || { x: 0, z: 0 };
  }

  get hour() { return (this.phone.clock / 60) % 24; }
  get timeText() { const m = Math.floor(this.phone.clock) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  get weatherText() { return this.rain > .65 ? 'regen' : this.rain > .2 ? 'motregen' : this.night > .5 ? 'helder' : 'bewolkt'; }
  get temp() { return Math.round(8 + (1 - this.night) * 4 - this.rain * 2); }

  // where in the programme is the cinema? arrive → film → out → (quiet)
  cinemaPhase() {
    const h = this.hour < 5 ? this.hour + 24 : this.hour;      // the late film runs past midnight
    for (const s of SHOWS) {
      const end = s + FILM;
      if (h >= s - ARRIVE && h < s) return { name: 'arrive', show: s, left: s - h };
      if (h >= s && h < end) return { name: 'film', show: s, left: end - h };
      if (h >= end && h < end + OUT) return { name: 'out', show: s, left: end + OUT - h };
    }
    const next = SHOWS.find(s => s - ARRIVE > h) ?? SHOWS[0] + 24;
    return { name: 'quiet', show: next, left: next - ARRIVE - h };
  }

  update(dt) {
    const p = this.player.position, h = this.hour;
    // ---------- day / night ----------
    this.night = h < 4.5 ? 1 : h < 6 ? 1 - smooth(4.5, 6, h) : h < 20.5 ? 0 : smooth(20.5, 22, h);
    this.dusk = Math.max(0, 1 - Math.abs(h - 21) / 1) + Math.max(0, 1 - Math.abs(h - 5.4) / .8) * .7;
    // ---------- weather: Dutch, so mostly rain ----------
    if (this.phone.clock > this.nextWeather) {
      this.rainTarget = [0, .35, .35, 1, 1, .7][Math.floor(Math.random() * 6)];
      this.nextWeather = this.phone.clock + 90 + Math.random() * 160;
    }
    this.rain += (this.rainTarget - this.rain) * Math.min(1, dt * .04);

    // ---------- people and visibility ----------
    // how busy it is follows the clock: rush hours 7:30–9:30 and 16:30–19:00, calm by day,
    // quiet in the evening and almost empty at night (main.js passes busy on to the traffic)
    this.busy = curve(CARS, h); this.walkers = curve(WALK, h);
    this.rushHour = (h >= 7.5 && h < 9.5) || (h >= 16.5 && h < 19);
    this.period = this.rushHour ? (h < 12 ? 'ochtendspits' : 'avondspits') : h >= 23 || h < 5.5 ? 'nacht' : h >= 19 ? 'avond' : h < 7.5 ? 'vroeg' : 'dag';
    this.npcs.activeFrac = this.walkers * (1 - .25 * this.rain);
    this.npcs.hour = h;
    this.npcs.night = this.night; this.npcs.rain = this.rain;           // what people talk about (npcs.chat)
    const lit = this.player.bike && this.player.bikeLight;
    const vis = 1 - this.night * (lit ? .15 : .42) - this.rain * .08;
    this.police.visMul = vis; this.npcs.visMul = vis;

    const poi = poiAt(this.world, p.x, p.z, p.y);
    const type = poi && POI_TYPES[poi.type];
    this.police.coolMul = type?.cool || 1;
    this.place = poi;

    // blend into a crowd: on foot, not doing anything, three people around you
    if ((this.crowdT -= dt) <= 0) {
      this.crowdT = .3;
      const was = this.player.inCrowd;
      this.player.inCrowd = !this.player.bike && this.player.speed < 3 && !this.player.aiming && this.npcs.countNear(p, 3.4) >= 3;
      if (this.player.inCrowd && !was && this.police.level > 0) this.hud.toast('Je gaat op in de menigte…');
    }

    this.cinema(dt, p);
    this.market(dt, p, h);
    this.shops(dt, p, h);
    this.fair(dt, p, h);
    this.clubLife(dt, p, h);
    this.zones(dt, p, poi, type);
  }

  cinema(dt, p) {
    const c = this.byId.cinema; if (!c) return;
    const ph = this.cinemaPhase(), near = Math.hypot(p.x - c.x, p.z - c.z);
    const key = ph.name + ph.show;
    if (key !== this.lastPhase) {
      const first = this.lastPhase === null;
      this.lastPhase = key;
      if (!first && ph.name === 'out') {
        // the film is over: a crowd pours out of the doors onto the plaza
        if (near < 160) this.npcs.gather(c, 16, 'loiter', [25, 55]);
        if (near < 100) this.hud.toast('🎬 De film is uit: drukte op het plein bij Cinema Rex');
      }
      if (!first && ph.name === 'arrive' && near < 100) this.hud.toast('🎬 Over een kwartier begint de film: verse fietsen bij Cinema Rex');
      this.outDone = false;
    }
    if (ph.name === 'arrive') {
      // visitors ride in and park: racks fill up, a few walk to the doors
      if (Math.random() < dt * 1.2) {
        const free = this.bikes.pool('cinema').filter(b => !b.present && Math.hypot(b.x - p.x, b.z - p.z) > 18);
        if (free.length) this.bikes.setPresent(free[Math.floor(Math.random() * free.length)], true);
      }
      if (near < 120 && Math.random() < dt * .5) this.npcs.gather(c, 1, 'enter');
    }
    if (ph.name === 'out' && ph.left < OUT * .5 && !this.outDone) {
      // owners ride home: half the bikes leave (never in front of you)
      this.outDone = true;
      for (const b of this.bikes.pool('cinema')) if (b.present && Math.random() < .55 && Math.hypot(b.x - p.x, b.z - p.z) > 25) this.bikes.setPresent(b, false);
    }
  }

  // daytime market: keep a crowd of shoppers around the stalls while you are nearby
  market(dt, p, h) {
    const m = this.byId.market; if (!m) return;
    const busy = h > 8 && h < 17.5 ? 1 - this.rain * .45 : 0;
    this.marketBusy = busy;
    if (Math.hypot(p.x - m.x, p.z - m.z) > 150 || Math.random() > dt * 2) return;
    if (this.npcs.crowdAt('market') < Math.round(12 * busy)) this.npcs.gather(m, 1, 'loiter', [35, 80]);
  }
  shops(dt, p, h) {
    const s = this.byId.shops; if (!s) return;
    const open = h > 9 && h < 21 ? 1 : 0;
    this.shopsOpen = open;
    if (!open || Math.hypot(p.x - s.x, p.z - s.z) > 120 || Math.random() > dt * 1.5) return;
    if (this.npcs.crowdAt('shops') < 5) this.npcs.gather(s, 1, 'loiter', [20, 45]);
    const w = this.byId.whs;
    if (w && Math.hypot(p.x - w.x, p.z - w.z) < 110 && this.npcs.crowdAt('whs') < 4) this.npcs.gather(w, 1, 'loiter', [25, 50]);
  }
  // the fair is open from late morning till 23:00, busiest in the evening
  fair(dt, p, h) {
    const f = this.byId.pretpark; if (!f) return;
    const busy = h > 11 && h < 23 ? (h > 17 ? 1 : .6) * (1 - this.rain * .5) : 0;
    this.fairBusy = busy;
    if (!busy || Math.hypot(p.x - f.x, p.z - f.z) > 140 || Math.random() > dt * 2) return;
    if (this.npcs.crowdAt('pretpark') < Math.round(10 * busy)) this.npcs.gather(f, 1, 'loiter', [30, 70]);
  }
  // Club Flamingo: always open; a few regulars by day, busiest after midnight
  clubLife(dt, p, h) {
    const c = this.byId.club; if (!c) return;
    this.clubOpen = true;
    const want = h < 5 ? 10 : h >= 20 ? 7 : 3;
    if (!this.clubOpen || Math.hypot(p.x - c.x, p.z - c.z) > 120 || Math.random() > dt * 2) return;
    if (this.npcs.crowdAt('club') < want) this.npcs.gather(c, 1, 'loiter', [40, 90]);
  }

  // ambience per district and place, echo under roofs, one-off events
  zones(dt, p, poi, type) {
    if ((this.zoneT -= dt) > 0) { this.audio.events(dt, p, this.levels || {}, this.station); return; }
    this.zoneT = .5;
    const d = districtAt(p.x, p.z), day = 1 - this.night;
    const lv = { rain: this.rain, rumble: 1 - this.night * .5 };
    const add = (k, v) => { lv[k] = Math.max(lv[k] || 0, v); };
    if (d === 'snelweg') { add('rumble', 1.8); add('wind', .7); }
    if (d === 'stad') { add('crowd', .5 * (.4 + day * .6)); add('bells', .3); }
    if (d === 'dorp') { add('crowd', .3 * (.35 + day * .65)); add('bells', .6); add('birds', .4); }
    if (d === 'villa') { add('birds', .8); add('wind', .3); }
    if (type) for (const [k, v] of Object.entries(type.amb)) add(k, v);
    if (poi?.type === 'market') add('crowd', .3 + this.marketBusy * .9);
    if (poi?.type === 'cinema' && this.cinemaPhase().name === 'out') add('crowd', 1.1);
    if (poi?.type === 'club') { lv.music = (lv.music || 0) * (this.clubOpen ? 1 : .05); lv.crowd = (lv.crowd || 0) * (this.clubOpen ? 1 : 0); }
    if (poi?.type === 'pretpark') { lv.music = (lv.music || 0) * (this.fairBusy ? 1 : .1); lv.crowd = (lv.crowd || 0) * (.2 + (this.fairBusy || 0)); }
    if (poi?.type === 'shops' || poi?.type === 'bikeshop' || poi?.type === 'shoes') lv.music = (lv.music || 0) * (this.shopsOpen ? 1 : .15);
    if (lv.birds) lv.birds *= day * (1 - this.rain * .6);
    if (lv.crowd) { lv.crowd = Math.min(1.2, lv.crowd * (1 - this.rain * .3)); lv.crowd2 = lv.crowd; }
    if (poi?.type === 'station' || Math.hypot(p.x - this.station.x, p.z - this.station.z) < 90) add('announce', 1);
    this.levels = lv;
    this.audio.setAmbience(lv);
    const roof = this.world.ceilingAt(p.x, p.z, p.y) < Infinity;
    this.audio.setEcho(Math.max(poi?.echo ?? type?.echo ?? 0, roof ? .45 : 0));
    this.audio.events(dt, p, lv, this.station);
  }

  // what the minimap and phone map show for every landmark
  markers() {
    return this.world.pois.filter(p => p.marker && POI_TYPES[p.type]).map(p => ({ x: p.x, z: p.z, color: POI_TYPES[p.type].color, glyph: POI_TYPES[p.type].icon, poi: true }));
  }
}
