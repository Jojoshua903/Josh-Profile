import { makeHuman, poseStand } from './humans.js';

// Holding up Tank & Go (world.js tankstation). Weapon out at the till, G: the cashier puts their
// hands up and empties the till into a bag, which takes HOLD seconds. Stay there with the weapon
// out until it's done. Walk off or put it away and it's over, and the alarm goes. After a few
// seconds the cashier has already pressed the silent alarm (one star); when you get the money
// the shop calls it in as well (another star). Then the till is empty for a while (COOL).
const REACH = 3.2, HOLD = 6, ALARM_AT = 2.5, COOL = 240;
const euro = n => '€' + Math.round(n).toLocaleString('nl-NL');

export class GasStation {
  constructor({ scene, world, player, police, hud, audio, economy }) {
    Object.assign(this, { scene, world, player, police, hud, audio, economy });
    this.cool = 0; this.job = null; this.told = false;
    this.useSpot(world.spots.tank);
  }
  // the station on this map (the low-poly city has its own); the cashier goes along
  useSpot(spot) {
    this.spot = spot || null; this.job = null;
    if (!spot) { if (this.cashier) this.cashier.root.visible = false; return; }
    if (!this.cashier) {
      this.cashier = makeHuman({ skin: '#c89b78', hair: '#3a2a1e', shirt: '#d4231a', pants: '#1c1c1c', shoes: '#111', hat: 'cap', capColor: '#d4231a' });
      this.scene.add(this.cashier.root);
    }
    const k = spot.keeper;
    this.cashier.root.position.set(k.x, 0, k.z); this.cashier.root.rotation.y = k.rot; this.cashier.root.visible = true;
  }
  dist() { const p = this.player.position, t = this.spot.till; return Math.hypot(p.x - t.x, p.z - t.z); }
  near() { return !!this.spot && !this.player.bike && this.dist() < REACH; }

  // G with a weapon: true if this was the hold-up (else the street robbery goes on, npcs.js)
  start(weapon) {
    if (!this.near() || this.job) return !!this.job;
    if (this.cool > 0) { this.hud.toast('"De kassa is leeg! Ze zijn hier net al geweest!"'); return true; }
    this.job = { t: 0, weapon, alarm: false };
    this.hud.toast('Overval! Blijf bij de kassa met je wapen tot alles in de tas zit');
    this.audio?.play('miss', this.spot.till.x, this.spot.till.z);
    return true;
  }
  stop(msg) {
    this.job = null; this.hud.holdProgress(0);
    if (msg) this.hud.toast(msg);
  }

  update(dt, armed, t) {
    this.cool = Math.max(0, this.cool - dt);
    if (!this.spot) return;
    const h = this.cashier, j = this.job;
    poseStand(h, t);
    if (!j) {
      if (this.near() && !this.told) { this.told = true; this.hud.toast('Tank & Go · met een wapen in je hand: G = overvallen'); }
      return;
    }
    // hands up while it lasts
    h.arms[0].shoulder.rotation.set(-Math.PI + .25, 0, -.25); h.arms[0].elbow.rotation.set(-.3, 0, 0);
    h.arms[1].shoulder.rotation.set(-Math.PI + .25, 0, .25); h.arms[1].elbow.rotation.set(-.3, 0, 0);
    if (this.police.bustT > 0) { this.stop(); return; }
    const pos = this.player.position.clone();
    if (!armed || this.dist() > REACH * 1.8) {
      if (!j.alarm) this.police.report(pos, 1);
      this.cool = 60;
      this.stop('Overval mislukt · de caissière drukt op de alarmknop');
      return;
    }
    j.t += dt;
    this.hud.holdProgress(Math.min(1, j.t / HOLD));
    if (j.t > ALARM_AT && !j.alarm) {
      j.alarm = true;
      this.police.report(pos, 1);
      this.hud.toast("Stil alarm! De BOA's zijn onderweg, nog even…");
      this.audio?.play('radio', pos.x, pos.z);
    }
    if (j.t >= HOLD) {
      const loot = (350 + Math.random() * 550) * (j.weapon === 'gun' ? 1.3 : 1), e = this.economy;
      e.cash += Math.round(loot); e.earned = (e.earned || 0) + Math.round(loot); e.save?.();
      this.hud.cash(e.cash, true);
      this.police.report(pos, 1);
      this.cool = COOL;
      this.stop();
      this.hud.passed?.('Overval geslaagd', `+${euro(loot)} · wegwezen!`);
      this.audio?.play('bell', pos.x, pos.z);
    }
  }
}
