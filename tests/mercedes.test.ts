import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { frame, at } from "../core/light-frame.ts";
import {
  estateGuide,
  estateTurns,
  onEstate,
  estateReserve,
} from "../core/mercedes-lanes.ts";
import { angle, distance } from "../core/network.ts";
import { plazaCars } from "../core/barranco.ts";

import { mercedesMarks, mercedesWalks } from "../core/mercedes.ts";
import { pilarContact, pilarPoint, nearPilar } from "../core/pilar.ts";
import { approach, venues } from "../core/venues.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { sackCurb } from "../core/parking.ts";
import type { Patch } from "../core/surface.ts";
import survey from "../core/mercedes.json";
import { skylineGeometry } from "../apps/web/skyline.ts";
import {
  flickParts,
  expandUpperBlock,
  upperResidence,
} from "../apps/web/hoya-alta.ts";
import { Batch } from "../apps/web/world.ts";

test("Reina Mercedes · tres pasos, dos barras oblicuas y las cuatro bandas de Profesor Reina", () => {
  assert.deepEqual(
    survey.flights.map((f) => f.stripes.map((s) => s.filter(Boolean).length)),
    [
      [10, 5, 6],
      [9, 4, 6],
      [9, 3, 5],
    ],
  );
  assert.deepEqual(
    survey.flights.map((f) => f.bars.filter(Boolean).length),
    [2, 2, 1],
  );
  assert.equal(mercedesMarks.filter((m) => m.yellow).length, 16);
  for (const [j, { a, b, width }] of mercedesMarks.slice(0, 27).entries()) {
    const p = pilarPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    assert.ok(nearPilar(p));
    const patch: Patch = { height: 0, material: "asphalt" };
    pilarContact(p, 0, patch);
    assert.equal(patch.material, "paint", String(j));
    assert.ok(width > 0.4 && width < 0.65);
    if (j < 23) continue;
    const near = net.nearest(p, 12);
    assert.equal(near.edge, 25534);
    const yaw = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;
    for (const spec of cars) {
      const c = at(-(1 - spec.staticFront) * spec.base, spec.track / 2, {
        ...p,
        yaw,
      });
      assert.equal(
        net.contactPlane(c, 25534, spec).patches?.[0].material,
        "paint",
      );
    }
  }
});

test("Reina Mercedes · las tres salidas respetan el sentido y dejan sitio para las doce carrocerías", () => {
  const starts = venues.filter((v) => v.name.includes("Reina Mercedes"));
  assert.equal(starts.length, 3);
  for (const [j, start] of starts.entries()) {
    const { edge, t } = approach(net, start.name)!;
    assert.equal(edge, [-224676, 188756, 25534][j]);
    const p = net.point(edge, t, true);
    const n = net.nearest(p, 12, false, edge);
    assert.equal(n.edge, Math.abs(edge));
    assert.equal(net.way(edge)[0], start.way);
    for (const [i] of cars.entries())
      assert.equal(sackCurb(vehicle(i, p), start.way), undefined);
  }
  for (const [edge, id] of [
    [-224676, 12055575429],
    [188757, 4281947784],
    [188761, 4281948292],
  ]) {
    const code = applies(net, edge);
    assert.equal(code?.[1], id);
    assert.equal(code?.[2], edge === 188761 ? "give_way" : "stop");
  }
  assert.equal(applies(net, 224676), undefined);
  assert.ok(net.choices(188755).includes(188756));
  assert.ok(net.choices(224993).includes(-224676));
});

test("Reina Mercedes · las tres cebras retienen y liberan el tráfico en los cuatro sentidos autorizados", (t) => {
  const observer = { ...pilarPoint(-307, 195), v: 0, index: 0 };
  let trials = 0,
    least = Infinity,
    min = Infinity,
    held = Infinity;
  for (const [k, e, next] of [
    [0, -224676, -224675],
    [0, 224674, 224675],
    [1, 188756, 188757],
    [2, 188754, 188755],
  ]) {
    const w = mercedesWalks[k];
    const entry =
      e === 188756 ? 188758 : next === 224675 || e === 188754 ? e : next;
    assert.equal(applies(net, entry)?.[1], w.node);
    for (const wet of [false, true])
      for (let slot = 0; slot < 8; slot++)
        for (const v of [3.2, 4.2, 5.1]) {
          const tr = new Traffic(net, 0, 527, wet);
          tr.school.tick(-4 - k * 4, observer, [], []);
          const a = {
            edge: e,
            t: 0.01,
            next,
            ...net.point(e, 0.01, true),
            v,
            slot,
            target: 0.91,
            indicator: 0,
            braking: false,
            wait: 0,
            done: false,
          };
          tr.agents.push(a);
          let frames = 0,
            clear = false,
            departed = false,
            stopped = false;
          for (let n = 0; n < 800; n++) {
            tr.school.tick(n / 30, observer, tr.agents, []);
            tr.tick(1 / 30, n / 30, observer);
            const person = tr.school.walkers.find(
              (p) => p.crossingNode === w.node,
            );
            const u = frame(a, w.axis).u;
            stopped ||= a.done && a.v < 0.07;
            if (person?.walking) {
              assert.ok(tr.school.reinaOccupied.has(w.node));
              const spec = cars[trafficModel(slot)];
              min = Math.min(
                min,
                hullDistance(a, spec, person, { length: 0.58, width: 0.58 }),
              );
              const theta = a.yaw - w.axis.yaw;
              least = Math.min(
                least,
                Math.abs(u) -
                  0.5 *
                    (spec.length * Math.abs(Math.cos(theta)) +
                      spec.width * Math.abs(Math.sin(theta))),
              );
              if (a.v < 0.07) frames++;
              clear ||= person.progress === 1;
            } else if (clear && a.v > 1 && Math.abs(u) < 2) {
              departed = true;
              break;
            }
          }
          if (e === -224676 || e === 188756)
            assert.ok(stopped, JSON.stringify({ wet, e, slot, v }));
          assert.ok(
            departed && frames > 20,
            JSON.stringify({ wet, e, slot, v, frames, departed }),
          );
          held = Math.min(held, frames / 30);
          trials++;
        }
  }
  t.diagnostic(JSON.stringify({ trials, least, min, held }));
  assert.ok(min > 2 && least > 2.65);
});

test("Reina Mercedes · las quince piezas tienen los mismos techos a pie de calle, en el horizonte y al calcular la luz", (t) => {
  const block = survey.block;
  const parts = flickParts(block, net);
  assert.deepEqual(
    parts.map((p) => p.floors).sort((a, b) => a - b),
    [...Array(12).fill(1), 12, 12, 13],
  );
  const tops: number[] = [];
  assert.ok(expandUpperBlock(block.source, net, (_, top) => tops.push(top)));
  assert.deepEqual(
    tops,
    parts.map((p) => p.top),
  );
  assert.ok(
    !expandUpperBlock(block.source.slice(0, -2), net, () => assert.fail()),
  );
  const mesh = skylineGeometry(net, [block.source], 0, 0);
  assert.equal(mesh.userData.buildings, 15);
  mesh.dispose();
  for (const near of [true, false]) {
    const b = new Batch();
    assert.ok(upperResidence(b, block.source, net, near));
    const count = b.xyz.length / 9;
    t.diagnostic(JSON.stringify({ near, count }));
    assert.ok(count > 400 && b.xyz.every(Number.isFinite));
  }
});

test("Reina Mercedes · los seis giros enlazan con el carril de salida sin saltos ni contactos", (t) => {
  const observer = { ...pilarPoint(-307, 135), v: 0, index: 0 };
  let trips = 0,
    step = 0,
    rotation = 0,
    gap = Infinity;
  for (const [k, [edge, next, after]] of estateTurns.entries()) {
    const guide = estateGuide(net, k);
    assert.ok(
      net.choices(edge).includes(next) && net.choices(next).includes(after),
    );
    assert.ok(distance(guide.position(0), net.point(edge, 0, true)) < 0.001);
    for (const wet of [false, true])
      for (let slot = 0; slot < 8; slot++) {
        const traffic = new Traffic(net, 0, 527, wet);
        const car: Traffic["agents"][number] = {
          edge,
          t: 0.001,
          next,
          ...net.point(edge, 0.001, true),
          v: 3.2,
          slot,
          target: 0.94,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
        };
        traffic.agents.push(car);
        const spec = cars[trafficModel(slot)];
        let signalled = false,
          passed = false;
        for (let j = 0; j < 800; j++) {
          const prev = { ...car };
          traffic.tick(1 / 30, j / 30, observer);
          const lane = traffic.agents[0].lane;
          step = Math.max(step, distance(prev, car));
          rotation = Math.max(rotation, Math.abs(angle(car.yaw - prev.yaw)));
          if (car.indicator) {
            assert.equal(car.indicator, guide.direction);
            signalled = true;
          }
          for (const p of plazaCars)
            if (distance(p, car) < 8)
              gap = Math.min(gap, hullDistance(car, spec, p, cars[p.index]));
          if (car.edge === after) {
            passed = true;
            break;
          }
          assert.ok(onEstate(lane) && lane.estate === k);
        }
        assert.ok(
          passed && signalled,
          JSON.stringify({ k, wet, slot, car, signalled }),
        );
        trips++;
      }
  }
  t.diagnostic(JSON.stringify({ trips, step, rotation, gap }));
  assert.ok(step < 0.17 && rotation < 0.08 && gap > 0.38);
});

test("Reina Mercedes · ceder antes del paso y dejar salir a quien ya está cruzando", () => {
  const road = net.point(25534, 1);
  const driver = (edge: number, t: number, v: number) => ({
    ...net.point(edge, t, true),
    edge,
    t,
    v,
    done: true,
  });
  const stop = driver(-224676, 1 - 3.93 / net.len(-224676), 0);
  const approach = { ...at(-30, 1.56, road), v: 6 };
  assert.ok(estateReserve(net, stop, [approach], 3.93) <= 3.11);
  assert.equal(
    estateReserve(net, stop, [{ ...approach, v: 0 }], 3.93),
    Infinity,
  );
  assert.ok(estateReserve(net, stop, [at(-7, 1.56, road)], 3.93) <= 3.11);
  const left = { ...driver(25534, 0.6, 3), lane: estateGuide(net, 0) };
  const opposite = driver(-25535, 0.5, 6);
  assert.ok(Number.isFinite(estateReserve(net, left, [opposite], 14)));
  assert.equal(estateReserve(net, left, [approach], 14), Infinity);
  const committed = driver(-224675, 0.3, 2);
  assert.ok(Number.isFinite(estateReserve(net, opposite, [committed], 8)));
  assert.equal(estateReserve(net, opposite, [stop], 8), Infinity);
});
