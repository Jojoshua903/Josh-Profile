// ===== Long music tracks =====
// Each song is written as sections (intro, A, B, C, breakdown, outro...) played in a set order, 2–3 minutes in total.
// The melody is composed from the chords when the game loads: a little motif per section that keeps coming back,
// but every time round it is varied a bit. After a full play-through the second version is played, then both again
// one step higher, so the music takes ages to repeat itself exactly.
(() => {
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const hashStr = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; };
  let white = null, whiteCtx = null;
  function noiseBuf(a) {
    if (white && whiteCtx === a) return white;
    const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    white = b; whiteCtx = a; return b;
  }
  // ----- sound makers -----
  function osc(a, d, t, type, f, dur, vol, att = 0.005, cut, det) {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(att + 0.02, dur));
    if (cut) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; o.connect(lp).connect(g); } else o.connect(g);
    g.connect(d); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function nz(a, d, t, type, f, dur, vol) {
    const s = a.createBufferSource(), n = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf(a); n.type = type; n.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(n).connect(g).connect(d); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function kick(a, d, t, vol) {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(d); o.start(t); o.stop(t + 0.25);
  }
  function tom(a, d, t, f, vol) { const o = osc(a, d, t, 'sine', f, 0.22, vol, 0.003); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.2); }
  const snare = (a, d, t, vol) => { nz(a, d, t, 'bandpass', 1900, 0.15, vol); osc(a, d, t, 'triangle', 190, 0.08, vol * 0.25); };
  const hat = (a, d, t, vol, open) => nz(a, d, t, 'highpass', 7500, open ? 0.14 : 0.035, vol);
  const clap = (a, d, t, vol) => [0, 0.012, 0.024].forEach(k => nz(a, d, t + k, 'bandpass', 1300, 0.09, vol));
  const crash = (a, d, t, vol) => nz(a, d, t, 'highpass', 5200, 1.1, vol);
  // lead voices
  const LEAD = {
    square: (a, d, t, f, dur, v) => osc(a, d, t, 'square', f, Math.min(dur, 0.5), v, 0.005, 3000),
    saw: (a, d, t, f, dur, v) => { osc(a, d, t, 'sawtooth', f, Math.min(dur, 0.6), v, 0.006, 2600); osc(a, d, t, 'square', f / 2, Math.min(dur, 0.6), v * 0.3, 0.006, 1200); },
    brass: (a, d, t, f, dur, v) => {
      const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain(), e = Math.min(dur, 0.7);
      o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass';
      lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2800, t + 0.05); lp.frequency.exponentialRampToValueAtTime(1100, t + e);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + e);
      o.connect(lp).connect(g).connect(d); o.start(t); o.stop(t + e + 0.05);
    },
    flute: (a, d, t, f, dur, v) => {
      const e = Math.min(dur, 1.6), o = osc(a, d, t, 'sine', f, e, v * 1.3, 0.06);
      const l = a.createOscillator(), lg2 = a.createGain(); l.frequency.value = 5.2; lg2.gain.setValueAtTime(0, t); lg2.gain.linearRampToValueAtTime(f * 0.007, t + 0.25);
      l.connect(lg2).connect(o.frequency); l.start(t); l.stop(t + e + 0.05);
      nz(a, d, t, 'bandpass', f * 2, Math.min(0.25, e), v * 0.35);
    },
    accordion: (a, d, t, f, dur, v) => { const e = Math.min(dur, 0.9); osc(a, d, t, 'sawtooth', f, e, v * 0.55, 0.025, 1700, -7); osc(a, d, t, 'sawtooth', f, e, v * 0.55, 0.025, 1700, 7); osc(a, d, t, 'square', f * 2, e, v * 0.12, 0.025, 2200); },
    bell: (a, d, t, f, dur, v) => [[1, 1], [2.76, 0.45], [5.4, 0.2]].forEach(([m, k]) => osc(a, d, t, 'sine', f * m, Math.max(0.5, Math.min(1.4, dur * 2)) / Math.sqrt(m), v * 1.2 * k, 0.003)),
    pluck: (a, d, t, f, dur, v) => { osc(a, d, t, 'triangle', f, 0.9, v * 1.3, 0.002, 2600); osc(a, d, t, 'sine', f * 2, 0.35, v * 0.5, 0.002); }
  };
  // rhythms for one bar of melody ('1' = a new note), per bar length (16 steps = 4/4, 12 steps = 3/4)
  const RH = {
    16: { calm: ['1000001000100000', '1000100000001000', '1000000010000000', '1010001000000000'],
      sync: ['1001001000101000', '0010100100100010', '1001000100101000', '1000100101001000'],
      busy: ['1010101010001000', '1000101010101010', '1011001010110000', '1010100010101000'] },
    12: { calm: ['100000100000', '100000000000', '100010001000', '100000101000'],
      sync: ['100100100000', '001000100010', '100100001000', '100010001000'],
      busy: ['101010100010', '100010101010', '101000101000', '100010001010'] }
  };

  function makeSong(S) {
    const steps = S.steps || 16, scale = S.scale, root = S.root;
    const deg = i => root + scale[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
    const triad = g => [deg(g), deg(g + 2), deg(g + 4)];
    // lay out every bar of the song
    const bars = [], occ = {};
    S.form.forEach((name, fi) => {
      const sec = S.sections[name]; occ[name] = (occ[name] || 0) + 1;
      sec.chords.forEach((g, i) => bars.push({ name, i, occ: occ[name], chord: triad(g), energy: sec.energy, rhythm: sec.rhythm || 'calm', lead: sec.lead !== false, voice: sec.voice || S.lead,
        first: i === 0, last: i === sec.chords.length - 1, fill: i === sec.chords.length - 1 && fi < S.form.length - 1 && sec.energy > 0 }));
    });
    const total = bars.length * steps;
    // compose the melody (two versions)
    const lo = root + 10, hi = root + 31, inRange = [];
    for (let m = lo; m <= hi; m++) if (scale.includes(((m - root) % 12 + 12) % 12)) inRange.push(m);
    const nearest = (list, x, R) => { let best = list[0], bd = 1e9; for (const m of list) { const dd = Math.abs(m - x) + R() * 0.5; if (dd < bd) { bd = dd; best = m; } } return best; };
    const motifs = {};
    Object.keys(S.sections).forEach(n => { const R = rng(hashStr(n) * 13 + S.seed); motifs[n] = [0, 1, 2].map(() => Math.floor(R() * 4)); });
    function compose(v) {
      const mel = new Array(total).fill(0), dur = new Array(total).fill(0);
      let prev = root + 19;
      bars.forEach((b, bi) => {
        if (!b.lead) return;
        const R = rng(S.seed * 101 + bi * 17 + v * 7919 + b.occ * 131 + 1);
        const pcs = b.chord.map(m => ((m - root) % 12 + 12) % 12), chordT = inRange.filter(m => pcs.includes(((m - root) % 12 + 12) % 12));
        const base = bi * steps;
        if (b.i % 4 === 2 && !b.last && R() < 0.6 && bi >= 2) { // answer phrase: the motif from two bars ago, moved to fit this chord
          const shift = b.chord[0] - bars[bi - 2].chord[0];
          for (let k = 0; k < steps; k++) { const m = mel[base - 2 * steps + k]; if (m) { mel[base + k] = nearest(inRange, m + shift, R); prev = mel[base + k]; } }
          return;
        }
        const rh = b.last ? '1' + '0'.repeat(steps - 1) : RH[steps][b.rhythm][motifs[b.name][b.i % 4 === 3 ? 2 : b.i % 2]];
        for (let k = 0; k < steps; k++) {
          if (rh[k] !== '1') continue;
          const strong = k % 4 === 0 || b.last;
          let target = prev + (R() < 0.5 ? -1 : 1) * (1 + Math.floor(R() * 3));
          if (prev > hi - 5) target -= 3; if (prev < lo + 5) target += 3;
          prev = mel[base + k] = nearest(strong && chordT.length ? chordT : inRange, target, R);
        }
      });
      for (let i = 0; i < total; i++) if (mel[i]) { let j = i + 1; const end = (Math.floor(i / steps) + 1) * steps; while (j < end && !mel[j]) j++; dur[i] = j - i; }
      return { mel, dur };
    }
    const versions = [compose(0), compose(1)];
    return {
      name: S.name, desc: S.desc, bpm: S.bpm, long: true,
      tick(a, d, t, s) {
        const spb = 60 / S.bpm / 4, loop = Math.floor(s / total), gs = s % total, bi = Math.floor(gs / steps), k = gs % steps, b = bars[bi];
        const tr = [0, 0, 2, 2][loop % 4], V = versions[loop % 2], E = b.energy, barT = spb * steps;
        const ch = b.chord.map(m => m + tr), bass = ch[0] - 12 > root - 1 ? ch[0] - 24 : ch[0] - 12;
        // melody (with an optional echo)
        const m = V.mel[gs];
        if (m) {
          const f = mtof(m + tr), len = V.dur[gs] * spb * 0.95, lv = LEAD[b.voice] || LEAD.square, vol = S.leadVol || 0.03;
          lv(a, d, t, f, len, vol);
          if (S.echo) lv(a, d, t + spb * 3, f, len, vol * 0.3);
        }
        // bass
        switch (S.bass) {
          case 'drone': if (k === 0) osc(a, d, t, 'sine', mtof(bass), barT * 0.98, 0.1, 0.2); if (k === steps / 2 && E > 0) LEAD.pluck(a, d, t, mtof(ch[2] - 12), 0.5, 0.03); break;
          case 'root8': if (k % 2 === 0) osc(a, d, t, 'sawtooth', mtof(k % 8 === 6 ? bass + 7 : bass), 0.18, 0.055, 0.004, 800); break;
          case 'walk': if (k % 4 === 0) osc(a, d, t, 'triangle', mtof([bass, bass + (ch[1] - ch[0]), bass + 7, bass + 5][k / 4]), spb * 3.6, 0.11, 0.01); break;
          case 'oompah3': if (k === 0) osc(a, d, t, 'sawtooth', mtof(bass), 0.32, 0.075, 0.01, 520); if (k === 6 && E > 1) osc(a, d, t, 'sawtooth', mtof(bass + 7), 0.2, 0.05, 0.01, 520); break;
          case 'octave': if (k % 2 === 0) osc(a, d, t, 'square', mtof(k % 4 === 0 ? bass : bass + 12), 0.12, 0.06, 0.004, 900); break;
          case 'gallop': if ([0, 2, 3].includes(k % 4)) osc(a, d, t, 'sawtooth', mtof(bass), 0.1, 0.055, 0.003, 700); break;
        }
        // chords
        switch (S.comp) {
          case 'pad': if (k === 0) ch.forEach(n => osc(a, d, t, 'sawtooth', mtof(n), barT * 0.95, E ? 0.011 : 0.008, 0.4, 1100)); break;
          case 'strum': if (k % 8 === 4) ch.forEach((n, j) => osc(a, d, t + j * 0.012, 'triangle', mtof(n), 0.25, 0.016)); break;
          case 'stab': if (k === 0 || (E > 1 && k === 10)) ch.forEach(n => osc(a, d, t, 'sawtooth', mtof(n), k ? 0.15 : 0.5, 0.015, 0.01, 1600)); break;
          case 'arp': if (k % 2 === 0) osc(a, d, t, 'triangle', mtof([ch[0], ch[1], ch[2], ch[1] + 12][(k / 2) % 4] + 12), 0.12, E ? 0.017 : 0.012); break;
          case 'oompah3': if (k === 4 || k === 8) ch.forEach(n => osc(a, d, t, 'square', mtof(n), 0.12, 0.011, 0.004, 1800)); break;
          case 'disco':
            if (k === 0) ch.forEach(n => osc(a, d, t, 'sawtooth', mtof(n + 12), barT * 0.9, 0.007, 0.3, 2200)); // strings
            if (k % 4 === 2) ch.forEach(n => osc(a, d, t, 'square', mtof(n), 0.06, 0.012, 0.002, 2400)); // guitar chops
            break;
        }
        // drums
        if (b.first && k === 0 && E > 0 && S.drums !== 'cave') crash(a, d, t, 0.09);
        if (b.fill && k >= steps - 6) { if (k % 2 === 0) tom(a, d, t, [220, 170, 130][(k - (steps - 6)) / 2], 0.16); return; }
        const R = Math.random();
        switch (S.drums) {
          case 'cave':
            if (k === 0) tom(a, d, t, 90, 0.22); if (k === 10 && E > 0) tom(a, d, t, 120, 0.14);
            if (E > 0 && k % 4 === 2) nz(a, d, t, 'highpass', 6000, 0.05, 0.03);
            if (E > 1 && k % 8 === 4) snare(a, d, t, 0.12);
            if (R < 0.035) { const o = osc(a, d, t, 'sine', 1800, 0.1, 0.02); o.frequency.exponentialRampToValueAtTime(2700, t + 0.08); } // water drips
            break;
          case 'waltz':
            if (k === 0 && E > 0) kick(a, d, t, 0.2);
            if ((k === 4 || k === 8) && E > 0) { hat(a, d, t, 0.05); nz(a, d, t, 'bandpass', 2600, 0.08, 0.05); }
            if (E > 1 && k % 2 === 1) hat(a, d, t, 0.02);
            break;
          case 'disco':
            if (k % 4 === 0) kick(a, d, t, 0.34);
            if (E > 0 && k % 8 === 4) clap(a, d, t, 0.15);
            if (E > 0 && k % 4 === 2) hat(a, d, t, 0.09, true); else if (k % 2 === 1) hat(a, d, t, 0.035);
            break;
          case 'rock':
            if (k % 8 === 0 || k === 14 || (E > 1 && k === 10)) kick(a, d, t, 0.38);
            if (k % 8 === 4) snare(a, d, t, E ? 0.26 : 0.14);
            if (k % 2 === 0) hat(a, d, t, E > 1 ? 0.06 : 0.04);
            break;
          case 'pop':
            if (k % 8 === 0 || k === 10) kick(a, d, t, 0.32);
            if (k % 8 === 4 && E > 0) snare(a, d, t, 0.22);
            if (k % 2 === 0) hat(a, d, t, 0.045); if (E > 1 && k % 4 === 3) hat(a, d, t, 0.03);
            break;
        }
      }
    };
  }
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], HARM = [0, 2, 3, 5, 7, 8, 11];
  const NEW = {
    marl: makeSong({ name: 'Echoes of the Marl', desc: 'Deep in the caves: flute echoes, drips and slow drums', bpm: 92, root: 57, scale: DORIAN, seed: 11,
      lead: 'flute', echo: true, bass: 'drone', comp: 'pad', drums: 'cave', leadVol: 0.028,
      sections: { intro: { chords: [0, 0, 6, 6], energy: 0, lead: false }, A: { chords: [0, 6, 5, 6, 0, 6, 3, 4], energy: 1 }, B: { chords: [3, 4, 0, 0, 3, 4, 6, 6], energy: 1, rhythm: 'sync' },
        C: { chords: [5, 3, 0, 4, 5, 3, 6, 4], energy: 2, rhythm: 'busy', voice: 'pluck' }, D: { chords: [0, 0, 3, 3], energy: 0, voice: 'bell' }, outro: { chords: [0, 6, 0, 0], energy: 0 } },
      form: ['intro', 'A', 'B', 'A', 'C', 'D', 'B', 'C', 'A', 'outro'] }),
    autumn: makeSong({ name: 'Autumn at the Helpoort', desc: 'A Limburg waltz: accordion, oompah and falling leaves', bpm: 150, steps: 12, root: 53, scale: MAJOR, seed: 23,
      lead: 'accordion', bass: 'oompah3', comp: 'oompah3', drums: 'waltz', leadVol: 0.032,
      sections: { intro: { chords: [0, 4, 0, 4], energy: 0, lead: false }, A: { chords: [0, 0, 3, 4, 4, 4, 0, 0, 0, 0, 3, 3, 4, 4, 0, 0], energy: 1 },
        B: { chords: [5, 5, 1, 1, 4, 4, 0, 0, 5, 5, 1, 1, 4, 4, 4, 4], energy: 1, rhythm: 'busy', voice: 'pluck' },
        C: { chords: [3, 3, 0, 0, 1, 1, 4, 4, 3, 3, 0, 5, 1, 4, 0, 0], energy: 2, rhythm: 'busy' }, outro: { chords: [0, 4, 0, 0], energy: 0 } },
      form: ['intro', 'A', 'B', 'A', 'C', 'B', 'A', 'outro'] }),
    disco: makeSong({ name: 'Penguin Disco', desc: 'Four on the floor, funky bass and shiny strings', bpm: 120, root: 50, scale: DORIAN, seed: 37,
      lead: 'brass', bass: 'octave', comp: 'disco', drums: 'disco', leadVol: 0.03,
      sections: { intro: { chords: [0, 0, 3, 3], energy: 1, lead: false }, A: { chords: [0, 3, 0, 3, 0, 3, 4, 4], energy: 1, rhythm: 'sync' }, B: { chords: [5, 6, 0, 0, 5, 6, 4, 4], energy: 2, rhythm: 'busy' },
        C: { chords: [0, 0, 0, 0, 3, 3, 4, 4], energy: 0, rhythm: 'sync', voice: 'bell' }, D: { chords: [3, 4, 5, 5, 3, 4, 0, 0], energy: 2, rhythm: 'sync', voice: 'square' }, outro: { chords: [0, 3, 0, 0], energy: 1 } },
      form: ['intro', 'A', 'B', 'A', 'C', 'D', 'B', 'A', 'outro'] }),
    showdown: makeSong({ name: 'Koefort Showdown', desc: 'The battle against the enemy of the MPC', bpm: 152, root: 48, scale: HARM, seed: 41,
      lead: 'saw', bass: 'gallop', comp: 'stab', drums: 'rock', leadVol: 0.028,
      sections: { intro: { chords: [0, 0, 5, 4], energy: 1, lead: false }, A: { chords: [0, 5, 3, 4, 0, 5, 6, 4], energy: 2, rhythm: 'busy' }, B: { chords: [5, 3, 0, 4, 5, 3, 4, 4], energy: 2, rhythm: 'sync', voice: 'brass' },
        C: { chords: [0, 0, 5, 5, 3, 3, 4, 4], energy: 1, voice: 'bell' }, D: { chords: [3, 4, 0, 5, 3, 4, 4, 4], energy: 2, rhythm: 'busy' }, outro: { chords: [0, 4, 0, 0], energy: 1 } },
      form: ['intro', 'A', 'B', 'C', 'A', 'D', 'B', 'C', 'D', 'A', 'outro'] }),
    adventure: makeSong({ name: 'Road to Koefort', desc: 'An upbeat adventure through Maastricht', bpm: 138, root: 55, scale: MAJOR, seed: 53,
      lead: 'square', bass: 'root8', comp: 'arp', drums: 'pop', leadVol: 0.026,
      sections: { intro: { chords: [0, 4, 5, 3], energy: 1, lead: false }, A: { chords: [0, 4, 5, 3, 0, 4, 3, 4], energy: 1 }, B: { chords: [3, 4, 2, 5, 3, 4, 1, 4], energy: 2, rhythm: 'sync', voice: 'brass' },
        C: { chords: [5, 3, 0, 4, 5, 3, 1, 4], energy: 2, rhythm: 'busy', voice: 'pluck' }, D: { chords: [0, 0, 3, 3, 5, 5, 4, 4], energy: 0, voice: 'bell' }, outro: { chords: [0, 4, 0, 0], energy: 1 } },
      form: ['intro', 'A', 'B', 'A', 'C', 'D', 'B', 'C', 'A', 'outro'] }),
    menu: makeSong({ name: 'MPC Theme', desc: 'The main menu song: a cheerful club tune', bpm: 116, root: 55, scale: MAJOR, seed: 67,
      lead: 'bell', bass: 'walk', comp: 'strum', drums: 'pop', leadVol: 0.028,
      sections: { intro: { chords: [0, 3, 4, 0], energy: 0, lead: false }, A: { chords: [0, 5, 3, 4, 0, 5, 1, 4], energy: 1 }, B: { chords: [3, 4, 5, 5, 3, 4, 1, 4], energy: 1, rhythm: 'sync', voice: 'pluck' },
        C: { chords: [5, 3, 0, 4, 5, 3, 4, 4], energy: 2, rhythm: 'busy', voice: 'square' }, D: { chords: [0, 0, 3, 3], energy: 0, voice: 'bell' }, outro: { chords: [0, 4, 0, 0], energy: 0 } },
      form: ['intro', 'A', 'B', 'A', 'C', 'D', 'B', 'A', 'outro'] })
  };
  Object.assign(Music.SONGS, NEW);
  const off = MUSIC_LIST.findIndex(m => m.id === 'off');
  MUSIC_LIST.splice(off, 0, ...Object.entries(NEW).map(([id, s]) => ({ id, name: s.name, desc: s.desc + ' (long track)' })));
  // stage themes: the new stages get their own, and stages that shared "MPC Brawl" get a long track
  Object.assign(STAGE_SONG, { caves: 'marl', helpoort: 'autumn', disco: 'disco', koefort: 'showdown', street: 'adventure' });
})();
// the song list got long: let it scroll, and keep the highlighted song in view
{
  const st = document.createElement('style');
  st.textContent = '#musicList{max-height:calc(100vh - 190px);overflow-y:auto;padding-right:4px}';
  document.head.appendChild(st);
  const base = renderMusic;
  renderMusic = function () { base(); const on = document.querySelector('#musicList .song.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
}
