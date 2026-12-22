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
