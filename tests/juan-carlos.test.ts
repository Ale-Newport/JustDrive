import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/juan-carlos.json";
import { at, frame } from "../core/light-frame.ts";
import {
  juanBand,
  juanPoint,
  juanRoads,
  juanWalk,
} from "../core/juan-carlos.ts";
import { distance, width } from "../core/network.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { patchGrip } from "../core/surface.ts";
import { approach, venues } from "../core/venues.ts";
import { busPaths, busBody, Bus } from "../core/transit.ts";
import { walker, pedestrianPhase, signalPhase } from "../core/traffic.ts";
import { stopEdge } from "../core/lights.ts";
import { crossingGround } from "../apps/web/street-gait.ts";

test("Juan Carlos I · costuras con Gregorio y la avenida, dos puntos de partida y tres vuelos", () => {
  const starts = venues
    .filter((v) => v.name.startsWith("Juan Carlos I ·"))
    .map((v) => approach(net, v.name)!);
  assert.deepEqual(
    starts.map((s) => s.edge),
    [19387, 100014],
  );
  for (const [j, road] of juanRoads.entries()) {
    const start = starts[j];
    for (const i of cars.keys())
      assert.ok(
        !sackCurb(vehicle(i, net.point(start.edge, start.t, true)), road.way),
      );
    const links = j
      ? [
          [100012, 10],
          [100015, 94],
        ]
      : [
          [19387, 24],
          [19390, net.len(19390) - 9],
        ];
    for (const [k, [edge, d]] of links.entries()) {
      const origin = net.point(edge, d / net.len(edge));
      const u = k ? road.to : road.from;
      const { mid, half } = juanBand(road, u);
      for (const side of [-1, 1]) {
        const p = juanPoint(road, u, mid + side * half);
        assert.ok(
          distance(p, at(0, (width(net.way(edge)) * side) / 2, origin)) < 0.001,
        );
      }
    }
    assert.equal(net.controls.get(net.to(road.edge))![1], road.node);
    const c = survey.current[j];
    assert.equal(c.stripes.length, 10);
    assert.deepEqual(
      c.dividers.map((d) => d.marks.length),
      j ? [16, 20] : [17, 18],
    );
    for (const [i, flight] of survey.prior.entries()) {
      assert.equal(flight[j].stripes.length, i && j ? 9 : 10);
      assert.ok(Math.abs(flight[j].bar[0] - c.bar[0]) < 0.25);
      assert.ok(Math.abs(flight[j].zebra[0] - c.zebra[0]) < 0.25);
    }
    assert.equal(stopEdge(undefined, road.edge), road.setback);
  }
});

test("Juan Carlos I · apoyo de los doce coches por los seis carriles en pendiente", (t) => {
  for (const road of juanRoads) {
    let grade = 0,
      bank = 0,
      twist = 0,
      checks = 0;
    for (let u = road.from + 2; u <= road.to - 2; u += 0.25)
      for (const q of [-3.6, 0, 3.6]) {
        const p = at(u, q, road.axis);
        const edge = net.nearest(p, 13).edge;
        for (const spec of cars) {
          const support = net.contactPlane(p, edge, spec);
          assert.equal(support.patches?.length, 4);
          checks++;
          grade = Math.max(grade, Math.abs(support.grade));
          bank = Math.max(bank, Math.abs(support.bank));
          twist = Math.max(twist, Math.abs(support.twist));
        }
      }
    t.diagnostic(JSON.stringify({ ref: road.ref, checks, grade, bank, twist }));
    assert.ok(grade < 0.072 && bank < 0.017 && twist < 0.0045);
  }
});

test("Juan Carlos I · las cuatro huellas distinguen pintura, asfalto y rebajes", (t) => {
  let paint = 0,
    ramps = 0,
    min = 1;
  for (const road of juanRoads)
    for (const [i, s] of cars.entries())
      for (let j = 0; j < 4; j++) {
        const wheel = (p: ReturnType<typeof at>) => {
          const car = vehicle(
            i,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              (j % 2 ? -0.5 : 0.5) * s.track,
              p,
            ),
          );
          return net.contactPlane(car, road.edge, s).patches![j];
        };
        for (const { a, b } of road.marks) {
          const p = juanPoint(road, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          const patch = wheel({
            ...p,
            yaw: p.yaw + Math.atan2(b[1] - a[1], b[0] - a[0]),
          });
          const share = patch.paintShare ?? 0;
          assert.ok(
            share > 0.44 &&
              patchGrip(patch, true) <
                patchGrip({ material: "asphalt", height: 0 }, true),
            JSON.stringify({ i, j, a, b, patch }),
          );
          min = Math.min(min, share);
          paint++;
        }
        const { mid, half } = juanBand(road, road.mid);
        for (const sign of [-1, 1]) {
          let last = -1;
          for (let k = -5; k <= 5; k++) {
            const p = at(road.mid, mid + sign * (half + 0.03 * k), road.axis);
            const patch = wheel({ ...p, yaw: p.yaw + (sign * Math.PI) / 2 });
            const share = patch.pavingShare ?? 0;
            assert.ok(share >= last && patch.rise! > 0 && patch.rise! < 0.04);
            last = share;
            ramps++;
          }
          assert.ok(last > 0.95);
        }
      }
  t.diagnostic(JSON.stringify({ paint, ramps, min }));
});

test("Juan Carlos I · un peatón cruza a 1,35 m/s solo con el tráfico detenido y apoya ambos pies", () => {
  for (const r of juanRoads) {
    let count = 0,
      last;
    const { span, mid } = juanWalk(r);
    for (let step = 0; step < 6000; step++) {
      const time = step / 100;
      const p = walker(net, r.edge, time);
      if (!p) {
        last = undefined;
        continue;
      }
      assert.equal(signalPhase(net, r.edge, time), "red");
      assert.equal(pedestrianPhase(net, r.edge, time), "green");
      const local = frame(p, r.axis);
      assert.ok(
        Math.abs(local.u - r.mid) < 0.0001 &&
          Math.abs(local.q - mid) < span / 2 + 0.0001,
      );
      if (last) assert.ok(Math.abs(distance(last, p) * 100 - 1.35) < 0.0001);
      last = p;
      assert.ok("elevation" in p && p.elevation !== undefined);
      const support = crossingGround(
        { ...p, walking: true, progress: 0.5 },
        (x, z) => net.height(x, z),
        net.height(p.x, p.z) + p.elevation,
      )!;
      assert.ok(
        Math.abs(support(0, 0)) < 0.0001 && Math.abs(support(0.15, 0.1)) < 0.04,
      );
      count++;
    }
    assert.ok(count > 975 && count < 1100, String(count));
  }
});

const remote = { x: 0, z: 0, yaw: 0, v: 0, index: 0 };
test("La 35 se acerca al bordillo de las dos paradas, espera antes de la pintura y reanuda la marcha", (t) => {
  const paths = busPaths(net);
  let clearance = Infinity,
    peak = 0,
    cases = 0;
  for (const road of juanRoads) {
    const path = paths.find((p) => p.stops.some((s) => s.ref === road.ref))!;
    const stop = path.stops.find((s) => s.ref === road.ref)!;
    const busPose = path.at(stop.station);
    for (const d of [4.1, -0.8, 5.2, -5.2]) {
      const { u, q } = frame(at(d, busBody.width / 2, busPose), road.axis);
      const { mid, half } = juanBand(road, u);
      const gap = mid + half - q;
      assert.ok(gap > 0.31 && gap < 0.36);
      if (d === 4.1)
        assert.ok(Math.abs(u - frame(road.pole, road.axis).u) < 0.26);
    }
    const c = path.crossings.find((c) => c.edge === road.edge)!;
    const line = survey.current[road.ref - 403].bar[0];
    for (const hz of [30, 60])
      for (const wet of [false, true])
        for (const queue of [false, true]) {
          const bus = new Bus(path, c.station - 38, 6);
          const blocker = { ...path.at(c.station + 10), index: 3, v: 0 };
          let held = 0;
          for (let n = 0; n < 40 * hz; n++) {
            const red = n < 16 * hz;
            const v = bus.actor.v;
            bus.tick(
              1 / hz,
              net,
              queue && red ? blocker : remote,
              road.edge,
              [],
              [],
              (e) => !queue && red && e === road.edge,
              wet,
            );
            const a = bus.actor;
            peak = Math.max(peak, (v - a.v) * hz);
            if (red) {
              for (const side of [-1, 1]) {
                const tip = at(
                  busBody.length / 2,
                  (side * busBody.width) / 2,
                  a,
                );
                clearance = Math.min(clearance, line - frame(tip, road.axis).u);
              }
              if (a.v < 0.05 && a.braking) held++;
            } else if (a.travel > c.station + 14) break;
          }
          assert.ok(
            held > hz * 3 &&
              bus.actor.travel > c.station + 14 &&
              clearance > 0.08,
            JSON.stringify({ hz, wet, queue, clearance, held, peak }),
          );
          cases++;
        }
  }
  t.diagnostic(JSON.stringify({ cases, clearance, peak }));
});
test("La 35 anuncia la salida a la derecha y no señala un giro a la izquierda durante el anillo", () => {
  for (const path of busPaths(net)) {
    const g = path.gregorio!;
    const bus = new Bus(path, g.start - 7, 4);
    let before = 0,
      after = 0;
    for (let k = 0; k < 60 * 90 && bus.actor.travel < g.exit; k++) {
      const a = bus.actor,
        d = a.travel;
      bus.tick(1 / 60, net, remote, 0, [], [], () => false, false);
      if (d < g.start) continue;
      if (d < g.indication) {
        assert.equal(a.indicator, 0);
        before++;
      } else {
        assert.equal(a.indicator, 1);
        after++;
      }
    }
    assert.ok(before > 10 && after > 60 && bus.actor.travel >= g.exit);
  }
});
