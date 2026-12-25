import assert from "node:assert/strict";
import test from "node:test";
import links from "../core/links.json" with { type: "json" };
import mends from "../core/mends.json" with { type: "json" };
import { distance, width } from "../core/network.ts";
import {
  broken,
  hidden,
  lineAt,
  lineOver,
  seen,
  shown,
  stopWord,
  yieldTriangle,
  zebraAt,
} from "../core/paint.ts";
import { measured } from "../core/pavements.ts";
import { applies } from "../core/traffic.ts";
import { binary, net } from "./network-fixture.ts";

const map = new Int32Array(binary("positions")),
  before = (n: number) => ({ x: map[2 * n] / 10, z: map[2 * n + 1] / 10 }),
  nodes = map.length / 2;

test("Las marcas nuevas parten calles del mapa sin cambiar su número", () => {
  assert.equal(
    net.edges.length / 3,
    seen.total +
      seen.inserts.length +
      links.edges.length / 3 +
      mends.cuts.length / 2,
  );
  const old = new Uint32Array(binary("edges"));
  assert.equal(old.length / 3, seen.total);
  for (const [k, [edge, , , kind]] of seen.inserts.entries()) {
    const n = nodes + k,
      half = seen.total + k + 1;
    assert.equal(net.from(half), n);
    assert.equal(net.way(half)[0], net.way(edge)[0]);
    assert.equal(net.from(edge), old[3 * (edge - 1)]);
    assert.equal(
      net.controls.get(n)?.[2],
      ["crossing", "stop", "give_way", "traffic_signals"][kind],
    );
    assert.ok(net.len(half) > 0.5, `${edge} ${net.len(half)}`);
  }
});

test("Los nudos se mueven unos metros y no en la zona medida a mano", () => {
  let far = 0;
  for (let k = 0; k < seen.moved.length; k += 3) {
    const n = seen.moved[k],
      p = before(n),
      d = distance(p, net.node(n));
    assert.ok(d < 14, `${n} ${d}`);
    if (d > 6) far++;
    assert.ok(!measured(p), String(n));
  }
  assert.ok(far < seen.moved.length / 3 / 20, String(far));
  for (const [edge, x, z] of seen.inserts)
    assert.ok(!measured({ x: x / 10, z: z / 10 }), String(edge));
  // No street folds back on itself.
  const old = new Uint32Array(binary("edges"));
  const touched = new Set<number>();
  for (let k = 0; k < seen.moved.length; k += 3) touched.add(seen.moved[k]);
  for (let i = 1; i <= seen.total; i++) {
    const a = old[3 * (i - 1)],
      b = old[3 * (i - 1) + 1];
    if (!touched.has(a) && !touched.has(b)) continue;
    const p = before(a),
      q = before(b),
      { a: P, b: Q } = net.segment(i);
    const along = (q.x - p.x) * (Q.x - P.x) + (q.z - p.z) * (Q.z - P.z);
    assert.ok(along > 0, String(i));
  }
});

test("Cada paso medido cae en su calzada y cada línea en su llegada", () => {
  for (const [n, yaw, depth, from, to] of seen.zebras) {
    assert.equal(net.controls.get(n)?.[2], "crossing", String(n));
    assert.ok(depth >= 20 && depth <= 70 && to - from > 15, String(n));
    const z = zebraAt(n, (yaw * Math.PI) / 180)!,
      back = zebraAt(n, (yaw * Math.PI) / 180 + Math.PI)!;
    assert.equal(back.from, -z.to);
    assert.deepEqual(back.bars, [z.bars[1], z.bars[0]]);
  }
  for (const [i, , symbol] of seen.lines) {
    const control = applies(net, i);
    // Without room for the letters only the line is drawn.
    const kinds = symbol
      ? [["stop", "give_way"][symbol - 1]]
      : ["stop", "give_way"];
    assert.ok(kinds.includes(control![2]), String(i));
    const { from, to } = lineAt(i)!;
    assert.ok(to > from);
  }
});

test("Los semáforos quedan a la entrada del cruce y no en su centro", () => {
  assert.ok(seen.cleared.length > 20);
  for (const n of seen.cleared) assert.equal(net.controls.get(n), undefined);
  const lights = seen.inserts.filter((row) => row[3] === 3);
  assert.ok(lights.length > 20);
  const arrive = new Map<number, number[]>();
  for (let i = 1; i <= net.edges.length / 3; i++)
    for (const signed of [i, -i]) {
      const n = net.to(signed);
      if (n >= nodes) arrive.set(n, [...(arrive.get(n) ?? []), signed]);
    }
  for (const [k, row] of seen.inserts.entries()) {
    if (row[3] !== 3) continue;
    // It stops the cars of one direction only.
    const ways = arrive.get(nodes + k)!;
    assert.equal(ways.length, 2);
    assert.equal(ways.filter((i) => applies(net, i)).length, 1);
  }
});

test("Los anchos leídos en las fotos dejan pasar a los coches", () => {
  for (let k = 0; k < seen.widths.length; k += 2) {
    const r = net.data.roads[seen.widths[k]],
      w = width(r);
    assert.ok(w >= (r[4] ? 2.9 : 3.1) && w <= 24, `${r[0]} ${w}`);
    if (!r[4] && r[5] !== 1) assert.ok(w >= 4.2, `${r[0]} ${w}`);
  }
});

test("La palabra STOP y el triángulo se leen al llegar", () => {
  const word = stopWord().flat();
  assert.ok(Math.max(...word.map(([d]) => Math.abs(d))) < 1);
  assert.ok(Math.max(...word.map(([, q]) => Math.abs(q))) < 1.2);
  // The P only has strokes in the half furthest from the driver on its right.
  const right = word.filter(([, q]) => q > 1);
  assert.ok(right.length && right.every(([d]) => d < 0.2));
  // One corner of the triangle points at the driver.
  const [d, q] = yieldTriangle()
    .flat()
    .sort((a, b) => b[0] - a[0])[0];
  assert.ok(d > 1.5 && q === 0);
});

test("las líneas no atraviesan la calzada de otra calle", () => {
  // The arm that gives way at this roundabout of Maspalomas.
  const arm = lineOver(net, 242976)!,
    l = net.len(242976),
    half = width(net.way(242976)) / 2 - 0.17;
  assert.equal(arm(l - 0.3, -half, true), hidden);
  // The outer kerb goes on around it.
  assert.equal(arm(l - 0.3, half, true), shown);
  // On the main roads the line hardly ever stops.
  let broke = 0,
    hid = 0,
    total = 0;
  for (let i = 1; i < net.edges.length / 3; i += 40) {
    if (net.way(i)[3] > 2 || net.way(i)[8] || net.len(i) < 1) continue;
    const over = lineOver(net, i),
      q = width(net.way(i)) / 2 - 0.17;
    for (let s = 0.4; s < net.len(i); s += 1) {
      const state = over?.(s, q, true) ?? shown;
      total++;
      if (state === broken) broke++;
      if (state === hidden) hid++;
    }
  }
  assert.ok(total > 5000, String(total));
  assert.ok(broke > 0 && (broke + hid) / total < 0.05, `${broke} ${hid}`);
});

test("la línea central une las dos mitades de una carretera", () => {
  // The access to the motorway in Mogán: both halves end at the same node.
  const near = net.halves(84198, net.len(84198))!,
    far = net.halves(84198, 0)!;
  assert.ok(near < 0.6, String(near));
  assert.ok(far > near + 1, String(far));
  assert.equal(net.halves(59188, 5), undefined);
});
