import assert from "node:assert/strict";
import test from "node:test";
import { distance, width } from "../core/network.ts";
import { StreetField, street } from "../core/pavements.ts";
import {
  lampSpacing,
  lampStations,
  run,
  streetLamps,
} from "../core/street-lamps.ts";
import { net } from "./network-fixture.ts";

const places = [
  ["Maspalomas", 23025, 48617],
  ["Vecindario", 46942, 38562],
  ["Telde", 49190, 22661],
  ["Gáldar", 25758, 6646],
] as const;

test("las farolas siguen la calle a la misma distancia aunque cambie de tramo", () => {
  let gaps = 0;
  for (const [, x, z] of places)
    for (const i of net.near(x, z, 120)) {
      const [before, total] = run(net, i);
      assert.ok(before >= 0 && before + net.len(i) <= total + 1e-6);
      const [next] = net.way(i + 1)[0] === net.way(i)[0] ? [i + 1] : [];
      if (!next || run(net, next)[0] === 0) continue;
      const at = [
        ...lampStations(net, i),
        ...lampStations(net, next).map((s) => s + net.len(i)),
      ];
      for (let k = 1; k < at.length; k++, gaps++) {
        const gap = at[k] - at[k - 1];
        assert.ok(gap > 0.6 * lampSpacing && gap < 1.6 * lampSpacing, `${gap}`);
      }
    }
  assert.ok(gaps > 20, String(gaps));
});

test("las farolas están en la acera, también detrás de los coches aparcados", () => {
  let behind = 0;
  for (const [name, x, z] of places) {
    const near = [...net.near(x, z, 160)],
      field = new StreetField(net, near, []);
    let count = 0;
    for (const i of near) {
      if (!street(net, i) || distance(net.point(i, 0.5), { x, z }) > 80)
        continue;
      const lamps = streetLamps(net, field, i);
      for (const lamp of lamps) {
        count++;
        assert.ok(field.onPavement(lamp.x, lamp.z, 0.35), name + " " + i);
        const half = width(net.way(i)) / 2;
        assert.ok(Math.abs(lamp.q) > half + 0.5);
        if (Math.abs(lamp.q) > half + 2) behind++;
      }
      // None where the map already has one.
      assert.equal(streetLamps(net, field, i, lamps).length, 0);
    }
    assert.ok(count > 4, name + " " + count);
  }
  assert.ok(behind > 4, String(behind));
});
