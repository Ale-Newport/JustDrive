import { nardoPaint } from "../core/nardo.ts";
import { violetaPaint } from "../core/violeta.ts";
import {
  mimosaPoint,
  districtWalks,
  mimosaPavement,
  mimosaPaint,
} from "../core/mimosa.ts";
import { at } from "../core/light-frame.ts";
import { albahacaSlab } from "../core/albahaca-norte.ts";
import { meshProbe } from "./check-hill.mjs";

export function checkMimosa(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    45696,
    45894,
    9884,
    10052,
    true,
  );
  const test = (p, h, key, tol = 0.024) =>
    check(p, net.height(p.x, p.z) + h, key, tol, 0.38);
  for (let u = -64; u <= 121; u += 0.28)
    for (let v = -74; v <= 89; v += 0.31) {
      const p = mimosaPoint(u, v);
      if (
        mimosaPavement(p) &&
        [
          [-0.018, -0.018],
          [0.018, -0.018],
          [-0.018, 0.018],
          [0.018, 0.018],
        ].every(([x, z]) => mimosaPavement(mimosaPoint(x + u, z + v)))
      )
        test(p, 0, "road");
    }
  for (const {
    a: [x, z],
    b: [u, v],
  } of [...mimosaPaint, ...violetaPaint, ...nardoPaint])
    for (let i = 1; i <= 5; i++)
      test(
        mimosaPoint(x + ((u - x) * i) / 6, z + ((v - z) * i) / 6),
        0.016,
        "paint",
        0.01,
      );
  for (const w of districtWalks)
    for (const d of [-1, 1])
      for (let i = 0; i < 60; i++) {
        const depth = 0.07 + i * 0.024;
        test(
          at(0, d * (w.half + depth), w.axis),
          albahacaSlab(0, depth),
          "ramp",
          0.024,
        );
      }
  if (gaps.length)
    throw Error(JSON.stringify({ gaps: gaps.slice(0, 4), samples, errors }));
  return { samples, errors, gaps };
}
