import { meshProbe } from "./check-hill.mjs";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { boulevards, mallFoot } from "../core/mall.ts";
import { at } from "../core/light-frame.ts";
// Out and back on the central path and both paths used in dense traffic.
// Probe the path at shoe width, including the transfer and both ramps.
export function checkRefuge(world, net, arm) {
  const road = boulevards[Math.floor(arm / 2)];
  const c = road.crossings[arm % 2];
  const j = [2, 0, 0, 2, 1, 3, 3, 1][arm];
  const watch = at(24, 0, c);

  const { check, gaps, errors, samples } = meshProbe(
    world,
    c.x - 45,
    c.x + 45,
    c.z - 45,
    c.z + 45,
    true,
  );
  let legs = 0;
  for (const [paired, style] of [
    [false, 3 + j],
    [true, 3 + j],
    [true, 7 + j],
  ]) {
    const sim = new AvenueCrossings("mall", paired);
    let count = 0;
    for (let i = 0; i < 4200 && count < 6; i++) {
      sim.tick(i / 30, watch, [], [], () => true);
      const p = sim.walkers.find((p) => p.style === style);
      if (!p?.walking) continue;
      for (const side of [-0.095, 0, 0.095]) {
        const foot = at(0, side, p);
        const level = mallFoot(foot, p.leg.boulevard);
        check(
          foot,
          net.height(foot.x, foot.z) + level,
          count % 3 === 1 ? "refuge" : "crossing",
          0.026,
          0.22,
        );
      }
      if (p.progress === 1) count++;
    }
    legs += count;
  }
  if (legs !== 18 || gaps.length)
    throw Error(
      JSON.stringify({ arm, legs, errors, samples, gaps: gaps.slice(0, 2) }),
    );
  return { legs, errors, samples };
}
