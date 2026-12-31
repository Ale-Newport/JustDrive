import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { Color, Mesh, type Group, type MeshStandardMaterial } from "three";
import type { Participant } from "../core/traffic.ts";
import {
  TrafficCars,
  trafficPaint,
  trafficCapacity,
} from "../apps/web/traffic-cars.ts";
import { trafficModel } from "../core/contact.ts";
import { animateCar, vehicleMesh } from "../apps/web/car.ts";

const part = (g: Group, name: string) => {
  const mesh = g.children.find(
    (o) => o instanceof Mesh && o.material.name === name,
  ) as Mesh;
  assert.ok(mesh, name);
  return mesh as Mesh<typeof mesh.geometry, MeshStandardMaterial>;
};

function mockPlates(t: TestContext) {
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
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, "document", prior);
    else Reflect.deleteProperty(globalThis, "document");
  });
}

test("La preparación del tráfico conserva cada matrícula, el interior y la pintura sin acoplar los pilotos ni el cinturón", async (t) => {
  mockPlates(t);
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
    for (const body of [a, b, direct]) {
      const decal = part(body, "registration");
      assert.ok(decal.receiveShadow && !decal.castShadow);
      assert.ok(part(body, "paint").castShadow);
    }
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
});

test("Al salir, la reserva da prioridad al encuentro próximo, sin duplicar coches ni ocupar la escena", async (t) => {
  mockPlates(t);
  const created: Group[] = [],
    uploads: unknown[] = [];
  const pool = new TrafficCars(true, (car) => created.push(car));
  const player = { x: 0, z: 0, yaw: 0 };
  const approaching = { x: 420, z: 0, yaw: Math.PI, v: 22, leg: 0, slot: 53 };
  const nearby = { x: 184, z: 20, yaw: 0, v: 5, leg: 2, slot: 71 };
  const actors: Participant[] = [
    { ...approaching, slot: undefined },
    { ...approaching, slot: 54, leg: undefined },
    { ...approaching, slot: 1 },
    { ...approaching, slot: 55, yaw: 0 },
    nearby,
    approaching,
    { ...approaching },
  ];
  const shown = new Map(
    Array.from({ length: trafficCapacity - 2 }, (_, i) => [i, 0]),
  );
  const prepare = () =>
    pool.anticipate(
      player,
      actors,
      (slot, seconds) => {
        if (slot === 71) return nearby;
        if (slot === 55) return approaching;
        assert.equal(slot, 53);
        return { x: 420 - 22 * seconds, z: 0 };
      },
      shown,
      (plate) => uploads.push(plate),
      async () => {},
    );
  await prepare();
  await prepare();
  assert.equal(created.length, 2);
  assert.equal(uploads.length, 2);
  for (const [i, car] of created.entries()) {
    assert.equal(car.parent, null);
    assert.equal(uploads[i], part(car, "registration").material.map);
  }
  assert.equal(shown.size, trafficCapacity - 2);
  const disposed: number[] = [];
  created.forEach((car, i) =>
    part(car, "registration").material.map!.addEventListener("dispose", () =>
      disposed.push(i),
    ),
  );
  pool.trim(1);
  assert.deepEqual(disposed, [1]);
  const car = pool.take(53);
  assert.equal(car, created[0]);
  assert.equal(
    part(car, "paint").material.color.getHex(),
    new Color(trafficPaint(53)).getHex(),
  );
  pool.trim(0);
  assert.deepEqual(disposed, [1]);
  pool.discard(car);
  assert.deepEqual(disposed, [1, 0]);
  const late = pool.take(71);
  assert.notEqual(late, created[1]);
  pool.discard(late);
});

test("La reserva limita la memoria, cede durante la carga y libera matrículas e interiores al salir", async (t) => {
  mockPlates(t);
  let uploaded = 0,
    released = 0,
    seats = 0,
    pauses = 0;
  const pool = new TrafficCars(true, (car) => {
    part(car, "upholstery").geometry.addEventListener("dispose", () => seats++);
  });
  const player = { x: 0, z: 0, yaw: 0 };
  const approaching = Array.from({ length: 16 }, (_, slot) => ({
    ...player,
    x: 200 + slot,
    v: 0,
    leg: 1,
    slot,
  }));
  const shown = new Map(
    Array.from({ length: trafficCapacity }, (_, i) => [100 + i, 0]),
  );
  const prepare = () =>
    pool.anticipate(
      player,
      approaching,
      (slot) => approaching[slot],
      shown,
      (plate) => {
        uploaded++;
        plate.addEventListener("dispose", () => released++);
      },
      async () => {
        pauses++;
      },
    );
  await prepare();
  assert.equal(uploaded, 0);
  shown.clear();
  await prepare();
  assert.equal(uploaded, 10);
  assert.equal(pauses, 2);
  pool.trim(0);
  pool.trim(0);
  assert.equal(released, uploaded);
  assert.equal(seats, uploaded);
});
