import { test } from "node:test";
import assert from "node:assert/strict";
import { Mesh } from "three";
import { vehicleMesh, dispose } from "../apps/web/car.ts";
import { cars } from "../core/vehicle.ts";

test("Carrocerías, luces y perfiles finitos en las doce versiones de conducción y de tráfico", () => {
  for (const index of cars.keys()) {
    for (const lite of [true, false]) {
      const model = vehicleMesh(index, lite, false);
      const names = new Set<string>();
      model.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        names.add(o.material.name);
        const positions = o.geometry.getAttribute("position");
        const normals = o.geometry.getAttribute("normal");
        assert.equal(positions.count, normals.count);
        assert.ok(positions.array.every(Number.isFinite));
        assert.ok(normals.array.every(Number.isFinite));
      });
      for (const name of [
        "paint",
        "glazing",
        "brake",
        "head",
        "left",
        "right",
        "reverse",
      ])
        assert.ok(names.has(name), name);
      dispose(model);
    }
  }
});

test("El parabrisas deja ver el interior sin bloquear el fondo y el conductor solo ocupa coches en uso", () => {
  for (const [index, s] of cars.entries()) {
    const moving = vehicleMesh(index, true, true, 107 + index);
    const still = vehicleMesh(index, true, false, 107 + index);
    let count = 0;
    for (const g of [still, moving]) {
      const glass = g.children.find(
        (o) => o instanceof Mesh && o.material.name === "glazing",
      ) as Mesh;
      const body = g.children.find(
        (o) => o instanceof Mesh && o.material.name === "upholstery",
      ) as Mesh;
      assert.ok(glass && !glass.castShadow);
      assert.ok(
        !Array.isArray(glass.material) &&
          glass.material.transparent &&
          !glass.material.depthWrite &&
          glass.material.opacity < 0.65,
      );
      assert.equal(body.name, g === moving ? "occupied" : "vacant");
      const n = body.geometry.getAttribute("position").count;
      if (g === moving) assert.ok(n > count);
      count = n;
      assert.ok(n < 12500);
      assert.equal(body.geometry.getAttribute("color").count, n);
      body.geometry.computeBoundingBox();
      const bounds = body.geometry.boundingBox!;
      assert.ok(bounds.max.y * g.scale.y < s.height && bounds.min.y > 0);
      assert.ok(bounds.max.x < 0.8 && bounds.min.x > -0.8);
      dispose(g);
    }
  }
});
