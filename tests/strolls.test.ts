import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { distance } from "../core/network.ts";
import { pavements, StreetField } from "../core/pavements.ts";
import { companionOf, strollerAt, Trail } from "../core/strolls.ts";
import { net } from "./network-fixture.ts";

const size = 160;
function sector(x: number, z: number) {
  const X = Math.floor(x / size) * size,
    Z = Math.floor(z / size) * size,
    rows: number[][] = [];
  for (let i = Math.floor((X - 40) / 1000); i <= (X + 200) / 1000; i++)
    for (let j = Math.floor((Z - 40) / 1000); j <= (Z + 200) / 1000; j++) {
      const file = `public/world/tiles/${i}_${j}.bin`;
      if (existsSync(file))
        rows.push(...JSON.parse(gunzipSync(readFileSync(file)).toString()));
    }
  const field = new StreetField(
      net,
      net.near(X + 80, Z + 80, 135),
      rows.filter(
        (r) =>
          Math.abs(r[1] / 10 - X - 80) < 190 &&
          Math.abs(r[2] / 10 - Z - 80) < 190,
      ),
    ),
    trail = new Trail(X, Z, size);
  let finite = true;
  for (const _ of pavements(
    field,
    X,
    Z,
    size,
    (p, q, r) => {
      finite &&= [...p, ...q, ...r].every(Number.isFinite);
    },
    trail,
  ));
  assert.ok(finite);
  return { field, routes: trail.routes([], 38) };
}
const towns = {
  Guanarteme: [46700, 8060],
  Vegueta: [49286, 11721],
  Telde: [49030, 22899],
  Arucas: [38611, 9566],
  Gáldar: [25758, 6646],
  Agaete: [21007, 11427],
  Teror: [36191, 16141],
  Tejeda: [29492, 23157],
  Vecindario: [46624, 39396],
  Maspalomas: [33429, 49309],
};

for (const [town, [x, z]] of Object.entries(towns))
  test("los paseos de " + town + " siguen la acera y se repiten", () => {
    const { field, routes } = sector(x, z);
    assert.ok(routes.length > 0);
    for (const r of routes) {
      const period = r.closed
        ? r.length / r.pace
        : 2 * (r.length / r.pace + r.pause);
      for (let k = 0; k < Math.min(r.people, 3); k++) {
        const first = strollerAt(r, k, 100);
        let last = first;
        for (let t = 100; t <= 100 + period; t += 0.25) {
          const p = strollerAt(r, k, t);
          assert.equal(p.id, first.id);
          assert.equal(p.style, first.style);
          assert.ok(
            distance(p, last) < 0.62,
            town + ": salto " + distance(p, last),
          );
          const s = field.sample(p.x, p.z);
          assert.ok(s.d > 0.18, town + ": en la calzada " + s.d);
          assert.ok(s.other > 0.1, town + ": en un acceso " + s.other);
          last = p;
        }
        assert.ok(distance(strollerAt(r, k, 100 + period), first) < 0.01);
      }
      // People with the same route never share the same place.
      for (let t = 0; t < period; t += period / 40)
        for (let k = 1; k < r.people; k++)
          assert.ok(
            distance(strollerAt(r, k, t), strollerAt(r, k - 1, t)) > 0.1,
          );
    }
  });

test("quien va acompañado no comparte el sitio, tampoco al pararse", () => {
  let pairs = 0,
    still = 0,
    children = 0;
  for (const [town, [x, z]] of Object.entries(towns)) {
    const { field, routes } = sector(x, z);
    for (const r of routes)
      for (let k = 0; k < r.people; k++) {
        if (!companionOf(r, k, 0)) continue;
        pairs++;
        const period = r.closed
          ? r.length / r.pace
          : 2 * (r.length / r.pace + r.pause);
        let last = companionOf(r, k, 0)!;
        if (last.child) children++;
        for (let t = 0; t <= period; t += 0.25) {
          const a = strollerAt(r, k, t),
            b = companionOf(r, k, t)!;
          if ((a.pace ?? 1) < 0.1) still++;
          assert.ok(
            distance(a, b) > (b.child ? 0.45 : 0.55),
            town + ": juntos a " + distance(a, b),
          );
          assert.ok(distance(a, b) < 1.6, town + ": lejos " + distance(a, b));
          assert.ok(distance(b, last) < 0.8, town + ": " + distance(b, last));
          const s = field.sample(b.x, b.z);
          assert.ok(s.d > 0.05, town + ": en la calzada " + s.d);
          last = b;
        }
      }
  }
  assert.ok(pairs > 8 && still > 50 && children > 0, [pairs, still].join());
});

test("una misma acera produce siempre las mismas personas", () => {
  const [a, b] = [0, 1].map(() => sector(46700, 8060).routes);
  assert.equal(a.length, b.length);
  a.forEach((r, n) => {
    assert.equal(r.people, b[n].people);
    assert.deepEqual(
      { ...strollerAt(r, 0, 321.5), path: 0 },
      { ...strollerAt(b[n], 0, 321.5), path: 0 },
    );
  });
});
