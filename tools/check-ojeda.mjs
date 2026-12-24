import {
  ojeda as centre,
  ojedaPoint,
  ojedaWalks,
  ojedaPavement,
  ojedaPosition,
  ojedaPaint,
} from "../core/ojeda.ts";
import { at } from "../core/light-frame.ts";
import { albahacaSlab } from "../core/albahaca-norte.ts";
import { meshProbe } from "./check-hill.mjs";

export function checkOjeda(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    45866,
    46005,
    9932,
    10073,
    true,
  );
  const test = (p, h, key, tol = 0.024) =>
    check(p, net.height(p.x, p.z) + h, key, tol, 0.38);
  for (let u = -60; u <= 60; u += 0.28)
    for (let v = -54; v <= 76; v += 0.31) {
      const p = ojedaPoint(u, v);
      if (
        ojedaPavement(p) &&
        [
          [-0.018, -0.018],
          [0.018, -0.018],
          [-0.018, 0.018],
          [0.018, 0.018],
        ].every(([x, z]) => ojedaPavement(ojedaPoint(x + u, z + v)))
      )
        test(p, 0, "road");
    }
  for (const {
    a: [x, z],
    b: [u, v],
  } of ojedaPaint)
    for (let i = 1; i <= 5; i++)
      test(
        ojedaPoint(x + ((u - x) * i) / 6, z + ((v - z) * i) / 6),
        0.016,
        "paint",
        0.01,
      );
  for (let i = 0; i < 720; i++) {
    const a = (i * Math.PI) / 360;
    for (const r of [22.36, 23.88, 25.75, 27.8, 29.74, 31.86, 33.88])
      test(ojedaPosition(a, r), 0, "circle");
    for (const r of [2.4, 8.52, 13.6, 17.4, 21.72])
      test(
        ojedaPosition(a, r),
        0.13 + 0.075 * (1 - (r / (centre.radius - 0.235)) ** 2),
        "lawn",
      );
  }
  for (const w of ojedaWalks)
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
