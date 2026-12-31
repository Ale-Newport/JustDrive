import test from "node:test";
import assert from "node:assert/strict";
import type { Parked } from "../core/parking.ts";
import type { Network, Point } from "../core/network.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { vehicleContact, resolveContact } from "../core/contact.ts";
import { scanBumper } from "../core/proximity.ts";
import {
  parkedVisibility,
  ParkedNeighborhood,
} from "../core/parked-neighborhood.ts";
const at = (x: number, z: number, index = 0): Parked => ({
  x,
  z,
  index,
  yaw: 0,
});
class Rows {
  rowsVersion = 0;
  reads = 0;
  row: Parked[] = [];
  parked: Parked[] = [];
  parkedNear(p: Point, reach: number) {
    this.reads++;
    return this.row.filter(
      (c) => Math.abs(p.x - c.x) < reach && Math.abs(p.z - c.z) < reach,
    );
  }
}
test("Aparcados · la selección conserva los índices en el límite de visibilidad y al cambiar de sector", () => {
  const world = new Rows(),
    cache = new ParkedNeighborhood();
  world.parked = [at(-140, -16), at(0, 0), at(140, 16), at(140.001, 16)];
  world.row = [at(24.999, 24.999), at(25, 16)];
  cache.contacts(at(0, 0), world);
  const revision = cache.revision;
  assert.deepEqual(cache.ids, [0, 1, 2]);
  assert.deepEqual(cache.contacts(at(16, 16), world), [
    ...cache.fixed,
    world.row[0],
  ]);
  assert.equal(world.reads, 1);
  assert.equal(cache.revision, revision);
  world.row = [];
  world.rowsVersion++;
  assert.deepEqual(cache.contacts(at(16, 16), world), cache.fixed);
  assert.equal(world.reads, 2);
  cache.update(at(16.1, 16), world.parked);
  assert.deepEqual(cache.ids, [1, 2, 3]);
  assert.ok(cache.revision > revision);
  world.row = [at(10, 9)];
  assert.equal(cache.contacts(at(16.1, 16), world).at(-1), world.row[0]);
  assert.equal(world.reads, 3);
  cache.update(at(0, 0), [at(0, 0)]);
  assert.deepEqual(cache.ids, [0]);
});
test("Aparcados · mismo orden de choques y modelos visibles en marcha, giro, retroceso y salto", () => {
  const world = new Rows(),
    cache = new ParkedNeighborhood();
  world.parked = Array.from({ length: 1650 }, (_, i) => ({
    ...at(i * 4.8 - 3400, Math.sin(i) * 4, i % 12),
    yaw: i * 0.74,
  }));
  world.row = Array.from({ length: 320 }, (_, i) => at(i * 5 - 120, -3));
  for (let step = 0; step < 230; step++) {
    const p = {
      x: step === 229 ? 3900 : step < 120 ? step * 1.72 : 202 - step * 2.15,
      z: Math.sin(step) * 3,
      yaw: step * 0.73,
    };
    const subset = cache.contacts(p, world);
    const visible = (c: Parked) =>
      Math.hypot(c.x - p.x, c.z - p.z) <= parkedVisibility;
    const ids = world.parked.flatMap((c, i) => (visible(c) ? [i] : []));
    assert.deepEqual(
      cache.ids.filter((i) => visible(world.parked[i])),
      ids,
    );
    assert.ok(cache.ids.every((id, i) => world.parked[id] === cache.fixed[i]));
    function hits(list: Parked[]) {
      const car = vehicle(step % 12, p);
      const out = [];
      for (const c of list) {
        const h = vehicleContact(car, c, cars[c.index]);
        if (h) {
          resolveContact(car, h, c);
          out.push([c, car.x, car.z, h.lever]);
        }
      }
      return out;
    }
    assert.deepEqual(
      hits(subset),
      hits([...world.parked, ...world.parkedNear(p, 9)]),
    );
  }
});
test("Aparcados · el aviso de marcha atrás incluye coches de la fila cargada y los retira al descargarla", () => {
  const world = new Rows(),
    cache = new ParkedNeighborhood();
  const c = vehicle(0, at(2000, 2000));
  const net = {
    decks: new Map(),
    gc23: { byEdge: new Map() },
  } as unknown as Network;
  const nearest = () =>
    scanBumper(c, net, 1, cache.contacts(c, world), []).nearest;
  assert.equal(nearest(), Infinity);
  world.row = [at(1994.9, 2000, 0)];
  world.rowsVersion++;
  assert.ok(nearest() < 1);
  world.row = [];
  world.rowsVersion++;
  assert.equal(nearest(), Infinity);
});
