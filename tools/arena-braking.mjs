import {
  albahaca,
  schoolWay,
  schoolRows,
  schoolSurvey,
  laneCentre,
  halfLane,
} from "../core/saramago.ts";
import { avenues, crossSection, avenue as trackFor } from "../core/avenue.ts";
import { boulevards, boulevard } from "../core/mall.ts";
import { alferez, northAxis } from "../core/alferez.ts";
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { advance, gearRPM, vehicle, cars } from "../core/vehicle.ts";
import {
  arenaCrossings,
  arenaWay,
  courtPoint,
  matias,
} from "../core/matias.ts";
import {
  arenaCurb,
  schoolCurb,
  avenueCurb,
  alferezCurb,
  feriaCurb,
  curbContact,
  hoyaBay,
  centralCurb,
} from "../core/parking.ts";
import { approaches, radial } from "../core/feria.ts";
import { homeSite } from "../core/home.ts";
import { at, central } from "../core/light-frame.ts";
import park from "../core/hoya-crossing.json" with { type: "json" };

import { pirez, pirezRow, pirezWay, pirezSurvey } from "../core/pirez.ts";
const branch = process.argv.includes("--pirez");
const school = branch || process.argv.includes("--saramago");
const schoolAxis = branch ? pirez : albahaca;
const avenue = process.argv.includes("--avenue");
const mall = process.argv.includes("--mall");
const junction = process.argv.includes("--alferez");
const feria = process.argv.includes("--feria");
const signal = process.argv.includes("--central");
const site = signal ? central : homeSite;
const hoya = signal || process.argv.includes("--hoya");
const bay = hoya ? hoyaBay(net) : null;
const bands = school && process.argv.includes("--bands");
const slow =
  (school && !process.argv.includes("--forty")) ||
  avenue ||
  mall ||
  junction ||
  feria;
const crossings = branch
  ? bands
    ? [
        {
          node: pirezSurvey.bands[3][0].x,
          u: pirezSurvey.bands[3][0].x,
          dir: -1,
        },
      ]
    : [pirezRow]
  : bands
    ? [schoolSurvey.bands[3], schoolSurvey.bands[4]].map((b) => ({
        node: b.u,
        u: b.u,
        dir: b.side,
      }))
    : school
      ? schoolRows
      : avenue
        ? avenues.flatMap((road) => road.rows.map((c) => ({ ...c, road })))
        : mall
          ? boulevards.flatMap((r) =>
              r.crossings.map((c) => ({ ...c, road: r })),
            )
          : junction
            ? alferez.stripes
            : feria
              ? approaches
              : signal
                ? [
                    {
                      node: central.node,
                      lo: central.rows[0],
                      hi: central.rows[1],
                      turn: 0,
                    },
                  ]
                : hoya
                  ? [{ node: "Hoya", lo: park.fromU, hi: park.toU, turn: 0 }]
                  : arenaCrossings;
const way = hoya ? 32196776 : arenaWay;

// Same initial velocity and full pedal at every crossing. A control
// preserves the gradient and water, removing only the enamel.
const input = { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false };
function stop(crossing, index, dir, film, control = false) {
  // Drive along the road across the oblique crossing, not along its paint.
  const skew = junction && crossing === alferez.stripes[0];
  const axis = mall
    ? { ...crossing, yaw: crossing.road.yaw }
    : skew
      ? { ...crossing, yaw: northAxis.yaw }
      : crossing;
  const road = crossing.road;
  const u = school
    ? crossing.u - dir * (bands ? 2.45 : slow ? 3.65 : 5.7)
    : avenue
      ? (crossing.lo + crossing.hi) / 2 - 3.65
      : mall
        ? -3.65
        : junction
          ? -dir * 3.65
          : feria
            ? crossing.station - dir * 3.65
            : (crossing.lo + crossing.hi) / 2 - dir * 5.7;
  // In Siete Palmas dir selects a lane on a one-way carriageway.
  const origin =
    branch && !bands
      ? at(u, dir * 1.7, schoolAxis)
      : school
        ? at(u, laneCentre + dir * halfLane, albahaca)
        : avenue
          ? at(
              u,
              crossSection(road, u).main + (dir < 0 ? -road.gap : 0),
              road.site,
            )
          : mall || junction
            ? at(u, dir * 1.56, axis)
            : feria
              ? radial(crossing, u, crossing.axis + dir * 1.56)
              : hoya
                ? at(u, dir * 1.56, site)
                : courtPoint(crossing, u, dir * 1.65);
  const c = vehicle(index, {
    ...origin,
    yaw:
      (school
        ? bands
          ? albahaca.yaw
          : schoolAxis.yaw
        : avenue
          ? road.site.yaw + Math.atan(road.slope)
          : mall || junction
            ? axis.yaw
            : feria
              ? crossing.yaw
              : (hoya ? site : matias).yaw + crossing.turn) +
      (!avenue && !mall && dir < 0 ? Math.PI : 0),
  });
  c.v = (slow ? 30 : 40) / 3.6;
  c.gear = cars[index].ev ? 1 : 2;
  for (const w of c.tyres) w.omega = c.v / cars[index].wheel;
  c.rpm = gearRPM(c, c.gear);
  let paint = 0,
    mixed = 0,
    // Approach from the preceding lane, as in drive.ts. An untracked
    // nearest-centre query at the T junction favours the driveway.
    edge =
      branch && !bands
        ? net.nearest(origin, 8).edge
        : school
          ? net.nearest(at(u - dir * 15, u < 0 ? -3.8 : 0, albahaca), 8).edge
          : avenue
            ? net.nearest(at(u - 5, 0, road.site), 8).edge
            : mall
              ? net.nearest(at(u - 5, dir * 1.56, axis), 8).edge
              : junction
                ? net.nearest(at(u - dir * 5, dir * 1.56, axis), 8).edge
                : hoya
                  ? net.nearest(at(u - dir * 5, dir * 1.56, site), 8).edge
                  : 0;
  for (let n = 0; n < 120 * 6; n++) {
    if (n % 8 === 0) {
      edge = net.nearest(c, 8, false, edge).edge;
      if (branch && !bands) assert.equal(net.way(edge)[0], pirezWay);
      else if (school)
        assert.ok(
          schoolWay(net.way(edge)[0]) && net.way(edge)[0] !== 158895484,
        );
      else if (avenue)
        assert.equal(
          trackFor(net.way(edge)[0]),
          road,
          JSON.stringify([crossing.node, dir, index, edge]),
        );
      else if (mall)
        assert.equal(
          boulevard(net.way(edge)[0], c, 8)?.way,
          crossing.road.way,
          JSON.stringify([crossing.node, dir, index, edge]),
        );
      else if (junction) assert.ok(alferez.ways.includes(net.way(edge)[0]));
      else assert.equal(net.way(edge)[0], feria ? crossing.way : way);
    }
    const ground = net.contactPlane(c, edge, cars[index]);
    for (const patch of ground.patches) {
      if (control) {
        if (patch.material === "paint") patch.material = "asphalt";
        patch.height -= 0.001 * (patch.paintShare ?? 0);
        delete patch.paintShare;
      }
      const share = patch.paintShare ?? 0;
      paint = Math.max(paint, share);
      if (share > 0.01 && share < 0.99) mixed++;
    }
    assert.equal(
      school
        ? schoolCurb(c)
        : avenue
          ? avenueCurb(c, road.site.way)
          : mall
            ? avenueCurb(c, crossing.road.way)
            : junction
              ? alferezCurb(c)
              : feria
                ? feriaCurb(c)
                : signal
                  ? centralCurb(c)
                  : hoya
                    ? curbContact(c, bay)
                    : arenaCurb(c),
      undefined,
    );
    advance(
      c,
      input,
      ground,
      film >= 0,
      false,
      false,
      undefined,
      Math.max(0, film),
    );
    if (c.v === 0) break;
  }
  assert.equal(c.v, 0);
  assert.ok(c.dist > (slow ? 2.9 : 4) && c.dist < (slow ? 12 : 18));
  if (!control) assert.ok(paint > 0 && mixed > 0);
  return c.dist;
}
const results = [];
for (const crossing of crossings)
  for (const dir of bands ? [crossing.dir] : [-1, 1])
    for (const index of cars.keys()) {
      const dry = stop(crossing, index, dir, -1);
      const rain = stop(crossing, index, dir, 3);
      const control = stop(crossing, index, dir, 3, true);
      assert.ok(
        rain > dry && rain > control,
        JSON.stringify({ node: crossing.node, dir, index, dry, rain, control }),
      );
      results.push({
        node: crossing.node,
        dir,
        index,
        dry,
        rain,
        control,
        delta: rain - control,
      });
    }
function extent(rows, key) {
  const x = rows.map((r) => r[key]);
  return [Math.min(...x), Math.max(...x)].map((x) => +x.toFixed(4));
}
for (const crossing of [...crossings, {}]) {
  const rows = results.filter(
    (r) => crossing.node === undefined || r.node === crossing.node,
  );
  console.log(
    JSON.stringify({
      node: crossing.node ?? "total",
      runs: rows.length * 3,
      longer: rows.filter((r) => r.delta > 0).length,
      dry: extent(rows, "dry"),
      rain: extent(rows, "rain"),
      control: extent(rows, "control"),
      delta: extent(rows, "delta"),
    }),
  );
}
