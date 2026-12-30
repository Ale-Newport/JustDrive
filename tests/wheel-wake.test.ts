import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { net } from "./network-fixture.ts";
import { cars, vehicle, advance, gearRPM } from "../core/vehicle.ts";
import { at } from "../core/light-frame.ts";
import { trafficModel } from "../core/contact.ts";
import { WheelWake, gridSize } from "../core/wheel-wake.ts";
import { WakeMap } from "../apps/web/wake-map.ts";
import { roadAggregate } from "../apps/web/aggregate.ts";

import { ReplayWake } from "../apps/web/replay-wake.ts";
import type { Incident } from "../apps/web/state.ts";

test("Rodadas · calzada y tablero simultáneos se filtran por separado en ambos órdenes y a dos altitudes", () => {
  for (const reverse of [false, true]) {
    const wake = new WheelWake();
    for (let j = 0; j <= 30; j++) {
      const x = j / 3;
      wake.begin(j / 30, x, 0, 85);
      for (const i of reverse ? [1, 0] : [0, 1]) {
        wake.stamp(i, x, 0, 85 + 4 * i, 0.2, 10, i ? 0.25 : 1, 1);
        wake.stamp(i + 2, x, 2, 88 + 3 * i, 0.2, 10, i ? 0.25 : 1, 1);
      }
    }
    assert.ok(wake.stacked);
    const full = wake.sample(6, 0, 85);
    assert.ok(full > 0.25 && full < 0.5);
    assert.ok(Math.abs(full * 0.5 - wake.sample(6, 0, 89)) < 1e-8);
    assert.equal(wake.sample(6, 0, 87), 0);
    const layers = new WakeMap();
    layers.update(wake, new Vector3(-6, -85, 0));
    assert.equal(layers.origin.value.w, 2);
    const data = layers.map.image.data!;
    for (const z of [0, 2])
      for (const i of [0, 1]) {
        const y = z ? 88 + 3 * i : 85 + 4 * i;
        const k =
          4 *
          ((i + 1) * gridSize * gridSize +
            (gridSize / 2 + z * 16) * gridSize +
            gridSize / 2);
        assert.ok(
          Math.abs(data[k] / 255 - wake.sample(6 + 1 / 32, z + 1 / 32, y)) <
            0.002,
        );
        assert.ok(
          Math.abs(85 + 16 * (data[k + 1] / data[k + 2] - 0.5) - y) < 0.034,
        );
      }
    layers.map.dispose();
    for (let i = 1; i <= 35; i++) wake.begin(1 + i / 4, 6, 0, 85);
    assert.equal(wake.stacked, false);
    assert.equal(wake.size, 0);
  }
});

test("Repetición de Hoya · conservar las dos rodadas del tráfico al saltar muestras y rebobinar", () => {
  const edge = 20018,
    p = net.point(edge, 0.19, true);
  const frames = Array.from({ length: 15 }, (_, j) => ({
    time: 12 + j * 0.1,
    car: vehicle(0, p),
    actors: [{ ...at(j, 0, p), v: 10, edge, slot: 0 }],
  }));
  const incident: Incident = {
    time: 13,
    kind: "belt",
    edge,
    note: "",
    grade: "L",
    frames,
  };
  const original = structuredClone(incident);
  const slow = new ReplayWake(net, incident),
    fast = new ReplayWake(net, incident);
  for (let i = 0; i < 15; i++) fast.show(i);
  for (const i of [0, 1, 1, 3, 7, 9, 13, 14, 14]) slow.show(i);
  assert.ok(slow.film.size > 500);
  assert.equal(slow.film.size, fast.film.size);
  for (const side of [-0.5, 0.5]) {
    const q = at(7, cars[trafficModel(0)].track * side, p);
    const h = net.roadHeight(q, edge);
    const wet = fast.film.sample(q.x, q.z, h);
    assert.ok(wet > 0.2);
    assert.equal(slow.film.sample(q.x, q.z, h), wet);
    slow.show(0);
    assert.equal(slow.film.size, 0);
    slow.show(14);
    assert.equal(slow.film.sample(q.x, q.z, h), wet);
  }
  assert.deepEqual(incident, original);
});

function strip(hz = 30, speed = 10, load = 1, rain = 1) {
  const wake = new WheelWake();
  for (let i = 0; i <= hz; i++) {
    const x = (speed * i) / hz;
    wake.begin(i / hz, x, 0, 85);
    wake.stamp(0, x, 0, 85, 0.2, speed, load, rain);
  }
  return wake;
}

test("La huella sigue la rodada en ambos sentidos, se repone y no atraviesa el tablero", () => {
  const a = strip(),
    b = strip(120),
    r = strip(30, -10);
  assert.ok(a.size > 500);
  for (let k = 1; k < 100; k++) {
    const x = k * 0.1;
    const value = a.sample(x, 0);
    assert.ok(value > 0.24 && value < 0.49);
    assert.ok(Math.abs(value - b.sample(x, 0)) < 0.009);
    assert.ok(Math.abs(value - r.sample(-x, 0)) < 1e-8);
    assert.equal(a.sample(x, 0, 81), 0);
    assert.equal(a.sample(x, 0.24), 0);
  }
  const wet = a.remaining(6, 0, 0, 0.2, 1);
  assert.ok(wet < 0.7 && wet > 0.5);
  assert.ok(a.remaining(6, 0.1, 0, 0.2, 1) > wet);
  assert.equal(a.remaining(6, 0, 0, 0.2, 1, 80), 1);
  for (let k = 1; k <= 36; k++) {
    a.begin(1 + k * 0.25, 10, 0, 85);
    if (k === 8)
      assert.ok(
        Math.abs(
          (1 - a.remaining(6, 0, 0, 0.2, 1)) / (1 - wet) - Math.exp(-2 / 1.8),
        ) < 1e-7,
      );
  }
  assert.equal(a.size, 0);
  b.begin(0.5, 0, 0, 85);
  assert.equal(b.size, 0);
});
test("Paradas, descarga, abrigo y saltos no trazan agua", () => {
  assert.equal(strip(30, 0.4).size, 0);
  assert.equal(strip(30, 10, 0).size, 0);
  assert.equal(strip(30, 10, 1, 0).size, 0);
  const a = strip();
  assert.ok(a.sample(4, 0) > strip(30, 10, 0.5).sample(4, 0));
  a.begin(1.03, 13, 0, 85);
  a.stamp(0, 13, 0, 85, 0.2, 10, 1, 1);
  assert.equal(a.sample(11, 0), 0);
  a.begin(1.06, 13.2, 0, 90);
  a.stamp(0, 13.2, 0, 90, 0.2, 10, 1, 1);
  assert.equal(a.sample(13.1, 0), 0);
});

test("El árido y las rodadas comparten textura sin deslizar al cambiar el origen", () => {
  const a = strip(),
    layer = new WakeMap();
  const data = layer.map.image.data!;
  const area = gridSize * gridSize * 4;
  const original = roadAggregate().image.data!;
  for (let i = 0; i < gridSize; i += 51)
    for (let j = 0; j < gridSize; j += 57) {
      const k = 4 * (i * gridSize + j),
        r = 4 * ((i % 256) * 256 + (j % 256));
      assert.deepEqual(data.slice(k, k + 4), original.slice(r, r + 4));
    }
  for (const x of [9.6, 6.21]) {
    layer.update(a, new Vector3(-x, -85, 0));
    const { x: ox, y: oz, w } = layer.origin.value;
    assert.equal(w, 1);
    const k =
      area +
      4 * ((gridSize / 2 - oz * 16) * gridSize + gridSize / 2 + (8 - ox) * 16);
    assert.ok(Math.abs(data[k] / 255 - a.sample(8 + 1 / 32, 1 / 32)) < 0.002);
    assert.ok(Math.abs(data[k + 1] / data[k + 2] - 0.5) < 0.01);
  }
  layer.update(undefined, new Vector3());
  assert.equal(layer.origin.value.w, 0);
  layer.map.dispose();
});

for (const [e, f] of [
  [20018, 0.19],
  [19417, 0.65],
]) {
  test(
    "El eje trasero pisa la huella del delantero en " + net.way(e)[1],
    () => {
      const p = net.point(e, f, true),
        c = vehicle(0, p),
        spec = cars[0],
        wake = new WheelWake();
      c.v = 10;
      c.gear = 2;
      for (const w of c.tyres) w.omega = c.v / spec.wheel;
      c.rpm = gearRPM(c, 2);
      const control = structuredClone(c);
      for (let i = 0; i < 121; i++) {
        wake.step(
          net,
          c,
          e,
          net.contactPlane(c, e, spec),
          i / 120,
          i % 4 ? undefined : [],
        );
        for (const car of [c, control])
          advance(
            car,
            { hand: false, clutch: 1, gas: 0, brake: 0, steer: 0 },
            net.contactPlane(car, e, spec),
            true,
            true,
            false,
            undefined,
            3,
            undefined,
            car === c ? wake : undefined,
          );
        if (i < 25) assert.deepEqual(c.tyres, control.tyres);
        if (i >= 48)
          for (const [j, w] of c.tyres.entries()) {
            const base = control.tyres[j],
              ratio = w.film / base.film;
            if (j < 2) assert.ok(Math.abs(ratio - 1) < 0.01);
            else {
              assert.ok(ratio > 0.54 && ratio < 0.78, String(ratio));
              assert.ok(
                w.waterDrag < base.waterDrag && w.waterLoad < base.waterLoad,
              );
            }
          }
      }
      assert.ok(c.v > control.v && c.v - control.v < 0.01);
    },
  );
  test(
    "El tráfico precedente desplaza agua sin secar el carril contiguo en " +
      net.way(e)[1],
    () => {
      const p = net.point(e, f, true),
        car = vehicle(0, p),
        wake = new WheelWake(),
        spec = cars[trafficModel(0)];
      for (let i = 0; i <= 30; i++)
        wake.step(net, car, e, net.contactPlane(car, e, cars[0]), i / 30, [
          { ...at(i / 3, 0, p), slot: 0, v: 10, edge: e },
        ]);
      for (const side of [-1, 1]) {
        const { x, z } = at(5, (side * spec.track) / 2, p);
        assert.ok(wake.sample(x, z) > 0.42);
        const adj = at(5, side * 2.8, p);
        assert.equal(wake.sample(adj.x, adj.z), 0);
      }
    },
  );
}

test("La guagua respeta la descarga y el ancho de sus neumáticos sin borrar todo el carril", async () => {
  const { Bus, avenuePaths, busBody } = await import("../core/transit.ts");
  const path = avenuePaths(net)[0];
  const actor = new Bus(path, 22, 10).actor;
  const car = vehicle(0, actor),
    edge = actor.edge;
  const a = new WheelWake();
  const road = net.contactPlane(car, edge, cars[0]);
  for (let i = 0; i <= 30; i++) {
    Object.assign(actor, path.at(22 + i / 3));
    actor.loadRatios = [1, 0, 1, 0];
    a.step(net, car, edge, road, i / 30, [actor]);
  }
  for (const sign of [-1, 1]) {
    const p = at(0, (sign * busBody.track) / 2, path.at(27));
    if (sign < 0) assert.ok(a.sample(p.x, p.z) > 0.4);
    else assert.equal(a.sample(p.x, p.z), 0);
  }
});

test("en curva la rueda exterior desplaza agua más deprisa y cada eje describe su propia tangente", () => {
  const edge = 20018,
    p = net.point(edge, 0.19, true);
  const c = vehicle(0, p);
  const shape = cars[trafficModel(2)];
  const wake = new WheelWake();
  const calls: Parameters<WheelWake["stamp"]>[] = [];
  wake.stamp = (...args) => {
    if (args[0] >= 0) calls.push(args);
  };
  for (const sign of [-1, 1])
    for (const v of [-10, 10]) {
      const wheel = Math.atan((sign * shape.base) / 18);
      wake.step(net, c, edge, net.contactPlane(c, edge, cars[0]), 0, [
        { ...p, slot: 2, v, wheel, edge },
      ]);
      assert.equal(calls.length, 4);
      for (const [j, call] of calls.entries()) {
        const [, x, z, , , speed, , , vx = 0, vz = 0] = call;
        const cos = Math.cos(p.yaw),
          sin = Math.sin(p.yaw);
        const u = (x - p.x) * cos + (z - p.z) * sin,
          q = (z - p.z) * cos - (x - p.x) * sin;
        const spin = (v * sign) / 18,
          forward = v - spin * q;
        assert.ok(Math.abs(vx * cos + vz * sin - forward) < 1e-8);
        assert.ok(Math.abs(vz * cos - vx * sin - spin * u) < 1e-8);
        const expected = Math.hypot(forward, (spin * shape.base) / 2);
        assert.ok(Math.abs(speed - Math.sign(v) * expected) < 1e-8);
        assert.equal(Math.abs(speed) > 10, (j % 2 === 0) === sign > 0);
      }
      calls.length = 0;
    }
});
