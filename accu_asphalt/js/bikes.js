import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { N, B, blockMin, districtAt, roadOk } from './world.js';
import { mergeColored } from './geo.js';
import { warpMatrix } from './warp.js';

// max = top speed (m/s) with battery, flat = top speed without, accel in m/s², turn in rad/s.
// A BOA (phase 3) will ride ~9 m/s: faster than walking and the old bikes, slower than e-bike/fatbike.
export const TYPES = {
  oma:   { name: 'Omafiets',            max: 6.5,  flat: 6.5, accel: 2.4, turn: 1.9, value: 20,  battery: 0,   lock: { zone: .24, hits: 1, speed: .7 },  noise: 7,  colors: ['#1c1c1c', '#22302a', '#3b2a20', '#2a2a3a'] },
  stad:  { name: 'Stadsfiets',          max: 8,    flat: 8,   accel: 3.2, turn: 2.2, value: 45,  battery: 0,   lock: { zone: .2,  hits: 1, speed: .85 }, noise: 9,  colors: ['#5b6b7a', '#8a2d2d', '#2f5b4a', '#c8c2b5', '#333a40'] },
  ebike: { name: 'E-bike',              max: 11,   flat: 6,   accel: 4.5, turn: 2.1, value: 260, battery: 110, lock: { zone: .13, hits: 2, speed: 1.1 }, noise: 14, colors: ['#d9d6cf', '#2f3b4a', '#7d8a92', '#1f4f6a'] },
  fat:   { name: 'Fatbike (opgevoerd)', max: 13.5, flat: 5.5, accel: 6,   turn: 2.4, value: 380, battery: 160, lock: { zone: .09, hits: 3, speed: 1.4 }, noise: 20, colors: ['#151515', '#c23b22', '#e3b11c', '#2c6e49'] },
};

// ---------- geometry ----------
const P = (z, y, x = 0) => new THREE.Vector3(x, y, z);
function tube(a, b, r) {
  const mid = a.clone().add(b).multiplyScalar(.5), d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(mid.x, mid.y, mid.z);
}
const boxAt = (w, h, d, p) => new THREE.BoxGeometry(w, h, d).translate(p.x, p.y, p.z);
function merge(parts) {
  const geos = parts.map(g => g.index ? g.toNonIndexed() : g);
  const n = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  return out;
}

function buildGeo(type) {
  const fat = type === 'fat', step = type === 'oma' || type === 'stad', ebike = type === 'ebike';
  const R = fat ? .33 : .35, r = fat ? .035 : .024;
  const rear = P(-.55, R), front = P(.56, R), bb = P(0, R + .02), seatTop = P(-.12, .84), head = P(.43, .88), headLow = P(.47, .7);
  const frame = [tube(bb, seatTop, r), tube(headLow, head, r * 1.15), tube(bb, rear, r * .8), tube(seatTop, rear, r * .8), tube(headLow, front, r)];
  if (step) frame.push(tube(bb, headLow, r), tube(P(.03, .47), head, r));
  else frame.push(tube(bb, head, r * (fat ? 1.6 : 1.25)), tube(seatTop, head, r));
  if (type === 'oma') frame.push(boxAt(.36, .05, .5, P(-.36, .62)));            // chain guard
  if (fat) frame.push(boxAt(.09, .1, .42, P(.2, .58)).rotateX(.0));             // downtube battery housing

  // everything else gets its own colour, merged into one vertex-coloured mesh
  const TIRE = '#151515', RIM = fat ? '#222' : '#b8bcc0', SPOKE = '#c9ccd0', BLACK = '#1c1d20', CHROME = '#9aa0a6';
  // one wheel around its own axle, so moving bikes can spin it
  const wheelParts = (y, z) => {
    const w = [];
    w.push([new THREE.TorusGeometry(R, fat ? .085 : .032, 6, 24).rotateY(Math.PI / 2).translate(0, y, z), TIRE]);
    w.push([new THREE.TorusGeometry(R - (fat ? .07 : .035), .012, 4, 24).rotateY(Math.PI / 2).translate(0, y, z), RIM]);
    w.push([new THREE.CylinderGeometry(.03, .03, .12, 8).rotateZ(Math.PI / 2).translate(0, y, z), CHROME]);
    for (let k = 0; k < (fat ? 0 : 14); k++) {
      const a = k / 14 * Math.PI * 2, len = R - .04;
      w.push([new THREE.BoxGeometry(.004, len, .004).translate(0, len / 2, 0).rotateX(a).translate((k % 2 ? .025 : -.025), y, z), SPOKE]);
    }
    if (fat) {
      w.push([new THREE.CylinderGeometry(R - .08, R - .08, .02, 16).rotateZ(Math.PI / 2).translate(0, y, z), '#3a3a3a']);
      // mag-wheel spokes: without them a spinning disc looks the same as a still one
      for (let k = 0; k < 5; k++) for (const s of [-1, 1])
        w.push([new THREE.BoxGeometry(.012, R - .1, .05).translate(0, (R - .1) / 2, 0).rotateX(k / 5 * Math.PI * 2).translate(s * .016, y, z), '#8a8d92']);
    }
    w.push([new THREE.BoxGeometry(.03, .02, .02).translate(0, R - .05, 0).translate(.03, y, z), '#e0a020']);   // spoke reflector
    return w;
  };
  const d = [];
  for (const w of [rear, front])
    if (!fat) d.push([new THREE.TorusGeometry(R + .05, .02, 4, 14, Math.PI * .6).rotateZ(Math.PI * .2).rotateY(Math.PI / 2).translate(0, R, w.z), type === 'oma' ? BLACK : '#2a2a2e']);
  // drivetrain: chainring, cranks, pedals, chain
  d.push([new THREE.TorusGeometry(.09, .012, 4, 18).rotateY(Math.PI / 2).translate(.07, bb.y, 0), CHROME]);
  for (const s of [1, -1]) {
    d.push([boxAt(.02, .17, .03, P(0, bb.y - s * .085, s * .1)), BLACK]);
    d.push([boxAt(.1, .025, .06, P(0, bb.y - s * .17, s * .15)), '#2a2a2a']);
  }
  d.push([boxAt(.008, .008, .56, P(-.27, bb.y + .08, .07)), '#444'], [boxAt(.008, .008, .56, P(-.27, bb.y - .06, .07)), '#444']);
  // saddle, seatpost, stem, bars, grips
  d.push([tube(seatTop, P(-.14, .92), .014), CHROME]);
  d.push([boxAt(.16, .06, .27, P(-.14, .94)), type === 'oma' ? '#3b2516' : BLACK]);
  d.push([tube(head, P(.39, 1.05), .02), CHROME]);
  if (step) d.push([tube(P(.39, 1.05, -.3), P(.32, 1.06, -.3), .015), CHROME], [tube(P(.39, 1.05, .3), P(.32, 1.06, .3), .015), CHROME]);
  d.push([boxAt(.6, .03, .03, P(.39, 1.05)), CHROME]);
  for (const s of [-1, 1]) d.push([boxAt(.1, .04, .04, P(step ? .32 : .39, 1.06, s * .3)), BLACK]);
  // lights, reflector, kickstand, bell
  d.push([new THREE.CylinderGeometry(.035, .03, .07, 10).rotateX(Math.PI / 2).translate(0, .9, .5), '#e8e8e8']);
  d.push([new THREE.CircleGeometry(.03, 10).translate(0, .9, .536), '#fff7c0']);
  d.push([boxAt(.07, .04, .02, P(-.66, .76)), '#c0392b']);
  d.push([tube(P(-.1, bb.y), P(-.25, .02, .12), .012), CHROME]);
  d.push([new THREE.SphereGeometry(.025, 8, 6).translate(-.22, 1.07, .4), CHROME]);
  // rear rack (not on the fatbike) and front crate on city bikes
  if (!fat) d.push([boxAt(.18, .022, .42, P(-.42, .72)), '#2e2f33'], [tube(rear, P(-.62, .72), .012), '#2e2f33'], [tube(P(-.3, .72), seatTop, .01), '#2e2f33']);
  else d.push([boxAt(.14, .02, .3, P(-.45, .76)), '#2e2f33']);
  if (step) {
    const wood = type === 'oma' ? '#8a6d4b' : '#3a3d42';
    d.push([boxAt(.36, .03, .3, P(.72, .8)), wood]);
    for (const s of [-1, 1]) { d.push([boxAt(.02, .2, .3, P(.72, .9, s * .17)), wood]); d.push([boxAt(.36, .2, .02, P(.72 + s * .14, .9)), wood]); }
  }
  if (ebike || fat) d.push([boxAt(.07, .04, .05, P(.39, 1.08, -.08)), '#0d0d0d'], [boxAt(.05, .01, .035, P(.39, 1.103, -.08)), '#3ddc84']);
  if (fat) d.push([boxAt(.12, .14, .14, P(-.55, R)), '#1a1a1a']);                 // hub motor
  // dark = without wheels (moving bikes add two spinning ones); parked = with wheels baked in
  return {
    frame: merge(frame), dark: mergeColored(d), wheel: mergeColored(wheelParts(0, 0)), R, axles: [rear.z, front.z],
    parked: mergeColored([...d, ...wheelParts(R, rear.z), ...wheelParts(R, front.z)]),
  };
}
export const GEO = Object.fromEntries(Object.keys(TYPES).map(t => [t, buildGeo(t)]));
export const BATTERY_GEO = merge([boxAt(.14, .11, .36, P(-.42, .79)), boxAt(.145, .025, .08, P(-.3, .82))]);
export const MAT = {
  dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 }),
  battery: new THREE.MeshStandardMaterial({ color: '#2a323a', roughness: .5, emissive: '#0c3a1a', emissiveIntensity: .6 }),
  frame: () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .45, metalness: .2 }),
};

// A complete bike as a small group, for bikes that move (player, traffic, BOAs).
export function makeBikeMesh(type, color, battery) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(GEO[type].frame, MAT.frame()); f.material.color.set(color);
  const d = new THREE.Mesh(GEO[type].dark, MAT.dark);
  g.add(f, d);
  g.userData.wheels = GEO[type].axles.map(z => {
    const w = new THREE.Mesh(GEO[type].wheel, MAT.dark);
    w.position.set(0, GEO[type].R, z); g.add(w);
    return w;
  });
  if (TYPES[type].battery) { const b = new THREE.Mesh(BATTERY_GEO, MAT.battery); b.visible = battery; g.add(b); g.userData.battery = b; }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// Roll the wheels: crank is the pedal phase (distance / .35 / 1.8), so the wheel turns 1.8× as fast.
export function spinBike(g, crank) {
  const ws = g?.userData.wheels; if (!ws) return;
  const a = crank * 1.8 * .35 / GEO_R(g);
  for (const w of ws) w.rotation.x = a;
}
const GEO_R = g => g.userData.wheels[0].position.y;

// ---------- parked bikes (instanced) ----------
function weighted(rand, w) {
  let r = rand() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(w)) if ((r -= v) <= 0) return k;
  return Object.keys(w)[0];
}
const MIX = {
  dorp:    { w: { stad: .5, oma: .3, ebike: .15, fat: .05 }, locked: .8 },  // Het Dorp: old granny bikes, often not even locked
  stad:    { w: { ebike: .5, fat: .25, stad: .25 }, locked: .9 },           // De Rijke Stad: expensive and locked
  villa:   { w: { ebike: .65, fat: .2, stad: .15 }, locked: .55 },          // on the drive, behind the hedge: who would take it?
  vinex:   { w: { stad: .55, oma: .2, ebike: .2, fat: .05 }, locked: .85 },
  centrum: { w: { stad: .45, ebike: .35, fat: .15, oma: .05 }, locked: .55 },
  station: { w: { ebike: .45, fat: .3, stad: .25 }, locked: 1 },
  cinema:  { w: { ebike: .5, stad: .3, fat: .2 }, locked: .9 },      // just parked: batteries still on
  shop:    { w: { ebike: .55, fat: .45 }, locked: 1 },                // the fietsenmaker's stock
};

export class Bikes {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.rand = world.rand;
    this.list = [];
    this.spawnAll();
    this.buildInstances();
  }

  add(district, x, z, rot, extra) {
    const mix = MIX[district], type = weighted(this.rand, mix.w), spec = TYPES[type];
    this.list.push({
      type, x, z, rot, district,
      color: spec.colors[Math.floor(this.rand() * spec.colors.length)],
      locked: this.rand() < mix.locked, battery: spec.battery > 0 && this.rand() < (district === 'cinema' || district === 'shop' ? 1 : .88),
      mesh: null, inst: -1, batInst: -1, owned: false, present: true, ...extra,
    });
  }

  spawnAll() {
    const w = this.world;
    for (const s of w.bikeSpots) {
      const extra = { pool: s.pool, alarm: s.alarm };
      if (s.kind === 'rack' && s.alongZ) {
        for (let z = s.z1 + .8; z < s.z2 - .5; z += 1.4) if (this.rand() < .7) this.add(s.mix || 'station', s.x + 1, z, Math.PI / 2 + (this.rand() < .5 ? 0 : Math.PI), extra);
      } else if (s.kind === 'rack') {
        for (let x = s.x1 + .8; x < s.x2 - .5; x += 1.4) if (this.rand() < (s.pool ? .75 : .55)) this.add(s.mix || 'station', x, s.z + 1, this.rand() < .5 ? 0 : Math.PI, extra);
      } else {
        const n = s.n ?? (s.r > 12 ? 12 : 6);
        for (let i = 0, tries = 0; i < n && tries < 60; tries++) {
          const a = this.rand() * Math.PI * 2, d = Math.sqrt(this.rand()) * s.r, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
          if (w.blocked(x, .5, z) || w.blocked(x + .9, .5, z) || w.blocked(x - .9, .5, z)) continue;
          this.add(s.mix || 'centrum', x, z, this.rand() * Math.PI * 2, extra); i++;
        }
      }
    }
    // kerbside bikes along the house fronts and shop fronts (not on the canal quay or the motorway)
    for (let ix = 0; ix < N; ix++) for (let iz = 0; iz < N; iz++) {
      const x0 = blockMin(ix), z0 = blockMin(iz), d = districtAt(x0 + B / 2, z0 + B / 2);
      if (d !== 'dorp' && d !== 'stad') continue;
      for (const [kz, line] of [[z0 - .9, iz], [z0 + B + .9, iz + 1]]) {
        if (!roadOk('x', line, ix)) continue;
        const n = d === 'dorp' ? 3 : 4;
        for (let k = 0; k < n; k++) this.add(d, x0 + 4 + this.rand() * (B - 8), kz, Math.PI / 2 + (this.rand() < .5 ? 0 : Math.PI));
      }
    }
  }

  buildInstances() {
    this.inst = {};
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (const type of Object.keys(TYPES)) {
      const bikes = this.list.filter(b => b.type === type);
      if (!bikes.length) continue;
      const frame = new THREE.InstancedMesh(GEO[type].frame, MAT.frame(), bikes.length);
      const dark = new THREE.InstancedMesh(GEO[type].parked, MAT.dark, bikes.length);
      bikes.forEach((b, i) => {
        b.inst = i;
        warpMatrix(m.compose(p.set(b.x, 0, b.z), q.setFromAxisAngle(up, b.rot), s));
        frame.setMatrixAt(i, m); dark.setMatrixAt(i, m); frame.setColorAt(i, col.set(b.color));
      });
      // spokes etc. are too fine to matter in shadows: only the frame casts one (keeps FPS up)
      frame.castShadow = true; dark.castShadow = false;
      for (const im of [frame, dark]) { im.computeBoundingSphere(); im.userData.warped = true; this.scene.add(im); }
      this.inst[type] = { frame, dark };
    }
    const withBat = this.list.filter(b => TYPES[b.type].battery);
    this.batMesh = new THREE.InstancedMesh(BATTERY_GEO, MAT.battery, Math.max(1, withBat.length));
    withBat.forEach((b, i) => {
      b.batInst = i;
      warpMatrix(m.compose(p.set(b.x, 0, b.z), q.setFromAxisAngle(up, b.rot), b.battery ? s : new THREE.Vector3(0, 0, 0)));
      this.batMesh.setMatrixAt(i, m);
    });
    this.batMesh.computeBoundingSphere(); this.batMesh.userData.warped = true;
    this.scene.add(this.batMesh);
  }

  hideInstance(im, i) {
    const m = new THREE.Matrix4().makeScale(0, 0, 0);
    im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true;
  }

  // Bikes that come and go (cinema visitors): show or hide a parked bike in the batch.
  setPresent(b, on) {
    if (b.mesh || b.present === on) return;
    b.present = on;
    const im = this.inst[b.type], m = new THREE.Matrix4();
    if (on) warpMatrix(m.compose(new THREE.Vector3(b.x, 0, b.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot), new THREE.Vector3(1, 1, 1)));
    else m.makeScale(0, 0, 0);
    im.frame.setMatrixAt(b.inst, m); im.dark.setMatrixAt(b.inst, m);
    im.frame.instanceMatrix.needsUpdate = im.dark.instanceMatrix.needsUpdate = true;
    if (b.batInst >= 0) {
      this.batMesh.setMatrixAt(b.batInst, on && b.battery ? m : new THREE.Matrix4().makeScale(0, 0, 0));
      this.batMesh.instanceMatrix.needsUpdate = true;
    }
  }
  pool(name) { return this.list.filter(b => b.pool === name && !b.mesh && !b.owned && !b.counted); }

  // Detach a parked bike from the instanced batch so it can be ridden.
  makeDynamic(b) {
    if (b.mesh) return b.mesh;
    if (b.inst >= 0) { const im = this.inst[b.type]; this.hideInstance(im.frame, b.inst); this.hideInstance(im.dark, b.inst); }
    if (b.batInst >= 0) this.hideInstance(this.batMesh, b.batInst);
    b.mesh = makeBikeMesh(b.type, b.color, b.battery);
    b.mesh.position.set(b.x, 0, b.z); b.mesh.rotation.y = b.rot;
    this.scene.add(b.mesh);
    return b.mesh;
  }

  removeBattery(b) {
    b.battery = false;
    if (b.mesh) b.mesh.userData.battery.visible = false;
    else if (b.batInst >= 0) this.hideInstance(this.batMesh, b.batInst);
  }

  // Own starter bike, unlocked.
  addOwned(type, x, z, rot) {
    const b = { type, x, z, rot, district: 'vinex', color: '#2b3a2f', locked: false, battery: false, mesh: null, inst: -1, batInst: -1, owned: true };
    this.list.push(b); this.makeDynamic(b);
    return b;
  }

  nearest(pos, maxD, skip) {
    let best = null, bd = maxD * maxD;
    for (const b of this.list) {
      if (b === skip || b.riding || b.present === false) continue;
      const d = (b.x - pos.x) ** 2 + (b.z - pos.z) ** 2;
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  topSpeed(b) { const t = TYPES[b.type]; return t.battery && !b.battery ? t.flat : t.max; }
}
