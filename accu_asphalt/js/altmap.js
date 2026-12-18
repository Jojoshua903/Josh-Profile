// Another street map than the city's grid: the low-poly test world (lowpoly.js). Its streets are a
// graph of road tiles (nodes { x, z, nb: [nodes] }, world coordinates). BOAs, walkers and the
// Handhaving cars move over it with these helpers instead of the city's lineC grid.
// A mover keeps three nodes: gA → gB is the stretch it is on, gC the one after.

export function nearestNode(alt, x, z, ok = n => n.nb.length) {
  let best = null, bd = Infinity;
  for (const n of alt.nodes) {
    if (!ok(n)) continue;
    const d = (n.x - x) ** 2 + (n.z - z) ** 2;
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// Which way at a node. Every road tile is a node, so a wide road or a square is a block of nodes
// side by side: turning left at every one of them is a loop round four tiles (cars going round in
// circles). So: never back the way you came (only at a dead end), straight on mostly, and after a
// turn first a few tiles straight on before the next one (unless the road itself bends).
// opts: [{ x, z, ...}], (x, z) the node, (fx, fz) where you came from; mem keeps the tiles since the last turn.
export function chooseTurn(opts, x, z, fx, fz, rand = Math.random, mem = null) {
  if (!opts.length) return null;
  const dx = x - fx, dz = z - fz, L = Math.hypot(dx, dz);
  if (L < 1e-3) return opts[Math.floor(rand() * opts.length)];
  const info = opts.map(m => {
    const ex = m.x - x, ez = m.z - z, E = Math.hypot(ex, ez) || 1, cos = (ex * dx + ez * dz) / (E * L);
    return { m, cos, turn: cos < .9 };
  });
  let ok = info.filter(o => o.cos > -.3);                     // no U-turns
  if (!ok.length) return null;                                // a dead end: the caller turns back
  const since = mem ? mem.since ?? 9 : 9;
  if (since < 3 && ok.some(o => !o.turn)) ok = ok.filter(o => !o.turn);
  const w = ok.map(o => o.turn ? 1 : 4);
  let r = rand() * w.reduce((a, b) => a + b, 0), pick = ok[0];
  for (let k = 0; k < ok.length; k++) if ((r -= w[k]) <= 0) { pick = ok[k]; break; }
  if (mem) mem.since = pick.turn ? 0 : since + 1;
  return pick.m;
}

// at node n, coming from `from`: see chooseTurn; a dead end turns back
export function nextNode(n, from, rand = Math.random, mem = null) {
  const opts = n.nb.filter(m => m !== from);
  if (!opts.length) return from || n.nb[0] || n;
  if (!from) return opts[Math.floor(rand() * opts.length)];
  return chooseTurn(opts, n.x, n.z, from.x, from.z, rand, mem) || from;
}

// put a mover on a random stretch (or the one nearest to x, z), `t` of the way along it
export function placeOnGraph(alt, a, rand = Math.random, near = null) {
  const list = alt.nodes.filter(n => n.nb.length);
  const A = near ? nearestNode(alt, near.x, near.z) : list[Math.floor(rand() * list.length)];
  if (!A) return false;
  const B = A.nb[Math.floor(rand() * A.nb.length)];
  a.gA = A; a.gB = B; a.gC = nextNode(B, A, rand, a); a.spin = 0;
  a.gt = near ? 0 : rand();
  return true;
}

// the point on the lane: `s` metres from gA toward gB (past gB: onto gB → gC), `off` metres to the side
export function lanePoint(a, s, off) {
  const A = a.gA, B = a.gB, dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  if (s <= L) return [A.x + ux * s - uz * off, A.z + uz * s + ux * off];
  const C = a.gC, ex = C.x - B.x, ez = C.z - B.z, E = Math.hypot(ex, ez) || 1, vx = ex / E, vz = ez / E, r = Math.min(s - L, E);
  return [B.x + vx * r - vz * off, B.z + vz * r + vx * off];
}
export function startPos(a, off) {
  const L = Math.hypot(a.gB.x - a.gA.x, a.gB.z - a.gA.z);
  return lanePoint(a, (a.gt || 0) * L, off);
}

// one step along the graph: on to the next stretch past gB, steer toward a point `look` metres
// ahead on the lane (corners become curves), walk or ride where you face. Returns the speed used.
export function followGraph(a, speed, dt, off, look, rand = Math.random, turn = 3.5) {
  let A = a.gA, B = a.gB;
  let dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1;
  let t = ((a.x - A.x) * dx + (a.z - A.z) * dz) / L;
  if (t >= L - .01) {
    a.gA = B; a.gB = a.gC; a.gC = nextNode(a.gB, a.gA, rand, a); a.spin = 0;
    A = a.gA; B = a.gB; dx = B.x - A.x; dz = B.z - A.z; L = Math.hypot(dx, dz) || 1;
    t = ((a.x - A.x) * dx + (a.z - A.z) * dz) / L;
  }
  const [tx, tz] = lanePoint(a, Math.max(0, t) + look, off);
  const ox = tx - a.x, oz = tz - a.z, d = Math.hypot(ox, oz);
  if (d > .01) {
    const dh = Math.atan2(ox, oz) - a.heading;
    const dd = Math.atan2(Math.sin(dh), Math.cos(dh)) * Math.min(1, dt * turn);
    a.heading += dd;
    // went round anyway (pushed off the lane, a corner too tight): pick up the stretch nearest to you
    if ((a.spin = (a.spin || 0) + Math.abs(dd)) > Math.PI * 1.6 && a.gA.nb.length) {
      let B = a.gA.nb[0], best = -2;
      for (const n of a.gA.nb) { const ex = n.x - a.gA.x, ez = n.z - a.gA.z, dot = (ex * Math.sin(a.heading) + ez * Math.cos(a.heading)) / (Math.hypot(ex, ez) || 1); if (dot > best) { best = dot; B = n; } }
      a.gB = B; a.gC = nextNode(B, a.gA, rand, a); a.spin = 0;
    }
  }
  const v = speed * Math.min(1.4, Math.max(.5, d / look));
  a.x += Math.sin(a.heading) * v * dt; a.z += Math.cos(a.heading) * v * dt;
  return v;
}
