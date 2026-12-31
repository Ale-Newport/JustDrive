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
      observer.people(typeof people === "function" ? people(j / 120) : people);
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
