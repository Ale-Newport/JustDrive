import { meshProbe } from "./check-hill.mjs";
import { pilarPoint, pilarBoundary, pilarMarks } from "../core/pilar.ts";
import { pilarTurns, pilarRoute } from "../core/pilar-lanes.ts";
import { at } from "../core/light-frame.ts";
import {
  bank,
  bankZ,
  bandPosition,
  pathWidth,
  frames,
} from "../apps/web/pilar-park.ts";
export function checkPark(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46358,
    46450,
    10082,
    10168,
    true,
  );
  function probe(x, z, h, tag) {
    const p = pilarPoint(x, z);
    check(p, net.height(p.x, p.z) + h, tag, 0.012, 0.22);
  }
  for (let i = 0; i < 221; i++) {
    const x = 25.46 + i * 0.25;
    for (const t of [-0.47, 0, 0.47])
      probe(x, bankZ(x) + pathWidth * t, 0.096, "path");
  }
  for (const [x, z] of bank.path) probe(x, z, 0.096, "axis");
  for (const [i, [q]] of bank.bands.entries()) {
    const end = bank.bands[i + 1]?.[0] ?? 6.39;
    for (let j = 0; j < 14; j++) {
      const t = (j + 0.5) / 14;
      const p = pilarPoint(...bandPosition(t, (q + end) * 0.5));
      const a = pilarPoint(...bandPosition(t, q));
      check(p, net.height(a.x, a.z) + 0.087, "steps", 0.012, 0.22);
    }
  }
  for (const [x, z] of frames)
    for (const t of [-5.8, 0, 5.8])
      for (const q of [-1.21, 1.21])
        probe(
          x + t * Math.cos(0.624) - q * Math.sin(0.624),
          z + t * Math.sin(0.624) + q * Math.cos(0.624),
          0.116,
          "frames",
        );
  if (gaps.length)
    throw Error(JSON.stringify({ gaps: gaps.slice(0, 3), samples, errors }));
  return { samples, errors, gaps };
}

export function checkPilar(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46116,
    46398,
    10015,
    10198,
    true,
  );
  const test = (p, h, tag, limit = 0.026) =>
    check(p, net.height(p.x, p.z) + h, tag, limit, 0.25);
  for (let x = -244.71; x < 26; x += 0.37)
    for (let z = x < -107 && x > -166 ? -105.91 : -27.19; z < 62.2; z += 0.41) {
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
  for (let i = 224661; i <= 224665; i++) {
    for (const edge of [i, -i])
      for (let j = 0; j <= 100; j++) {
        const p = net.point(edge, j / 100, true);
        for (const side of [-0.85, 0.85]) test(at(0, side, p), 0, "westTracks");
      }
  }
  for (const z of [-8.22, -7.3, -10.65, -11.05])
    for (let k = 0; k < 81; k++)
      test(pilarPoint(-112.24 + 0.055 * k, z), 0, "seam");
  for (const i of [160790, 160791, 224660])
    for (const e of [i, -i])
      for (let j = 0; j <= 180; j++) {
        const t = j / 180;
        if (i === 160790 && (e > 0 ? t : 1 - t) < 9.2 / net.len(e)) continue;
        const p = net.point(e, t, true);
        for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "rada");
      }
  for (const i of [
    224653, 224654, 224655, 224656, 224657, 224658, 224659, 224669, 224670,
    224671, 224672, 224673, 25542, 25543,
  ])
    for (const e of i < 224653 || i > 224657 ? [i, -i] : [i]) {
      for (let j = 0; j <= 120; j++) {
        const t = j / 120;
        if (i === 25542 && (e > 0 ? t : 1 - t) * net.len(e) < 13.2) continue;
        const p = net.point(e, t, true);
        for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "reina");
      }
    }
  for (const turn of pilarTurns) {
    const route = pilarRoute(turn);
    for (let s = 0.17; s < route.length; s += 0.24) {
      const p = route.position(s);
      for (const side of [-0.85, 0.85]) test(at(0, side, p), 0, "wheels");
    }
  }
  if (gaps.length)
    throw Error(
      JSON.stringify({
        locations: gaps
          .slice(0, 14)
          .map(([k, , x, z, h, H]) => [k, x - 46365.48, z - 10128.6, H - h]),
        samples,
        errors,
      }),
    );
  return { samples, errors, gaps };
}
