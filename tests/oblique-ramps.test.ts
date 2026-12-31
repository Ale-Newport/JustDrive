import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { parkingRamps } from "../core/guillermo-parking.ts";
import { sackCurb } from "../core/parking.ts";
import { at } from "../core/light-frame.ts";
import {
  vehicle,
  drivingSpec,
  cars,
  advance,
  gearRPM,
  shift,
  step,
} from "../core/vehicle.ts";

test("Rebajes · al soltar el freno en punto muerto cuenta la carga de la rueda que pisa la rampa", (t) => {
  // Straddle the passive hold threshold of 0.13 m/s². Splitting the
  // axle in half would hold both cars despite the extra downhill force.
  let heavierMin = Infinity,
    lighterMax = 0;
  for (const [index] of cars.entries())
    for (const id of [5, 6])
      for (const j of [0, 1, 2, 3]) {
        const car = vehicle(index, { x: 10, z: 0, yaw: 0 }, id),
          spec = drivingSpec(car);
        car.gear = 0;
        car.park = false;
        car.selected = true;
        const slope =
          0.1299 /
          (9.81 * 0.5 * (j < 2 ? spec.staticFront : 1 - spec.staticFront));
        const patches = car.tyres.map((_, k) => ({
          material: "asphalt" as const,
          height: 0,
          grade: k === j ? slope : 0,
        }));
        const heavier = id - 5 === j % 2;
        advance(
          car,
          { gas: 0, steer: 0, clutch: 1, brake: 0, hand: false },
          { grade: 0, bank: 0, twist: 0, patches },
        );
        const downhill = (car.tyres[j].load * slope) / spec.mass;
        if (heavier) {
          heavierMin = Math.min(heavierMin, downhill);
          assert.ok(downhill > 0.13 && car.v < 0);
        } else {
          lighterMax = Math.max(lighterMax, downhill);
          assert.ok(downhill < 0.13);
          assert.equal(car.v, 0);
        }
      }
  t.diagnostic(JSON.stringify({ heavierMin, lighterMax }));
});
test("Guillermo · frenada oblicua en los dos rebajes con pasajero a ambos lados, en seco y con 3 mm de agua", (t) => {
  let runs = 0,
    gapMin = Infinity,
    gapMax = 0,
    earliest = Infinity,
    latest = 0,
    load = Infinity,
    high = 0,
    leastShare = 1;
  for (const [index, s] of cars.entries())
    for (const r of parkingRamps)
      for (const angle of [-0.19, 0.19])
        for (const id of [5, 6])
          for (const wet of [false, true]) {
            const yaw = r.centre.yaw + (r.side * Math.PI) / 2 + angle;
            const start = at(0, r.side * (r.lip() - 0.58), r.centre);
            const car = vehicle(
              index,
              at(-(1 - s.staticFront) * s.base, 0, { ...start, yaw }),
              id,
            );
            const spec = drivingSpec(car),
              edge = r.walk.axis.edge,
              way = net.way(edge)[0];
            car.v = 1.9;
            car.gear = 1;
            car.rpm = gearRPM(car, 1);
            for (const tyre of car.tyres) tyre.omega = car.v / spec.wheel;
            const first = [-1, -1];
            let stop = -1,
              after = 0;
            const frames = Math.round(1.5 / step);
            for (let i = 0; i < frames; i++) {
              const plane = net.contactPlane(car, edge, spec);
              assert.equal(sackCurb(car, way), undefined);
              for (const [j, p] of plane.patches!.entries()) {
                const share = p.pavingShare ?? 0;
                if (j < 2) {
                  if (first[j] < 0 && share > 0.5) first[j] = i;
                  if (i === frames - 1)
                    leastShare = Math.min(leastShare, share);
                } else assert.equal(share, 0);
              }
              advance(
                car,
                {
                  gas: 0,
                  brake: i >= 53 ? 0.56 : 0,
                  steer: 0,
                  clutch: 1,
                  hand: false,
                },
                plane,
                wet,
                false,
                false,
                undefined,
                wet ? 3 : 0,
              );
              for (const tyre of car.tyres) {
                load = Math.min(load, tyre.load);
                high = Math.max(high, tyre.load);
              }
              if (car.v === 0 && stop < 0) {
                stop = i;
                after = car.dist;
              }
              if (stop >= 0) {
                assert.equal(car.dist, after);
                assert.equal(car.v, 0);
              }
            }
            assert.ok(
              first[0] >= 0 && first[1] >= 0 && Math.max(...first) < stop,
            );
            const gap = first[0] - first[1];
            assert.ok(gap * angle < 0);
            gapMin = Math.min(gapMin, Math.abs(gap));
            gapMax = Math.max(gapMax, Math.abs(gap));
            earliest = Math.min(earliest, stop);
            latest = Math.max(latest, stop);
            runs++;
          }
  assert.equal(runs, 192);
  assert.ok(load > 0 && high < 11000 && leastShare > 0.6);
  assert.ok(earliest > 53 && latest < 150);
  t.diagnostic(
    JSON.stringify({
      runs,
      gapMin,
      gapMax,
      earliest,
      latest,
      load,
      high,
      leastShare,
    }),
  );
});

test("Guillermo · bajada en marcha atrás, parada y retención tras abandonar los dos rebajes", (t) => {
  const summaries = [];
  for (const [limit, hillAssist, zeroGrade] of [
    [0.24, false, false],
    [0.52, false, false],
    [0.24, true, false],
    [0.52, true, false],
    [0.24, false, true],
  ] as const) {
    const incomplete = new Map<number, number>();
    let held = 0,
      longest = 0;
    let attempts = 0,
      stopped = 0,
      reachedTarget = 0,
      opposite = 0,
      peak = 0,
      earliest = Infinity,
      latest = 0,
      minGap = Infinity,
      maxGap = 0,
      forward = 0,
      minForce = Infinity,
      maxForce = 0;
    for (const [index, s] of cars.entries())
      for (const r of parkingRamps)
        for (const angle of [-0.19, 0.19])
          for (const id of [5, 6])
            for (const wet of [false, true]) {
              const yaw = r.centre.yaw + (r.side * Math.PI) / 2 + angle;
              const start = at(0, r.side * (r.lip() + 0.66), r.centre);
              const car = vehicle(
                index,
                at(-(1 - s.staticFront) * s.base, 0, { ...start, yaw }),
                id,
              );
              const spec = drivingSpec(car),
                edge = r.walk.axis.edge,
                way = net.way(edge)[0];
              assert.ok(shift(car, -1, 1, true));
              car.pressure = 0.6;
              const first = [-1, -1];
              let wasStopped = false,
                braking = false,
                wrong = 0,
                reverse = 0,
                heldSteps = 0;
              for (let i = 0; i < 4.5 / step; i++) {
                const plane = net.contactPlane(car, edge, spec);
                // Counterfactual control only. Keep the four local ramps,
                // bank and loads, cancelling the road's longitudinal grade.
                if (zeroGrade) plane.grade = 0;
                assert.equal(sackCurb(car, way), undefined);
                for (const [j, p] of plane.patches!.entries()) {
                  const share = p.pavingShare ?? 0;
                  if (j >= 2) assert.equal(share, 0);
                  else {
                    if (!i) assert.equal(share, 1);
                    if (first[j] < 0 && share < 0.5) first[j] = i;
                    if (wasStopped) {
                      assert.equal(share, 0);
                      assert.equal(p.rise ?? 0, 0);
                    }
                  }
                }
                // Distance is unsigned. Use actual reverse travel for the brake
                // trigger, without counting any forward roll twice.
                if (reverse > 1.16) braking = true;
                const brake = i < 0.5 / step || braking;
                const gas = brake
                  ? 0
                  : Math.min(limit, Math.max(0, (1.24 + car.v) * 0.59));
                advance(
                  car,
                  {
                    gas,
                    hillAssist,
                    brake: brake ? 0.6 : 0,
                    steer: 0,
                    clutch: 1,
                    hand: false,
                  },
                  plane,
                  wet,
                  true,
                  false,
                  undefined,
                  wet ? 3 : 0,
                );
                if (i < 0.5 / step || wasStopped)
                  assert.ok(car.v === 0 && car.side === 0 && car.spin === 0);
                if (car.hillHolding) heldSteps++;
                reverse -= car.v * step;
                wrong += Math.max(0, car.v) * step;
                peak = Math.max(peak, -car.v);
                for (const tyre of car.tyres) {
                  minForce = Math.min(minForce, tyre.load);
                  maxForce = Math.max(maxForce, tyre.load);
                }
                if (braking && car.v === 0 && !wasStopped) {
                  wasStopped = true;
                  stopped++;
                  earliest = Math.min(earliest, i);
                  latest = Math.max(latest, i);
                  assert.ok(first[0] >= 0 && first[1] >= 0);
                  const gap = first[0] - first[1];
                  assert.ok(gap * angle > 0);
                  minGap = Math.min(minGap, Math.abs(gap));
                  maxGap = Math.max(maxGap, Math.abs(gap));
                }
              }
              if (heldSteps) held++;
              longest = Math.max(longest, heldSteps);
              if (!braking)
                incomplete.set(edge, (incomplete.get(edge) ?? 0) + 1);
              if (wrong > 0) opposite++;
              forward = Math.max(forward, wrong);
              if (braking) reachedTarget++;
              if (limit === 0.52) assert.ok(wasStopped);
              attempts++;
            }
    assert.equal(attempts, 192);
    assert.ok(minForce > 0 && maxForce < 11000);
    if (!hillAssist) assert.equal(held, 0);
    else assert.ok(held > 0 && longest <= 1.5 / step);
    if (zeroGrade) assert.equal(stopped, attempts);
    if (limit === 0.52) {
      if (hillAssist) assert.equal(opposite, 0);
      assert.ok(peak < 2 && latest < 4 / step && forward < 0.003);
    }
    summaries.push({
      limit,
      hillAssist,
      zeroGrade,
      held,
      longest,
      incomplete: [...incomplete],
      attempts,
      reachedTarget,
      stopped,
      opposite,
      forward,
      peak,
      earliest,
      latest,
      minGap,
      maxGap,
      minForce,
      maxForce,
    });
  }
  t.diagnostic(JSON.stringify(summaries));
});
