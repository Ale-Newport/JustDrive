import assert from "node:assert/strict";
import test from "node:test";
import links from "../core/links.json" with { type: "json" };
import mends from "../core/mends.json" with { type: "json" };
import { begin, finish, tails } from "../core/mends.ts";
import { angle, restricted, width, type Way } from "../core/network.ts";
import { seen } from "../core/paint.ts";
import { measured } from "../core/pavements.ts";
import { roadMaterial } from "../core/surface.ts";
import { net } from "./network-fixture.ts";

const drawn = seen.total + seen.inserts.length,
  added = links.edges.length / 3,
  first = net.pos.length / 2 - mends.nodes.length / 2;

// Nodes from which one can arrive here, or that one can reach from here.
function reach(back: boolean) {
  const next: number[][] = [];
  const join = (a: number, b: number) => (next[a] ??= []).push(b);
  for (let i = 1; i <= net.edges.length / 3; i++) {
    const [a, b] = back ? [net.to(i), net.from(i)] : [net.from(i), net.to(i)];
    join(a, b);
    if (!net.way(i)[4]) join(b, a);
  }
  const done = new Uint8Array(net.pos.length / 2),
    stack = [net.from(20021)];
  done[stack[0]] = 1;
  while (stack.length)
    for (const v of next[stack.pop()!] ?? [])
      if (!done[v]) {
        done[v] = 1;
        stack.push(v);
      }
  return done;
}

test("Casi ninguna calle queda sin entrada o salida legal", () => {
  const there = reach(false),
    home = reach(true);
  let metres = 0;
  for (let i = 1; i <= net.edges.length / 3; i++)
    if (!there[net.to(i)] || !home[net.to(i)]) metres += net.len(i);
  // They were 53.9 km. What is left can only be reached on foot.
  assert.ok(metres < 6500, String(metres));
});

test("Los accesos recuperados son calles que se unen a las del mapa", () => {
  let inside = 0;
  for (let i = drawn + 1; i <= drawn + added; i++) {
    const r = net.way(i);
    assert.ok(r[0] > 0 && r[3] < 16, String(i));
    assert.ok(net.len(i) > 0.05 && net.len(i) < 400, `${i} ${net.len(i)}`);
    assert.ok(width(r) >= 2.6, String(i));
    // The surveyed district only gets a track at its edge and a short driveway.
    if (measured(net.point(i, 0.5))) inside += net.len(i);
  }
  assert.ok(inside < 210, String(inside));
});

test("Los recorridos no pasan por vías privadas ni de guaguas", () => {
  for (let seed = 1; seed <= 60; seed++)
    for (const i of net.practice(20021, seed, 9000, 1))
      assert.ok(!restricted(net.way(i)), `${seed} ${i}`);
});

test("Las pistas son de tierra y de un carril si el mapa no dice otra cosa", () => {
  let metres = 0;
  for (let i = 1; i <= net.edges.length / 3; i++) {
    const r = net.way(i);
    if (r[3] !== 15) continue;
    assert.ok(r[12].surface, String(i));
    if (roadMaterial(r[12].surface) === "asphalt") continue;
    assert.ok(width(r) <= 6.3, String(i));
    metres += net.len(i);
  }
  assert.ok(metres > 12000, String(metres));
});

test("Los tramos con doble sentido no cambian el resto de su calle", () => {
  const both = new Set(links.both);
  for (const i of links.both) assert.equal(net.way(i)[4], 0, String(i));
  // The neighbour that keeps one direction does not share the row.
  const rows = new Set(links.both.map((i) => net.edges[3 * i - 1]));
  for (let i = 1; i <= seen.total; i++)
    if (rows.has(net.edges[3 * i - 1])) assert.ok(both.has(i), String(i));
});

test("La GC-500 tiene un carril por sentido donde los ejes casi se tocan", () => {
  for (const i of mends.single) {
    assert.equal(net.way(i)[2], "GC-500");
    assert.equal(width(net.way(i)), 4);
    // The rest of the same street keeps its two lanes.
    assert.ok(net.data.roads.some((r) => r[0] === net.way(i)[0] && r[5] === 2));
  }
});

test("Los cruces unidos y las curvas cerradas pasan por sus nodos nuevos", () => {
  const ends = tails(drawn);
  for (let k = 0; k < mends.cuts.length; k += 2) {
    const n = first + mends.cuts[k + 1],
      half = drawn + added + k / 2 + 1;
    assert.equal(net.from(half), n);
    assert.equal(
      net.edges[3 * half - 1],
      net.edges[3 * mends.cuts[k] - 1],
      "misma calle",
    );
    assert.ok(net.len(half) > 0.1, `${half} ${net.len(half)}`);
    assert.ok(ends.get(mends.cuts[k])! <= half);
  }
  // Two streets meet at each junction that was missing.
  const uses = new Map<number, number>();
  for (let i = 1; i <= net.edges.length / 3; i++)
    for (const v of [net.from(i), net.to(i)])
      if (v >= first) uses.set(v, (uses.get(v) ?? 0) + 1);
  assert.equal(uses.size, mends.nodes.length / 2);
  assert.ok([...uses.values()].filter((n) => n >= 4).length >= 14);
  // Neither half of a rounded hairpin turns back at once.
  for (const [v, n] of uses) {
    if (n !== 2) continue;
    let e = net.head[v];
    const yaw: number[] = [];
    for (; e; e = net.next[e > 0 ? 2 * e : -2 * e + 1])
      yaw.push(net.point(e, 0).yaw);
    if (yaw.length === 2)
      assert.ok(Math.abs(angle(yaw[0] - yaw[1])) > 1.2, `${v} ${yaw}`);
  }
});

test("Una división coloca el nodo nuevo y conserva los dos extremos", () => {
  const row = [1, "", "", 6, 0, 2, 20, 50, 0, 0, 0, 0, {}, "", ""];
  const small = { data: { roads: [row] as unknown as Way[] } } as never as {
    data: typeof net.data;
  };
  const e = new Uint32Array([0, 1, 0]);
  const copies = begin({ data: small.data }, new Uint32Array(3 * seen.total));
  assert.ok(copies.both.size > 0 && copies.single.size > 0);
  const [pos, edges] = finish(
    small,
    new Int32Array([0, 0, 100, 0]),
    e,
    { both: new Map(), single: new Map() },
    { nodes: [50, 4], cuts: [1, 0] },
  );
  const n = 2 + links.nodes.length / 2,
    last = edges.length - 3;
  assert.deepEqual([...edges.slice(0, 3)], [0, n, 0]);
  assert.deepEqual([...edges.slice(last)], [n, 1, 0]);
  assert.deepEqual([...pos.slice(2 * n)], [50, 4]);
  // The two metres of this row are a mistake of the map.
  assert.equal(small.data.roads[0][6], 30);
});

test("La última arista de sentido único también estrecha la punta de su mediana", () => {
  // 0 -> 1 -> 2, with the last input edge arriving at the nose.
  // Both carriageways start 10 m away on the same side of node 1.
  const row: Way = [1, "", "", 6, 1, 1, 31, 50, 0, 0, 0, 0, {}, "", ""];
  const small = Object.assign(Object.create(net), {
    pos: new Int32Array([0, 0, 100, 0, 0, -20]),
    edges: new Uint32Array([1, 2, 0, 0, 1, 0]),
    lengths: new Float32Array([0, Math.hypot(10, 2), 10]),
    head: new Int32Array([2, 1, 0]),
    next: new Int32Array(6),
    approachOffsets: new Uint32Array([0, 0, 1, 2]),
    approachEdges: new Int32Array([2, 1]),
    data: { roads: [row] },
    sides: undefined,
  }) as typeof net;
  assert.equal(small.halves(2, 10), 0);
  assert.equal(small.halves(1, 0), 0);
  assert.ok(small.halves(2, 0)! > 1.9);
  assert.equal(small.halves(1, small.len(1)), 2);
  assert.equal(small.halves(-2, 10), undefined);
  assert.ok(small.point(2, 1, true).z > 1.3);
});

test("Las calzadas que se juntan se estrechan antes del nudo", () => {
  let joined = 0,
    close = 0;
  for (let i = 1; i <= net.edges.length / 3; i++) {
    const far = net.halves(i, 0);
    if (far === undefined) continue;
    const near = Math.min(far, net.halves(i, net.len(i))!);
    joined++;
    if (near < 12) close++;
  }
  // Also those with two lanes, which used to overlap.
  assert.ok(joined > 3500, String(joined));
  assert.ok(close > 0.75 * joined, `${close} de ${joined}`);
});
