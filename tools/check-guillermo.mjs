import { parkPalms } from "../apps/web/palms.ts";
import { cars } from "../core/vehicle.ts";
import survey from "../core/guillermo-roof.json";
import { corners, meshProbe } from "./check-hill.mjs";
import { pilarPoint, pilarRamps } from "../core/pilar.ts";
import { at } from "../core/light-frame.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import {
  bayKerbs,
  bayLip,
  bayPaint,
  eastPaint,
  eastWalk,
  bendRim,
  bendPaint,
  bendBack,
  eastCars,
  bendCars,
  parkingLink,
  parkingWalk,
  parkingLevel,
  parkingStrokes,
  parkingWalks,
  parkingRamps,
} from "../core/guillermo-parking.ts";
import { paseo, paseoMarks, guillermoWalk } from "../core/guillermo.ts";

export function checkGuillermo(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46436,
    46527,
    10170,
    10280,
    true,
  );
  // Three more tree wells are built by streets() from the PBF, outside
  // pilarScene. Only the complete high-detail sectors include their grates.
  const wells = [...parkPalms];
  if (world.quality > 0) {
    for (const [kind, id, x, z] of net.palmas.layers[148543] ?? [])
      if (kind === "tree" && id >= 7395805635 && id <= 7395805637)
        wells.push([x / 10 - 46365.48, z / 10 - 10128.6]);
  }
  const hit = (p, height, tag, limit) =>
    check(p, net.height(p.x, p.z) + height, tag, limit);
  for (const [j, { a, b, width }] of [
    ...paseoMarks,
    ...parkingStrokes,
    ...bayPaint,
    ...eastPaint,
    ...bendPaint,
  ].entries()) {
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
        hit(
          p,
          0.016,
          j >=
            paseoMarks.length +
              parkingStrokes.length +
              bayPaint.length +
              eastPaint.length
            ? "bendPaint"
            : j >= paseoMarks.length + parkingStrokes.length + bayPaint.length
              ? "eastPaint"
              : j >= paseoMarks.length + parkingStrokes.length
                ? "stalls"
                : j >= paseoMarks.length
                  ? "aisles"
                  : j < 7
                    ? "bands"
                    : "lines",
          0.006,
        );
      }
    }
  }
  for (const { a, b } of bendPaint) {
    const axis = {
      ...pilarPoint((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5),
      yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
    };
    const edge = net.nearest(axis, 10).edge;
    for (const lane of [-1.56, 1.56])
      for (const tyre of [-0.79, 0.79]) {
        const p = at(0, lane + tyre, axis);
        check(p, net.roadHeight(p, edge), "bendLanes", 0.024);
      }
  }
  for (const rim of [eastWalk, bendRim])
    for (const [i, [x, z]] of rim.entries()) {
      if (!i) continue;
      const [u, v] = rim[i - 1];
      const axis = {
        ...pilarPoint((x + u) / 2, (z + v) / 2),
        yaw: Math.atan2(z - v, x - u),
      };
      hit(
        at(0, -0.09, axis),
        bayLip + 0.0045,
        rim === eastWalk ? "eastWalk" : "bendRim",
        0.012,
      );
      if (rim === bendRim) {
        const [a, b] = bendBack[i - 1],
          [c, d] = bendBack[i];
        for (const f of [0.34, 0.78]) {
          const p = pilarPoint(
            ((x + u) * (1 - f) + (a + c) * f) * 0.5,
            ((z + v) * (1 - f) + (b + d) * f) * 0.5,
          );
          // The gratings are a separate batch in live sectors.
          hit(p, bayLip, "bendTiles", world.quality > 0 ? 0.032 : 0.012);
        }
      }
    }
  for (const car of [...eastCars, ...bendCars]) {
    const spec = cars[car.index];
    const edge = net.nearest(car, 14).edge;
    for (const axle of [-1, 1])
      for (const side of [-1, 1]) {
        const p = at((axle * spec.base) / 2, (side * spec.track) / 2, car);
        check(
          p,
          net.roadHeight(p, edge),
          bendCars.includes(car) ? "bendTyres" : "eastTyres",
          0.024,
        );
      }
  }
  // Fill the ends of the two rows all the way to the side streets.
  // Samples run across the unpainted part of each turn, not down a
  // centreline where the base road already hides the mesh boundary.
  for (let i = 0; i < 60; i++) {
    const t = (i + 0.5) / 60;
    for (let j = 0; j < 20; j++) {
      const d = (j + 0.5) * 0.05;
      for (const [x, z, tag] of [
        [41.12 + 0.05 * t - d, 102.95 + 2.3 * t, "eastApron"],
        [31.5 + 3.45 * t, 99.85 + 2.27 * t + d, "centralApron"],
      ]) {
        hit({ x: 46450 + x, z: 10170 + z }, 0, tag, 0.025);
      }
    }
  }
  // Probe the new curved pavement at two distances behind the kerb.
  // Leave the tapered landing to the dedicated check below.
  const lip = parkingRamps[1].rim;
  for (let i = 1; i < lip.length; i++) {
    if (i > 4 && i < lip.length - 3) continue;
    const [x, z] = lip[i - 1],
      [X, Z] = lip[i];
    const axis = { ...pilarPoint(x, z), yaw: Math.atan2(Z - z, X - x) };
    const length = Math.hypot(X - x, Z - z);
    for (let k = 0; k < Math.ceil(length / 0.12); k++)
      for (const depth of [0.12, 0.4])
        hit(
          at((length * (k + 0.5)) / Math.ceil(length / 0.12), -depth, axis),
          0.146,
          "curve",
          0.012,
        );
  }
  // Recover the three actual threshold heights from the entrance mesh.
  // The door glass is followed by the handle, riser and upper step.
  const doors = survey.roofs.map(({ side }) => {
    const j = 2 * (side - survey.first),
      [x, z, X, Z] = survey.outline.slice(j, j + 4);
    return { x: (x + X) / 20, z: (z + Z) / 20, yaw: Math.atan2(Z - z, X - x) };
  });
  const steps = [];
  for (const sector of world.sectors.values())
    sector.traverseVisible((o) => {
      const pane = corners(o.geometry, "pane");
      if (!pane) return;
      const pos = corners(o.geometry, "position");
      for (let j = 0; j < pane.count; j += 3) {
        if (pane.getZ(j) >= -0.005 || pane.getX(j) >= 0) continue;
        const x = (pos.getX(j) + pos.getX(j + 1)) / 2,
          z = (pos.getZ(j) + pos.getZ(j + 1)) / 2;
        const door = doors.find((d) => Math.hypot(d.x - x, d.z - z) < 0.27);
        if (!door) continue;
        const sill = pos.getY(j + 18);
        for (let i = -7; i <= 7; i++) {
          const p = at(i * 0.1, 0.065, door);
          const y = check(p, net.height(p.x, p.z) + 0.146, "door", 0.012);
          const rise = sill - y;
          if (!(rise > 0.009 && rise < 0.18))
            throw Error(
              "Desnivel en el portal de Guillermo " +
                JSON.stringify({ p, rise }),
            );
          steps.push(rise);
        }
      }
    });
  if (steps.length !== 45)
    throw Error("Faltan portales en Guillermo " + steps.length);
  // Probe both shoe tracks, including the two waiting areas and the
  // transfer. Use the same positions and bearings as the running game.
  const school = new SchoolCrossings();
  const observer = at(12, 0, parkingWalks[0].axis);
  let legs = 0;
  for (let n = 0; n < 22 * 30; n++) {
    school.tick(n / 30, observer, [], []);
    const person = school.walkers.find((p) =>
      parkingWalk(p.crossingNode ?? p.leg?.footway),
    );
    if (!person) continue;
    for (const offset of [-0.1, 0.1]) {
      const p = at(0, offset, person);
      hit(p, parkingLevel(p), person.leg.footway ? "transfer" : "foot", 0.009);
    }
    if (person.crossingNode && person.progress === 1 && ++legs === 2) break;
  }
  if (legs !== 2) throw Error("Falta un tramo peatonal en Guillermo");
  for (const ramp of parkingRamps) {
    for (let i = -10; i <= 10; i++)
      for (let j = 1; j <= 20; j++) {
        const u = i * 0.1,
          d = j * 0.05;
        hit(
          at(u, ramp.side * (ramp.walk.half + d), ramp.centre),
          ramp.slab(u, d),
          "landing",
          0.009,
        );
      }
  }
  for (const loop of bayKerbs) {
    const n = loop.length - 1;
    for (let i = 0; i < n / 2 - 1; i++) {
      const segment = [loop[i], loop[i + 1], loop[n - i - 1], loop[n - i - 2]];
      const mean = (k) => segment.reduce((s, p) => s + p[k] / 4, 0);
      hit(pilarPoint(mean(0), mean(1)), bayLip, "divider", 0.008);
    }
  }
  for (let i = 1; i < 34; i++) {
    const t = i / 34;
    for (let j = 1; j < 16; j++) {
      const u = j / 16;
      const pos = (k) =>
        (1 - t) * ((1 - u) * parkingLink[0][k] + u * parkingLink[1][k]) +
        t * ((1 - u) * parkingLink[3][k] + u * parkingLink[2][k]);
      hit(pilarPoint(pos(0), pos(1)), 0.016, "link", 0.006);
    }
  }
  // Probe unpainted asphalt in the gaps and on either side of the
  // transverse line so a floating zebra cannot satisfy the mesh check.
  for (const { axis, left, right } of parkingWalks) {
    for (const u of [
      axis.bar[2] - axis.bar[3] / 2 - 0.05,
      axis.bar[2] + 0.38,
      -2.25,
    ]) {
      for (let q = left + 0.08; q < right - 0.03; q += 0.06)
        hit(at(u, q, axis), 0, "aisleSurface", 0.009);
    }
    for (let n = 1; n < axis.bands.length; n++) {
      const q = (axis.bands[n - 1][2] + axis.bands[n][2]) * 0.5;
      for (let u = -2.2; u <= 1.13; u += 0.07)
        hit(at(u, q, axis), 0, "aisleSurface", 0.009);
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
      const well = wells.some(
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
    thresholds: [Math.min(...steps), Math.max(...steps)],
    gaps: gaps.map(([tag, n, x, z, h, y]) => [
      tag,
      n,
      x - 46365.48,
      z - 10128.6,
      y - h,
    ]),
  };
}
