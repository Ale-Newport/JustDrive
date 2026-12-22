import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/park-west.json";
import parcel from "../core/hoya-plot.json";
import { buildPlot, lotSection, entrance } from "../apps/web/hoya-plot.ts";
import { Batch } from "../apps/web/world.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  homeSite,
  homeLength,
  westLip,
  parkLine,
  southCentre,
  southLane,
  homeArea,
  homePaint,
} from "../core/home.ts";
import {
  hoyaBay,
  offset,
  local,
  curbContact,
  fondosCurb,
  wheelExtent,
  wheelLever,
} from "../core/parking.ts";
import { station, bays } from "../core/fondos.ts";
import { hullDistance, resolveContact } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { angle } from "../core/network.ts";
const bay = hoyaBay(net)!;
const eq = (a: number, b: number, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("Hoya · la banda oeste usa distancias al eje pintado y conserva las interrupciones de los seis vuelos", () => {
  assert.equal(survey.surveys.length, 6);
  const median = (a: number[]) => {
    a.sort((a, b) => a - b);
    return (
      (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2
    );
  };
  eq(parkLine + 0.4, median(survey.surveys.map((s) => s.stripe)));
  eq(
    westLip(100) + 0.4,
    median(survey.surveys.filter((s) => s.support >= 50).map((s) => s.gutter)),
  );
  eq(southCentre, (parkLine - 0.4) / 2);
  eq(westLip(60) - parkLine, 2.2);
  assert.equal(survey.marks.length, 27);
  assert.equal(survey.marks.filter((m) => m.sources.length > 1).length, 17);
  for (const { start, end, sources } of survey.marks) {
    assert.equal(new Set(sources).size, sources.length);
    const p = at((start + end) / 2, parkLine, homeSite);
    assert.ok(homePaint(p));
    assert.ok(!homePaint(at(start - 0.13, parkLine, homeSite)));
    for (const s of cars)
      for (const d of [0, Math.PI]) {
        eq(homeArea(p, homeSite.yaw + d, s.tread), 0.117 / s.tread);
      }
  }
  assert.equal(homePaint(at(45, parkLine, homeSite)), false);
});

test("Hoya · el tráfico recorre el eje corregido con margen frente a las dos filas y el paso", () => {
  const parked = bay.parked.filter((p) => local(p, bay.origin).right > 0);
  assert.equal(parked.length, 18);
  for (const p of parked) {
    const s = cars[p.index],
      { u, q } = frame(p, homeSite);
    assert.ok(u - s.length / 2 > 18 && u + s.length / 2 < 188);
    assert.ok(
      q - s.width / 2 > parkLine + 0.09 && q + s.width / 2 < westLip(u) - 0.09,
    );
  }
  const edge = -bay.edge;
  for (let j = 0; j <= 426; j++) {
    const t = j / 426,
      p = net.point(edge, t, true),
      { u, q } = frame(p, homeSite);
    eq(q, southLane(u));
    eq(u, t * homeLength);
    if (u > 19 && u < 175) eq(q, southCentre);
    if (j === 0 || j === 426) {
      eq(q, 1.56);
      eq(westLip(u), bay.halfWidth);
    } else {
      const a = net.point(edge, t - 0.00001, true),
        b = net.point(edge, t + 0.00001, true);
      eq(angle(p.yaw - Math.atan2(b.z - a.z, b.x - a.x)), 0, 0.00013);
    }
    for (const r of bay.parked)
      if (Math.abs(r.z - p.z) < 7) {
        for (const s of cars)
          assert.ok(hullDistance(p, s, r, cars[r.index]) > 0.44);
      }
  }
});

test("Hoya y Fondos · el brazo de la reacción del bordillo sigue la sección de rueda al girar y rodar marcha atrás", () => {
  let count = 0;
  for (const [index, s] of cars.entries()) {
    for (const heading of [0, 0.08, 0.32, 0.52, 1.12, 1.54]) {
      const h = wheelLever(s, heading, 0.006);
      eq(h, -wheelLever(s, -heading, 0.006));
      eq(h, wheelLever(s, heading + Math.PI, 0.006));
      eq(
        wheelLever(s, heading, 1e-7),
        -(wheelExtent(s, heading + 1e-6) - wheelExtent(s, heading - 1e-6)) /
          2e-6,
        0.00001,
      );
    }
    for (const side of [-1, 1])
      for (const dir of [-1, 1])
        for (const steer of [-0.38, 0.38])
          for (const field of [false, true]) {
            const heading = steer * side;
            const origin = field
              ? station(110, side > 0 ? bays.hi : bays.lo)
              : offset(homeSite, 110, side * (side > 0 ? westLip(110) : 5.675));
            const p = offset(
              origin,
              0,
              side * (0.004 - s.track / 2 - wheelExtent(s, heading)),
            );
            const c = vehicle(index, p);
            c.tyres[side > 0 ? 1 : 0].steer = heading;
            c.v = dir * 2;
            c.side = side * 0.82;
            const hit = field ? fondosCurb(c) : curbContact(c, bay);
            assert.ok(hit);
            eq(hit.depth, 0.004);
            eq(
              hit.lever,
              -side * (1 - s.staticFront) * s.base +
                wheelLever(s, heading, 0.004),
            );
            const inertia = (s.width ** 2 + s.length ** 2) / 12;
            const speed = resolveContact(c, hit, c);
            eq(speed, 0.82);
            eq(c.v, dir * 2);
            eq(-side * c.side + c.spin * hit.lever, 0);
            assert.ok(c.side ** 2 + inertia * c.spin ** 2 < 0.82 ** 2);
            count++;
          }
  }
  assert.equal(count, 192);
});
test("Parque · el impulso es perpendicular al borde incluso al estrecharse la calzada", () => {
  const s = cars[0],
    along = 4.5;
  const c = vehicle(
    0,
    at(
      along - (1 - s.staticFront) * s.base,
      westLip(along) - s.track / 2 - 0.117,
      homeSite,
    ),
  );
  const hit = curbContact(c, bay)!;
  const a = at(along - 0.01, westLip(along - 0.01), homeSite),
    b = at(along + 0.01, westLip(along + 0.01), homeSite);
  eq(hit.nx * (b.x - a.x) + hit.nz * (b.z - a.z), 0);
  eq(Math.hypot(hit.nx, hit.nz), 1);
  assert.ok(
    Math.abs(hit.nx * Math.cos(c.yaw) + hit.nz * Math.sin(c.yaw)) > 0.05,
  );
});
test("Hoya · dos lindes y la traza clara del solar quedan al este de la acera, con relieve y detalle repetibles", () => {
  assert.equal(parcel.matches.length, 29);
  for (const [i, y] of parcel.path.entries()) {
    const { north, south, trail } = lotSection(parcel.start + i);
    eq(y, trail);
    assert.ok(trail > north + 4 && trail < south - 7);
    if (i) assert.ok(Math.abs(y - parcel.path[i - 1]) < 1.2);
  }
  let n = 0;
  for (const detail of [false, true, true]) {
    const b = new Batch();
    buildPlot(b, net, detail);
    assert.equal(b.xyz.length, b.rgb.length);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.ok(b.xyz.length > 4000);
    if (detail && n) assert.equal(b.xyz.length, n);
    if (detail) n = b.xyz.length;
    for (let j = 0; j < b.xyz.length; j += 3) {
      const x = b.xyz[j],
        z = b.xyz[j + 2],
        h = b.xyz[j + 1] - net.height(x, z);
      const { q, u } = frame({ x, z }, homeSite);
      assert.ok(-q >= entrance - 0.16 && -q < 54.3 && u > 149 && u < 181);
      assert.ok(h > -1.6 && h < 2.2);
    }
  }
});
