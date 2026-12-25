import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { coachSkin } from "../apps/web/coach-skin.ts";
import { vehicleMesh } from "../apps/web/car.ts";

const paint = (g: T.Group) =>
  g.children.filter(
    (m): m is T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial> =>
      m instanceof T.Mesh && m.material.name === "paint",
  );

test("la chapa de los doce coches es continua y simétrica", () => {
  for (let index = 0; index < 12; index++) {
    const skin = coachSkin(index);
    for (const t of [0.15, 0.5, 0.85]) {
      let last: number[] | undefined;
      for (let d = 0; d <= skin.length; d += 0.02) {
        const y = skin.bottom(d) + (skin.top(d) - skin.bottom(d)) * t,
          p = skin.point(1, d, y),
          q = skin.point(-1, d, y),
          n = skin.normal(1, d, y);
        assert.ok([...p, ...n].every(Number.isFinite));
        assert.ok(Math.abs(p[0] + q[0]) < 1e-9);
        assert.ok(Math.abs(p[2] - q[2]) < 1e-9);
        assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6);
        // No jump between two sections two centimetres apart.
        if (last)
          assert.ok(
            Math.hypot(p[0] - last[0], p[2] - last[2]) < 0.05,
            `coche ${index}, a ${d.toFixed(2)} m`,
          );
        last = p;
      }
    }
  }
});

test("dos coches del mismo modelo comparten forma pero no color", () => {
  const [a, b] = [
      vehicleMesh(4, true, true, 11),
      vehicleMesh(4, true, true, 14),
    ],
    [p, q] = [paint(a), paint(b)];
  assert.ok(p.length && p.length === q.length);
  p.forEach((m, k) => {
    assert.equal(
      m.geometry.getAttribute("position").count,
      q[k].geometry.getAttribute("position").count,
    );
    assert.notEqual(m.material, q[k].material);
  });
  p[0].material.color.set(0x123456);
  assert.notEqual(q[0].material.color.getHex(), 0x123456);
});
