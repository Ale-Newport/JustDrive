import { section } from "../core/aulaga.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { schoolCurb, offset } from "../core/parking.ts";
import {
  schoolArea,
  schoolContact,
  schoolSetback,
  schoolWay,
  schoolMarks,
  schoolDrains,
  schoolGrates,
  albahaca,
} from "../core/saramago.ts";
import { schoolSection } from "../apps/web/school-street.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { approach, venues } from "../core/venues.ts";
import {
  pirezLane,
  pirezSeparate,
  PirezPriority,
} from "../core/pirez-lanes.ts";
import {
  pirez,
  pirezNode,
  pirezSurvey as survey,
  pirezRow,
  pirezGrates,
  pirezMarks,
  pirezLip,
  pirezPaving,
  branchHalf,
  branchAxis,
  outer,
  sideRoad,
  mainEnd,
  branchEnd,
  corners,
  pirezSegments,
} from "../core/pirez.ts";

const near = (x: number, y: number, tol = 1e-6) =>
  assert.ok(Math.abs(x - y) < tol, `${x} frente a ${y}`);
const branch = (u: number, q: number) => at(u, q, pirez);
const road = (u: number, q: number) => at(u, q, albahaca);

test("Germán Pirez · las tres ortofotos conservan la evidencia y las ausencias", () => {
  assert.deepEqual(
    [0, 1, 2].map((j) => survey.stripes.filter((t) => t[j]).length),
    [3, 7, 7],
  );
  for (const [a, b, c] of survey.stripes) {
    assert.ok(b && c);
    near(b.x, c.x, 0.06);
    if (a) near(a.x, b.x, 0.1);
    near(b.hi - b.lo, 4, 0.17);
  }
  assert.equal(survey.give.length, 6);
  assert.ok(survey.give.flat().every((m) => m && m.contrast > 20));
  assert.ok(survey.edges.flat().every((o) => o.n === 31));
  assert.ok(
    survey.wall.every((w) => w.n >= 225 && Math.abs(w.slope + 0.555) < 0.01),
  );
  assert.deepEqual(
    survey.roof.map((r) => !!r),
    [true, false, false],
  );
  assert.equal(survey.cover.length, 64);
  assert.equal(
    survey.cover.filter(([, , , b, c]) => b > 0.24 || c > 0.24).length,
    9,
  );
  assert.equal(pirezMarks.length, 33);
  assert.equal(schoolMarks.length, 744);
  assert.equal(pirezSegments.length, 146);
});

test("Albahaca · el cruce enlaza las tres secciones sin saltos ni bordillo en la embocadura", () => {
  for (const s of [-1, 1]) {
    for (const d of [0, 2.58]) {
      const old = schoolSection(148, s, d),
        start = outer(148, s, d);
      near(old[0], start[0]);
      near(old[1], start[1]);
    }
    const east = net.segment(56655);
    for (const d of [0, 2.1]) {
      const target = road(...section(mainEnd, s, d));
      near(distance(road(...outer(mainEnd, s, d)), target), 0);
      const side = offset({ ...east.a, yaw: east.yaw }, 9, -s * (3.12 + d));
      near(distance(road(...sideRoad(branchEnd, s, d)), side), 0);
    }
    const arc = corners[s > 0 ? 1 : 0];
    const head = arc[0],
      end = arc.at(-1)!;
    near(head.edge[1], 6.35);
    near(end.edge[0], branchAxis + s * branchHalf);
  }
  for (const [j, edge] of [
    [29, -56655],
    [30, -30837],
  ]) {
    const location = approach(net, venues[j].name)!;
    assert.equal(location.edge, edge);
    assert.ok(schoolWay(net.way(edge)[0]));
  }
  near(frame(net.node(net.to(56654)), pirez).u, pirezRow.station);
});

test("Germán Pirez · la rueda en oblicuo comparte la pintura de las siete franjas y las líneas de detención", () => {
  for (const { q, width } of pirezRow.stripes) {
    near(schoolArea(branch(21, q), pirez.yaw, 0.21), 1);
    for (const s of [-1, 1])
      near(
        schoolArea(branch(21, q + s * width * 0.5), pirez.yaw + s * 0.4, 0.21),
        0.5,
      );
  }
  for (const [i, [b]] of survey.bars.entries()) {
    const edge = i === 0 ? 56654 : -56655;
    const sign = Math.sign(edge);
    assert.equal(net.controls.get(net.to(edge))![1], pirezNode);
    near(
      pirezRow.station - sign * schoolSetback(pirezNode, edge),
      b.x - sign * b.width * 0.5,
    );
    for (const step of [-1, 1])
      for (const [index, s] of cars.entries()) {
        const point = branch(b.x + step * b.width * 0.5, sign * 1.7);
        if (sign < 0) point.yaw += Math.PI;
        const c = vehicle(
          index,
          offset(point, -s.base * (1 - s.staticFront), s.track * 0.5),
        );
        c.tyres[0].steer = 0.38 * step;
        const patch = net.contactPlane(c, edge, s).patches![0];
        near(patch.paintShare!, 0.5);
        near(patch.height, 0.0005);
      }
  }
});

test("Germán Pirez · las cinco rejillas comparten orientación y pérdida parcial de agarre", () => {
  assert.equal(pirezGrates.length, 5);
  for (const [j, { a, b, width }] of pirezGrates.entries()) {
    const p = road((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
    const m = schoolDrains[schoolGrates.indexOf(pirezGrates[j])];
    near(p.x, albahaca.x + (m.a[0] + m.b[0]) / 2);
    near(p.z, albahaca.z + (m.a[1] + m.b[1]) / 2);
    const patch = (d: number) => {
      const t: Patch = { material: "asphalt", height: 0 };
      schoolContact(offset(p, 0, d), p.yaw, t, 0.19, 0.28);
      return t;
    };
    const full = patch(0);
    near(full.drainShare!, 1);
    near(full.rise!, -0.008);
    for (const sign of [-1, 1]) {
      const half = patch(sign * width * 0.5);
      near(half.drainShare!, 0.5);
      near(half.rise!, -0.004);
      assert.ok(patchGrip(full, true) < patchGrip(half, true));
    }
  }
});

test("Germán Pirez · cada rebaje deja paso entre bordillos sólidos", () => {
  for (const side of [-1, 1]) {
    const patch: Patch = { material: "asphalt", height: 0 };
    schoolContact(branch(21, side * branchHalf), pirez.yaw, patch, 0.2, -0.37);
    near(patch.pavingShare!, 0.5);
    near(patch.rise!, 0.011);
    near(pirezPaving(21, 0.84), 0.014);
    near(pirezPaving(21, 2.54), 0.144);
    near(pirezLip(25), 0.144);
    for (const [i, s] of cars.entries()) {
      const car = (u: number) =>
        vehicle(
          i,
          branch(
            u,
            side * (branchHalf - s.track / 2 - s.width * 0.067 + 0.036),
          ),
        );
      assert.equal(schoolCurb(car(21)), undefined);
      assert.ok(schoolCurb(car(14.1)));
    }
  }
});

const movements = [30836, -30837, -56654].flatMap((i) =>
  net.choices(i).map((j) => pirezLane(net, i, j)!),
);
test("Albahaca · los seis movimientos dejan margen para los neumáticos de las doce carrocerías", () => {
  assert.deepEqual(movements.map((m) => m.pirezTurn).sort(), [
    "EN",
    "ES",
    "NE",
    "NS",
    "SE",
    "SN",
  ]);
  for (const m of movements) {
    const [a, b] = m.edges;
    near(distance(a.position(0), net.point(a.edge, 0, true)), 0);
    near(distance(a.position(1), b.position(0)), 0);
    near(distance(b.position(1), net.point(b.edge, 1, true)), 0);
    for (const e of m.edges)
      for (let k = 0; k <= 60; k++) {
        const pose = e.position(k / 60);
        for (const [i, s] of cars.entries()) {
          const v = vehicle(i, offset(pose, (s.staticFront - 0.5) * s.base, 0));
          assert.equal(schoolCurb(v), undefined);
        }
      }
  }
});

test("Germán Pirez · cede ante la guagua y ante el movimiento prioritario en Albahaca", () => {
  const arrival = (key: string) => {
    const lane = movements.find((m) => m.pirezTurn === key)!;
    const edge = lane.edges[0],
      t = lane.hold / edge.length;
    return { ...edge.position(t), lane, t, v: 0 };
  };
  const player = road(174, 24);
  const give = arrival("ES"),
    straight = arrival("SN"),
    left = arrival("NE");
  assert.equal(pirezSeparate("SE", "EN"), true);
  for (const cars of [
    [give, left, straight],
    [straight, left, give],
  ]) {
    const junction = new PirezPriority();
    junction.update(cars, player, []);
    assert.equal(junction.gap(straight), Infinity);
    near(junction.gap(give)!, 3.1);
    near(junction.gap(left)!, 3.1);
    junction.update([give], player, [{ ...road(137, 2.3), v: 6 }]);
    near(junction.gap(give)!, 3.1);
    junction.update([give], player, []);
    assert.equal(junction.gap(give), Infinity);
  }
});

test("Albahaca · se anticipa la llegada de un coche y se evita invadir el cruce al formarse una cola en el paso", () => {
  const arrival = (key: string, d: number, v: number) => {
    const lane = movements.find((m) => m.pirezTurn === key)!;
    const edge = lane.edges[0],
      t = (lane.hold - d) / edge.length;
    return { ...edge.position(t), lane, t, v };
  };
  const player = road(174, 24);
  const give = arrival("ES", 0, 0),
    main = arrival("NS", 9, 4),
    left = arrival("NE", 0, 0);
  const priority = new PirezPriority();
  priority.update([give, main], player, []);
  near(priority.gap(give)!, 3.1);
  priority.update([give], player, []);
  assert.equal(priority.gap(give), Infinity);
  const queue = new PirezPriority();
  queue.update([left], branch(13.3, 1.65), []);
  near(queue.gap(left)!, 3.1);
  queue.update([left], branch(25, 1.65), []);
  assert.equal(queue.gap(left), Infinity);
});

test("Germán Pirez · el peatón espera a ambos carriles y cambia de acera", () => {
  for (const sign of [-1, 1]) {
    const watcher = branch(11, -12),
      scene = new SchoolCrossings();
    const body = (d: number, v: number) => ({
      ...branch(21 - sign * d, sign * 1.65),
      yaw: pirez.yaw + (sign < 0 ? Math.PI : 0),
      v,
    });
    const walker = () =>
      scene.walkers.find((p) => Math.abs(frame(p, pirez).u - 21) < 0.01)!;
    scene.tick(0, watcher, [], []);
    scene.tick(5, watcher, [], []);
    assert.ok(scene.requested.has(pirezNode));
    scene.tick(6, body(26, 11), [], []);
    assert.equal(walker().walking, false);
    scene.tick(7, watcher, [body(6, 0.44)], []);
    assert.equal(walker().walking, false);
    scene.tick(8, watcher, [], [{ ...body(7, 0), bus: 0 }]);
    assert.equal(walker().walking, false);
    scene.tick(9, watcher, [], []);
    assert.equal(walker().walking, true);
    const initial = frame(walker(), pirez).q;
    scene.tick(16, watcher, [], []);
    near(walker().progress, 1);
    near(frame(walker(), pirez).q, -initial);
  }
});
