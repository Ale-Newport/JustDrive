import test from "node:test";
import assert from "node:assert/strict";
import { cars } from "../core/vehicle.ts";
import { bayCars, bayKerbs } from "../core/guillermo-parking.ts";
import { pilarPoint } from "../core/pilar.ts";
import { vehicle } from "../core/vehicle.ts";
import { at } from "../core/light-frame.ts";
import { hullDistance } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { net } from "../tests/network-fixture.ts";
import { departure, origin } from "./guillermo-turn.mjs";

test("Guillermo · el arranque anterior pisa el nuevo separador y la aproximación corregida libra el bordillo y los coches", (t) => {
  const old = { ...at(17.1, 8.85, origin), yaw: origin.yaw - 1.58 };
  const rims = bayKerbs
    .flatMap((loop) =>
      loop.slice(1).map((b, j) => {
        const a = loop[j],
          dx = b[0] - a[0],
          dz = b[1] - a[1];
        return {
          ...pilarPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
          yaw: Math.atan2(dz, dx),
          length: Math.hypot(dx, dz),
          width: 0.01,
        };
      }),
    )
    .filter((p) => Math.hypot(p.x - old.x, p.z - old.z) < 7);
  let clearance = Infinity;
  for (const [i, spec] of cars.entries()) {
    assert.ok(sackCurb(vehicle(i, old), net.way(224648)[0]));
    for (const right of [false, true])
      for (const wet of [false, true]) {
        for (const [, u, q, yaw] of departure(i, wet, right, true).trace) {
          if (q < 2.8) break;
          const p = { ...at(u, q, origin), yaw: origin.yaw + yaw };
          for (const rim of rims)
            clearance = Math.min(clearance, hullDistance(p, spec, rim, rim));
          for (const car of bayCars)
            clearance = Math.min(
              clearance,
              hullDistance(p, spec, car, cars[car.index]),
            );
        }
      }
  }
  t.diagnostic(JSON.stringify({ clearance }));
  assert.ok(clearance > 0.075);
});

for (const right of [false, true])
  test(
    "Guillermo · salida a " +
      (right
        ? "derecha sin invadir el sentido contrario"
        : "izquierda con parada antes del paso"),
    (t) => {
      const runs = [];
      for (const wet of [false, true])
        for (const i of cars.keys()) {
          const row = departure(i, wet, right);
          const id = JSON.stringify(row);
          assert.ok(row.gap > 0.85 && row.gap < 1.4, id);
          assert.equal(row.touch, 0, id);
          assert.ok(
            row.ink.every((share) => share > 0.9),
            id,
          );
          assert.ok(row.divider > 0.2, id);
          assert.ok(Math.abs(row.offset) < 0.3 && Math.abs(row.yaw) < 0.07, id);
          if (!right) assert.ok(row.zebra > 0.8 && row.zebra < 1.2, id);
          runs.push(row);
        }
      const span = (k) => [
        Math.min(...runs.map((r) => r[k])),
        Math.max(...runs.map((r) => r[k])),
      ];
      t.diagnostic(
        JSON.stringify({
          runs: runs.length,
          gap: span("gap"),
          divider: span("divider"),
          zebra: right ? null : span("zebra"),
        }),
      );
    },
  );
