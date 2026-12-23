import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import { courtLane, courtLength } from "../core/pirez-court.ts";
import { courtGuide } from "../core/court-speed.ts";
import {
  albahaca,
  schoolDrains,
  schoolGrates,
  schoolSetback,
  schoolArea,
  schoolContact,
} from "../core/saramago.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import {
  riseSurvey,
  riseRims,
  riseRow,
  riseNode,
  riseAxis,
  riseMarks,
  riseGrates,
  riseSegments,
  riseStart,
  riseEnd,
  riseLane,
} from "../core/pirez-rise.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { offset, schoolCurb } from "../core/parking.ts";
import { approach, venues } from "../core/venues.ts";
import { Traffic } from "../core/traffic.ts";

const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
test("Subida a Alférez · se distinguen los vuelos, el trazado ajustado y los huecos sin evidencia", () => {
  const { crossings, kerbs, sidelines } = riseSurvey;
  assert.deepEqual(
    crossings.map((r) => r.stripes.filter(Boolean).length),
    [6, 6, 5],
  );
  assert.deepEqual(
    crossings.map((r) => r.bars.filter(Boolean).length),
    [2, 0, 0],
  );
  assert.deepEqual(
    kerbs.map((r) => r.arrow.n),
    [16, 0, 0],
  );
  assert.deepEqual(
    kerbs.map((r) => r.road.length),
    [77, 77, 58],
  );
  assert.deepEqual(
    sidelines.map(
      (view) =>
        view.flatMap((r) => [...r.cross, ...r.limits]).filter(Boolean).length,
    ),
    [10, 14, 12],
  );
  assert.ok(sidelines[1][1].cross[2] === null && sidelines[0][1].cross[2]);
  const edge = riseRims[1].map((r) => at(...r.edge, albahaca));
  for (const [i, { road }] of kerbs.entries()) {
    const error = road
      .map(([z, x]) => {
        const j = edge.findIndex((p) => p.z >= 10700 + z);
        const a = edge[j - 1],
          b = edge[j];
        return Math.abs(
          a.x + ((b.x - a.x) * (10700 + z - a.z)) / (b.z - a.z) - 46000 - x,
        );
      })
      .sort((a, b) => a - b);
    assert.ok(
      error[Math.floor(error.length / 2)] < (i === 2 ? 0.22 : 0.1) &&
        error.at(-1)! < 0.68,
    );
  }
});
test("Subida a Alférez · ambos carriles enlazan la curva, el paso y la red en posición, rumbo y velocidad", () => {
  assert.equal(approach(net, venues[35].name)?.edge, 56661);
  assert.equal(approach(net, venues[36].name)?.edge, -56661);
  const last = net.segment(56663);
  for (const dir of [-1, 1]) {
    const a = riseLane(riseStart, dir),
      b = riseLane(96.3 + riseEnd, dir);
    near(distance(a, courtLane(courtLength, dir)), 0);
    near(distance(b, at(riseEnd, dir * 1.56, { ...last.a, yaw: last.yaw })), 0);
    near(angle(b.yaw - last.yaw - (dir < 0 ? Math.PI : 0)), 0);
    for (let i = 56660; i <= 56662; i++) {
      const e = i * dir,
        next = (i + 1) * dir,
        s = dir > 0 ? 1 : 0;
      const p = net.point(e, s, true),
        q = net.point(next, 1 - s, true);
      near(distance(p, q), 0);
      near(angle(p.yaw - q.yaw), 0);
      for (const rain of [true, false])
        near(
          courtGuide(net, e)!.limit(s, rain),
          courtGuide(net, next)!.limit(1 - s, rain),
        );
    }
  }
  for (const i of [56661, 56662, 56663]) {
    // At the fork the two paths diverge after the landing. The arc
    // length identity applies only to the parallel part of the lanes.
    const steps = Math.ceil(net.len(i) / 0.16);
    const split =
      i === 56663 ? Math.floor((steps * riseEnd) / net.len(i)) / steps : 1;
    const back = courtGuide(net, -i)!;
    const delta =
      back.length - back.travel(1 - split) - courtGuide(net, i)!.travel(split);
    near(
      delta,
      3.12 * angle(net.point(i, split, true).yaw - net.point(i, 0, true).yaw),
      0.0001,
    );
  }
});
test("Subida a Alférez · cada barra y cada rebaje responden al paso oblicuo de la rueda", () => {
  assert.equal(riseMarks.length, 14);
  assert.equal(net.controls.get(net.to(56662))![1], riseNode);
  assert.equal(net.controls.get(net.to(-56663))![1], riseNode);
  for (const sign of [-1, 1]) {
    const [u, w] = riseSurvey.crossings[0].bars[sign > 0 ? 0 : 1]!;
    near(schoolSetback(riseNode, sign), Math.abs(u) + w / 2);
    const p = at(1, sign * 3.12, riseAxis);
    const patch: Patch = { height: 0, material: "asphalt" };
    schoolContact(p, p.yaw, patch, 0.191, -0.42);
    near(patch.rise!, 0.011);
    near(patch.pavingShare!, 0.5);
    for (const r of riseRow.stripes) {
      const mid = at(1, r.q, riseAxis);
      near(schoolArea(mid, mid.yaw, 0.2), 1);
      const edge = at(1, r.q + (sign * r.width) / 2, riseAxis);
      near(schoolArea(edge, edge.yaw + 0.42, 0.2), 0.5);
    }
  }
});
test("Subida a Alférez · la inclinación y el agarre de cada rejilla coinciden con la geometría", () => {
  assert.equal(riseGrates.length, 8);
  for (const m of riseGrates) {
    const { a, b, width } = m;
    const p = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, albahaca);
    const local = schoolDrains[schoolGrates.indexOf(m)];
    near(p.x - albahaca.x, (local.a[0] + local.b[0]) / 2);
    near(p.z - albahaca.z, (local.a[1] + local.b[1]) / 2);
    p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const s of [-1, 0, 1]) {
      const t: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, (s * width) / 2), p.yaw, t, 0.19, 0.3);
      near(t.drainShare!, s ? 0.5 : 1);
      near(t.rise!, s ? -0.004 : -0.008);
      assert.ok(patchGrip(t, true) < patchGrip(undefined, true));
    }
  }
});
test("Subida a Alférez · el perfil de la ladera no descarga una rueda sobre la calzada superior", () => {
  assert.ok(riseSegments.every((s) => s.length < 0.8));
  for (const dir of [-1, 1])
    for (let j = 0; j <= 1000; j++) {
      const p = riseLane(
        riseStart + ((96.3 + riseEnd - riseStart) * j) / 1000,
        dir,
      );
      for (const [i, s] of cars.entries()) {
        const c = vehicle(i, offset(p, (s.staticFront - 0.5) * s.base, 0));
        assert.ok(!schoolCurb(c));
        const g = net.contactPlane(c, 56661, s);
        assert.ok(
          Math.abs(g.twist) < 0.009 &&
            Math.abs(g.bank) < 0.021 &&
            Math.abs(g.grade) < 0.18,
        );
      }
    }
  for (const dir of [-1, 1])
    for (const e of [56417, 56663])
      for (let j = 0; j <= 300; j++) {
        const p = net.point(dir * e, j / 300, true);
        for (const [i, s] of cars.entries()) {
          const c = vehicle(i, offset(p, (s.staticFront - 0.5) * s.base, 0));
          const g = net.contactPlane(c, e, s);
          const fork =
            e === 56663 &&
            ((dir > 0 ? j : 300 - j) * net.len(e)) / 300 > riseEnd;
          if (fork)
            assert.ok(
              Math.abs(g.bank) < (dir > 0 ? 0.027 : 0.034) &&
                Math.abs(g.twist) < (dir > 0 ? 0.0043 : 0.014),
            );
          else
            assert.ok(Math.abs(g.bank) < 0.027 && Math.abs(g.twist) < 0.0032);
        }
      }
});
test("Subida a Alférez · el peatón espera al coche que ya está cruzando y queda en la acera opuesta", () => {
  const watch = at(-3, 19, riseAxis);
  const person = new SchoolCrossings();
  const blocker = at(1, -1.56, riseAxis);
  for (const t of [0, 4, 5, 9]) person.tick(t, watch, [blocker], []);
  assert.ok(person.requested.has(riseNode) && !person.riseOccupied);
  person.tick(10, watch, [], []);
  assert.ok(person.riseOccupied);
  person.tick(17, watch, [], []);
  const p = person.walkers.find(
    (p) => Math.abs(frame(p, riseAxis).u - 1) < 0.01,
  )!;
  near(p.progress, 1);
  near(frame(p, riseAxis).q, -3.94);
  person.tick(18, watch, [], []);
  assert.ok(!person.requested.has(riseNode));
});
test("Subida a Alférez · sin bloqueo ante una petición tardía en el descenso mojado", () => {
  const traffic = new Traffic(net, 1, 527, true);
  const watch = at(-3, 19, riseAxis);
  traffic.school.tick(-1.25, watch, [], []);
  const edge = -56663,
    t = 0.338;
  traffic.agents.push({
    ...net.point(edge, t, true),
    edge,
    t,
    slot: 1,
    next: -56662,
    v: 4,
    target: 0.89,
    indicator: 0,
    braking: false,
    wait: 0,
    done: false,
  });
  let served = false;
  for (let j = 0; j < 21 * 30; j++) {
    traffic.tick(1 / 30, j / 30, watch);
    if (
      traffic.school.walkers.some(
        (p) => p.progress === 1 && Math.abs(frame(p, riseAxis).u - 1) < 0.01,
      )
    )
      served = true;
  }
  assert.ok(served && traffic.agents[0].z < 10786);
});
