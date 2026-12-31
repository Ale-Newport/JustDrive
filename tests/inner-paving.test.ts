import test from "node:test";
import assert from "node:assert/strict";
import {
  bendInside,
  eastWalk,
  innerPaving,
} from "../core/guillermo-parking.ts";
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
