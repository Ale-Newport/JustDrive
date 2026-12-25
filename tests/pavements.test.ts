import assert from "node:assert/strict";
import test from "node:test";
import { StreetField, bayWidth } from "../core/pavements.ts";
import { distance, width } from "../core/network.ts";
import { net } from "./network-fixture.ts";

const places = [
  ["Guanarteme", 46700, 8072],
  ["Vecindario", 46942, 38562],
  ["Telde", 49190, 22661],
  ["Maspalomas", 23025, 48617],
  ["Gáldar", 25758, 6646],
] as const;
const field = (x: number, z: number) =>
  new StreetField(net, net.near(x, z, 160), []);

test("la acera empieza en el bordillo y nunca invade la calzada", () => {
  for (const [name, x, z] of places) {
    const f = field(x, z);
    let paved = 0;
    for (const i of net.near(x, z, 60)) {
      const r = net.way(i);
      if (r[8] || r[3] > 7 || net.len(i) < 8) continue;
      const p = net.point(i, 0.5),
        { yaw } = net.segment(i);
      assert.ok(!f.onPavement(p.x, p.z, 0), name + " eje " + i);
      for (const side of [-1, 1]) {
        const q = side * (width(r) / 2 + bayWidth + 1);
        if (f.onPavement(p.x - q * Math.sin(yaw), p.z + q * Math.cos(yaw), 0))
          paved++;
      }
    }
    assert.ok(paved > 3, name + " " + paved);
  }
});

test("los coches aparcados son siempre los mismos y no se tocan", () => {
  let total = 0;
  for (const [name, x, z] of places) {
    const list = () => {
      const f = field(x, z);
      // The game keeps the cars of its own sector of 160 m.
      return f.bays
        .flatMap((bay) => f.parked(net, bay))
        .filter((c) => Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) < 80);
    };
    const cars = list();
    assert.deepEqual(list(), cars, name);
    total += cars.length;
    for (let a = 0; a < cars.length; a++) {
      for (let b = 0; b < a; b++)
        assert.ok(distance(cars[a], cars[b]) > 2, name + " " + a + " " + b);
      // Out of the lanes of its street.
      const near = net.nearest(cars[a], 12);
      assert.ok(near && near.d > width(net.way(near.edge)) / 2 + 0.4, name);
    }
  }
  assert.ok(total > 60, String(total));
});

test("un poste que cae en la calzada pasa a la acera más cercana", () => {
  // Traffic light of Fernando Guanarteme with Pizarro.
  const f = field(46706, 8061),
    p = net.node(net.to(131887)),
    q = f.aside(p);
  assert.ok(f.kerb(p.x, p.z).d < 0);
  assert.ok(f.onPavement(q.x, q.z, 0.3));
  assert.ok(distance(p, q) < 9);
  assert.deepEqual(f.aside(q), q);
});

test("dos calzadas que casi se tocan forman una sola superficie", () => {
  // Avenida de la Unión Europea: the gap between them is under 70 cm.
  const f = new StreetField(net, net.near(34147, 48745, 135), []);
  for (let x = 34110; x < 34190; x++)
    for (let z = 48740; z < 48750; z += 0.5)
      if (f.sample(x, z).hard > -0.7) {
        const { d } = f.sample(x, z);
        assert.ok(d < -0.18 || Math.abs(z - 48745) > 3, x + " " + z + " " + d);
      }
});
