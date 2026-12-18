import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { TYPES } from './bikes.js';

const REACH = 1.9;

export class Theft {
  constructor(scene, world, bikes, player, hud) {
    Object.assign(this, { scene, world, bikes, player, hud });
    this.mods = { stripTime: 2.5, zoneMul: 1, hitsMinus: 0, noiseMul: 1 };   // set by the dealer's upgrades
    this.nearDealer = false;
    this.world.noise = [];          // {x, z, r, t} — BOAs will listen to these in phase 3
    this.noiseLevel = 0;
    this.mini = null;
    this.hold = 0;
    this.target = null;
    this.stats = { batteries: 0, bikes: 0 };
    this.rings = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 56).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#ffc917', transparent: true, opacity: 0, depthWrite: false }));
      m.position.y = .2; m.visible = false; m.userData = { t: 1, r: 1 };
      scene.add(m); return m;
    });
  }

  get busy() { return !!this.mini; }

  noise(x, z, r) {
    this.world.noise.push({ x, z, r, t: performance.now() });
    if (this.world.noise.length > 20) this.world.noise.shift();
    this.noiseLevel = Math.min(1, Math.max(this.noiseLevel, r / 22));
    const ring = this.rings.find(m => !m.visible) || this.rings[0];
    ring.position.x = x; ring.position.z = z; ring.visible = true; ring.userData = { t: 0, r };
  }

  // F: get on/off, or start breaking a lock
  pressF() {
    const p = this.player;
    if (this.mini) return;
    if (p.bike) {
      if (p.speed > 4) { this.hud.toast('Eerst afremmen'); return; }
      p.dismount(); return;
    }
    const b = this.target;
    if (!b) return;
    // Josh's drone overhead: electronic locks open from a distance
    if (b.locked && this.remoteUnlock?.(b)) { b.locked = false; this.world.audio?.play('unlock', b.x, b.z); this.hud.toast('Josh: "Slot is open. Graag gedaan."'); }
    if (b.locked) this.startLock(b);
    else { p.mount(b); if (!b.owned && !b.counted) { b.counted = true; this.stats.bikes++; this.hud.toast(`${TYPES[b.type].name} gejat`); } }
  }

  startLock(b) {
    const s = TYPES[b.type].lock, zone = Math.min(.45, s.zone * this.mods.zoneMul);
    this.mini = { bike: b, zone, hits: Math.max(1, s.hits - this.mods.hitsMinus), done: 0, needle: 0, dir: 1, speed: s.speed, at: .1 + Math.random() * (.8 - zone), flash: 0, result: '' };
    this.hud.showMini(this.mini, TYPES[b.type]);
  }

  // Space: stop the needle
  hitLock() {
    const m = this.mini; if (!m) return;
    const b = m.bike, spec = TYPES[b.type], nm = this.mods.noiseMul;
    if (b.alarm && !b.alarmed) { b.alarmed = true; this.onAlarm?.(b); }    // the fietsenmaker's bikes are alarmed
    if (m.needle >= m.at && m.needle <= m.at + m.zone) {
      m.done++; m.result = 'hit'; m.flash = .3;
      this.world.audio?.play('cut', b.x, b.z);
      this.noise(b.x, b.z, spec.noise * .35 * nm);
      if (m.done >= m.hits) {
        b.locked = false;
        this.world.audio?.play('unlock', b.x, b.z);
        this.noise(b.x, b.z, spec.noise * nm);
        this.endLock();
        this.player.mount(b);
        b.counted = true; this.stats.bikes++;
        this.hud.toast(`Slot open · ${spec.name} is van jou`);
        return;
      }
      m.speed *= 1.18;
    } else {
      m.result = 'miss'; m.flash = .3;
      this.world.audio?.play('miss', b.x, b.z);
      this.noise(b.x, b.z, spec.noise * 1.2 * nm);
      this.hud.toast('Mis! Dat maakte herrie');
    }
    m.at = .08 + Math.random() * (.84 - m.zone);
    this.hud.updateMini(m);
  }

  endLock() { this.mini = null; this.hud.hideMini(); }

  update(dt, input) {
    const p = this.player;
    // noise rings + decay
    for (const r of this.rings) if (r.visible) {
      const u = r.userData; u.t += dt / .9;
      const s = .5 + u.r * u.t; r.scale.set(s, 1, s);
      r.material.opacity = (1 - u.t) * .8;
      if (u.t >= 1) r.visible = false;
    }
    this.noiseLevel = Math.max(0, this.noiseLevel - dt * .25);

    if (this.mini) {
      const m = this.mini;
      m.needle += m.dir * m.speed * dt;
      if (m.needle > 1) { m.needle = 1; m.dir = -1; } else if (m.needle < 0) { m.needle = 0; m.dir = 1; }
      m.flash = Math.max(0, m.flash - dt);
      if (input.fwd || input.back || input.left || input.right) { this.endLock(); this.hud.toast('Weggelopen'); }
      else this.hud.updateMini(m);
      this.hud.prompt(null);
      return;
    }

    // what can we interact with?
    if (this.nearDealer) {
      this.target = null; this.hold = 0; this.hud.holdProgress(0);
      this.hud.prompt([['E', this.nearLabel || 'Handelen met de heler'], ...(p.bike ? [['F', 'Afstappen']] : [])]);
      return;
    }
    this.target = p.bike ? null : this.bikes.nearest(p.position, REACH);
    const b = this.target;
    if (p.bike) {
      this.hud.prompt([['F', 'Afstappen']]);
    } else if (b) {
      const spec = TYPES[b.type], lines = [];
      lines.push(['F', b.locked ? `Slot openbreken · ${spec.name}` : b.owned ? 'Opstappen · je eigen fiets' : `Opstappen · ${spec.name}`]);
      if (b.battery) lines.push(['E', p.backpack.length >= p.capacity ? 'Rugzak vol' : `Vasthouden · accu strippen (€${spec.battery})`]);
      this.hud.prompt(lines, spec.name);
    } else this.hud.prompt(null);

    // E (hold): strip the battery
    const canStrip = b && b.battery && p.backpack.length < p.capacity && !p.bike;
    if (canStrip && input.use) {
      this.hold += dt;
      if (this.hold >= this.mods.stripTime) {
        if (b.alarm && !b.alarmed) { b.alarmed = true; this.onAlarm?.(b); }
        this.bikes.removeBattery(b);
        p.backpack.push({ type: b.type, value: TYPES[b.type].battery });
        this.stats.batteries++;
        this.world.audio?.play('strip', b.x, b.z);
        this.noise(b.x, b.z, 4);
        this.hud.toast(`Accu binnen · +€${TYPES[b.type].battery} waard bij de heler`);
        this.hold = 0;
      }
    } else this.hold = 0;
    this.hud.holdProgress(this.hold / this.mods.stripTime);
  }
}
