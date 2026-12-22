import { inner, outer, rampMarks, start } from "./ramal.ts";
import plan from "./diaz.json";
import { enclosed } from "./harald.ts";
import { coverage } from "./paint-area.ts";
import { indexPaint, type Mark } from "./markings.ts";
import type { Network, Point } from "./network.ts";

const [x, z] = plan.origin;
export const diaz = { x, z };
export const diazRing = new Set(plan.ring);
const arms = new Set(plan.arms);
const world = ([u, v]: number[]) => ({ x: x + u, z: z + v });
export const diazBeds = plan.beds.map((p) => ({ ...world(p), radius: p[2] }));
export const diazSides = plan.sides.map((row) => row.map(world));
export const diazOutline = diazSides.flat();
export const diazIsland = plan.island.map(world);
export const diazMarks = [...plan.marks] as Mark[];
// Blend the two converging shoulders into the exact painted limits of
// the ramp. Include the continuation in the contact index for a straddling car.
for (const [line, dx] of [
  [outer, -25.9],
  [inner, -18.68],
] as const) {
  diazMarks.push({
    a: [dx, 38.2],
    b: [line(start) - x, start - z],
    width: 0.2,
  });
}
const localMarks = diazMarks.concat(
  rampMarks
    .filter((m) => m.a[1] < start + 22)
    .map((m): Mark => ({
      a: [m.a[0] - x, m.a[1] - z],
      b: [m.b[0] - x, m.b[1] - z],
      width: m.width,
    })),
);
export function diazPost(id: number) {
  if (id === 447597884) return world([33.8, -28.4]);
  if (id === 2132236656) return world([-10.2, -48.98]);
  if (id === 11221206454) return world([-25.9, -36.3]);
}

export function diazUpper(way: number, p: Point) {
  return (
    Math.abs(p.x - x) < 46 &&
    Math.abs(p.z - z) < 58 &&
    (diazRing.has(way) || arms.has(way))
  );
}
export function diazPavement(way: number, p: Point) {
  return (
    diazUpper(way, p) && enclosed(p, diazOutline) && !enclosed(p, diazIsland)
  );
}
const paint = indexPaint(localMarks),
  share = coverage(localMarks);
export function diazPaint(p: Point) {
  return paint(p.x - x, p.z - z);
}
export function diazArea(p: Point, yaw: number, tread: number, scale = 1) {
  return share(p.x - x, p.z - z, yaw, tread, 0, scale);
}

// Both boundaries are ordered clockwise in map coordinates. Use the
// opposite face of the island, and leave the nine openings and both slip lanes clear.
function panels(row: Point[], sign: number) {
  return row.slice(1).flatMap((b, i) => {
    const a = row[i],
      d = Math.hypot(a.x - b.x, a.z - b.z),
      tx = (b.x - a.x) / d,
      tz = (b.z - a.z) / d;
    const count = Math.ceil(d / 1.6),
      length = d / count;
    return Array.from({ length: count }, (_, j) => ({
      x: a.x + j * length * tx,
      z: a.z + j * length * tz,
      tx,
      tz,
      nx: -tz * sign,
      nz: tx * sign,
      length,
      height: sign < 0 ? 0.17 : 0.14,
    }));
  });
}
export const diazKerbs = [
  ...panels([...diazIsland, diazIsland[0]], -1),
  ...diazSides.flatMap((row) => panels(row, 1)),
];

// Tabulate distance and invert it before evaluating the cubic and its
// derivative. Adjacent edges share tangents even at short, tight merges.
function makeLane(curve: number[][]) {
  const [a, b, c, d] = curve.map(world);
  const at = (t: number) => {
    const h = 1 - t;
    const value = (key: "x" | "z") =>
      h * h * h * a[key] +
      3 * t * h * h * b[key] +
      3 * t * t * h * c[key] +
      t * t * t * d[key];
    const slope = (key: "x" | "z") =>
      h * h * (b[key] - a[key]) +
      2 * h * t * (c[key] - b[key]) +
      t * t * (d[key] - c[key]);
    return {
      x: value("x"),
      z: value("z"),
      yaw: Math.atan2(slope("z"), slope("x")),
    };
  };
  const stations = [0],
    samples = 128;
  let p = at(0);
  for (let i = 1; i <= samples; i++) {
    const q = at(i / samples);
    stations.push(stations[i - 1] + Math.hypot(q.x - p.x, q.z - p.z));
    p = q;
  }
  const length = stations[samples];
  return {
    length,
    position: (f: number) => {
      const s = Math.max(0, Math.min(1, f)) * length;
      let l = 0,
        h = samples;
      while (h - l > 1) {
        const m = (l + h) >> 1;
        if (stations[m] > s) h = m;
        else l = m;
      }
      return at(
        (l + (s - stations[l]) / (stations[h] - stations[l])) / samples,
      );
    },
  };
}

// Never bind an old survey to a partially changed graph or to the
// underpass. Edge indices can change when a fresh PBF is imported.
export function diazLanes(net: Network) {
  const byEdge = new Map<number, ReturnType<typeof makeLane>>();
  const key = (way: number, a: Point, b: Point) =>
    [way, a.x, a.z, b.x, b.z].join("/");
  const edges = new Map(
    plan.edges.map((e) => [key(e.way, world(e.a), world(e.b)), e.curve]),
  );
  for (const i of net.near(x, z, 68)) {
    const way = net.way(i);
    if (way[8] || (!diazRing.has(way[0]) && !arms.has(way[0]))) continue;
    const { a, b } = net.segment(i);
    const curve = edges.get(key(way[0], a, b));
    if (curve) byEdge.set(i, makeLane(curve));
  }
  if (byEdge.size !== plan.edges.length) byEdge.clear();
  return byEdge;
}

// A wheel crossing one of the short OSM chords must not snap to the
// nearest ramp gradient. Fit a smooth upper deck to a local 5 m MDT
// lattice. Keep the existing road formation outside the transition.
export function diazGrade(net: Network) {
  const grid = Array.from({ length: 31 }, (_, j) =>
    Array.from({ length: 25 }, (_, i) =>
      net.groundHeight(x + (i - 12) * 5, z + (j - 15) * 5),
    ),
  );
  function weights(t: number) {
    return [
      (1 - t) ** 3 / 6,
      (4 - 6 * t * t + 3 * t ** 3) / 6,
      (1 + 3 * t + 3 * t * t - 3 * t ** 3) / 6,
      t ** 3 / 6,
    ];
  }
  return (X: number, Z: number, h: number) => {
    const u = (X - x) / 5,
      v = (Z - z) / 5;
    const amount = Math.max(0, Math.min(1, 10 - Math.abs(u), 13 - Math.abs(v)));
    if (amount <= 0) return h;
    const a = Math.floor(u),
      b = Math.floor(v),
      fx = weights(u - a),
      fz = weights(v - b);
    let y = 0;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        y += fx[i] * fz[j] * grid[b + 14 + j][a + 11 + i];
    return h + (y - h) * amount * amount * (3 - 2 * amount);
  };
}
