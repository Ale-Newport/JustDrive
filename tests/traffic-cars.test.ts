import test from "node:test";
import assert from "node:assert/strict";
import { Color, Mesh, type Group, type MeshStandardMaterial } from "three";
import { TrafficCars, trafficPaint } from "../apps/web/traffic-cars.ts";
import { trafficModel } from "../core/contact.ts";
import { animateCar, vehicleMesh } from "../apps/web/car.ts";

const part = (g: Group, name: string) => {
  const mesh = g.children.find(
    (o) => o instanceof Mesh && o.material.name === name,
  ) as Mesh;
  assert.ok(mesh, name);
  return mesh as Mesh<typeof mesh.geometry, MeshStandardMaterial>;
};

test("La preparación del tráfico conserva cada matrícula, el interior y la pintura sin acoplar los pilotos ni el cinturón", async () => {
  // Capture the text sent to each plate instead of rasterising a font.
  const prior = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement(tag: string) {
        assert.equal(tag, "canvas");
        const lines: string[] = [];
        return {
          lines,
          getContext: () => ({
            fillRect() {},
            fillText(s: string) {
              lines.push(s);
            },
          }),
        };
      },
    },
  });
  try {
    let slices = 0,
      finished = 0;
    const pool = new TrafficCars(true, () => {
      finished++;
    });
    const pause = async () => {
      slices++;
    };
    // An actor may have been created by an earlier preview camera.
    pool.discard(pool.create(81));
    await pool.prepare(pause);
    assert.equal(slices, 8);
    await pool.prepare(pause);
    assert.equal(slices, 8);
    assert.equal(finished, 1);
    const plate = (g: Group) => part(g, "registration").material.map!;
    for (let i = 0; i < 24; i++) {
      const slot = i + 240,
        a = pool.create(slot),
        b = pool.create(slot + 24);
      const direct = vehicleMesh(
        trafficModel(slot),
        true,
        true,
        slot + 1000,
        undefined,
        true,
      );
      assert.equal(
        part(a, "paint").material.color.getHex(),
        new Color(trafficPaint(slot)).getHex(),
      );
      assert.notEqual(plate(a), plate(b));
      assert.deepEqual(
        (plate(a).image as { lines: string[] }).lines,
        (plate(direct).image as { lines: string[] }).lines,
      );
      assert.notDeepEqual(
        (plate(a).image as { lines: string[] }).lines,
        (plate(b).image as { lines: string[] }).lines,
      );
      const seat = part(a, "upholstery"),
        other = part(b, "upholstery");
      assert.notEqual(seat.geometry, other.geometry);
      for (const key of ["position", "color", "normal"])
        assert.deepEqual(
          seat.geometry.attributes[key].array,
          part(direct, "upholstery").geometry.attributes[key].array,
        );
      animateCar(a, undefined, true, true, 1, undefined, false);
      animateCar(b, undefined, false, false, 0);
      assert.equal(seat.geometry.drawRange.count, seat.userData.beltStart);
      assert.equal(other.geometry.drawRange.count, Infinity);
      assert.ok(part(a, "brake").material.emissiveIntensity > 0);
      assert.equal(part(b, "brake").material.emissiveIntensity, 0);
      let disposed = false;
      other.geometry.addEventListener("dispose", () => {
        disposed = true;
      });
      pool.discard(a);
      assert.equal(disposed, false);
      pool.discard(b);
      assert.ok(disposed);
    }
    assert.equal(finished, 49);
  } finally {
    if (prior) Object.defineProperty(globalThis, "document", prior);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
