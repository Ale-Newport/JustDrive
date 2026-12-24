import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { Levels, clearances, headroom } from "../core/levels.ts";
import { measured } from "../core/pavements.ts";
import { Relief } from "../core/relief.ts";
import { bore, ceiling, lining } from "../core/tunnel.ts";
import { net } from "./network-fixture.ts";

// The game uses the 5 m terrain. The gaps are only valid with it.
net.relief = new Relief(
  JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
);
for (const f of readdirSync("public/relief"))
  if (f.endsWith(".bin"))
    net.relief.install(
      f,
      new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
    );
net.profileStructures();
const levels = net.levels!;

const crossing = (upper: number, lower: number) => {
  const p = net.segment(upper),
    q = net.segment(lower),
    dx = p.b.x - p.a.x,
    dz = p.b.z - p.a.z,
    ex = q.b.x - q.a.x,
    ez = q.b.z - q.a.z,
    t = ((q.a.x - p.a.x) * ez - (q.a.z - p.a.z) * ex) / (dx * ez - dz * ex);
  return { x: p.a.x + t * dx, z: p.a.z + t * dz };
};
const gap = (upper: number, lower: number) => {
  const c = crossing(upper, lower);
  return net.roadHeight(c, upper) - net.roadHeight(c, lower);
};

test("casi todos los cruces corregidos dejan pasar una guagua por debajo", () => {
  const gaps = clearances.map(([upper, lower]) => gap(upper, lower));
  const good = gaps.filter((g) => g > 4.5).length;
  assert.ok(clearances.length > 400);
  assert.ok(good / gaps.length > 0.88, good + " de " + gaps.length);
  // GC-1 over the GC-117 and the GC-60 over the GC-1.
  assert.ok(Math.abs(gap(678, 675) - headroom) < 1);
  assert.ok(Math.abs(gap(230, 83804) - headroom) < 1);
});

test("la zona medida de Siete Palmas conserva sus cotas", () => {
  for (const [upper, lower] of clearances)
    assert.ok(!measured(crossing(upper, lower)), upper + " " + lower);
  for (let x = 44700; x < 46400; x += 85)
    for (let z = 9900; z < 12100; z += 85) assert.equal(levels.at(x, z), 0);
});

test("las rampas no tienen escalones y las calles vecinas no se hunden", () => {
  let steps = 0,
    count = 0;
  for (const i of levels.edges) {
    const l = net.len(i);
    if (net.way(i)[8] || l < 3) continue;
    let last: number | undefined;
    for (let s = 0; s <= l; s += 1) {
      const p = net.point(i, s / l),
        h = levels.at(p.x, p.z);
      if (last !== undefined) {
        count++;
        if (Math.abs(h - last) > 0.3) steps++;
      }
      last = h;
    }
  }
  assert.ok(count > 30000, String(count));
  assert.ok(steps / count < 0.002, steps + " de " + count);
});

test("la trinchera termina en la boca del túnel", () => {
  assert.ok(levels.portals.length > 60);
  let flat = 0;
  for (const p of levels.portals) {
    const at = (u: number) =>
      levels.at(p.x + u * Math.cos(p.yaw), p.z + u * Math.sin(p.yaw));
    assert.ok(at(-0.3) < -1, JSON.stringify(p));
    if (at(1.2) > at(-0.3) + 1) flat++;
  }
  assert.ok(flat / levels.portals.length > 0.7, String(flat));
});

test("sin lista de cruces el terreno no cambia", () => {
  const none = new Levels(net, []);
  assert.equal(none.touches(51544, 24994), false);
  assert.equal(none.at(51544, 24994), 0);
  assert.ok(levels.at(51518, 25007) < -4);
});

test("la calle que pasa por encima no baja con la de abajo", () => {
  const moved = new Set(clearances.map((r) => (r[3] ? r[0] : r[1])));
  for (const [upper, lower, , mode] of clearances) {
    const other = mode ? lower : upper;
    if (moved.has(other) || net.way(other)[8]) continue;
    const c = crossing(upper, lower);
    assert.ok(
      Math.abs(levels.at(c.x, c.z)) < 2,
      other + " " + levels.at(c.x, c.z),
    );
  }
  // León y Castillo over the Avenida Marítima.
  const c = crossing(60570, 22242);
  assert.ok(Math.abs(levels.at(c.x, c.z)) < 0.3);
  assert.ok(gap(60570, 22242) > 4.5);
});

test("el techo de los túneles excavados queda bajo el suelo", () => {
  let lower = 0;
  for (const i of levels.tunnels) {
    const ends = lining(net, i);
    for (const h of ends) assert.ok(h >= 3.6 && h <= ceiling, i + " " + h);
    if (Math.min(...ends) < ceiling) lower++;
  }
  assert.ok(levels.tunnels.size > 150 && lower > 100, String(lower));
  const [from, to] = net.decks.get(22599)!,
    [a, b] = lining(net, 22599);
  for (const t of [0.2, 0.5, 0.8]) {
    const p = net.point(22599, t),
      roof = from + (to - from) * t + a + (b - a) * t;
    assert.ok(net.height(p.x, p.z) > roof + 0.4, String(t));
  }
});

test("la tierra que cierra la boca de un túnel no se dibuja", () => {
  const volume = bore(net, 22598),
    p = net.point(22598, 0.05),
    [floor] = net.decks.get(22598)!;
  const wall = (y: number): [number, number, number][] => [
    [p.x - 1, y, p.z],
    [p.x + 1, y, p.z],
    [p.x, y + 1, p.z],
  ];
  assert.equal(volume.blocks!(wall(floor + 0.5)), true);
  assert.equal(volume.blocks!(wall(floor + 4.8)), false);
});
