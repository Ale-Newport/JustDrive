import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { valeriano, ringWays } from "../core/valeriano.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { destinations } from "../core/valeriano-orbit.ts";

const links = valerianoLinks(net);
for (const wet of [false, true])
  test(
    "La primera salida de cada brazo se protege aunque el GPS siga en el anillo " +
      (wet ? "con lluvia" : "en seco"),
    () => {
      const exits = new Set<number>();
      for (const [entry, arm] of links) {
        if (!arm.entry) continue;
        const start = net.choices(entry)[0];
        const exit = destinations(net, start)[0].exit;
        exits.add(exit);
        const link = links.get(exit)!;
        for (const front of [1, 6, 9, 16]) {
          const index = 10;
          const down = net.choices(exit)[0];
          const player = {
            ...(front < link.length
              ? link.position(front / link.length)
              : net.point(down, (front - link.length) / net.len(down), true)),
            index,
            v: 0,
          };
          const centre = bodyCenter(player, cars[index]);
          const tr = new Traffic(net, 0, 9, wet);
          tr.random = () => 0.125;
          const a: Traffic["agents"][number] = {
            ...arm.position(0),
            edge: entry,
            t: 0,
            v: Math.min(3, Math.sqrt(arm.hold * 2)),
            slot: 0,
            target: 0.89,
            done: false,
            braking: false,
            next: 0,
            indicator: 0,
            wait: 0,
          };
          tr.agents = [a];
          let gap = Infinity,
            left = false;
          for (let j = 0; j < 45 * 30; j++) {
            const before = a.v;
            const wait = j < 25 * 30;
            tr.tick(
              1 / 30,
              j / 30,
              wait ? player : { x: valeriano.x, z: valeriano.z, yaw: 0 },
              wait ? start : 0,
            );
            assert.ok(before - a.v < 5.001 / 30);
            if (wait) {
              gap = Math.min(
                gap,
                hullDistance(centre, cars[index], a, cars[trafficModel(0)]),
              );
              if (j === 25 * 30 - 1) {
                // A car stopped on the tangent can also make the approach yield.
                assert.ok(
                  gap >= 0.95 && (gap < 3 || (front === 1 && a.edge === entry)),
                  JSON.stringify({ gap, entry, front, wet }),
                );
                assert.ok(a.v < 0.05);
              }
            }
            if (a.edge !== entry && !ringWays.has(net.way(a.edge)[0])) {
              assert.ok(a.edge === exit || a.edge === down);
              const at =
                a.edge === exit
                  ? a.t * link.length
                  : link.length + a.t * net.len(down);
              if (at > front + 1) {
                assert.ok(!wait);
                left = true;
                break;
              }
            }
          }
          assert.ok(left);
        }
      }
      assert.equal(exits.size, 4);
    },
  );
