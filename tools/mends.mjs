// Junctions that the map lacks where two streets cross at the same height, and
// hairpins that it draws as one sharp corner. Each street is divided there and
// the hairpin gets the round end that a car needs to turn.
// Run it after geo/links.py and before tools/couples.mjs.
// Usage: node --import tsx tools/mends.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const { survey, seen } = await import("../core/paint.ts");
const { measured } = await import("../core/pavements.ts");
const file = "core/mends.json",
  read = (key) =>
    new Uint8Array(gunzipSync(readFileSync(`public/world/${key}.bin`))).buffer,
  data = JSON.parse(new TextDecoder().decode(read("network"))),
  base = { data, controls: new Map(), shifted: new Map(), wide: new Map() },
  [pos, edges] = survey(
    base,
    new Int32Array(read("positions")),
    new Uint32Array(read("edges")),
    seen,
    { nodes: [], cuts: [] },
  ),
  roads = base.data.roads,
  total = edges.length / 3,
  way = (i) => roads[edges[3 * i - 1]],
  ends = (i) => [edges[3 * i - 3], edges[3 * i - 2]],
  node = (v) => [pos[2 * v] / 10, pos[2 * v + 1] / 10],
  // Without a bridge or a tunnel both are on the ground, whatever layer the
  // map gives them.
  level = (r) => (r[8] ? `${r[8]},${+(r[12].layer ?? r[8]) || 0}` : "0");
// Places where each edge is divided: metres from its start and a new node.
const nodes = [],
  marks = new Map();
const mark = (i, t, n) => {
  if (!marks.has(i)) marks.set(i, []);
  marks.get(i).push([t, n]);
};
const place = (x, z) =>
  nodes.push([Math.round(10 * x), Math.round(10 * z)]) - 1;

// Streets that cross.
const cell = 80,
  grid = new Map(),
  around = new Map();
for (let i = 1; i <= total; i++) {
  const [a, b] = ends(i).map(node);
  for (const v of ends(i)) {
    if (!around.has(v)) around.set(v, []);
    around.get(v).push(i);
  }
  for (
    let x = Math.floor(Math.min(a[0], b[0]) / cell);
    x <= Math.max(a[0], b[0]) / cell;
    x++
  )
    for (
      let z = Math.floor(Math.min(a[1], b[1]) / cell);
      z <= Math.max(a[1], b[1]) / cell;
      z++
    ) {
      const k = x * 4096 + z;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i);
    }
}
const done = new Set(),
  // A deck of the airport car park that has no room below it.
  flat = new Set(["187175,212091"]);
let crossings = 0;
for (const list of grid.values())
  for (const [k, i] of list.entries()) {
    const [a, b] = ends(i),
      [p, q] = [node(a), node(b)],
      [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    for (const j of list.slice(k + 1)) {
      const [c, d] = ends(j);
      if (c === a || c === b || d === a || d === b) continue;
      const [r, s] = [node(c), node(d)],
        [ex, ez] = [s[0] - r[0], s[1] - r[1]],
        det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-6) continue;
      const t = ((r[0] - p[0]) * ez - (r[1] - p[1]) * ex) / det,
        u = ((r[0] - p[0]) * dz - (r[1] - p[1]) * dx) / det;
      if (t <= 0.001 || t >= 0.999 || u <= 0.001 || u >= 0.999) continue;
      const key = Math.min(i, j) * total + Math.max(i, j);
      if (done.has(key)) continue;
      if (level(way(i)) !== level(way(j)) && !flat.has(`${i},${j}`)) continue;
      done.add(key);
      const at = { x: p[0] + t * dx, z: p[1] + t * dz };
      if (measured(at)) continue;
      const n = place(at.x, at.z);
      mark(i, t, n);
      mark(j, u, n);
      crossings++;
      if (process.argv.includes("--list"))
        console.log(i, j, way(i)[1], way(j)[1], way(i)[3], way(j)[3], at);
    }
  }

// A corner of more than 150° between two pieces, with nothing else there. The
// turn keeps the corner as its far end: a circle as wide as the arms allow,
// at most 5 m of radius.
let hairpins = 0;
for (const [v, list] of around) {
  if (list.length !== 2 || list[0] === list[1]) continue;
  const a = node(v),
    arms = list.map((i) => {
      const [f, t] = ends(i),
        o = node(f === v ? t : f),
        l = Math.hypot(o[0] - a[0], o[1] - a[1]);
      return { i, l, u: [(o[0] - a[0]) / l, (o[1] - a[1]) / l] };
    });
  const [one, two] = arms;
  if (!(one.l > 0.3 && two.l > 0.3)) continue;
  const inner = Math.acos(
    Math.max(-1, Math.min(1, one.u[0] * two.u[0] + one.u[1] * two.u[1])),
  );
  if (inner > Math.PI - 2.62 || Math.min(one.l, two.l) >= 25) continue;
  if (measured({ x: a[0], z: a[1] })) continue;
  const r = Math.min(5, 0.6 * Math.min(one.l, two.l)),
    b = [one.u[0] + two.u[0], one.u[1] + two.u[1]],
    m = Math.hypot(...b);
  b[0] /= m;
  b[1] /= m;
  for (const { i, l, u } of arms) {
    // Side of the axis on which this arm leaves.
    const side = Math.sign(b[0] * u[1] - b[1] * u[0]) || 1,
      n = [-b[1] * side, b[0] * side];
    // Nodes from the corner outwards.
    const around = [45, 90].map((deg) => {
      const f = (deg * Math.PI) / 180,
        [c, s] = [Math.cos(f), Math.sin(f)];
      return place(
        a[0] + r * ((1 - c) * b[0] + s * n[0]),
        a[1] + r * ((1 - c) * b[1] + s * n[1]),
      );
    });
    const start = ends(i)[0] === v;
    // The order along the edge is what matters here.
    for (const [k, w] of around.entries()) {
      const t = ((k + 1) * 0.3 * r) / l;
      mark(i, start ? t : 1 - t, w);
    }
  }
  hairpins++;
}

const cuts = [];
for (const [i, list] of [...marks].sort(([a], [b]) => a - b)) {
  for (const [, n] of list.sort(([a], [b]) => b - a)) cuts.push(i, n);
}
// GC-500 in Maspalomas: the photograph has one lane each way and a third to
// join, and the map two lanes in each of two axes four metres apart.
const single = [11653, 11654, 124729, 124730];
const text = JSON.stringify({ nodes: nodes.flat(), cuts, single }) + "\n";
console.log({
  cruces: crossings,
  horquillas: hairpins,
  tramos: cuts.length / 2,
});
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== text) {
    console.error(file + " no está al día");
    process.exitCode = 1;
  }
} else writeFileSync(file, text);
