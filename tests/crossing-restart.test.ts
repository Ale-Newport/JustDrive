import test from "node:test";
import assert from "node:assert/strict";
import { coachSight } from "../core/walk-motion.ts";
import { frame, at } from "../core/light-frame.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullDistance } from "../core/contact.ts";
import { busBody } from "../core/bus-body.ts";
import { pilarWalks } from "../core/pilar.ts";
import { boulevards } from "../core/mall.ts";
import type { Walker } from "../core/crossing.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { streetGait } from "../apps/web/street-gait.ts";

const footprint = { length: 0.58, width: 0.58 };
test("Hoya y Felo · otra llegada al reanudar, marcha atrás y tránsito sobre el refugio", () => {
  let checked = 0,
    runs = 0,
    gap = Infinity,
    minimum = Infinity,
    changes = 0,
    median = 0,
    drift = 0;
  for (const road of [...pilarWalks, 0, 1, 2, 3]) {
    const mall = typeof road === "number";
    const site = mall
      ? boulevards[2 * (road % 2)].crossings[
          road < 2 === (road % 2 === 0) ? 1 : 0
        ]
      : road.axis;
    const watch = at(24 + (mall ? 0 : road.u), 0, site);
    for (const leg of mall ? [0, 1, 2] : [0])
      for (const side of [-1, 1])
        for (const delay of [0.03, 0.26, 0.56])
          for (const hz of [30, 60]) {
            const group = mall
              ? new AvenueCrossings("mall")
              : new SchoolCrossings();
            const island = leg === 1;
            const label = JSON.stringify({
              site: mall ? road : road.node,
              leg,
              side,
              delay,
              hz,
            });
            let start = 0,
              base: Walker | undefined,
              legs = 0,
              restart: number | undefined,
              first = 0,
              second = 0,
              done = false,
              previous = 0;
            let lastFeet: { x: number; y: number; z: number; down: boolean }[] =
              [];
            for (let n = 0; n < 73 * hz; n++) {
              const t = n / hz,
                elapsed = t - start;
              const crossing = base && {
                ...at(2.62, side * (13 - 7 * elapsed), base),
                yaw: base.yaw - (side * Math.PI) / 2,
                v: 7,
              };
              // A late driver can change direction. First decelerate to zero,
              // then reverse across the same strip at parking speed.
              const tau = restart === undefined ? -1 : t - restart - delay;
              const approach = Math.min(1.25, Math.max(0, tau));
              const depart = Math.max(0, tau - 1.25);
              const q =
                hz === 30
                  ? 6.3 - 3.4 * tau
                  : 1.7 -
                    2.5 * approach +
                    approach ** 2 +
                    Math.min(1.3, depart) ** 2 +
                    2.6 * Math.max(0, depart - 1.3);
              const v =
                hz === 30
                  ? 3.4
                  : 2.5 - 2 * approach - 2 * Math.min(1.3, depart);
              const other = base &&
                tau >= 0 && {
                  ...at(2.94, -side * q, base),
                  yaw: base.yaw + (side * Math.PI) / 2,
                  v,
                  slot: 1,
                };
              const firstBus = !island && side === 1;
              const buses =
                crossing && firstBus ? [{ ...crossing, bus: 0 }] : [];
              const traffic =
                crossing && !firstBus ? [{ ...crossing, slot: 0 }] : [];
              if (other) traffic.push(other);
              group.tick(t, watch, traffic, buses, () => !base);
              const p = group.walkers.find((p) =>
                mall ? p.style === 3 + road : p.crossingNode === road.node,
              );
              if (!p) continue;
              if (legs < leg) {
                if (p.progress === 1) legs++;
                continue;
              }
              if (!base && p.progress > 0.165) {
                base = p;
                start = t;
                previous = p.progress;
                continue;
              }
              if (!base || !crossing) continue;
              assert.ok(
                p.progress >= previous &&
                  (p.progress - previous) * p.leg!.length < 1.32 / hz,
                label,
              );
              previous = p.progress;
              if (p.leg?.check) checked++;
              const feet = streetGait(
                p.distanceWalked!,
                p.walking,
                1,
                1,
                (u, q) => (u + p.leg!.distance) * 0.06 + q * 0.035,
                p.leg,
              );
              const c = Math.cos(feet.turn),
                s = Math.sin(feet.turn);
              const now = [feet.left, feet.right].map((f) => ({
                x: p.leg!.distance - f.soleZ * c - f.soleX * s,
                y: f.soleY,
                z: f.soleX * c - f.soleZ * s,
                down: Math.abs(f.soleY - f.surface - 0.023) < 1e-8,
              }));
              for (const [k, f] of now.entries()) {
                const a = lastFeet[k];
                if (a?.down && f.down)
                  drift = Math.max(
                    drift,
                    Math.hypot(f.x - a.x, f.y - a.y, f.z - a.z),
                  );
              }
              lastFeet = now;
              const clearance = hullDistance(
                p,
                footprint,
                crossing,
                firstBus ? busBody : cars[trafficModel(0)],
              );
              gap = Math.min(gap, clearance);
              if (other)
                minimum = Math.min(
                  minimum,
                  hullDistance(p, footprint, other, cars[trafficModel(1)]),
                );
              if (!p.walking) {
                if (restart === undefined) first++;
                else if (other) second++;
              } else if (first && restart === undefined) restart = t;
              if (p.progress === 1) {
                done = true;
                break;
              }
            }
            assert.ok(
              done && first > 0 && second > 0,
              label + " " + JSON.stringify({ first, second, restart, done }),
            );
            runs++;
            if (hz === 60) changes++;
            if (island) median++;
          }
  }
  console.log({ runs, changes, median, gap, minimum, drift, checked });
  assert.ok(checked > 0);
  assert.equal(runs, 276);
  assert.ok(gap >= 0.48 && minimum >= 0.48);
  assert.ok(drift < 1e-6);
});

test("Siete Palmas · la guagua que cede el paso oculta el carril contiguo", () => {
  for (const [k, axis] of boulevards.entries())
    for (const row of axis.crossings) {
      const sim = new AvenueCrossings("mall"),
        watch = at(24, 0, row);
      const station = frame(row, axis).u;
      // Share the first commercial crossing's local frame in either direction.
      for (const side of [-1, 1]) {
        const coach = {
          ...at(station - 8.6, side * 2.06, axis),
          v: 0,
          bus: -1,
        };
        const p = {
          ...at(8.6, side * 1.1, coach),
          yaw: axis.yaw - (side * Math.PI) / 2,
        };
        const sight = coachSight(p, coach)!;
        assert.ok(sight.distance > 1.5 && sight.distance < 2.2);
        assert.ok(coachSight(at(sight.distance - 0.03, 0, p), coach));
        assert.ok(!coachSight(at(sight.distance + 0.03, 0, p), coach));
        assert.ok(!coachSight(p, { ...coach, v: 5 }));
        assert.ok(!coachSight(p, { ...coach, yaw: coach.yaw + Math.PI }));
      }
      if (k || row !== axis.crossings[1]) continue;
      const bus = { ...at(station - 8.6, 2.06, axis), bus: -1, v: 0 };
      let hidden = false,
        held = 0,
        cleared = false,
        after = false;
      for (let n = 0; n < 460; n++) {
        sim.tick(n / 30, watch, [], [bus], () => true);
        const person = sim.walkers.find((p) => p.style === 3);
        if (!person) continue;
        hidden ||= !!coachSight(person, bus);
        if (person.progress > 0 && !person.walking) {
          assert.ok(hidden && sim.requested.has(row.node) && !after);
          assert.ok(!coachSight(person, bus));
          assert.ok(Math.abs(person.leg!.gaze!) > 0.9);
          held++;
        }
        if (held && person.walking) after = true;
        if (person.progress === 1) {
          cleared = true;
          break;
        }
      }
      assert.ok(cleared && held >= 19 && held < 40 && after);
    }
});
