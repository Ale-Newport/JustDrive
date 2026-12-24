import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/profesor-ring.json";
import { profesorRing as centre, profesorArcs } from "../core/profesor-ring.ts";

test("Glorieta de Albahaca · el mapa conserva los 19 intervalos comunes y las diferencias entre vuelos", () => {
  const [now, previous, archive] = survey.flights;
  for (const f of survey.flights) {
    assert.ok(f.rays >= 680 && f.p95 < 0.18);
    assert.ok(Math.abs(f.radius - centre.radius) < 0.025);
    assert.ok(
      Math.hypot(f.centre[0] - centre.x, f.centre[1] - centre.z) < 0.09,
    );
  }
  assert.equal(profesorArcs.length, 19);
  assert.equal(profesorArcs.filter((a) => a.year === 2021).length, 4);
  for (const [k, { lo, hi, radius }] of profesorArcs.entries()) {
    assert.ok(radius > 21.2 && radius < 21.6);
    const length = (hi - lo) * radius;
    assert.ok(length > 1.55 && length < 4.1);
    const next = profesorArcs[(k + 1) % profesorArcs.length];
    assert.ok((next.lo - hi + 2 * Math.PI) % (2 * Math.PI) > 0.09);
    const [m, n, a] = survey.matches[k];
    assert.equal(n, k);
    assert.ok(a !== null);
    for (const [start, end] of [
      previous.arcs[k],
      archive.arcs[a],
      ...(m === null ? [] : [now.arcs[m]]),
    ]) {
      assert.ok(Math.abs((start + end) / 2 - ((lo + hi) * 90) / Math.PI) < 3);
    }
  }
});

test("Glorieta de Albahaca · el grafo cierra los veinte tramos sin confundir la línea pintada con la guía", (t) => {
  const ring = new Set<number>(),
    exits: number[] = [];
  let edge = 20880,
    min = Infinity,
    max = 0;
  assert.equal(net.from(edge), net.to(-25530));
  for (let k = 0; k < 20; k++) {
    assert.ok(!ring.has(edge) && net.way(edge)[9]);
    ring.add(edge);
    for (let j = 0; j <= 32; j++) {
      const p = net.point(edge, j / 32);
      const r = Math.hypot(p.x - centre.x, p.z - centre.z);
      min = Math.min(min, r);
      max = Math.max(max, r);
    }
    const choices = net.choices(edge);
    exits.push(...choices.filter((e) => !net.way(e)[9]));
    const next = choices.filter((e) => net.way(e)[9]);
    assert.equal(next.length, 1);
    edge = next[0];
  }
  assert.equal(edge, 20880);
  assert.deepEqual(exits, [20887, -30841, 25530]);
  for (const e of [20886, 30841, -25530])
    assert.ok(net.choices(e).some((i) => ring.has(i)));
  assert.ok(min > centre.radius && max < 25.25);
  t.diagnostic(JSON.stringify({ min, max }));
});
