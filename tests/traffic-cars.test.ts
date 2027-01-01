import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import {
  DoubleSide,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
  Color,
  Mesh,
  type Group,
  type MeshStandardMaterial,
} from "three";
import { trimName } from "../apps/web/traffic-trim.ts";
import { vehicleLight, vehicleResponse } from "../apps/web/vehicle-light.ts";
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

test("Trece acabados comparten dibujo sin cambiar posiciones, normales, color ni respuesta del material", (t) => {
  mockPlates(t);
  for (const rolling of [false, true]) {
    const pool = new TrafficCars(rolling, () => {});
    for (let i = 0; i < 8; i++) {
      const actor = pool.create(i);
      const ref = vehicleMesh(
        trafficModel(i),
        true,
        rolling,
        i + 1000,
        undefined,
        true,
      );
      const mesh = part(actor, trimName);
      assert.ok(
        mesh.castShadow && mesh.receiveShadow && mesh.material.vertexColors,
      );
      assert.equal(mesh.material.side, DoubleSide);
      const g = mesh.geometry;
      let j = 0,
        pieces = 0;
      for (const src of ref.children) {
        if (!(src instanceof Mesh)) continue;
        const m = src.material as MeshStandardMaterial;
        if (
          m.side !== DoubleSide ||
          m.name === "brake" ||
          m.name === "paint" ||
          m.name === "glazing"
        )
          continue;
        pieces++;
        const o = src.geometry;
        const channel = Math.max(
          0,
          ["", "head", "fog", "brakeGuide", "reverse", "left", "right"].indexOf(
            m.name,
          ),
        );
        for (let k = 0; k < o.attributes.position.count; k++) {
          const idx = g.index ? g.index.getX(j) : j;
          for (const name of ["position", "normal"])
            for (let l = 0; l < 3; l++)
              assert.equal(
                g.attributes[name].getComponent(idx, l),
                o.attributes[name].getComponent(k, l),
              );
          const rgb = g.attributes.color,
            lamp = g.attributes.trimLamp;
          for (const [l, key] of (["r", "g", "b"] as const).entries()) {
            assert.equal(rgb.getComponent(idx, l), Math.fround(m.color[key]));
            assert.equal(
              lamp.getComponent(idx, l),
              Math.fround(m.emissive[key]),
            );
          }
          assert.equal(lamp.getW(idx), channel);
          assert.equal(
            g.attributes.trimFinish.getX(idx),
            Math.fround(m.metalness),
          );
          assert.equal(
            g.attributes.trimFinish.getY(idx),
            Math.fround(m.roughness),
          );
          j++;
        }
      }
      assert.equal(j, g.index?.count ?? g.attributes.position.count);
      assert.ok(pieces >= 13);
      pool.discard(actor);
    }
  }
});

test("Las luces agrupadas se actualizan por coche y mantienen el programa de los reflejos", (t) => {
  mockPlates(t);
  const pool = new TrafficCars(true, vehicleLight);
  const a = pool.create(0),
    b = pool.create(24);
  const lamps = (g: Group) => {
    const m = part(g, trimName).material;
    const shader = {
      ...ShaderLib.standard,
      uniforms: {},
    } as WebGLProgramParametersWithUniforms;
    m.onBeforeCompile(shader, {} as WebGLRenderer);
    assert.match(shader.fragmentShader, /totalEmissiveRadiance=gcLamp/);
    assert.ok(shader.fragmentShader.includes(vehicleResponse));
    assert.match(m.customProgramCacheKey(), /traffic-trim-vehicle-light$/);
    const u = shader.uniforms;
    return () => [
      ...u.gcTrafficFixed.value.toArray(),
      ...u.gcTrafficTurn.value.toArray(),
    ];
  };
  const first = lamps(a),
    second = lamps(b);
  assert.equal(part(a, trimName).geometry, part(b, trimName).geometry);
  assert.notEqual(part(a, trimName).material, part(b, trimName).material);
  animateCar(a, undefined, true, true, 1, undefined, true, true, false);
  animateCar(b, undefined, false, false, -1, undefined, true, false, true);
  assert.deepEqual(first(), [0, 3, 4.5, 5, 0, 0, 4]);
  assert.deepEqual(second(), [0, 0.08, 0, 0, 3.6, 4, 0]);
  animateCar(b, undefined, false, true, 2);
  assert.deepEqual(second(), [0, 3, 0, 0, 0, 4, 4]);
  assert.deepEqual(first(), [0, 3, 4.5, 5, 0, 0, 4]);
  pool.discard(a);
  pool.discard(b);
});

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
