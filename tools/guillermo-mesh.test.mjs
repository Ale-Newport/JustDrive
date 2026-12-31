import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { binary, net } from "../tests/network-fixture.ts";
import { packPanels } from "../apps/web/pack-panels.ts";
import { guillermoBlock } from "../apps/web/guillermo-front.ts";
import { Batch, building } from "../apps/web/world.ts";
import { pilarScene } from "../apps/web/pilar.ts";
import { checkGuillermo } from "./check-guillermo.mjs";

test("Guillermo · los centros y los dos bordes de cada franja, el paseo y los dos rebajes quedan sobre la malla de calle", (t) => {
  const tile = JSON.parse(new TextDecoder().decode(binary("tiles/46_10")));
  const block = tile.find(guillermoBlock);
  assert.ok(block);
  for (const quality of [0, 2]) {
    const sectors = new Map();
    for (const [x, z] of [
      [46400, 10080],
      [46560, 10080],
      [46400, 10240],
    ]) {
      const b = new Batch(),
        group = new T.Group();
      pilarScene(
        b,
        new Batch(),
        net,
        (u, v) => u >= x && u < x + 160 && v >= z && v < z + 160,
        [],
        0x343b40,
        group,
        quality,
        new T.Uniform(new T.Vector3()),
      );
      if (!b.xyz.length) continue;
      const mesh = b.mesh();
      mesh.name = "street-ground";
      group.add(mesh);
      sectors.set(x + "/" + z, group);
    }
    // Include the complete street facade, independently of the ground
    // batch, so the step itself can never act as its own support.
    const wall = new Batch();
    wall.architecture = true;
    building(wall, block, net, quality > 0);
    const house = wall.mesh();
    packPanels(house.geometry);
    sectors.get("46400/10080").add(house);
    const { samples, errors, gaps, thresholds } = checkGuillermo(
      { sectors },
      net,
    );
    assert.equal(samples.door, 45);
    assert.equal(samples.curve, 850);
    assert.equal(samples.eastTyres, 40);
    assert.equal(samples.bendTyres, 12);
    assert.ok(samples.bendRim > 200 && samples.bendPaint > 1900);
    assert.equal(samples.bendLanes, 4 * samples.bendRim);
    assert.equal(samples.bendTiles, 2 * samples.bendRim);
    assert.ok(samples.eastPaint > 2300 && samples.eastWalk > 250);
    assert.ok(thresholds[0] > 0.03 && thresholds[1] < 0.08);
    t.diagnostic(
      JSON.stringify({ quality, samples, errors, gaps: gaps.slice(0, 3) }),
    );
    assert.equal(gaps.length, 0);
    assert.equal(samples.aisles, 834);
    assert.equal(samples.divider, 100);
    assert.equal(samples.link, 495);
    assert.equal(samples.aisleSurface, 798);
    assert.ok(samples.stalls > 3300);
  }
});
