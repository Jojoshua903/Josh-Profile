// What you see follows what the game computes, smoothly.
// The simulation is allowed to be jumpy: a walker nudged out of a wall, a BOA switching from
// "ride at you" to "cut you off", a cyclist whose aim point hops to the next street. Shown
// one-to-one that reads as trembling and twitching. So the drawn position and heading chase the
// simulated ones with a short time constant; a real jump (respawn, teleport) just snaps.
const SNAP = 4;                 // metres: further than this in one frame is a teleport, not a wobble
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// o: the scene object. x, z, heading: simulated values. kPos/kRot: how quickly to follow (1/s).
export function show(o, x, z, heading, dt, kPos = 28, kRot = 14) {
  const u = o.userData;
  if (u.sx === undefined || Math.hypot(x - u.sx, z - u.sz) > SNAP || dt <= 0) {
    u.sx = x; u.sz = z; u.sh = heading;
  } else {
    const a = 1 - Math.exp(-kPos * dt), b = 1 - Math.exp(-kRot * dt);
    u.sx += (x - u.sx) * a; u.sz += (z - u.sz) * a;
    u.sh += wrap(heading - u.sh) * b;
  }
  o.position.x = u.sx; o.position.z = u.sz;
  o.rotation.y = u.sh;
}
// forget the smoothed state, so the next show() snaps (after a respawn or teleport)
export function snap(o) { o.userData.sx = undefined; }

// Ease a number toward a target (lean, roll, steering, walk blend) instead of setting it.
export const ease = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));

// Move a circle of radius r from (x, z) along heading h by `step`, sliding along walls.
// Straight into a wall the step is mostly lost; then the nearest of a few angles that does make
// progress is taken (and remembered for a moment in `mem.slide`), so nobody grinds against a
// wall or a corner. Returns the new { x, z }.
export function slideMove(world, x, z, h, step, r, mem, dt) {
  const tryDir = a => { const p = { x: x + Math.sin(a) * step, z: z + Math.cos(a) * step }; world.collideCircle(p, r); return p; };
  let p = tryDir(h);
  const got = Math.hypot(p.x - x, p.z - z);
  mem.slideT = Math.max(0, (mem.slideT || 0) - dt);
  if (step > 1e-4 && got < step * .35) {
    const order = mem.slideT > 0 ? [mem.slide] : [1, -1];
    let best = p, bestGot = got;
    for (const s of order) for (const off of [.7, 1.2, 1.6]) {
      const q = tryDir(h + s * off), g = Math.hypot(q.x - x, q.z - z) * Math.cos(off * .5);
      if (g > bestGot + 1e-4) { best = q; bestGot = g; mem.slide = s; }
    }
    if (bestGot > got) mem.slideT = .8;
    p = best;
  }
  return p;
}
