import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// Per-instance aSty = (style, seed, partyWall). Styles:
//  1 terraced house   2 canal/shop house   3 office glass   4 warehouse   5 station hall
//  6 container        7 wood planks        8 gable top
//  9 water           10 asphalt road      11 red bike path  12 stoeptegels  13 klinkers
// 14 light: neon, strip lights, poster boxes (glows, much brighter at night)
// 15 plain asphalt (crossings, no lines)
const VERT_HEAD = /* glsl */`
attribute vec3 aSty; attribute vec4 aLog;   // aLog: logical centre (x, z) and size (w, d) of the piece, see warp.js
varying vec3 vLoc; varying vec3 vSize; varying vec3 vNrm; varying vec3 vSty; varying vec3 vWPos; varying vec2 vLog;
`;
const VERT_BODY = /* glsl */`
vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
vLoc = position * vSize; vNrm = normal; vSty = aSty;
vWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
vLog = aLog.xy + position.xz * aLog.zw;     // street-aligned ground coordinate, continuous across pieces
`;
const FRAG_HEAD = /* glsl */`
varying vec3 vLoc; varying vec3 vSize; varying vec3 vNrm; varying vec3 vSty; varying vec3 vWPos; varying vec2 vLog;
uniform float uNight, uWet;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n21(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
// anti-aliased grid line at cell edges; fades out where it would shimmer
float edgeLine(float c, float w) {
  float fw = fwidth(c), d = abs(fract(c) - .5);
  return smoothstep(.5 - w - fw, .5 - w + fw * .5, d) * (1. - smoothstep(.12, .35, fw));
}
`;
const FRAG_BODY = /* glsl */`
float glass = 0.; vec3 fEm = vec3(0.);
float fH = 0.;          // procedural height (m): joints, tiles; turned into a bumped normal below
float fRough = -1.;     // procedural roughness, -1 = keep the material's
{
  float st = floor(vSty.x + .5), seed = vSty.y, party = vSty.z;
  vec3 base = diffuseColor.rgb, c = base;
  bool sx = abs(vNrm.x) > .5;
  bool isParty = (party > .5 && party < 1.5 && sx) || (party > 1.5 && !sx && abs(vNrm.y) < .5);
  if (abs(vNrm.y) < .5 && st > .5 && st < 8.5) {
    float width = sx ? vSize.z : vSize.x;
    float u = (sx ? vLoc.z : vLoc.x) + width * .5;
    float y = vLoc.y, H = vSize.y;
    // brick walls: 22 x 6.5 cm stretcher bond, recessed mortar, a little colour per brick
    if (st == 1. || st == 2. || st == 8.) {
      vec2 bq = vec2(u / .22, y / .065); bq.x += .5 * mod(floor(bq.y), 2.);
      float bj = max(edgeLine(bq.x, .07), edgeLine(bq.y, .13));
      base *= (1. - .3 * bj) * (.88 + .14 * h21(floor(bq) + seed * 7.)) * (.94 + .1 * n21(vec2(u, y) * .35 + seed * 5.));
      c = base; fH = -bj * .006;
      fRough = .92 - .18 * uWet;
    } else if (st == 4. || st == 6.) fRough = .55 - .2 * uWet;        // painted metal sheds and containers
    else if (st == 7.) fRough = .85;
    if (st == 1.) {                                       // terraced house
      if (y < .45) c = base * .5;
      if (!isParty) {
        float cols = max(1., floor(width / 2.7 + .5)), cw = width / cols, ci = floor(u / cw), fu = (fract(u / cw) - .5) * cw;
        float fh = 2.9, fi = floor(y / fh), fy = y - fi * fh;
        bool door = fi < .5 && ci < .5;
        if (door) {
          if (abs(fu) < .55 && y > .05 && y < 2.25) {
            vec3 dc = mix(vec3(.1, .26, .2), mix(vec3(.42, .1, .08), vec3(.1, .16, .3), step(.66, seed)), step(.33, seed));
            c = (abs(fu) > .47 || y > 2.17) ? vec3(.92) : dc * (.85 + .15 * step(.5, fract(y * 3.)));
            if (abs(fu - .3) < .04 && abs(y - 1.05) < .04) c = vec3(.8, .7, .3);            // door handle
          } else if (abs(fu) < .55 && y > 2.3 && y < 2.7) glass = 1.;                      // fanlight
        } else if (fy > .8 && fy < 2.4 && abs(fu) < .72 && y < H - .2) {
          bool frame = abs(fu) > .65 || fy < .87 || fy > 2.33 || abs(fu) < .025 || abs(fy - 1.85) < .025;
          if (frame) c = vec3(.94); else glass = 1.;
        } else if (fy > .62 && fy < .8 && abs(fu) < .82) c = base * 1.35;                  // stone sill
        if (glass > .5) {
          float lit = step(.7 - .3 * uNight, h21(vec2(ci, fi) + seed * 31.));
          c = mix(vec3(.07, .09, .11), vec3(.34, .3, .25), lit * .55) + vec3(.0, .03, .05) * fract(fy * .4);
          if (!door && fy > 1.9 && abs(fu) < .63 && h21(vec2(ci, fi + 9.)) > .4) c = mix(c, vec3(.85, .82, .75), .55);  // vitrage
          fEm = vec3(1., .72, .42) * lit * .45;
        }
      }
    } else if (st == 2.) {                                // canal house / shop
      if (!isParty) {
        float sh = 3.4;
        if (y < sh) {
          float cols = max(1., floor(width / 4.5 + .5)), cw = width / cols, ci = floor(u / cw), fu = (fract(u / cw) - .5) * cw;
          if (y < .35) c = base * .45;
          else if (y < 2.95 && abs(fu) < cw * .5 - .35) {
            if (abs(fu) > cw * .5 - .45 || y < .45 || y > 2.85) c = vec3(.1);
            else { glass = 1.; c = vec3(.16, .14, .12); fEm = vec3(1., .82, .58) * .6 * step(.25, h21(vec2(ci, seed * 7.))); }
          } else if (y > 2.95) c = mix(base * .3, vec3(.95, .9, .75), .25 + .5 * h21(vec2(seed, 3.)));
        } else {
          float cols = max(1., floor(width / 2.3 + .5)), cw = width / cols, ci = floor(u / cw), fu = (fract(u / cw) - .5) * cw;
          float fh = 3., yy = y - sh, fi = floor(yy / fh), fy = yy - fi * fh;
          if (y > H - .55) c = base * 1.35;
          else if (fy > .55 && fy < 2.4 && abs(fu) < .52) {
            if (abs(fu) > .45 || fy < .62 || fy > 2.33 || abs(fu) < .025 || abs(fy - 1.7) < .03) c = vec3(.95);
            else {
              glass = 1.;
              float lit = step(.68 - .3 * uNight, h21(vec2(ci, fi) + seed * 17.));
              c = mix(vec3(.08, .1, .12), vec3(.3, .27, .22), lit * .6);
              fEm = vec3(1., .72, .42) * lit * .4;
            }
          } else if (fy > 2.4 && fy < 2.62 && abs(fu) < .64) c = base * 1.35;
        }
      }
    } else if (st == 3.) {                                // office glass
      float fh = 3.6, fi = floor(y / fh), fy = y - fi * fh, mw = 1.6, mi = floor(u / mw), fm = fract(u / mw);
      if (y < .3) c = base * .5;
      else if (fy > .9 || (fi < .5 && fy > .3)) {
        if (fm < .035 || fm > .965) c = base * .5;
        else {
          glass = 1.;
          float lit = step(.8 - .3 * uNight, h21(vec2(mi, fi) + seed * 13.));
          c = mix(vec3(.2, .27, .33), vec3(.55, .63, .7), clamp(y / H, 0., 1.) * .45 + .15 * h21(vec2(mi, fi)));
          fEm = vec3(.8, .88, 1.) * lit * .3;
        }
      } else c = base * .9;
    } else if (st == 4.) {                                // warehouse: corrugated metal, roll-up doors
      c = base * (.86 + .14 * step(.5, fract(u / .4)));
      if (y < .4) c = base * .5;
      if (sx) {
        float dc = abs(mod(u, 23.) - 11.5);
        if (dc < 2.6 && y < 4.6) { c = vec3(.55, .57, .58) * (.85 + .15 * step(.5, fract(y / .25))); if (dc > 2.42 || y > 4.42) c = vec3(.85, .6, .1); }
      }
      if (y > H - 2.4 && y < H - 1.3) { float fm = fract(u / 2.6); if (fm > .1 && fm < .9) { glass = 1.; c = vec3(.25, .3, .33); } }
    } else if (st == 5.) {                                // station hall: arched windows
      if (y < .6) c = base * .6;
      float cols = max(1., floor(width / 6. + .5)), cw = width / cols, fu = (fract(u / cw) - .5) * cw;
      bool arch = abs(fu) < 1.9 && y > 2.2 && (y < 10. || length(vec2(fu, y - 10.)) < 1.9);
      if (arch && H > 12.) {
        bool bar = abs(fract(fu / .95) - .5) > .44 || abs(fract(y / 1.1) - .5) > .45;
        if (bar) c = vec3(.22, .24, .26); else { glass = 1.; c = vec3(.28, .33, .36); fEm = vec3(1., .85, .6) * .2; }
      }
      if (y > H - 1.2 || abs(y - 1.4) < .2) c = base * 1.2;
    } else if (st == 6.) {                                // shipping container
      c = base * (.78 + .22 * smoothstep(.2, .35, abs(fract(u / .32) - .5)));
      if (y < .15 || y > H - .15) c = base * .6;
    } else if (st == 7.) {                                // wooden planks
      c = base * (.82 + .18 * step(.1, fract(u / .16))) * (.93 + .07 * h21(vec2(floor(u / .16), seed)));
    } else if (st == 8.) {                                // gable top: one attic window
      float fu = u - width * .5;
      if (!isParty && abs(fu) < .5 && y > .5 && y < 1.9) { if (abs(fu) > .43 || y < .57 || y > 1.83) c = vec3(.95); else { glass = 1.; c = vec3(.09, .11, .13); } }
      if (y > H - .3) c = base * 1.35;
    }
  } else if (vNrm.y > .5) {
    vec2 w = vLog;
    float dry = .9;                                       // roughness when dry
    if (st == 12.) {                                      // 30x30 pavement tiles
      float l = max(edgeLine(w.x / .3, .04), edgeLine(w.y / .3, .04));
      c = base * (1. - .28 * l) * (.94 + .06 * h21(floor(w / .3)));
      fH = -l * .004; dry = .85;
    } else if (st == 13.) {                               // klinkers, running bond
      vec2 q = vec2(w.x / .21, w.y / .1); q.x += .5 * mod(floor(q.y), 2.);
      float l = max(edgeLine(q.x, .07), edgeLine(q.y, .09));
      c = base * (1. - .3 * l) * (.88 + .14 * h21(floor(q)));
      fH = -l * .006 + h21(floor(q)) * .002; dry = .8;
    } else if (st == 10. || st == 15.) {                  // asphalt; 10 with dashed centre and edge lines, 15 plain (crossings)
      bool lines = st == 10.;
      bool ax = lines && vSize.x > vSize.z + 1., az = lines && vSize.z > vSize.x + 1.;
      float across = ax ? vLoc.z : vLoc.x, along = ax ? vLog.x : vLog.y, hw = (ax ? vSize.z : vSize.x) * .5;
      float g = h21(floor(w * 7.));
      c = base * (.9 + .12 * g) * (.92 + .12 * n21(w * .4));
      fH = g * .0015; dry = .78 + .12 * n21(w * 1.7);
      if ((ax || az) && abs(across) < .07 && fract(along / 4.) < .5) { c = vec3(.82); dry = .55; }
      if ((ax || az) && abs(abs(across) - hw + .3) < .06) { c = vec3(.75); dry = .55; }
    } else if (st == 11.) {                               // red asphalt bike path
      c = base * (.88 + .14 * h21(floor(w * 6.)));
      fH = h21(floor(w * 6.)) * .0012; dry = .8;
    } else if (st == 9.) {                                // canal water
      float r = sin(w.x * .9 + w.y * .35) * sin(w.y * 1.3 - w.x * .45);
      c = base * (.82 + .18 * r); glass = 1.; dry = .05;
    } else if (st > .5 && st < 6.5) { c = base * .5 + vec3(.05); dry = .85; }   // flat roofs
    // rain: everything darkens and gets a sheen; puddles collect in the low spots and turn into mirrors
    if (st != 9.) {
      float pud = smoothstep(.58, .7, n21(w * .28 + 3.1) * .75 + n21(w * 1.3) * .25) * uWet;
      c *= 1. - .28 * uWet - .25 * pud;
      dry = mix(dry, dry * .45, uWet);
      fRough = mix(dry, .04, pud);
      fH *= 1. - pud;
    }
  }
  fEm *= 1. + 2.4 * uNight;
  if (st == 14.) { c = base; fEm = base * (.45 + 1.9 * uNight); }   // neon, light strips, poster boxes
  diffuseColor.rgb = c;
}
`;

// shared by every city material: 0 = day, 1 = night; uWet 0 = dry, 1 = soaked (set from main.js)
export const CITY_U = { uNight: { value: 0 }, uWet: { value: 0 } };

// turn the procedural height fH into a bumped normal (screen-space derivatives, like three's bump map)
const BUMP = /* glsl */`
{
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float dhx = dFdx(fH), dhy = dFdy(fH);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
  if (abs(det) > 1e-8) normal = normalize(abs(det) * normal - grad);
}
`;

export function cityMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = CITY_U.uNight;
    sh.uniforms.uWet = CITY_U.uWet;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_BODY)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (fRough >= 0.) roughnessFactor = fRough;\nroughnessFactor = mix(roughnessFactor, .12, glass);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fEm;');
  };
  return m;
}

// Roof tiles: horizontal courses with a slight staggered variation.
export function roofMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRL;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float row = vRL.y / .28; float k = fract(row); float col = vRL.x / .22 + .5 * mod(floor(row), 2.);
          diffuseColor.rgb *= (.72 + .28 * smoothstep(0., .25, k)) * (.92 + .08 * fract(sin(floor(col) * 12.9 + floor(row) * 78.2) * 437.5)); }`);
  };
  return m;
}
