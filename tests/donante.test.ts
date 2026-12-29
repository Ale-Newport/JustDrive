import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/donante.json";
import {
  aisleMarks,
  aisleCars,
  aisleTrim,
  aislePoint,
} from "../core/donante.ts";
import {
  pilarAccess,
  pilarRoute,
  pilarTurns,
  PilarPriority,
} from "../core/pilar-lanes.ts";
import { pilarPoint, pilarKerbs, pilarCars } from "../core/pilar.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { at } from "../core/light-frame.ts";
import { angle, distance } from "../core/network.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { Traffic } from "../core/traffic.ts";
import { patchGrip } from "../core/surface.ts";

test("Donante · las marcas siguen los perfiles del vuelo actual y llegan hasta las dos filas del pasillo", () => {
  assert.equal(net.way(56631)[0], survey.way);
  assert.equal(net.to(56632), net.from(76364));
  assert.equal(net.to(76363), net.from(76364));
  assert.deepEqual(
    survey.rows.map((row) => row.observed.length),
    [29, 10, 4],
  );
  for (const row of survey.rows) {
    assert.ok(row.step > 2.42 && row.step < 2.56 && row.scatter < 0.035);
    for (const x of row.observed)
      assert.ok(
        Math.abs(
          (x - row.first) / row.step - Math.round((x - row.first) / row.step),
        ) < 0.06,
      );
  }
  assert.equal(aisleMarks.length, 103);
  for (const i of [188710, 56630, 56668, 76364]) {
    const trim = aisleTrim(i, net.len(i))!;
    const t = (i === 76364 ? trim.start : trim.end) / net.len(i);
    const p = net.point(i, t, true);
    assert.ok(!sackCurb(vehicle(6, p), net.way(i)[0]));
  }
  for (const p of aisleCars)
    for (const other of pilarCars)
      if (p !== other)
        assert.ok(
          hullDistance(p, cars[p.index], other, cars[other.index]) > 0.25,
        );
});

test("Al aparcar, una rueda puede pisar la línea mojada sin que cambie el apoyo de la opuesta", () => {
  for (const [j, edge] of [
    [0, 188710],
    [1, 56630],
    [2, 56668],
  ]) {
    const row = survey.rows[j],
      q = [2, -9, 23][j];
    const spec = cars[0],
      x = row.observed[1];
    const p = {
      ...pilarPoint(...aislePoint(x, q)),
      yaw: survey.yaw + Math.PI * 0.5,
    };
    const pose = at(-(1 - spec.staticFront) * spec.base, spec.track / 2, p);
    const wheels = net.contactPlane(pose, edge, spec).patches!;
    assert.ok(wheels[0].paintShare! > 0.35);
    assert.ok(!wheels[1].paintShare);
    assert.ok(patchGrip(wheels[0], true) < patchGrip(wheels[1], true));
    assert.ok(wheels[0].height > 0 && wheels[0].height <= 0.001);
  }
});

test("Las dos direcciones de Virgen del Pilar y Guillermo conservan el apoyo entre el cruce y las secciones de enlace", () => {
  for (const edge of [224665, -224665, 76364, -76364, 56630, 188710, 56668]) {
    const length = net.len(edge);
    for (const spec of cars)
      for (let k = 0; k <= 100; k++) {
        const d = (k * length) / 100;
        if (Math.abs(edge) === 76364 && d > 69) continue;
        if (
          (edge === 56630 && d < 2) ||
          (edge === 188710 && d < 8) ||
          (edge === 56668 && d < 34)
        )
          continue;
        const p = net.point(edge, edge < 0 ? 1 - d / length : d / length, true);
        const plane = net.contactPlane(p, edge, spec);
        assert.ok(
          Math.abs(plane.twist) < 0.008 &&
            Math.abs(plane.bank) < 0.065 &&
            Math.abs(plane.grade) < 0.055,
          JSON.stringify({ edge, d, plane }),
        );
      }
  }
});

test("Guillermo · continuidad del guiado y de los bordillos por el aparcamiento", () => {
  const lane = pilarAccess(56631, 56632)!;
  let prev = net.point(56630, 1, true);
  for (const e of lane.edges) {
    assert.ok(distance(prev, e.position(0)) < 0.002);
    assert.ok(Math.abs(angle(prev.yaw - e.position(0).yaw)) < 0.025);
    for (let i = 0; i < 101; i++) {
      const p = e.position(i / 100);
      assert.equal(sackCurb(vehicle(6, p), net.way(e.edge)[0]), undefined);
      if (e.edge !== 76364) assert.ok(Math.abs(angle(prev.yaw - p.yaw)) < 0.04);
      prev = p;
    }
  }
  // Sample the kerbs themselves on both sides of the sector boundary.
  let checked = 0;
  const spec = cars[2];
  for (const k of pilarKerbs) {
    if (k.x < 46384 || k.z < 10161 || k.z > 10210) continue;
    const pose = {
      x: k.x + k.tx * k.length * 0.5 + k.nx * 0.06,
      z: k.z + k.tz * k.length * 0.5 + k.nz * 0.06,
      yaw: Math.atan2(k.tz, k.tx),
    };
    const tyre = at(-(1 - spec.staticFront) * spec.base, spec.track / 2, pose);
    assert.ok(sackCurb(vehicle(2, tyre), survey.way));
    checked++;
  }
  assert.ok(checked > 300);
});

test("Una salida ocupada retiene solo a los que siguen esa salida", () => {
  for (const key of pilarTurns) {
    const lane = pilarRoute(key);
    const arriving = (l: typeof lane) => {
      const s = l.hold - 4;
      l.index = l.edges.findIndex((e, j) => s < l.offsets[j] + e.length);
      return {
        ...l.position(s),
        lane: l,
        t: (s - l.offsets[l.index]) / l.edges[l.index].length,
      };
    };
    const p = arriving(lane);
    const next = new PilarPriority();
    const exit = lane.position(lane.release + 3.6);
    next.update([p], exit, []);
    assert.ok(Number.isFinite(next.gap(p)));
    const other = pilarRoute(
      pilarTurns.find((k) => k[0] === key[0] && k !== key)!,
    );
    const q = arriving(other);
    next.update([q], exit, []);
    assert.equal(next.gap(q), Infinity);
    next.update([p], pilarPoint(-32, 16), []);
    assert.equal(next.gap(p), Infinity);
  }
});

test("Al doblar en los dos pasillos se frena detrás de la cola y se arranca al despejarse", () => {
  for (const wet of [false, true]) {
    for (const from of [188710, 56630]) {
      const tr = new Traffic(net, 0, 27, wet);
      const west = from === 188710;
      const blocker = west
        ? net.point(56608, 0.21, true)
        : net.point(76363, 0.7, true);
      const lane = pilarAccess(from + 1, from + 2)!;
      const e = lane.edges[0];
      const t = 1 - 2.75 / e.length;
      const params = {
        wait: 0,
        target: 0.9,
        indicator: 0,
        done: false,
        braking: false,
      };
      const leader = {
        ...params,
        ...e.position(t),
        t,
        v: 0,
        edge: e.edge,
        next: e.next!,
        lane,
        slot: 6,
      };
      const s = 1 - 14 / net.len(from);
      const follower = {
        ...params,
        ...net.point(from, s, true),
        t: s,
        v: 5,
        edge: from,
        next: from + 1,
        slot: 5,
      };
      tr.agents.push(leader, follower);
      let gap = Infinity;
      for (let n = 0; n < 750; n++) {
        tr.tick(
          1 / 30,
          n / 30,
          n < 300 ? blocker : pilarPoint(-42, 45),
          n < 300 ? (west ? 56608 : 76363) : 0,
        );
        gap = Math.min(
          gap,
          hullDistance(
            leader,
            cars[trafficModel(6)],
            follower,
            cars[trafficModel(5)],
          ),
        );
        if (n === 299) {
          assert.equal(leader.edge, from + 1);
          assert.ok(follower.v < 0.05 && leader.v < 0.05);
        }
        if (follower.edge === from + 2) break;
      }
      assert.equal(follower.edge, from + 2);
      assert.ok(gap > 0.45, JSON.stringify({ from, wet, gap }));
    }
  }
});
