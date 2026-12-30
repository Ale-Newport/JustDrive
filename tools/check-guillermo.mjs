import { parkPalms } from "../apps/web/palms.ts";
import { meshProbe } from "./check-hill.mjs";
import { pilarPoint, pilarRamps } from "../core/pilar.ts";
import { at } from "../core/light-frame.ts";
import { paseo, paseoMarks, guillermoWalk } from "../core/guillermo.ts";

export function checkGuillermo(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46436,
    46506,
    10170,
    10226,
    true,
  );
  const hit = (p, height, tag, limit) =>
    check(p, net.height(p.x, p.z) + height, tag, limit);
  for (const [j, { a, b, width }] of paseoMarks.entries()) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.ceil(length / 0.13);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      for (const side of [-0.36, 0, 0.36]) {
        const q = (side * width) / length;
        const p = pilarPoint(
          a[0] + t * (b[0] - a[0]) - q * (b[1] - a[1]),
          a[1] + t * (b[1] - a[1]) + q * (b[0] - a[0]),
        );
        hit(p, 0.016, j < 7 ? "bands" : "lines", 0.006);
      }
    }
  }
  for (const r of pilarRamps.filter(
    (r) => r.walk.node === guillermoWalk.node,
  )) {
    for (let i = -16; i <= 16; i++)
      for (let j = 0; j <= 16; j++) {
        const u = i * 0.1,
          d = 0.05 + j * 0.1;
        const p = at(u, r.side * (r.lip(u) + d), r.centre);
        hit(p, r.slab(u, d), "ramps", 0.021);
      }
  }
  // The crown and walk share the same DEM but are separated by a kerb.
  for (let i = -240; i <= 320; i += 2) {
    for (const q of [-3.34, -2, -1.1, 0.71, 1.81, i > 290 ? 2.2 : 2.88])
      hit(pilarPoint(...paseo(i / 10, q)), 0, "road", 0.022);
    for (const q of [-5.7, -6.6, -7.7]) {
      const [x, z] = paseo(i / 10, q);
      // The well caps are above the paving. Check the footprint as well
      // as the exposed pavement so holes under either fail in low detail.
      const well = parkPalms.some(
        ([a, b]) =>
          Math.abs(0.812 * (x - a) + 0.584 * (z - b)) <= 0.552 &&
          Math.abs(0.812 * (z - b) - 0.584 * (x - a)) <= 0.77,
      );
      if (well) hit(pilarPoint(x, z), 0.158, "wells", 0.035);
      else hit(pilarPoint(x, z), 0.129, "walk", 0.035);
    }
  }
  for (let i = 0; i <= 39; i++) {
    for (const q of [-1.22, -0.75, 0, 0.75, 1.22]) {
      const p = net.point(224649, i / 40);
      hit(at(0, q, p), 0, "access", 0.023);
    }
  }
  return {
    samples,
    errors,
    gaps: gaps.map(([tag, n, x, z, h, y]) => [
      tag,
      n,
      x - 46365.48,
      z - 10128.6,
      y - h,
    ]),
  };
}
