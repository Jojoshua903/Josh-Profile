import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { mergeColored, box, cyl, tube } from '../geo.js';

// A modern four-door saloon built from real curves instead of boxes: the side profile is a
// Shape with cut-out wheel arches, extruded and bevelled into a rounded body; the glasshouse
// sits on top with a separate roof skin and pillars. Split into five geometries so each gets
// its own material: clear-coated paint (tinted per car), reflective glass, rubber/chrome/plastic
// trim, and head- and tail-light lenses that can be switched on (they glow and bloom).
// Length 4.6 m, width 1.9 m, front at +z, wheels at ±0.86 / ±1.45.
export const WHEEL_R = .34;
export const WHEELS = [[.86, 1.45, true], [-.86, 1.45, true], [.86, -1.45, false], [-.86, -1.45, false]];

const P = THREE.MathUtils.degToRad;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CHROME = '#c9ced3', BLACK = '#0d0f11', PLASTIC = '#1b1e21', RUBBER = '#141516', PLATE = '#f2c200';

// a profile drawn in (length, height) and extruded across the width, centred on x = 0
export function sideExtrude(shape, width, bevel, seg = 10) {
  const t = bevel, g = new THREE.ExtrudeGeometry(shape, {
    depth: width - 2 * t, curveSegments: seg, bevelEnabled: true, bevelThickness: t, bevelSize: t * .75, bevelSegments: 3,
  });
  g.translate(0, 0, -(width - 2 * t) / 2).rotateY(-Math.PI / 2);
  g.deleteAttribute('uv');
  return smoothNormals(g.index ? g.toNonIndexed() : g, 50);
}

// Extrusions come out flat-shaded; average the normals of faces that meet at a shallow angle
// so curved panels catch the light smoothly, while sharp edges (below the crease) stay crisp.
function smoothNormals(g, creaseDeg) {
  const pos = g.attributes.position.array, n = pos.length / 3, cos = Math.cos(THREE.MathUtils.degToRad(creaseDeg));
  const face = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromArray(pos, i * 3); b.fromArray(pos, i * 3 + 3); c.fromArray(pos, i * 3 + 6);
    c.sub(b); a.sub(b); c.cross(a).normalize();
    for (let k = 0; k < 3; k++) c.toArray(face, (i + k) * 3);
  }
  const groups = new Map(), key = i => Math.round(pos[i * 3] * 1e3) + ',' + Math.round(pos[i * 3 + 1] * 1e3) + ',' + Math.round(pos[i * 3 + 2] * 1e3);
  for (let i = 0; i < n; i++) { const k = key(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
  const out = new Float32Array(n * 3);
  for (const list of groups.values()) for (const i of list) {
    let x = 0, y = 0, z = 0;
    for (const j of list) {
      const d = face[i * 3] * face[j * 3] + face[i * 3 + 1] * face[j * 3 + 1] + face[i * 3 + 2] * face[j * 3 + 2];
      if (d >= cos) { x += face[j * 3]; y += face[j * 3 + 1]; z += face[j * 3 + 2]; }
    }
    const l = Math.hypot(x, y, z) || 1;
    out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

function bodyShape() {
  const s = new THREE.Shape(), y0 = .36, ar = .43;
  s.moveTo(-2.2, y0);
  for (const wz of [-1.45, 1.45]) {               // along the sill, up and over each wheel
    s.lineTo(wz - ar, y0);
    s.absarc(wz, .34, ar, Math.PI, 0, true);
  }
  s.lineTo(2.2, y0);
  s.quadraticCurveTo(2.32, y0 + .02, 2.32, .58);   // front bumper
  s.lineTo(2.25, .73);
  s.quadraticCurveTo(2.12, .84, 1.8, .86);         // nose into the bonnet
  s.lineTo(.92, .95);                              // bonnet up to the windscreen
  s.lineTo(-1.5, .97);                             // belt line
  s.lineTo(-1.98, .95);                            // boot lid
  s.quadraticCurveTo(-2.27, .93, -2.28, .74);
  s.lineTo(-2.3, .5);
  s.quadraticCurveTo(-2.3, y0, -2.2, y0);          // rear bumper
  return s;
}

function glassShape() {
  const s = new THREE.Shape();
  s.moveTo(.98, .94);
  s.quadraticCurveTo(.45, 1.2, .1, 1.36);          // raked windscreen
  s.quadraticCurveTo(-.4, 1.42, -.95, 1.38);
  s.quadraticCurveTo(-1.3, 1.24, -1.62, .95);      // fastback rear screen
  s.lineTo(.98, .94);
  return s;
}

function roofShape() {
  const s = new THREE.Shape();
  s.moveTo(.16, 1.34);
  s.quadraticCurveTo(.1, 1.4, -.05, 1.41);
  s.quadraticCurveTo(-.45, 1.44, -.9, 1.4);
  s.lineTo(-1.02, 1.33);
  s.quadraticCurveTo(-.45, 1.38, .16, 1.34);
  return s;
}

// one wheel centred on the origin, axle along x: tyre with rounded shoulders, a five-spoke
// alloy with a polished lip, dark barrel, hub cap and a brake disc behind the spokes
export function wheelGeometry() {
  const parts = [], r = WHEEL_R;
  parts.push([cyl(r, r, .16, 0, 0, 0, 22).rotateZ(Math.PI / 2), RUBBER]);
  for (const sx of [-1, 1]) {
    parts.push([new THREE.TorusGeometry(r - .055, .055, 8, 22).rotateY(Math.PI / 2).translate(sx * .07, 0, 0), RUBBER]);
    parts.push([new THREE.TorusGeometry(.215, .016, 6, 22).rotateY(Math.PI / 2).translate(sx * .118, 0, 0), CHROME]);   // rim lip
    parts.push([cyl(.205, .205, .01, 0, 0, 0, 20).rotateZ(Math.PI / 2).translate(sx * .105, 0, 0), '#2a2d31']);      // barrel
    for (let k = 0; k < 5; k++) {
      const spoke = box(.03, .17, .045, 0, .105, 0).rotateX(k * Math.PI * 2 / 5).translate(sx * .118, 0, 0);
      parts.push([spoke, '#b9bec4']);
    }
    parts.push([cyl(.05, .05, .03, 0, 0, 0, 12).rotateZ(Math.PI / 2).translate(sx * .124, 0, 0), CHROME]);           // hub cap
  }
  parts.push([cyl(.16, .16, .03, 0, 0, 0, 16).rotateZ(Math.PI / 2), '#585c60']);                                       // brake disc
  parts.push([box(.06, .09, .1, -.02, .1, -.08), '#a52a20']);                                                         // caliper
  return mergeColored(parts);
}

let CACHE = null;
// withWheels: parked cars bake the wheels into the trim (one draw call); driven cars spin their own
export function carGeometry(withWheels) {
  CACHE ??= {};
  const key = withWheels ? 'w' : 'n';
  if (CACHE[key]) return CACHE[key];

  const W = '#ffffff';
  const paint = [
    [sideExtrude(bodyShape(), 1.9, .07), W],
    [sideExtrude(roofShape(), 1.62, .05, 8), W],
  ];
  for (const sx of [-1, 1]) {
    paint.push([tube(V(sx * .8, .95, .95), V(sx * .74, 1.36, .12), .045, 6), W]);             // A-pillar
    paint.push([tube(V(sx * .82, .96, -1.56), V(sx * .74, 1.37, -.98), .075, 6), W]);         // C-pillar
    paint.push([box(.05, .42, .1, sx * .79, 1.16, -.42), W]);                                  // B-pillar
    paint.push([box(.2, .12, .09, sx * 1.04, 1.02, .78), W]);                                  // mirror cap
  }

  const glass = [[sideExtrude(glassShape(), 1.6, .04, 10), W]];
  for (const sx of [-1, 1]) glass.push([box(.16, .085, .012, sx * 1.05, 1.02, .73), W]);    // mirror glass

  const trim = [
    [box(1.84, .12, .14, 0, .37, 2.27), PLASTIC], [box(1.84, .12, .14, 0, .4, -2.25), PLASTIC],        // bumper lips
    [box(.86, .16, .06, 0, .58, 2.36), BLACK],                                                          // grille
    [box(.92, .025, .065, 0, .67, 2.365), CHROME], [box(.92, .025, .065, 0, .49, 2.365), CHROME],
    [box(.5, .11, .02, 0, .43, 2.36), PLATE], [box(.5, .11, .02, 0, .62, -2.355), PLATE],            // yellow Dutch plates
    [box(.36, .045, .006, .03, .43, 2.372), BLACK], [box(.36, .045, .006, .03, .62, -2.367), BLACK],
    [box(.04, .1, .006, -.22, .43, 2.372), '#1f3f9a'], [box(.04, .1, .006, -.22, .62, -2.367), '#1f3f9a'],
    [cyl(.045, .045, .16, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(.55, .3, -2.27), CHROME],      // exhaust
    [box(1.5, .22, .5, 0, .96, .55), '#202326'],                                                        // dashboard
  ];
  for (const sx of [-1, 1]) {
    trim.push([box(.03, .025, 2.6, sx * .79, .975, -.3), CHROME]);                                      // window line
    for (const z of [.92, -.42, -1.52]) trim.push([box(.012, .5, .014, sx * .952, .67, z), BLACK]);     // door shuts
    for (const z of [.18, -.86]) trim.push([box(.03, .03, .15, sx * .965, .84, z), CHROME]);            // handles
    trim.push([box(.07, .04, .1, sx * .95, 1.0, .78), PLASTIC]);                                        // mirror stalk
    trim.push([box(.02, .06, 2.0, sx * .955, .42, 0), PLASTIC]);                                        // side skirt
    // wheel wells: the arches cut through the whole body, so line them so you can't see through
    for (const wz of [1.45, -1.45]) {
      const well = new THREE.CylinderGeometry(.44, .44, .5, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
      trim.push([well.translate(sx * .7, .34, wz), '#090a0b']);
      trim.push([box(.02, .45, .88, sx * .45, .5, wz), '#090a0b']);                                    // inner wall
    }
  }

  const head = [], tail = [];
  for (const sx of [-1, 1]) {
    head.push([box(.42, .085, .12).rotateX(P(-12)).translate(sx * .62, .74, 2.27), '#fffaf0']);
    head.push([box(.38, .018, .06, sx * .62, .69, 2.31), '#eaf4ff']);                                   // daytime running light
    tail.push([box(.46, .09, .08, sx * .6, .82, -2.29), '#ff2216']);
  }
  tail.push([box(.74, .025, .05, 0, .8, -2.3), '#ff2216']);                                             // light bar across the boot
  tail.push([box(.2, .05, .02, 0, 1.38, -.97), '#ff2216']);                                             // third brake light

  // wheels already carry their own vertex colours, so they are appended rather than re-coloured
  let trimGeo = mergeColored(trim);
  if (withWheels) trimGeo = appendColored([trimGeo, ...WHEELS.map(([wx, wz]) => wheelGeometry().translate(wx, WHEEL_R, wz))]);

  CACHE[key] = {
    paint: mergeColored(paint), glass: mergeColored(glass), trim: trimGeo,
    head: mergeColored(head), tail: mergeColored(tail),
  };
  return CACHE[key];
}

// join geometries that already carry vertex colours
function appendColored(list) {
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

// paint is tinted per car (instance colour or material colour); the rest keeps its own colours
export function carMaterials({ color = '#ffffff', glassOpacity = 1 } = {}) {
  const lens = c => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: c });
  const m = {
    paint: new THREE.MeshPhysicalMaterial({ color, vertexColors: true, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .06 }),
    glass: new THREE.MeshStandardMaterial({ color: '#0c1116', metalness: .9, roughness: .04, envMapIntensity: 1.6,
      transparent: glassOpacity < 1, opacity: glassOpacity }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .55, side: THREE.DoubleSide }),
    head: lens(new THREE.Color(.55, .55, .55)),
    tail: lens(new THREE.Color(.45, .45, .45)),
  };
  for (const k of ['glass', 'trim', 'head', 'tail']) m[k].userData.noTint = true;
  return m;
}

// a complete car as a scene object, with front wheels on steering pivots
export function makeCar(color, opts = {}) {
  const g = carGeometry(false), mats = carMaterials({ color, ...opts });
  const group = new THREE.Group();
  for (const k of ['paint', 'glass', 'trim', 'head', 'tail']) {
    const m = new THREE.Mesh(g[k], mats[k]);
    m.castShadow = k === 'paint' || k === 'trim';
    group.add(m);
  }
  const wg = wheelGeometry(), wm = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .5, roughness: .45 });
  const wheels = WHEELS.map(([wx, wz, front]) => {
    const pivot = new THREE.Group(); pivot.position.set(wx, WHEEL_R, wz);
    const spin = new THREE.Mesh(wg, wm); spin.castShadow = true;
    pivot.add(spin); group.add(pivot);
    return { pivot, spin, front };
  });
  // lights: 0 = off (lens only), 1 = on, brake adds to the tail lights
  const lights = (on, brake = 0) => {
    mats.head.color.setScalar(on ? 2.2 : .55);
    mats.tail.color.setScalar(brake ? 3 : on ? 1.4 : .45);
  };
  return { group, wheels, mats, lights };
}
