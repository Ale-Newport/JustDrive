// Find the bridges and tunnels without headroom and write how much each
// crossing needs. Usage: node --import tsx tools/levels.mjs [--check]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
// These corrections come before the alignment, which is solved from them.
process.env.JD_PLAIN = "1";
const { net } = await import("../tests/network-fixture.ts");
const { Relief } = await import("../core/relief.ts");
const { Levels, clearances, headroom } = await import("../core/levels.ts");
const { grades } = await import("../core/grades.ts");
const { covered } = await import("../core/tunnel.ts");
const pavements = await import("../core/pavements.ts");
const opened = new Set(
  JSON.parse(readFileSync("core/grades.json", "utf8")).open,
);
// The survey did not reach the streets that the map draws as tunnels.
// Nor GC-3, which passes under the streets that it did reach.
const motorway = (p) =>
  p.lo && !net.way(p.lo)[3] && !net.way(p.lo)[8] && p.x < 45130 && p.z > 11980;
// Nor the driveway that the map draws one level below La Feria.
const sunken = (p) => p.lo && net.way(p.lo)[12].layer === "-1";
const measured = (p) =>
  pavements.measured(p) && !opened.has(p.lo) && !motorway(p) && !sunken(p);
const { width } = await import("../core/network.ts");
const file = "core/clearances.json";
net.relief = new Relief(
  JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
);
for (const f of readdirSync("public/relief"))
  if (f.endsWith(".bin"))
    net.relief.install(
      f,
      new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
    );
// Pairs of edges that cross on the plan without sharing a node.
const total = net.edges.length / 3,
  grid = new Map(),
  cell = 60;
for (let i = 1; i < total; i++) {
  const { a, b } = net.segment(i);
  for (
    let x = Math.floor(Math.min(a.x, b.x) / cell);
    x <= Math.floor(Math.max(a.x, b.x) / cell);
    x++
  )
    for (
      let z = Math.floor(Math.min(a.z, b.z) / cell);
      z <= Math.floor(Math.max(a.z, b.z) / cell);
      z++
    ) {
      const k = x * 4096 + z,
        list = grid.get(k);
      if (list) list.push(i);
      else grid.set(k, [i]);
    }
}
const seen = new Set(),
  pairs = [];
for (const list of grid.values())
  for (let m = 0; m < list.length; m++)
    for (let n = 0; n < m; n++) {
      const i = list[m],
        j = list[n],
        id = Math.min(i, j) * total + Math.max(i, j);
      const si = net.way(i)[8],
        sj = net.way(j)[8];
      if (seen.has(id)) continue;
      // Two bridges, one above the other, by their layer on the map.
      const layer = (k) => +(net.way(k)[12]?.layer ?? 1),
        both = si > 0 && sj > 0 ? layer(i) - layer(j) : 0;
      if (si === sj && !both) continue;
      const ends = [net.from(j), net.to(j)];
      if (ends.includes(net.from(i)) || ends.includes(net.to(i))) continue;
      const p = net.segment(i),
        q = net.segment(j);
      const dx = p.b.x - p.a.x,
        dz = p.b.z - p.a.z,
        ex = q.b.x - q.a.x,
        ez = q.b.z - q.a.z,
        det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-6) continue;
      const t = ((q.a.x - p.a.x) * ez - (q.a.z - p.a.z) * ex) / det,
        u = ((q.a.x - p.a.x) * dz - (q.a.z - p.a.z) * dx) / det;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      seen.add(id);
      const x = p.a.x + t * dx,
        z = p.a.z + t * dz;
      pairs.push(
        si > sj || both > 0 ? { hi: i, lo: j, x, z } : { hi: j, lo: i, x, z },
      );
    }
pairs.sort((a, b) => a.hi - b.hi || a.lo - b.lo);
// tools/joints.mjs adapts the streets that join afterwards.
const make = (list) => new Levels(net, list, undefined, undefined, new Map());
const gaps = (levels) => {
  net.levels = levels;
  net.profileStructures();
  return pairs.map(
    ({ hi, lo, x, z }) =>
      net.roadHeight({ x, z }, hi) - net.roadHeight({ x, z }, lo),
  );
};
const report = (list) => {
  const res = { "menos de 1 m": 0, "menos de 3 m": 0, "menos de 4,5 m": 0 };
  let good = 0;
  for (const g of list)
    if (g < 1) res["menos de 1 m"]++;
    else if (g < 3) res["menos de 3 m"]++;
    else if (g < 4.5) res["menos de 4,5 m"]++;
    else good++;
  return { ...res, bien: good };
};
const plain = gaps(make([]));
// A tunnel first dips on its own between its mouths. Those rows ask for no
// ramps outside. Only the rest of the height is excavated.
const dips = pairs
  .filter((p, n) => net.way(p.lo)[8] < 0 && plain[n] < headroom && !measured(p))
  .map((p) => [p.hi, p.lo, 0, 0]);
const none = gaps(make(dips));
const fast = (i) => [0, 1, 9, 10].includes(net.way(i)[3]);
// Two motorways have room for long ramps. A side street does not.
const deepest = (hi, lo) => (fast(hi) && fast(lo) ? 13 : 11);
let rows = [];
const change = (hi, lo) =>
  Number(net.way(hi)[8] > 0 && !net.way(lo)[8] && fast(lo) && !fast(hi));
for (const [n, { hi, lo, x, z }] of pairs.entries()) {
  const need = headroom - none[n];
  if (measured({ x, z, lo })) continue;
  if (need < 0.6) {
    if (net.way(lo)[8] < 0 && plain[n] < headroom) rows.push([hi, lo, 0, 0]);
    continue;
  }
  // The upper road rises over a motorway. A tunnel always goes down.
  rows.push([
    hi,
    lo,
    Math.round(Math.min(need, deepest(hi, lo)) * 10) / 10,
    change(hi, lo),
  ]);
}
// Neighbouring crossings share their ramps. Ask for the missing metres again
// and keep the best attempt.
const score = (list) =>
  list.reduce(
    (v, g, n) => v + (measured(pairs[n]) ? 0 : Math.max(0, 4.6 - g) ** 2),
    0,
  );
let now = gaps(make(rows)),
  best = score(now),
  chosen = rows;
for (let k = 0; k < 6; k++) {
  const next = new Map(rows.map((r) => [r[0] + "," + r[1], r]));
  pairs.forEach((p, n) => {
    if (measured(p) || now[n] > 4.7) return;
    const id = p.hi + "," + p.lo,
      old = next.get(id) ?? [p.hi, p.lo, 0, change(p.hi, p.lo)];
    const metres = Math.min(
      deepest(p.hi, p.lo),
      old[2] + 0.8 * (headroom - now[n]),
    );
    // After several attempts the other road moves instead.
    const mode =
      k === 3 && now[n] < 2 && net.way(p.hi)[8] > 0 && !net.way(p.lo)[8]
        ? 1 - old[3]
        : old[3];
    next.set(id, [p.hi, p.lo, Math.round(metres * 10) / 10, mode]);
  });
  const trial = [...next.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    result = gaps(make(trial)),
    value = score(result);
  console.log(
    "vuelta",
    k + 1,
    value.toFixed(0),
    JSON.stringify(report(result)),
  );
  now = result;
  // Continue from every attempt, but only store the best one.
  rows = trial;
  if (value < best) {
    best = value;
    chosen = trial;
  } else if (k >= 3) break;
}
rows = chosen;
// Where not even a deep trench separates two roads they stay on the ground.
{
  const result = gaps(make(rows)),
    lost = new Set(
      pairs.filter((_, n) => result[n] < 3).map((p) => p.hi + "," + p.lo),
    );
  rows = rows.map((r) =>
    r[2] > 8 && lost.has(r[0] + "," + r[1]) ? [r[0], r[1], 0, 0] : r,
  );
}
// Steps left in the streets around the ramps. Where one is higher than 60 cm,
// try the crossing the other way round and keep it if everything improves.
// The corrections of the slope of each street are no steps.
const own = grades(net);
const corrected = (i, t) => {
  const list = own.get(i);
  if (!list) return 0;
  const k = Math.min(list.length - 2, Math.floor(t * (list.length - 1)));
  return list[k] + (list[k + 1] - list[k]) * (t * (list.length - 1) - k);
};
const every = Array.from({ length: total - 1 }, (_, k) => k + 1);
const steps = (levels, edges = every) => {
  const res = [];
  for (const i of edges) {
    if (net.way(i)[8] || levels.spans.has(i)) continue;
    const { a, b } = net.segment(i),
      l = net.len(i);
    if (l < 2 || (!levels.touches(a.x, a.z) && !levels.touches(b.x, b.z)))
      continue;
    let last,
      most = 0,
      at;
    for (let s = 0; s <= l; s++) {
      const p = net.point(i, s / l),
        h = levels.at(p.x, p.z) - corrected(i, s / l);
      if (last !== undefined && Math.abs(h - last) > most) {
        most = Math.abs(h - last);
        at = p;
      }
      last = h;
    }
    if (most > 0.4) res.push({ i, most, x: at.x, z: at.z });
  }
  return res.sort((a, b) => b.most - a.most);
};
const roughness = (list) => list.reduce((v, s) => v + (s.most / 0.4) ** 2, 0);
{
  let levels = make(rows),
    value = score(gaps(levels));
  const bumps = steps(levels);
  const tried = new Set();
  for (const bump of bumps.filter((s) => s.most > 0.6))
    for (const [n, { hi, lo, x, z }] of pairs.entries()) {
      const id = hi + "," + lo,
        k = rows.findIndex((r) => r[0] === hi && r[1] === lo);
      if (k < 0 || tried.has(id) || Math.hypot(x - bump.x, z - bump.z) > 90)
        continue;
      // A tunnel cannot rise and a street on the ground has no deck to lift.
      if (net.way(hi)[8] <= 0 || net.way(lo)[8]) continue;
      tried.add(id);
      const metres = Math.min(
        deepest(hi, lo),
        Math.max(0.6, headroom - none[n]),
      );
      // Its ramps do not reach further than this.
      const near = [...new Set(net.near(x, z, 420))];
      let rough = roughness(steps(make(rows), near));
      for (const row of [
        [hi, lo, Math.round(metres * 10) / 10, 1 - rows[k][3]],
        [hi, lo, 0, rows[k][3]],
      ]) {
        const trial = rows.map((r, j) => (j === k ? row : r));
        const next = make(trial),
          gap = score(gaps(next)),
          left = roughness(steps(next, near));
        if (gap + left >= value + rough - 1) continue;
        console.log(
          "cambio",
          row.join(),
          (value + rough).toFixed(0),
          "→",
          (gap + left).toFixed(0),
        );
        rows = trial;
        value = gap;
        rough = left;
      }
    }
  rows = rows.filter((r) => r[2] > 0 || net.way(r[1])[8] < 0);
}
// An underpass that dips on its own can still show its ceiling above the
// street for many metres. Then the road goes down before the mouth instead.
{
  const under = new Map();
  for (const [, lo, metres] of rows)
    if (!metres && net.way(lo)[8] < 0) under.set(net.way(lo)[0], []);
  for (let i = 1; i < total; i++) under.get(net.way(i)[0])?.push(i);
  const bare = (edges) => {
    let res = 0;
    for (const i of edges) {
      const l = net.len(i),
        n = Math.max(1, Math.round(l / 2));
      if (l < 0.1 || net.way(i)[8] >= 0) continue;
      for (let k = 0; k < n; k++)
        if (!covered(net, i, ((k + 0.5) * l) / n)) res += l / n;
    }
    return res;
  };
  let levels = make(rows),
    value = score(gaps(levels));
  for (const [way, edges] of under) {
    let open = bare(edges);
    if (open < 40) continue;
    const { x, z } = net.point(edges[0], 0.5),
      near = [...new Set(net.near(x, z, 900))],
      rough = roughness(steps(levels, near));
    for (const metres of [3, 4.2, 5.6]) {
      const trial = rows.map((r) =>
        net.way(r[1])[0] === way && !r[3] ? [r[0], r[1], metres, 0] : r,
      );
      const next = make(trial),
        gap = score(gaps(next)),
        left = bare(edges);
      if (left > 0.6 * open || gap > value + 0.5) continue;
      if (roughness(steps(next, near)) > rough + 1) continue;
      console.log(
        "acceso",
        net.way(edges[0])[1] || edges[0],
        metres,
        open.toFixed(0),
        "→",
        left.toFixed(0),
      );
      rows = trial;
      levels = next;
      value = gap;
      open = left;
    }
    gaps(levels);
  }
}
const text = "[\n" + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n";
console.log("cruces", pairs.length, "corregidos", rows.length);
console.log("antes", report(plain));
if (process.argv.includes("--check")) {
  if (text.replace(/\s/g, "") !== JSON.stringify(clearances))
    throw Error("core/clearances.json no corresponde al mapa actual");
} else writeFileSync(file, text);
const t = performance.now();
const levels = make(rows);
console.log("preparación", (performance.now() - t).toFixed(0), "ms");
const after = gaps(levels);
console.log("después", report(after));
if (process.argv.includes("--list"))
  pairs.forEach(({ hi, lo, x, z }, n) => {
    if (after[n] < 4.5)
      console.log(
        hi,
        net.way(hi)[1] || net.way(hi)[2],
        "|",
        lo,
        net.way(lo)[1] || net.way(lo)[2],
        plain[n].toFixed(1),
        "→",
        after[n].toFixed(1),
        Math.round(x) + "," + Math.round(z),
      );
  });
const left = steps(levels);
console.log(
  "escalones de más de 0,4 m",
  left.length,
  left.slice(0, 5).map((s) => s.i + " " + s.most.toFixed(1)),
);
// Steepest street among those that move.
let steep = 0,
  worst = 0,
  over = 0;
for (const i of levels.edges) {
  const l = net.len(i);
  if (l < 6 || net.way(i)[8]) continue;
  const p = net.point(i, 0),
    q = net.point(i, 1);
  const change =
    (levels.at(q.x, q.z) -
      corrected(i, 1) -
      levels.at(p.x, p.z) +
      corrected(i, 0)) /
    l;
  if (Math.abs(change) > 0.12) over++;
  if (Math.abs(change) > steep) {
    steep = Math.abs(change);
    worst = i;
  }
}
console.log(
  "pendiente añadida máxima",
  steep.toFixed(2),
  worst,
  "sobre 12 %:",
  over,
);
