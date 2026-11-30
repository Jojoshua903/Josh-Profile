
;// ==================== finalsmash.js ====================
// ===== Final Smash: turn it on at stage select. Break the Smash Ball, then press neutral special while glowing =====
const FS = { ball: null, next: 600, banner: null };
const fsEmoji = (c, e, s) => { c.font = s + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, 0, 0); };
const fsHold = f => { f.inv = Math.max(f.inv, 20); };
const fsHit = (o, f, h, dir) => { o.shielding = false; return hitDirect(o, f, h, dir || Math.sign(o.x - f.x) || f.facing); };
const FIN = { dmg: 14, kb: 11.5, growth: 0.17, ang: 45 };

// ----- the seven kinds of Final Smash; every fighter tunes one with their own look, size and speed -----
const FS_TYPES = {
  beam(f, d) { // charge up, then a huge beam that holds foes and launches them
    const x0 = f.x, y0 = f.y, dir = f.facing, W2 = d.w || 70, by = () => f.y - f.h * 0.55;
    const inBeam = o => (o.x - f.x) * dir > 0 && Math.abs(o.y - o.h / 2 - by()) < W2 / 2 + o.h / 2;
    return { dur: 100, update(f, t) {
      fsHold(f); f.vx = 0; if (!f.ground) { f.x = x0; f.y = y0; f.vy = 0; }
      if (t < 30) {
        if (t === 1) tone(200, 0.5, 'sawtooth', 0.05, 600);
        if (t % 2 === 0) { const a = Math.random() * 6.28; parts.push({ x: f.x + dir * 30 + Math.cos(a) * 60, y: by() + Math.sin(a) * 60, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 3, life: 18, max: 18, col: d.c2, size: 4, type: 'dot' }); }
        return;
      }
      if (t === 30) {
        sfx.boom(); shake = Math.max(shake, 14);
        const len = (dir > 0 ? STAGE.blast.r - f.x : f.x - STAGE.blast.l) + 100;
        fx(f, { life: 62, upd: follow(f, 26, -f.h * 0.55), drawFn(c, p) {
          c.scale(p.face, 1); const w = W2 * (0.85 + Math.sin(p.t * 0.8) * 0.15) * Math.min(1, p.life / 10);
          const g = c.createLinearGradient(0, -w / 2, 0, w / 2); g.addColorStop(0, d.c1); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, d.c1);
          c.globalAlpha = 0.9; c.fillStyle = g; c.fillRect(0, -w / 2, len, w);
          c.globalAlpha = 0.5; c.fillStyle = d.c2; c.fillRect(0, -w * 0.7, len, w * 0.2); c.fillRect(0, w * 0.5, len, w * 0.2);
          ell(c, 0, 0, w * 0.7, w * 0.7, '#ffffff');
          if (d.icon) { c.globalAlpha = 1; c.translate(Math.min(len, 120 + (p.t * 14) % 700), 0); if (p.face < 0) c.scale(-1, 1); fsEmoji(c, d.icon, w); }
        } });
      }
      if (t > 30 && t < 90 && t % 6 === 0) for (const o of foesOf(f)) if (inBeam(o)) { fsHit(o, f, { dmg: 2, kb: 2, growth: 0, ang: 10 }, dir); o.vx = dir * 1.5; }
      if (t === 90) for (const o of foesOf(f)) if (inBeam(o)) fsHit(o, f, Object.assign({}, FIN, { ang: 30 }), dir);
    } };
  },
  rain(f, d) { // things fall from the sky all over the stage; the last ones are big
    const n = d.n || 14, every = Math.floor(80 / n), s0 = d.s || 34;
    return { dur: 110, ctrl: true, update(f, t) {
      fsHold(f);
      if (t === 1) tone(700, 0.4, 'triangle', 0.05, 500);
      if (t < 10 || t >= 10 + n * every || (t - 10) % every) return;
      const k = (t - 10) / every, M = STAGE.main, o = nearestFoe(f), big = k >= n - 2, s = s0 * (big ? 1.6 : 1);
      const x = d.aim && o && k % 2 ? o.x + (Math.random() - 0.5) * 80 : M.x1 + 30 + Math.random() * (M.x2 - M.x1 - 60);
      fx(f, { x, y: M.y - 620, vy: 7 + Math.random() * 3, g: 0.22, life: 150, r: s * 0.5, pierce: true, fsKill: big, dmg: big ? 9 : 4, kb: big ? 9 : 5, growth: big ? 0.15 : 0.05, ang: 70, spin: Math.random() * 6,
        upd(p) { if (settle(p, s * 0.4) || p.y > M.y + 60) { p.life = 0; burst(p.x, p.y, d.c1, 8, 3, 3); } },
        drawFn(c, p) { c.rotate(p.t * 0.08 + p.spin); fsEmoji(c, d.icon, s); } });
      if (k % 3 === 0) tone(900 - k * 25, 0.08, 'triangle', 0.03);
    } };
  },
  summon(f, d) { // something giant crosses the stage (or a rocket shoots up from below)
    const M = STAGE.main, dir = f.facing, up = d.dir === 'up', s = d.s || 200, v = d.v || 16;
    return { dur: 120, update(f, t) {
      fsHold(f); f.vx *= 0.7;
      if (t === 1) { tone(140, 0.8, 'sawtooth', 0.05, 200); ring(f.x, f.y - f.h / 2, d.c1, 120); }
      if (t !== 16) return;
      shake = Math.max(shake, 10);
      const o = nearestFoe(f), x = up ? (o || f).x : dir > 0 ? M.x1 - 300 : M.x2 + 300, y = up ? M.y + 150 : M.y - s * 0.35;
      fx(f, { x, y, vx: up ? 0 : dir * v, vy: up ? -v : 0, life: 150, r: s * 0.42, pierce: true, fsKill: true, dmg: 22, kb: 11.5, growth: 0.17, ang: up ? 88 : 40,
        upd(p) { if (p.t % 2 === 0) parts.push({ x: p.x - (up ? 0 : dir * s * 0.4), y: p.y + (up ? s * 0.4 : 0), vx: 0, vy: 0, life: 20, max: 20, col: p.t % 4 ? d.c1 : d.c2, size: 8, type: 'dust' }); },
        drawFn(c, p) { if (up) c.rotate(-Math.PI / 4); else { if ((d.face === 'l' ? -1 : 1) !== dir) c.scale(-1, 1); c.rotate(Math.sin(p.t * 0.3) * 0.08); } fsEmoji(c, d.icon, s); } });
    } };
  },
  rush(f, d) { // dash back and forth across the stage hitting everyone, then a big finishing blow
    return { dur: 90, multi: 5, update(f, t) {
      fsHold(f);
      if (t < 12) { f.vx = 0; if (t === 1) tone(300, 0.4, 'square', 0.04, 500); return; }
      if (t < 70) {
        const M = STAGE.main; f.vx = f.facing * (d.v || 18);
        if (f.x < M.x1 + 30 && f.facing < 0 || f.x > M.x2 - 30 && f.facing > 0) f.facing = -f.facing;
        if (!f.ground) f.vy = Math.min(f.vy, 0);
        if (t % 2 === 0) parts.push({ x: f.x - f.facing * 20, y: f.y - Math.random() * f.h, vx: -f.facing * 4, vy: 0, life: 14, max: 14, col: t % 4 ? d.c1 : d.c2, size: 5, type: 'streak' });
        if (t % 10 === 0) noise(0.08, 0.06, 1500);
        return;
      }
      if (t === 70) {
        f.vx = 0; sfx.boom(); shake = Math.max(shake, 14); ring(f.x, f.y - f.h / 2, d.c2, 150); burst(f.x, f.y - f.h / 2, d.c1, 24, 7, 5);
        fx(f, { type: 'blast', x: f.x, y: f.y - f.h / 2, life: 6, r: 130, pierce: true, landed: true, dmg: 14, kb: 11.5, growth: 0.17, ang: 50 });
      }
    }, box: t => t >= 12 && t < 70 ? { ox: 10, oy: -f.h / 2, w: f.w + 70, h: f.h + 40, dmg: 3, kb: 2.5, growth: 0, ang: 30 } : null };
  },
  quake(f, d) { // five shockwaves bounce everyone near the floor; the last one launches
    const waves = [26, 40, 54, 68, 84];
    return { dur: 100, update(f, t) {
      fsHold(f); f.vx *= 0.6;
      if (t === 4) { f.vy = -12; f.ground = null; sfx.jump(); }
      const k = waves.indexOf(t); if (k < 0) return;
      const fin = k === waves.length - 1, M = STAGE.main;
      sfx.boom(); shake = Math.max(shake, fin ? 18 : 9);
      for (let x = M.x1 + 20; x < M.x2; x += 70) burst(x, M.y, k % 2 ? d.c1 : d.c2, 2, 4, 4);
      STAGE.plats.forEach(p => burst((p.x1 + p.x2) / 2, p.y, d.c1, 4, 3, 3));
      if (d.icon) for (let i = 0; i < 4; i++) fx(f, { x: M.x1 + Math.random() * (M.x2 - M.x1), y: M.y, vy: -8 - Math.random() * 5, g: 0.4, life: 40, drawFn(c) { fsEmoji(c, d.icon, 30); } });
      for (const o of foesOf(f)) {
        if (!fin && !(o.ground || o.y > M.y - 140)) continue;
        fsHit(o, f, fin ? Object.assign({}, FIN, { ang: 82 }) : { dmg: 5, kb: 4, growth: 0.02, ang: 88 });
      }
    } };
  },
  nova(f, d) { // pull everyone in, then a giant explosion
    const cols = d.cols === 'OWEN' && typeof OWEN_BANDS !== 'undefined' ? OWEN_BANDS : [d.c1, d.c2, '#ffffff'];
    return { dur: 80, update(f, t) {
      fsHold(f); f.vx = 0; if (!f.ground) f.vy = Math.min(f.vy, 0.5);
      const cy = f.y - f.h / 2;
      if (t < 46) {
        if (t === 1) tone(120, 0.9, 'sine', 0.06, 700);
        if (t % 6 === 0) ring(f.x, cy, cols[(t / 6) % cols.length], 160 - t * 2);
        for (const o of foesOf(f)) { const dx = f.x - o.x, dy = cy - (o.y - o.h / 2), dd = Math.hypot(dx, dy); if (dd < 520 && dd > 40) { o.x += dx / dd * 4.5; if (!o.ground) o.y += dy / dd * 3; } }
        return;
      }
      if (t !== 46) return;
      sfx.boom(); shake = 22; cols.forEach((col, i) => ring(f.x, cy, col, 120 + i * 40)); burst(f.x, cy, cols[0], 40, 9, 6);
      parts.push({ life: 10, max: 10, col: '#ffffff', type: 'flash' });
      foesOf(f).forEach(o => { o.shielding = false; });
      fx(f, { type: 'blast', x: f.x, y: cy, life: 8, r: 230, pierce: true, landed: true, dmg: 26, kb: 12, growth: 0.17, ang: 55 });
      fx(f, { x: f.x, y: cy, life: 30, drawFn(c, p) {
        cols.forEach((col, i) => { c.globalAlpha = p.life / 30 * 0.25; c.beginPath(); c.arc(0, 0, (230 - i * 25) * (1.25 - p.life / 40), 0, 6.283); c.fillStyle = col; c.fill(); });
        if (d.icon) { c.globalAlpha = p.life / 30; fsEmoji(c, d.icon, 90); }
      } });
    } };
  },
  trap(f, d) { // freeze every foe nearby inside something, damage them, then launch them all
    let caught = [];
    return { dur: 100, update(f, t) {
      fsHold(f); f.vx *= 0.6;
      if (t === 8) {
        tone(1400, 0.15, 'square', 0.05); noise(0.2, 0.1, 4000); parts.push({ life: 8, max: 8, col: '#ffffff', type: 'flash' });
        caught = foesOf(f).filter(o => o.inv <= 0 && Math.abs(o.x - f.x) < 700 && Math.abs(o.y - f.y) < 450);
        caught.forEach(o => {
          fsHit(o, f, { dmg: 4, kb: 0, growth: 0, ang: 90, stun: 90 });
          fx(f, { life: 85, tg: o, upd(p) { p.x = p.tg.x; p.y = p.tg.y - p.tg.h / 2; }, drawFn(c, p) { c.globalAlpha = Math.min(1, p.life / 10) * 0.9; c.rotate(Math.sin(p.t * 0.2) * 0.15); fsEmoji(c, d.icon, Math.max(60, p.tg.h * 1.3)); } });
        });
      }
      if (t > 20 && t < 80 && t % 12 === 0) caught.forEach(o => { if (o.dead) return; o.dmg = Math.min(999, o.dmg + 4); f.dealt += 4; o.shakeDmg = 10; o.stun = Math.max(o.stun, 20); o.vx = 0; burst(o.x, o.y - o.h / 2, d.c1, 8, 3, 4); sfx.hit(3); });
      if (t === 88) { sfx.boom(); shake = 16; caught.forEach(o => { if (!o.dead) { o.stun = 0; fsHit(o, f, Object.assign({}, FIN, { dmg: 12, ang: 50 })); } }); }
    } };
  }
};

// ----- every fighter's own Final Smash: [id, kind, name, description, colour 1, colour 2, emoji, tuning] -----
const FS_LIST = {};
[
  ['nono', 'rain', 'Royal Avalanche', 'The king calls down a storm of ice blocks on the whole stage', '#9be7ff', '#ffffff', '🧊', { aim: 1 }],
  ['minnie', 'summon', 'The Big Cheese', 'A giant wheel of cheese rolls across the stage and flattens everyone', '#ffd23f', '#e9b500', '🧀', { s: 190, v: 15 }],
  ['gale', 'beam', 'Game Over Laser', 'Plugs in the console and fires a giant pixel laser', '#4cc9f0', '#ff4d6d', '👾', { w: 80 }],
  ['owen', 'nova', 'Rainbow Supernova', 'Pulls everyone in, then bursts into a huge rainbow explosion', '#ff595e', '#ffca3a', '🌈', { cols: 'OWEN' }],
  ['seahorse', 'summon', 'Tidal Wave', 'A huge wave washes over the whole stage', '#4cc9f0', '#bde0fe', '🌊', { s: 230, v: 13 }],
  ['mickey', 'rain', "Sorcerer's Starfall", 'Magic stars rain down and home in on foes', '#ffd23f', '#7b5cff', '⭐', { aim: 1, n: 16, s: 30 }],
  ['sheppard', 'rush', 'Thousand Clones', 'Dashes back and forth like a hundred fluffy ninjas, then a final strike', '#b8b8c8', '#3a6fc4', '', { v: 19 }],
  ['travelpen', 'summon', 'Jumbo Jet', 'A full-size jet plane flies low over the stage', '#e3e7ec', '#86b9e0', '✈️', { s: 210, v: 20 }],
  ['cocodun', 'trap', 'Coconut Prison', 'Traps every foe inside a coconut, shakes them, then cracks them open', '#7a4a22', '#a6dc6e', '🥥'],
  ['bagheera', 'rush', 'Jungle Frenzy', 'A blur of panther pounces from one side of the stage to the other', '#1c2430', '#d6e05a', '', { v: 20 }],
  ['griella', 'quake', 'Moo-nquake', 'Stomps so hard the whole stage bounces, five times', '#9c6a3a', '#fbfbf7', '🥛'],
  ['holliedee', 'rush', 'Final Lap', 'Races around the stage like a car on the last lap', '#2a9d58', '#ffffff', '', { v: 22 }],
  ['owa', 'rain', 'Banana Monsoon', 'It rains bananas, and the last ones are huge', '#ffd23f', '#6a4a12', '🍌', { n: 16 }],
  ['waddles', 'beam', 'Espresso Geyser', 'A scalding beam of fresh coffee', '#6b3e1f', '#c47a1e', '☕', { w: 64 }],
  ['pato', 'quake', 'Mega Cannonball', 'Bellyflops onto the stage over and over, splashing everyone', '#7cc6e8', '#9fd8f5', '💦'],
  ['verano', 'nova', 'Summer Heatwave', 'Soaks up the sun, then lets out a scorching blast of heat', '#fb8500', '#ffb703', '🌞'],
  ['rosa', 'summon', 'Flamingo Flight', 'A giant flamingo swoops through the stage', '#ff8fab', '#ff6f91', '🦩', { s: 200, v: 17, face: 'l' }],
  ['platana', 'trap', 'Red Carpet', 'Paparazzi flashes freeze everyone in place for her photo shoot', '#ffd23f', '#ffffff', '📸'],
  ['mi', 'rain', 'Melon Meteor Shower', 'Watermelons fall from the sky and burst on impact', '#2f9e44', '#ef4b5c', '🍉', { s: 38 }],
  ['peanut', 'quake', 'Mega Tantrum', 'A tantrum so big the floor shakes again and again', '#7cc6f0', '#6b7783', '🥜'],
  ['ebidun', 'summon', 'Sushi Express', 'A giant piece of sushi slides across the whole stage', '#ff8c69', '#ffffff', '🍣', { s: 180, v: 15 }],
  ['sambammerham', 'rain', 'Sandwich Storm', 'Tomatoes, cheese and bread rain down on everyone', '#e63946', '#ffcc1a', '🍅', { n: 18, s: 28 }],
  ['pumpkindun', 'trap', "Jack-o'-Lantern Lockdown", 'Locks every foe inside a glowing pumpkin', '#f28a24', '#7a4a22', '🎃'],
  ['pisangdun', 'beam', 'Banana Blaster', 'A huge banana-yellow laser', '#ffe066', '#ff9f1c', '🍌', { w: 76 }],
  ['happyping', 'rain', 'Piñata Party', 'The biggest piñata ever bursts and candy falls everywhere', '#e63946', '#2a9d58', '🍬', { n: 20, s: 26 }],
  ['xping', 'summon', "Santa's Sleigh Run", "Santa's sleigh races right through the stage", '#d62839', '#f4c430', '🛷', { s: 170, v: 19 }],
  ['brocodun', 'quake', 'Broccoli Forest', 'A forest of broccoli bursts out of the floor', '#2e7d32', '#8bc34a', '🥦'],
  ['trexie', 'rush', 'Dino Rampage', 'Stomps back and forth across the stage, chomping everything', '#43a047', '#c62828', '', { v: 15 }],
  ['plattetys', 'summon', 'Plush Parade', 'A giant plush zebra gallops through', '#6a4c93', '#f2c14e', '🦓', { s: 190, v: 17, face: 'l' }],
  ['heyman', 'trap', 'Alien Abduction', 'The mothership beams up every foe for some "tests"', '#b8f25c', '#8e5cd9', '🛸'],
  ['artis', 'trap', 'Prime Time Special', 'Spotlights freeze every foe for a live show, then the big finale', '#f4b41a', '#e63946', '🎤'],
  ['cptdodo', 'rush', 'Supersonic Hero', 'Flies back and forth at supersonic speed', '#d62828', '#2a6fdb', '', { v: 23 }],
  ['simo', 'rush', 'Rat Race', "Scurries in and out between everyone's legs", '#9a9ca3', '#f06a8a', '', { v: 24 }],
  ['hope', 'beam', 'Dragon Fist', 'A golden dragon of air roars out of his fist', '#d62828', '#f4b41a', '🐉', { w: 90 }],
  ['pongo', 'rain', 'Golden Goal Barrage', 'A barrage of footballs aimed right at his foes', '#ff7f11', '#ffffff', '⚽', { aim: 1, n: 16 }],
  ['celeste', 'beam', 'Starlight Telescope', 'Focuses starlight through her telescope into a beam', '#23306b', '#f4b41a', '🌠', { w: 84 }],
  ['fonjum', 'nova', 'Encore!', 'The duo plays their loudest song ever: a blast of pure sound', '#9b5de5', '#f15bb5', '🎸'],
  ['leon', 'trap', 'Now You See Me', 'Vanishes into the background, then grabs every foe with his tongue', '#6ab04c', '#f0932b', '🦎'],
  ['slalie', 'nova', 'Big Brain Blast', 'Has the biggest idea ever, so big it explodes', '#ffd23f', '#fff3b0', '💡'],
  ['ben', 'rain', 'Pie Avalanche', 'Fresh pies fall from the sky', '#c8955c', '#ff8fab', '🥧', { n: 15, s: 36 }],
  ['koeguy', 'summon', 'Cow Stampede', 'A giant cow stampedes over the stage', '#1d2340', '#ffffff', '🐄', { s: 220, v: 16, face: 'l' }],
  ['eierwarmio', 'summon', 'Rocket Launch', 'A rocket blasts up from right under the nearest foe', '#e63946', '#ffd23f', '🚀', { s: 180, v: 18, dir: 'up' }],
  ['mac', 'rain', 'Burger Rain', 'Burgers pour down from the sky', '#e63946', '#ffd23f', '🍔', { n: 17 }],
  ['eerweer', 'quake', 'Tower Collapse', 'The whole tower comes crashing down, brick by brick', '#8a8f98', '#c8955c', '🧱']
].forEach(([id, type, name, desc, c1, c2, icon, o]) => { FS_LIST[id] = Object.assign({ type, name, desc, c1, c2, icon }, o); });
const fsOf = def => FS_LIST[def.id] || { type: 'nova', name: 'Final Burst', desc: 'Pulls everyone in, then explodes', c1: def.color, c2: def.accent };
const fsKey = f => f.brain ? 'CPU' : PAD.use[f.idx] ? 'B' : KEYS[f.idx].spc;
const fsHue = (k = 0) => `hsl(${(frame * 5 + k) % 360},95%,65%)`;

// ----- neutral special while glowing starts the Final Smash -----
function makeFinal(f) {
  const d = fsOf(f.def);
  FS.banner = { name: d.name, who: f.def.name, col: f.def.color, t: 120 };
  parts.push({ life: 12, max: 12, col: '#ffffff', type: 'flash' }); EMOTE_SND.jingle(1); rumble(f, 0.6, 250);
  return Object.assign({ ctrl: false }, FS_TYPES[d.type](f, d), { kind: 'spc', final: true, t: 0, hit: new Set() });
}
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    if (this.fsReady && inp && inp.spcP && !inp.u && !inp.d && scr === 'fight' && !this.dead && !this.act && !this.helpless && !this.grabbing && !this.grabbedBy &&
      !(this.hitstun > 0) && !(this.stun > 0) && !(this.lag > 0) && !(this.hold > 0)) {
      const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); if (dir) this.facing = dir;
      this.fsReady = false; this.shielding = false; this.act = makeFinal(this);
      inp = Object.assign({}, inp, { spcP: 0 });
    }
    return base.call(this, inp);
  };
}
{ // CPUs go for the Smash Ball and use their Final Smash when a foe is close
  const base = Bot.prototype.think;
  Bot.prototype.think = function (o) {
    const inp = base.call(this, o), f = this.f, b = FS.ball;
    if (f.fsReady && o && !o.dead && Math.abs(o.x - f.x) < 420 && Math.abs(o.y - f.y) < 220 && Math.random() < 0.06) Object.assign(inp, { spcP: 1, u: 0, d: 0 });
    else if (b && !f.fsReady && f.ground && !f.act && Math.abs(b.x - f.x) < 140 && b.y > f.y - f.h - 120 && Math.random() < 0.08)
      Object.assign(inp, { atkP: 1, u: b.y < f.y - f.h ? 1 : 0, l: b.x < f.x ? 1 : 0, r: b.x > f.x ? 1 : 0 });
    return inp;
  };
}

// ----- the Smash Ball: floats around; hit it 3 times (attacks or projectiles) to get your Final Smash -----
function fsUpdate() {
  if (FS.banner && --FS.banner.t <= 0) FS.banner = null;
  if (!game || scr !== 'fight' || game.count > 0 || game.over || !cfg.finalSmash) return;
  for (const f of game.fighters) if (f.fsReady && !f.dead && frame % 3 === 0)
    parts.push({ x: f.x + (Math.random() - 0.5) * f.w * 1.4, y: f.y - Math.random() * f.h, vx: 0, vy: -1.6, life: 18, max: 18, col: fsHue(), size: 3, type: 'dot' });
  const M = STAGE.main;
  if (!FS.ball) {
    if (game.fighters.some(f => f.fsReady || f.act && f.act.final) || --FS.next > 0) return;
    FS.ball = { x: STAGE.cx + (Math.random() - 0.5) * (M.x2 - M.x1) * 0.6, y: M.y - 300, vx: (Math.random() - 0.5) * 2, vy: 0, hp: 3, cd: 0, t: 0 };
    tone(1200, 0.2, 'triangle', 0.04, 400); return;
  }
  const b = FS.ball, R = 22;
  b.t++; if (b.cd > 0) b.cd--;
  b.vx += (Math.random() - 0.5) * 0.2; b.vy += (Math.random() - 0.5) * 0.2 + (M.y - 260 - b.y) * 0.0006;
  if (Math.hypot(b.vx, b.vy) > 2.2) { b.vx *= 0.95; b.vy *= 0.95; }
  b.x += b.vx; b.y += b.vy;
  if (b.x < M.x1 + 30) b.vx = Math.abs(b.vx); if (b.x > M.x2 - 30) b.vx = -Math.abs(b.vx);
  if (b.y < M.y - 460) b.vy = Math.abs(b.vy); if (b.y > M.y - 70) b.vy = -Math.abs(b.vy);
  if (b.t > 1500) { burst(b.x, b.y, '#ffffff', 12, 3, 4); FS.ball = null; FS.next = 900; return; } // it floats away
  if (b.cd > 0) return;
  const hitBy = f => {
    b.hp--; b.cd = 14; b.vx = (Math.sign(b.x - f.x) || f.facing) * 6; b.vy = -4;
    burst(b.x, b.y, '#ffd23f', 10, 4, 4); sfx.hit(6); rumble(f, 0.3, 80);
    fsGain(f, 20); // each hit adds a fifth; breaking the ball (3 hits) fills the whole meter
    if (b.hp > 0 && !f.fsReady) return;
    FS.ball = null; FS.next = 1500; fsGain(f, 100);
    ring(b.x, b.y, '#ffffff', 120); parts.push({ life: 8, max: 8, col: '#ffffff', type: 'flash' });
  };
  for (const f of game.fighters) {
    const a = f.act, bx = !f.dead && !f.fsReady && a && a.box ? a.box(a.t) : null;
    if (!bx || bx.grab) continue;
    const r = boxWorld(f, bx), nx = Math.max(r.x, Math.min(b.x, r.x + r.w)), ny = Math.max(r.y, Math.min(b.y, r.y + r.h));
    if (Math.hypot(b.x - nx, b.y - ny) < R) return hitBy(f);
  }
  for (const p of projs) {
    const f = p.owner;
    if (!f || !game.fighters.includes(f) || f.fsReady || !(p.r > 0) || !(p.dmg > 0) || p.life <= 0) continue;
    if (Math.hypot(p.x - b.x, p.y - b.y) < p.r + R) { if (!p.pierce) p.life = 0; return hitBy(f); }
  }
}
{ const base = step; step = function () { base(); try { fsUpdate(); } catch (e) { console.error(e); } }; }
{
  const base = startMatch;
  startMatch = function () { FS.ball = null; FS.banner = null; FS.cut = null; FS.next = 900 + Math.random() * 600; return base.apply(this, arguments); };
}

// ----- drawing: the ball, the rainbow glow, and the name banner -----
{
  const base = drawParts;
  drawParts = function () {
    base();
    const b = FS.ball; if (!b || !game) return;
    cx.save(); cx.translate(b.x, b.y + Math.sin(frame * 0.1) * 3);
    cx.globalAlpha = 0.35; ell(cx, 0, 0, 34, 34, fsHue()); cx.globalAlpha = 1; cx.rotate(frame * 0.03);
    const g = cx.createRadialGradient(-7, -7, 2, 0, 0, 24); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, fsHue()); g.addColorStop(1, fsHue(120));
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 22, 0, 6.283); cx.fill(); cx.strokeStyle = '#1d2340'; cx.lineWidth = 2.5; cx.stroke();
    cx.strokeStyle = '#ffffff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, 0, 12, 0, 6.283); cx.stroke();
    line(cx, -16, 4, 16, 4, '#ffffff', 3); line(cx, 3, -16, 3, 16, '#ffffff', 3);
    if (b.cd > 0) { cx.globalAlpha = b.cd / 14; ell(cx, 0, 0, 24, 24, '#ffffff'); }
    cx.restore();
  };
}
{
  const base = drawFighter;
  drawFighter = function (f) {
    const on = f.fsReady && !f.dead;
    if (on) { cx.save(); cx.globalAlpha = 0.35 + 0.15 * Math.sin(frame * 0.25); ell(cx, f.x, f.y - f.h / 2, f.w * 0.9 + 6, f.h * 0.7 + 6, fsHue()); cx.restore(); }
    base(f);
    if (!on) return;
    const s = 'FINAL SMASH: ' + fsKey(f);
    cx.save(); cx.font = 'bold 13px "Cooper Black", Georgia, serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#1d2340';
    cx.strokeText(s, f.x, f.y - f.h - 14); cx.fillStyle = fsHue(); cx.fillText(s, f.x, f.y - f.h - 14); cx.restore();
  };
}
{
  const base = drawCountdown;
  drawCountdown = function () {
    base();
    const B = FS.banner; if (!B) return;
    const y = H * 0.2;
    cx.save(); cx.globalAlpha = Math.max(0, Math.min(1, B.t / 20, (120 - B.t) / 8)); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillStyle = 'rgba(29,35,64,.75)'; cx.fillRect(0, y - 50, W, 100);
    cx.font = 'bold 18px Bahnschrift, sans-serif'; cx.fillStyle = '#f4b41a'; cx.fillText(B.who.toUpperCase() + ' · FINAL SMASH', W / 2, y - 22);
    cx.font = '44px "Cooper Black", Georgia, serif'; cx.lineWidth = 7; cx.strokeStyle = B.col; cx.strokeText(B.name, W / 2, y + 14);
    cx.fillStyle = '#ffffff'; cx.fillText(B.name, W / 2, y + 14);
    cx.restore();
  };
}

// ----- stage select: Final Smash On / Off (button, or press 3) -----
cfg.finalSmash = localStorage.getItem('mpc_fs') === '1';
function renderFsChips() {
  const box = $('fsChips'); box.innerHTML = '';
  [['On', true], ['Off', false]].forEach(([l, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (cfg.finalSmash === v ? ' sel' : ''); b.textContent = l;
    b.onclick = () => setFs(v); box.appendChild(b);
  });
}
function setFs(v) { cfg.finalSmash = v; try { localStorage.setItem('mpc_fs', v ? '1' : '0'); } catch (e) { } renderFsChips(); tone(v ? 880 : 440, 0.08, 'triangle', 0.04); }
{
  const bar = document.createElement('div'); bar.className = 'musicBar sticker';
  bar.innerHTML = '<span>Final Smash:</span> <span id="fsChips" style="display:flex;gap:6px"></span> <kbd>3</kbd>';
  $('btnMusic').closest('.musicBar').after(bar); renderFsChips();
  const tip = document.querySelector('#stages .stBottom .tip'); if (tip) tip.innerHTML += ' · <kbd>3</kbd> Final Smash';
  const how = document.querySelector('#howTo .tip'); if (how) how.innerHTML += ' With <b>Final Smash</b> on (stage select), break the Smash Ball and press neutral special while you glow.';
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'stages' && !musicOpen && code === 'Digit3' && !settingsOpen()) return setFs(!cfg.finalSmash);
    base(code);
  };
}

// ----- moves lists: a Final Smash tile in the pause Moves / All moves screens, and a line in the fighter stats -----
{
  const st = document.createElement('style');
  st.textContent = '.stile.final{grid-column:1/-1;background:linear-gradient(90deg,#ffe0ef,#fff1c9,#dff3ff)}.stile.final b{color:#c2185b}.stile.final p{-webkit-line-clamp:2}';
  document.head.appendChild(st);
  const base = specialMoves;
  specialMoves = function (f) {
    const list = base(f); if (f.def.id === 'random') return list;
    const d = fsOf(f.def), p = f.idx ? 1 : 0;
    return list.concat([['final', 'Final Smash · when glowing', `<kbd>${PAD.use[p] ? 'B' : KEYS[p].spc}</kbd>`, d.name, d.desc]]);
  };
  const sb = slotStatsHTML;
  slotStatsHTML = c => { const h = sb(c); return c.id === 'random' || isLocked(c) ? h : h + `<div class="smv"><b>Final</b>${fsOf(c).name}</div>`; };
}

// ----- the Final Smash meter: fills by dealing damage, taking damage, and hitting the Smash Ball -----
function fsGain(f, n) {
  if (!cfg.finalSmash || !f || f.dead || f.fsReady || (f.act && f.act.final) || !game || !game.fighters.includes(f)) return;
  f.fsMeter = Math.min(100, (f.fsMeter || 0) + n);
  if (f.fsMeter < 100) return;
  f.fsReady = true; EMOTE_SND.sparkle(1); ring(f.x, f.y - f.h / 2, '#ffffff', 90); rumble(f, 0.5, 200);
}
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    // a Final Smash can't be countered, absorbed or tanked: the target's move (counter, shell) and armour are cancelled first
    if (atk && atk.act && atk.act.final && t !== atk) { t.act = null; t.armor = 0; t.shielding = false; }
    const blocked = t.shielding, before = t.dmg, r = base(t, h, atk, dirX), dealt = t.dmg - before;
    if (!blocked && dealt > 0 && atk !== t) { fsGain(atk, dealt * 0.5); fsGain(t, dealt * 0.3); } // about half as fast as before
    return r;
  };
}
{ // not punishable: invincible the whole time, and for a second afterwards, with no landing lag or helpless fall
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    const fin = this.act && this.act.final ? this.act : null;
    if (fin) { this.inv = Math.max(this.inv, 20); this.lag = 0; this.hitstun = 0; this.stun = 0; }
    const r = base.call(this, inp);
    if (fin && this.act !== fin && !this.dead) {
      this.inv = Math.max(this.inv, 60); this.lag = 0; this.helpless = false; this.usedUp = false; this.usedSide = false;
      this.jumps = this.def.airJumps; this.cool = 0; this.fsMeter = 0;
      if (!this.ground) this.vy = Math.min(this.vy, 0);
    }
    return r;
  };
}
{ // used Final Smash: the meter starts again from zero; a lost stock keeps the meter
  const mk = makeFinal;
  makeFinal = function (f) { f.fsMeter = 0; return mk(f); };
}
// ----- a bigger player card at the top, with the Final Smash bar along its bottom edge -----
const HUD_W = 340, HUD_H = () => cfg.finalSmash ? 124 : 104;
drawHUD = function () {
  game.fighters.forEach((f, i) => {
    const x = i === 0 ? 24 : W - HUD_W - 24, y = 20;
    const ch = f.act && f.act.kind === 'charge' ? f.act.charge / 60 : -1;
    const key = [SC, Math.floor(f.dmg), f.stocks, cfg.stocks, f.hitstun > 0, f.shakeDmg > 0 ? frame : 0,
      ch < 0 ? -1 : ch >= 1 ? 'max' + (frame % 8 < 4) : Math.round(ch * 40), frame >> 2, f.skin, f.def.id, f.tag, !!f.brain,
      cfg.finalSmash, Math.floor(f.fsMeter || 0), !!f.fsReady, !!(f.act && f.act.final)].join('|');
    const hc = hudCache[i];
    if (!hc.cv) hc.cv = document.createElement('canvas');
    if (hc.key !== key) {
      hc.key = key;
      const cw = Math.ceil((HUD_W + 5 + HUD_PAD * 2) * SC), chh = Math.ceil((HUD_H() + 5 + HUD_PAD * 2) * SC);
      if (hc.cv.width !== cw || hc.cv.height !== chh) { hc.cv.width = cw; hc.cv.height = chh; }
      const c = hc.cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, chh);
      c.setTransform(SC, 0, 0, SC, HUD_PAD * SC, HUD_PAD * SC);
      drawHUDCard(c, f, i);
    }
    cx.drawImage(hc.cv, x - HUD_PAD, y - HUD_PAD, hc.cv.width / SC, hc.cv.height / SC);
  });
};
drawHUDCard = function (c, f, i) {
  const w = HUD_W, h = HUD_H(), pw = 104, tx = pw + 14;
  const pc = f.brain ? '#6b7280' : (i === 0 ? '#e63946' : '#2a6fdb');
  c.save(); c.rotate(i === 0 ? -0.012 : 0.012);
  c.fillStyle = '#1d2340'; c.beginPath(); c.roundRect(5, 5, w, h, 20); c.fill();
  c.fillStyle = '#fffaf1'; c.beginPath(); c.roundRect(0, 0, w, h, 20); c.fill();
  c.strokeStyle = '#1d2340'; c.lineWidth = 3; c.stroke();
  // portrait on the left
  c.fillStyle = pc; c.beginPath(); c.roundRect(0, 0, pw, h, [20, 0, 0, 20]); c.fill();
  c.save(); c.beginPath(); c.roundRect(0, 0, pw, h, [20, 0, 0, 20]); c.clip();
  c.translate(pw / 2, (cfg.finalSmash ? h - 26 : h) - 6); const s = portraitScale(f.def) * 1.1; c.scale(s, s);
  c.filter = f.def.skins[f.skin].f;
  f.def.draw(c, { t: frame, atk: null, hurt: f.hitstun > 0 }); c.restore(); c.filter = 'none';
  // name
  c.fillStyle = '#1d2340'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = 'bold 14px Bahnschrift, "Trebuchet MS", sans-serif';
  const who = f.brain ? 'CPU' : f.tag ? f.tag.toUpperCase() : 'PLAYER ' + (i + 1);
  if (f.def.cardName) {
    c.fillText(who, tx, 24);
    c.textAlign = 'right'; c.font = 'bold 12px Bahnschrift, "Trebuchet MS", sans-serif';
    f.def.cardName.replace(/&amp;/g, '&').split('<br>').forEach((ln, k) => c.fillText(ln.toUpperCase(), w - 10, 22 + k * 14));
    c.textAlign = 'left';
  } else {
    c.fillText(who, tx, 24);
    c.font = 'bold 13px Bahnschrift, "Trebuchet MS", sans-serif'; c.fillStyle = f.def.color === '#111111' ? '#1d2340' : f.def.color;
    let nm = f.def.name.toUpperCase(); c.fillText(nm, tx, 41, w - tx - 10);
  }
  // damage and stocks
  const js = f.shakeDmg > 0 ? (Math.random() - 0.5) * 5 : 0;
  c.font = '52px "Cooper Black", "Rockwell Extra Bold", Georgia, serif';
  c.lineWidth = 6; c.strokeStyle = '#1d2340'; c.lineJoin = 'round';
  const txt = Math.floor(f.dmg) + '%';
  c.strokeText(txt, tx + js, 88 + js); c.fillStyle = dmgColor(f.dmg); c.fillText(txt, tx + js, 88 + js);
  for (let k = 0; k < cfg.stocks; k++) {
    const alive = k < f.stocks;
    ell(c, w - 20 - k * 24, 62, 9, 9, alive ? f.def.color : '#e2d7c3');
    if (alive) ell(c, w - 20 - k * 24, 62, 3.4, 3.4, f.def.accent);
  }
  if (f.act && f.act.kind === 'charge') { // smash charge meter
    const k = f.act.charge / 60;
    c.fillStyle = '#eadfcb'; c.beginPath(); c.roundRect(tx, 94, 130, 6, 3); c.fill();
    c.fillStyle = k >= 1 ? (frame % 8 < 4 ? '#e63946' : '#f4b41a') : '#f4b41a'; c.beginPath(); c.roundRect(tx, 94, Math.max(6, 130 * k), 6, 3); c.fill();
  }
  // the Final Smash bar along the bottom of the card
  if (cfg.finalSmash) {
    const bx = 10, by = h - 20, bw = w - 20, bh = 13, using = f.act && f.act.final, v = f.fsReady || using ? 1 : (f.fsMeter || 0) / 100;
    c.fillStyle = '#e9e0cd'; c.beginPath(); c.roundRect(bx, by, bw, bh, 6.5); c.fill();
    if (v > 0) {
      if (f.fsReady || using) { const g = c.createLinearGradient(bx, 0, bx + bw, 0); for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, fsHue(k * 70)); c.fillStyle = g; }
      else c.fillStyle = f.def.color === '#111111' || f.def.color === '#1b1f2e' ? f.def.accent : f.def.color;
      c.beginPath(); c.roundRect(bx, by, Math.max(13, bw * v), bh, 6.5); c.fill();
    }
    c.strokeStyle = f.fsReady ? fsHue() : '#1d2340'; c.lineWidth = f.fsReady ? 2.5 : 1.6; c.beginPath(); c.roundRect(bx, by, bw, bh, 6.5); c.stroke();
    const lab = using ? 'FINAL SMASH!' : f.fsReady ? `FINAL SMASH READY! PRESS ${fsKey(f)}` : `FINAL SMASH ${Math.floor(v * 100)}%`;
    c.font = 'bold 9.5px Bahnschrift, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = '#fffaf1'; c.strokeText(lab, bx + bw / 2, by + bh / 2 + 0.5);
    c.fillStyle = '#1d2340'; c.fillText(lab, bx + bw / 2, by + bh / 2 + 0.5);
  }
  c.restore();
};
{
  const how = document.querySelector('#howTo .tip');
  if (how) how.innerHTML = how.innerHTML.replace('break the Smash Ball and press neutral special while you glow.', 'fill your Final Smash bar (at the bottom of your player card) by dealing and taking damage, or break the Smash Ball to fill it at once, then press neutral special while you glow.');
}

// ----- the cutscene: the fight freezes and every fighter gets their own cut-in before the Final Smash plays out -----
{
  const mk = makeFinal;
  makeFinal = function (f) {
    const a = mk(f);
    FS.banner = null; // the cut-in shows the name
    FS.cut = { f, d: fsOf(f.def), t: 0, dur: 96 };
    foesOf(f).forEach(o => { o.fsDmg0 = o.dmg; }); // their damage when it started decides if it KOs
    noise(0.5, 0.1, 2200); tone(220, 0.9, 'sawtooth', 0.04, 440); setTimeout(() => tone(880, 0.5, 'triangle', 0.05, 220), 450);
    return a;
  };
}
{ // nothing moves during the cut-in
  const base = step;
  step = function () {
    if (FS.cut) { if (++FS.cut.t >= FS.cut.dur) FS.cut = null; needDraw = true; return; }
    base();
  };
}
function fsCutFx(c, d, t, X, Y, Wd, Hd) { // the moving background of the cut-in band, different for each kind of Final Smash
  const r = (n => () => (n = (n * 9301 + 49297) % 233280) / 233280)(7);
  c.globalAlpha = 0.55; c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff';
  if (d.type === 'beam') for (let i = 0; i < 14; i++) { const y = Y + r() * Hd, x = ((r() * Wd + t * 40) % (Wd + 300)) - 150; c.fillRect(X + x, y, 160 + r() * 200, 2 + r() * 5); }
  else if (d.type === 'rush') { c.lineWidth = 4; for (let i = 0; i < 18; i++) { const x = ((r() * Wd - t * 55) % Wd + Wd) % Wd; c.beginPath(); c.moveTo(X + x, Y); c.lineTo(X + x - 120, Y + Hd); c.stroke(); } }
  else if (d.type === 'rain') { c.globalAlpha = 0.8; for (let i = 0; i < 16; i++) { c.save(); c.translate(X + r() * Wd, Y + ((r() * Hd + t * 9) % (Hd + 60)) - 30); c.rotate(t * 0.05 + i); fsEmoji(c, d.icon || '★', 34); c.restore(); } }
  else if (d.type === 'summon') { c.globalAlpha = 0.9; c.save(); c.translate(X + Wd * (1.2 - t / 60), Y + Hd / 2); fsEmoji(c, d.icon || '★', Hd * 0.95); c.restore(); }
  else if (d.type === 'quake') { c.lineWidth = 5; for (let i = 0; i < 6; i++) { let x = X + r() * Wd, y = Y; c.beginPath(); c.moveTo(x, y); while (y < Y + Hd) { y += 20; x += (r() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } }
  else if (d.type === 'nova') { c.lineWidth = 6; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(X + Wd * 0.3, Y + Hd / 2, ((t * 8 + i * 70) % 380), 0, 6.283); c.stroke(); } }
  else { c.lineWidth = 10; const k = Math.min(1, t / 40); for (let i = 0; i < 9; i++) { const x = X + Wd * (0.5 + (i - 4) * 0.08 * (2 - k)); c.beginPath(); c.moveTo(x, Y); c.lineTo(x, Y + Hd); c.stroke(); } } // trap: bars closing in
  c.globalAlpha = 1;
}
{
  const base = drawCountdown;
  drawCountdown = function () {
    base();
    const C = FS.cut; if (!C || !game) return;
    const { f, d, t, dur } = C, a = Math.max(0, Math.min(1, t / 8, (dur - t) / 8)), side = f.idx === 1 ? -1 : 1;
    const slide = 1 - Math.pow(1 - Math.min(1, t / 14), 3), out = t > dur - 12 ? (t - (dur - 12)) / 12 : 0;
    const shakeX = d.type === 'quake' ? Math.sin(t * 2.3) * 6 : 0;
    cx.save(); cx.globalAlpha = a;
    cx.fillStyle = 'rgba(10,12,28,.72)'; cx.fillRect(0, 0, W, H);
    // the diagonal band in the fighter's Final Smash colours, sliding in from their side
    const by = H * 0.26, bh = H * 0.48, off = (1 - slide) * W * side - out * W * side + shakeX;
    cx.save(); cx.translate(off, 0);
    cx.beginPath(); cx.moveTo(-40, by + 40); cx.lineTo(W + 40, by - 20); cx.lineTo(W + 40, by + bh - 40); cx.lineTo(-40, by + bh + 20); cx.closePath();
    const g = cx.createLinearGradient(0, by, W, by + bh); g.addColorStop(0, d.c1); g.addColorStop(1, d.c2);
    cx.fillStyle = g; cx.fill(); cx.save(); cx.clip(); fsCutFx(cx, d, t, 0, by - 20, W, bh + 40); cx.restore();
    cx.lineWidth = 6; cx.strokeStyle = '#1d2340'; cx.stroke();
    // the fighter, big, zooming in a little
    const px = side > 0 ? W * 0.27 : W * 0.73, s = 3.1 + t / dur * 0.5;
    cx.save(); cx.translate(px, by + bh * 0.95); cx.scale(s * side, s); cx.filter = f.def.skins[f.skin].f;
    f.def.draw(cx, { t: frame + t, run: false, air: false, atk: 'spc', atkT: 8, actT: t, anim: null, hurt: false });
    cx.restore(); cx.filter = 'none';
    // the name, on the other side
    const tx = side > 0 ? W * 0.5 : W * 0.08, tw = W * 0.42;
    cx.textAlign = 'left'; cx.textBaseline = 'middle';
    cx.font = 'bold 22px Bahnschrift, "Trebuchet MS", sans-serif'; cx.fillStyle = '#f4b41a'; cx.lineWidth = 5; cx.strokeStyle = '#1d2340';
    cx.strokeText(f.def.name.toUpperCase() + ' · FINAL SMASH', tx, by + bh * 0.3); cx.fillText(f.def.name.toUpperCase() + ' · FINAL SMASH', tx, by + bh * 0.3);
    const pop = t < 20 ? 0.6 + t / 20 * 0.4 : 1;
    cx.save(); cx.translate(tx, by + bh * 0.52); cx.scale(pop, pop);
    cx.font = '60px "Cooper Black", "Rockwell Extra Bold", Georgia, serif'; cx.lineWidth = 9; cx.strokeStyle = '#1d2340';
    cx.strokeText(d.name, 0, 0, tw); cx.fillStyle = '#ffffff'; cx.fillText(d.name, 0, 0, tw);
    cx.restore();
    if (d.icon) { cx.save(); cx.translate(tx + 40, by + bh * 0.78); cx.rotate(Math.sin(t * 0.15) * 0.2); fsEmoji(cx, d.icon, 56); cx.restore(); }
    cx.restore();
    cx.restore();
  };
}

// ----- the finishing hit of a Final Smash KOs anyone who was at 50% or more when it started -----
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    const kill = !!(h.fsKill || (atk && atk.act && atk.act.final && h.dmg >= 9)) && t !== atk;
    const r = base(t, h, atk, dirX);
    if (kill && !t.dead && !t.shielding && (t.fsDmg0 !== undefined ? t.fsDmg0 : t.dmg) >= 50) {
      const dir = Math.sign(t.x - atk.x) || atk.facing || 1, a = 35 * Math.PI / 180, v = 31;
      t.vx = Math.cos(a) * v * dir; t.vy = -Math.sin(a) * v; t.ground = null; t.hitstun = 110; t.lag = 8; t.act = null;
      shake = Math.max(shake, 20); parts.push({ life: 10, max: 10, col: '#ffffff', type: 'flash' }); ring(t.x, t.y - t.h / 2, '#ffffff', 160);
    }
    return r;
  };
}
{ // clear the remembered damage once the Final Smash is over
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    const fin = this.act && this.act.final;
    const r = base.call(this, inp);
    if (fin && !(this.act && this.act.final) && game) setTimeout(() => game && game.fighters.forEach(o => { if (o !== this) o.fsDmg0 = undefined; }), 2500);
    return r;
  };
}
