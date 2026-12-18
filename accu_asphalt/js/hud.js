import { warp, headingAt } from './warp.js';
import { DISTRICTS } from './world.js';
import { TYPES } from './bikes.js';
import { POI_TYPES } from './pois.js';

const VIEW_M = 95;   // metres visible from centre to edge of the minimap
const BIKE_DOT = { ebike: '#3ddc84', fat: '#ff8a2b', stad: '#e9e4d8', oma: '#e9e4d8' };
const $ = id => document.getElementById(id);

export class Hud {
  constructor(world) {
    this.world = world;
    this.root = $('hud'); this.card = $('district');
    this.mm = $('minimap'); this.ctx = this.mm.getContext('2d');
    this.current = null; this.frames = 0; this.acc = 0;
    this.lastPrompt = ''; this.toastTimer = 0;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  show(on) { this.root.classList.toggle('on', on); }
  toggleHelp() { $('help').classList.toggle('hide'); }

  resize() {
    const r = this.mm.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    this.mm.width = Math.max(1, Math.round(r.width * dpr));
    this.mm.height = Math.max(1, Math.round(r.height * dpr));
  }

  // the place card: the district, or the landmark you are at (with its own icon and pakkans)
  setDistrict(key, place) {
    const id = place ? 'poi:' + place.id.replace(/-.*/, '') : key;
    if (id === this.current) return;
    this.current = id;
    const t = place && POI_TYPES[place.type];
    const d = t ? { name: place.name.replace(/ · .*/, ''), sub: t.sub, risk: t.risk } : DISTRICTS[key] || { name: key || '', sub: '', risk: 0 };
    $('dTag').textContent = t ? `${t.icon}  Je bent bij` : 'Je bent in';
    $('dName').textContent = d.name;
    $('dSub').textContent = d.sub;
    $('dRisk').innerHTML = 'PAKKANS&nbsp;' + [0, 1, 2].map(i => `<i class="${i < d.risk ? 'hot' : ''}"></i>`).join('');
    this.card.classList.remove('flash'); void this.card.offsetWidth; this.card.classList.add('flash');
  }

  // ---------- prompts, toasts, hold ring ----------
  prompt(lines) {
    const html = lines ? lines.map(([k, t]) => `<div><b>${k}</b>${t}</div>`).join('') : '';
    if (html === this.lastPrompt) return;
    this.lastPrompt = html;
    const el = $('prompt'); el.innerHTML = html; el.classList.toggle('on', !!lines);
  }
  // social media (social.js): a clip of you in the feed, views and likes counting up
  post(user, title, viral) {
    const box = $('feed'); if (!box) return;
    const el = document.createElement('div'); el.className = 'post';
    el.innerHTML = `<div class="ph">📱</div><div><b>@${user}</b><p></p><em><span class="v">0</span> views · ❤ <span class="l">0</span>${viral > 1 ? ` · 🔥 ${viral} clips van jou` : ''}</em></div>`;
    el.querySelector('p').textContent = title;
    box.prepend(el);
    while (box.children.length > 3) box.lastElementChild.remove();
    requestAnimationFrame(() => el.classList.add('on'));
    const views = 400 + Math.random() * 3000 * viral, t0 = performance.now();
    const fmt = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(Math.round(n));
    const tick = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / 7000) ** .6;
      el.querySelector('.v').textContent = fmt(views * k); el.querySelector('.l').textContent = fmt(views * k * .12);
    }, 200);
    setTimeout(() => { clearInterval(tick); el.classList.remove('on'); setTimeout(() => el.remove(), 500); }, 10000);
    this.audio?.play?.('click');
  }
  // the radio DJ's words as a subtitle along the bottom
  dj(name, text) {
    const el = $('djbar'); if (!el) return;
    el.innerHTML = '<b></b><span></span>';
    el.querySelector('b').textContent = name; el.querySelector('span').textContent = text;
    el.classList.add('on');
    clearTimeout(this.djT); this.djT = setTimeout(() => el.classList.remove('on'), Math.max(3500, text.length * 75));
  }
  // the car's condition: a bar in the speedometer, green → orange → red
  carHp(v) {
    const el = $('spdHp'); if (!el) return;
    const k = Math.round(v);
    if (k === this.carHpV) return;
    this.carHpV = k;
    el.firstElementChild.style.width = Math.max(0, k) + '%';
    el.className = k < 40 ? 'bad' : k < 70 ? 'mid' : '';
  }
  // car speedometer: 0–140 km/u over a 240° sweep; kmh = null hides it
  speedo(kmh, gear) {
    const el = $('speedo');
    if (kmh == null) { if (this.spdOn) { el.classList.remove('on'); this.spdOn = false; } return; }
    if (!this.spdNeedle) {
      const MAX = 140, ang = v => (-120 + v / MAX * 240) * Math.PI / 180;
      const pt = (v, r) => [(100 + Math.sin(ang(v)) * r).toFixed(1), (100 - Math.cos(ang(v)) * r).toFixed(1)];
      const arc = (a, b, r) => { const [x0, y0] = pt(a, r), [x1, y1] = pt(b, r); return `M${x0} ${y0} A${r} ${r} 0 ${(b - a) / MAX * 240 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
      let s = `<path d="${arc(0, MAX, 84)}" fill="none" stroke="#12161c" stroke-width="2"/>`;
      s += `<path d="${arc(110, MAX, 80)}" fill="none" stroke="#a8443a" stroke-width="8"/>`;
      // 30 km/u: the speed limit in the city, dashed in NS blue
      s += `<path d="${arc(0, 30, 80)}" fill="none" stroke="#003082" stroke-width="3" stroke-dasharray="3 3" opacity=".7"/>`;
      for (let v = 0; v <= MAX; v += 5) {
        const major = v % 20 === 0, [x0, y0] = pt(v, 84), [x1, y1] = pt(v, major ? 70 : 77);
        s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${v >= 110 ? '#a8443a' : '#12161c'}" stroke-width="${major ? 3 : 1.4}" stroke-linecap="round"/>`;
        if (major) { const [tx, ty] = pt(v, 57); s += `<text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" fill="#12161c" font-family="Avenir Next Condensed, DIN Condensed, Arial Narrow, sans-serif">${v}</text>`; }
      }
      s += `<g id="spdNeedle"><path d="M98 112 L100 24 L102 112 Z" fill="#a8443a"/><path d="M98.5 112 L101.5 112 L101 116 L99 116 Z" fill="#12161c"/></g>`;
      s += `<circle cx="100" cy="100" r="9" fill="#12161c"/><circle cx="100" cy="100" r="4" fill="#ffc917"/>`;
      el.querySelector('svg').innerHTML = s;
      this.spdNeedle = $('spdNeedle'); this.spdShown = 0;
    }
    if (!this.spdOn) { el.classList.add('on'); this.spdOn = true; }
    // the needle eases a little behind the real speed, like a real gauge
    this.spdShown += (Math.min(kmh, 145) - this.spdShown) * .25;
    this.spdNeedle.setAttribute('transform', `rotate(${(-120 + this.spdShown / 140 * 240).toFixed(2)} 100 100)`);
    $('spdNum').textContent = Math.round(kmh);
    $('spdGear').textContent = gear;
    el.classList.toggle('fast', kmh > 50);
  }
  holdProgress(f) {
    const el = $('hold');
    el.classList.toggle('on', f > 0);
    el.style.setProperty('--p', (f * 100).toFixed(1));
  }
  toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
  }

  // ---------- lock minigame ----------
  showMini(m, spec) {
    $('miniTitle').textContent = `Slot openbreken · ${spec.name}`;
    $('miniValue').textContent = `Waarde bij de heler: €${spec.value}`;
    $('mini').classList.add('on');
    this.updateMini(m);
  }
  updateMini(m) {
    $('miniZone').style.left = (m.at * 100) + '%';
    $('miniZone').style.width = (m.zone * 100) + '%';
    $('miniNeedle').style.left = (m.needle * 100) + '%';
    $('miniHits').innerHTML = Array.from({ length: m.hits }, (_, i) => `<i class="${i < m.done ? 'ok' : ''}"></i>`).join('');
    const bar = $('miniBar');
    bar.classList.toggle('hit', m.flash > 0 && m.result === 'hit');
    bar.classList.toggle('miss', m.flash > 0 && m.result === 'miss');
  }
  hideMini() { $('mini').classList.remove('on'); }

  // ---------- ride panel, backpack, noise ----------
  updateStatus(player, bikes, noise) {
    const b = player.bike, ride = $('ride');
    ride.classList.toggle('on', !!b);
    if (b) {
      const t = TYPES[b.type];
      $('rideName').textContent = b.owned ? `${t.name} · eigen fiets` : t.name;
      $('rideSpeed').textContent = Math.round(Math.abs(player.speedB) * 3.6);
      const bat = $('rideBat');
      if (t.battery) { bat.style.display = ''; bat.classList.toggle('empty', !b.battery); bat.querySelector('span').textContent = b.battery ? 'Accu vol' : 'Geen accu · trapt zwaar'; }
      else bat.style.display = 'none';
      $('rideTop').textContent = `max ${Math.round(bikes.topSpeed(b) * 3.6)} km/u`;
    }
    const slots = Array.from({ length: player.capacity }, (_, i) => `<i class="${i < player.backpack.length ? 'full' : ''}"></i>`).join('');
    const worth = player.backpack.reduce((s, x) => s + x.value, 0) + (b && !b.owned ? TYPES[b.type].value : 0);
    $('bag').innerHTML = `<span>Rugzak</span>${slots}<em>buit ≈ €${worth}</em>`;
    $('noiseFill').style.width = (noise * 100).toFixed(0) + '%';
    $('noise').classList.toggle('loud', noise > .55);
  }

  // a shot: the crosshair kicks out for a moment, and shows a red X if you hit someone
  crossShot(hit) {
    const cr = $('cross');
    cr.classList.add('kick'); clearTimeout(this.kickT); this.kickT = setTimeout(() => cr.classList.remove('kick'), 110);
    if (hit) { cr.classList.add('hit'); clearTimeout(this.hitT); this.hitT = setTimeout(() => cr.classList.remove('hit'), 260); }
  }

  // ---------- weapons ----------
  weapon(combat, economy) {
    const w = combat.weapon, k = w + economy.ammo + economy.has('mes') + economy.has('pistool') + !!combat.player.bike;
    // the crosshair is there as soon as the pistol is in your hand (on foot, not in a car)
    const gun = combat.weapon === 'gun' && combat.armed && !combat.player.inCar, cr = $('cross');
    cr.classList.toggle('on', gun); cr.classList.toggle('aim', gun && combat.player.aiming); cr.classList.toggle('empty', gun && economy.ammo <= 0);
    if (k === this.lastWeapon) return;
    this.lastWeapon = k;
    const slot = (key, id, label, ok) => `<span class="${w === id ? 'sel' : ''} ${ok ? '' : 'no'}"><b>${key}</b>${label}</span>`;
    $('weapon').innerHTML = slot(1, 'none', 'Handen', true) + slot(2, 'knife', 'Zakmes', economy.has('mes')) +
      slot(3, 'gun', `Pistool${economy.has('pistool') ? ' · ' + economy.ammo : ''}`, economy.has('pistool')) +
      (combat.player.bike && w !== 'none' ? '<em>op de fiets: wapen in je zak</em>' : '');
  }

  // ---------- cash & jammer ----------
  cash(amount, pop) {
    const el = $('cash');
    el.textContent = '€ ' + Math.round(amount).toLocaleString('nl-NL');
    if (pop) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }
  jammer(owned, cooldown) {
    const el = $('jam');
    el.style.display = owned ? '' : 'none';
    if (!owned) return;
    const txt = cooldown > 0 ? `Jammer · ${Math.ceil(cooldown)}s` : 'Jammer klaar · J';
    if (el.textContent !== txt) { el.textContent = txt; el.classList.toggle('ready', cooldown <= 0); }
  }

  // ---------- wanted level, detection, busted ----------
  updatePolice(police) {
    const lvl = police.level, searching = lvl > 0 && police.searchT > .8;
    const key = lvl + (searching ? 's' : '');
    if (key !== this.lastWanted) {
      this.lastWanted = key;
      $('stars').innerHTML = [0, 1, 2, 3, 4].map(i => `<span class="${i < lvl ? 'lit' : ''}">★</span>`).join('') +
        `<small>${lvl ? (searching ? "BOA's zoeken je" : 'Achtervolging!') : 'BOA-sterren'}</small>`;
      $('stars').classList.toggle('search', searching);
      $('stars').classList.toggle('hot', lvl > 0 && !searching);
    }
    const left = searching ? Math.max(0, Math.ceil(15 + lvl * 3 - police.searchT)) : 0;
    $('searchLeft').textContent = searching ? `uit zicht blijven · ${left}s` : '';
    const det = $('detect');
    det.classList.toggle('on', police.detect > .02 && (lvl === 0 || police.camDetect > .02));
    det.firstChild.textContent = police.camDetect > .02 ? 'Camera ziet je stelen' : 'BOA wordt achterdochtig';
    $('detectFill').style.width = (police.detect * 100).toFixed(0) + '%';
  }
  // lives: a health bar (100 hp). Green → orange → red as it drops; a pale strip shows the damage
  // you just took and slides after it; hit = flashing, red glow at the screen edge
  lives(hp, max, hit) {
    const el = $('hearts');
    if (!this.hpBar) {
      el.innerHTML = '<span class="ic">♥</span><div class="bar"><i class="lag"></i><i class="fill"></i><u></u></div><em></em>';
      this.hpBar = { fill: el.querySelector('.fill'), lag: el.querySelector('.lag'), num: el.querySelector('em') };
    }
    const f = Math.max(0, Math.min(1, hp / max)), pct = Math.round(f * 100);
    if (pct !== this.lastHp) {
      this.lastHp = pct;
      const { fill, lag, num } = this.hpBar;
      fill.style.width = lag.style.width = pct + '%';
      fill.style.background = f > .6 ? 'linear-gradient(#5fe07a, #2fb35a)' : f > .3 ? 'linear-gradient(#ffc24a, #ef8f1c)' : 'linear-gradient(#ff6b5e, #d9302c)';
      num.textContent = pct;
    }
    if (hit !== this.lastHit) { this.lastHit = hit; el.classList.toggle('hit', hit); }
    el.classList.toggle('low', f < .3);
    $('hurt').style.opacity = hit ? (.55 + .45 * (1 - hp / max)).toFixed(2) : '0';
  }
  // mission passed, GTA style: the gold title and what you earned, for a few seconds
  passed(title, sub) {
    const el = $('passed'); if (!el) return;
    el.querySelector('h3').textContent = title; $('passedSub').textContent = sub || '';
    el.classList.add('on'); clearTimeout(this.passT);
    this.passT = setTimeout(() => el.classList.remove('on'), 3200);
  }
  busted(lost, stolen, reason) {
    const el = $('busted');
    if (lost === null) { el.classList.remove('on'); return; }
    $('bustedWhy').textContent = reason || 'Een BOA heeft je te pakken';
    const bits = [];
    if (lost) bits.push(`${lost} accu${lost > 1 ? "'s" : ''} in beslag genomen`);
    if (stolen) bits.push(`${TYPES[stolen.type].name} terug naar de eigenaar`);
    $('bustedSub').textContent = bits.length ? bits.join(' · ') : 'Je had niks bij je. Deze keer.';
    el.classList.add('on');
  }

  update(dt, { pos, yaw, heading, district, place, clock, bikes, traffic, police, npcs, markers }) {
    this.setDistrict(district, place);
    if (clock && clock !== this.clockText) { this.clockText = clock; $('dTime').textContent = clock; }
    this.frames++; this.acc += dt;
    if (this.acc > .5) { $('fps').textContent = Math.round(this.frames / this.acc) + ' FPS'; this.frames = 0; this.acc = 0; }
    $('coords').textContent = `X ${pos.x.toFixed(0)}  ·  Z ${pos.z.toFixed(0)}`;
    this.updatePolice(police);
    this.drawMap(pos, yaw, heading, bikes, traffic, police, npcs, markers);
  }

  drawMap(pos, yaw, heading, bikes, traffic, police, npcs, markers = []) {
    const c = this.ctx, W = this.mm.width, Ht = this.mm.height, CX = W / 2, CY = Ht / 2, R = Ht / 2, w = this.world, k = w.mapScale;
    // everything is drawn in the curved city (warp.js): positions are warped, headings turned with the street
    const P = warp(pos.x, pos.z), th = headingAt(pos.x, pos.z), tmp = { x: 0, z: 0 };
    const rel = (x, z) => { warp(x, z, tmp); return [tmp.x - P.x, tmp.z - P.z]; };
    yaw += th; heading += th;
    const zoom = R / (VIEW_M * k);
    // a flat, wide map (like GTA V): things far away are pinned to the straight edge, in screen space
    const pxm = zoom * k, cs = Math.cos(yaw), sn = Math.sin(yaw), ui = Ht / 170;
    const hx = (CX - 14 * ui) / pxm, hy = (CY - 14 * ui) / pxm;
    const pin = (dx, dz) => {
      let sx = dx * cs - dz * sn, sy = dx * sn + dz * cs;
      const f = Math.max(Math.abs(sx) / hx, Math.abs(sy) / hy);
      if (f <= 1) return [dx, dz, false];
      sx /= f; sy /= f;
      return [sx * cs + sy * sn, -sx * sn + sy * cs, true];
    };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#7d8b6c'; c.fillRect(0, 0, W, Ht);
    c.save();
    c.translate(CX, CY); c.rotate(yaw); c.scale(zoom, zoom);
    c.drawImage(w.mapCanvas, -(P.x - w.mapOrigin) * k, -(P.z - w.mapOrigin) * k);

    // targets: parked bikes worth stealing, plus traffic
    const lim = VIEW_M * Math.hypot(W, Ht) / Ht;
    for (const b of bikes.list) {
      if (b.riding || b.owned || b.present === false) continue;
      const [dx, dz] = rel(b.x, b.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim) continue;
      c.fillStyle = BIKE_DOT[b.type];
      const s = (b.type === 'ebike' || b.type === 'fat') ? 2.6 : 1.6;
      c.beginPath(); c.arc(dx * k, dz * k, s * k * .9, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.85)';
    // cars in the streets (streetcars.js): a slightly bigger grey-blue block
    c.fillStyle = 'rgba(196,208,224,.9)';
    for (const v of this.streetCars?.list || []) {
      const [dx, dz] = rel(v.x, v.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim) continue;
      c.fillRect(dx * k - 3.6, dz * k - 3.6, 7.2, 7.2);
    }
    // Handhaving cars (boacars.js): blue, brighter while they chase you
    for (const v of this.boaCars?.list || []) {
      const [dx, dz] = rel(v.x, v.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim) continue;
      c.fillStyle = v.patrol ? 'rgba(70,110,230,.95)' : '#5b8cff';
      c.fillRect(dx * k - 4, dz * k - 4, 8, 8);
    }
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (const r of traffic.riders) {
      const [dx, dz] = rel(r.x, r.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim) continue;
      c.fillRect(dx * k - 2.4, dz * k - 2.4, 4.8, 4.8);
    }

    // pedestrians: grey, witnesses yellow, callers red
    if (npcs) for (const n of npcs.list) {
      const [dx, dz] = rel(n.x, n.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim || n.state === 'down' || n.state === 'off') continue;
      c.fillStyle = n.state === 'call' ? '#ff3b30' : n.state === 'witness' || n.state === 'point' ? '#ffc917' : 'rgba(30,30,30,.55)';
      c.beginPath(); c.arc(dx * k, dz * k, n.state === 'walk' || n.state === 'flee' ? 2.2 : 4.5, 0, Math.PI * 2); c.fill();
    }

    // BOAs: blue dot with a state-coloured ring and a short view wedge
    const BOA_RING = { patrol: '#3ddc84', return: '#3ddc84', suspicious: '#ffc917', pursuit: '#e0533d', search: '#ff8a2b' };
    for (const b of police.boas) {
      const [dx, dz] = rel(b.x, b.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim) continue;
      const x = dx * k, z = dz * k, col = BOA_RING[b.state], bh = b.heading + headingAt(b.x, b.z);
      c.fillStyle = col + '44';
      c.beginPath(); c.moveTo(x, z);
      c.arc(x, z, 25 * k, Math.PI / 2 - bh - Math.PI / 4, Math.PI / 2 - bh + Math.PI / 4); c.closePath(); c.fill();
      c.fillStyle = '#1d3fa8'; c.strokeStyle = col; c.lineWidth = 3;
      c.beginPath(); c.arc(x, z, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    // officers on foot (agents.js): a small dark-blue square with a red edge
    for (const a of police.foot?.list || []) {
      if (a.state === 'down') continue;
      const [dx, dz] = rel(a.x, a.z);
      if (Math.abs(dx) > lim || Math.abs(dz) > lim) continue;
      c.fillStyle = '#0d1b3a'; c.strokeStyle = '#e0533d'; c.lineWidth = 3;
      c.fillRect(dx * k - 5, dz * k - 5, 10, 10); c.strokeRect(dx * k - 5, dz * k - 5, 10, 10);
    }
    if (police.level > 0 && police.searchT > .8) {
      c.strokeStyle = '#ff8a2b'; c.setLineDash([8, 8]); c.lineWidth = 3;
      const [lx, lz] = rel(police.lastKnown.x, police.lastKnown.z);
      c.beginPath(); c.arc(lx * k, lz * k, 18 * k, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
    }

    // dealer marker, pinned to the edge when far away
    const [dx, dz] = pin(...rel(w.dealer.x, w.dealer.z));
    c.save();
    c.translate(dx * k, dz * k); c.rotate(-yaw);
    const s = 9 / zoom;
    c.fillStyle = '#ffc917'; c.strokeStyle = '#003082'; c.lineWidth = 2.5 / zoom;
    c.beginPath(); c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#003082'; c.font = `900 ${11 / zoom}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('€', 0, .5 / zoom);
    c.restore();

    // phone markers: job target, waypoint, taxi, bus stops (far ones pinned to the edge)
    for (const m of markers) {
      const [mx, mz, out] = pin(...rel(m.x, m.z));
      if (out && !m.clamp) continue;
      c.save();
      c.translate(mx * k, mz * k); c.rotate(-yaw);
      const r = (m.big ? 9 : m.poi ? 8.5 : 6.5) / zoom;
      c.fillStyle = m.color; c.strokeStyle = '#12161c'; c.lineWidth = 2.5 / zoom;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = m.color === '#ffc917' ? '#12161c' : '#fff';
      c.font = `900 ${(m.big ? 12 : m.poi ? 10 : 8.5) / zoom}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(m.glyph, 0, .5 / zoom);
      c.restore();
    }

    // player arrow
    c.rotate(Math.PI - heading);
    const a = 8 / zoom;
    c.fillStyle = '#fff'; c.strokeStyle = '#12161c'; c.lineWidth = 2 / zoom;
    c.beginPath(); c.moveTo(0, -a * 1.3); c.lineTo(a, a); c.lineTo(0, a * .45); c.lineTo(-a, a); c.closePath(); c.fill(); c.stroke();
    c.restore();

    // north marker on the edge: follow the north direction out from the centre until it meets the frame
    const vx = Math.sin(yaw), vy = -Math.cos(yaw), e = 16 * ui;
    const t = Math.min(Math.abs(vx) > 1e-4 ? (CX - e) / Math.abs(vx) : Infinity, Math.abs(vy) > 1e-4 ? (CY - e) / Math.abs(vy) : Infinity);
    const nx = CX + vx * t, ny = CY + vy * t;
    c.fillStyle = '#12161c'; c.beginPath(); c.arc(nx, ny, 11 * ui, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.font = `800 ${13 * ui}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('N', nx, ny + 1);
  }
}
