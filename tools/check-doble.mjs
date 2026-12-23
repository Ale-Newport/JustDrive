import { meshProbe } from "./check-hill.mjs";
import {
  doblePoint,
  dobleMarks,
  lip,
  slab,
  sign,
  opening,
  midQ,
} from "../core/diego-norte.ts";
export function checkDoble(world, net, giro = false) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    giro ? 46236 : 46220,
    giro ? 46348 : 46316,
    giro ? 10246 : 10378,
    giro ? 10419 : 10535,
    true,
  );
  function probe(u, q, h, tag, limit = 0.026) {
    const p = doblePoint(u, q);
    check(p, net.height(p.x, p.z) + h, tag, limit, 0.25);
  }
  for (
    let u = giro ? 296.56 : 162.65;
    u < (giro ? 415.54 : 296.45);
    u += 0.27
  ) {
    for (let j = 0; j < 4; j++) {
      if (opening(u, j)) continue;
      const q = lip(u, j),
        s = sign(j);
      const d =
        j === 0 || j === 3 ? 1.38 : Math.min(0.36, Math.abs(midQ(u) - q) * 0.6);
      if (d < 0.1) continue;
      probe(u, q + d * s, slab(u, d, j), "slab");
    }
    for (let q = lip(u, 0) + 0.18; q < lip(u, 3) - 0.14; q += 0.83) {
      if (!opening(u, 1) && q > lip(u, 1) - 0.14 && q < lip(u, 2) + 0.14)
        continue;
      probe(u, q, 0, "road");
    }
  }
  for (const {
    a: [u, q],
    b: [U, Q],
  } of dobleMarks)
    if (giro === (u + U) / 2 >= 296.5)
      probe((u + U) / 2, (q + Q) / 2, 0.016, "paint", 0.01);
  return { samples, gaps, errors };
}
