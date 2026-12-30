import test from "node:test";
import assert from "node:assert/strict";
import { cars } from "../core/vehicle.ts";
import { departure } from "./guillermo-turn.mjs";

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
