import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { World, districtAt, CAM_FADE } from './world.js';
import { placeName } from './social.js';
import { Activities } from './activities.js';
import { PauseMenu } from './pausemenu.js';
import { Player } from './player.js';
import { Hud } from './hud.js';
import { Bikes } from './bikes.js';
import { Traffic } from './traffic.js';
import { Highway } from './highway.js';
import { StreetCars } from './streetcars.js';
import { Theft } from './theft.js';
import { Police } from './police.js';
import { BoaCars } from './boacars.js';
import { FootAgents } from './agents.js';
import { LowPolyWorld } from './lowpoly.js';
import { Cameras } from './cameras.js';
import { Economy, UPGRADES } from './economy.js';
import { Sound } from './audio.js';
import { Intro } from './intro.js';
import { Civilians } from './npcs.js';
import { Combat } from './combat.js';
import { Phone, PHONE_KEY } from './phone.js';
import { CityLife } from './citylife.js';
import { CITY_U } from './shaders.js';
import { ShoeStore, SHOES_KEY } from './shoes.js';
import { Casino } from './casino.js';
import { StripClub } from './club.js';
import { Stores } from './stores.js';
import { GasStation } from './gasstation.js';
import { CarTheft } from './cars.js';
import { DEFAULT_SONG } from './song.js';
import { PostProcessing } from './graphics/PostProcessing.js';
import { SkyEnvironment } from './graphics/Environment.js';
import { DevMenu } from './dev.js';
import { LookEditor, LOOK_KEY } from './looks.js';
import { Story, STORY_KEY } from './story.js';
import { TouchControls, setMobile } from './touch.js';
import { pushWarp, popWarp, pushCamera, popCamera, warp } from './warp.js';

// ---------- renderer, scene, Dutch weather ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const SKY = new THREE.Color('#a9b3b8');
scene.background = SKY;
scene.fog = new THREE.FogExp2(SKY, 0.0105);            // ~150 m grey wall hides the far city

// sky dome: horizon in the fog colour (so the city melts into it), darker and bluer overhead,
// a soft brighter band where the sun sits behind the clouds and slow drifting cloud shapes
const SKY_TOP = new THREE.Color('#6d7c88');
const skyU = { uHorizon: { value: SKY }, uTop: { value: SKY_TOP }, uSun: { value: new THREE.Vector3(.4, .35, -.8).normalize() }, uGlow: { value: new THREE.Color('#fff1dc') }, uTime: { value: 0 }, uNight: { value: 0 } };
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * .9999; }',
  fragmentShader: `uniform vec3 uHorizon, uTop, uGlow, uSun; uniform float uTime, uNight; varying vec3 vDir;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float y = max(vDir.y, 0.);
      vec3 c = mix(uHorizon, uTop, pow(y, .55));
      vec2 p = vDir.xz / (y + .18) * 1.6 + vec2(uTime * .012, uTime * .004);
      float cl = n(p) * .55 + n(p * 2.3) * .3 + n(p * 5.1) * .15;
      c = mix(c, uHorizon * 1.12, smoothstep(.45, .8, cl) * .55 * smoothstep(0., .25, y));
      c = mix(c, uHorizon * .82, smoothstep(.55, .25, cl) * .25 * smoothstep(0., .3, y));
      float s = max(dot(vDir, uSun), 0.);
      c += uGlow * (pow(s, 6.) * .18 + pow(s, 60.) * .25) * (1. - uNight * .7);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
skyDome.renderOrder = -1; skyDome.frustumCulled = false;
const post = new PostProcessing(renderer);                     // bloom + MSAA (graphics/PostProcessing.js)
const skyEnv = new SkyEnvironment(renderer, scene, skyDome.material);   // sky reflections (graphics/Environment.js)
skyDome.userData.noWarp = true;
scene.add(skyDome);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 420);
const hemi = new THREE.HemisphereLight('#dfe6ea', '#4d5444', 1.5);
hemi.userData.noWarp = true;
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 220 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = .035;                                   // no self-shadow stripes on round limbs
sun.userData.noWarp = sun.target.userData.noWarp = true;          // placed by renderWorld()
scene.add(sun, sun.target);
// your bike lamp: only noticeable at night (L switches it off)
const headlight = new THREE.SpotLight('#fff1d0', 0, 30, .42, .6, 1.3);
scene.add(headlight, headlight.target);

// day → dusk → night, plus rain: sky, fog, lights, lit windows and signs
// the GTA look: a clear, blue Leonida sky, pink-orange sunsets, warm golden sunlight
const C_DAY = new THREE.Color('#a4c8e2'), C_DUSK = new THREE.Color('#e8907e'), C_NIGHT = new THREE.Color('#121a2e');
const SUN_DAY = new THREE.Color('#ffe9c6'), SUN_DUSK = new THREE.Color('#ff8a5a'), MOON = new THREE.Color('#9fb3d9');
const HS_DAY = new THREE.Color('#dfe6ea'), HS_NIGHT = new THREE.Color('#56688c'), HG_DAY = new THREE.Color('#4d5444'), HG_NIGHT = new THREE.Color('#171b21');
function applyLight(n, dusk, rain) {
  const du = Math.min(1, dusk) * (1 - n * .6);
  SKY.copy(C_DAY).multiplyScalar(1 - rain * .12).lerp(C_DUSK, du * .7).lerp(C_NIGHT, n);
  scene.fog.color.copy(SKY);
  SKY_TOP.set('#3f86c8').lerp(new THREE.Color('#6d7c88'), rain * .8).lerp(new THREE.Color('#7a4f8a'), du * .55).lerp(new THREE.Color('#05080f'), n);
  skyU.uGlow.value.copy(sun.color); skyU.uNight.value = n;
  scene.fog.density = .0105 + n * .005 + rain * .003;
  hemi.intensity = 1.5 - n * 1.02 - rain * .15;
  hemi.color.copy(HS_DAY).lerp(HS_NIGHT, n); hemi.groundColor.copy(HG_DAY).lerp(HG_NIGHT, n);
  sun.intensity = (1.5 - rain * .35) * (1 - n) + .3 * n;
  sun.color.copy(SUN_DAY).lerp(SUN_DUSK, du).lerp(MOON, n);
  renderer.toneMappingExposure = 1.05 + n * .3;
  CITY_U.uNight.value = n;
  CITY_U.uWet.value = Math.min(1, rain * 1.15);              // wet streets, puddles
  world.setNight(n);
}

const world = new World(scene);
const audio = new Sound();
world.audio = audio;
const bikes = new Bikes(scene, world);
const traffic = new Traffic(scene, world);
const highway = new Highway(scene, world, audio);         // cars and trucks on A7 and A42
const streetCars = new StreetCars(scene, world, audio);  // cars in the streets, slow in Het Dorp
const player = new Player(scene, world, bikes);
player.position.copy(world.spawn);
const hud = new Hud(world);
const theft = new Theft(scene, world, bikes, player, hud);
// you start on foot; your own omafiets stands parked right next to you (F to get on)
bikes.addOwned('oma', world.spawn.x + .4, world.spawn.z + 1.3, Math.PI / 2);
const police = new Police(scene, world, player, theft, hud, bikes);
const boaCars = new BoaCars(scene, world, player, police, hud, audio);   // three stars and up: Handhaving in cars
const cameras = new Cameras(scene, world, player, theft, police, hud);
const economy = new Economy(scene, world, player, bikes, theft, police, hud);
const npcs = new Civilians(scene, world, player, police, hud);
const agents = new FootAgents(scene, world, player, police, hud, audio);  // two stars and up: officers on foot who shoot
police.foot = agents; agents.npcs = npcs;
const combat = new Combat(scene, world, player, npcs, police, hud, economy);
const phone = new Phone({ scene, world, player, police, economy, npcs, hud, audio, theft });
const life = new CityLife({ world, npcs, bikes, police, player, hud, audio, phone });
phone.life = life;
const shoes = new ShoeStore(scene, world, player, economy, hud, audio);
const casino = new Casino(scene, world, player, economy, hud, audio);
const club = new StripClub(scene, world, player, economy, hud, audio);
const stores = new Stores(scene, world, player, economy, police, hud, audio);
const tank = new GasStation({ scene, world, player, police, hud, audio, economy });   // Tank & Go: G with a weapon at the till = hold-up
const cars = new CarTheft(scene, world, player, economy, police, hud, audio);
const looks = new LookEditor(player, audio);
const story = new Story({ scene, world, player, police, phone, economy, npcs, hud, audio, cameras, bikes, cars, theft });
phone.story = story;
player.bikeLight = true;
// the fietsenmaker's bikes are alarmed: first cut or battery = siren + BOAs
theft.onAlarm = b => { audio.play('alarm', b.x, b.z); police.alarm(player.position, "Alarm bij de fietsenmaker! BOA's onderweg"); };
// robbery loot goes straight into your pocket
npcs.onLoot = n => { if (!n) return; economy.cash += n; economy.earned += n; economy.save(); hud.cash(economy.cash, true); };
police.onBust = () => {
  cars.exit(true, true);                // stay at the spawn where the bust put you
  phone.onBust();
  story.onBust();
  combat.reset();
  if (economy.confiscate()) setTimeout(() => hud.toast('Je wapens zijn in beslag genomen'), 1200);
  // like GTA's bail: a fine of a fifth of your cash (at least €50 if you have it, at most €1.500)
  const fine = Math.min(economy.cash, Math.min(1500, Math.max(50, Math.round(economy.cash * .2))));
  if (fine > 0) {
    economy.cash -= fine; economy.save(); hud.cash(economy.cash, false);
    setTimeout(() => hud.toast(`Boete van de BOA: −€ ${fine.toLocaleString('nl-NL')}`), 2200);
  }
};
// lives: 5 hearts (100 hp). The red search light of a chasing BOA drains them (about 6 s from full),
// out of the light they come back after a short breather. Empty = picked up.
const MAX_HP = 100, HEAL = 8, HEAL_AFTER = 5, LIGHT_DRAIN = 33;   // in a BOA's search light: full to empty in about 3 s
player.hp = MAX_HP; player.safeT = 0;
// dev menu: the low-poly city, a second map; the story, the jobs and the chase go on there too
const lowpoly = new LowPolyWorld({ scene, world, player, hud, cars, renderer, game: { police, npcs, phone, story, cameras, bikes, boaCars, agents, shoes, casino, club, stores, life, tank } });
boaCars.street = streetCars; boaCars.lowpoly = lowpoly;   // patrol cars keep a gap to the other traffic
// ---------- the living world: filming, clips, the radio DJ (npcs.js, social.js, audio.js) ----------
npcs.cars = cars;
// carjacking (cars.js): the driver on the pavement, a stolen-car report, people filming
cars.street = streetCars; cars.lowpoly = lowpoly;                // both maps have traffic you can hijack
cars.onJack = (out, sc) => { npcs.ejected(out, sc.h + Math.PI / 2); police.report(new THREE.Vector3(out.x, 0, out.z), 1); };
const where = () => placeName(lowpoly.on ? 'lowpoly' : districtAt(player.position.x, player.position.z));
npcs.onClip = c => audio.breaking(`We krijgen net beelden binnen op onze socials uit ${c.place}. ${c.title} Handhaving is onderweg.`);
cars.onCrash = (c, dmg) => npcs.spectacle(player.position, (c.hp ?? 100) < 40 ? 'smoke' : 'crash');
audio.onDJ = (name, text) => hud.dj(name, text);
// what the DJs say about the town: the rush hour, the night, the weather, a chase going on
audio.newsLine = id => {
  const h = life.hour, hh = Math.floor(h), mm = String(Math.floor((h % 1) * 60)).padStart(2, '0'), lv = police.level;
  if (id === 'scanner') return lv > 0 ? `Meldkamer aan alle eenheden: verdachte gezien in ${where()}. Melding niveau ${lv}.` : null;
  const opts = [];
  if (life.period === 'ochtendspits') opts.push('Het staat weer muurvast op de snelweg richting De Rijke Stad, mensen. Doe rustig aan.', `Het is ${hh} uur ${mm}, ochtendspits. Iedereen op weg naar zijn werk, behalve jij misschien.`);
  if (life.period === 'avondspits') opts.push('Avondspits! De snelweg staat vast van De Rijke Stad tot aan Het Dorp.', 'Iedereen wil naar huis. Op de uitvalswegen staat het muurvast.');
  if (life.period === 'nacht') opts.push(`Het is ${hh <= 5 ? hh : hh} uur 's nachts, de straten zijn uitgestorven. Perfect moment voor een nachtelijke rit.`, 'Nachtdienst hier. Alleen wij, de BOA\'s en de vossen zijn nog wakker.');
  if (life.period === 'avond') opts.push('De avond valt over de stad. De lantaarns gaan aan.');
  if (life.rain > .65) opts.push('Het weer: regen, regen en nog eens regen. Rijd voorzichtig, het is glad.');
  if (lv >= 2) opts.push(`We horen dat er een achtervolging bezig is in ${where()}. Ga even aan de kant, mensen.`);
  const clip = npcs.social.last;
  if (clip && performance.now() - clip.t < 180000) opts.push(`Iedereen heeft het over die video uit ${clip.place}. ${npcs.social.total()} clips al. Wie is die gast?`);
  if (id === 'praat') opts.push(`Het is ${hh} uur ${mm}. U luistert naar Praatradio. Het nieuws.`);
  return opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
};
const dev = new DevMenu({ player, economy, police, npcs, life, phone, world, cars, hud, lowpoly, maxHp: MAX_HP });
hud.lives(player.hp, MAX_HP, false);
let aimBlend = 0, lastTalk = false;
const lastGood = new THREE.Vector3().copy(world.spawn);

// Dealer marker: floating yellow diamond above the van
const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.6), new THREE.MeshBasicMaterial({ color: '#ffc917' }));
marker.position.copy(world.dealer).setY(4.2);
lowpoly.onSwap = () => marker.position.copy(world.dealer).setY(4.2);   // the heler is somewhere else on that map
scene.add(marker);

// Rain
const RAIN = 3500, rainPos = new Float32Array(RAIN * 3);
for (let i = 0; i < RAIN; i++) { rainPos[i * 3] = Math.random() * 80 - 40; rainPos[i * 3 + 1] = Math.random() * 30; rainPos[i * 3 + 2] = Math.random() * 80 - 40; }
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: '#d6dee3', size: .07, transparent: true, opacity: .6, depthWrite: false }));
rain.frustumCulled = false;
scene.add(rain);

// ---------- input ----------
const keys = {};
let yaw = -Math.PI / 2, pitch = .32, dist = 6.5, camDist = 6.5, camFree = 0, camY = null;
let started = false, paused = false, lastLook = -10;

addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement && e.target.type === 'number' && e.code !== 'Escape') return;   // typing a number (roulette) is not playing
  const first = !keys[e.code];
  keys[e.code] = true;
  if (e.code === 'KeyH') hud.toggleHelp();
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (!started || paused || !first) return;
  if (intro.active) { if (['Space', 'Escape', 'Enter'].includes(e.code)) intro.skip(); return; }
  if ((e.code === "F2" || e.code === "Backquote") && !phone.open && !economy.open && !shoes.open && !stores.open && !casino.open && !acts.open) { e.preventDefault(); dev.toggle(); return; }
  if (dev.open) { if (e.code === 'Escape') dev.toggle(false); return; }
  if (story.talking) { if (['Space', 'Enter', 'KeyE'].includes(e.code)) story.dlg.key(); return; }
  if (phone.open) { phone.key(e); return; }
  if (phone.traveling) return;
  if (acts.open) { acts.key(e); return; }
  if (economy.open) { if (e.code === 'KeyE' || e.code === 'Escape') closeShop(); return; }
  if (shoes.open) { if (e.code === 'KeyE' || e.code === 'Escape') closeShoes(); return; }
  if (casino.open) { if (e.code === "KeyE" || e.code === "Escape") closeCasino(); return; }
  if (stores.open) { if (e.code === 'KeyE' || e.code === 'Escape') closeStore(); return; }
  if (e.code === 'KeyP') { phone.toggle(); return; }
  if (e.code === 'KeyE' && phone.useE()) return;
  if (e.code === 'KeyE' && acts.pressE()) return;
  if (e.code === 'KeyE' && economy.near()) { openShop(); return; }
  if (e.code === 'KeyE' && shoes.near()) { openShoes(); return; }
  if (e.code === "KeyE" && casino.near()) { openCasino(casino.near()); return; }
  if (e.code === 'KeyE' && stores.near()) { openStore(stores.near()); return; }
  if (e.code === 'KeyE' && club.near()) { club.tip(); return; }
  if (e.code === 'KeyF' && !e.repeat) { if (!cars.pressF()) theft.pressF(); }
  if (e.code === 'Space') { if (theft.mini) theft.hitLock(); else if (!cars.driving && player.jump()) audio.play('tap'); }   // in a car: the handbrake
  if (e.code === 'KeyJ' && economy.has('jammer')) cameras.jam();
  if (e.code === 'KeyB') audio.play('bell');
  if (e.code === 'KeyT') story.ability('josh');
  if (e.code === 'KeyV') story.ability('milo');
  if (e.code === 'KeyL') { player.bikeLight = !player.bikeLight; audio.play('click'); hud.toast(player.bikeLight ? 'Fietslamp aan' : "Fietslamp uit · 's nachts zien ze je minder snel (en jij hen ook)"); }
  if (e.code === 'Digit1') combat.select('none');
  if (e.code === 'Digit2') combat.select('knife');
  if (e.code === 'Digit3') combat.select('gun');
  if (e.code === 'KeyX') combat.attack(camera);
  if (e.code === 'KeyC') combat.aiming = true;
  if (e.code === 'KeyG') { if (player.bike) hud.toast('Eerst afstappen (F)'); else if (combat.armed) { if (!tank.start(combat.weapon)) npcs.rob(combat.weapon); } else npcs.intimidate(false); }
  if (e.code === 'KeyM') hud.toast(audio.toggleMute() ? 'Geluid uit' : 'Geluid aan');
  if (e.code === 'KeyR') {                     // R = next station, Shift+R = previous
    const s = audio.nextStation(e.shiftKey ? -1 : 1);
    if (s.car) showRadio(s);
    else { $('radio').textContent = s.line ? s.name : 'Oortjes uit · R'; hud.toast(s.line || 'Oortjes uit'); }
  }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyC') combat.aiming = false; });
// the car radio dial (GTA): the station icons in a row at the top, the one playing big, its name under it
function showRadio(s) {
  const el = document.getElementById('carRadio');
  if (!el) return;
  el.querySelector('.icons').innerHTML = s.dial.map(d => `<span class="${d.on ? 'on' : ''}">${d.icon}</span>`).join('');
  el.querySelector('b').textContent = s.name;
  el.classList.add('on');
  clearTimeout(showRadio.t); showRadio.t = setTimeout(() => el.classList.remove('on'), 2600);
}
// mouse: left = stab/shoot, right = aim (only once the mouse is captured, the first click captures it)
addEventListener('mousedown', e => {
  if (!started || paused || acts.open || economy.open || shoes.open || stores.open || casino.open || dev.open || intro.active || phone.open || story.talking || document.pointerLockElement !== canvas) return;
  if (e.button === 0) combat.attack(camera);
  if (e.button === 2) combat.aiming = true;
});
addEventListener('mouseup', e => { if (e.button === 2) combat.aiming = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---------- settings (saved in this browser) ----------
const SET_KEY = 'accu-asphalt-settings';
const settings = Object.assign({ vol: 80, music: 60, sens: 100, invert: false, quality: 'high', fps: true, bloom: true, voices: true },
  (() => { try { return JSON.parse(localStorage.getItem(SET_KEY) || '{}'); } catch (_) { return {}; } })());
function applySettings() {
  audio.setVolume(settings.vol / 100); audio.setMusic(settings.music / 100);
  const q = settings.quality;
  renderer.setPixelRatio(q === 'low' ? 1 : q === 'mid' ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  post.resize();
  sun.castShadow = q !== 'low';
  post.enabled = settings.bloom && q !== 'low';
  audio.voices = settings.voices; if (!settings.voices) audio.hush();
  skyEnv.enabled = q !== 'low';
  const size = q === 'high' ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  document.getElementById('fps').style.display = settings.fps ? '' : 'none';
  try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (_) {}
}

const look = (mx, my) => {
  const s = settings.sens / 100;
  yaw -= mx * .0026 * s;
  pitch = Math.min(1.25, Math.max(.05, pitch + my * .002 * s * (settings.invert ? -1 : 1)));
  if (Math.abs(mx) > 1) lastLook = clock.elapsedTime;
};
addEventListener('mousemove', e => {
  if (!started || paused || phone.open) return;
  if (document.pointerLockElement === canvas || (e.buttons & 1)) look(e.movementX, e.movementY);
});
addEventListener('wheel', e => { if (phone.open) return; dist = Math.min(13, Math.max(3, dist + e.deltaY * .005)); }, { passive: true });

const poster = document.getElementById('poster');
const go = document.getElementById('go');
const again = document.getElementById('again');
const $ = id => document.getElementById(id);
const isMobile = () => document.body.classList.contains('mobile');
const lock = () => { if (isMobile() || window.__PROMO) return;   // the trailer (promo.html) never grabs the mouse
 try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch (_) {} };   // phone mode: no mouse to capture
const INTRO_KEY = 'accu-asphalt-intro-seen';
const introSeen = () => { try { return !!localStorage.getItem(INTRO_KEY); } catch (_) { return false; } };

// where the gameplay camera will be: used as the last point of the intro spline
const finalView = () => {
  const t = player.position.clone(); t.y += 1.6;
  const d = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  return { target: t, position: t.clone().addScaledVector(d, dist) };
};
const intro = new Intro(scene, camera, audio, finalView);
intro.onDone = () => {
  audio.quiet(false);
  $('letterbox').classList.remove('on'); $('skip').classList.remove('on');
  hud.show(true); camDist = dist;
  try { localStorage.setItem(INTRO_KEY, '1'); } catch (_) {}
};

// intro song: always Intro.mp3 from the game folder (the title screen usually hands it over already)
if (!intro.music) { intro.music = new Audio(DEFAULT_SONG.url); intro.music.preload = 'auto'; }

// ---------- main menu ----------
const setLabel = (btn, big, small) => { btn.querySelector('span').textContent = big; btn.querySelector('small').textContent = small; };
function menuLabels() {
  if (started) {
    setLabel(go, 'Verder spelen', 'Terug de regen in');
    $('menuKick').textContent = 'Gepauzeerd';
  } else {
    setLabel(go, 'Spelen', introSeen() ? 'Verder waar je was' : 'Begint met de intro');
  }
  $('progSub').textContent = `${euroFmt(economy.cash)} op zak`;
  poster.classList.toggle('paused', started);
}
const euroFmt = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
let menuPanel = null;
function openPanel(name) {
  menuPanel = name;
  for (const p of ['look', 'controls', 'settings', 'progress']) $('panel-' + p).classList.toggle('open', p === name);
  for (const b of document.querySelectorAll('#menuNav [data-panel]')) b.classList.toggle('active', b.dataset.panel === name);
  if (name === 'progress') renderProgress();
  if (name === 'look') looks.show();
}
function showMenu(on) {
  poster.classList.toggle('hide', !on);
  if (on) { menuLabels(); openPanel(null); touch?.reset(); setTimeout(() => go.focus({ preventScroll: true }), 50); }
}
document.querySelectorAll('#menuNav [data-panel]').forEach(b => b.addEventListener('click', () => openPanel(menuPanel === b.dataset.panel ? null : b.dataset.panel)));
document.querySelectorAll('#menuNav button').forEach(b => {
  b.addEventListener('mouseenter', () => { if (!b.disabled) { b.focus({ preventScroll: true }); audio.play('toast'); } });
});
// arrow keys walk through the menu
addEventListener('keydown', e => {
  if (poster.classList.contains('hide')) return;
  const items = [...document.querySelectorAll('#menuNav button:not(:disabled)')];
  const i = items.indexOf(document.activeElement);
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
    e.preventDefault();
    const n = items[(i + (e.code === 'ArrowDown' ? 1 : -1) + items.length) % items.length] || items[0];
    n?.focus({ preventScroll: true }); audio.play('toast');
  }
});

function renderProgress() {
  $('progStats').innerHTML = [
    ['Op zak', euroFmt(economy.cash)], ['Totaal verdiend', euroFmt(economy.earned)],
    ['Kogels', economy.has('pistool') ? economy.ammo : '·'], ['Gereedschap', `${UPGRADES.filter(u => !u.repeat && economy.has(u.id)).length} / ${UPGRADES.filter(u => !u.repeat).length}`],
  ].map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('');
  $('progOwned').innerHTML = UPGRADES.filter(u => !u.repeat).map(u => `<span class="${economy.has(u.id) ? '' : 'no'}">${u.name}</span>`).join('');
}

// settings panel wiring
const bindRange = (id, key, fmt = v => v) => {
  const el = $(id), out = el.nextElementSibling;
  el.value = settings[key]; out.textContent = fmt(settings[key]);
  el.addEventListener('input', () => { settings[key] = +el.value; out.textContent = fmt(settings[key]); applySettings(); });
};
bindRange('setVol', 'vol'); bindRange('setMusic', 'music'); bindRange('setSens', 'sens', v => (v / 100).toFixed(1) + '×');
$('setInvert').checked = settings.invert; $('setInvert').addEventListener('change', e => { settings.invert = e.target.checked; applySettings(); });
$('setFps').checked = settings.fps; $('setFps').addEventListener('change', e => { settings.fps = e.target.checked; applySettings(); });
$('setBloom').checked = settings.bloom; $('setBloom').addEventListener('change', e => { settings.bloom = e.target.checked; applySettings(); });
$('setVoices').checked = settings.voices; $('setVoices').addEventListener('change', e => { settings.voices = e.target.checked; applySettings(); });
const qBtns = [...document.querySelectorAll('#setQuality button')];
const markQ = () => qBtns.forEach(b => b.classList.toggle('on', b.dataset.q === settings.quality));
qBtns.forEach(b => b.addEventListener('click', () => { settings.quality = b.dataset.q; markQ(); applySettings(); }));
markQ(); applySettings();

// phone mode (touch.js): on-screen joystick and buttons, smaller HUD, lighter graphics
const touch = new TouchControls({ look });
const mobileLabel = () => setLabel($('mobileBtn'), isMobile() ? 'Telefoon-modus: aan' : 'Spelen op telefoon', isMobile() ? 'Aanraakknoppen aan · tik om uit te zetten' : 'Aanraakknoppen, kleinere HUD, lichtere graphics');
$('mobileBtn').addEventListener('click', () => {
  const on = !isMobile(); setMobile(on); touch.reset();
  if (on && settings.quality === 'high') { settings.quality = 'low'; markQ(); applySettings(); }   // phones run smoother on low
  mobileLabel(); audio.play('click');
});
mobileLabel();
if (isMobile() && settings.quality === 'high') { settings.quality = 'low'; markQ(); applySettings(); }

function begin(withIntro) {
  started = true; paused = false;
  showMenu(false);
  try { audio.init(); applySettings(); } catch (err) { console.warn('audio', err); }
  canvas.focus(); lock();
  if (withIntro) {
    try {
      yaw = player.heading + Math.PI;
      hud.show(false); $('letterbox').classList.add('on'); $('skip').classList.add('on');
      audio.quiet(true);                                // only the intro song, no game sound
      intro.start();
    } catch (err) { intro.active = false; intro.onDone(); window.showErr?.(err.message); }
  } else { hud.show(true); intro.fadeMusic(); }      // the title song fades out as you ride off
}
go.addEventListener('click', () => begin(!started && !introSeen()));
again.addEventListener('click', () => begin(true));
canvas.addEventListener('click', () => { if (started && !paused && !phone.open && document.pointerLockElement !== canvas) lock(); });
let lockExitAt = 0;
// things to do between the missions: gym, darts, time trial, barber, boutique, houses (activities.js)
const acts = new Activities({ scene, world, player, economy, hud, audio, police, cars, shoes, npcs, phone, life });
acts.onOpen = () => { for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); };
acts.onClose = () => { lockExitAt = performance.now(); lock(); };
life.setPois();                                            // the new places on the map too
// the pause menu while playing (pausemenu.js): map, story, crew, stats and the settings
const pm = new PauseMenu({ phone, story, economy, police, player, life, acts, npcs, looks, audio, lowpoly, districtAt,
  onResume: () => { pm.close(); paused = false; canvas.focus(); lock(); },
  onMainMenu: () => { pm.close(); showMenu(true); } });
addEventListener('keydown', e => { if (pm.on && !e.repeat && pm.key(e)) e.preventDefault(); });
function openShop() {
  if (!economy.show()) return;
  for (const k in keys) keys[k] = false;
  if (document.pointerLockElement) document.exitPointerLock();
}
function closeShop() { economy.hide(); lockExitAt = performance.now(); lock(); }
function openShoes() { if (life.hour < 9 || life.hour >= 21) { hud.toast('WHS is dicht · open van 9 tot 21 uur'); return; } shoes.show(); for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); }
function closeShoes() { shoes.hide(); lockExitAt = performance.now(); lock(); }
function openCasino(k) { casino.show(k); for (const c in keys) keys[c] = false; if (document.pointerLockElement) document.exitPointerLock(); }
function closeCasino() { casino.hide(); lockExitAt = performance.now(); lock(); }
casino.onClose = closeCasino;
function openStore(id) { if (!stores.show(id)) return; for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); }
function closeStore() { stores.hide(); lockExitAt = performance.now(); lock(); }
stores.onClose = closeStore;
shoes.onClose = closeShoes;
economy.onClose = closeShop;
phone.onOpen = () => { for (const k in keys) keys[k] = false; combat.aiming = false; if (document.pointerLockElement) document.exitPointerLock(); };
phone.onClose = () => { lockExitAt = performance.now(); canvas.focus(); lock(); };
phone.onTravel = () => { cars.exit(true, true); camDist = dist; };
dev.g.onOpen = () => { for (const k in keys) keys[k] = false; combat.aiming = false; if (document.pointerLockElement) document.exitPointerLock(); };
dev.g.onClose = () => { lockExitAt = performance.now(); canvas.focus(); lock(); };
// two clicks instead of confirm(): pop-ups can be blocked in embedded pages
const resetBtn = document.getElementById('reset');
resetBtn.classList.add('danger');
let resetArmed = false;
resetBtn.addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true; resetBtn.classList.add('armed'); resetBtn.textContent = 'Zeker weten? Klik nog een keer';
    setTimeout(() => { resetArmed = false; resetBtn.classList.remove('armed'); resetBtn.textContent = 'Voortgang wissen'; }, 3000);
    return;
  }
  economy.reset(); try { localStorage.removeItem(INTRO_KEY); localStorage.removeItem(PHONE_KEY); localStorage.removeItem(SHOES_KEY); localStorage.removeItem(LOOK_KEY); localStorage.removeItem(STORY_KEY); } catch (_) {} location.reload();
});
addEventListener('keydown', e => {
  if (e.code !== 'Escape' || e.phoneHandled || phone.open || window.__PROMO) return;
  if (!poster.classList.contains('hide') && menuPanel) { openPanel(null); go.focus({ preventScroll: true }); return; }
  if (!started || acts.open || economy.open || shoes.open || stores.open || casino.open || dev.open || intro.active || performance.now() - lockExitAt < 400) return;
  if (document.pointerLockElement !== canvas) {
    if (pm.on) { pm.onResume(); return; }                    // Esc again: back into the game
    if (paused) { paused = false; showMenu(false); canvas.focus(); lock(); return; }   // from the title-screen menu
    paused = true; pm.open(); audio.hush();
  }
});
document.addEventListener('pointerlockchange', () => {
  if (window.__PROMO || acts.open || economy.open || shoes.open || stores.open || casino.open || dev.open || intro.active || phone.open || phone.traveling) return;
  if (started && document.pointerLockElement !== canvas && !paused) {
    lockExitAt = performance.now(); paused = true; pm.open(); audio.hush();
  }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  post.resize();
});

// ---------- main loop ----------
let smokeFilmT = 0;
const clock = new THREE.Clock();
const target = new THREE.Vector3(), dir = new THREE.Vector3(), probe = new THREE.Vector3();
// what the motorway drivers brake for, and what happens when one hits you anyway
const hwyInput = {
  player, npcs, traffic, police, streetCars, camPos: camera.position,
  get night() { return life.night; },
  onHit(speed) {
    if (!started || intro.active) return;
    if (cars.driving) cars.impact(speed);                    // the car takes the hit too (dents, smoke, fire)
    const dmg = cars.driving ? 12 : Math.min(60, speed * 2.2);
    player.hp = Math.max(8, player.hp - dmg); player.safeT = 0;
    audio.play('thud', player.position.x, player.position.z);
    hud.toast(cars.driving ? 'Boem! Aangereden op de snelweg' : 'Aangereden! De snelweg is geen stoep');
    hud.lives(player.hp, MAX_HP, true);
  },
};

// what the drivers in town brake for, and a knock when you walk into one anyway
const streetInput = {
  player, npcs, traffic, police, boaCars, highway, camPos: camera.position,
  get night() { return life.night; },
  get driving() { return cars.driving ? cars : null; },
  onHit(speed) {
    if (!started || intro.active) return;
    player.hp = Math.max(8, player.hp - Math.min(40, speed * 2)); player.safeT = 0;
    audio.play('thud', player.position.x, player.position.z);
    hud.toast('Aangereden! Kijk uit bij het oversteken');
    hud.lives(player.hp, MAX_HP, true);
  },
};
hud.streetCars = streetCars; hud.boaCars = boaCars;

// ---------- time: fixed steps for the game, a smooth picture in between ----------
// The game itself (you, the walkers, cyclists, BOAs, traffic) runs in fixed steps of 1/60 s,
// whatever the screen does (60, 90 or 120 Hz, or a hitch). Every frame, everything that moves is
// drawn part of the way between its last two steps. Before, each frame moved everybody by that
// frame's own (wobbly) time and every push out of a wall or out of each other landed in one frame
// and not the next: at speed that read as you and the people around you glitching.
const STEP = 1 / 60;
const promo = {};                           // promo.html fills in step(dt) and view(dt) → { pos, look, fov }
let acc = 0, simN = 0;
const motion = new Map();
const movers = () => scene.children.filter(o => !o.userData.warped && !o.userData.noWarp && !o.isInstancedMesh && !o.isLight);
function remember() {                       // the state at the start of a step
  for (const o of movers()) {
    let m = motion.get(o);
    if (!m) motion.set(o, m = { p: new THREE.Vector3(), q: new THREE.Quaternion(), cp: new THREE.Vector3(), cq: new THREE.Quaternion(), ce: new THREE.Euler(), seen: 0, skip: true });
    m.p.copy(o.position); m.q.copy(o.quaternion); m.seen = simN;
  }
}
function between(a) {                       // draw at a (0..1) of the way from the last step to now
  for (const [o, m] of motion) {
    if (o.parent !== scene) { motion.delete(o); continue; }
    m.skip = m.seen !== simN;
    if (m.skip) continue;
    m.cp.copy(o.position); m.cq.copy(o.quaternion); m.ce.copy(o.rotation);
    if (m.p.distanceToSquared(m.cp) > 16) continue;                   // a teleport: show it where it is
    o.position.lerpVectors(m.p, m.cp, a);
    o.quaternion.slerpQuaternions(m.q, m.cq, a);
  }
}
// back to exactly the angles the game set (see popWarp in warp.js: no quaternion round trip)
function settle() { for (const [o, m] of motion) if (!m.skip) { o.position.copy(m.cp); o.rotation.copy(m.ce); } }

function frame() {
  const dt = Math.min(clock.getDelta(), .1);
  if (intro.active) {
    const view = intro.update(dt);
    traffic.update(dt, player, camera.position);
    highway.update(dt, { ...hwyInput, camPos: view.camera.position });
    streetCars.update(dt, { ...streetInput, camPos: view.camera.position });
    updateRain(dt, view.camera);
    world.stream(camera.position);
    world.animate(dt, camera.position);
    audio.listen(view.camera);
    CAM_FADE.uDist.value = 0;
    if (view.scene === scene) renderWorld(view.camera, view.look); else post.render(view.scene, view.camera);
    requestAnimationFrame(frame);
    return;
  }
  const live = started && !paused && !acts.open && !economy.open && !shoes.open && !stores.open && !casino.open;
  // busted: the picture goes grey and the game runs in slow motion for a moment (like GTA)
  const busted = police.bustT > 0;
  post.grey += ((busted ? 1 : 0) - post.grey) * Math.min(1, dt * (busted ? 3 : 1.5));
  post.speed += ((cars.driving ? Math.max(0, Math.min(1, (Math.abs(cars.speed) - 14) / 26)) : 0) - post.speed) * Math.min(1, dt * 3);
  acc += dt * (busted && police.bustT > 1.2 ? .35 : 1);
  let steps = 0;
  while (acc >= STEP && steps < 6) { simN++; remember(); step(STEP, live); acc -= STEP; steps++; }
  if (steps === 6) acc = 0;                                  // a long hitch: catch up, don't spiral
  between(acc / STEP);
  picture(dt, live);
  settle();
  requestAnimationFrame(frame);
}

// one fixed step of the game
function step(dt, live) {
  if (promo.step && started) promo.step(dt);                // the trailer director (promo.js) presses the keys
  if (live) {
    if (keys.ArrowLeft) { yaw += dt * 2.2; lastLook = clock.elapsedTime; }
    if (keys.ArrowRight) { yaw -= dt * 2.2; lastLook = clock.elapsedTime; }
    const input = {
      fwd: keys.KeyW || keys.ArrowUp, back: keys.KeyS || keys.ArrowDown,
      left: keys.KeyA, right: keys.KeyD, sprint: keys.ShiftLeft || keys.ShiftRight, use: keys.KeyE, hand: keys.Space,
    };
    const still = phone.open || phone.traveling || story.talking ? {} : input;
    if (!theft.busy && police.bustT <= 0 && !cars.driving) player.update(dt, still, yaw);
    const at = stores.near();
    const cs = casino.near();
    theft.nearDealer = economy.near() || shoes.near() || club.near() || !!cs || !!at;
    theft.nearLabel = at ? stores.label(at) : cs ? casino.label(cs) : shoes.near() ? 'Schoenen passen bij WHS' : club.near() ? 'Fooi geven · € 10' : 'Verkopen aan de heler';
    if (police.bustT <= 0 && !cars.driving) theft.update(dt, still);
    if (police.bustT <= 0 && !phone.open && (cars.driving || cars.jack || (!theft.nearDealer && !theft.target && !theft.mini))) cars.update(dt, keys, still);
    else if (cars.hold) { cars.hold = 0; hud.holdProgress(0); }
    // safety net: out of a car you are always visible, and a broken (NaN) position goes back to the last good one
    if (!cars.driving && !player.avatar.visible) { player.avatar.visible = true; player.inCar = false; }
    // in or out of a car: the car radio takes over from the earbuds (and back)
    if (!!cars.driving !== audio.inCar) { const s = audio.carRadio(!!cars.driving); if (s?.car) showRadio(s); else if (s) $('radio').textContent = s.line ? s.name : 'Oortjes uit · R'; }
    const pp = player.position;
    if (Number.isFinite(pp.x + pp.y + pp.z)) lastGood.copy(pp); else { pp.copy(lastGood); player.vel.set(0, 0, 0); player.vy = 0; player.speedB = 0; }
    police.armedFlag = combat.armed;
    police.update(dt, camera.position);
    boaCars.update(dt, camera.position);
    agents.update(dt, camera.position);
    tank.update(dt, combat.armed, clock.elapsedTime);
    // your life bar: a BOA's red search light drains it (police.js), bullets take a bite (agents.js)
    const lit = police.inRed && !phone.traveling;
    if (lit) { player.hp -= LIGHT_DRAIN * dt; player.safeT = 0; police.hurtBy = 'light'; }
    agents.hitT = Math.max(0, (agents.hitT || 0) - dt);
    const hit = lit || agents.hitT > 0;
    if (!hit && (player.safeT += dt) > HEAL_AFTER) player.hp = Math.min(MAX_HP, player.hp + HEAL * dt);
    if (player.hp <= 0 && police.bustT <= 0) {
      police.bust(police.hurtBy === 'light' ? 'Je levensbalk is leeg · gepakt in het zoeklicht van een BOA' : 'Je levensbalk is leeg · neergeschoten door de agenten');
      player.hp = MAX_HP; player.safeT = 0;
    }
    hud.lives(Math.max(0, player.hp), MAX_HP, hit);
    cameras.update(dt);
    economy.update(dt);
    police.camDetect = cameras.meter;
    police.detect = Math.max(police.detect, cameras.meter);
    hud.jammer(economy.has('jammer'), cameras.jamCooldown);
    npcs.update(dt, camera.position, { act: !!(theft.mini || theft.hold > 0) || npcs.robbing, armed: combat.armed }, camera);
    police.extraAct = npcs.robbing || cars.relaying || story.working;                     // a hold-up in front of a BOA counts as a crime in progress
    combat.update(dt);
    hud.weapon(combat, economy);
    phone.update(dt);
    story.update(dt, camera);
    if (story.talking !== lastTalk) { lastTalk = story.talking; $('letterbox').classList.toggle('on', lastTalk); }
    life.update(dt);
    acts.update(dt, clock.elapsedTime);
    // how busy it is (citylife.js): fewer cars at night, a crawl in the rush hours
    highway.busy = life.busy; highway.jam = life.rushHour ? .7 : 1; streetCars.busy = life.busy;
    // driving: speeding past people and a smoking wreck get filmed
    if (cars.driving) {
      npcs.nearMiss(player.position, Math.abs(cars.speed));
      if ((cars.car.hp ?? 100) < 40 && (smokeFilmT -= dt) <= 0) { smokeFilmT = 6; npcs.spectacle(player.position, 'smoke', 25); }
    }
    dev.tick(dt);
    // on a bike the camera swings back behind you unless you just moved the mouse
    if ((player.bike || cars.driving) && clock.elapsedTime - lastLook > 1.2 && (player.speed > 1 || Math.abs(cars.speed) > 1)) {
      let d = player.heading + Math.PI - yaw;
      yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 2.5);
    }
  } else if (!started) {
    yaw += dt * .08;                                    // slow attract-mode orbit
  }
  if (!lowpoly.on) {
    traffic.update(dt, player, camera.position);
    highway.update(dt, hwyInput);
    streetCars.update(dt, streetInput);
  }
  player.crouch = theft.busy || theft.hold > 0;
  player.animate(clock.elapsedTime);
  shoes.update(clock.elapsedTime);
  casino.update(clock.elapsedTime);
  stores.update(clock.elapsedTime);
  club.update(dt, life.hour, combat.armed);
  marker.rotation.y += dt * 1.5;
  marker.position.y = 4.2 + Math.sin(clock.elapsedTime * 2) * .25;
}

// the picture: camera, light, sound and the HUD, once per screen frame
function picture(dt, live) {
  // third-person camera that slides in instead of clipping into walls
  // (aiming: over the right shoulder, closer in)
  // the camera follows you exactly sideways; up and down it eases (kerbs, steps, landing a jump)
  camY = camY == null || Math.abs(player.position.y - camY) > 3 ? player.position.y : camY + (player.position.y - camY) * Math.min(1, dt * 12);
  target.copy(player.position); target.y = camY + 1.6;
  aimBlend += ((player.aiming ? 1 : 0) - aimBlend) * Math.min(1, dt * 10);
  target.x += Math.cos(yaw) * .6 * aimBlend; target.z -= Math.sin(yaw) * .6 * aimBlend;
  dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const far = cars.car?.plane ? 15 : dist;                  // a plane is big: the camera hangs further back
  const reach = far + (2.2 - far) * aimBlend;
  let want = reach;
  const ceil = world.ceilingAt(player.position.x, player.position.z, player.position.y);   // indoors: keep the camera under the roof
  for (let t = .6; t <= reach; t += .25) {
    probe.copy(target).addScaledVector(dir, t);
    // a fat ray: also a little to the sides and above, so it cannot slip past a corner
    const sx = Math.cos(yaw) * .3, sz = -Math.sin(yaw) * .3;
    if (world.blockedCam(probe.x, probe.y, probe.z) || (t > 1.2 && (world.blockedCam(probe.x + sx, probe.y, probe.z + sz) || world.blockedCam(probe.x - sx, probe.y, probe.z - sz)))
      || world.blockedCam(probe.x, probe.y + .3, probe.z) || probe.y > ceil - .35) { want = Math.max(.8, t - .45); break; }
  }
  // in front of a wall the camera goes in right away (a camera behind a wall hides you completely),
  // and it only eases back out once the way has been clear for a moment, so a row of houses with
  // gaps in between does not pump the zoom in and out
  // in front of a wall the camera goes in quickly but smoothly (in one frame it snapped at every
  // lamp post, tree and gap when you went fast); it only eases back out after a clear moment
  if (want < camDist) { camFree = 0; camDist = want < 1.6 || camDist - want > 3.5 ? want : camDist + (want - camDist) * Math.min(1, dt * 16); }
  else if ((camFree += dt) > .6) camDist += (want - camDist) * Math.min(1, dt * 2);
  camera.position.copy(target).addScaledVector(dir, camDist);
  camera.lookAt(target);
  if (story.view) { camera.position.copy(story.view.pos); camera.lookAt(story.view.look); target.copy(story.view.look); }   // a story conversation
  const pv = promo.view?.(dt);                              // a trailer shot: the director holds the camera
  if (pv) { camera.position.copy(pv.pos); camera.lookAt(pv.look); target.copy(pv.look); }
  if (camera.fov !== (pv?.fov || 62)) { camera.fov = pv?.fov || 62; camera.updateProjectionMatrix(); }

  sun.position.set(player.position.x + 40, 70 - Math.min(1, life.dusk) * 38, player.position.z + 25);
  skyDome.position.copy(camera.position); skyU.uTime.value += dt;
  skyU.uSun.value.set(40, 70 - Math.min(1, life.dusk) * 38, 25).normalize();
  applyLight(life.night, life.dusk, life.rain);
  if (cars.car?.air) scene.fog.density *= Math.max(.4, 1 - cars.car.y / 120);   // up in the air you see further
  skyEnv.update(dt, life.night, life.rain);
  {
    const b = player.bike, hx = Math.sin(player.heading), hz = Math.cos(player.heading);
    headlight.intensity = b && player.bikeLight ? life.night * 70 : 0;
    headlight.position.set(player.position.x + hx * .9, player.position.y + 1.05, player.position.z + hz * .9);
    headlight.target.position.set(player.position.x + hx * 9, player.position.y, player.position.z + hz * 9);
  }
  sun.target.position.copy(player.position);

  rain.visible = ceil === Infinity;
  rainGeo.setDrawRange(0, Math.floor(RAIN * Math.max(.04, life.rain)));
  updateRain(dt, camera);
  world.stream(camera.position);
  world.animate(dt, camera.position);
  lowpoly.update(dt, life.night);
  audio.listen(camera);
  if (!cars.driving) audio.wind(live && player.bike ? player.speed : 0);

  goalArrow();
  hud.update(dt, { pos: player.position, yaw, heading: player.heading, district: lowpoly.on ? 'lowpoly' : districtAt(player.position.x, player.position.z), place: life.place, clock: `${life.timeText} · ${life.weatherText} · ${life.temp}°`, bikes, traffic, police, npcs, markers: [...life.markers(), ...phone.markers(), ...story.markers()] });
  hud.updateStatus(player, bikes, theft.noiseLevel);
  CAM_FADE.uDist.value = camera.position.distanceTo(target);      // tree crowns in between dissolve
  renderWorld(camera, target);
}
// Mission arrow under the job card: points from you to where you have to go, as seen on screen.
// Worked out in the drawn (curved) city, so it agrees with the picture. Gone once you are close.
const arrowEl = $('goalArrow'), _wa = { x: 0, z: 0 }, _wb = { x: 0, z: 0 }, _wc = { x: 0, z: 0 };
let arrowOn = false;
function goalArrow() {
  const sg = story.goalPos(), g = sg || phone.goalPos(), p = player.position;
  const show = !!g && !story.talking && !intro.active && !phone.open && Math.hypot(g.x - p.x, g.z - p.z) > 6;
  if (show !== arrowOn) { arrowOn = show; arrowEl.classList.toggle('on', show); }
  if (!show) return;
  warp(p.x, p.z, _wa); warp(g.x, g.z, _wb); warp(camera.position.x, camera.position.z, _wc);
  let fx = _wa.x - _wc.x, fz = _wa.z - _wc.z; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  const gx = _wb.x - _wa.x, gz = _wb.z - _wa.z;
  const right = gx * -fz + gz * fx, ahead = gx * fx + gz * fz;          // screen right = forward × up
  arrowEl.style.setProperty('--a', Math.atan2(right, ahead).toFixed(3) + 'rad');
  arrowEl.classList.toggle('story', !!sg);
  arrowEl.classList.toggle('hit', !sg && phone.goal?.type === 'hit');
}
// Draw the city as it looks (warp.js): everything moves into the curved street plan, the camera
// turns with the street the player is on, the sun and its shadow box follow the drawn player.
// Afterwards all of it goes back, so the game itself keeps working on the simple grid.
function renderWorld(cam, look) {
  // read the player's spot first: player.position is the player's own scene object, which
  // pushWarp() is about to move into the curved city
  const px = player.position.x, py = player.position.y, pz = player.position.z;
  pushWarp(scene);
  const f = pushCamera(cam, px, pz, look);
  skyDome.position.copy(cam.position);
  // shadow box follows the player in whole shadow-map texels, so shadow edges don't crawl
  const T = 110 / 2048, sx = Math.round(f.x / T) * T, sz = Math.round(f.z / T) * T;
  sun.position.x = sx + 40; sun.position.z = sz + 25;
  sun.target.position.set(sx, py, sz); sun.target.updateMatrixWorld();
  post.render(scene, cam);
  popCamera(cam);
  popWarp();
}
function updateRain(dt, cam) {
  const rp = rainGeo.attributes.position.array;
  for (let i = 1; i < rp.length; i += 3) { rp[i] -= 24 * dt; if (rp[i] < 0) rp[i] += 30; }
  rainGeo.attributes.position.needsUpdate = true;
  rain.position.set(cam.position.x, Math.max(0, cam.position.y - 15), cam.position.z);
}
requestAnimationFrame(frame);

// everything is built: unlock the menu
go.disabled = false; again.disabled = false;
setLabel(again, 'Intro bekijken', 'Ibrahim Interactive · A15 · Tanger'); menuLabels(); go.focus({ preventScroll: true });

// the title screen (title.js) starts the game for the chosen slot, and hands over its song
window.__game = {
  begin, introSeen,
  adopt(h) {
    if (!h) return;
    if (intro.music && intro.music !== h.el) intro.music.pause();
    intro.music = h.el;
  },
  // the trailer (promo.js): everything it needs to direct the city, and a start without the menu
  promo: Object.assign(promo, {
    THREE, scene, camera, keys, player, cars, police, boaCars, npcs, story, life, phone, world, audio, hud, acts, bikes, streetCars, highway, combat, maxHp: MAX_HP,
    get yaw() { return yaw; }, set yaw(v) { yaw = v; lastLook = -10; },
    start() {
      started = true; paused = false; showMenu(false);
      try { audio.init(); applySettings(); } catch (err) { console.warn('audio', err); }
      hud.show(false); intro.music?.pause?.();
    },
  }),
};
