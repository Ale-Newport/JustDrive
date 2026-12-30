import { courtLines, lotHeight } from "../apps/web/barry.ts";
import survey from "../core/barry.json";
import south from "../core/reina-sur.json";
import { estateGuide, estateTurns } from "../core/mercedes-lanes.ts";
import { barryRoute, barryTurns } from "../core/barry-lanes.ts";
import { barryCars } from "../core/barry.ts";
import { plazaRoute } from "../core/barranco-lanes.ts";
import { plazaPaths } from "../core/plaza-foot.ts";
import { plazaCars } from "../core/barranco.ts";
import { crossingLevel } from "../apps/web/street-gait.ts";
import { cars } from "../core/vehicle.ts";
import { meshProbe } from "./check-hill.mjs";
import {
  pilarPoint,
  pilarBoundary,
  pilarMarks,
  pilarWalks,
  pilarRamps,
} from "../core/pilar.ts";
import { pilarTurns, pilarRoute } from "../core/pilar-lanes.ts";
import { at } from "../core/light-frame.ts";
import {
  bank,
  bankZ,
  pathEnd,
  byLastRoof,
  apron as eastApron,
  bandPosition,
  pathWidth,
  frames,
} from "../apps/web/pilar-park.ts";
export function checkPark(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46358,
    46498,
    10079,
    10195,
    true,
  );
  function probe(x, z, h, tag) {
    const p = pilarPoint(x, z);
    check(p, net.height(p.x, p.z) + h, tag, 0.012, 0.22);
  }
  const trees = [
    [76.92, 40.4],
    [90.86, 50.55],
    [96.28, 54.45],
  ];
  // Probe both finishes on either side of the joint. The plaza
  // narrows beyond the last roof. The trees occupy the outer strip.
  for (let t = -9.5; t <= 16.9; t += 0.25) {
    const inner =
      t < 9.8
        ? -3.18
        : t < 13.45
          ? -3.18 + (1.56 * (t - 9.8)) / 3.65
          : -1.62 + ((eastApron[0] + 1.62) * (t - 13.45)) / 3.55;
    for (const f of [0.07, 0.25, 0.5, 0.75, 0.93]) {
      const [x, z] = byLastRoof(t, inner + f * (eastApron[0] - inner));
      probe(x, z, 0.116, "terrace");
    }
    for (const q of [eastApron[0] + 0.06, 4.95, 6.58]) {
      const [x, z] = byLastRoof(t, q);
      const grate =
        world.quality > 0 &&
        trees.some(
          ([u, v]) =>
            Math.abs(0.812 * (x - u) + 0.584 * (z - v)) < 0.545 &&
            Math.abs(0.812 * (z - v) - 0.584 * (x - u)) < 0.76,
        );
      if (grate) {
        const p = pilarPoint(x, z);
        // Slat gaps and edges range from 164 to 187 mm.
        check(p, net.height(p.x, p.z) + 0.1755, "grate", 0.012, 0.22);
      } else probe(x, z, 0.129, "promenade");
    }
  }
  if (world.quality > 0)
    for (const [x, z] of trees)
      for (const s of [-1, 1]) probe(x + s * 0.4, z, 0.17, "grate");
  for (let t = -9; t <= 9.8; t += 0.25) {
    const q =
      t < -5
        ? 8.93 + 0.009 * (t + 5)
        : t < 3.8
          ? 8.93 + 0.035 * (t + 5)
          : 9.24 + 0.137 * (t - 3.8);
    const [x, z] = byLastRoof(t, q - 0.7);
    probe(x, z, 0.147, "kerb");
  }
  for (let i = 0; 25.46 + i * 0.25 < pathEnd; i++) {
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

const estateApproaches = [
  188754, 188755, 188756, 188757, 188758, 188759, 188760, 188761, 188740,
  188741, 224674, -224674, 224675, -224675, 224676, -224676, 224991, 224992,
  224993,
];
export function checkPlaza(world, net) {
  const obstacles = [...world.trunks.values()]
    .flat()
    .filter((p) => p.x > 45943 && p.x < 46165 && p.z > 10045 && p.z < 10448);
  let nearest = Infinity,
    count = 0,
    where = [];
  function check(p, width = 2.04, length = 5.1) {
    count++;
    if (world.blocked(p, width, length))
      throw Error("La trayectoria entra en una fachada " + JSON.stringify(p));
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    for (const q of obstacles) {
      const x = q.x - p.x,
        z = q.z - p.z;
      const d =
        Math.hypot(
          Math.max(0, Math.abs(x * c + z * s) - length / 2),
          Math.max(0, Math.abs(z * c - x * s) - width / 2),
        ) - q.radius;
      if (d < nearest) {
        nearest = d;
        where = [
          p.x - 46365.48,
          p.z - 10128.6,
          q.x - 46365.48,
          q.z - 10128.6,
          q.fixture,
        ];
      }
    }
  }
  for (const turn of barryTurns) {
    const route = barryRoute(net, turn);
    for (let s = 0; s < route.length; s += 0.2) check(route.position(s));
  }
  for (const k of estateTurns.keys()) {
    const m = estateGuide(net, k);
    for (let d = 0; d < m.length; d += 0.2) check(m.position(d), 2.06);
  }
  for (const p of [...plazaCars, ...barryCars])
    check(p, cars[p.index].width, cars[p.index].length);
  const lane = plazaRoute();
  for (let s = 0; s < lane.length; s += 0.2) check(lane.position(s));
  for (const [lo, hi] of [
    [228909, 228915],
    [25531, 25542],
  ]) {
    for (let i = lo; i <= hi; i++)
      for (const e of [i, -i])
        for (let j = 0; j <= 60; j++) check(net.point(e, j / 60, true));
  }
  for (const e of estateApproaches)
    for (let i = 0; i <= 60; i++) check(net.point(e, i / 60, true));
  if (nearest < 0.1 || !Number.isFinite(nearest))
    throw Error(JSON.stringify({ nearest, where }));
  return { count, nearest, obstacles: obstacles.length };
}
// The 3×3 low-quality window at Diego or Rada ends at E 46080.
// Probe the entire extension from the western plan and the prior
// footprint from those eastern cameras, with identical error limits.
export function checkPilar(world, net, west = true, area = "all") {
  const {
    check: probe,
    samples,
    gaps,
    errors,
  } = meshProbe(world, 45943, 46398, 10015, 10448, true);
  // Row 65 lies outside the 3×3 window at Profesor Reina's northern T.
  // Ribbons are owned by the sector containing their segment centre.
  // Leave room for a 19 m span crossing the seam at 10400 and
  // overlap the two probes by four metres, using identical limits.
  const check = (p, ...args) => {
    if ((area === "hill" && p.z < 10374) || (area === "north" && p.z > 10378))
      return;
    probe(p, ...args);
  };
  const test = (p, h, tag, limit = 0.026) =>
    check(p, net.height(p.x, p.z) + h, tag, limit, 0.25);
  for (let x = west ? -424.41 : -244.71; x < 26; x += 0.37)
    for (
      let z = x < -107 && x > -166 ? -105.91 : x < -235 ? -78.99 : -27.19;
      z < (x < -235 ? 315 : 62.2);
      z += 0.41
    ) {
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
    // The eastern parking stripes run beyond the low west camera's sectors.
    // checkDonante samples each of those strokes at five positions.
    if ((x + u) * 0.5 < 32 && (west || (x + u) * 0.5 >= -244.71))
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

        const p = net.point(e, t, true);
        for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "reina");
      }
    }
  if (west)
    for (const [first, last] of [
      [228908, 228915],
      [57013, 57014],
      [89703, 89706],
      [188731, 188738],
      [25531, 25542],
    ]) {
      for (let i = first; i <= last; i++)
        for (const e of first === 188731 ? [i] : [i, -i])
          for (let j = 0; j <= 150; j++) {
            const p = net.point(e, j / 150, true);
            for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "plaza");
          }
    }
  if (west) {
    for (const e of [25530, -25530])
      for (let i = 0; i <= 170; i++) {
        const t = (i * 0.1) / net.len(e);
        const p = net.point(e, e > 0 ? 1 - t : t, true);
        for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "opening");
      }
    for (const e of estateApproaches)
      for (let i = 0; i <= 150; i++) {
        const p = net.point(e, i / 150, true);
        for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "mercedes");
      }
    for (const k of estateTurns.keys()) {
      const m = estateGuide(net, k);
      for (let d = 0; d < m.length; d += 0.2) {
        const p = m.position(d);
        for (const q of [-0.85, 0.85]) test(at(0, q, p), 0, "estateTurn");
      }
    }
    for (const [[x, z], [u, v]] of courtLines) {
      const n = Math.ceil(Math.hypot(u - x, v - z) * 5);
      for (let j = 0; j < n; j++) {
        const s = (j + 0.5) / n;
        test(
          pilarPoint(x + s * (u - x), z + s * (v - z)),
          0.116,
          "court",
          0.006,
        );
      }
    }
    for (const [u, v] of [...survey.scrub, ...south.scrub]) {
      const p = pilarPoint(u + 0.5, v + 0.5);
      check(
        p,
        lotHeight(p.x, p.z, (x, z) => [x, net.height(x, z) - 0.48, z]),
        "lot",
        0.003,
      );
    }
    for (const turn of barryTurns) {
      const route = barryRoute(net, turn);
      for (let s = 0; s < route.length; s += 0.2)
        for (const side of [-0.85, 0.85])
          test(at(0, side, route.position(s)), 0, "barry");
    }
    // Match the projected contact of each sole to the triangles submitted
    // to the renderer. The reference profile is independent of the mesh.
    for (const r of pilarRamps) {
      // The physical contact patch smooths the lip on the first 185 mm.
      // Compare the fully supported tread against the drawn ramp.
      for (const u of [-1, -0.74, 0.74, 1])
        for (let j = 0; j <= 56; j++) {
          const d = 0.19 + j * 0.025;
          const q = r.side * (r.lip(u) + d);
          test(at(u, q, r.centre), r.rise(u, q), "tyres", 0.02);
        }
    }
    for (const portal of pilarWalks) {
      for (let j = -140; j <= 140; j++) {
        const q = ((portal.half + 0.82) * j) / 140;
        for (const side of [-0.098, 0, 0.098]) {
          const p = at(portal.u + side, q, portal.axis);
          test(p, crossingLevel(p, portal), "soles", 0.02);
        }
      }
    }
    for (const path of plazaPaths) {
      for (let j = 0; j <= 180; j++)
        for (const side of [-0.118, -0.098, 0, 0.098, 0.118]) {
          const p = at((j / 180) * path.length, side, path.outward);
          test(p, crossingLevel(p, path), "footways", 0.018);
        }
    }
    for (const [x, z, u, v] of [
      [-271.3, -15.4, -272.13, -20.71],
      [-247.24, 2.77, -239.27, -2.36],
    ])
      for (let j = 0; j <= 60; j++) {
        const t = j / 60;
        test(
          pilarPoint(x + t * (u - x), z + t * (v - z)),
          0.137,
          "apron",
          0.042,
        );
      }
  }
  for (const turn of pilarTurns) {
    const route = pilarRoute(turn);
    for (let s = 0.17; s < route.length; s += 0.24) {
      const p = route.position(s);
      for (const side of [-0.85, 0.85]) test(at(0, side, p), 0, "wheels");
    }
  }
  if (
    area === "hill" &&
    !(samples.opening >= 684 && samples.soles >= 843 && samples.tyres >= 456)
  )
    throw Error(JSON.stringify({ area, samples }));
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
