import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { box, sph, tube } from './geo.js';

// Your own character, in detail (makeHuman with { detail: true }): the same joints as every other
// person (hips, torso, head, shoulder/elbow, hip/knee, so all poses, weapons and the shoe shop keep
// working), but shaped bodies instead of capsules: a torso that narrows at the waist and slopes at
// the shoulders, a face with a nose, lips, ears, eyelids and glossy eyes, hands with fingers, a
// hoodie with drawstrings and a kangaroo pocket, jeans with back pockets, real sneakers with a sole
// and laces, and a backpack with straps over your shoulders. Creases and undersides are shaded
// darker in the vertex colours, the cheeks get a little colour.
const L1 = .42;                                       // thigh length: the same knee as everybody else (poses, bike IK)
const CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
const SKIN = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 });
const EYES = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12 });
const HOOD = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: THREE.DoubleSide });
const col = c => new THREE.Color(c);
const mix = (a, b, k) => '#' + col(a).lerp(col(b), k).getHexString();
const shade = (c, k) => '#' + col(c).multiplyScalar(k).getHexString();
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A smooth closed body through rings, listed bottom to top: [y, half width, half depth, z offset,
// x offset, power]. Power 2 is an ellipse, more is squarer (a face, a chest), less is pointier.
function loft(rings, seg = 18) {
  const pos = [], idx = [], R = rings.length;
  for (const [y, w, d, oz = 0, ox = 0, p = 2] of rings) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / p;
    pos.push(ox + Math.sign(c) * Math.abs(c) ** e * w, y, oz + Math.sign(s) * Math.abs(s) ** e * d);
  }
  for (let r = 0; r < R - 1; r++) for (let i = 0; i < seg; i++) {
    const a = r * seg + i, b = r * seg + (i + 1) % seg;
    idx.push(a, a + seg, b, b, a + seg, b + seg);
  }
  const cap = (r, up) => {                                   // close the ends with a fan
    let x = 0, y = 0, z = 0; for (let i = 0; i < seg; i++) { x += pos[(r * seg + i) * 3]; y += pos[(r * seg + i) * 3 + 1]; z += pos[(r * seg + i) * 3 + 2]; }
    const c = pos.length / 3; pos.push(x / seg, y / seg, z / seg);
    for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; if (up) idx.push(c, b, a); else idx.push(c, a, b); }
  };
  cap(0, false); cap(R - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const scaled = (r, sx, sy, sz, x, y, z, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs).scale(sx, sy, sz).translate(x, y, z);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 8).translate(0, -len / 2 - r * .5, 0);

// Merge parts into one mesh. A part is [geometry, colour, shadeFn?]; shadeFn(x, y, z, c) may
// darken or tint the colour per vertex (in the joint's own coordinates). Parts without one keep
// their exact colour (the shoe shop looks for those).
function build(parts, mat, shadow) {
  const geos = parts.map(([g, c, f]) => [g.index ? g.toNonIndexed() : g, col(c), f]);
  const n = geos.reduce((s, [g]) => s + g.attributes.position.count, 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new THREE.Color();
  let o = 0;
  for (const [g, base, f] of geos) {
    const k = g.attributes.position.count, pa = g.attributes.position.array;
    P.set(pa, o * 3); N.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < k; i++) {
      c.copy(base); if (f) f(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], c);
      C[(o + i) * 3] = c.r; C[(o + i) * 3 + 1] = c.g; C[(o + i) * 3 + 2] = c.b;
    }
    o += k;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.computeBoundingSphere();
  const m = new THREE.Mesh(out, mat); m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

export function makeHero(o) {
  const skin = o.skin || '#c89b78', shirt = o.shirt || '#555', pants = o.pants || '#2f3d5a', shoes = o.shoes || '#e8e6df', sole = o.sole || '#cfcac0';
  const sleeve = o.sleeve || shirt, hair = o.hair || '#1a1410', sh = o.shadow !== false, top = o.top || 'hoodie';
  const short = o.shortSleeve, bulk = top === 'jacket' ? 1.1 : top === 'hoodie' ? 1.06 : 1;
  const lip = mix(skin, '#a4544e', .38), seam = shade(pants, .78);
  const root = new THREE.Group();

  // ---------- hips: jeans, belt, back pockets ----------
  const hips = new THREE.Group(); hips.position.y = .95; root.add(hips);
  const jeansAO = (x, y, z, c) => c.multiplyScalar(.8 + .2 * smooth(-.13, .02, y));
  hips.add(build([
    [loft([[-.135, .07, .06, 0, 0, 2], [-.1, .145, .092, 0, 0, 2.2], [-.03, .162, .102, 0, 0, 2.3], [.04, .165, .102, 0, 0, 2.3], [.1, .16, .099, 0, 0, 2.3]]), pants, jeansAO],
    [loft([[.045, .17, .106, 0, 0, 2.3], [.085, .17, .106, 0, 0, 2.3]]), o.belt || '#2a2522'],
    [box(.034, .028, .012, 0, .065, .106), '#b9b4a8'],                                                // buckle
    [box(.085, .09, .01, -.07, -.03, -.103), seam], [box(.085, .09, .01, .07, -.03, -.103), seam],      // back pockets
    [box(.006, .14, .006, 0, -.04, .1), seam],                                                          // fly seam
  ], CLOTH, sh));

  // ---------- torso: body + neck + clothing details + backpack ----------
  const torso = new THREE.Group(); torso.position.y = .08; hips.add(torso);
  const B = (r) => r.map(([y, w, d, oz = 0]) => [y, w * bulk, d * bulk, oz, 0, 2.4]);
  const shirtAO = (x, y, z, c) => {
    let k = .78 + .22 * smooth(-.03, .26, y);
    if (Math.abs(x) > .15 && y > .28 && y < .47) k *= .88;                     // under the arms
    if (y > .5) k *= .94;
    c.multiplyScalar(k);
  };
  const tp = [
    [loft(B([[-.035, .162, .1], [.06, .154, .097], [.16, .16, .103], [.27, .175, .112], [.36, .19, .12], [.43, .198, .116], [.48, .195, .104], [.515, .168, .088], [.545, .118, .07], [.565, .07, .056]]), 22), shirt, shirtAO],
    [loft([[.5, .062, .056, -.004], [.56, .052, .048, .004], [.64, .048, .046, .008], [.68, .044, .044, .01]], 14), skin, (x, y, z, c) => c.multiplyScalar(.82 + .18 * smooth(.52, .66, y))],
  ];
  const front = y => (y < .2 ? .1 : y < .4 ? .118 : .114) * bulk;
  if (top === 'hoodie') {
    tp.push([loft(B([[-.05, .166, .103], [.015, .166, .103]])), shade(shirt, .84)]);                    // ribbed hem
    tp.push([box(.23, .12, .014, 0, .13, front(.13) + .004), shade(shirt, .9)], [box(.23, .006, .016, 0, .19, front(.19) + .005), shade(shirt, .75)]);   // kangaroo pocket
    for (const s of [-1, 1]) tp.push([tube(new THREE.Vector3(s * .032, .53, front(.45) + .006), new THREE.Vector3(s * .036, .37, front(.37) + .008), .0045, 5), '#efeae0'],
      [scaled(.007, 1, 1.8, 1, s * .036, .365, front(.37) + .008, 6, 4), '#b9b4a8']);                     // drawstrings with aglets
    if (o.hat !== 'hood') tp.push([scaled(.11, 1.35, .5, .62, 0, .52, -.115 * bulk, 14, 8), shade(shirt, .86), shirtAO]);   // the hood, down on your back
  } else if (top === 'jacket') {
    tp.push([loft(B([[-.06, .17, .105], [.02, .17, .105]])), shade(shirt, .8)]);
    tp.push([box(.012, .58, .01, 0, .25, front(.25) + .006), o.zip || '#3a3a3a']);
    tp.push([box(.1, .025, .015, -.095, .21, front(.21) + .006), shade(shirt, .78)], [box(.1, .025, .015, .095, .21, front(.21) + .006), shade(shirt, .78)]);
    tp.push([loft([[.53, .085, .075, 0, 0, 2], [.6, .075, .068, -.01, 0, 2]], 16), shade(shirt, .75)]);   // collar
  } else {
    tp.push([loft([[.535, .07, .062], [.555, .066, .058]], 14), shade(shirt, .82)]);                   // crew neck
  }
  if (o.bag) {
    const zc = -.113 * bulk - .072, bag = o.bag, bagAO = (x, y, z, c) => c.multiplyScalar(.8 + .2 * smooth(.12, .42, y));
    tp.push([loft([[.12, .12, .05, zc], [.15, .142, .072, zc], [.4, .145, .074, zc], [.465, .125, .066, zc], [.5, .07, .04, zc]], 18), bag, bagAO]);
    tp.push([loft([[.15, .1, .02, zc - .068], [.17, .11, .035, zc - .07], [.3, .11, .035, zc - .07], [.32, .09, .02, zc - .068]], 14), shade(bag, .85), bagAO]);   // front pocket
    tp.push([box(.2, .006, .01, 0, .33, zc - .105), '#1c1c1c'], [box(.012, .03, .006, .07, .32, zc - .108), '#b9b4a8']);   // zip + puller
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(s * .095, .47, zc + .05), b = new THREE.Vector3(s * .105, .565, -.01), c = new THREE.Vector3(s * .11, .5, front(.5) + .014), d = new THREE.Vector3(s * .115, .2, front(.2) + .016);
      tp.push([tube(a, b, .017, 6), shade(bag, .7)], [tube(b, c, .017, 6), shade(bag, .7)], [tube(c, d, .016, 6), shade(bag, .7)], [box(.03, .014, .02, d.x, .26, d.z), '#2a2a2a']);
    }
  }
  torso.add(build(tp, CLOTH, sh));

  // ---------- head: face, hair, eyes ----------
  const head = new THREE.Group(); head.position.y = .62; torso.add(head);
  const face = (x, y, z, c) => {
    let k = .9 + .1 * smooth(-.04, .12, y);                                             // a little darker under the jaw
    const cheek = Math.exp(-(((Math.abs(x) - .052) / .02) ** 2 + ((y - .06) / .03) ** 2)) * (z > .04 ? 1 : 0);
    if (cheek > .01) c.lerp(col('#c0605a'), cheek * .16);
    if (o.beard === 'stubble' && y < .065 && z > -.03 && !(Math.abs(x) < .03 && y > .005 && y < .045 && z > .08)) c.lerp(col(hair), .32);
    if (Math.abs(x) > .07 && y < .15 && y > .03 && z < .02) k *= .93;                    // the sides by the ears
    c.multiplyScalar(k);
  };
  const HP = [
    [loft([[-.045, .026, .024, .066, 0, 2], [-.034, .044, .043, .056, 0, 2.2], [-.014, .06, .067, .04, 0, 2.3], [.012, .069, .084, .022, 0, 2.4], [.046, .076, .093, .012, 0, 2.5],
      [.08, .079, .098, .006, 0, 2.5], [.114, .08, .099, 0, 0, 2.5], [.15, .079, .098, -.004, 0, 2.4], [.186, .073, .093, -.008, 0, 2.3], [.216, .06, .08, -.012, 0, 2.2], [.238, .04, .056, -.014, 0, 2], [.25, .012, .018, -.014, 0, 2]], 22), skin, face],
    [scaled(.03, 1, .8, .7, 0, -.022, .074), skin, face],                                                  // chin
    [scaled(.015, .62, 1.35, .7, 0, .104, .094), skin, face],                                              // bridge of the nose
    [scaled(.016, .8, 1.55, 1, 0, .082, .101), skin, face], [scaled(.0155, 1, .95, 1, 0, .062, .112), skin, face],   // nose, tip
    [scaled(.011, 1, .8, 1, -.0145, .057, .102), skin, face], [scaled(.011, 1, .8, 1, .0145, .057, .102), skin, face],   // nostrils
    [scaled(.03, 2.55, .42, .55, 0, .139, .087), skin, face],                                              // brow ridge
    [scaled(.02, 1.35, .36, .5, 0, .031, .095), lip], [scaled(.02, 1.18, .42, .55, 0, .019, .092), lip],   // lips
    [box(.034, .003, .006, 0, .025, .1), shade(lip, .55)],
  ];
  for (const s of [-1, 1]) HP.push(
    [scaled(.028, .36, 1, .66, s * .08, .1, -.008), skin, face], [scaled(.017, .3, .8, .5, s * .086, .1, -.004), shade(skin, .78)],   // ears
    [scaled(.0145, 1.05, .55, .8, s * .031, .121, .09), shade(skin, .92)],                                // upper eyelid
    [box(.034, .008, .012, s * .033, .145, .1).rotateZ(s * -.08), hair],                                  // eyebrows
  );
  // hair: a cap tilted back so the forehead shows, cut higher at the front than at the neck
  const cap = (sx, sy, sz, y, tilt = -.45, th = .56) => new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * th).rotateX(tilt).scale(sx, sy, sz).translate(0, y, -.006);
  const style = o.hairStyle || 'short';
  const hairParts = () => {
    if (style === 'bald') return [];
    if (style === 'buzz') return [[cap(.0848, .108, .1045, .143), mix(hair, skin, .35)]];
    const p = [[cap(.089, .114, .109, .145), hair, (x, y, z, c) => c.multiplyScalar(.85 + .15 * smooth(.12, .25, y))]];
    for (const s of [-1, 1]) p.push([box(.012, .04, .022, s * .079, .11, .028), hair]);                 // sideburns
    if (style === 'curly') for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? .07 : .055; p.push([sph(.034, Math.cos(a) * r, .225 + (k % 3) * .012, Math.sin(a) * r * 1.15 - .015, 7, 5), hair]); }
    if (style === 'long') p.push([loft([[-.05, .07, .03, -.075], [.05, .088, .045, -.07], [.16, .092, .06, -.055]], 16), hair],
      [scaled(.03, .55, 2.4, 1.3, -.083, .06, .01), hair], [scaled(.03, .55, 2.4, 1.3, .083, .06, .01), hair]);
    return p;
  };
  if (o.beard === 'full') HP.push([scaled(.1, .84, .58, .98, 0, .006, .014, 16, 10), hair, (x, y, z, c) => c.multiplyScalar(.88 + .12 * smooth(-.05, .05, y))],
    [scaled(.022, 1.6, .45, .6, 0, .041, .1), hair]);
  let hood = null;
  if (o.hat === 'cap' || o.hat === 'boa') {
    const c = o.hat === 'boa' ? '#141a2a' : (o.capColor || '#111');
    if (style !== 'bald') HP.push(...hairParts().slice(0, 1));
    HP.push([new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * .5).rotateX(-.12).scale(.094, .078, .112).translate(0, .168, -.004), c, (x, y, z, k) => k.multiplyScalar(.85 + .15 * smooth(.17, .24, y))],
      [new THREE.CylinderGeometry(.078, .078, .007, 22, 1, false, -1.3, 2.6).scale(1, 1, 1.3).rotateX(.14).translate(0, .172, .05), shade(c, .9)],
      [sph(.009, 0, .247, -.004, 6, 4), c]);
    if (o.hat === 'boa') HP.push([new THREE.CylinderGeometry(.096, .097, .02, 22, 1, true).translate(0, .18, -.006), '#d7f03a'], [box(.035, .03, .008, 0, .21, .108), '#e3b11c']);
    if (style === 'long') HP.push(...hairParts().slice(1));
  } else if (o.hat === 'beanie') {
    const c = o.capColor || '#7a2e2a';
    HP.push([new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * .52).rotateX(-.3).scale(.095, .125, .113).translate(0, .15, -.008), c, (x, y, z, k) => k.multiplyScalar(.86 + .14 * smooth(.15, .26, y))],
      [new THREE.CylinderGeometry(.098, .1, .042, 22, 1, true).rotateX(-.3).translate(0, .158, -.012), shade(c, .82)]);
    if (style === 'long') HP.push(...hairParts().slice(1));
  } else if (o.hat === 'hood') {
    // the hood up: a shell open at the front, with your hair showing under the edge
    HP.push(...hairParts().slice(0, 1));
    const g = new THREE.SphereGeometry(1, 24, 14, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .8).scale(.122, .14, .134).translate(0, .125, -.018);
    hood = build([[g, o.hoodColor || shade(shirt, .92), (x, y, z, c) => c.multiplyScalar(z > .07 ? .7 : .8 + .2 * smooth(.02, .24, y))]], HOOD, sh);
  } else HP.push(...hairParts());
  head.add(build(HP, SKIN, sh));
  if (hood) head.add(hood);
  const eyes = [];
  for (const s of [-1, 1]) eyes.push([sph(.0128, s * .031, .114, .088, 10, 8), '#ece6db'], [scaled(.0068, 1, 1, .45, s * .031, .114, .1, 10, 6), o.iris || '#4a3020'], [scaled(.0034, 1, 1, .4, s * .031, .114, .1035, 8, 4), '#0b0908']);
  head.add(build(eyes, EYES, false));

  // ---------- arms: deltoid and biceps, forearm narrowing to the wrist, a hand with fingers ----------
  const sb = short ? 1 : top === 'jacket' ? 1.15 : top === 'hoodie' ? 1.12 : 1.04;
  const armAO = (x, y, z, c) => c.multiplyScalar(.86 + .14 * smooth(-.28, .0, y));
  const hand = o.gloves || skin;
  const arms = [-1, 1].map(s => {
    const shoulder = new THREE.Group(); shoulder.position.set(s * .215, .49, 0); torso.add(shoulder);
    const up = [[-.29, .044, .044], [-.24, .048, .047], [-.15, .054, .056], [-.07, .058, .06], [0, .062, .062], [.03, .052, .052], [.055, .022, .022]];
    const parts = [];
    if (short) {
      parts.push([loft(up.map(([y, w, d]) => [y, w, d, 0, s * .003])), skin, armAO]);
      parts.push([loft([[-.17, .062, .064], [-.15, .064, .066], [-.07, .066, .068], [0, .068, .068], [.035, .058, .058], [.06, .025, .025]].map(([y, w, d]) => [y, w, d, 0, s * .004])), sleeve, armAO]);
    } else parts.push([loft(up.map(([y, w, d]) => [y, w * sb, d * sb, 0, s * .004])), sleeve, armAO]);
    shoulder.add(build(parts, CLOTH, sh));
    const elbow = new THREE.Group(); elbow.position.y = -.28; shoulder.add(elbow);
    const fore = [[-.265, .028, .023], [-.245, .031, .026], [-.17, .038, .036], [-.08, .046, .043], [-.02, .047, .046], [.025, .04, .04]];
    const covered = !short && o.cuff !== skin;
    const fp = [[loft(covered ? fore.map(([y, w, d]) => [y, Math.max(w, .036) * sb, Math.max(d, .034) * sb]) : fore), covered ? (o.cuff || sleeve) : skin, armAO]];
    if (covered && top !== 'tshirt') fp.push([loft([[-.262, .038 * sb, .036 * sb], [-.225, .038 * sb, .036 * sb]]), shade(o.cuff || sleeve, .84)]);   // ribbed cuff
    // the hand: palm side facing the body, fingers slightly curled in, thumb to the front
    fp.push([scaled(.04, .52, 1.15, 1.02, 0, -.3, .004, 10, 8), hand]);
    for (let f = 0; f < 4; f++) {
      const len = [.05, .058, .055, .045][f];
      fp.push([capsule(.0085, len).rotateZ(-s * .28).translate(-s * .004, -.335, -.017 + f * .0115 + .002), hand]);
    }
    fp.push([capsule(.0095, .04).rotateX(-.55).rotateZ(-s * .45).translate(-s * .012, -.29, .026), hand]);
    elbow.add(build(fp, CLOTH, sh));
    return { shoulder, elbow, s };
  });

  // ---------- legs: thighs, knees, calves, jeans hem, sneakers ----------
  const legAO = (s) => (x, y, z, c) => { let k = .86 + .14 * smooth(-.4, .02, y); if (x * s < -.02 && y > -.15) k *= .88; c.multiplyScalar(k); };
  // a loft that runs along the foot (z) instead of up: rings [z, half width, half height, centre height]
  const along = rings => loft(rings.map(([z, w, h, c]) => [z, w, h, -c, 0, 2.6]), 16).rotateX(Math.PI / 2);
  const legs = [-1, 1].map(s => {
    const hip = new THREE.Group(); hip.position.set(s * .09, -.06, 0); hips.add(hip);
    hip.add(build([[loft([[-.43, .056, .058], [-.38, .06, .062], [-.25, .068, .072], [-.12, .078, .08], [-.02, .086, .086], [.04, .08, .076], [.075, .04, .04]].map(([y, w, d]) => [y, w, d, 0, s * .004])), pants, legAO(s)],
      [box(.004, .4, .004, s * .07, -.2, 0), seam]], CLOTH, sh));                                         // outer seam
    const knee = new THREE.Group(); knee.position.y = -L1; hip.add(knee);
    knee.add(build([
      // the shoe comes first: player.js and the shoe shop repaint exactly these two colours
      [along([[-.09, .032, .026, -.44], [-.075, .046, .044, -.443], [-.03, .051, .058, -.432], [.03, .053, .052, -.44], [.08, .054, .04, -.456], [.13, .051, .03, -.463], [.17, .043, .022, -.468], [.195, .022, .012, -.471]]), shoes],
      [along([[-.095, .036, .01, -.48], [-.08, .052, .013, -.479], [.0, .058, .013, -.479], [.1, .059, .013, -.479], [.16, .052, .013, -.479], [.196, .03, .011, -.478], [.205, .012, .008, -.477]]), sole],
      [box(.03, .045, .012, 0, -.43, -.093), sole],                                                        // heel tab
      [new THREE.CylinderGeometry(.044, .05, .028, 14, 1, true).translate(0, -.392, -.012), shoes],         // padded collar
      [loft([[-.405, .053, .055], [-.37, .05, .053], [-.2, .054, .058], [-.1, .058, .062], [-.02, .058, .06], [.03, .052, .054]]), pants, legAO(s)],
      [loft([[-.41, .057, .059], [-.385, .056, .058]]), seam],                                              // the hem stacking on the shoe
      ...[.035, .065, .095, .12].map((z, i) => [box(.042 - i * .004, .005, .009, 0, -.405 - i * .013, z), '#f4f1ea']),   // laces
    ], CLOTH, sh));
    return { hip, knee, s };
  });
  return { root, hips, torso, head, arms, legs };
}
