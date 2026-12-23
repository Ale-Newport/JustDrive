import test from "node:test";
import assert from "node:assert/strict";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { at } from "../core/light-frame.ts";
import { coachSight } from "../core/walk-motion.ts";
import { boulevards } from "../core/mall.ts";
import { riderSize } from "../core/cycling.ts";
import { busBody } from "../core/bus-body.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import type { Walker } from "../core/crossing.ts";
const footprint = { length: 0.58, width: 0.58 };
function trial(index: number) {
  const axis = boulevards[2 * (index % 2)];
  const row = axis.crossings[index < 2 === (index % 2 === 0) ? 1 : 0];
  const watch = at(24, 0, row);
  const group = new AvenueCrossings("mall");
  const person = () => group.walkers.find((p) => p.style === 3 + index);
  return { watch, group, person };
}
test("Felo · dos visuales sucesivas junto al morro y la zaga de dos guaguas", (t) => {
  let min = Infinity,
    completed = 0;
  for (let road = 0; road < 4; road++)
    for (const order of [-1, 1])
      for (const side of [-1, 1])
        for (const hz of [30, 60]) {
          const { watch, group, person } = trial(road);
          let base: Walker | undefined;
          const pauses = new Set<number>();
          let checks = 0,
            last = -1,
            rest = 0;
          for (let i = 0; i < 60 * hz; i++) {
            const buses = base
              ? [0, 1].map((k) => ({
                  ...at(2.55 + k * 3.65, order * (k ? 1 : -1) * 8.6, base!),
                  yaw: base!.yaw + (side * Math.PI) / 2,
                  bus: k,
                  v: 0,
                }))
              : [];
            group.tick(
              i / hz,
              watch,
              [],
              order > 0 ? buses : buses.slice().reverse(),
              () => true,
            );
            const p = person();
            if (!p) continue;
            if (!base && p.progress > 0.08) {
              base = p;
              continue;
            }
            if (!base) continue;
            for (const bus of buses) {
              if (coachSight(p, bus) || coachSight(p, bus, true))
                checks |= 1 << bus.bus;
              min = Math.min(min, hullDistance(p, footprint, bus, busBody));
            }
            if (p.progress === 1) {
              completed++;
              break;
            }
            if (p.walking) continue;
            assert.ok(group.requested.size > 0);
            const which = Number(p.progress > 0.5);
            assert.ok(which >= last);
            last = which;
            const bus = buses[which];
            assert.ok(!coachSight(p, bus) && !coachSight(p, bus, true));
            assert.ok(
              p.leg!.gaze! * order * (which ? -1 : 1) > 0.88,
              JSON.stringify({ order, side, which, gaze: p.leg!.gaze }),
            );
            rest += 1 / hz;
            pauses.add(which);
          }
          assert.equal(pauses.size, 2);
          assert.equal(checks, 3);
          assert.ok(rest > 1.18 && rest < 1.6);
        }
  t.diagnostic(JSON.stringify({ min, completed }));
  assert.equal(completed, 32);
  assert.ok(min > 2.9);
});
test("Felo · bicicleta en el refugio y turismo en curva cuando el peatón reanuda el paso", (t) => {
  let minBike = Infinity,
    minTurn = Infinity,
    completed = 0,
    stops = 0;
  for (let road = 0; road < 4; road++)
    for (const side of [-1, 1])
      for (const hz of [30, 60])
        for (const spin of [-0.46, 0.46]) {
          const { watch, group, person } = trial(road);
          let island = false,
            base: Walker | undefined,
            start = 0,
            restart: number | undefined,
            held = false,
            second = false;
          for (let i = 0; i < 65 * hz; i++) {
            const time = i / hz;
            const bike = base && {
              ...at(2.62, side * (8 - 4.1 * (time - start)), base),
              yaw: base.yaw - (side * Math.PI) / 2,
              v: 4.1,
            };
            const tau = restart === undefined ? -1 : time - restart - 0.18;
            const v = 3.45;
            const turn = Math.min(1.8, tau) - 1.5;
            const phi = spin * turn;
            const arc = base && {
              ...at(3.55, 0, base),
              yaw: base.yaw + (side * Math.PI) / 2,
            };
            const position = arc && {
              ...at(
                (v * Math.sin(phi)) / spin,
                (v * (1 - Math.cos(phi))) / spin,
                arc,
              ),
              yaw: arc.yaw + phi,
            };
            const car = position &&
              tau >= 0 && {
                ...at(v * Math.max(0, tau - 1.8), 0, position),
                v,
                slot: 1,
                spin: tau < 1.8 ? spin : 0,
              };
            group.tick(
              time,
              watch,
              car ? [car] : [],
              [],
              () => true,
              bike ? [bike] : [],
            );
            const p = person();
            if (!p) continue;
            if (!island) {
              if (p.progress === 1) island = true;
              continue;
            }
            if (!base && p.progress > 0.125) {
              base = p;
              start = time;
              continue;
            }
            if (!bike) continue;
            minBike = Math.min(
              minBike,
              hullDistance(p, footprint, bike, riderSize),
            );
            if (car)
              minTurn = Math.min(
                minTurn,
                hullDistance(p, footprint, car, cars[trafficModel(1)]),
              );
            if (p.progress === 1) {
              completed++;
              break;
            }
            if (!p.walking && restart === undefined) held = true;
            if (held && p.walking) restart ??= time;
            if (car && !p.walking) second = true;
          }
          if (held && second) stops++;
        }
  t.diagnostic(JSON.stringify({ completed, stops, minBike, minTurn }));
  assert.equal(completed, 32);
  assert.equal(stops, 32);
  assert.ok(minBike > 0.48 && minTurn > 0.48);
});
