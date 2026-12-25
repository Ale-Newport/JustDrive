import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { angle } from "../core/network.ts";
import { Relief } from "../core/relief.ts";
import { net } from "./network-fixture.ts";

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

const allowed = (j: number) => j > 0 || !net.way(j)[4];
const heading = (j: number) =>
  net.segment(Math.abs(j)).yaw + (j < 0 ? Math.PI : 0);
// The street that goes on with the smallest turn.
const ahead = (j: number) => {
  let best = 0,
    least = 0.9;
  for (const k of levels.around(net.to(j))) {
    if (k === -j || !allowed(k)) continue;
    const turn = Math.abs(angle(heading(k) - heading(j)));
    if (turn < least) {
      least = turn;
      best = k;
    }
  }
  return best;
};
const behind = (j: number) => {
  let best = 0,
    least = 0.9;
  for (const k of levels.around(net.from(j))) {
    if (k === j || !allowed(-k)) continue;
    const turn = Math.abs(angle(heading(j) - heading(-k)));
    if (turn < least) {
      least = turn;
      best = -k;
    }
  }
  return best;
};
// A bridge or tunnel with some 40 m of street at both ends.
function run(j: number) {
  const path = [j];
  const grow = (next: () => number, add: (k: number) => void) => {
    for (let l = 0; l < 40;) {
      const k = next();
      if (!k || path.includes(k) || path.length > 120) return;
      add(k);
      if (!net.way(k)[8]) l += net.len(k);
    }
  };
  grow(
    () => ahead(path.at(-1)!),
    (k) => path.push(k),
  );
  grow(
    () => behind(path[0]),
    (k) => path.unshift(k),
  );
  return path;
}
// Largest error in height of the street that the game believes the car is on,
// at the speed of the road and with the same checks as a drive.
function leap(path: number[]) {
  let tracked = Math.abs(path[0]),
    tick = 0,
    worst = 0;
  for (const k of path) {
    const e = Math.abs(k),
      v = Math.max(30, net.way(e)[7] || 50) / 3.6,
      n = Math.max(1, Math.ceil((net.len(e) * 120) / v));
    for (let s = 0; s < n; s++, tick++) {
      const p = { ...net.point(k, (s + 0.5) / n, true), yaw: heading(k) };
      if (tick % 12 === 0 || net.changesLevel(p, tracked))
        tracked = Math.abs(net.nearest(p, 35, false, tracked).edge || tracked);
      worst = Math.max(
        worst,
        Math.abs(net.roadHeight(p, tracked) - net.roadHeight(p, e)),
      );
    }
  }
  return worst;
}

test("el coche no salta a la calle que pasa por encima o por debajo", () => {
  const done = new Set<number>(),
    lost: string[] = [];
  let runs = 0;
  for (let i = 1; i < net.edges.length / 3; i++) {
    if (!net.way(i)[8] || net.gc23.byEdge.has(i) || net.ramp.byEdge.has(i))
      continue;
    for (const j of [i, -i]) {
      if (!allowed(j) || done.has(j)) continue;
      const path = run(j);
      for (const k of path) done.add(k);
      runs++;
      const h = leap(path);
      if (h > 1) lost.push(`${i} ${h.toFixed(1)}`);
    }
  }
  assert.ok(runs > 700, String(runs));
  // The slip roads that the map begins inside a lane are ambiguous.
  assert.ok(lost.length < 25, `${lost.length} de ${runs}: ${lost.join(", ")}`);
});

test("la entrada de los túneles largos se sigue sin saltos", () => {
  // Taurito, Tiritaña, GC-210, GC-2 in La Aldea and Tenoya.
  for (const i of [59225, 43395, 82334, 205148, 185812]) {
    assert.ok(net.way(i)[8] < 0, String(i));
    assert.ok(leap(run(i)) < 1, String(i));
  }
});
