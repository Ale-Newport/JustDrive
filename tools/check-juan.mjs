import { meshProbe } from "./check-hill.mjs";
import { juanBand, juanPoint, juanRoads } from "../core/juan-carlos.ts";
import { albahacaSlab } from "../core/albahaca-norte.ts";
export function checkJuan(world, net) {
  const { check, samples, errors, gaps } = meshProbe(
    world,
    45740,
    45977,
    10040,
    10250,
    true,
  );
  const test = (p, h, key, tol = 0.024) =>
    check(p, net.height(p.x, p.z) + h, key, tol, 0.38);
  for (const road of juanRoads) {
    for (let u = road.from + 0.01; u < road.to; u += 0.28) {
      const { mid, half } = juanBand(road, u);
      for (let i = -16; i <= 16; i++)
        test(juanPoint(road, u, mid + ((half - 0.05) * i) / 16), 0, "road");
    }
    for (const { a, b } of road.marks)
      for (let j = 1; j <= 6; j++)
        test(
          juanPoint(
            road,
            a[0] + ((b[0] - a[0]) * j) / 7,
            a[1] + ((b[1] - a[1]) * j) / 7,
          ),
          0.016,
          "paint",
          0.01,
        );
    for (const side of [-1, 1])
      for (let i = -17; i <= 17; i++) {
        const u = road.mid + i * 0.19;
        const { mid, half } = juanBand(road, u);
        for (let j = 0; j < 20; j++) {
          const depth = 0.07 + 0.08 * j;
          test(
            juanPoint(road, u, mid + side * (half + depth)),
            albahacaSlab(u - road.mid, depth),
            "ramp",
          );
        }
      }
  }
  // Probe both sides of the sector boundary at x=45920, including
  // the galleries. Follow the actual plaza tile vertices through the
  // steep rear slope. Raised planting rings may stand above the paving.
  const road = juanRoads[1];
  for (let u = 61; u < 108; u++)
    for (let q = 12.5; q <= 32.5; q += 2)
      test(juanPoint(road, u, q), 0.166, "plaza", 0.081);
  for (let j = 0; j <= 210; j++)
    for (const delta of [-0.015, 0, 0.015])
      test(juanPoint(road, 94 + delta, 8 + j * 0.05), 0.166, "join", 0.081);
  for (let u = 20; u < 105; u++) {
    const rim = 57 - 0.31 * Math.max(24, Math.min(60, u));
    const end = 88.3 - 0.313 * u;
    for (let j = 0; j < 17; j++) {
      const p = juanPoint(road, u, rim + ((end - rim) * j) / 17);
      check(p, net.height(p.x, p.z) + 0.166, "gallery", 0.081);
    }
  }
  if (gaps.length)
    throw Error(
      JSON.stringify({
        gaps: gaps.slice(0, 5).map((g) => g.slice(0, 6)),
        samples,
        errors,
      }),
    );
  return { samples, errors, gaps };
}
