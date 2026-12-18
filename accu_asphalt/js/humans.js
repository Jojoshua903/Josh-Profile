import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { mergeColored, box, cyl, sph } from './geo.js';
import { makeHero } from './hero.js';

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
const L1 = .42, L2 = .45;                         // thigh, shin+foot (m)

// capsule hanging down from the joint
const limb = (r, len, x = 0, z = 0) => new THREE.CapsuleGeometry(r, Math.max(.01, len - r * 2), 3, 8).translate(x, -len / 2, z);
const mesh = (parts, shadow) => { const m = new THREE.Mesh(mergeColored(parts), MAT); m.castShadow = shadow; return m; };

/**
 * A jointed low-poly person. Each body segment is one merged mesh with vertex colours.
 * o: { skin, hair, shirt, sleeve, pants, shoes, hat: 'cap'|'boa'|'hood'|'beanie', extras(torsoParts, o), shadow }
 */
export function makeHuman(o) {
  if (o.detail) return makeHero(o);                // your own character: the detailed model (hero.js)
  const skin = o.skin || '#c89b78', shirt = o.shirt || '#555', pants = o.pants || '#2f3d5a', shoes = o.shoes || '#1c1c1c';
  const sleeve = o.sleeve || shirt, hair = o.hair || '#1a1410', sh = o.shadow !== false;
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .95; root.add(hips);
  hips.add(mesh([[box(.33, .2, .21, 0, -.02, 0), pants], [box(.345, .05, .215, 0, .07, 0), o.belt || '#2a2522']], sh));

  const torso = new THREE.Group(); torso.position.y = .08; hips.add(torso);
  const tp = [
    [new THREE.CapsuleGeometry(.155, .3, 4, 10).scale(1.22, 1, .78).translate(0, .3, 0), shirt],
    [cyl(.05, .06, .1, 0, .58, 0, 8), skin],
  ];
  if (o.zip) tp.push([box(.015, .38, .01, 0, .3, .125), o.zip]);
  o.extras?.(tp, o);
  torso.add(mesh(tp, sh));

  const head = new THREE.Group(); head.position.y = .62; torso.add(head);
  const hp = [
    [sph(.12, 0, .12, 0, 14, 10).scale(.95, 1.1, 1), skin],
    [sph(.03, -.045, .145, .098, 8, 6).scale(1, .75, .5), '#f2ede4'], [sph(.03, .045, .145, .098, 8, 6).scale(1, .75, .5), '#f2ede4'],     // eye whites
    [sph(.016, -.045, .145, .113, 6, 4), '#16120f'], [sph(.016, .045, .145, .113, 6, 4), '#16120f'],
    [box(.055, .014, .02, -.047, .18, .108), o.hair || '#1a1410'], [box(.055, .014, .02, .047, .18, .108), o.hair || '#1a1410'],   // brows
    [box(.028, .05, .04, 0, .11, .118), skin],
    [box(.06, .012, .01, 0, .065, .112), '#7a4a3a'],
    [sph(.026, -.115, .12, 0, 6, 4), skin], [sph(.026, .115, .12, 0, 6, 4), skin],
  ];
  const hairCap = new THREE.SphereGeometry(.127, 14, 8, 0, Math.PI * 2, 0, Math.PI * .52).translate(0, .14, -.012);
  // hairStyle: 'short' (default) | 'bald' | 'curly' | 'long' | 'buzz'; beard: 'stubble' | 'full'
  const style = o.hairStyle || 'short';
  const hairParts = () => {
    if (style === 'bald') return [];
    if (style === 'buzz') return [[new THREE.SphereGeometry(.123, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5).translate(0, .14, -.008), hair]];
    if (style === 'curly') {
      const c = [[new THREE.SphereGeometry(.14, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55).scale(1, 1.1, 1).translate(0, .14, -.015), hair]];
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; c.push([sph(.05, Math.cos(a) * .1, .25 + (k % 2) * .02, Math.sin(a) * .09 - .02, 6, 4), hair]); }
      return c;
    }
    if (style === 'long') return [[hairCap, hair], [box(.24, .26, .07, 0, .07, -.1), hair], [box(.05, .2, .12, -.115, .1, -.03), hair], [box(.05, .2, .12, .115, .1, -.03), hair]];
    return [[hairCap, hair]];
  };
  if (o.beard === 'full') hp.push([sph(.105, 0, .055, .03, 10, 6).scale(1, .8, 1), hair], [box(.07, .02, .02, 0, .085, .118), hair]);
  else if (o.beard === 'stubble') hp.push([sph(.112, 0, .07, .012, 10, 6).scale(1, .75, .95), new THREE.Color(skin).lerp(new THREE.Color(hair), .45)]);
  if (o.hat === 'cap' || o.hat === 'boa') {
    const c = o.hat === 'boa' ? '#141a2a' : (o.capColor || '#111');
    if (style !== 'bald') hp.push([hairCap, hair]);
    hp.push([cyl(.128, .132, .09, 0, .235, -.005, 14), c], [box(.2, .018, .12, 0, .2, .145), c]);
    if (o.hat === 'boa') hp.push([cyl(.13, .133, .03, 0, .205, -.005, 14), '#d7f03a'], [box(.04, .035, .01, 0, .24, .13), '#e3b11c']);
    if (style === 'long') hp.push(...hairParts().slice(1));
  } else if (o.hat === 'hood') {
    hp.push([new THREE.SphereGeometry(.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * .62).scale(1, 1.05, 1.08).translate(0, .11, -.035), o.hoodColor || shirt]);
  } else if (o.hat === 'beanie') {
    hp.push([new THREE.SphereGeometry(.132, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5).translate(0, .15, -.01), o.capColor || '#7a2e2a']);
    if (style === 'long') hp.push(...hairParts().slice(1));
  } else hp.push(...hairParts());
  head.add(mesh(hp, sh));

  const arms = [-1, 1].map(s => {
    const shoulder = new THREE.Group(); shoulder.position.set(s * .215, .49, 0); torso.add(shoulder);
    shoulder.add(mesh([[limb(.058, .29), sleeve]], sh));
    const elbow = new THREE.Group(); elbow.position.y = -.28; shoulder.add(elbow);
    elbow.add(mesh([[limb(.05, .25), o.cuff || sleeve], [sph(.052, 0, -.29, .01, 8, 6).scale(1, 1.15, .8), o.gloves || skin]], sh));
    return { shoulder, elbow, s };
  });
  const legs = [-1, 1].map(s => {
    const hip = new THREE.Group(); hip.position.set(s * .09, -.06, 0); hips.add(hip);
    hip.add(mesh([[limb(.078, L1), pants]], sh));
    const knee = new THREE.Group(); knee.position.y = -L1; hip.add(knee);
    knee.add(mesh([[limb(.064, .42), pants], [box(.11, .085, .27, 0, -.445, .055), shoes], [box(.115, .025, .275, 0, -.48, .055), o.sole || '#e9e6df']], sh));
    return { hip, knee, s };
  });
  return { root, hips, torso, head, arms, legs };
}

function reset(h) {
  h.hips.position.y = .95; h.hips.rotation.set(0, 0, 0);
  h.torso.rotation.set(0, 0, 0); h.head.rotation.set(0, 0, 0);
  for (const a of h.arms) { a.shoulder.rotation.set(0, 0, a.s * .07); a.elbow.rotation.set(-.12, 0, 0); }
  for (const l of h.legs) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); }
}

export function poseStand(h, t = 0) {
  reset(h);
  h.torso.rotation.x = Math.sin(t * 1.6) * .015;
  h.head.rotation.y = Math.sin(t * .4) * .2;
}

// phase advances with distance walked; amt 0..1 blends from standing to full stride
export function poseWalk(h, phase, amt, run = 0) {
  reset(h);
  const stride = .5 + run * .25;
  h.legs.forEach((l, i) => {
    const p = phase + (i ? Math.PI : 0), sw = Math.sin(p);
    l.hip.rotation.x = -sw * stride * amt;
    l.knee.rotation.x = Math.max(0, Math.sin(p - .9)) * (1.1 + run * .4) * amt + .05;
  });
  h.arms.forEach((a, i) => {
    a.shoulder.rotation.x = Math.sin(phase + (i ? 0 : Math.PI)) * (.45 + run * .3) * amt;
    a.elbow.rotation.x = -.25 - run * .9 * amt;
  });
  h.hips.position.y = .95 - Math.abs(Math.cos(phase)) * .035 * amt;
  h.torso.rotation.x = .05 * amt + run * .18;
  h.torso.rotation.y = Math.sin(phase) * .08 * amt;
}

// in the air: both legs side by side, knees pulled up most at the top of the jump
export function poseJump(h, vy) {
  reset(h);
  const tuck = 1 - Math.min(1, Math.abs(vy) / 7);
  for (const l of h.legs) { l.hip.rotation.x = -.25 - tuck * .35; l.knee.rotation.x = .35 + tuck * .55; }
  for (const a of h.arms) { a.shoulder.rotation.set(-.5 - tuck * .3, 0, a.s * .35); a.elbow.rotation.x = -.6; }
  h.torso.rotation.x = .08;
}

// Seated on a bike: torso leans to the bars, feet follow the pedals (2-bone IK).
// Root goes at bike-local (0, .06, -.14); bottom bracket at (y .37, z 0), crank .17.
export function poseRide(h, crank, steer = 0) {
  reset(h);
  h.torso.rotation.x = .45; h.head.rotation.x = -.38; h.head.rotation.y = steer * .4;
  for (const a of h.arms) { a.shoulder.rotation.set(-1.02, 0, a.s * .1); a.elbow.rotation.x = -.18; }
  h.legs.forEach((l, i) => {
    // minus: the pedal at the front goes down, so riders pedal forwards
    const a = -crank + (i ? Math.PI : 0);
    const dz = .14 + Math.cos(a) * .17, dy = .37 + Math.sin(a) * .17 - .95;
    const d = Math.min(L1 + L2 - .01, Math.hypot(dz, dy));
    const th = Math.atan2(dz, -dy);
    const b = Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const k = Math.PI - Math.acos(Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
    l.hip.rotation.x = -(th + b);
    l.knee.rotation.x = k;
  });
}

// kneeling at a bike: working on a lock or a battery
export function poseCrouch(h, t) {
  reset(h);
  h.hips.position.y = .52;
  h.torso.rotation.x = .55;
  h.head.rotation.x = -.15;
  h.legs[0].hip.rotation.x = -1.6; h.legs[0].knee.rotation.x = 1.75;
  h.legs[1].hip.rotation.x = -.35; h.legs[1].knee.rotation.x = 2.1;
  h.arms.forEach((a, i) => {
    a.shoulder.rotation.x = -1.15 + Math.sin(t * 9 + i) * .12;
    a.elbow.rotation.x = -.7 + Math.cos(t * 9 + i) * .1;
  });
}

// ---------- pedestrians: a lighter 5-mesh person (body, 2 arms, 2 legs) ----------
// o: { skin, hair, shirt, pants, shoes, hat, umbrella, bag, briefcase }
export function makeWalker(o) {
  const skin = o.skin, shirt = o.shirt, pants = o.pants, shoes = o.shoes || '#1c1c1c', hair = o.hair || '#1a1410';
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .95; root.add(hips);
  const bp = [
    [box(.33, .2, .21, 0, -.02, 0), pants],
    [new THREE.CapsuleGeometry(.155, .3, 4, 10).scale(1.22, 1, .78).translate(0, .38, 0), shirt],
    [cyl(.05, .06, .1, 0, .66, 0, 8), skin],
    [sph(.12, 0, .82, 0, 12, 10).scale(.95, 1.1, 1).translate(0, -.08, 0), skin],
    [sph(.017, -.045, .845, .105, 6, 4), '#16120f'], [sph(.017, .045, .845, .105, 6, 4), '#16120f'],
    [box(.028, .05, .04, 0, .81, .118), skin],
  ];
  const cap = new THREE.SphereGeometry(.127, 12, 8, 0, Math.PI * 2, 0, Math.PI * .52).translate(0, .84, -.012);
  if (o.hat === 'beanie') bp.push([new THREE.SphereGeometry(.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * .5).translate(0, .85, -.01), o.hatColor || '#7a2e2a']);
  else if (o.hat === 'scarf') bp.push([cap, hair], [new THREE.TorusGeometry(.09, .04, 6, 12).rotateX(Math.PI / 2).translate(0, .64, 0), o.hatColor || '#c0392b']);
  else bp.push([cap, hair]);
  if (o.bag) bp.push([box(.3, .36, .15, 0, .38, -.18), o.bag]);
  const body = new THREE.Mesh(mergeColored(bp), MAT); body.castShadow = true; hips.add(body);

  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * .215, .57, 0); hips.add(sh);
    const ap = [[limb(.055, .56), shirt], [sph(.05, 0, -.6, .01, 8, 6), skin]];
    if (o.briefcase && s > 0) ap.push([box(.08, .28, .36, 0, -.8, .02), '#3b2516']);
    if (o.shopping && s > 0) ap.push([box(.22, .3, .1, 0, -.82, 0), o.shopping]);
    sh.add(new THREE.Mesh(mergeColored(ap), MAT));
    return { sh, s };
  });
  const legs = [-1, 1].map(s => {
    const hip = new THREE.Group(); hip.position.set(s * .09, -.06, 0); hips.add(hip);
    hip.add(new THREE.Mesh(mergeColored([[limb(.07, .86), pants], [box(.11, .085, .27, 0, -.86, .055), shoes]]), MAT));
    return { hip, s };
  });
  // phone in the right hand (hidden until a witness calls)
  const phone = new THREE.Mesh(mergeColored([[box(.07, .14, .015, 0, 0, 0), '#111'], [box(.06, .12, .002, 0, 0, .009), '#5fb0ff']]), MAT);
  phone.position.set(0, -.62, .06); phone.visible = false; arms[0].sh.add(phone);
  let umbrella = null;
  if (o.umbrella) {
    umbrella = new THREE.Group();
    umbrella.add(new THREE.Mesh(mergeColored([[cyl(.012, .012, 1.0, 0, .5, 0, 6), '#2a2a2a'],
      [new THREE.ConeGeometry(.62, .28, 10, 1, true).translate(0, 1.0, 0), o.umbrella]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide })));
    umbrella.position.set(0, -.58, .05); umbrella.rotation.x = Math.PI - .25;
    arms[1].sh.add(umbrella);
  }
  return { root, hips, body, arms, legs, phone, umbrella };
}

// mode: 'walk' | 'run' | 'idle' | 'call' | 'text' | 'film' | 'argue' | 'point' | 'hands' | 'down'
export function poseWalker(w, phase, amt, mode) {
  const hy = w.hipY ?? .95;                             // citizen models (citizens.js) have their own hip height
  w.root.rotation.x = 0; w.root.position.y = 0; w.hips.position.y = hy; w.hips.rotation.set(0, 0, 0);
  const run = mode === 'run', sw = Math.sin(phase);
  for (const l of w.legs) l.hip.rotation.x = (l.s > 0 ? sw : -sw) * (run ? .8 : .42) * amt;
  for (const a of w.arms) { a.sh.rotation.set((a.s > 0 ? -sw : sw) * (run ? .9 : .35) * amt, 0, a.s * .06); }
  if (run) w.hips.rotation.x = .2;
  w.hips.position.y = hy - Math.abs(Math.cos(phase)) * (run ? .06 : .03) * amt;
  w.phone.visible = mode === 'call' || mode === 'text' || mode === 'film';
  if (w.umbrella) { w.arms[1].sh.rotation.set(-.55, 0, .25); w.umbrella.visible = !run; }
  if (mode === 'call') w.arms[0].sh.rotation.set(-2.55, 0, .55);
  if (mode === 'text') w.arms[0].sh.rotation.set(-1.05, 0, -.35);   // looking at the screen while walking
  if (mode === 'film') {                                // phone held up in front with both hands
    w.arms[0].sh.rotation.set(-1.5, 0, -.3);
    if (!w.umbrella) w.arms[1].sh.rotation.set(-1.45, 0, .3);
  }
  if (mode === 'argue') {                               // big gestures, a bit of leaning in
    const t = performance.now() / 1000 + phase;
    w.arms[0].sh.rotation.set(-1.1 + Math.sin(t * 6.3) * .55, 0, -.3 + Math.sin(t * 3.1) * .2);
    if (!w.umbrella) w.arms[1].sh.rotation.set(-.8 + Math.sin(t * 5.1 + 1) * .6, 0, .35);
    w.hips.rotation.x = .05 + Math.sin(t * 2.3) * .04;
  }
  if (mode === 'point') w.arms[0].sh.rotation.set(-1.55, 0, -.1);
  if (mode === 'hands') {                               // held up: both hands high, a little shaky
    const sh = Math.sin(performance.now() / 45) * .05;
    w.arms[0].sh.rotation.set(-2.85 + sh, 0, -.4); w.arms[1].sh.rotation.set(-2.85 - sh, 0, .4);
    w.hips.rotation.x = -.08;
    if (w.umbrella) w.umbrella.visible = false;
  }
  if (mode === 'down') {
    for (const l of w.legs) l.hip.rotation.x = l.s * .12;
    w.arms[0].sh.rotation.set(-.3, 0, -1.1); w.arms[1].sh.rotation.set(-.2, 0, 1.2);
    w.root.rotation.x = -Math.PI / 2; w.root.position.y = .14;
    if (w.umbrella) w.umbrella.visible = false;
  }
}
