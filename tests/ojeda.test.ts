import { ojedaExits, ojedaEntries, ojedaRoute } from "../core/ojeda-lanes.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { crossingGround } from "../apps/web/street-gait.ts";

import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/ojeda.json";
import {
  ojeda as centre,
  ojedaWalks,
  ojedaTrim,
  ojedaPoint,
  ojedaPosition,
  ojedaPaint,
  ojedaPavement,
  ojedaWays,
  ojedaRims,
} from "../core/ojeda.ts";

import { at } from "../core/light-frame.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { distance, width } from "../core/network.ts";
import { sackCurb } from "../core/parking.ts";
import { venues, approach } from "../core/venues.ts";
import { patchGrip } from "../core/surface.ts";

test("Domingo Rodríguez Ojeda · ajuste independiente de tres vuelos y trazos del actual", () => {
  for (const flight of survey.flights) {
    assert.ok(flight.count > 1200 && flight.residuals[0] < 0.13);
    assert.ok(
      distance(flight, centre) < 0.2 && Math.abs(flight.radius - 22.03) < 0.22,
    );
  }
  assert.deepEqual(
    centre.dividers.map((row) => row.length),
    [19, 20],
  );
  assert.deepEqual(
    survey.give.map((row) => row.length),
    [6, 1, 7, 5],
  );
  assert.deepEqual(
    survey.walks.map((w) => w.stripes.length),
    [10, 10, 6, 10, 10, 6],
  );
  assert.ok(survey.walks.every((w) => w.tactile) && survey.trees.length === 3);
  assert.deepEqual(
    survey.walks[5].stripes.filter((s) => "flight" in s).map((s) => s.q),
    [-2.649, -1.612, -0.625],
  );
  for (const { a, b } of ojedaPaint) {
    for (const p of [ojedaPoint(...a), ojedaPoint(...b)])
      assert.ok(ojedaPavement(p));
  }
});

test("Domingo Rodríguez Ojeda · cada corte coincide con ambos bordes de la calzada general", () => {
  const ends = ojedaRims
    .slice(0, -1)
    .flatMap((r) => [ojedaPoint(...r[0]), ojedaPoint(...r.at(-1)!)]);
  for (const i of [19386, 159649, 19377, 69270, 57016, 195099]) {
    const l = net.len(i),
      { start, end } = ojedaTrim(i, l)!;
    const centre = net.point(i, (start || end) / l);
    for (const sign of [-1, 1]) {
      const p = at(0, sign * width(net.way(i)) * 0.5, centre);
      const gap = Math.min(...ends.map((q) => distance(p, q)));
      assert.ok(gap < 0.001, JSON.stringify({ i, p, gap }));
    }
  }
  for (const sign of [-1, 1]) {
    const p = at(0, sign * 4.68, net.point(100015, 94 / net.len(100015)));
    assert.ok(ends.some((q) => distance(p, q) < 1e-5));
  }
  const starts = venues
    .filter((v) => v.name.startsWith("Domingo Rodríguez Ojeda ·"))
    .map((v) => approach(net, v.name)!);
  assert.deepEqual(
    starts.map((s) => s.edge),
    [100015, 159648, 19377],
  );
  for (const p of starts)
    for (const i of cars.keys())
      assert.ok(
        !sackCurb(vehicle(i, net.point(p.edge, p.t, true)), net.way(p.edge)[0]),
      );
});

test("Domingo Rodríguez Ojeda · continuidad de carril y apoyo desde el anillo interior hasta el exterior", (t) => {
  const ring = [...net.near(centre.x, centre.z, 50)].filter((i) =>
    ojedaWays.has(net.way(i)[0]),
  );
  assert.equal(ring.length, 21);
  for (const i of ring) {
    const next = net.choices(i).find((j) => ring.includes(j))!;
    assert.ok(
      next && distance(net.point(i, 1, true), net.point(next, 0, true)) < 1e-6,
    );
  }
  let checks = 0,
    grade = 0,
    bank = 0,
    twist = 0;
  for (const [index, s] of cars.entries())
    for (const r of [23.88, 27.8, 31.86])
      for (let i = 0; i < 720; i++) {
        const p = ojedaPosition((Math.PI * i) / 360, r);
        const edge = net.nearest(p, 13).edge;
        const plane = net.contactPlane(p, edge, s);
        assert.ok(
          ojedaPavement(p) &&
            plane.patches?.length === 4 &&
            !sackCurb(vehicle(index, p), net.way(edge)[0]),
        );
        grade = Math.max(grade, Math.abs(plane.grade));
        bank = Math.max(bank, Math.abs(plane.bank));
        twist = Math.max(twist, Math.abs(plane.twist));
        checks++;
      }
  t.diagnostic(JSON.stringify({ checks, grade, bank, twist }));
  assert.ok(grade < 0.095 && bank < 0.021 && twist < 0.005);
});

test("Domingo Rodríguez Ojeda · los cuatro apoyos de cada coche detectan las marcas y los doce rebajes", (t) => {
  let paint = 0,
    ramps = 0,
    min = 1;
  for (const [i, s] of cars.entries())
    for (let j = 0; j < 4; j++) {
      function wheel(p: { x: number; z: number; yaw: number }, edge: number) {
        const c = vehicle(
          i,
          at(
            (s.staticFront - Number(j < 2)) * s.base,
            (j % 2 ? -0.5 : 0.5) * s.track,
            p,
          ),
        );
        return net.contactPlane(c, edge, s).patches![j];
      }
      for (const { a, b } of ojedaPaint) {
        const p = {
          ...ojedaPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
          yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
        };
        const patch = wheel(p, net.nearest(p, 15).edge);
        assert.ok(
          (patch.paintShare ?? 0) > 0.49 &&
            patchGrip(patch, true) <
              patchGrip({ material: "asphalt", height: 0 }, true),
          JSON.stringify({ i, j, a, b, patch }),
        );
        min = Math.min(min, patch.paintShare!);
        paint++;
      }
      for (const w of ojedaWalks)
        for (const sign of [-1, 1]) {
          let last = -1;
          for (let k = -5; k <= 5; k++) {
            const p = at(0, sign * (w.half + 0.03 * k), w.axis);
            const patch = wheel(
              { ...p, yaw: p.yaw + (sign * Math.PI) / 2 },
              net.nearest(p, 15).edge,
            );
            const share = patch.pavingShare ?? 0;
            assert.ok(share >= last && patch.rise! > 0 && patch.rise! < 0.04);
            last = share;
            ramps++;
          }
          assert.ok(last > 0.97);
        }
    }
  t.diagnostic(JSON.stringify({ paint, ramps, min }));
});

test("Domingo Rodríguez Ojeda · 16 itinerarios conectados y sin invadir las aceras", (t) => {
  let checks = 0;
  for (const entry of ojedaEntries)
    for (const exit of ojedaExits) {
      const lane = ojedaRoute(net, entry, exit);
      assert.equal(lane.index, 0);
      assert.ok(lane.bar > 7 && lane.bar < lane.leave);
      let prev = lane.edges[0].position(0);
      for (const [index, e] of lane.edges.entries()) {
        assert.ok(
          net.choices(e.edge).includes(e.next) ||
            index === lane.edges.length - 1,
        );
        assert.ok(e.length > 1 && distance(e.position(0), prev) < 1e-6);
        const n = Math.ceil(e.length / 0.4);
        for (let j = 1; j <= n; j++) {
          const p = e.position(j / n);
          assert.ok(
            distance(p, prev) < 0.44 && Math.cos(p.yaw - prev.yaw) > 0.99,
          );
          prev = p;
          if (distance(centre, p) > 50) continue;
          for (const along of [-2.56, 0, 2.56])
            for (const side of [-1.08, 1.08]) {
              const v = at(along, side, p);
              if (distance(centre, v) > 51) continue;
              assert.ok(
                ojedaPavement(v),
                JSON.stringify({ entry, exit, edge: e.edge, v }),
              );
              checks++;
            }
        }
      }
    }
  t.diagnostic(JSON.stringify({ checks }));
});
test("Domingo Rodríguez Ojeda · los peatones apoyan los pies en los dos extremos y esperan a que se despeje el paso", () => {
  const observer = { ...centre, yaw: 0, v: 0, index: 0 };
  for (const w of ojedaWalks) {
    const stage = new SchoolCrossings();
    const blocker = { ...w.axis, v: 0 };
    const progress = [];
    for (let j = 0; j < 1100; j++) {
      stage.tick(j / 30, observer, j < 480 ? [blocker] : [], []);
      const p = stage.walkers.find((p) => p.crossingNode === w.node);
      if (!p) continue;
      if (j < 480) assert.equal(p.progress, 0);
      const support = crossingGround(
        p,
        (x, z) => net.height(x, z),
        net.height(p.x, p.z),
      );
      assert.ok(support && Math.abs(support(0, 0) - p.elevation!) < 0.0001);
      progress.push(p.progress);
      if (p.progress === 1) break;
    }
    assert.equal(progress[0], 0);
    assert.equal(progress.at(-1), 1);
  }
});

import { Traffic } from "../core/traffic.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { onOjeda } from "../core/ojeda-lanes.ts";
test("Ojeda · cuatro entradas simultáneas con peatones y calzada mojada", (t) => {
  function driver(i: number, j: number, slot: number) {
    const edge = ojedaEntries[i],
      lane = ojedaRoute(net, edge, ojedaExits[j]);
    const t = 0;
    return {
      ...lane.edges[0].position(t),
      t,
      edge,
      lane,
      slot,
      next: 0,
      v: 3.3,
      indicator: 0,
      braking: false,
      target: 0.93,
      wait: 0,
      done: false,
    };
  }

  const observer = { ...centre, yaw: 0, v: 0, index: 0 };
  for (const wet of [false, true])
    for (const offset of [0, 1, 2, 3]) {
      const traffic = new Traffic(net, 0, 85, wet);
      const records = ojedaEntries.map((_, i) =>
        driver(i, (i + offset) % 4, [2, 4, 0, 7][i]),
      );
      traffic.agents.push(...records);
      let min = Infinity,
        sec = 0;
      const waiting = new Set<number>();
      for (let n = 0; n < 3600; n++) {
        sec = n / 30;
        traffic.school.tick(sec, observer, traffic.agents, []);
        traffic.tick(1 / 30, sec, observer);
        traffic.agents = traffic.agents.filter((a) => onOjeda(a.lane));
        for (const a of traffic.agents) {
          assert.ok(a.slot !== undefined);
          if (a.v < 0.05) waiting.add(a.slot);
          for (const b of traffic.agents)
            if (b.slot !== undefined && a.slot < b.slot)
              min = Math.min(
                min,
                hullDistance(
                  a,
                  cars[trafficModel(a.slot)],
                  b,
                  cars[trafficModel(b.slot)],
                ),
              );
        }
        if (!traffic.agents.length) break;
      }
      t.diagnostic(
        JSON.stringify({
          wet,
          offset,
          min,
          sec,
          wait: waiting.size,
          left: traffic.agents.map((a) => [a.edge, a.t, a.v]),
        }),
      );
      assert.ok(waiting.size > 0 && min > 1.2 && !traffic.agents.length);
    }
});
