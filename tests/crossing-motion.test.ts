import test from "node:test";
import assert from "node:assert/strict";
import { at } from "../core/light-frame.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, bodyCenter, hullDistance } from "../core/contact.ts";
import { busBody } from "../core/bus-body.ts";
import { pilarWalks } from "../core/pilar.ts";
import { boulevards } from "../core/mall.ts";
import type { Walker } from "../core/crossing.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { streetGait } from "../apps/web/street-gait.ts";

test("Hoya y Siete Palmas · espera entre dos apoyos, reserva y reanudación ante coches y guaguas", () => {
  const footprint = { length: 0.58, width: 0.58 };
  let runs = 0,
    poses = 0,
    resting = 0,
    minGap = Infinity,
    maxPause = 0,
    immediate = 0;
  for (const [id, road] of [...pilarWalks, 0, 1, 2, 3].entries()) {
    const mall = typeof road === "number";
    const site = mall
      ? boulevards[2 * (road % 2)].crossings[
          road < 2 === (road % 2 === 0) ? 1 : 0
        ]
      : road.axis;
    const watch = at(24 + (mall ? 0 : road.u), 0, site);
    for (const leg of mall ? [0, 2] : [0])
      for (const side of [-1, 1])
        for (const role of ["player", "car", "bus"])
          for (const hz of [30, 60]) {
            const group = mall
              ? new AvenueCrossings("mall")
              : new SchoolCrossings();
            const index = (id + hz + leg) % cars.length,
              slot = id + leg;
            const spec =
              role === "bus"
                ? busBody
                : role === "car"
                  ? cars[trafficModel(slot)]
                  : cars[index];
            const hold = hz === 30 ? 0 : 2.1;
            const speed = hz === 30 ? 7 : 5.8;
            const arrival = 13 / speed;
            let base: Walker | undefined,
              start = 0,
              last = 0,
              legs = 0,
              paused = 0,
              restart = false,
              slowed = false,
              done = false,
              node = 0,
              look = 0;
            const label = JSON.stringify({ id, leg, side, role, hz });
            for (let n = 0; n < 65 * hz; n++) {
              const t = n / hz,
                elapsed = t - start;
              const waiting = elapsed >= arrival && elapsed < arrival + hold;
              const q =
                side *
                speed *
                (arrival -
                  elapsed +
                  Math.max(0, Math.min(hold, elapsed - arrival)));
              const obstacle = base && {
                ...at(2.62, q, base),
                yaw: base.yaw - (side * Math.PI) / 2,
                v: waiting ? 0 : speed,
                ...(role === "player"
                  ? { index }
                  : role === "car"
                    ? { slot }
                    : { bus: 0 }),
              };
              const player = obstacle && role === "player" ? obstacle : watch;
              const traffic = obstacle && role === "car" ? [obstacle] : [],
                buses = obstacle && role === "bus" ? [obstacle] : [];
              // Close the light only after the person has stepped off the kerb.
              group.tick(t, player, traffic, buses, () => !base);
              const person = group.walkers.find((p) =>
                mall ? p.style === 3 + road : p.crossingNode === road.node,
              );
              if (!person) continue;
              if (legs < leg) {
                if (person.progress === 1) legs++;
                continue;
              }
              if (!base && person.progress > 0.21) {
                base = person;
                start = t;
                last = person.progress;
                node = mall
                  ? boulevards
                      .flatMap((r) => r.crossings)
                      .filter((c) => group.requested.has(c.node))
                      .sort(
                        (a, b) =>
                          Math.hypot(person.x - a.x, person.z - a.z) -
                          Math.hypot(person.x - b.x, person.z - b.z),
                      )[0].node
                  : road.node;
                continue;
              }
              if (!base || !obstacle) continue;
              assert.ok(group.requested.has(node), label);
              assert.ok(
                person.progress >= last &&
                  person.progress - last < 1.32 / hz / person.leg!.length,
                label,
              );
              const body =
                role === "player"
                  ? bodyCenter(obstacle, cars[index])
                  : obstacle;
              const gap = hullDistance(person, footprint, body, spec);
              minGap = Math.min(minGap, gap);
              assert.ok(gap >= 0.48, label + " gap " + gap);
              const pace = person.leg!.pace!;
              if (!person.walking) {
                const g = streetGait(
                  person.distanceWalked!,
                  false,
                  1,
                  1,
                  undefined,
                  person.leg,
                );
                assert.equal(pace, 0);
                const stance = person.leg!.stance;
                const span = Math.abs(g.left.soleZ - g.right.soleZ);
                if (!stance) {
                  assert.ok(
                    !g.left.pitch && !g.right.pitch && span > 0.53,
                    label,
                  );
                } else if (stance.phase === 1) {
                  assert.ok(
                    !g.left.pitch &&
                      !g.right.pitch &&
                      span > 0.26 &&
                      span < 0.49,
                    label,
                  );
                  resting++;
                } else {
                  assert.ok(!g.left.pitch || !g.right.pitch, label);
                  assert.ok(span > 0.26 && span < 0.83, label);
                }
                if (paused) assert.equal(person.progress, last);
                else if (!slowed) {
                  // A narrow island may leave only the current double support.
                  // In that case the soles must already have been planted.
                  const before = streetGait(
                    base.distanceWalked!,
                    true,
                    1,
                    1,
                    undefined,
                    base.leg,
                  );
                  assert.ok(
                    !before.left.pitch &&
                      !before.right.pitch &&
                      base.progress === person.progress,
                    label,
                  );
                  immediate++;
                }
                look = Math.max(look, -side * person.leg!.gaze!);
                paused++;
                poses++;
              } else if (paused && !restart) {
                assert.ok(
                  pace > 0 && pace < 0.09 && elapsed > arrival + hold,
                  label,
                );
                restart = true;
              } else if (pace < 1 && !paused) slowed = true;
              last = person.progress;
              if (person.progress === 1) {
                done = true;
                break;
              }
            }
            assert.ok(
              done && restart && look > 0.32 && paused / hz > hold + 0.3,
              label +
                " " +
                JSON.stringify({ done, restart, slowed, look, paused }),
            );
            maxPause = Math.max(maxPause, paused / hz);
            runs++;
          }
  }
  assert.equal(runs, 228);
  assert.ok(immediate < 12);
  assert.ok(resting > 0);
  console.log({ runs, resting, poses, immediate, minGap, maxPause });
});
