import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { angle, distance } from "../core/network.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { schoolCurb, offset } from "../core/parking.ts";
import {
  schoolContact,
  schoolPaint,
  schoolArea,
  albahaca,
  schoolDrains,
  schoolGrates,
} from "../core/saramago.ts";
import { approach, venues } from "../core/venues.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { busPaths, busBody } from "../core/transit.ts";
import {
  aulagaLane,
  pirezLane,
  changeJunction,
  laneProgress,
} from "../core/pirez-lanes.ts";
import {
  aulagaSurvey as survey,
  aulagaMarks,
  aulagaSegments,
  aulagaGrates,
  northTie,
  section,
  armSpans,
  armCuts,
  armPoint,
  verges,
} from "../core/aulaga.ts";

const near = (x: number, y: number, tol = 1e-6) =>
  assert.ok(Math.abs(x - y) < tol, `${x} frente a ${y}`);
const road = (u: number, q: number) => at(u, q, albahaca);
const westTurns = [30837, -30838, 57038].flatMap((e) =>
  net.choices(e).map((i) => aulagaLane(net, e, i)!),
);

test("Aulaga · la evidencia de las tres ortofotos distingue líneas, módulos y trazos intermitentes", () => {
  const guides = [...survey.island, ...survey.solid];
  assert.equal(guides.length, 34);
  assert.ok(guides.every((g) => g.checks.some((c) => c.ok)));
  assert.equal(guides.filter((g) => g.checks.every((c) => c.ok)).length, 30);
  assert.deepEqual(
    survey.rows.map((row) => row.length),
    [8, 6, 18, 24],
  );
  assert.deepEqual(
    [0, 2].map((j) => survey.rows.flat().filter((p) => p.checks[j]).length),
    [55, 55],
  );
  assert.deepEqual(
    [0, 1, 2].map((j) => survey.tiles.flat().filter((t) => t[j]).length),
    [27, 29, 26],
  );
  assert.deepEqual(
    survey.lamps.map((r) => r.filter(Boolean).length),
    [3, 2],
  );
  assert.equal(survey.clumps.length, 106);
  assert.equal(aulagaMarks.length, 90);
  assert.equal(aulagaSegments.length, 276);
  for (const { a, b } of aulagaMarks) {
    const p = road((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    assert.ok(schoolPaint(p));
    assert.ok(schoolArea(p, p.yaw + 0.45, 0.2) > 0);
  }
});

test("Albahaca · el firme y las dos aceras empalman con Aulaga y el eje norte", () => {
  for (const [j, edge] of [
    [31, 57037],
    [32, -30838],
  ])
    assert.equal(approach(net, venues[j].name)?.edge, edge);
  const north = net.segment(30838),
    west = net.segment(57037);
  for (const side of [-1, 1]) {
    for (const d of [0, 2.1])
      near(
        distance(
          road(...section(northTie, side, d)),
          offset({ ...north.a, yaw: north.yaw }, 66, side * (3.12 + d)),
        ),
        0,
      );
    near(
      distance(
        road(...armSpans.at(-1)![side > 0 ? 1 : 0]),
        offset({ ...west.a, yaw: west.yaw }, 0, -side * 1.95),
      ),
      0,
    );
  }
  for (const [u, f] of armCuts)
    near(distance(road(...section(u, -1)), road(...armPoint(0, f))), 0);
  for (let u = 181; u <= 249; u += 0.05) {
    const h = (q: number) => {
      const p = road(u, q);
      return net.height(p.x, p.z);
    };
    assert.ok(Math.abs(h(9.18) - h(6.6)) < 0.055);
  }
});

test("Aulaga · la huella oblicua se reparte entre asfalto y zahorra al cruzar el borde", () => {
  for (const row of verges) {
    const { u, q, nx, nz } = row[32];
    const patch = (d: number) => {
      const p = road(u + d * nx, q + d * nz);
      const t: Patch = { height: 0, material: "asphalt" };
      schoolContact(p, p.yaw, t, 0.2, 0.3);
      return t;
    };
    const inside = patch(-0.25),
      edge = patch(0),
      outside = patch(0.25);
    assert.equal(inside.gravelShare, undefined);
    near(edge.gravelShare!, 0.5);
    near(outside.gravelShare!, 1);
    assert.equal(outside.material, "gravel");
    for (const rain of [true, false])
      near(
        patchGrip(edge, rain),
        (patchGrip(inside, rain) + patchGrip(outside, rain)) / 2,
      );
  }
});

test("Aulaga · el descenso, el agarre y las cinco rejillas coinciden", () => {
  assert.equal(aulagaGrates.length, 5);
  for (const [i, { a, b, width }] of aulagaGrates.entries()) {
    const p = road((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const m = schoolDrains[schoolGrates.indexOf(aulagaGrates[i])];
    near(p.x, albahaca.x + (m.a[0] + m.b[0]) / 2);
    near(p.z, albahaca.z + (m.a[1] + m.b[1]) / 2);
    for (const s of [-1, 0, 1]) {
      const t: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, (s * width) / 2), p.yaw, t, 0.19, -0.28);
      near(t.drainShare!, s ? 0.5 : 1);
      near(t.rise!, s ? -0.004 : -0.008);
      assert.ok(patchGrip(t, true) < patchGrip(undefined, true));
    }
  }
});

test("Aulaga · seis trayectorias sin invadir el bordillo ni la zahorra con las doce carrocerías", () => {
  assert.deepEqual(westTurns.map((m) => m.pirezTurn).sort(), [
    "NS",
    "NW",
    "SN",
    "SW",
    "WN",
    "WS",
  ]);
  for (const m of westTurns) {
    for (const e of m.edges) {
      for (let k = 0; k <= 120; k++) {
        const pose = e.position(k / 120);
        if (k > 0)
          assert.ok(
            Math.abs(angle(pose.yaw - e.position((k - 1) / 120).yaw)) /
              (e.length / 120) <
              1 / 6,
          );
        for (const [i, s] of cars.entries()) {
          const v = vehicle(i, offset(pose, (s.staticFront - 0.5) * s.base, 0));
          assert.ok(!schoolCurb(v));
          assert.ok(
            !net.contactPlane(v, e.edge, s).patches!.some((p) => p.gravelShare),
          );
        }
      }
    }
  }
  for (const e of [57037, -57037, 57038, -57038]) {
    for (let i = 0; i <= 120; i++) {
      const pose = net.point(e, i / 120, true);
      for (const [j, s] of cars.entries()) {
        const v = vehicle(j, pose);
        assert.ok(!schoolCurb(v));
        assert.ok(
          !net.contactPlane(v, e, s).patches!.some((p) => p.gravelShare),
        );
      }
    }
  }
});

test("La línea 35 deja la isleta entre ambos sentidos y medio metro hasta los bordillos", () => {
  const paths = busPaths(net);
  assert.equal(paths.length, 2);
  for (const r of paths) {
    let count = 0;
    for (let i = 0; i < r.length; i += 0.1) {
      const p = r.at(i),
        { u, q } = frame(p, albahaca);
      if (u <= 179 || u >= 202 || Math.abs(q) >= 10) continue;
      count++;
      for (const j of [-0.5, 0, 0.5])
        for (const s of [-0.5, 0.5]) {
          const e = offset(p, j * busBody.length, s * busBody.width);
          const y = frame(e, albahaca).q;
          assert.ok(y > 0 ? 6.6 - y > 0.5 : y + 5.25 > 0.5);
          assert.ok(!schoolPaint(e));
        }
    }
    assert.ok(count >= 229);
  }
});

test("Albahaca · el relevo de prioridad entre cruces conserva la posición y el sentido de marcha", () => {
  const south = [30836, -56654].map((e) => pirezLane(net, e, 30837)!);
  const both = [
    ...south,
    ...westTurns.filter((m) => m.edges[1].edge === -30837),
  ];
  assert.equal(both.length, 4);
  for (const m of both) {
    const e = m.edges[1],
      dir = Math.sign(e.edge);
    let joined = false;
    for (let i = 0; i <= 2000; i++) {
      const t = i / 2000,
        pos = e.position(t);
      const car = {
        ...pos,
        t,
        lane: { ...m, index: 1 },
        edge: e.edge,
        next: 0,
      };
      changeJunction(net, car);
      if (car.lane) continue;
      near(frame(pos, albahaca).u, 173, 0.02);
      const lane =
        dir > 0
          ? aulagaLane(net, 30837, 30838)!
          : pirezLane(net, -30837, -30836)!;
      const next = lane.edges[0].position(laneProgress(car, lane, net));
      near(distance(pos, next), 0, 0.001);
      near(angle(pos.yaw - next.yaw), 0, 0.015);
      joined = true;
      break;
    }
    assert.ok(joined);
  }
});
