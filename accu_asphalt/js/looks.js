import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';
import { makeHuman, poseStand } from './humans.js';
import { box } from './geo.js';

// Your look: picked in the menu (Uiterlijk), kept per save slot, used to build the player.
export const LOOK_KEY = 'accu-asphalt-look';
export const DEFAULT_LOOK = { skin: '#b07a52', hair: '#1a1410', style: 'short', beard: 'none', hat: 'hood', accent: '#111111',
  top: 'hoodie', shirt: '#e8792b', sleeves: 'long', pants: '#2f3d5a', bag: '#2f3b2e' };

export const OPTIONS = [
  { key: 'skin', label: 'Huid', colors: ['#f1d0b5', '#e0b896', '#c89b78', '#b07a52', '#8a5a3c', '#5e3b26'] },
  { key: 'style', label: 'Kapsel', choices: [['short', 'Kort'], ['buzz', 'Opgeschoren'], ['curly', 'Krullen'], ['long', 'Lang'], ['bald', 'Kaal']] },
  { key: 'hair', label: 'Haarkleur', colors: ['#1a1410', '#3a2a1e', '#6b4a2a', '#a8743f', '#d9b36a', '#8a8a86'] },
  { key: 'beard', label: 'Baard', choices: [['none', 'Geen'], ['stubble', 'Stoppels'], ['full', 'Vol']] },
  { key: 'hat', label: 'Op je hoofd', choices: [['hood', 'Capuchon'], ['cap', 'Pet'], ['beanie', 'Muts'], ['none', 'Niets']] },
  { key: 'accent', label: 'Pet / muts', colors: ['#111111', '#f4f1ea', '#c0392b', '#1d3f8f', '#2c6e49', '#e3b11c'] },
  { key: 'top', label: 'Bovenstuk', choices: [['hoodie', 'Hoodie'], ['tshirt', 'Shirt'], ['jacket', 'Jas']] },
  { key: 'shirt', label: 'Kleur', colors: ['#e8792b', '#2a2c30', '#f4f1ea', '#c0392b', '#1d3f8f', '#2c6e49', '#7d5ba6', '#d9c23a'] },
  { key: 'sleeves', label: 'Mouwen', choices: [['long', 'Lang'], ['short', 'Kort']] },
  { key: 'pants', label: 'Broek', colors: ['#2f3d5a', '#1c1c1c', '#5a5f66', '#7a6a4f', '#3b4a2e', '#8c8678'] },
  { key: 'bag', label: 'Rugzak', colors: ['#2f3b2e', '#1c1c1c', '#7a2e2a', '#1d3f8f', '#c8a24a'] },
];

const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

export function loadLook() {
  try { return { ...DEFAULT_LOOK, ...JSON.parse(localStorage.getItem(LOOK_KEY) || '{}') }; } catch (_) { return { ...DEFAULT_LOOK }; }
}
export function saveLook(l) { try { localStorage.setItem(LOOK_KEY, JSON.stringify(l)); } catch (_) {} }

// options for makeHuman. Shoes stay #e8e6df / #cfcac0: the shoe shop repaints exactly those colours.
export function humanOpts(l) {
  const jacket = l.top === 'jacket', hoodie = l.top === 'hoodie';
  return {
    skin: l.skin, hair: l.hair, hairStyle: l.style, beard: l.beard, shirt: l.shirt, sleeve: l.shirt,
    cuff: l.sleeves === 'short' ? l.skin : undefined, pants: l.pants, shoes: '#e8e6df', sole: '#cfcac0',
    hat: l.hat === 'none' ? undefined : l.hat, hoodColor: shade(l.shirt, .9), capColor: l.accent,
    zip: hoodie || jacket ? '#3a3a3a' : undefined,
    detail: true, top: l.top, bag: l.bag, shortSleeve: l.sleeves === 'short',      // the detailed model (hero.js) builds its own clothes and backpack
    extras: tp => {
      tp.push([box(.32, .4, .17, 0, .3, -.19), l.bag], [box(.26, .14, .04, 0, .2, -.285), shade(l.bag, .82)],          // backpack
        [box(.04, .42, .03, -.12, .32, -.1), shade(l.bag, .7)], [box(.04, .42, .03, .12, .32, -.1), shade(l.bag, .7)]);
      if (hoodie) tp.push([box(.2, .1, .02, 0, .14, .125), shade(l.shirt, .9)]);                                         // front pocket
      if (jacket) tp.push([box(.36, .06, .24, 0, .05, 0), shade(l.shirt, .8)], [box(.1, .12, .02, -.1, .17, .127), shade(l.shirt, .85)],
        [box(.1, .12, .02, .1, .17, .127), shade(l.shirt, .85)], [box(.3, .05, .2, 0, .53, -.02), shade(l.shirt, .75)]);   // hem, pockets, collar
    },
  };
}

// ---------- the menu panel ----------
export class LookEditor {
  constructor(player, audio) {
    this.player = player; this.audio = audio;
    this.look = { ...player.look };
    this.panel = document.getElementById('panel-look');
    this.panel.innerHTML = `<h3>Uiterlijk</h3>
      <div class="look"><div class="lookView"><canvas></canvas><small>Sleep om te draaien</small></div><div class="lookOpts"></div></div>
      <div class="lookFoot"><button type="button" data-act="random">Willekeurig</button><button type="button" data-act="reset">Standaard</button></div>`;
    this.opts = this.panel.querySelector('.lookOpts');
    this.panel.addEventListener('click', e => this.onClick(e));
    this.renderOpts();

    // a small turntable preview with its own renderer
    const cv = this.cv = this.panel.querySelector('canvas');
    this.renderer = null; this.yaw = .5; this.drag = null;
    cv.addEventListener('pointerdown', e => { this.drag = e.clientX; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (this.drag === null) return; this.yaw += (e.clientX - this.drag) * .012; this.drag = e.clientX; this.spinT = 3; });
    cv.addEventListener('pointerup', () => { this.drag = null; });
  }

  renderOpts() {
    const l = this.look;
    this.opts.innerHTML = OPTIONS.map(o => {
      const off = (o.key === 'accent' && (l.hat === 'hood' || l.hat === 'none')) || (o.key === 'sleeves' && l.top === 'jacket');
      const body = o.colors
        ? o.colors.map(c => `<button type="button" class="sw ${l[o.key] === c ? 'on' : ''}" style="background:${c}" data-k="${o.key}" data-v="${c}" aria-label="${o.label}"></button>`).join('')
        : o.choices.map(([v, t]) => `<button type="button" class="ch ${l[o.key] === v ? 'on' : ''}" data-k="${o.key}" data-v="${v}">${t}</button>`).join('');
      return `<div class="lrow ${off ? 'off' : ''}"><span>${o.label}</span><div>${body}</div></div>`;
    }).join('');
  }

  onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'random') {
      for (const o of OPTIONS) { const list = o.colors || o.choices.map(c => c[0]); this.look[o.key] = list[Math.floor(Math.random() * list.length)]; }
    } else if (b.dataset.act === 'reset') this.look = { ...DEFAULT_LOOK };
    else if (b.dataset.k) this.look[b.dataset.k] = b.dataset.v;
    else return;
    if (this.look.top === 'jacket') this.look.sleeves = 'long';
    this.audio?.play('toast');
    this.apply();
  }

  apply() {
    saveLook(this.look);
    this.player.setLook({ ...this.look });
    this.renderOpts();
    this.buildPreview();
  }

  buildPreview() {
    if (!this.renderer) return;
    if (this.figure) { this.scene.remove(this.figure.root); this.figure.root.traverse(m => m.geometry?.dispose()); }
    this.figure = makeHuman({ ...humanOpts(this.look), shadow: false });
    const shoes = this.player.shoeCols;
    if (shoes) this.figure.legs.forEach(l => {                     // show the shoes you're wearing too
      const col = l.knee.children[0].geometry.attributes.color, c = new THREE.Color(), up = new THREE.Color(shoes[0]), so = new THREE.Color(shoes[1]);
      const A = new THREE.Color('#e8e6df'), B = new THREE.Color('#cfcac0'), near = (x, y) => Math.abs(x.r - y.r) + Math.abs(x.g - y.g) + Math.abs(x.b - y.b) < .02;
      for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i)); if (near(c, A)) col.setXYZ(i, up.r, up.g, up.b); else if (near(c, B)) col.setXYZ(i, so.r, so.g, so.b); }
    });
    poseStand(this.figure, 0);
    this.scene.add(this.figure.root);
  }

  show() {
    this.look = { ...this.player.look };
    this.renderOpts();
    if (!this.renderer) {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.scene = new THREE.Scene();
      this.scene.add(new THREE.HemisphereLight('#ffffff', '#6a6458', 1.6));
      const key = new THREE.DirectionalLight('#fff1dc', 2.2); key.position.set(2, 3, 3); this.scene.add(key);
      const rim = new THREE.DirectionalLight('#9fc3ff', 1.2); rim.position.set(-3, 2, -2); this.scene.add(rim);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#12161c', transparent: true, opacity: .12 }));
      this.scene.add(floor);
      this.cam = new THREE.PerspectiveCamera(28, 1, .1, 20);
      this.cam.position.set(0, 1.15, 4.1); this.cam.lookAt(0, .92, 0);
    }
    this.buildPreview();
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); }
  }

  loop(now) {
    if (!this.panel.classList.contains('open') || !this.panel.isConnected) { this.running = false; return; }
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (w && h && (this.cv.width !== Math.round(w * this.renderer.getPixelRatio()) || this.cv.height !== Math.round(h * this.renderer.getPixelRatio()))) {
      this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    }
    this.spinT = Math.max(0, (this.spinT || 0) - dt);
    if (!this.spinT && this.drag === null) this.yaw += dt * .5;
    if (this.figure) { this.figure.root.rotation.y = this.yaw; poseStand(this.figure, now / 1000); }
    this.renderer.render(this.scene, this.cam);
    requestAnimationFrame(t => this.loop(t));
  }
}
