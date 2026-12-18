// Phone mode: touch controls on top of the game, a smaller HUD and lighter graphics.
// The buttons simply press the same keys as a keyboard would (synthetic key events on window),
// so every system in the game keeps working without knowing about touch.
export const MOBILE_KEY = 'accu-asphalt-mobile';

// on by default on a touch screen, unless you switched it off yourself
export function mobileWanted() {
  try { const v = localStorage.getItem(MOBILE_KEY); if (v != null) return v === '1'; } catch (_) {}
  return !!window.matchMedia?.('(pointer: coarse)').matches;
}
export function setMobile(on) {
  try { localStorage.setItem(MOBILE_KEY, on ? '1' : '0'); } catch (_) {}
  document.body.classList.toggle('mobile', on);
  if (on) goFullscreen();
}
// landscape, full screen (only works from a tap, and not on every phone: then it just stays as is)
export function goFullscreen() {
  try {
    const d = document.documentElement;
    if (!document.fullscreenElement) d.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  } catch (_) {}
}
document.body.classList.toggle('mobile', mobileWanted());

const press = code => dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
const release = code => dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true }));

// buttons: [label, key, small caption, hold?]
const ACTION = [
  ['⤒', 'Space', 'spring', false, 'jump'],
  ['F', 'KeyF', 'op/af · slot', true, 'f'],
  ['E', 'KeyE', 'actie', true, 'e'],
  ['✊', 'KeyX', 'aanval', false, 'x'],
  ['◎', 'KeyC', 'richten', true, 'c'],
];
const SIDE_L = [['📱', 'KeyP', 'telefoon'], ['✋', 'weapon', 'wapen'], ['G', 'KeyG', 'wegjagen']];
const SIDE_R = [['☰', 'Escape', 'menu'], ['T', 'KeyT', 'Kraai'], ['V', 'KeyV', 'rook'], ['💡', 'KeyL', 'lamp']];

export class TouchControls {
  constructor({ look }) {
    this.look = look; this.down = new Set(); this.weapon = 0;
    const root = this.root = document.createElement('div'); root.id = 'touch';
    root.innerHTML = `<div class="tz move"></div><div class="tz look"></div><div class="stick"><i></i></div>
      <div class="tact">${ACTION.map(([l, k, c, h, cls]) => `<button class="tb ${cls}" data-k="${k}" ${h ? 'data-hold' : ''}><b>${l}</b><small>${c}</small></button>`).join('')}</div>
      <div class="tside l">${SIDE_L.map(([l, k, c]) => `<button class="ts" data-k="${k}"><b>${l}</b><small>${c}</small></button>`).join('')}</div>
      <div class="tside r">${SIDE_R.map(([l, k, c]) => `<button class="ts" data-k="${k}"><b>${l}</b><small>${c}</small></button>`).join('')}</div>`;
    document.body.appendChild(root);
    this.stick = root.querySelector('.stick'); this.knob = this.stick.querySelector('i');

    // buttons
    for (const b of root.querySelectorAll('button')) {
      const k = b.dataset.k, hold = b.hasAttribute('data-hold');
      const up = () => { b.classList.remove('on'); if (hold && this.down.delete(k)) release(k); };
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); b.setPointerCapture?.(e.pointerId); b.classList.add('on');
        if (k === 'weapon') { this.weapon = (this.weapon + 1) % 3; press('Digit' + (this.weapon + 1)); release('Digit' + (this.weapon + 1)); b.querySelector('b').textContent = ['✋', '🔪', '🔫'][this.weapon]; return; }
        if (hold) { this.down.add(k); press(k); } else { press(k); release(k); }
      });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
    }

    // left half: a floating joystick wherever your thumb lands → W A S D (+ Shift when pushed all the way)
    const move = root.querySelector('.tz.move');
    move.addEventListener('pointerdown', e => {
      if (this.mp != null) return;
      e.preventDefault(); move.setPointerCapture?.(e.pointerId);
      this.mp = e.pointerId; this.mx = e.clientX; this.my = e.clientY;
      this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px'; this.stick.classList.add('on');
      this.knob.style.transform = '';
    });
    move.addEventListener('pointermove', e => {
      if (e.pointerId !== this.mp) return;
      const R = 58; let dx = e.clientX - this.mx, dy = e.clientY - this.my;
      const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const nx = dx / R, ny = dy / R;
      this.setKeys({ KeyW: ny < -.35, KeyS: ny > .35, KeyA: nx < -.35, KeyD: nx > .35, ShiftLeft: d > R * .96 });
    });
    const endMove = e => {
      if (e.pointerId !== this.mp) return;
      this.mp = null; this.stick.classList.remove('on');
      this.setKeys({ KeyW: false, KeyS: false, KeyA: false, KeyD: false, ShiftLeft: false });
    };
    for (const ev of ['pointerup', 'pointercancel']) move.addEventListener(ev, endMove);

    // right half: drag to look around
    const lookZ = root.querySelector('.tz.look');
    lookZ.addEventListener('pointerdown', e => {
      if (this.lp != null) return;
      e.preventDefault(); lookZ.setPointerCapture?.(e.pointerId);
      this.lp = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; this.lt = performance.now(); this.lmoved = 0;
    });
    lookZ.addEventListener('pointermove', e => {
      if (e.pointerId !== this.lp) return;
      const dx = e.clientX - this.lx, dy = e.clientY - this.ly;
      this.lx = e.clientX; this.ly = e.clientY; this.lmoved += Math.abs(dx) + Math.abs(dy);
      this.look(dx * 1.5, dy * 1.5);
    });
    const endLook = e => {
      if (e.pointerId !== this.lp) return;
      this.lp = null;
      // a quick tap (no drag) during a conversation = next line
      if (this.lmoved < 8 && performance.now() - this.lt < 300 && document.getElementById('dlg')?.classList.contains('on')) { press('Space'); release('Space'); }
    };
    for (const ev of ['pointerup', 'pointercancel']) lookZ.addEventListener(ev, endLook);
    // no page scrolling, zooming or long-press menus while playing
    root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    root.addEventListener('contextmenu', e => e.preventDefault());
  }
  setKeys(want) {
    for (const [k, on] of Object.entries(want)) {
      if (on && !this.down.has(k)) { this.down.add(k); press(k); }
      else if (!on && this.down.has(k)) { this.down.delete(k); release(k); }
    }
  }
  // all fingers off (menu opened, phone mode switched off)
  reset() { for (const k of [...this.down]) release(k); this.down.clear(); this.mp = this.lp = null; this.stick.classList.remove('on'); }
}
