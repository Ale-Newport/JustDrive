import assert from "node:assert/strict";
import test from "node:test";
import { net } from "./network-fixture.ts";
import { frame } from "../core/light-frame.ts";
import survey from "../core/hoya-spur.json";
import {
  northLot,
  northScrub,
  clearTrack,
  lotHeight,
} from "../apps/web/hoya-lot.ts";
import type { Batch, V } from "../apps/web/world.ts";
import { halfStreet, footway } from "../core/hoya-landing.ts";

test("Hoya · los brazos del solar enlazan en la bifurcación y las manchas se contrastan en dos vuelos", () => {
  assert.deepEqual(survey.paths[1][2], survey.paths[2][0]);
  for (const line of survey.paths)
    for (const [u, q] of line) assert.equal(clearTrack(u, q, 0.01), false);
  assert.equal(survey.cover.length, 17);
  for (const [u, q, r, a, b] of survey.cover) {
    assert.ok(r > 0 && u > 196 && q > 8);
    assert.ok(a < 100 && b < 100);
  }
});

test("Hoya · la vegetación del extremo norte no obstruye la curva, los paseos ni las trazas de tierra", (t) => {
  const axis = net.point(26556, 0);
  for (const quality of [0, 1, 2]) {
    let closest = Infinity,
      violations = 0,
      triangles = 0;
    const gap = (x: number, z: number, r = 0) => {
      const p = { x, z },
        { u, q } = frame(p, axis);
      for (let i = 26556; i <= 26564; i++)
        closest = Math.min(closest, net.project(p, i).d - r);
      if (!clearTrack(u, q, r + 1.39)) violations++;
    };
    const batch = {
      tri: (...points: V[]) => {
        for (const [x, y, z] of points.slice(0, 3)) {
          assert.ok(Number.isFinite(x + y + z));
          gap(x, z);
        }
        triangles++;
      },
      reveal: (
        a: V,
        b: V,
        c: V,
        d: V,
        col: number,
        inner: number,
        outer: number,
      ) => {
        assert.ok(inner > 0 && inner < outer && outer <= 1);
        batch.quad(a, b, c, d, col);
      },
      quad: (a: V, b: V, c: V, d: V, col: number) => {
        batch.tri(a, b, c, col);
        batch.tri(c, d, a, col);
      },
    } as unknown as Batch;
    const crowns = new Set<number>();
    for (let i = 284; i <= 285; i++)
      for (let j = 73; j <= 75; j++) {
        northLot(
          batch,
          net,
          (x, z) => Math.floor(x / 160) === i && Math.floor(z / 160) === j,
          quality,
        );
        const points = northScrub(net, i * 512 + j, quality);
        for (const { x, y, z, scale, seed } of points ?? []) {
          gap(x, z, scale * 1.35);
          assert.ok(Number.isFinite(y));
          assert.equal(y, lotHeight(net, x, z));
          assert.ok(
            !net.levels?.touches(
              Math.floor(x / 5) * 5 + 2.5,
              Math.floor(z / 5) * 5 + 2.5,
            ),
          );
          assert.ok(!crowns.has(seed));
          crowns.add(seed);
        }
      }
    t.diagnostic(
      JSON.stringify({
        quality,
        closest,
        triangles,
        crowns: crowns.size,
        violations,
      }),
    );
    assert.ok(closest > halfStreet + footway);
    assert.equal(violations, 0);
    assert.ok(triangles > 850 && triangles < 8500);
    assert.ok(crowns.size >= 28 && crowns.size <= 150);
  }
});
