import { footstep } from "../core/walker-motion.ts";
import { TrafficMotion } from "../core/traffic-motion.ts";
import { observeFlow } from "./flow-trace.mjs";

// A separate probe for the three 120 Hz steps between traffic decisions.
// Keep the original 30 Hz results comparable. Compare the projected poses
// against the chord between the actual decisions, only after both exist.
export function betweenSteps(same, contact, body, clearance) {
  const motion = new TrafficMotion();
  const world = { participants: [] },
    observer = observeFlow(world, same, contact, body, clearance);
  const tracks = new WeakMap();
  const shoes = new Map();
  const walking = {
    pairs: 0,
    advanced: 0,
    over20mm: 0,
    rawOver20mm: 0,
    rawSquare: 0,
    square: 0,
    max: 0,
    playerHeld: 0,
    playerShown: 0,
  };
  const foot = { length: 0.39, width: 0.46 };
  // The park, island and commercial controllers replenish their data
  // on every decision. Match only continuous, moving segments in range.
  function sampleWalkers(tick, list) {
    for (const { pos: a, d } of list) {
      if (d > 170) continue;
      const key = [
        a.route ?? (a.leg ? "mall" : "cross"),
        a.style ?? "park",
      ].join(":");
      const b = shoes.get(key);
      if (
        b &&
        tick === b.tick + 4 &&
        b.p.walking &&
        a.distanceWalked > b.p.distanceWalked
      ) {
        const dx = (a.x - b.p.x) * 0.75,
          dz = (a.z - b.p.z) * 0.75;
        const held = dx * dx + dz * dz;
        if (held > 1e-10 && held < 0.01) {
          const x = b.next.x - b.p.x,
            z = b.next.z - b.p.z;
          const q = (x - dx) ** 2 + (z - dz) ** 2;
          walking.pairs++;
          if (x * x + z * z > 1e-10) walking.advanced++;
          walking.rawSquare += held;
          walking.square += q;
          if (q > walking.max ** 2) {
            walking.max = Math.sqrt(q);
            walking.peak = {
              tick,
              key,
              progress: b.p.progress,
              nextProgress: a.progress,
              from: b.p.distanceWalked,
              to: a.distanceWalked,
              projected: b.next.distanceWalked,
            };
          }
          if (q > 0.0004) walking.over20mm++;
          if (held > 0.0004) walking.rawOver20mm++;
        }
      }
      shoes.set(key, { tick, p: a, next: footstep(a, tick + 3) });
    }
  }
  let n = 0,
    samples = 0,
    square = 0,
    rawSquare = 0,
    max = 0,
    above = 0,
    rawAbove = 0,
    peak;
  function record(actors, center, spec, speed, people) {
    const tick = 4 * n++;
    motion.record(actors, tick);
    if (Array.isArray(people)) sampleWalkers(tick, people);
    for (const a of actors) {
      let last = tracks.get(a);
      if (!last) {
        last = { tick: -99 };
        tracks.set(a, last);
      }
      if (tick === last.tick + 4) {
        const dx = (a.x - last.x) * 0.75,
          dz = (a.z - last.z) * 0.75;
        const ex = last.px - last.x - dx,
          ez = last.pz - last.z - dz;
        const q = ex * ex + ez * ez,
          base = dx * dx + dz * dz;
        square += q;
        rawSquare += base;
        samples++;
        if (q > 0.01) above++;
        if (base > 0.01) rawAbove++;
        if (q > max) {
          max = q;
          peak = {
            tick,
            slot: a.slot,
            bus: a.bus,
            edge: a.edge,
            v: a.v,
            source: last.edge,
            x: a.x,
            z: a.z,
          };
        }
      }
      last.tick = tick;
      last.x = a.x;
      last.z = a.z;
      last.edge = a.edge;
      const projected = motion.at(a, tick + 3);
      last.px = projected.x;
      last.pz = projected.z;
    }
    for (let j = 1; j <= 3; j++) {
      world.participants = motion.frame(actors, tick + j);
      const step = (speed * j) / 120;
      const p = {
        ...center,
        x: center.x + step * Math.cos(center.yaw),
        z: center.z + step * Math.sin(center.yaw),
      };
      observer.step(p, spec, speed);
      if (typeof people === "function") observer.people(people(j / 120));
      else
        observer.people(
          people.map(({ pos, d }) => {
            const q = footstep(pos, tick + j);
            if (d <= 15) {
              if (same(p, pos) && contact(p, spec, pos, foot))
                walking.playerHeld++;
              if (same(p, q) && contact(p, spec, q, foot))
                walking.playerShown++;
            }
            return { pos: q, d: Math.hypot(p.x - q.x, p.z - q.z) };
          }),
        );
      for (const [i, a] of world.participants.entries()) {
        if (Math.abs(p.x - a.x) > 15 || Math.abs(p.z - a.z) > 15) continue;
        if (same(p, a) && contact(p, spec, a, body(a, i))) observer.player(a);
      }
    }
  }
  function report() {
    const { playerContacts, incidents, checks } = observer.report();
    return {
      checks,
      playerContacts,
      ...(shoes.size ? { walking } : {}),
      incidents,
      samples,
      rawSquare,
      square,
      above,
      rawAbove,
      peak,
      max: Math.sqrt(max),
    };
  }
  return { record, report };
}
