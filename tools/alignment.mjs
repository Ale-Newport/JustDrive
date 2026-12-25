// Vertical alignment of every road on the island. The terrain model gives each
// street the bumps and steps of its 5 m squares. This tool turns the whole
// network into one smooth surface: every junction is a plane shared by its
// arms, and bridges and tunnels continue the slope of the road that reaches
// them. Run it after tools/joints.mjs, and tools/bumps.mjs afterwards.
// Usage: node --import tsx tools/alignment.mjs [--check] [--keep]
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
process.env.JD_PLAIN = "1";
const { net } = await import("../tests/network-fixture.ts");
const { Relief } = await import("../core/relief.ts");
const { Levels, headroom } = await import("../core/levels.ts");
const { width } = await import("../core/network.ts");
const { Alignment, encode, pieces } = await import("../core/alignment.ts");
const { surveyed } = await import("../core/pavements.ts");
const { roughness } = await import("../core/roughness.ts");
const file = "public/roads/alignment.bin",
  folder = ".cache/alignment/";
mkdirSync(folder, { recursive: true });
mkdirSync("public/roads", { recursive: true });
net.alignment = undefined;
net.relief = new Relief(
  JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
);
for (const f of readdirSync("public/relief"))
  if (f.endsWith(".bin"))
    net.relief.install(
      f,
      new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
    );
net.levels = new Levels(net);
net.profileStructures();
const total = net.edges.length / 3,
  nodes = net.pos.length / 2;
// Streets with a survey of their own keep it: the ones that somebody shaped by
// hand, and those of the measured district where the terrain is even enough.
const hand = new Uint8Array(total + 1),
  // The exercises take place here, or both kerbs were measured.
  taught = new Set([32196776, 158895468, 44886592, 159554256]),
  shaped = (i) => {
    if (
      taught.has(net.way(i)[0]) ||
      net.gc23.byEdge.has(i) ||
      net.bends.byEdge.has(i) ||
      net.bends.accessRoad(i) ||
      net.ramp.byEdge.has(i) ||
      net.ramp.approach(i) ||
      net.ramp.north.has(i)
    )
      return true;
    const { yaw } = net.segment(i);
    if (net.len(i) < 0.1 || net.way(i)[8]) return false;
    for (let k = 0; k <= 4; k++)
      for (const q of [-2, 0, 2]) {
        const p = net.point(i, k / 4),
          x = p.x - Math.sin(yaw) * q,
          z = p.z + Math.cos(yaw) * q;
        if (!surveyed(net, i, p)) return false;
        if (Math.abs(net.surfaceHeight(x, z) - net.approachHeight(x, z)) > 0.02)
          return true;
      }
    return false;
  },
  uneven = [];
for (let i = 1; i <= total; i++) {
  const inside = [net.from(i), net.to(i)].every((v) =>
    surveyed(net, i, net.node(v)),
  );
  if (shaped(i)) hand[i] = 2;
  else if (inside && !net.decks.has(i)) {
    hand[i] = 1;
    if (net.way(i)[3] > 13 || net.len(i) < 0.2) continue;
    for (const j of net.way(i)[4] ? [i] : [i, -i]) {
      const { step, bump } = roughness(net, j);
      if (step <= 0.04 && bump <= 0.07) continue;
      uneven.push(i);
      break;
    }
  }
}
// The new profile needs some metres on each side of a bump.
for (const i of uneven) {
  const open = [
      [net.from(i), 0],
      [net.to(i), 0],
    ],
    seen = new Set();
  hand[i] = 0;
  for (const [v, s] of open) {
    if (seen.has(v)) continue;
    seen.add(v);
    for (const j of net.levels.around(v)) {
      const e = Math.abs(j);
      if (hand[e] === 2) continue;
      hand[e] = 0;
      if (s + net.len(e) < 18) open.push([net.to(j), s + net.len(e)]);
    }
  }
}
for (let i = 1; i <= total; i++) hand[i] = Number(hand[i] > 0);

// Edges with their class, and four heights along each piece.
const edges = [],
  samples = [];
let first = 0;
for (let i = 1; i <= total; i++) {
  const l = net.len(i),
    r = net.way(i),
    n = pieces(l);
  edges.push(
    net.from(i),
    net.to(i),
    l,
    Math.cos(net.segment(i).yaw),
    Math.sin(net.segment(i).yaw),
    r[3],
    r[8],
    hand[i],
    width(r) / 2,
    n,
    first,
    net.levels.spans.has(i) ? 1 : 0,
  );
  first += n;
  for (let k = 0; k < n; k++)
    for (let m = 0; m < 4; m++)
      samples.push(
        l < 0.02
          ? net.roadHeight(net.node(net.from(i)), i)
          : net.roadHeight(net.point(i, (k + (m + 0.5) / 4) / n), i),
      );
}
// Nodes that a hand made street already fixes: height and slope around them.
const fixed = [];
for (let v = 0; v < nodes; v++) {
  const own = net.levels.around(v).filter((j) => hand[Math.abs(j)]);
  if (!own.length) continue;
  // The slope of the plane that fits best the first metres of those streets.
  let a = 1e-6,
    b = 0,
    c = 1e-6,
    p = 0,
    q = 0,
    h = 0;
  const { x, z } = net.node(v);
  for (const j of own) h += net.roadHeight({ x, z }, Math.abs(j)) / own.length;
  for (const j of own) {
    const l = net.len(j),
      d = Math.min(4, l);
    if (l < 0.3) continue;
    const e = net.point(j, d / l),
      yaw = net.segment(j).yaw,
      side = { x: x - Math.sin(yaw) * 2, z: z + Math.cos(yaw) * 2 },
      rows = [
        [e.x - x, e.z - z, net.roadHeight(e, Math.abs(j)) - h, 1],
        [side.x - x, side.z - z, net.roadHeight(side, Math.abs(j)) - h, 0.3],
      ];
    for (const [u, w, g, k] of rows) {
      const f = k / (u * u + w * w);
      a += f * u * u;
      b += f * u * w;
      c += f * w * w;
      p += f * u * g;
      q += f * w * g;
    }
  }
  const det = a * c - b * b;
  fixed.push(v, h, (p * c - q * b) / det, (q * a - p * b) / det);
}

// Places where two carriageways overlap have one height, and where one passes
// over the other there must be room for a lorry.
const couples = [],
  crossings = [];
const smooth = (t) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
for (let i = 1; i <= total; i++) {
  const l = net.len(i);
  if (l < 0.02) continue;
  const s = net.segment(i),
    r = net.way(i),
    ends = [net.from(i), net.to(i)],
    n = Math.max(1, Math.ceil(l / 4)),
    list = [];
  const reach = 17,
    x0 = Math.min(s.a.x, s.b.x) - reach,
    x1 = Math.max(s.a.x, s.b.x) + reach,
    z0 = Math.min(s.a.z, s.b.z) - reach,
    z1 = Math.max(s.a.z, s.b.z) + reach;
  for (const j of net.near(
    (s.a.x + s.b.x) / 2,
    (s.a.z + s.b.z) / 2,
    l / 2 + reach,
  )) {
    if (j === i || net.len(j) < 0.02) continue;
    const o = net.segment(j);
    if (
      Math.max(o.a.x, o.b.x) < x0 ||
      Math.min(o.a.x, o.b.x) > x1 ||
      Math.max(o.a.z, o.b.z) < z0 ||
      Math.min(o.a.z, o.b.z) > z1
    )
      continue;
    list.push(j);
    if (j < i) continue;
    const other = net.way(j);
    if (ends.includes(net.from(j)) || ends.includes(net.to(j))) continue;
    // Crossings at different levels, and those that the map forgot to join.
    const dx = s.b.x - s.a.x,
      dz = s.b.z - s.a.z,
      ex = o.b.x - o.a.x,
      ez = o.b.z - o.a.z,
      det = dx * ez - dz * ex;
    if (Math.abs(det) < 1e-6) continue;
    const t = ((o.a.x - s.a.x) * ez - (o.a.z - s.a.z) * ex) / det,
      u = ((o.a.x - s.a.x) * dz - (o.a.z - s.a.z) * dx) / det;
    if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    const layer = (e) => +(net.way(e)[12].layer ?? net.way(e)[8]) || 0;
    if (r[8] === other[8] && layer(i) === layer(j)) continue;
    const p = net.point(i, t),
      a = net.roadHeight(p, i),
      b = net.roadHeight(p, j);
    crossings.push(i, t, j, u, a - b, Math.sign(layer(i) - layer(j)));
  }
  if (hand[i]) continue;
  for (let k = 0; k <= n; k++) {
    const axis = net.point(i, k / n);
    // In the middle and near both edges.
    for (const side of [-1, 0, 1]) {
      const q = side * (width(r) / 2 - 0.3),
        p = {
          x: axis.x - Math.sin(s.yaw) * q,
          z: axis.z + Math.cos(s.yaw) * q,
        };
      let h;
      for (const j of list) {
        const { t, d } = net.project(p, j),
          half = width(net.way(j)) / 2;
        if (d > half + 0.4) continue;
        const shared = ends.find((v) => v === net.from(j) || v === net.to(j));
        if (shared !== undefined) {
          const o = net.node(shared);
          if (Math.hypot(o.x - p.x, o.z - p.z) < 1.5) continue;
          // The next stretch of the same street.
          if (net.levels.around(shared).length === 2) continue;
        }
        h ??= net.roadHeight(p, i);
        const apart = Math.abs(net.roadHeight(p, j) - h),
          [low, high] = shared === undefined ? [2.5, 3.5] : [3, 5],
          weight =
            (1 - smooth((apart - low) / (high - low))) *
            smooth((half + 0.4 - d) / 1.2) *
            (side ? 0.5 : 1);
        if (weight < 0.02) continue;
        const { a, yaw } = net.segment(j),
          along = (p.x - a.x) * Math.cos(yaw) + (p.z - a.z) * Math.sin(yaw),
          across = (p.z - a.z) * Math.cos(yaw) - (p.x - a.x) * Math.sin(yaw);
        couples.push(i, k / n, q, j, t, across, along - t * net.len(j), weight);
      }
    }
  }
}
writeFileSync(folder + "hand.bin", hand);
writeFileSync(folder + "edges.bin", Float64Array.from(edges));
writeFileSync(folder + "samples.bin", Float64Array.from(samples));
writeFileSync(folder + "fixed.bin", Float64Array.from(fixed));
writeFileSync(folder + "couples.bin", Float64Array.from(couples));
writeFileSync(folder + "crossings.bin", Float64Array.from(crossings));
console.log({
  tramos: total,
  piezas: first,
  "nudos fijos": fixed.length / 4,
  "alturas compartidas": couples.length / 8,
  "cruces a distinto nivel": crossings.length / 6,
});
execFileSync(
  ".venv/bin/python",
  ["geo/alignment.py", folder, String(nodes), String(headroom)],
  { stdio: "inherit" },
);
const read = (name) => {
  const b = readFileSync(folder + name);
  return new Float64Array(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  );
};
const flags = hand.map((v, k) => 2 * v + Number(net.decks.has(k))).slice(1),
  heights = [read("nodes.bin"), read("inner.bin")],
  solved = new Alignment(net, encode(net, ...heights, flags));
// The map ends some bridges short, over the edge of the road below. The next
// stretch belongs to the bridge as well.
const extended = [];
for (let j = 1; j <= total; j++) {
  const low = solved.strand(j);
  if (!low || low.deck || net.way(j)[8] || net.way(j)[3] > 14) continue;
  const n = Math.max(1, Math.ceil(low.l / 3));
  for (let k = 0; k <= n; k++)
    for (const q of [-low.half, 0, low.half]) {
      const u = (k * low.l) / n,
        x = low.x + u * low.c - q * low.s,
        z = low.z + u * low.s + q * low.c;
      for (const o of solved.around(x, z)) {
        if (flags[o.id - 1] || net.way(o.id)[8] || o.l > 50) continue;
        const v = (x - o.x) * o.c + (z - o.z) * o.s,
          w = (z - o.z) * o.c - (x - o.x) * o.s;
        if (v < -0.3 || v > o.l + 0.3 || Math.abs(w) > o.half + 0.4) continue;
        if (solved.height(o, x, z) - solved.height(low, x, z) < 2.5) continue;
        if (
          !o.ends.some((e) =>
            net.levels.around(e).some((i) => net.way(i)[8] > 0),
          )
        )
          continue;
        flags[o.id - 1] = 1;
        extended.push(o.id);
      }
    }
}
const data = gzipSync(encode(net, ...heights, flags), { level: 9 });
console.log({
  KB: Math.round(data.length / 1024),
  "puentes alargados": extended,
});
if (process.argv.includes("--check")) {
  const same = Buffer.compare(gunzipSync(data), gunzipSync(readFileSync(file)));
  if (same) {
    console.error(file + " no coincide");
    process.exit(1);
  }
} else writeFileSync(file, data);
