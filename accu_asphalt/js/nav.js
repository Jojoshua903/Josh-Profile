import { SIZE, OFF } from './world.js';

const FAR = 65535;

// 1 m navigation grid for BOAs. A cell is rideable when the BOA's bike
// (half width ~1.15 m incl. handlebar) fits there, so 2.2 m brandgangen are closed to them.
// By default it covers the city; another map (the low-poly test world) passes its own
// rectangle: { ox, oz, w, h, colliders, blocks }.
export class NavGrid {
  constructor(world, clearance = 1.15, area = null) {
    const ox = this.ox = area ? area.ox : OFF, oz = this.oz = area ? area.oz : OFF;
    const w = this.w = area ? area.w : Math.ceil(SIZE), h = this.h = area ? area.h : Math.ceil(SIZE);
    this.n = w;                                      // row width (older callers read .n)
    this.blocked = new Uint8Array(w * h);
    this.queue = new Int32Array(w * h);
    const mark = (minX, maxX, minZ, maxZ, c) => {
      const i0 = Math.max(0, Math.ceil(minX - c - ox - .5)), i1 = Math.min(w - 1, Math.floor(maxX + c - ox - .5));
      const j0 = Math.max(0, Math.ceil(minZ - c - oz - .5)), j1 = Math.min(h - 1, Math.floor(maxZ + c - oz - .5));
      for (let j = j0; j <= j1; j++) if (i1 >= i0) this.blocked.fill(1, j * w + i0, j * w + i1 + 1);
    };
    for (const c of area ? area.colliders : world.colliders) mark(c.minX, c.maxX, c.minZ, c.maxZ, clearance);
    for (const b of area ? area.blocks || [] : world.boaBlocks) mark(b.minX, b.maxX, b.minZ, b.maxZ, 0);
  }
  get size() { return this.w * this.h; }

  idx(x, z) {
    const i = Math.floor(x - this.ox), j = Math.floor(z - this.oz);
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i;
  }
  free(x, z) { const c = this.idx(x, z); return c >= 0 && !this.blocked[c]; }

  // Free cells at or near a point (the target may stand in an alley the BOA can't enter).
  seedsNear(x, z, R = 8) {
    const c = this.idx(x, z);
    if (c >= 0 && !this.blocked[c]) return [c];
    const out = [], w = this.w, h = this.h, ci = Math.floor(x - this.ox), cj = Math.floor(z - this.oz);
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= w || j >= h || di * di + dj * dj > R * R) continue;
      if (!this.blocked[j * w + i]) out.push(j * w + i);
    }
    return out;
  }

  // Breadth-first distance field from the seed cells.
  bfs(seeds, out = new Uint16Array(this.w * this.h)) {
    const w = this.w, N = this.w * this.h, q = this.queue, bl = this.blocked;
    out.fill(FAR);
    let hd = 0, t = 0;
    for (const s of seeds) if (s >= 0 && !bl[s] && out[s] === FAR) { out[s] = 0; q[t++] = s; }
    while (hd < t) {
      const c = q[hd++], d = out[c] + 1, i = c % w;
      if (i > 0 && !bl[c - 1] && out[c - 1] === FAR) { out[c - 1] = d; q[t++] = c - 1; }
      if (i < w - 1 && !bl[c + 1] && out[c + 1] === FAR) { out[c + 1] = d; q[t++] = c + 1; }
      if (c >= w && !bl[c - w] && out[c - w] === FAR) { out[c - w] = d; q[t++] = c - w; }
      if (c < N - w && !bl[c + w] && out[c + w] === FAR) { out[c + w] = d; q[t++] = c + w; }
    }
    return out;
  }

  // Walk downhill a few cells for a smooth steering target. null = unreachable.
  lookahead(field, x, z, steps = 4) {
    const w = this.w, h = this.h, N = w * h;
    let c = this.idx(x, z);
    if (c < 0) return null;
    if (field[c] === FAR) {                          // nudged off the grid: find a nearby reachable cell
      let best = -1, bd = FAR;
      const ci = c % w, cj = (c / w) | 0;
      for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= w || j >= h) continue;
        const v = field[j * w + i];
        if (v < bd) { bd = v; best = j * w + i; }
      }
      if (best < 0) return null;
      c = best;
    }
    for (let k = 0; k < steps; k++) {
      const i = c % w;
      let best = c, bd = field[c];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        if ((i === 0 && di < 0) || (i === w - 1 && di > 0)) continue;
        const nc = c + dj * w + di;
        if (nc < 0 || nc >= N) continue;
        if (di && dj && (field[c + di] === FAR || field[c + dj * w] === FAR)) continue;   // no corner cutting
        if (field[nc] < bd) { bd = field[nc]; best = nc; }
      }
      if (best === c) break;
      c = best;
    }
    return { x: this.ox + (c % w) + .5, z: this.oz + ((c / w) | 0) + .5, d: field[c] };
  }
}
