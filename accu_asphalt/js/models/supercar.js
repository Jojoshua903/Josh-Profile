import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { mergeColored, box, cyl } from '../geo.js';
import { sideExtrude, wheelGeometry, carMaterials, WHEEL_R } from './car.js';

// A mid-engined supercar for the title screen, built the same way as the saloon (car.js):
// a low wedge profile with wheel arches, extruded and bevelled, a glass canopy set far back,
// a ducktail with a wing, slit lights and fat rear tyres. Front at +z, 4.7 m long, 2 m wide.
const FRONT = 1.42, REAR = -1.38, TRACK = .9;
const BLACK = '#0b0c0e', CARBON = '#17191c', CHROME = '#c9ced3';

function bodyShape() {
  const s = new THREE.Shape(), y0 = .26, ar = .41;
  s.moveTo(-2.2, y0);
  for (const wz of [REAR, FRONT]) { s.lineTo(wz - ar, y0); s.absarc(wz, WHEEL_R, ar, Math.PI, 0, true); }
  s.lineTo(2.18, y0);
  s.quadraticCurveTo(2.36, y0, 2.38, .38);        // splitter nose
  s.quadraticCurveTo(2.3, .6, 1.9, .7);           // low nose
  s.quadraticCurveTo(1.45, .82, .95, .86);        // front wings and bonnet
  s.lineTo(-1.2, .92);                            // belt line
  s.quadraticCurveTo(-1.8, .99, -2.12, .97);      // engine cover
  s.lineTo(-2.32, .94);                           // ducktail
  s.quadraticCurveTo(-2.36, .6, -2.3, .4);
  s.quadraticCurveTo(-2.28, y0, -2.2, y0);
  return s;
}
function canopyShape() {
  const s = new THREE.Shape();
  s.moveTo(.92, .85);
  s.quadraticCurveTo(.35, 1.06, -.1, 1.15);       // steep raked screen
  s.quadraticCurveTo(-.55, 1.19, -.95, 1.11);
  s.quadraticCurveTo(-1.35, .99, -1.72, .93);     // long glass over the engine
  s.lineTo(.92, .85);
  return s;
}
function roofShape() {
  const s = new THREE.Shape();
  s.moveTo(.02, 1.13);
  s.quadraticCurveTo(-.45, 1.2, -.92, 1.11);
  s.lineTo(-.96, 1.07);
  s.quadraticCurveTo(-.45, 1.16, .02, 1.09);
  return s;
}

let GEO = null;
function geometry() {
  if (GEO) return GEO;
  const W = '#ffffff';
  const paint = [[sideExtrude(bodyShape(), 2.0, .07), W], [sideExtrude(roofShape(), 1.36, .04, 8), W]];
  for (const sx of [-1, 1]) paint.push([box(.18, .1, .12, sx * 1.06, .92, .7), W]);              // mirrors
  const glass = [[sideExtrude(canopyShape(), 1.56, .04, 10), W]];

  const trim = [
    [box(1.96, .04, .32, 0, .25, 2.22), CARBON],                                                   // front splitter
    [box(1.7, .14, .3, 0, .3, -2.18), CARBON],                                                     // diffuser
    [box(1.9, .035, .38, 0, 1.17, -2.02), CARBON],                                                 // rear wing
    [box(1.4, .2, .5, 0, .9, .45), '#202326'],                                                     // dashboard
    [box(.9, .12, .05, 0, .42, 2.33), BLACK],                                                      // nose intake
  ];
  for (const sx of [-1, 1]) {
    trim.push([box(.05, .24, .09, sx * .55, 1.04, -2.02), CARBON]);                                // wing posts
    trim.push([box(.04, .26, .72, sx * 1.0, .58, -.55), BLACK]);                                   // side intake
    trim.push([box(.05, .1, 2.0, sx * .99, .27, 0), CARBON]);                                      // side skirt
    trim.push([box(.07, .04, .1, sx * .98, .9, .7), CARBON]);                                      // mirror stalk
    trim.push([cyl(.06, .06, .14, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(sx * .22, .36, -2.3), CHROME]);   // exhausts
    for (const wz of [FRONT, REAR]) {                                                              // line the wheel wells
      trim.push([new THREE.CylinderGeometry(.42, .42, .5, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(sx * .74, WHEEL_R, wz), '#090a0b']);
      trim.push([box(.02, .45, .86, sx * .48, .5, wz), '#090a0b']);
    }
  }
  for (let k = 0; k < 6; k++) trim.push([box(1.1, .015, .05, 0, .985, -1.82 - k * .07), BLACK]); // engine louvres

  const head = [], tail = [];
  for (const sx of [-1, 1]) head.push([box(.46, .045, .14).rotateX(-.35).translate(sx * .62, .62, 2.12), '#f4f8ff']);
  tail.push([box(1.82, .045, .05, 0, .86, -2.33), '#ff2216']);                                     // full-width light bar
  GEO = { paint: mergeColored(paint), glass: mergeColored(glass), trim: mergeColored(trim), head: mergeColored(head), tail: mergeColored(tail) };
  return GEO;
}

export function makeSupercar(color = '#ff5a00') {
  const g = geometry(), mats = carMaterials({ color, glassOpacity: .42 });
  mats.paint.metalness = .45; mats.paint.roughness = .25;
  const group = new THREE.Group();
  for (const k of ['paint', 'glass', 'trim', 'head', 'tail']) {
    const m = new THREE.Mesh(g[k], mats[k]); m.castShadow = k !== 'glass'; group.add(m);
  }
  mats.head.color.setScalar(1.8); mats.tail.color.setScalar(1.2);
  const wg = wheelGeometry(), wm = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .35 });
  const wheels = [];
  for (const wz of [FRONT, REAR]) for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(wg, wm); w.castShadow = true;
    w.position.set(sx * TRACK, WHEEL_R, wz);
    if (wz === REAR) w.scale.x = 1.5;                                                              // fat rear tyres
    group.add(w); wheels.push(w);
  }
  return { group, wheels, mats };
}
