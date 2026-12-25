import test from "node:test";
import assert from "node:assert/strict";
import { pavements, StreetField } from "../core/pavements.ts";
import { net } from "./network-fixture.ts";

const size = 160;
for (const [town, x, z] of [
  ["Tejeda", 29098, 25628],
  ["Moya", 31582, 15150],
] as const)
  test(`la tierra une la acera de ${town} con el terreno sin subir a la calle`, () => {
    const X = Math.floor(x / size) * size,
      Z = Math.floor(z / size) * size,
      field = new StreetField(net, net.near(X + 80, Z + 80, 135), []);
    let soil = 0,
      lowest = 0;
    for (const _ of pavements(field, X, Z, size, (p, q, r, cover) => {
      if (cover !== "soil") return;
      soil++;
      for (const v of [p, q, r]) {
        assert.ok(v.every(Number.isFinite));
        // Heights are relative to the street.
        assert.ok(v[1] <= 0.2, `${v}`);
        lowest = Math.min(lowest, v[1]);
      }
    }));
    assert.ok(soil > 20, `${soil}`);
    assert.ok(lowest < -0.3 && lowest > -0.8, `${lowest}`);
  });
