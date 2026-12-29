import test from "node:test";
import assert from "node:assert/strict";
import pairs from "../core/dash-ends.json";
import { axisPaint, axisMarked } from "../core/hoya-axis.ts";
import survey from "../core/hoya-axis.json";
import { at } from "../core/light-frame.ts";
import { homeArea } from "../core/home.ts";
import {
  boulevards,
  paintBands,
  mallPaint,
  mallArea,
  stripeQ,
} from "../core/mall.ts";

test("Los 72 extremos coinciden en los dos vuelos dentro de 30 cm y no se extrapolan", () => {
  let count = 0;
  for (const rows of Object.values(pairs)) {
    assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
    for (const [, a, b, c, d] of rows) {
      assert.ok(b > a && d > c);
      assert.ok(Math.max(Math.abs(a - c), Math.abs(b - d)) <= 0.30001);
      count++;
    }
  }
  assert.equal(count, 36);
  for (const [i, [start, end, q]] of survey.dashes.entries()) {
    if (!pairs["32196776"].some(([k]) => k === i))
      assert.deepEqual(axisPaint[i], [start, end, q]);
  }
});
test("Hoya mantiene el hueco sin evidencia y la huella cruza los dos extremos de cada trazo corregido", () => {
  for (const [index, a, b, c, d] of pairs["32196776"]) {
    const [lo, hi, q] = axisPaint[index];
    assert.equal(lo, (a + c) / 2);
    assert.equal(hi, (b + d) / 2);
    for (const [u, sign] of [
      [lo, 1],
      [hi, -1],
    ]) {
      assert.ok(axisMarked(at(u + sign * 0.03, q)));
      assert.ok(!axisMarked(at(u - sign * 0.03, q)));
      const p = at(u, q);
      assert.ok(Math.abs(homeArea(p, p.yaw, 0.12) - 0.5) < 0.00001);
    }
  }
  assert.equal(axisMarked(at(-90, 0.2)), false);
});
test("Las cuatro calzadas comerciales mantienen sus ejes y cambian el contacto solo donde coinciden los vuelos", () => {
  let count = 0;
  for (const r of boulevards) {
    const rows = (pairs as Record<number, number[][]>)[r.way];
    const { first, step, size } = r.pattern;
    const bands = [...paintBands(r)].filter((v) => v.line === r.middle);
    for (const { start, end } of bands) {
      const k = Math.round(((start + end) * 0.5 - first) / step);
      const row = rows.find(([i]) => i === k);
      if (!row) {
        assert.ok(
          Math.abs(start - Math.max(6, first + k * step - size / 2)) < 1e-6,
        );
        assert.ok(
          Math.abs(end - Math.min(r.length - 6, first + k * step + size / 2)) <
            1e-6,
        );
        continue;
      }
      count++;
      assert.equal(start, (row[1] + row[3]) / 2);
      assert.equal(end, (row[2] + row[4]) / 2);
      for (const [u, sign] of [
        [start, 1],
        [end, -1],
      ]) {
        const point = (delta: number) =>
          at(u + delta, stripeQ(r.middle, u + delta), r);
        assert.ok(mallPaint(r, point(sign * 0.03)));
        assert.ok(!mallPaint(r, point(-sign * 0.03)));
        assert.ok(Math.abs(mallArea(r, point(0), r.yaw, 0.12) - 0.5) < 1e-6);
      }
    }
  }
  assert.equal(count, 26);
});
