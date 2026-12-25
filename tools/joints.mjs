// Where a street joins a more important road both share the carriageway for
// some metres. There it runs at the height of that road, and then it climbs or
// goes down to its own profile without a step. It needs the ramps of the
// bridges, so run it after tools/levels.mjs.
// Usage: node --import tsx tools/joints.mjs [--check]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
// These corrections come before the alignment, which is solved from them.
process.env.JD_PLAIN = "1";
const { net } = await import("../tests/network-fixture.ts");
const { Relief } = await import("../core/relief.ts");
const { Levels, clearances } = await import("../core/levels.ts");
const { width } = await import("../core/network.ts");
const { stations } = await import("../core/grades.ts");
const { surveyed } = await import("../core/pavements.ts");
const file = "core/joints.json";
net.relief = new Relief(
  JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
);
for (const f of readdirSync("public/relief"))
  if (f.endsWith(".bin"))
    net.relief.install(
      f,
      new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
    );
const levels = new Levels(net, clearances, undefined, undefined, new Map());
net.levels = levels;
const total = net.edges.length / 3;
// The most important road keeps its height. A service road has the least.
const rank = (j) =>
  [6, 6, 5, 4, 3, 1, 1, 1, 0.5, 2.5, 2.5, 2.4, 2.2, 2, 0, 0][net.way(j)[3]] ??
  0;
// Slope of the ramp, where it is free to choose.
const usual = (kind) => (kind > 8 && kind < 11 ? 0.08 : kind < 5 ? 0.12 : 0.18);
const surface = (p) => {
  const ground = net.surfaceHeight(p.x, p.z);
  return ground + levels.at(p.x, p.z, ground);
};
const joined = new Map(),
  seen = new Set();
for (let e = 1; e <= total; e++) {
  const mine = rank(e);
  if (mine <= 0 || seen.has(e) || net.way(e)[8] || net.len(e) < 0.1) continue;
  if (surveyed(net, e, net.point(e, 0.5))) continue;
  // The next edge of the same street, where nothing else joins it.
  const follow = (i) => {
    const next = levels.around(net.to(i)).filter((j) => j !== -i);
    return next.length === 1 &&
      rank(next[0]) === mine &&
      !net.way(next[0])[8] &&
      net.len(next[0]) > 0.1
      ? next[0]
      : 0;
  };
  let first = -e;
  for (let j = follow(first), n = 0; j && Math.abs(j) !== e && n < 300; n++) {
    first = j;
    j = follow(first);
  }
  const path = [];
  let s = 0,
    last = 0;
  for (let i = -first; i; i = follow(i)) {
    const l = net.len(i),
      n = stations(l),
      id = Math.abs(i),
      moves = levels.moves(id);
    if (seen.has(id)) break;
    seen.add(id);
    last = i;
    for (let k = 0; k <= n; k++) {
      const place = i > 0 ? k : n - k,
        p = net.point(id, place / n),
        now = net.surfaceHeight(p.x, p.z) + (moves?.[place] ?? 0),
        q = { i: id, k: place, s: s + (k * l) / n, now, h: now, held: false };
      let near = 0.6;
      for (const j of net.near(p.x, p.z, 20)) {
        if (net.way(j)[8] || rank(j) <= Math.max(mine, 0.5)) continue;
        const { t, d } = net.project(p, j),
          off = d - width(net.way(j)) / 2;
        if (off >= near) continue;
        const h = surface(net.point(j, t));
        // One that passes below or above is not beside it.
        const ends = [net.from(j), net.to(j)],
          same = ends.includes(net.from(i)) || ends.includes(net.to(i));
        if (!same && Math.abs(h - now) > 3) continue;
        near = off;
        q.h = h;
        q.held = true;
      }
      path.push(q);
    }
    s += l;
  }
  if (!path.some((q) => q.held)) continue;
  // A ramp starts at the edge of the road that it crosses.
  const tail = path[path.length - 1];
  const from = path.find((q) => q.held),
    lead = levels.aside(-first),
    rear = levels.aside(-last);
  const place = (q) =>
    q === path[0] && from === q
      ? Math.min(lead, 4.5)
      : q === tail && q.held
        ? s - Math.min(rear, 4.5)
        : q.s;
  const spots = new Map(path.filter((q) => q.held).map((q) => [q, place(q)]));
  for (const q of [path[0], tail]) if (!q.held) spots.set(q, q.s);
  const fixed = path.filter((q) => spots.has(q)),
    steep = usual(net.way(e)[3]);
  for (const q of path) {
    if (spots.has(q)) continue;
    const k = Math.max(
        1,
        fixed.findIndex((f) => f.s >= q.s),
      ),
      a = fixed[k - 1],
      b = fixed[k],
      from = spots.get(a),
      to = Math.max(from + 0.5, spots.get(b)),
      at = Math.max(from, Math.min(to, q.s)),
      // As steep as it needs and no more.
      limit = Math.max(steep, Math.abs(b.h - a.h) / (to - from)),
      low = Math.max(a.h - limit * (at - from), b.h - limit * (to - at)),
      top = Math.min(a.h + limit * (at - from), b.h + limit * (to - at));
    q.h = Math.max(low, Math.min(top, q.now));
  }
  for (const q of path) {
    if (Math.abs(q.h - q.now) < 0.03) continue;
    let list = joined.get(q.i);
    if (!list)
      joined.set(q.i, (list = new Array(stations(net.len(q.i)) + 1).fill(0)));
    list[q.k] = q.h - q.now;
  }
}
// The ground that sticks out of a deck goes down with it. A street below keeps
// its own height, so a few rounds are needed near one.
const trimmed = new Set();
for (let round = 0; round < 4; round++) {
  net.levels = new Levels(net, clearances, undefined, undefined, joined);
  net.profileStructures();
  const trims = new Map();
  for (const [i, [a, b]] of net.decks) {
    if (net.way(i)[8] <= 0) continue;
    const l = net.len(i),
      n = stations(l),
      { yaw } = net.segment(i),
      half = (width(net.way(i)) / 2) * 0.9,
      inner = (v) => levels.around(v).every((j) => net.way(j)[8] > 0),
      start = inner(net.from(i)) ? 9 : 0,
      end = inner(net.to(i)) ? 9 : 0,
      values = new Array(n + 1).fill(0);
    // Every 2 m, also between the stations and at both sides.
    const m = Math.max(n, Math.ceil(l / 2));
    for (let k = 0; k <= m; k++) {
      const s = (k * l) / m,
        p = net.point(i, k / m);
      if (surveyed(net, i, p)) continue;
      const room = Math.min(0.45, (start + s) * 0.08, (end + l - s) * 0.08);
      for (const q of [-half, 0, half]) {
        const h =
          a +
          ((b - a) * k) / m -
          room -
          net.height(p.x - Math.sin(yaw) * q, p.z + Math.cos(yaw) * q);
        if (h > -0.05) continue;
        const u = (k * n) / m;
        for (const e of [Math.floor(u), Math.ceil(u)])
          values[e] = Math.min(values[e], h);
      }
    }
    // The street that arrives holds its own ground.
    if (!start) values[0] = 0;
    if (!end) values[n] = 0;
    if (!values.some(Boolean)) continue;
    trimmed.add(i);
    trims.set(i, values);
  }
  for (const [i, values] of trims) {
    const old = joined.get(i),
      before = net.levels.moves(i);
    joined.set(
      i,
      values.map((v, k) => {
        if (!v) return old?.[k] ?? 0;
        if (round) return v + (old?.[k] ?? 0);
        // The embankments that reach under the deck are part of its ground.
        const p = net.point(i, k / (values.length - 1));
        return v + Math.min(0, net.levels.at(p.x, p.z) - (before?.[k] ?? 0));
      }),
    );
  }
}
const steps = [],
  cm = [];
let previous = 0,
  metres = 0;
for (const [i, values] of [...joined].sort((a, b) => a[0] - b[0])) {
  let step = i - previous;
  for (; step >= 65535; step -= 65535) steps.push(65535);
  steps.push(step);
  previous = i;
  for (const v of values) cm.push(Math.round(v * 100));
  metres += net.len(i);
}
const pack = (typed) => Buffer.from(typed.buffer).toString("base64");
const text =
  JSON.stringify({
    total,
    steps: pack(Uint16Array.from(steps)),
    cm: pack(Int16Array.from(cm)),
  }) + "\n";
console.log({
  "tramos adaptados": joined.size,
  "tableros con terreno rebajado": trimmed.size,
  km: Math.round(metres / 1000),
  KB: Math.round(text.length / 1024),
});
if (process.argv.includes("--check")) {
  if (text !== readFileSync(file, "utf8")) {
    console.error(file + " no coincide");
    process.exit(1);
  }
} else writeFileSync(file, text);
