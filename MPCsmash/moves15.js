// ===== Every fighter gets their own moves =====
// Up specials that several fighters shared (Spring, Leap, Vine, Twister, Bubble, Bow) stay with the fighter they fit best;
// everyone else gets a brand new one. The ducklings and a few look-alike pairs also get their own normal attacks.

Object.assign(UPS, {
  // Waddles: one sip too many, a jittery zigzag rocket with lots of little hits
  caffeine(f) {
    return {
      dur: 36, multi: 6, update(f, t) {
        if (t === 2) { tone(300, 0.3, 'sine', 0.05, 700); noise(0.3, 0.05, 2000); }
        if (t >= 3 && t < 26) {
          f.vy = -9.2; f.vx = f.facing * 2 + Math.sin(t * 1.3) * 5;
          if (t % 2 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 14, y: f.y, vx: (Math.random() - 0.5), vy: 2.5, life: 20, max: 20, col: t % 4 ? '#8b5a2b' : '#f5e6c8', size: 4, type: 'dot' });
        }
      },
      box: t => t >= 3 && t < 26 ? { ox: 0, oy: -40, w: 58, h: 66, dmg: 2, kb: 3, growth: 0.02, ang: 80 } : t >= 26 && t < 30 ? { ox: 0, oy: -50, w: 64, h: 48, dmg: 5, kb: 6.5, growth: 0.1, ang: 85 } : null, ctrl: true
    };
  },
  // Verano: two bouncy belly flops in a row, each one splashes
  bellyflop(f) {
    return {
      dur: 34, update(f, t) {
        if (t === 3) { sfx.boing(); f.vy = -12.5; f.vx = f.facing * 3; ring(f.x, f.y, '#9fd8f5', 28); }
        if (t === 17) { this.hit.clear(); sfx.boing(); noise(0.25, 0.1, 3000); f.vy = -12; burst(f.x, f.y, '#9fd8f5', 12, 4, 4); ring(f.x, f.y - 10, '#ffffff', 50); }
      },
      box: t => t >= 3 && t < 9 ? { ox: 0, oy: -20, w: 60, h: 40, dmg: 5, kb: 5, growth: 0.07, ang: 80 } : t >= 17 && t < 23 ? { ox: 0, oy: -10, w: 90, h: 44, dmg: 7, kb: 6.5, growth: 0.09, ang: 70 } : null, ctrl: true
    };
  },
  // Sam: a toaster appears, DING!, and he pops out very high
  toaster(f) {
    return {
      dur: 36, update(f, t) {
        if (t === 1) {
          tone(500, 0.05, 'square', 0.04);
          fx(f, { x: f.x, y: f.y + 2, life: 40, drawFn(c, p) {
            c.globalAlpha = Math.min(1, p.life / 8);
            c.fillStyle = '#c0c7cf'; c.beginPath(); c.roundRect(-26, -30, 52, 30, 8); c.fill();
            c.fillStyle = '#8c959e'; c.fillRect(-20, -30, 16, 4); c.fillRect(4, -30, 16, 4);
            c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-22, -24, 3, 18);
            c.fillStyle = '#e63946'; c.fillRect(20, -16, 6, 6);
          } });
        }
        if (t < 9) { f.vy = Math.min(f.vy, 0.5); f.vx *= 0.8; }
        if (t === 9) { tone(1800, 0.15, 'sine', 0.06); f.vy = -18.5; f.vx = f.facing * 1.5; burst(f.x, f.y, '#d9a066', 10, 3, 3); floatText(f.x, f.y - f.h - 10, 'DING!', '#e63946'); }
      },
      box: t => t >= 9 && t < 13 ? { ox: 0, oy: -6, w: 76, h: 30, dmg: 8, kb: 7, growth: 0.1, ang: 80 } : t >= 13 && t < 20 ? { ox: 0, oy: -60, w: 46, h: 40, dmg: 5, kb: 5, growth: 0.07, ang: 88 } : null, ctrl: true
    };
  },
  // Pato: a water geyser shoots him up and launches anyone underneath
  geyser(f) {
    return {
      dur: 32, update(f, t) {
        if (t === 2) {
          noise(0.5, 0.1, 2200);
          fx(f, { x: f.x, y: f.y + 4, life: 26, drawFn(c, p) {
            const h = Math.min(120, p.t * 16), w = Math.sin(p.t * 0.9) * 3;
            c.globalAlpha = Math.min(1, p.life / 8) * 0.85; c.fillStyle = '#7cc6e8';
            c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-8, -h * 0.5, -10 + w, -h); c.lineTo(10 + w, -h); c.quadraticCurveTo(8, -h * 0.5, 14, 0); c.closePath(); c.fill();
            ell(c, w, -h, 16, 8, '#e6f6ff');
          } });
        }
        if (t === 4) { f.vy = -16.5; f.vx = f.facing * 1.5; }
        if (t >= 4 && t < 14 && t % 2 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y + 4, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 2, life: 18, max: 18, col: '#9fd8f5', size: 4, type: 'dot' });
      },
      box: t => t >= 4 && t < 14 ? { ox: 0, oy: 10, w: 40, h: 70, dmg: 7, kb: 6.5, growth: 0.09, ang: 90 } : null, ctrl: true
    };
  },
  // Rosa: ride an inflatable flamingo up slowly, then it pecks forward
  floaty(f) {
    return {
      dur: 44, multi: 10, update(f, t) {
        if (t === 2) {
          tone(400, 0.4, 'sine', 0.05, 300);
          fx(f, { life: 42, upd: follow(f, 0, 0), drawFn(c, p) {
            c.scale(p.face || 1, 1); c.globalAlpha = Math.min(1, p.life / 6);
            const peck = p.t >= 30 ? Math.min(1, (p.t - 30) / 3) : 0, hx = 22 + peck * 22, hy = -40 + peck * 10;
            ell(c, 0, 6, 28, 10, '#ff8fab'); ell(c, -4, 3, 18, 5, '#ffc2d1');
            c.beginPath(); c.moveTo(18, 2); c.quadraticCurveTo(32, -18, hx, hy); c.strokeStyle = '#ff8fab'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
            ell(c, hx, hy - 2, 7, 6, '#ff8fab'); poly(c, [[hx + 5, hy - 4], [hx + 15, hy + 1], [hx + 5, hy + 2]], '#1d2340');
            ell(c, hx + 1, hy - 4, 1.4, 1.4, '#1d2340');
          } });
        }
        if (t >= 2 && t < 36) f.vy = -7;
        if (t === 31) { sfx.swing(); this.hit.clear(); }
      },
      box: t => t >= 31 && t < 37 ? { ox: 36, oy: -38, w: 46, h: 36, dmg: 9, kb: 6.5, growth: 0.1, ang: 55 } : t >= 2 && t < 30 && t % 10 < 2 ? { ox: 0, oy: 0, w: 60, h: 24, dmg: 2, kb: 3, growth: 0.02, ang: 80 } : null, ctrl: true
    };
  },
  // EbiDun: hop up in a splash of hot frying oil that burns
  tempura(f) {
    return {
      dur: 30, update(f, t) {
        if (t === 3) { noise(0.4, 0.08, 4500); f.vy = -16; f.vx = f.facing * 3; }
        if (t >= 3 && t < 16 && t % 2 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - Math.random() * 20, vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 2, life: 16, max: 16, col: Math.random() < 0.5 ? '#ffd166' : '#f4a261', size: 3, type: 'dot' });
      },
      box: t => t >= 3 && t < 14 ? { ox: 0, oy: -20, w: 70, h: 50, dmg: 6, kb: 5.5, growth: 0.08, ang: 78, onHit: o => { o.burn = 60; o.burnBy = f; } } : null, ctrl: true
    };
  },
  // Platana: a model's leap with a camera flash at the top that dazzles
  runway(f) {
    return {
      dur: 34, update(f, t) {
        if (t === 3) { sfx.up(); f.vy = -15.5; f.vx = f.facing * 6; }
        if (t === 14) { this.hit.clear(); tone(2000, 0.05, 'square', 0.04); noise(0.1, 0.1, 5000); ring(f.x, f.y - f.h / 2, '#ffffff', 70); burst(f.x, f.y - f.h / 2, '#fff6c4', 14, 5, 4); }
      },
      box: t => t >= 3 && t < 12 ? { ox: 16, oy: -40, w: 50, h: 50, dmg: 6, kb: 5.5, growth: 0.08, ang: 70 } : t >= 14 && t < 18 ? { ox: 0, oy: -32, w: 120, h: 100, dmg: 3, kb: 2, growth: 0, ang: 60, stun: 22, stunText: 'Dazzled!' } : null, ctrl: true
    };
  },
  // PisangDun: a monkey friend throws him up and forward
  monkeylift(f) {
    return {
      dur: 32, update(f, t) {
        if (t === 1) {
          tone(500, 0.08, 'sine', 0.05); setTimeout(() => tone(800, 0.12, 'sine', 0.05), 100);
          fx(f, { x: f.x - f.facing * 16, y: f.y, face: f.facing, life: 24, drawFn(c, p) {
            c.scale(p.face, 1); c.globalAlpha = Math.min(1, p.life / 6);
            const up = p.t > 4 ? 1 : p.t / 4;
            line(c, -8, -18, -14 + up * 6, -18 - up * 22, '#7a4a2a', 5); line(c, 8, -18, 14 - up * 6, -18 - up * 22, '#7a4a2a', 5);
            ell(c, 0, -10, 13, 12, '#7a4a2a'); ell(c, 0, -26, 10, 9, '#7a4a2a'); ell(c, 0, -24, 6.5, 5.5, '#e9c9a0');
            ell(c, -10, -27, 3.5, 3.5, '#e9c9a0'); ell(c, 10, -27, 3.5, 3.5, '#e9c9a0');
            ell(c, -2.5, -26, 1.2, 1.5, '#1d2340'); ell(c, 2.5, -26, 1.2, 1.5, '#1d2340');
          } });
        }
        if (t < 5) { f.vx *= 0.6; f.vy = Math.min(f.vy, 1); }
        if (t === 5) { f.vy = -16.5; f.vx = f.facing * 6.5; }
      },
      box: t => t >= 5 && t < 10 ? { ox: -10, oy: -6, w: 70, h: 40, dmg: 8, kb: 6, growth: 0.09, ang: 60 } : t >= 10 && t < 18 ? { ox: 14, oy: -50, w: 44, h: 40, dmg: 5, kb: 5, growth: 0.07, ang: 75 } : null, ctrl: true
    };
  },
  // Mi: spits seeds straight down to blast himself up
  seedrocket(f) {
    return {
      dur: 30, update(f, t) {
        if (t === 3) { f.vy = -15.5; f.vx = f.facing * 2; }
        if (t >= 3 && t <= 12 && t % 3 === 0) {
          tone(450 + Math.random() * 150, 0.04, 'square', 0.03);
          addProj({ type: 'seed', owner: f, x: f.x + (Math.random() - 0.5) * 10, y: f.y, vx: (Math.random() - 0.5) * 3, vy: 9, g: 0.1, r: 6, dmg: 2, kb: 3, growth: 0.02, ang: -80, life: 30 });
        }
      },
      box: t => t >= 3 && t < 12 ? { ox: 0, oy: -56, w: 48, h: 40, dmg: 6, kb: 5.5, growth: 0.08, ang: 85 } : null, ctrl: true
    };
  },
  // Peanut: three little bouncy hops, each one bonks whoever is below
  triplehop(f) {
    return {
      dur: 36, update(f, t) {
        if (t === 2 || t === 13 || t === 24) { this.hit.clear(); f.vy = -10.5; f.vx = f.facing * 2.5; tone(600 + t * 12, 0.08, 'triangle', 0.05); ring(f.x, f.y, '#d8a860', 20); }
      },
      box: t => (t >= 2 && t < 7) || (t >= 13 && t < 18) || (t >= 24 && t < 29) ? { ox: 0, oy: -4, w: 50, h: 26, dmg: 4, kb: 4.5, growth: 0.06, ang: 75 } : null, ctrl: true
    };
  },
  // PumpkinDun: shoots a vine up and forward and pulls himself to it
  grapple(f) {
    return {
      dur: 34, update(f, t) {
        if (t === 1) {
          sfx.swing();
          this.tx = f.x + f.facing * 120; this.ty = f.y - f.h - 140;
          const a = this;
          fx(f, { life: 26, upd(p) { p.x = f.x; p.y = f.y - f.h * 0.7; }, drawFn(c, p) {
            const k = Math.min(1, p.t / 7), ex = (a.tx - p.x) * k, ey = (a.ty - p.y) * k;
            c.globalAlpha = Math.min(1, p.life / 6);
            c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ex * 0.5 + 10, ey * 0.5, ex, ey); c.strokeStyle = '#3f7a3a'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke();
            ell(c, ex, ey, 7, 4, '#4caf50', 0.6); ell(c, ex * 0.5, ey * 0.5, 5, 3, '#6db04a', -0.6);
          } });
        }
        if (t < 8) { f.vy = Math.min(f.vy, 1); f.vx *= 0.8; }
        if (t >= 8 && t < 24) {
          const dx = this.tx - f.x, dy = this.ty - (f.y - f.h), d = Math.hypot(dx, dy) || 1;
          if (d > 24) { f.vx = dx / d * 13; f.vy = dy / d * 13; } else { f.vx *= 0.6; f.vy = Math.min(f.vy, -2); }
        }
      },
      box: t => t >= 6 && t < 10 ? { ox: 120, oy: -f.h - 130, w: 44, h: 44, dmg: 5, kb: 5, growth: 0.07, ang: 70 } : t >= 10 && t < 24 ? { ox: 10, oy: -30, w: 52, h: 52, dmg: 7, kb: 6, growth: 0.09, ang: 70 } : null, ctrl: true
    };
  },
  // HappyPing: rockets up on a firework that bursts at the top
  firework(f) {
    const COLS = ['#ffd23f', '#e63946', '#2a9d58', '#7b5cff'];
    return {
      dur: 34, update(f, t) {
        if (t === 3) { noise(0.4, 0.07, 3000); f.vy = -15; f.vx = f.facing * 1.5; }
        if (t >= 3 && t < 18) parts.push({ x: f.x + (Math.random() - 0.5) * 8, y: f.y, vx: (Math.random() - 0.5) * 2, vy: 3 + Math.random() * 2, life: 16, max: 16, col: COLS[t % 4], size: 3, type: 'dot' });
        if (t === 18) {
          this.hit.clear(); sfx.boom(); shake = Math.max(shake, 5);
          COLS.forEach(col => burst(f.x, f.y - f.h / 2, col, 8, 6, 3)); ring(f.x, f.y - f.h / 2, '#ffd23f', 80);
          f.vy = Math.min(f.vy, -4);
        }
      },
      box: t => t >= 3 && t < 12 ? { ox: 0, oy: -60, w: 44, h: 36, dmg: 4, kb: 4, growth: 0.05, ang: 85 } : t >= 18 && t < 22 ? { ox: 0, oy: -32, w: 110, h: 110, dmg: 9, kb: 7, growth: 0.1, ang: 60 } : null, ctrl: true
    };
  }
});

// ----- hand out the new up specials -----
const NEW_UPS = {
  waddles: ['caffeine', 'Caffeine Rocket', 'Jittery coffee rocket: zigzags up with lots of small hits, then a final jolt'],
  verano: ['bellyflop', 'Belly Flop Bounce', 'Two bouncy belly flops in a row; each one splashes foes'],
  sambammerham: ['toaster', 'Toaster Pop', 'A toaster appears, DING!, and pops him very high; the pop hits foes beside him'],
  pato: ['geyser', 'Snorkel Geyser', 'A water geyser shoots him up and launches anyone standing underneath'],
  rosa: ['floaty', 'Flamingo Float', 'Ride an inflatable flamingo slowly upward, then it pecks forward'],
  ebidun: ['tempura', 'Tempura Pop', 'Hop up in a splash of hot frying oil that sets foes burning'],
  platana: ['runway', 'Runway Leap', 'A model leap forward with a camera flash at the top that dazzles foes'],
  pisangdun: ['monkeylift', 'Monkey Lift', 'A monkey friend throws him up and forward'],
  mi: ['seedrocket', 'Seed Rocket', 'Spits seeds straight down to blast himself upward'],
  peanut: ['triplehop', 'Triple Hop', 'Three little bouncy hops; each one bonks foes below'],
  pumpkindun: ['grapple', 'Vine Grapple', 'Shoots a vine up and forward and pulls himself to it'],
  happyping: ['firework', 'Fiesta Firework', 'Rockets up on a firework that bursts at the top']
};
Object.entries(NEW_UPS).forEach(([id, [key, name, desc]]) => {
  const c = CHARS.find(c => c.id === id); if (!c) return;
  Object.assign(c, { upSpecial: key, upName: name, upDesc: desc });
  UP_DESC[key] = desc;
});

// ----- normal attacks: own names (and own feel) for the fighters that shared them -----
// A(x offset, y offset, width, height, damage, knockback, growth, angle, startup, active, recovery, in-air)
const NEW_ATTACKS = {
  // the five starters were all called "Quick jab"
  nono: { jab: 'Flipper Jab' }, minnie: { jab: 'Bow Bop' }, gale: { jab: 'Button Mash' }, owen: { jab: 'Feather Poke' }, seahorse: { jab: 'Snout Tap' },
  // the five ducklings had exactly the same attacks
  pato: { jab: 'Goggle Snap', side: 'Flipper Torpedo', atk: { // quick and low
    fwd: A(30, -26, 40, 28, 6, 4.5, 0.1, 36, 3, 3, 8), side: A(44, -22, 58, 26, 8, 6, 0.12, 24, 6, 5, 12) } },
  verano: { jab: 'Sunscreen Slap', side: 'Towel Whip', atk: { // long reach, a bit slower
    fwd: A(34, -32, 46, 30, 7, 5, 0.11, 40, 5, 4, 11), side: A(52, -30, 76, 26, 9, 6, 0.12, 30, 9, 5, 16) } },
  rosa: { jab: 'Wing Flutter', side: 'Pink Kick', atk: { // high-angle kicks that pop foes up
    fwd: A(30, -34, 40, 34, 6, 5, 0.11, 55, 4, 5, 9), side: A(40, -38, 50, 36, 9, 6, 0.12, 52, 7, 5, 13), up: A(4, -80, 56, 36, 8, 6.5, 0.12, 90, 5, 4, 12) } },
  platana: { jab: 'Purse Swing', side: 'Heel Strike', atk: { // hits hard, recovers slowly
    fwd: A(34, -32, 44, 32, 8, 5.5, 0.12, 36, 5, 4, 12), side: A(40, -20, 48, 30, 11, 6.5, 0.14, 30, 8, 4, 18) } },
  mi: { jab: 'Rind Slap', side: 'Melon Slam', atk: { // heavy, with a strong spike
    fwd: A(32, -30, 42, 32, 8, 5, 0.12, 38, 5, 4, 12), side: A(42, -34, 54, 40, 11, 6.5, 0.135, 34, 9, 5, 17), down: A(2, -2, 50, 32, 11, 6, 0.11, -78, 7, 5, 15, true) } },
  // look-alike pairs: give one of each pair its own feel
  pumpkindun: { jab: 'Stem Bonk', atk: { // slower and heavier than CocoDun
    fwd: A(34, -34, 44, 34, 8, 5.5, 0.12, 36, 6, 4, 13), side: A(42, -30, 54, 40, 11, 6.5, 0.14, 30, 9, 5, 18) } },
  peanut: { atk: { // smaller and quicker than OWA
    fwd: A(28, -28, 36, 28, 5, 4.5, 0.1, 42, 2, 3, 7), side: A(34, -28, 46, 30, 7, 5, 0.115, 36, 5, 4, 10), up: A(2, -64, 42, 30, 5, 5.5, 0.1, 88, 3, 4, 8) } },
  xping: { atk: { // icy long-reach swipes, unlike HappyPing
    fwd: A(32, -34, 46, 30, 7, 5, 0.11, 40, 4, 4, 10), side: A(46, -32, 64, 28, 9, 6, 0.125, 26, 8, 5, 15), down: A(2, -2, 48, 30, 9, 5, 0.1, -66, 6, 5, 13, true) } }
};
Object.entries(NEW_ATTACKS).forEach(([id, m]) => {
  const c = CHARS.find(c => c.id === id); if (!c) return;
  if (m.jab) c.jabName = m.jab;
  if (m.side) c.sideName = m.side;
  if (m.atk) c.atk = Object.assign({}, c.atk, m.atk);
});
