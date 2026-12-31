import test from "node:test";
import assert from "node:assert/strict";
import {
  bendInside,
  eastWalk,
  innerPaving,
} from "../core/guillermo-parking.ts";
import type { Pair } from "../core/pilar.ts";
import {
  curbCourses,
  capWidth,
  bevelWidth,
} from "../apps/web/guillermo-kerb.ts";
test("Guillermo · los dos lados de cada esquina comparten el chaflán y el remate de 184 mm", (t) => {
  const stats = [];
  for (const { rim, offsets, fill } of curbCourses) {
    let widestGap = 0,
      broken = 0,
      shortest = Infinity;
    let last: Pair | undefined;
    if (rim[0] === rim.at(-1)) {
      const [x, z] = rim[rim.length - 2],
        [u, v] = rim[0];
      const length = Math.hypot(u - x, v - z);
      last = [(u - x) / length, (v - z) / length];
    }
    for (let i = 1; i < rim.length; i++) {
      const [x, z] = rim[i - 1],
        [u, v] = rim[i];
      const length = Math.hypot(u - x, v - z);
      const dx = (u - x) / length,
        dz = (v - z) / length;
      const a = offsets[i - 1],
        b = offsets[i];
      for (const j of [i - 1, i]) {
        const [h, k] = offsets[j];
        const w = h * dz - k * dx;
        assert.ok(Math.abs(w - 1) < 1e-10);
        const overlap =
          (fill[j][0] - rim[j][0]) * dz - (fill[j][1] - rim[j][1]) * dx;
        assert.ok(overlap > bevelWidth && overlap < capWidth);
      }
      const end = length + capWidth * ((b[0] - a[0]) * dx + (b[1] - a[1]) * dz);
      assert.ok(end > 0.1);
      shortest = Math.min(shortest, end);
      // A separate normal on each segment left two different endpoints.
      if (last) {
        const gap = capWidth * Math.hypot(last[0] - dx, last[1] - dz);
        if (gap > 0.001) broken++;
        widestGap = Math.max(widestGap, gap);
      }
      last = [dx, dz];
    }
    if (rim[0] === rim.at(-1)) {
      assert.deepEqual(offsets[0], offsets.at(-1));
      assert.deepEqual(fill[0], fill.at(-1));
    }
    stats.push({ segments: rim.length - 1, broken, widestGap, shortest });
  }
  assert.deepEqual(
    stats.map((s) => s.segments),
    [450, 224],
  );
  t.diagnostic(JSON.stringify(stats));
});
test("Guillermo · el pavimento interior sigue los 224 tramos de bordillo y prolonga las juntas en los retornos", (t) => {
  let run = 0,
    widest = 0,
    total = 0;
  for (const [i, [x, z]] of bendInside.entries()) {
    const [u, q] = innerPaving(x, z);
    if (i)
      run += Math.hypot(x - bendInside[i - 1][0], z - bendInside[i - 1][1]);
    assert.ok(
      Math.abs(u - run) < 1e-8 && Math.abs(q) < 1e-8,
      JSON.stringify({ i, u, q, run }),
    );
    const a = bendInside[Math.max(0, i - 1)],
      b = bendInside[Math.min(i + 1, bendInside.length - 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const width of [0.18, 1, 2.2]) {
      const [U, Q] = innerPaving(
        x - width * Math.sin(angle),
        z + width * Math.cos(angle),
      );
      assert.ok(
        Math.abs(U - u) < 1e-7 && Math.abs(Q + width) < 1e-7,
        JSON.stringify({ i, width, U, u, Q }),
      );
    }
  }
  assert.equal(bendInside.length, 225);
  for (let i = 1; i < eastWalk.length; i++) {
    const [x, z] = eastWalk[i],
      [a, c] = eastWalk[i - 1];
    const [u, q] = innerPaving(x, z),
      [v, r] = innerPaving(a, c);
    const length = Math.hypot(x - a, z - c);
    if (length < 0.0001) continue;
    const projected = Math.hypot(u - v, q - r);
    assert.ok(
      projected / length < 3 && projected / length > 0.5,
      JSON.stringify({ i, length, projected }),
    );
    widest = Math.max(widest, -q);
    total += length;
  }
  assert.deepEqual(
    innerPaving(...eastWalk[0]),
    innerPaving(...eastWalk.at(-1)!),
  );
  t.diagnostic(JSON.stringify({ run, widest, total }));
});
