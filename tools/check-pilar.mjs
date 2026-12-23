import { meshProbe } from "./check-hill.mjs";
import { pilarPoint, pilarBoundary, pilarMarks } from "../core/pilar.ts";
import { pilarTurns, pilarRoute } from "../core/pilar-lanes.ts";
import { at } from "../core/light-frame.ts";
export function checkPilar(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46325,
    46398,
    10110,
    10198,
    true,
  );
  const test = (p, h, tag, limit = 0.026) =>
    check(p, net.height(p.x, p.z) + h, tag, limit, 0.25);
  for (let x = -35; x < 26; x += 0.37)
    for (let z = -15.3; z < 62.2; z += 0.41) {
      let inside = false;
      for (
        let i = 0, k = pilarBoundary.length - 1;
        i < pilarBoundary.length;
        k = i++
      ) {
        const [u, q] = pilarBoundary[i],
          [U, Q] = pilarBoundary[k];
        if (u > x !== U > x && z < q + ((x - u) * (Q - q)) / (U - u))
          inside = !inside;
      }
      if (inside) test(pilarPoint(x, z), 0, "road");
    }
  for (const {
    a: [x, z],
    b: [u, v],
  } of pilarMarks)
    test(pilarPoint((x + u) / 2, (z + v) / 2), 0.016, "paint", 0.01);
  for (const turn of pilarTurns) {
    const route = pilarRoute(turn);
    for (let s = 0.17; s < route.length; s += 0.24) {
      const p = route.position(s);
      for (const side of [-0.85, 0.85]) test(at(0, side, p), 0, "wheels");
    }
  }
  if (gaps.length)
    throw Error(JSON.stringify({ gaps: gaps.slice(0, 3), samples, errors }));
  return { samples, errors, gaps };
}
