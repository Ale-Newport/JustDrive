import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "fflate";
import { exits } from "../core/exits.ts";
import { Fleet } from "../core/fleet.ts";
import { Loops, passable } from "../core/loops.ts";
import { distance, width } from "../core/network.ts";
import { Traffic } from "../core/traffic.ts";
import { net } from "./network-fixture.ts";

const loops = new Loops(
  net,
  gunzipSync(new Uint8Array(readFileSync("public/fleet/loops.bin"))),
);

test("cada recorrido guardado es un bucle cerrado y permitido", () => {
  assert.ok(loops.count > 9000);
  for (let n = 0; n < loops.count; n += 23) {
    const list = loops.edges(n);
    list.forEach((i, k) => {
      const next = list[(k + 1) % list.length];
      assert.ok(exits(net, i).includes(next), n + ": " + i + " → " + next);
      const r = net.way(i);
      assert.ok(r[4] || width(r) >= passable, "calle estrecha " + i);
    });
  }
});

test("los recorridos llegan a todos los municipios de la isla", () => {
  for (const [town, x, z] of [
    ["Las Palmas", 47290, 8446],
    ["Telde", 49031, 22899],
    ["Vecindario", 46624, 39396],
    ["Maspalomas", 33429, 49309],
    ["Mogán", 18837, 35457],
    ["Agaete", 21007, 11427],
    ["Gáldar", 25758, 6646],
    ["Arucas", 38611, 9566],
    ["Teror", 36191, 16141],
    ["San Mateo", 37646, 21622],
    ["Tejeda", 29492, 23157],
    ["La Aldea", 9695, 21967],
  ] as const) {
    const fleet = new Fleet(net, loops, 3);
    fleet.near({ x, z }, new Set());
    let passing = 0;
    for (const id of fleet.ids())
      if (
        loops.edges(id).some((i) => distance(net.point(i, 0.5), { x, z }) < 700)
      )
        passing++;
    assert.ok(passing >= 3, town + ": " + passing);
  }
});

test("un coche repite su recorrido con la misma identidad", () => {
  const fleet = new Fleet(net, loops, 3),
    p = { x: 46250, z: 10600 };
  fleet.near(p, new Set());
  let checked = 0;
  for (const id of fleet.ids()) {
    if (id % 9) continue;
    const start = fleet.pose(id, 0);
    // Move with the timetable and find the lap time.
    let last = start,
      lap = 0;
    for (let t = 1; t < 9000 && !lap; t++) {
      const now = fleet.pose(id, t);
      assert.equal(now.slot, id);
      assert.ok(distance(now, last) < 42, id + " salta en " + t);
      if (now.leg < last.leg) lap = t;
      last = now;
    }
    if (lap) checked++;
  }
  assert.ok(checked > 10);
});

const drive = (
  start: { x: number; z: number },
  seconds: number,
  density = 3,
) => {
  const traffic = new Traffic(net, density, 42),
    near = net.nearest(start, 400, true)!,
    p = net.point(near.edge, near.t, true),
    player = {
      ...p,
      x: p.x - 9 * Math.sin(p.yaw),
      z: p.z + 9 * Math.cos(p.yaw),
      v: 0,
    };
  traffic.fleet = new Fleet(net, loops, density);
  traffic.populate(player, 0);
  return { traffic, player, seconds };
};

test("ningún coche aparece, desaparece ni salta cerca del jugador", () => {
  for (const at of [
    { x: 46700, z: 8060 },
    { x: 46624, z: 39396 },
    { x: 49031, z: 22899 },
  ]) {
    const { traffic, player } = drive(at, 60);
    let known = new Map(traffic.agents.map((a) => [a.slot!, { ...a }]));
    assert.ok(known.size > 4);
    for (let k = 1; k <= 60 * 30; k++) {
      const t = k / 30;
      if (k % 30 === 0) traffic.populate(player, t);
      traffic.tick(1 / 30, t, player as never, 0);
      const now = new Map(traffic.agents.map((a) => [a.slot!, a]));
      assert.equal(now.size, traffic.agents.length, "número repetido");
      for (const [slot, a] of now) {
        const before = known.get(slot);
        if (before)
          assert.ok(distance(before, a) < a.v / 30 + 0.5, slot + " salta");
        else assert.ok(distance(a, player) > 170, slot + " aparece cerca");
      }
      for (const [slot, a] of known)
        if (!now.has(slot))
          assert.ok(distance(a, player) > 200, slot + " desaparece cerca");
      known = new Map([...now].map(([slot, a]) => [slot, { ...a }]));
    }
  }
});

test("un coche que deja la zona sigue su recorrido donde estaba", () => {
  const { traffic, player } = drive({ x: 46700, z: 8060 }, 0);
  const a = traffic.agents.find((a) => a.leg !== undefined)!,
    away = { ...player, x: a.x + 346 };
  const { x, z, slot } = a;
  traffic.populate(away, 0);
  const now = traffic.distant({ ...away, x: a.x + 350 }, 0);
  const same = now.find((g) => g.slot === slot);
  assert.ok(same && distance(same, { x, z }) < 3);
});

test("la vista de tráfico usa las mismas posiciones en las vías rectas y las guías de los barrios", () => {
  const out = { x: NaN, z: NaN, yaw: NaN };
  const edges = new Set([
    7892, 208466, 56649, 208467, 56600, -56601, -30839, 159652, 56859, -56862,
    63206, 33841,
  ]);
  for (let i = 1; i <= net.edges.length / 3; i += 131) {
    edges.add(i);
    if (!net.way(i)[4]) edges.add(-i);
  }
  for (const i of edges) {
    const sample = net.laneSampler(i);
    for (const t of [0, 0.07, 0.5, 0.99, 1, 0.14]) {
      sample(t, out);
      const { x, z, yaw } = net.point(i, t, true);
      assert.deepEqual(out, { x, z, yaw }, i + " · " + t);
    }
  }
});

test("la vista reutiliza coches entre imágenes sin tocar los de simulación, los guardados ni el orden de la flota", () => {
  const { traffic, player } = drive({ x: 46250, z: 10600 }, 0);
  const fleet = traffic.fleet!;
  const frame: ReturnType<Traffic["distant"]> = [];
  const snapshot = traffic.distant(player, 0);
  assert.ok(snapshot.length > 10);
  const copy = structuredClone(snapshot);
  const id = snapshot[0].slot;
  const assertFrame = (t: number) => {
    const expected = [...fleet.ids()]
      .filter((slot) => !traffic.agents.some((a) => a.slot === slot))
      .map((slot) => fleet.pose(slot, t))
      .filter((p) => distance(p, player) < 900);
    assert.equal(traffic.distant(player, t, frame), frame);
    assert.equal(frame.length, expected.length);
    for (let i = 0; i < expected.length; i++) {
      const { x, z, yaw, slot, edge, t, v, leg } = expected[i];
      assert.deepEqual(frame[i], { x, z, yaw, slot, edge, t, v, leg });
    }
  };
  assertFrame(0);
  const first = frame[0];
  assert.notEqual(first, snapshot[0]);
  assertFrame(0);
  assert.equal(first, frame[0]);
  assertFrame(0.001);
  assert.equal(first, frame[0]);
  fleet.delay(id, -119.5);
  for (const t of [1, 11, 45.1, 3600, -7200, 0]) assertFrame(t);
  traffic.populate(player, 1);
  assertFrame(1);
  fleet.fill(0);
  assertFrame(2);
  assert.deepEqual(frame, []);
  fleet.fill(1);
  fleet.near(player, new Set());
  assertFrame(3);
  assert.deepEqual(snapshot, copy);
  traffic.fleet = undefined;
  assert.equal(traffic.distant(player, 3, frame).length, 0);
});

test("la densidad baja usa menos coches de la misma flota", () => {
  const low = new Fleet(net, loops, 1),
    high = new Fleet(net, loops, 3);
  assert.ok(low.size > 2000 && low.size < high.size);
  low.near({ x: 46250, z: 10600 }, new Set());
  high.near({ x: 46250, z: 10600 }, new Set());
  for (const id of low.ids()) {
    const a = low.pose(id, 100),
      b = high.pose(id, 100);
    assert.deepEqual([a.x, a.z], [b.x, b.z]);
  }
});

test("Cada límite de carga y cada relevo conserva el resultado del recorrido completo", () => {
  const f = new Fleet(net, loops, 3, 42);
  for (const [x, z] of [
    [45820, 11408],
    [45269, 11906],
    [45513, 11270],
    [46482, 10207],
    [46405, 11765],
    [49031, 22899],
    [21007, 11427],
  ]) {
    const p = { x, z };
    for (let i = 0; i < loops.count; i++) {
      const d = loops.away(i, x, z);
      assert.equal(loops.within(i, x, z, 950), d < 950);
    }
    f.near(p, new Set());
    for (const id of f.ids()) {
      for (const t of [0, 0.008, 1, 16, 30.5, 90, 600, 3599, -40, 1.5]) {
        const reference = f.pose(id, t);
        for (const radius of [300, 900]) {
          const g = f.nearby(id, t, p, radius, radius === 900);
          if (distance(reference, p) < radius) assert.ok(g);
          if (g) assert.deepEqual(g, reference);
        }
      }
    }
  }
});

test("Al cambiar de densidad y salir del área se mantienen el orden de entrada, las bajas y el desfase", () => {
  const f = new Fleet(net, loops, 3, 42);
  const origin = net.point(26556, 0.25, true);
  const full = new Set<number>(),
    active = new Set<number>();
  let delayed = 0,
    phase = 0;
  for (const [j, offset] of [
    0, 20, 105, 159.9999, 160, 161, 330, 480, 2500, 3200, 0, 20, 0,
  ].entries()) {
    const p = { x: origin.x + offset, z: origin.z - offset * 0.001 };
    if (j === 4 || j === 6 || j === 11) {
      f.fill(j === 4 ? 0.6 : j === 6 ? 1 : 0);
      for (const id of full) if (id >= f.size) full.delete(id);
    }
    if (j === 12) f.fill(1);
    if (j === 9) active.clear();
    for (let id = 0; id < f.size; id++) {
      if (full.has(id)) {
        if (!active.has(id) && loops.away(id, p.x, p.z) > 1300) full.delete(id);
      } else if (loops.within(id, p.x, p.z, 950)) full.add(id);
    }
    f.near(p, active);
    assert.deepEqual([...f.ids()], [...full]);
    if (!j) {
      const first = [...full];
      active.add(first[0]);
      delayed = first[1];
      phase = f.pose(delayed, 240).t;
      f.delay(delayed, 240);
    }
    if (full.has(delayed)) assert.equal(f.pose(delayed, 0).t, phase);
  }
  assert.ok(full.has(delayed));
});
