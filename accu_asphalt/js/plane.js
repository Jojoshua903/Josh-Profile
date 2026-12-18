import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { carMaterials } from './models/car.js';
import { mergeColored, box, tube } from './geo.js';
import { lineC, HWY_Z } from './world.js';

// A small high-wing sports plane (like a Cessna) you can steal and fly. Same handles as a car model
// (cars.js drives it: { group, wheels, mats, lights }), plus the propeller. Arcade flying:
//   W / S      throttle up / down (S on the ground brakes)
//   A / D      on the ground: steer the nose wheel; in the air: bank, and the plane turns with it
//   Space      nose up: at take-off speed (about 95 km/h) she lifts off
//   Shift      nose down
// Too slow in the air and she stalls (the nose drops and she sinks). Touch down gently and level
// and you roll out; hit the ground hard, steep or banked, a building or the sea and she crashes:
// you're thrown clear, hurt, and the wreck burns and explodes (cardamage.js). F only on the ground.
const Wt = '#ffffff';
const parts = (group, mats, sets) => {
  for (const [k, list] of Object.entries(sets)) if (list.length) {
    const m = new THREE.Mesh(mergeColored(list), mats[k]); m.castShadow = k !== 'glass'; group.add(m);
  }
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makePlane(color, stripe = '#c0392b') {
  const mats = carMaterials({ color, glassOpacity: .5 }), group = new THREE.Group();
  const along = (rt, rb, len, x, y, z, seg = 14) => new THREE.CylinderGeometry(rt, rb, len, seg).rotateX(Math.PI / 2).translate(x, y, z);
  parts(group, mats, {
    paint: [
      [box(1.16, 1.2, 2.5, 0, 1.38, .55), Wt],                                     // cabin
      [along(.5, .56, .9, 0, 1.3, 2.2), Wt], [along(.36, .5, .5, 0, 1.28, 2.85), Wt],   // engine cowling
      [along(.2, .58, 3.8, 0, 1.45, -2.25), Wt],                                   // tail boom, narrowing to the back
      [box(10.6, .12, 1.5, 0, 2.06, .55), Wt],                                     // the high wing
      [box(3.5, .08, .9, 0, 1.55, -4.05), Wt],                                     // tailplane
      [box(.09, 1.3, 1.1, 0, 2.2, -4.1), Wt], [box(.09, .5, .6, 0, 1.75, -3.45), Wt],   // fin
      [box(.5, .2, .7, -1.12, .55, .25), Wt], [box(.5, .2, .7, 1.12, .55, .25), Wt],   // wheel spats
    ],
    trim: [
      [box(1.18, .12, 2.52, 0, 1.0, .55), stripe], [box(.1, .14, 3.2, -.29, 1.45, -2.0).rotateY(.04), stripe], [box(.1, .14, 3.2, .29, 1.45, -2.0).rotateY(-.04), stripe],   // cheat line
      [box(.6, .13, 1.52, -5, 2.06, .55), stripe], [box(.6, .13, 1.52, 5, 2.06, .55), stripe],                 // wing tips
      [box(.1, .4, 1.12, 0, 2.7, -4.1), stripe],                                                                // fin tip
      ...[-1, 1].map(s => [tube(V(s * .55, .95, .7), V(s * 2.7, 2.0, .7), .045, 6), '#9aa0a6']),               // wing struts
      ...[-1, 1].map(s => [tube(V(s * .5, .85, .3), V(s * 1.1, .35, .25), .05, 6), '#6b7075']),                // main gear legs
      [tube(V(0, .85, 2.1), V(0, .3, 2.2), .05, 6), '#6b7075'],
      ...[[-1.12, .32, .25], [1.12, .32, .25], [0, .26, 2.2]].map(([x, y, z]) => [new THREE.CylinderGeometry(y, y, .16, 14).rotateZ(Math.PI / 2).translate(x, y, z), '#1a1c1e']),
      [box(.9, .5, .4, 0, 1.1, -.6), '#3a3f45'], [box(.4, .5, .5, -.25, 1.05, .9), '#2b2f33'], [box(.4, .5, .5, .25, 1.05, .9), '#2b2f33'],   // seats inside
      [box(.08, .08, .5, 0, 1.4, -5.9), '#2b2f33'],
    ],
    glass: [
      [box(1.04, .58, .05).rotateX(-.55).translate(0, 1.72, 1.82), Wt],
      [box(.04, .5, 1.5, -.59, 1.6, .5), Wt], [box(.04, .5, 1.5, .59, 1.6, .5), Wt],
    ],
    head: [[box(.18, .1, .05, -1.6, 2.0, 1.31), '#fff'], [box(.18, .1, .05, 1.6, 2.0, 1.31), '#fff']],     // landing lights in the wing
    tail: [[box(.08, .08, .3, 5.32, 2.06, .55), '#f22'], [box(.08, .08, .3, -5.32, 2.06, .55), '#3f3'], [box(.1, .1, .1, 0, 2.88, -4.6), '#fff']],   // nav lights
  });
  // the propeller: spinner and two blades, turned by the throttle
  const prop = new THREE.Group(); prop.position.set(0, 1.28, 3.12); group.add(prop);
  prop.add(new THREE.Mesh(mergeColored([[new THREE.ConeGeometry(.17, .34, 12).rotateX(Math.PI / 2), stripe], [box(.13, 1.9, .03, 0, 0, -.05), '#1f2226']]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 })));
  const lights = (on, brake = 0) => { mats.head.color.setScalar(on ? 2.4 : .5); mats.tail.color.setScalar(on ? 1.8 : .6); };
  return { group, wheels: [], mats, lights, prop, plane: true };
}

// the planes in the city: one on the A42, just past exit 6, nose east along the slow lane: the
// whole motorway is your runway
export function parkedPlanes(scene) {
  const out = [];
  for (const [x, z, rot, color] of [[lineC(0) + 22, lineC(HWY_Z) + 5.55, Math.PI / 2, '#eef0f2']]) out.push(planeAt(scene, x, z, rot, color));
  return out;
}
export function planeAt(scene, x, z, rot, color, y = 0) {
  const m = makePlane(color);
  m.group.position.set(x, y, z); m.group.rotation.order = 'YXZ'; m.group.rotation.y = rot; scene.add(m.group);
  return { x, z, y, rot, color, kind: 'vliegtuig', model: m, dyn: m.group, free: true, plane: true, planeSpot: true };
}

// ---------- flying (cars.js drive() hands over here) ----------
const THRUST = 13, VMAX = 64, VR = 26, VSTALL = 23, G = 9.8, CEIL = 260;
const ease = (v, to, k, dt) => v + (to - v) * Math.min(1, dt * k);
export function flyPlane(ct, dt, input) {
  const c = ct.car, p = ct.player, w = ct.world, hp = c.hp ?? 100, weak = hp < 40 ? .6 + .4 * hp / 40 : 1;
  c.y ??= 0; c.pitch ??= 0; c.roll ??= 0; c.thr ??= 0; c.air ??= false;
  c.dyn.rotation.order = 'YXZ';
  const sea = !!ct.lowpoly?.seaAt(c.x, c.z);
  const gnd = sea ? -1 : Math.max(0, w.groundAt ? w.groundAt(c.x, c.z, c.y + .6) : 0);
  // throttle, then speed: thrust against air drag (and gravity when climbing), rolling friction on the ground
  if (input.fwd) c.thr = Math.min(1, c.thr + dt * .7);
  if (input.back) c.thr = Math.max(0, c.thr - dt * .9);
  let v = ct.speed;
  v += (THRUST * weak * c.thr - THRUST * (v / VMAX) ** 2 - (c.air ? G * Math.sin(c.pitch) : 0)) * dt;
  if (!c.air) v -= (input.back && c.thr === 0 ? 9 : .6) * Math.sign(v) * dt;
  v = Math.max(0, Math.min(VMAX * 1.15, v));
  const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  if (!c.air) {
    // on the ground: the nose wheel steers, Space rotates once you're fast enough
    c.rot += steer * 1.1 * Math.min(1, v / 6) * (1 - Math.min(.7, v / 60)) * dt;
    c.roll = ease(c.roll, 0, 6, dt);
    if (input.hand && v > VR) c.pitch = Math.min(.3, c.pitch + dt * .45);
    else c.pitch = ease(c.pitch, 0, 4, dt);
    if (c.pitch > .08 && v > VR) { c.air = true; ct.hud.toast('Opgestegen! Spatie / Shift: neus omhoog / omlaag · A/D: bochten'); }
  } else {
    // in the air: pitch with Space / Shift, bank with A/D (the bank turns her), stall when slow
    if (input.hand) c.pitch += dt * .7; else if (input.sprint) c.pitch -= dt * .8; else c.pitch = ease(c.pitch, .02, .5, dt);
    if (v < VSTALL) c.pitch -= (VSTALL - v) * .05 * dt;
    c.pitch = Math.max(-.65, Math.min(.55, c.pitch));
    c.roll = ease(c.roll, steer * .75, 2.2, dt);
    c.rot += G * Math.tan(c.roll) / Math.max(18, v) * dt;
  }
  ct.speed = v;
  const cp = Math.cos(c.pitch), sink = c.air ? Math.max(0, VSTALL - v) * .9 : 0;
  const vy = c.air ? v * Math.sin(c.pitch) - sink : 0;
  const nx = c.x + Math.sin(c.rot) * cp * v * dt, nz = c.z + Math.cos(c.rot) * cp * v * dt;
  let ny = Math.min(CEIL, c.y + vy * dt);
  // a building in the way (or a wall on the runway)
  if (w.blockedCam(nx, ny + 1.1, nz) || w.blockedCam(nx + Math.sin(c.rot) * 3, ny + 1.3, nz + Math.cos(c.rot) * 3)) {
    if (v > 9 || c.air) return crash(ct, c, 'Tegen een gebouw gevlogen!');
    ct.speed = 0; return show(ct, c, p, gnd);
  }
  c.x = nx; c.z = nz;
  if (c.air && ny <= gnd) {
    // touching down: gentle, level and nose up a little = landing; anything else = crash
    if (sea) return crash(ct, c, 'In zee gestort!');
    if (-vy > 6.5 || Math.abs(c.roll) > .35 || c.pitch < -.2) return crash(ct, c, 'Neergestort!');
    c.air = false; ny = gnd; c.pitch = Math.max(0, c.pitch); ct.hud.toast('Geland · S remt · F uitstappen als je stilstaat');
  }
  if (!c.air) ny = gnd;
  c.y = ny;
  return show(ct, c, p, gnd);
}
function show(ct, c, p, gnd) {
  c.dyn.position.set(c.x, c.y, c.z);
  c.dyn.rotation.set(-c.pitch, c.rot, -c.roll);
  if (c.model.prop) c.model.prop.rotation.z += (6 + c.thr * 70) * (1 / 60);
  c.model.lights(true);
  p.position.set(c.x, c.y, c.z); p.heading = c.rot;
  ct.audio.wind?.(ct.speed * .7);
  const kmhNow = Math.round(ct.speed * 3.6);
  ct.hud.speedo(kmhNow, c.air ? '✈' : c.thr > 0 ? 'D' : 'N');
  ct.hud.carHp?.(c.hp ?? 100);
  ct.hud.prompt(c.air
    ? [['↑', `${Math.round(c.y - Math.max(0, gnd))} m hoog · ${Math.round(c.thr * 100)}% gas`], ['Spatie', 'neus omhoog'], ['Shift', 'neus omlaag'], ['A/D', 'bochten']]
    : [['W', `gas · ${Math.round(c.thr * 100)}%`], ['Spatie', kmhNow > 90 ? 'opstijgen!' : 'opstijgen vanaf 95 km/u'], ['F', 'uitstappen']]);
  return true;
}
// a crash: you're thrown clear and hurt, the wreck ends up on the ground and burns
function crash(ct, c, msg) {
  const p = ct.player, w = ct.world, sea = !!ct.lowpoly?.seaAt(c.x, c.z);
  const gnd = sea ? -1 : Math.max(0, w.groundAt ? w.groundAt(c.x, c.z, c.y + .6) : 0);
  c.air = false; c.y = Math.max(0, gnd); c.pitch = 0; c.roll = 0; c.thr = 0; ct.speed = 0;
  c.dyn.position.set(c.x, c.y, c.z); c.dyn.rotation.set(0, c.rot, 0);
  ct.exit(true);
  const q = sea ? ct.lowpoly.shoreNear(c.x, c.z, 40) : null;
  p.position.set(q ? q.x : c.x + Math.cos(c.rot) * 4, q ? q.y : c.y, q ? q.z : c.z - Math.sin(c.rot) * 4);
  if (p.hp != null) { p.hp = Math.max(5, p.hp - 45); p.safeT = 0; ct.hud.lives?.(p.hp, 100, true); }
  c.hp = 0;
  if (!sea) ct.damage.ignite(c); else { c.gone = true; ct.scene.remove(c.dyn); }
  ct.audio.play('boom', c.x, c.z);
  ct.hud.toast(msg + (sea ? ' Je zwemt naar de kant' : ' Je bent eruit geslingerd · wegwezen, hij vliegt in brand!'));
  return true;
}
