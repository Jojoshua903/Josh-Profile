import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { mergeColored, box, cyl } from './geo.js';

// A small low-poly dog for the dog walkers (npcs.js): body, head and tail in one mesh, four legs
// that swing while it trots, and a lead from the owner's hand to its collar.
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
const COATS = [['#7a5230', '#5a3a20'], ['#1c1a18', '#3a3430'], ['#e8e2d4', '#c9bfa8'], ['#c98f4a', '#8a5a2a'], ['#6d6f78', '#4a4c52']];
const LEAD = new THREE.LineBasicMaterial({ color: '#c0392b' });

export function makeDog(rand = Math.random) {
  const [coat, dark] = COATS[Math.floor(rand() * COATS.length)], s = .8 + rand() * .45;
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = .3 * s; root.add(body);
  body.add(new THREE.Mesh(mergeColored([
    [box(.2 * s, .18 * s, .46 * s, 0, 0, 0), coat],
    [box(.17 * s, .16 * s, .2 * s, 0, .1 * s, .3 * s), coat],               // head
    [box(.1 * s, .08 * s, .1 * s, 0, .07 * s, .43 * s), dark],              // snout
    [box(.04 * s, .08 * s, .04 * s, -.06 * s, .2 * s, .27 * s), dark],      // ears
    [box(.04 * s, .08 * s, .04 * s, .06 * s, .2 * s, .27 * s), dark],
    [box(.13 * s, .025 * s, .13 * s, 0, .03 * s, .19 * s), '#c0392b'],      // collar
  ]), MAT));
  const tail = new THREE.Mesh(mergeColored([[cyl(.02 * s, .015 * s, .2 * s, 0, .1 * s, 0, 5), coat]]), MAT);
  tail.position.set(0, .06 * s, -.23 * s); tail.rotation.x = -.7; body.add(tail);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x * .07 * s, -.05 * s, z * .16 * s); body.add(g);
    g.add(new THREE.Mesh(mergeColored([[box(.05 * s, .22 * s, .05 * s, 0, -.11 * s, 0), z > 0 ? coat : dark]]), MAT));
    return { g, k: (x * z > 0 ? 0 : Math.PI) };
  });
  const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), LEAD);
  lead.frustumCulled = false;
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, body, tail, legs, lead, s, x: 0, z: 0, h: 0, phase: rand() * 6 };
}

// follow the owner: trot a little ahead on their right, stop to sniff when they stop
export function updateDog(d, owner, dt, moving, t) {
  const fx = Math.sin(owner.heading), fz = Math.cos(owner.heading);
  const tx = owner.x + fx * 1.15 + fz * .45, tz = owner.z + fz * 1.15 - fx * .45;
  const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
  if (dist > 6) { d.x = tx; d.z = tz; }                          // got left behind (respawn): catch up
  const v = Math.min(dist * 3, 4.5);
  if (dist > .05) { d.x += dx / dist * v * dt; d.z += dz / dist * v * dt; }
  const want = dist > .25 ? Math.atan2(dx, dz) : owner.heading;
  let dh = want - d.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); d.h += dh * Math.min(1, dt * 6);
  d.root.position.set(d.x, 0, d.z); d.root.rotation.y = d.h;
  const go = Math.min(1, v / 1.2);
  d.phase += dt * (4 + v * 5);
  for (const l of d.legs) l.g.rotation.x = Math.sin(d.phase + l.k) * .6 * go;
  d.body.position.y = .3 * d.s + Math.abs(Math.sin(d.phase)) * .025 * go;
  d.body.rotation.x = moving ? 0 : .18 + Math.sin(t * 3) * .05;   // nose down: sniffing a lamppost
  d.tail.rotation.z = Math.sin(t * 14) * .5;
  // the lead: from the owner's right hand to the collar
  const a = d.lead.geometry.attributes.position;
  a.setXYZ(0, owner.x + fz * .25, .82, owner.z - fx * .25);
  a.setXYZ(1, d.x + Math.sin(d.h) * .19 * d.s, .36 * d.s, d.z + Math.cos(d.h) * .19 * d.s);
  a.needsUpdate = true;
}
