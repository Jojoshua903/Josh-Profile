// All sound is synthesised with the Web Audio API: no audio files needed.
// Spatial effects (grinder, bells, portofoons) use PannerNodes positioned in the world.

// on foot (earbuds) only the 'walk' stations; in a car the whole dial. Every station has a DJ
// (name shown with the subtitle), a jingle (three notes and the station name) when you tune in and
// every 64 bars, and now and then a line: their own, or one about what is going on in town
// (rush hour, the night, a clip of you that went online: main.js supplies those, newsLine)
const STATIONS = [
  { id: 'off', name: 'Oortjes uit', walk: true },
  { id: 'straat', name: 'Randstad Beats FM', fm: '88.2', icon: '🎤', bpm: 142, dj: 'Lil Asfalt', jingle: [61, 64, 68], lines: [
    'Randstad Beats. Alleen echte straatverhalen.',
    'Shout-out naar iedereen die vandaag niet gepakt is.',
    'Gas erop, de BOA\'s rijden toch maar zestig.',
    'Randstad Beats FM. Voor als je haast hebt.',
  ] },
  { id: 'lounge', name: 'Gouden Koets Lounge', fm: '94.8', icon: '🎷', bpm: 92, dj: 'Sophie de Wit', jingle: [74, 71, 67], pitch: .95, lines: [
    'Gouden Koets Lounge. Jazz voor in De Rijke Stad.',
    'Even onthaasten tussen de files door, met een glaasje bubbels. Niet achter het stuur natuurlijk.',
    'U luistert naar Gouden Koets Lounge. Stijlvol op weg.',
  ] },
  { id: 'gezellig', name: 'Polder Piraten & Hits', fm: '101.1', icon: '🏴‍☠️', walk: true, bpm: 124, dj: 'DJ Kees', jingle: [67, 72, 76], lines: [
    'Polder Piraten en Hits! Meezingen, allemaal!',
    'Een plaatje voor de buurtpreventie-app in Het Dorp.',
    'Gezellig hè, zo in de regen.',
    'Groetjes aan tante Ria, die luistert vast mee.',
  ] },
  { id: 'praat', name: 'Praatradio 24/7', fm: '99.9', icon: '🎙️', bpm: 60, dj: 'Jeroen & Fatima', djT: [10, 8], jingle: [72, 72, 79], lines: [
    'Praatradio. Vandaag in de studio: moeten er nog meer camera\'s in de stad? Bel ons.',
    'Een luisteraar belt: mijn accu is weer gestolen. Derde keer deze maand.',
    'De gemeente wil de BOA\'s laten fietsen. Wat vindt u?',
    'Nieuws: de prijs van een fietsaccu stijgt weer. Heler blij, burger boos.',
    'Discussie: is Evil Adam een zakenman of een boef? De lijnen zijn open.',
  ] },
  { id: 'polder', name: 'Polder FM', fm: '92.4', icon: '🌧️', walk: true, bpm: 90, dj: 'Henk', jingle: [57, 60, 64], lines: [
    'Polder FM. Het weer: regen. Morgen: ook regen.',
    'Polder FM. Files op de A10, zoals altijd.',
    'Tip van de dag: zet je fiets op twee sloten. Of drie.',
  ] },
  { id: 'dakpan', name: 'Dakpan Techno', fm: '106.6', icon: '🔊', bpm: 132, dj: 'MC Beuk', jingle: [69, 69, 81], lines: [
    'Dakpan Techno. Nonstop beuken tot de zon opkomt boven de A10.',
    'Je luistert naar Dakpan Techno. Gas erop.',
    'Wie heeft er nog een accuutje? Grapje. Of niet.',
  ] },
  { id: 'zuid', name: 'Zuid Reggae', fm: '97.0', icon: '🌴', bpm: 76, dj: 'Rasta Ruud', jingle: [67, 71, 74], lines: [
    'Zuid Reggae. Rustig aan, man. Niemand heeft haast in de regen.',
    'Zuid Reggae. Nonstop zon. Ook al regent het.',
    'Blijf relaxed, ook tijdens een achtervolging.',
  ] },
  { id: 'scanner', name: 'BOA-scanner', fm: '155.3', icon: '🚨', bpm: 60, dj: 'Meldkamer', djT: [8, 10], pitch: .8, lines: [
    'Meldkamer aan eenheid zeventien: verdachte op een fiets zonder licht.',
    'Eenheid twaalf: melding van een gestolen accu bij het station.',
    'Meldkamer: uitkijken naar een rode scooter met drie personen erop.',
    'Eenheid vier hier. We hebben koffie nodig. Over.',
    'Meldkamer: aanrijding bij de rotonde, iemand reed als een gek.',
  ] },
];
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.station = 0; this.step = 0; this.vol = .8; this.musicVol = 1; this.inCar = false; this.walkSt = 0; this.carSt = -1; this.djAt = 0; }
  setVolume(v) { this.vol = .8 * v; if (this.master && !this.muted && !this.quietOn) this.master.gain.setTargetAtTime(this.vol, this.ctx.currentTime, .05); }
  // during the intro only the song plays (an <audio> element, outside this mixer): all game sound off
  quiet(on) {
    this.quietOn = on;
    if (on) this.hush();
    if (this.master) this.master.gain.setTargetAtTime(on || this.muted ? 0 : this.vol, this.ctx.currentTime, on ? .02 : .6);
  }
  setMusic(v) { this.musicVol = v; if (this.music) this.music.gain.setTargetAtTime(.28 * v * (this.inCar ? 1.4 : 1), this.ctx.currentTime, .05); }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.gain.value = this.quietOn ? 0 : this.vol; this.master.connect(ctx.destination);
    this.sfx = this.bus(.9); this.music = this.bus(.28 * this.musicVol); this.amb = this.bus(.9);
    // 2 s of white noise, reused everywhere
    const buf = this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ambience beds
    this.beds = {
      rain: this.bed([['highpass', 900], ['lowpass', 7000]], .13),
      rumble: this.bed([['lowpass', 260]], .06),
      sea: this.bed([['lowpass', 520]], 0, .14),
      engine: this.bed([['lowpass', 140]], 0),
      wind: this.bed([['bandpass', 420]], 0),
      crowd: this.bed([['bandpass', 520], ['lowpass', 1500]], 0, .9),       // murmur: voices without words
      crowd2: this.bed([['bandpass', 1150], ['lowpass', 2400]], 0, 1.7),
      water: this.bed([['bandpass', 1600], ['highpass', 700]], 0, .45),     // the sluis: water through the gates
      street: this.bed([['bandpass', 620], ['lowpass', 1800]], 0, .55),     // people on the pavement around you
      music: this.pad(),
    };
    // echo for covered places (garage, tunnels): a generated impulse response on a send
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    this.echo = ctx.createGain(); this.echo.gain.value = 0;
    this.sfx.connect(this.verb); this.verb.connect(this.echo); this.echo.connect(this.master);
    this.evT = { announce: 8, bells: 3, metal: 2, birds: 1 };
    this.setAmbience({ rain: 1, rumble: 1 });
    this.timer = setInterval(() => this.schedule(), 25);
    this.nextTime = ctx.currentTime;
  }
  bus(v) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(this.master); return g; }
  bed(filters, vol, lfo = 0) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    let node = src;
    for (const [type, f] of filters) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; node.connect(b); node = b; }
    const g = ctx.createGain(); g.gain.value = vol;
    if (lfo) {                                         // swell (waves, voices) before the level control
      const sw = ctx.createGain(); sw.gain.value = .6;
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.value = lfo; og.gain.value = .4; o.connect(og); og.connect(sw.gain); o.start();
      node.connect(sw); node = sw;
    }
    node.connect(g); g.connect(this.amb);
    src.start();
    return { g, base: vol };
  }
  // muffled music through shop doors: a soft detuned chord behind a slowly moving lowpass
  pad() {
    const ctx = this.ctx, f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 4; g.gain.value = 0;
    for (const n of [50, 57, 62, 65, 69]) for (const det of [-6, 6]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = NOTE(n); o.detune.value = det; og.gain.value = .05;
      o.connect(og); og.connect(f); o.start();
    }
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = .11; lg.gain.value = 380; l.connect(lg); lg.connect(f.frequency); l.start();
    f.connect(g); g.connect(this.amb);
    return { g, base: 0 };
  }
  setAmbience(levels) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = { rain: .13, rumble: .06, sea: .16, engine: .35, wind: 0, crowd: .1, crowd2: .045, water: .05, music: .09 };
    for (const [k, bed] of Object.entries(this.beds)) {
      if (k === 'wind' || k === 'street') continue;
      bed.g.gain.cancelScheduledValues(t);
      bed.g.gain.setTargetAtTime((levels[k] || 0) * base[k], t, .6);
    }
  }
  setEcho(v) { if (this.ctx) this.echo.gain.setTargetAtTime(v * .7, this.ctx.currentTime, .3); }

  // one-off ambience events per place: station announcements, bike bells, metal clanks, birds
  events(dt, pos, lv, station) {
    if (!this.ctx || this.muted) return;
    const e = this.evT, around = (r0, r1) => { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0); return [pos.x + Math.cos(a) * r, pos.z + Math.sin(a) * r]; };
    if (lv.announce > .1 && (e.announce -= dt) < 0) { e.announce = 28 + Math.random() * 25; this.play('chime', station.x, station.z); setTimeout(() => this.play('voice', station.x, station.z), 1300); }
    if (lv.bells > .1 && (e.bells -= dt * lv.bells) < 0) { e.bells = 4 + Math.random() * 7; this.play('bell', ...around(8, 30)); }
    if (lv.metal > .1 && (e.metal -= dt * lv.metal) < 0) { e.metal = 2.5 + Math.random() * 6; this.play('clank', ...around(10, 40)); }
    if (lv.birds > .1 && (e.birds -= dt * lv.birds) < 0) { e.birds = .6 + Math.random() * 2.5; this.play('bird', ...around(4, 20)); }
  }
  wind(speed) {            // riding wind grows with speed
    if (!this.ctx) return;
    this.beds.wind.g.gain.setTargetAtTime(Math.min(.25, (speed / 14) ** 2 * .25), this.ctx.currentTime, .2);
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.hush();
    if (this.master) this.master.gain.setTargetAtTime(this.muted || this.quietOn ? 0 : this.vol, this.ctx.currentTime, .05);
    return this.muted;
  }

  // ---------- spatial listener ----------
  listen(cam) {
    if (!this.ctx) return;
    const L = this.ctx.listener, p = cam.position, f = this._f || (this._f = { x: 0, y: 0, z: -1 });
    const e = cam.matrixWorld.elements;
    f.x = -e[8]; f.y = -e[9]; f.z = -e[10];
    if (L.positionX) {
      L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
      L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z;
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }
  out(x, z) {
    if (x === undefined) return this.sfx;
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 5; p.rolloffFactor = 1.3; p.maxDistance = 120;
    if (p.positionX) { p.positionX.value = x; p.positionY.value = 1; p.positionZ.value = z; } else p.setPosition(x, 1, z);
    p.connect(this.sfx);
    return p;
  }

  // ---------- building blocks ----------
  tone(dest, type, f0, f1, t0, dur, vol, attack = .005) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + .05);
    return o;
  }
  hiss(dest, type, freq, q, t0, dur, vol) {
    const ctx = this.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + .05);
  }

  // ---------- sound effects ----------
  play(name, x, z) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, o = this.out(x, z);
    switch (name) {
      case 'bell':
        for (const k of [0, .16]) { this.tone(o, 'sine', 3520, 3480, t + k, .5, .22); this.tone(o, 'sine', 5280, 5250, t + k, .3, .08); }
        break;
      case 'glass':    // a windscreen giving way: a crunch and tinkling splinters
        this.hiss(o, 'highpass', 3500, .8, t, .25, .5);
        for (let i = 0; i < 7; i++) { const f = 3000 + Math.random() * 4000; this.tone(o, 'sine', f, f * .97, t + .03 + Math.random() * .35, .12, .05); }
        break;
      case 'fire':     // whoomp: it catches fire
        this.hiss(o, 'lowpass', 700, .7, t, 1.2, .5);
        this.tone(o, 'sine', 90, 40, t, .6, .4);
        break;
      case 'boom':     // the explosion: a deep thump, a long rumble and debris
        this.tone(o, 'sine', 120, 28, t, 1.4, 1);
        this.hiss(o, 'lowpass', 900, .6, t, 2.4, .9);
        this.hiss(o, 'bandpass', 2200, .7, t + .05, .5, .4);
        for (let i = 0; i < 5; i++) this.hiss(o, 'bandpass', 900 + Math.random() * 1500, 2, t + .3 + Math.random() * .9, .1, .2);
        break;
      case 'cut':      // angle grinder bite
        this.hiss(o, 'bandpass', 2600, 2.5, t, .35, .5);
        this.tone(o, 'sawtooth', 190, 160, t, .35, .12);
        break;
      case 'miss':     // metal-on-metal clang
        this.tone(o, 'square', 420, 400, t, .45, .16); this.tone(o, 'square', 637, 610, t, .35, .1);
        this.hiss(o, 'highpass', 3000, .7, t, .2, .35);
        break;
      case 'unlock':
        this.hiss(o, 'highpass', 3500, .7, t, .08, .5); this.tone(o, 'sine', 1400, 500, t + .02, .15, .2);
        break;
      case 'strip':    // click + zip
        this.hiss(o, 'highpass', 2000, .7, t, .04, .5); this.tone(o, 'sine', 280, 900, t + .05, .22, .15);
        break;
      case 'radio':    // portofoon squelch + beep
        this.hiss(o, 'bandpass', 1600, 1.5, t, .18, .45); this.tone(o, 'sine', 1750, 1750, t + .2, .08, .15);
        this.hiss(o, 'bandpass', 1300, 1.5, t + .32, .25, .3);
        break;
      case 'whistle': {
        const w = this.tone(o, 'sine', 2900, 2850, t, .7, .22, .02);
        const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
        l.frequency.value = 28; lg.gain.value = 160; l.connect(lg); lg.connect(w.frequency); l.start(t); l.stop(t + .75);
        break;
      }
      case 'cash':
        for (let i = 0; i < 6; i++) this.tone(o, 'sine', 2200 + Math.random() * 2400, 2000, t + i * .045, .25, .1);
        break;
      case 'buy':
        this.tone(o, 'triangle', NOTE(76), NOTE(76), t, .25, .2); this.tone(o, 'triangle', NOTE(83), NOTE(83), t + .12, .4, .2);
        break;
      case 'busted':
        [55, 51, 46].forEach((n, i) => this.tone(o, 'square', NOTE(n), NOTE(n), t + i * .22, .4, .14));
        break;
      case 'shot':     // sharp crack + low thump + street echo
        this.hiss(o, 'highpass', 1200, .5, t, .12, 1.4);
        this.tone(o, 'sine', 160, 40, t, .25, .9);
        this.hiss(o, 'lowpass', 900, .5, t + .08, .5, .35);
        this.hiss(o, 'bandpass', 700, .8, t + .25, .6, .12);
        break;
      case 'stab':     // quick whoosh
        this.hiss(o, 'bandpass', 1800, 1.2, t, .16, .35);
        break;
      case 'skid':     // tyres squealing: a high, wavering screech
        this.hiss(o, 'bandpass', 2300, 9, t, .45, .22); this.tone(o, 'triangle', 1180, 1050, t, .45, .05);
        break;
      case 'thud':
        this.tone(o, 'sine', 120, 50, t, .3, .5); this.hiss(o, 'lowpass', 400, .7, t, .2, .4);
        break;
      case 'phone':    // dialing tones
        [0, .18, .36, .54].forEach((k, i) => this.tone(o, 'sine', [941, 1209, 852, 1336][i], [941, 1209, 852, 1336][i], t + k, .12, .12));
        break;
      case 'click':
        this.hiss(o, 'highpass', 4000, .7, t, .03, .4);
        break;
      case 'ring':     // burner ringtone: three rising two-note chirps
        for (const k of [0, .32, .64]) { this.tone(o, 'square', 1175, 1175, t + k, .11, .05); this.tone(o, 'square', 1568, 1568, t + k + .12, .13, .05); }
        break;
      case 'msg':      // short double ping
        this.tone(o, 'sine', 1320, 1320, t, .07, .09); this.tone(o, 'sine', 1980, 1980, t + .09, .1, .07);
        break;
      case 'buzz':     // vibration on the table
        this.tone(o, 'sawtooth', 62, 58, t, .32, .08); this.tone(o, 'sawtooth', 62, 58, t + .42, .32, .08);
        break;
      case 'horn':     // a car horn on the motorway: two detuned square tones
        this.tone(o, 'square', 415, 410, t, .55, .09, .02); this.tone(o, 'square', 523, 518, t, .55, .07, .02);
        break;
      case 'tap':
        this.tone(o, 'sine', 600, 420, t, .035, .05);
        break;
      case 'toast':
        this.tone(o, 'sine', 880, 880, t, .08, .05);
        break;
      case 'alarm':    // shop alarm: two-tone siren for a few seconds
        for (let i = 0; i < 8; i++) this.tone(o, 'square', i % 2 ? 960 : 720, i % 2 ? 960 : 720, t + i * .38, .36, .12);
        break;
      case 'chime':    // the NS station chime: three falling notes
        [[79, 0], [76, .42], [72, .84]].forEach(([n, k]) => { this.tone(o, 'sine', NOTE(n), NOTE(n), t + k, 1.1, .2); this.tone(o, 'sine', NOTE(n + 12), NOTE(n + 12), t + k, .5, .04); });
        break;
      case 'voice':    // a garbled announcement: syllables of filtered noise
        for (let i = 0; i < 16; i++) this.hiss(o, 'bandpass', 500 + Math.random() * 900, 4, t + i * .17 + Math.random() * .04, .13, .25);
        break;
      case 'clank':    // metal on metal somewhere on the yard
        this.tone(o, 'square', 180 + Math.random() * 120, 150, t, .5, .07); this.tone(o, 'triangle', 1100 + Math.random() * 700, 900, t, .8, .06);
        this.hiss(o, 'highpass', 2500, .8, t, .15, .25);
        break;
      case 'bird': {   // a short chirp
        const f = 2800 + Math.random() * 1800;
        for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) this.tone(o, 'sine', f, f * 1.25, t + i * .11, .08, .05);
        break;
      }
      case 'scooter': {   // a brommer buzzing past somewhere: two-stroke whine that swells and fades
        const g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(), w = this.ctx.createOscillator(), v = this.ctx.createOscillator(), vg = this.ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.2;
        w.type = 'sawtooth'; w.frequency.setValueAtTime(95, t); w.frequency.linearRampToValueAtTime(150, t + 1.4); w.frequency.linearRampToValueAtTime(120, t + 3);
        v.frequency.value = 13; vg.gain.value = 9; v.connect(vg); vg.connect(w.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + 1.3); g.gain.exponentialRampToValueAtTime(.001, t + 3.2);
        w.connect(f); f.connect(g); g.connect(o); w.start(t); v.start(t); w.stop(t + 3.3); v.stop(t + 3.3);
        break;
      }
      case 'dog':      // two barks from a back garden
        for (const k of [0, .32]) { this.tone(o, 'square', 520, 260, t + k, .14, .07); this.hiss(o, 'bandpass', 700, 2, t + k, .12, .2); }
        break;
    }
  }

  // ---------- people talking ----------
  // Babble: syllables of a buzzing voice through two vowel formants, with a speaking melody.
  // You hear that people talk and where they stand, not what they say. pitch ~0.7 (deep) .. 1.6 (high).
  babble(x, z, pitch = 1, n = 0, laugh = false) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, out = this.out(x, z), t0 = ctx.currentTime + .02;
    const VOW = [[800, 1200], [500, 1900], [320, 2300], [520, 900], [340, 800], [650, 1700]];
    n = n || 5 + Math.floor(Math.random() * 9);
    let t = t0, f0 = 118 * pitch;
    for (let i = 0; i < n; i++) {
      const dur = laugh ? .11 : .08 + Math.random() * .13, [f1, f2] = laugh ? [750, 1250] : VOW[Math.floor(Math.random() * VOW.length)];
      const o = ctx.createOscillator(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth';
      const start = f0 * (laugh ? 1.5 - i * .03 : 1 + (Math.random() - .5) * .25), end = start * (i === n - 1 ? .82 : 1 + (Math.random() - .5) * .12);
      o.frequency.setValueAtTime(start, t); o.frequency.linearRampToValueAtTime(end, t + dur);
      a.type = b.type = 'bandpass'; a.frequency.value = f1 * (.9 + pitch * .1); b.frequency.value = f2 * (.9 + pitch * .1); a.Q.value = 6; b.Q.value = 8;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .02); g.gain.linearRampToValueAtTime(.0001, t + dur);
      o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + .02);
      t += dur + (laugh ? .03 : Math.random() < .2 ? .16 : .025);
    }
  }
  // Real words: the browser's own Dutch voice (if the computer has one). Quieter further away.
  say(text, { pitch = 1, rate = 1, vol = 1, voice = 0, urgent = false } = {}) {
    const S = window.speechSynthesis;
    if (!S || this.muted || this.quietOn || !this.ctx || vol < .05 || this.voices === false) return false;
    if (!this.nlVoices) {
      const load = () => { this.nlVoices = S.getVoices().filter(v => /^nl/i.test(v.lang)); };
      load(); S.addEventListener?.('voiceschanged', load);
    }
    if (!this.nlVoices.length) return false;                // no Dutch voice: the babble does the talking
    if (S.speaking) { if (!urgent) return false; S.cancel(); }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this.nlVoices[voice % this.nlVoices.length]; u.lang = u.voice.lang;
    u.pitch = Math.max(.1, Math.min(2, pitch)); u.rate = rate; u.volume = Math.min(1, vol * this.vol / .8);
    S.speak(u);
    return true;
  }
  hush() { window.speechSynthesis?.cancel(); }
  // street murmur: grows with the number of people around you
  street(level) {
    if (!this.ctx) return;
    this.beds.street.g.gain.setTargetAtTime(Math.min(1, level) * .075, this.ctx.currentTime, .8);
  }

  // ---------- radio: a tiny step sequencer ----------
  dial() { return STATIONS.map((s, i) => i).filter(i => this.inCar || STATIONS[i].walk); }
  nextStation(dir = 1) {
    const l = this.dial(), k = Math.max(0, l.indexOf(this.station));
    this.tune(l[(k + dir + l.length) % l.length]);
    return this.info();
  }
  tune(i) {
    this.station = i;
    if (this.inCar) this.carSt = i; else this.walkSt = i;
    this.step = 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.nextTime = now + .3;
    this.djAt = now + 6 + Math.random() * 8;
    this.pending = null;
    if (this.inCar) {
      this.hiss(this.music, 'bandpass', 2400, .5, now, .32, .3);   // static while the dial turns
      const s = STATIONS[i];
      clearTimeout(this.jingleT);                                  // only when you stay on it a moment
      this.jingleT = setTimeout(() => { if (this.station === i && this.inCar) this.jingle(s, this.ctx.currentTime + .05, true); }, 700);
      this.nextTime = now + 1.2;
    }
  }
  info() {
    const s = STATIONS[this.station];
    return {
      id: s.id, car: this.inCar,
      name: s.fm ? `${s.name} ${s.fm}` : (this.inCar ? 'Radio uit' : s.name),
      line: s.lines ? s.lines[Math.floor(Math.random() * s.lines.length)] : null,
      dial: this.dial().map(i => ({ icon: STATIONS[i].icon || '⏻', on: i === this.station })),
    };
  }
  // getting in a car switches to the car radio (a random station, like in GTA, unless you turned it
  // off last time); getting out puts your earbuds back on what you had
  carRadio(on) {
    if (on === this.inCar) return null;
    this.inCar = on;
    if (on) this.tune(this.carSt === 0 ? 0 : 1 + Math.floor(Math.random() * (STATIONS.length - 1)));
    else this.tune(this.walkSt);
    this.setMusic(this.musicVol);
    return this.info();
  }
  schedule() {
    const s = STATIONS[this.station];
    if (!this.ctx || s.id === 'off') return;
    const now = this.ctx.currentTime;
    if (this.inCar && s.lines && now > this.djAt) {                 // the DJ (or the meldkamer) talks
      const [a, b] = s.djT || [40, 45];
      this.djAt = now + a + Math.random() * b;
      if (s.id === 'scanner') this.hiss(this.music, 'bandpass', 1800, .8, now, .25, .25);
      // breaking news first (a clip of you), else now and then something about the town, else their own
      const news = this.pending || (Math.random() < .45 && this.newsLine?.(s.id));
      this.pending = null;
      this.talk(s, news || s.lines[Math.floor(Math.random() * s.lines.length)]);
    }
    const spb = 60 / s.bpm / 4;                        // one 16th note
    while (this.nextTime < this.ctx.currentTime + .12) {
      if (this.inCar && this.step > 0 && this.step % 1024 === 0) this.jingle(s, this.nextTime);   // every 64 bars
      this.beat(s.id, this.step, this.nextTime, spb);
      this.nextTime += spb; this.step++;
    }
  }
  // the DJ says it (Dutch browser voice) and it shows as a subtitle (main.js: hud.dj)
  talk(s, text) {
    this.say(text, { rate: 1.08, pitch: s.pitch || 1.05, vol: .9 });
    this.onDJ?.(s.dj || s.name, text);
  }
  // something big happened (a clip of you online, social.js): the DJ brings it in a moment
  breaking(text) {
    const s = STATIONS[this.station];
    if (!this.ctx || !this.inCar || !s.lines || s.id === 'scanner') return;
    this.pending = text; this.djAt = Math.min(this.djAt, this.ctx.currentTime + 2);
  }
  // the station jingle: three bright notes over a short swell, then the name
  jingle(s, t, name = false) {
    if (!s.jingle) return;
    const m = this.music;
    this.hiss(m, 'bandpass', 1200, .5, t, .6, .06);
    s.jingle.forEach((n, k) => { this.tone(m, 'triangle', NOTE(n), NOTE(n), t + k * .14, .5, .12); this.tone(m, 'sine', NOTE(n + 12), NOTE(n + 12), t + k * .14, .35, .05); });
    this.tone(m, 'sine', NOTE(s.jingle[0] - 12), NOTE(s.jingle[0] - 12), t, .9, .2, .05);
    if (name) setTimeout(() => { if (STATIONS[this.station] === s && this.inCar) this.say(`${s.name}. ${s.fm}.`, { rate: 1.12, pitch: 1.15, vol: .8 }); }, 650);
  }
  beat(id, step, t, spb) {
    const m = this.music, i = step % 16, bar = Math.floor(step / 16) % 4;
    if (id === 'polder') {                               // boom-bap in A minor
      const roots = [45, 41, 48, 43];                    // A F C G
      if ([0, 7, 10].includes(i)) this.tone(m, 'sine', 130, 42, t, .35, .9);
      if (i === 4 || i === 12) { this.hiss(m, 'bandpass', 1900, .9, t, .18, .5); this.tone(m, 'triangle', 190, 160, t, .12, .2); }
      if (i % 2 === 0) this.hiss(m, 'highpass', 8000, .7, t, i % 4 === 2 ? .09 : .04, .16);
      if ([0, 3, 7, 10, 14].includes(i)) this.tone(m, 'sine', NOTE(roots[bar] - 12 + (i === 14 ? 7 : 0)), NOTE(roots[bar] - 12), t, spb * 2.5, .45);
      if (i === 0) for (const k of [0, 3, 7]) this.tone(m, 'triangle', NOTE(roots[bar] + 12 + k + (k === 3 && bar > 1 ? 1 : 0)), NOTE(roots[bar] + 12 + k), t, spb * 14, .05, .3);
    } else if (id === 'gezellig') {                      // oompah, C major
      const roots = [48, 55, 55, 48];                    // C G G C
      const r = roots[bar];
      if (i % 8 === 0) this.tone(m, 'triangle', NOTE(r - 12 + (i === 8 ? 7 : 0)), NOTE(r - 12), t, spb * 3, .5);
      if (i % 8 === 4) for (const k of [0, 4, 7]) { this.tone(m, 'sawtooth', NOTE(r + k), NOTE(r + k), t, spb * 1.6, .035); this.tone(m, 'sawtooth', NOTE(r + k) * 1.006, NOTE(r + k), t, spb * 1.6, .03); }
      if (i % 2 === 0 && Math.random() < .55) {
        const scale = [0, 2, 4, 5, 7, 9, 11, 12], n = r + 12 + scale[Math.floor(Math.random() * scale.length)];
        this.tone(m, 'square', NOTE(n), NOTE(n), t, spb * 1.8, .04);
      }
    } else if (id === 'dakpan') {                        // techno: four on the floor and an acid bass line
      const acid = [0, 0, 12, 0, 3, 0, 15, 0, 0, 7, 0, 12, 0, 3, 10, 0], up = bar === 3 ? 5 : 0;
      if (i % 4 === 0) this.tone(m, 'sine', 150, 42, t, .3, .9);
      if (i % 4 === 2) this.hiss(m, 'highpass', 9000, .7, t, .08, .16);
      else this.hiss(m, 'highpass', 10000, .7, t, .03, .05);
      if ((i === 4 || i === 12) && bar > 0) this.hiss(m, 'bandpass', 1500, 1.2, t, .15, .35);
      if (acid[i] || i % 2 === 0) this.synth(m, 'sawtooth', NOTE(33 + acid[i] + up), t, spb * .9, .13, 300 + 2600 * (.5 + .5 * Math.sin(step / 20)), 12);
    } else if (id === 'straat') {                        // trap: sliding 808, a clap on 3, hi-hat rolls
      const roots = [37, 37, 40, 35], r = roots[bar];
      if ([0, 6, 10].includes(i)) this.tone(m, 'sine', NOTE(r + (i === 10 ? 12 : 0)), NOTE(r), t, spb * 5, .7, .01);
      if (i === 8) { this.hiss(m, 'bandpass', 1800, 1, t, .25, .45); this.tone(m, 'triangle', 230, 170, t, .1, .2); }
      if (i % 2 === 0 || (bar === 3 && i >= 12)) this.hiss(m, 'highpass', 8000, .7, t, .04, i % 4 === 0 ? .12 : .07);
      if (i % 4 === 0) { const n = r + 36 + [0, 3, 7, 10][(step / 4 + bar) % 4]; this.tone(m, 'sine', NOTE(n), NOTE(n), t, spb * 3, .06); this.tone(m, 'triangle', NOTE(n + 12), NOTE(n + 12), t, spb * 2, .025); }
    } else if (id === 'zuid') {                          // reggae one drop: kick + rim on 3, skank on the offbeat
      const roots = [43, 48, 50, 43], r = roots[bar];   // G C D G
      if (i === 8) { this.tone(m, 'sine', 120, 48, t, .35, .8); this.hiss(m, 'bandpass', 3200, 2, t, .06, .3); }
      if (i % 2 === 0) this.hiss(m, 'highpass', 8000, .7, t, .03, .05);
      if (i === 4 || i === 12) for (const k of [0, 4, 7]) this.synth(m, 'square', NOTE(r + 12 + k), t, spb * .7, .035, 2200, 1);
      if ([0, 3, 6, 10].includes(i)) { const n = r - 12 + [0, 0, 7, 5][[0, 3, 6, 10].indexOf(i)]; this.tone(m, 'sine', NOTE(n), NOTE(n), t, spb * 2.5, .5, .02); }
    } else if (id === 'lounge') {                        // lounge jazz: swung ride, walking bass, rhodes 7th chords (Dm7 G7 Cmaj7 A7)
      const roots = [50, 43, 48, 45], ch = [[0, 3, 7, 10], [0, 4, 7, 10], [0, 4, 7, 11], [0, 4, 7, 10]][bar], r = roots[bar];
      if ([0, 4, 7, 8, 12, 15].includes(i)) this.hiss(m, 'highpass', 7000, .6, t + (i % 4 === 3 ? spb * .3 : 0), i % 4 === 0 ? .25 : .12, i % 8 === 4 || i === 12 ? .07 : .045);
      if (i === 4 || i === 12) this.hiss(m, 'bandpass', 2600, .5, t, .18, .05);          // brushes
      if (i % 4 === 0) {                                                                   // walking bass: root, third, fifth, a step to the next root
        const k = i / 4, next = roots[(bar + 1) % 4], n = k === 3 ? next - 1 : r + ch[k] - 12;
        this.tone(m, 'sine', NOTE(n), NOTE(n), t, spb * 3.6, .42, .01); this.tone(m, 'triangle', NOTE(n + 12), NOTE(n + 12), t, spb * 1.5, .04, .01);
      }
      if (i === 0 || i === 10) for (const k of ch) { const n = r + 12 + k + (k === 0 ? 12 : 0); this.tone(m, 'sine', NOTE(n), NOTE(n), t, spb * (i ? 3 : 9), .045, .02); this.tone(m, 'triangle', NOTE(n) * 1.003, NOTE(n), t, spb * (i ? 2 : 6), .018, .02); }
      if (i % 4 === 2 && Math.random() < .35) { const n = r + 24 + ch[Math.floor(Math.random() * 4)]; this.tone(m, 'sine', NOTE(n), NOTE(n), t + spb * .3, spb * 4, .05, .004); }   // vibraphone
    } else if (id === 'praat') {                         // talk radio: only a soft bed under the voices
      if (i === 0 && bar % 2 === 0) for (const k of [0, 7, 12]) this.tone(m, 'sine', NOTE(48 + k), NOTE(48 + k), t, spb * 30, .02, .8);
    } else if (id === 'scanner') {                       // no music: a low hum and now and then a crackle
      if (i === 0) this.hiss(m, 'lowpass', 300, .5, t, spb * 16, .03);
      if (Math.random() < .04) this.hiss(m, 'bandpass', 1700 + Math.random() * 800, .8, t, .05 + Math.random() * .15, .12);
    }
  }
  // oscillator through a resonant lowpass whose cutoff falls during the note (the acid squelch)
  synth(dest, type, f, t0, dur, vol, cut, q) {
    const ctx = this.ctx, o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(cut, t0); b.frequency.exponentialRampToValueAtTime(Math.max(80, cut * .2), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(b); b.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + .05);
  }
}
