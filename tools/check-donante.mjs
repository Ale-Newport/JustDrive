import { meshProbe } from "./check-hill.mjs";
import { pilarAccess } from "../core/pilar-lanes.ts";
import {
  pilarLocal,
  pilarPoint,
  pilarCars,
  pilarBoundary,
} from "../core/pilar.ts";
import { aisleMarks } from "../core/donante.ts";
import { at, frame } from "../core/light-frame.ts";
import { cars } from "../core/vehicle.ts";

export function checkDonante(world, net) {
  const { check, samples, errors, gaps } = meshProbe(
    world,
    46264,
    46506,
    10103,
    10278,
    true,
  );
  const worst = {},
    missing = {};
  function probe(p, h, tag, limit = 0.024) {
    const y = check(p, h, tag, limit);
    if (!Number.isFinite(y)) missing[tag] = (missing[tag] ?? 0) + 1;
    if (!worst[tag] || Math.abs(y - h) > Math.abs(worst[tag][2]))
      worst[tag] = [...pilarLocal(p), y - h];
  }
  let centres = 0;
  function wheels(edge, p, tag) {
    for (const spec of tag === "parked" ? [cars[p.index]] : cars) {
      // Parked poses are centred on the body. The contact solver
      // expects the centre of mass, offset from the axle midpoint.
      const centre =
        tag === "parked" ? at((spec.staticFront - 0.5) * spec.base, 0, p) : p;
      const road = net.contactPlane(centre, edge, spec);
      const bend =
        tag === "56629" || tag === "188709" || tag.startsWith("node");
      if (bend) {
        const body = at((0.5 - spec.staticFront) * spec.base, 0, centre);
        if (world.blocked(body, spec.width, spec.length))
          throw Error(JSON.stringify({ edge, body }));
        centres++;
      }
      for (let j = 0; j < 4; j++) {
        const w = at(
          ((j < 2 ? 1 : 0) - (tag === "parked" ? 0.5 : spec.staticFront)) *
            spec.base,
          (j % 2 ? 1 : -1) * spec.track * 0.5,
          p,
        );
        probe(
          w,
          net.roadHeight(w, edge) + (road.patches?.[j]?.height ?? 0),
          tag,
          bend ? 0.001 : 0.024,
        );
      }
    }
  }
  for (const [id, d0, d1] of [
    [224665, 0, net.len(224665)],
    [76364, 0, 69],
    [56628, 0, net.len(56628)],
    [56629, 0, net.len(56629)],
    [56630, 0, net.len(56630)],
    [188708, 0, net.len(188708)],
    [188709, 0, net.len(188709)],
    [188710, 0, net.len(188710)],
    [56668, 34, net.len(56668)],
  ]) {
    const n = Math.ceil((d1 - d0) / 0.24);
    for (const sign of id === 56668 ? [1] : [1, -1])
      for (let i = 0; i <= n; i++) {
        const t = (d0 + ((d1 - d0) * i) / n) / net.len(id);
        wheels(
          id * sign,
          net.point(id * sign, sign > 0 ? t : 1 - t, true),
          String(id),
        );
      }
  }
  // Keep the original, angular OSM lines as a separate regression probe.
  // A smoother guide must not hide a gap under a wheel in free driving.
  for (const id of [56629, 56630, 188709, 188710]) {
    for (const sign of [-1, 1]) {
      const e = sign * id;
      for (let j = 0; j <= 60; j++) {
        const d = (j * 0.05) / net.len(id);
        const t = id === 56629 || id === 188709 ? 1 - d : d;
        wheels(e, net.point(e, sign === 1 ? t : 1 - t), "node" + id);
      }
    }
  }
  for (const id of [56631, 56669, 56608, 188711]) {
    for (const e of pilarAccess(id, id === 56608 ? -188712 : 0).edges) {
      for (let j = 0; j <= e.length && j < 22; j += 0.14)
        wheels(e.edge, e.position(j / e.length), "turn" + id);
    }
  }
  const blocked = [];
  const posts = [...world.trunks.values()].flat();
  let postGap = Infinity;
  for (const p of pilarCars) {
    const spec = cars[p.index];
    if (world.blocked(p, spec.width, spec.length)) blocked.push(pilarLocal(p));
    for (const obstacle of posts) {
      const { u, q } = frame(obstacle, p);
      const d =
        Math.hypot(
          Math.max(0, Math.abs(u) - 0.5 * spec.length),
          Math.max(0, Math.abs(q) - 0.5 * spec.width),
        ) - obstacle.radius;
      if (d < 0.1) blocked.push([pilarLocal(p), pilarLocal(obstacle), d]);
      postGap = Math.min(postGap, d);
    }
    wheels(net.nearest(p, 14).edge, p, "parked");
  }
  for (const m of aisleMarks) {
    for (let i = 1; i <= 5; i++) {
      const [x, z] = m.a.map((v, k) => v + ((m.b[k] - v) * i) / 6);
      const p = pilarPoint(x, z);
      probe(p, net.height(p.x, p.z) + 0.016, "stripes", 0.004);
    }
  }
  // Use the entire curb polygon where the old probe stopped at x=26.
  // Leave 7 cm inside the longitudinal edges. The wheel sweeps also
  // cross the seams with the generic road mesh at each end.
  for (let x = 26.05; x < 87.5; x += 0.33) {
    const cuts = [];
    for (let i = 0; i < pilarBoundary.length; i++) {
      const [u, q] = pilarBoundary[i],
        [U, Q] = pilarBoundary[(i + 1) % pilarBoundary.length];
      if (x > u !== x > U) cuts.push(q + ((x - u) * (Q - q)) / (U - u));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length; i += 2) {
      for (let z = cuts[i] + 0.07; z < cuts[i + 1] - 0.07; z += 0.29) {
        const p = pilarPoint(x, z);
        probe(p, net.height(p.x, p.z), "apron", 0.026);
      }
    }
  }
  if (
    blocked.length ||
    !Number.isFinite(postGap) ||
    !samples.apron ||
    samples.stripes !== 5 * aisleMarks.length ||
    samples.parked !== 4 * pilarCars.length
  )
    throw Error(JSON.stringify({ blocked, postGap, samples }));
  return {
    samples,
    errors,
    missing,
    worst,
    blocked,
    centres,
    postGap,
    gaps: gaps.map(([k, n, x, z, h, y]) => [
      k,
      n,
      x - 46365.48,
      z - 10128.6,
      y - h,
    ]),
  };
}
