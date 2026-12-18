import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { carMaterials, wheelGeometry, WHEEL_R } from './models/car.js';
import { mergeColored, box, cyl } from './geo.js';
import { lineC, OFF, S } from './world.js';

// The other vehicles: a scooter (snorscooter), a busje (bestelbus) and a speedboat. They have the
// same handles as a car model (models/car.js) so cars.js drives them all: { group, wheels, mats,
// lights, wheelR }. Paint parts are white so the paint material tints them; trim keeps its colour.
const W = '#ffffff';
const parts = (group, mats, sets) => {
  for (const [k, list] of Object.entries(sets)) if (list.length) {
    const m = new THREE.Mesh(mergeColored(list), mats[k]); m.castShadow = k !== 'glass'; group.add(m);
  }
};
const lightsOf = mats => (on, brake = 0) => { mats.head.color.setScalar(on ? 2.2 : .55); mats.tail.color.setScalar(brake ? 3 : on ? 1.4 : .45); };

// ---------- scooter: low floorboard, leg shield, seat over the engine, two small wheels ----------
const SR = .22;
export function makeScooter(color) {
  const mats = carMaterials({ color, glassOpacity: .5 }), group = new THREE.Group();
  parts(group, mats, {
    paint: [[box(.42, .12, 1.0, 0, .3, -.05), W], [box(.44, .62, .16, 0, .62, .46), W], [box(.4, .34, .62, 0, .55, -.42), W],
      [box(.3, .14, .32, 0, .4, .62), W]],                                                    // front mudguard
    trim: [[box(.34, .1, .58, 0, .77, -.38), '#16181b'],                                     // seat
      [cyl(.025, .025, .5, 0, .95, .52, 6).rotateX(-.35), '#2a2d31'], [box(.6, .05, .05, 0, 1.18, .44), '#2a2d31'],   // steering column, bars
      [box(.08, .07, .1, -.32, 1.18, .44), '#111'], [box(.08, .07, .1, .32, 1.18, .44), '#111'],
      [box(.12, .2, .3, .17, .32, -.62), '#3a3d42'], [cyl(.03, .03, .3, .2, .28, -.82, 6).rotateX(Math.PI / 2), '#888']],   // engine, exhaust
    glass: [[box(.36, .26, .02, 0, 1.3, .5).rotateX(-.3), W]],
    head: [[box(.14, .08, .04, 0, 1.08, .55), '#fff']],
    tail: [[box(.16, .05, .04, 0, .72, -.74), '#f22']],
  });
  const wg = new THREE.BufferGeometry().copy(mergeColored([[cyl(SR, SR, .12, 0, 0, 0, 16).rotateZ(Math.PI / 2), '#16181b'], [cyl(.12, .12, .13, 0, 0, 0, 12).rotateZ(Math.PI / 2), '#9aa0a6']]));
  const wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 });
  const wheels = [[.62, true], [-.6, false]].map(([z, front]) => {
    const pivot = new THREE.Group(); pivot.position.set(0, SR, z);
    const spin = new THREE.Mesh(wg, wm); pivot.add(spin); group.add(pivot);
    return { pivot, spin, front };
  });
  return { group, wheels, mats, lights: lightsOf(mats), wheelR: SR, open: true };
}

// ---------- busje: tall box with a short sloping bonnet, sliding door line, roof rack ----------
export function makeVan(color, logo) {
  const mats = carMaterials({ color }), group = new THREE.Group();
  const L = 5.2, Wd = 2.0, H = 2.2;
  parts(group, mats, {
    paint: [[box(Wd, H - .45, 3.7, 0, .45 + (H - .45) / 2, -.65), W],                                 // load box
      [box(Wd, .95, 1.5, 0, .45 + .47, 1.85), W],                                                    // cab nose
      [box(Wd - .04, .7, 1.0, 0, 1.6, 1.0), W]],                                                     // cab above the windscreen line
    trim: [[box(Wd + .04, .32, L, 0, .3, 0), '#2a2d31'],                                              // bumpers and sills
      [box(.02, 1.4, .03, Wd / 2 + .005, 1.2, -.1), '#3a3d42'], [box(.02, 1.4, .03, -Wd / 2 - .005, 1.2, -.1), '#3a3d42'],   // door seams
      [box(1.7, .06, 3.2, 0, H + .05, -.7), '#555a60'],                                              // roof rack
      ...(logo ? [[box(.01, .5, 1.8, Wd / 2 + .01, 1.45, -1.0), logo], [box(.01, .5, 1.8, -Wd / 2 - .01, 1.45, -1.0), logo]] : []),
      [box(.9, .3, .02, 0, .75, 2.61), '#1a1c1f']],                                                  // grille
    glass: [[box(Wd - .12, .78, .04, 0, 1.68, 1.55).rotateX(-.28).translate(0, -.05, .2), W],
      [box(.03, .55, .85, Wd / 2 + .01, 1.65, 1.12), W], [box(.03, .55, .85, -Wd / 2 - .01, 1.65, 1.12), W]],
    head: [[box(.3, .14, .04, .7, .92, 2.61), '#fff'], [box(.3, .14, .04, -.7, .92, 2.61), '#fff']],
    tail: [[box(.14, .4, .04, .88, 1.0, -2.51), '#f22'], [box(.14, .4, .04, -.88, 1.0, -2.51), '#f22']],
  });
  const wg = wheelGeometry(), wm = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .5, roughness: .45 });
  const wheels = [[.92, 1.75, true], [-.92, 1.75, true], [.92, -1.65, false], [-.92, -1.65, false]].map(([x, z, front]) => {
    const pivot = new THREE.Group(); pivot.position.set(x, WHEEL_R, z);
    const spin = new THREE.Mesh(wg, wm); spin.castShadow = true; pivot.add(spin); group.add(pivot);
    return { pivot, spin, front };
  });
  return { group, wheels, mats, lights: lightsOf(mats), wheelR: WHEEL_R };
}

// ---------- speedboat: pointed hull (extruded outline), white deck, windscreen, outboard motor ----------
export function makeBoat(color) {
  const mats = carMaterials({ color, glassOpacity: .45 }), group = new THREE.Group();
  const sh = new THREE.Shape();                                  // outline in (x, -z): stern at z -2.4, bow point at z 2.7
  sh.moveTo(-1, 2.4); sh.lineTo(1, 2.4); sh.lineTo(1.05, -.4); sh.quadraticCurveTo(.8, -2.1, 0, -2.7); sh.quadraticCurveTo(-.8, -2.1, -1.05, -.4); sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, -.25, 0);
  const deck = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2).scale(.92, 1, .92).translate(0, .47, 0);
  parts(group, mats, {
    paint: [[hull.index ? hull.toNonIndexed() : hull, W]],
    trim: [[deck, '#f2efe8'], [box(.9, .55, .5, 0, .78, .25), '#e9e6df'],                                  // console
      [box(1.5, .35, .6, 0, .68, -.9), '#c9b48a'], [box(1.5, .45, .15, 0, .9, -1.2), '#c9b48a'],           // bench
      [box(.4, .8, .45, 0, .55, -2.55), '#202326'], [box(.18, .5, .12, 0, .1, -2.65), '#202326'],          // outboard motor
      [cyl(.03, .03, .3, .25, 1.15, .3, 6), '#888'], [cyl(.12, .12, .04, -.15, 1.1, .3, 12).rotateX(-1), '#16181b']],   // antenna, wheel
    glass: [[box(1.5, .45, .03, 0, 1.18, .55).rotateX(-.45).translate(0, .45, .45), W]],
    head: [[box(.12, .08, .04, 0, .62, 2.3), '#fff']],
    tail: [[box(.1, .06, .04, .6, .6, -2.4), '#f22'], [box(.1, .06, .04, -.6, .6, -2.4), '#3f3']],
  });
  return { group, wheels: [], mats, lights: lightsOf(mats), boat: true };
}

// ---------- the canal through Het Dorp: the only water a boat can use ----------
// world.js: line CANAL_LINE (2) along x, 10 m of water between the quays, from the west edge to the
// motorway (HWY_X 4). A boat must keep its bow, stern and sides inside this box.
export const CANAL = { z: lineC(2), x0: OFF + .8, x1: lineC(4) - S / 2 - 1, half: 4.5 };
export const inCanal = (x, z) => x > CANAL.x0 && x < CANAL.x1 && Math.abs(z - CANAL.z) < CANAL.half;

// boats moored at small jetties along the quays, free to take (the key is in it)
export function mooredBoats(scene) {
  const out = [], spots = [[CANAL.x0 + 26, 1, '#d4231a'], [lineC(1) + 22, -1, '#1f6fd4'], [lineC(3) + 20, 1, '#121417']];
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: .9 });
  for (const [x, s, color] of spots) {
    const m = makeBoat(color), z = CANAL.z + s * 2.6, rot = Math.PI / 2;
    m.group.position.set(x, .02, z); m.group.rotation.y = rot; scene.add(m.group);
    // the jetty: planks from the quay out over the water, two posts
    const j = new THREE.Mesh(new THREE.BoxGeometry(3.4, .12, 1.3), wood); j.position.set(x, .42, CANAL.z + s * 4.35); j.receiveShadow = true; scene.add(j);
    for (const dx of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.3, 8), wood); p.position.set(x + dx, .3, CANAL.z + s * 3.75); scene.add(p); }
    out.push({ x, z, rot, color, kind: 'boot', model: m, dyn: m.group, free: true, boat: true, dock: { x, z: CANAL.z + s * 6.6 } });
  }
  return out;
}

// white foam behind a moving boat: flat rings that spread and fade on the water
export class Wake {
  constructor(scene) {
    this.scene = scene; this.list = [];
    this.geo = new THREE.RingGeometry(.35, .6, 16).rotateX(-Math.PI / 2);
  }
  add(x, z, size, y = 0) {
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: '#f4f8fa', transparent: true, opacity: .55, depthWrite: false }));
    m.position.set(x, y + .07, z); m.scale.setScalar(size); m.userData.t = 0;
    this.scene.add(m); this.list.push(m);
  }
  update(dt) {
    for (const m of this.list) {
      const t = m.userData.t += dt;
      m.scale.multiplyScalar(1 + dt * .9); m.material.opacity = Math.max(0, .55 * (1 - t / 2.2));
      if (t > 2.2) { this.scene.remove(m); m.material.dispose(); }
    }
    this.list = this.list.filter(m => m.userData.t <= 2.2);
  }
}
