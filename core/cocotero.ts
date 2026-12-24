import type { Network, Point, Pose } from "./network.ts";
import type { Mark } from "./markings.ts";
import type { Parked } from "./parking.ts";
import { at, frame } from "./light-frame.ts";
import { local } from "./mimosa-grid.ts";
import { forkLetters } from "./stop-letters.ts";
import { blend, ease, interpolate } from "./profile.ts";
import { MarkedStop } from "./marked-stop.ts";
import { acaciaAxis, acaciaWalks } from "./acacia.ts";
import survey from "./cocotero.json";

type Pair = [number, number];
// Metres east and south of the OSM node inside the hatched island.
const [x0, z0] = survey.origin;
export const cocoteroCentre = { x: x0, z: z0, yaw: 0 };
export const nearCocotero = (p: Point) =>
  p.x > 45964 && p.x < 46018 && p.z > 9752 && p.z < 9818;
const plan = (e: number, s: number) => local({ x: x0 + e, z: z0 + s });
export const cocoteroWay = 46245991,
  boschWay = 178662846,
  islandWay = 197026472;

const median = (values: number[]) => {
  const row = values.slice().sort((a, b) => a - b);
  return (row[(row.length - 1) >> 1] + row[row.length >> 1]) / 2;
};
type Stroke = [number, number, number, number, number];
const flights = survey.flights as unknown as {
  strokes: Record<string, Stroke | null>;
  curves: Record<string, (Pair | null)[]>;
  words: [number, number, number, number][];
}[];
const stroke = (name: string) => {
  const rows = flights.flatMap((f) => f.strokes[name] ?? []);
  return [0, 1, 2, 3, 4].map((k) =>
    median(rows.filter((_, i) => i % 5 === k)),
  ) as Stroke;
};
// The tracer returns the edge next to the lane. Move it half a line inwards.
const edging = (name: string, shift: number) =>
  flights[0].curves[name].map((_, i): Pair => {
    const rows = flights.flatMap((f) =>
      f.curves[name][i] ? [f.curves[name][i]!] : [],
    );
    return [
      median(rows.map((r) => r[0])),
      median(rows.map((r) => r[1])) + shift,
    ];
  });

export const cocoteroPaint: Mark[] = [];
const line = (a: Pair, b: Pair, width = 0.15) =>
  cocoteroPaint.push({ a: plan(...a), b: plan(...b), width });
const chain = (row: Pair[], width?: number) => {
  for (let i = 1; i < row.length; i++) line(row[i - 1], row[i], width);
};

// Edges of the island: towards Cocotero, towards Bosch and the two bars.
const north = edging("north", 0.08),
  south = edging("south", -0.08);
const nose: Pair = [-5.05, 5.7];
const west: Pair[] = [
  [-3.2, -1.62],
  [-3.24, 0],
  [-3.66, 1.75],
  [-4.15, 3.72],
  nose,
];
const tip: Pair = [5.45, -4.68];
const heel: Pair = [4.32, 5.62];
const east: Pair[] = [tip, [5.2, -3.1], [5, -0.7], [4.62, 2.3], heel];
const rimN: Pair[] = [west[0], ...north.slice(1), tip],
  rimS: Pair[] = [nose, ...south.slice(1), heel];
for (const row of [west, rimN, rimS, east]) chain(row, 0.16);
export const cocoteroIsland: Pair[] = [
  ...rimN,
  ...east.slice(1),
  ...rimS.slice(1, -1).reverse(),
  ...west.slice(1).reverse(),
];
export function onIsland(e: number, s: number) {
  let hit = false;
  let [u, v] = cocoteroIsland.at(-1)!;
  for (const [a, b] of cocoteroIsland) {
    if (v > s !== b > s && e < u + ((a - u) * (s - v)) / (b - v)) hit = !hit;
    u = a;
    v = b;
  }
  return hit;
}
// End every stripe on the outline. The fitted ends run into the edge lines.
for (const name of ["h0", "h1", "h2", "h3", "h4"]) {
  const [e, s, u, v] = stroke(name);
  const mid = [(e + u) / 2, (s + v) / 2];
  const ends = [
    [e, s],
    [u, v],
  ].map(([a, b]): Pair => {
    const p = (k: number): Pair => [blend(mid[0], a, k), blend(mid[1], b, k)];
    let lo = 0,
      hi = 1.5;
    for (let j = 0; j < 24; j++) {
      const k = (lo + hi) / 2;
      if (onIsland(...p(k))) lo = k;
      else hi = k;
    }
    return p(lo);
  });
  line(ends[0], ends[1], 0.45);
}
// The last stripe bends and the two corners are solid. Read by eye.
chain(
  [
    [2.95, -2.45],
    [4.15, -2.15],
    [4.95, -1.3],
  ],
  0.4,
);
line([5.3, -4.4], [5.08, -3.75], 0.3);
line([-4.95, 5.5], [-4.4, 4.85], 0.36);
line([-4.02, 3.95], [-3.86, 4.62], 0.3);
line([-3.86, 4.62], [-3.15, 4.58], 0.24);
// Line between the two exits, from the crossing to the nose.
{
  const [e, s] = stroke("split");
  line([e, s], nose, 0.14);
}

// Both exits of Hortensia end at their own bar since the 2021 flight. In
// 2018 the bar was across the arm that comes from Gomez Bosch instead.
const bar = (name: string, yaw: number) => {
  const [e, s, u, v] = stroke(name),
    width = 0.45;
  // Leave the width of the gutter free at both ends.
  const t = 0.1 / Math.hypot(u - e, v - s);
  line(
    [blend(e, u, t), blend(s, v, t)],
    [blend(u, e, t), blend(v, s, t)],
    width,
  );
  return {
    x: x0 + (e + u) / 2,
    z: z0 + (s + v) / 2,
    yaw,
    width,
    half: Math.hypot(u - e, v - s) / 2,
  };
};
const [e0, s0, e1, s1] = stroke("east");
export const cocoteroBars = [
  bar("west", -Math.PI / 2),
  bar("east", Math.atan2(e0 - e1, s1 - s0)),
];
for (const [k, [e, s]] of [
  [-5.3, 1.35],
  [1.2, 6.4],
].entries()) {
  const axis = {
    x: x0 + e,
    z: z0 + s,
    yaw: k ? cocoteroBars[1].yaw : -Math.PI / 2,
  };
  // The newest image is the sharpest one for the letters.
  const [a, b, c, d] = flights[0].words[k];
  for (const [i, letter] of forkLetters.entries()) {
    const path = letter
      .split(" ")
      .map((p) =>
        local(
          at(
            (a + b) / 2 + (2 - Number(p[1])) * 0.39,
            (c + d) / 2 + (Number(p[0]) - 1 + (i - 1.5) * 3.1) * 0.19,
            axis,
          ),
        ),
      );
    for (let j = 1; j < path.length; j++)
      cocoteroPaint.push({ a: path[j - 1], b: path[j], width: 0.13 });
  }
}

// Crossings of the two exits. Traffic runs towards positive stations.
const along = (e: number, s: number, yaw: number) =>
  frame({ x: x0 + e, z: z0 + s }, { ...cocoteroCentre, yaw });
const cocoYaw = Math.atan2(-3.71, -3.92);
export const cocoteroWalks = [
  {
    node: 4278485257,
    at: [-9.9, -8.3],
    yaw: cocoYaw,
    rows: ["coco0", "coco1", "coco2"].map((n) => stroke(n)),
    lip: [-2.2, 1.2],
    bars: [stroke("cocoBar")],
  },
  {
    node: 1890121044,
    at: [5.8, 16.9],
    yaw: Math.PI / 2,
    // 2018 has the crossing half a metre further north. Use the others.
    rows: [3.92, 5.03, 6.02, 7, 8.05, 8.98].map((e): Stroke => [
      e,
      14.49,
      e,
      19.76,
      0.45,
    ]),
    lip: [-9.7, -3.4],
    bars: [
      [3.54, 12.83, 6.16, 12.85, 0.42],
      [6.82, 12.86, 9.58, 12.88, 0.42],
    ] as Stroke[],
  },
].map(({ node, at: [e, s], yaw, rows, lip, bars }, i) => {
  const ends = rows.map((r) => [
    along(r[0], r[1], yaw),
    along(r[2], r[3], yaw),
  ]);
  // The three stripes of Cocotero are level. A car hides two of them in
  // the newest image, so take the ends from the clean one.
  const [near, far] = [0, 1].map((k) => {
    const u = i ? ends.map((r) => r[k].u) : [ends[0][1 - k].u];
    return median(u);
  });
  const mid = (near + far) / 2,
    centre = (lip[0] + lip[1]) / 2;
  const axis = at(mid, centre, { ...cocoteroCentre, yaw });
  const put = (u: number, q: number) => local(at(u, q, axis));
  const marks: Mark[] = ends.map(([a, b]) => ({
    a: put(near - mid, (a.q + b.q) / 2 - centre),
    b: put(far - mid, (a.q + b.q) / 2 - centre),
    width: 0.46,
  }));
  const stops: Mark[] = bars.map(([e, s, u, v, width]) => ({
    a: plan(e, s),
    b: plan(u, v),
    width: Math.min(width, 0.42),
  }));
  // Measured from the graph node, where the approach link ends.
  const [a, b, c, d] = bars[0];
  const setback =
    along(e, s, yaw).u - along((a + c) / 2, (b + d) / 2, yaw).u + 0.21;
  cocoteroPaint.push(...marks, ...stops);
  return {
    node,
    axis,
    half: (lip[1] - lip[0]) / 2,
    u: 0,
    marks,
    stops,
    setback,
    setbacks: [setback, setback],
  };
});

// Arrows of the two southbound lanes. The right-hand one also turns into
// Cocotero. Strokes simplify the heads. One dash survives between them.
function arrow(p: Pose, stem: number, head: number, branch: boolean) {
  const put = (u: number, q: number) => local(at(u, q, p));
  const mark = (u: number, q: number, v: number, r: number, width: number) =>
    cocoteroPaint.push({ a: put(u, q), b: put(v, r), width });
  mark(0, 0, stem, 0, 0.16);
  for (let j = 0; j < 6; j++)
    mark(
      stem + (head * j) / 6,
      0,
      stem + (head * (j + 1)) / 6,
      0,
      0.86 * (1 - (j + 0.5) / 6),
    );
  if (!branch) return;
  mark(0.55, 0, 1.55, 0.5, 0.3);
  for (let j = 0; j < 5; j++)
    mark(
      0.75 + 0.2 * j,
      0.52 + 0.12 * j,
      2.65 - 0.2 * j,
      0.52 + 0.12 * j,
      0.13,
    );
}
arrow({ x: 46003.42, z: 9771.95, yaw: 1.836 }, 3, 1.95, true);
arrow({ x: 46006.4, z: 9772.8, yaw: 1.862 }, 2.95, 1.75, false);
line([12.25, -19.7], [11.82, -17.75], 0.12);

// Graph links with their local origin and heading, used at the seams.
const cut = (
  e: number,
  s: number,
  u: number,
  v: number,
  d: number,
  q: number,
) => {
  const p = at(d, q, { x: x0 + e, z: z0 + s, yaw: Math.atan2(v - s, u - e) });
  return [p.x - x0, p.z - z0] as Pair;
};
const ends = {
  cocotero: { edge: 33841, d: 15 },
  north: { edge: 63207, d: 9 },
  south: { edge: 63212, d: 7 },
};
const coco = (q: number) => cut(-9.9, -8.3, -36.5, -32.3, ends.cocotero.d, q);
const top = (q: number) => cut(17.6, -36.6, 12, -22.1, ends.north.d, q);
const foot = (q: number) => cut(5.8, 16.9, 6.4, 28.8, ends.south.d, q);
export function cocoteroTrim(i: number, length: number) {
  if (i === ends.cocotero.edge) return { start: ends.cocotero.d, end: length };
  if (i === ends.north.edge) return { start: 0, end: ends.north.d };
  if (i === ends.south.edge) return { start: ends.south.d, end: length };
  if (i === 159656 || i === 33840 || i === 79997 || (i >= 63208 && i <= 63211))
    return { start: 0, end: 0 };
}

// Kerbs with the carriageway on the right of the walk. Each row holds the
// kerb, the back of the pavement and whether the kerb has a corner there.
type Row = [number, number, number, number, boolean?];
const steps = [-3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 4.8];
const walk = (i: number, u: number, q: number): Pair => {
  const p = at(u, q, cocoteroWalks[i].axis);
  return [p.x - x0, p.z - z0];
};
const bank = (i: number, side: number, back: number[] | number) =>
  steps.map((u, k): Row => [
    ...walk(i, u, side * cocoteroWalks[i].half),
    ...walk(i, u, typeof back === "number" ? back : (back[k] ?? back.at(-1)!)),
    true,
  ]);
const bay = (u: number, q: number, back: number): Row => [
  ...walk(0, u, q),
  ...walk(0, u, back),
];
// Last ramp vertex of the crossing before the island.
export const cocoteroSeam = frame(acaciaWalks[1].axis, acaciaAxis).u + 4.8;
const seam = (q: number): Pair => {
  const p = at(cocoteroSeam, q, acaciaAxis);
  return [p.x - x0, p.z - z0];
};
// Ground footprints limit the eastern pavement. Garden walls read on the
// images limit the other three.
const rows: Row[][] = [
  [
    [...seam(-3.45), ...seam(-7.763), true],
    [-7.55, 3.25, -11.8, 1.25],
    [-7.03, 1.31, -11.9, 0.85],
    [-7.1, -1.1, -11.94, 0.45],
    [-7.43, -2.65, -11.97, 0],
    [-7.86, -3.8, -12, -0.4],
    // The garden wall turns towards Cocotero in the middle of the ramp.
    ...bank(0, -1, [-7.16, -6.79, -6.42, -6.08, -5.95, -5.9]),
    bay(6.6, -1.72, -5.9),
    bay(7.4, -1.95, -5.9),
    bay(7.85, -2.6, -5.9),
    bay(8.1, -3.3, -5.9),
    bay(8.7, -3.62, -5.9),
    bay(10.2, -3.66, -5.88),
    bay(12.6, -3.66, -5.8),
    [...coco(-3.12), ...coco(-5.6), true],
  ],
  [
    [...coco(3.12), ...coco(5.35), true],
    bay(12.6, 1.95, 5.3),
    bay(8.8, 1.7, 5.25),
    ...bank(0, 1, [5.2, 4.9, 4.72, 4.65, 4.5, 4.85, 5.2]).reverse(),
    [-5.02, -6.68, -3.25, -9.76],
    [-4.02, -6.13, -3, -9.77],
    [-2.81, -5.9, -2.72, -9.78],
    [-1.4, -5.88, -2.4, -9.8],
    [0, -5.95, -1.5, -10],
    [1.4, -6.22, -0.6, -10.5],
    [2.5, -6.86, 0.3, -11.15],
    [4.44, -8.76, 1.2, -12],
    [6.12, -10.5, 1.9, -12.9],
    [7.05, -11.8, 2.35, -13.7],
    [7.65, -13.6, 2.8, -14.9],
    [8.32, -16.42, 3.45, -17],
    [9.06, -18.87, 4.1, -19.3],
    [9.94, -21.63, 5, -22],
    [10.93, -24.3, 6, -24.7],
    [11.4, -26.6, 7.6, -27],
    [...top(3.12), ...top(5.7), true],
  ],
  [
    [...top(-3.12), ...top(-5.5), true],
    [17.25, -24.2, 20.6, -23.3],
    [16.6, -21.8, 20.6, -20.9],
    [15.35, -18.68, 19.7, -17.6],
    [14.45, -16.12, 18.9, -15.1],
    [13.75, -13.75, 18, -12.9],
    [12.95, -10.71, 17.15, -10],
    [12.19, -7.72, 16.3, -7.2],
    [11.55, -5.2, 15.7, -4.8],
    [11.28, -3.35, 15.35, -3.1],
    [11.5, -2.7, 15.2, -2.5],
    [12.1, -2.25, 15.1, -1.9],
    [12.42, -1.5, 15, -1.3],
    [12.4, 0.5, 14.75, 0.6],
    [12.2, 5, 14.15, 5.1],
    [12, 9.4, 13.55, 9.5],
    [11.85, 10.6, 13.35, 10.6],
    [11.2, 11.2, 13.2, 11.6],
    [10.2, 11.45, 13.15, 12.4],
    [9.76, 12.1, 13.1, 13],
    ...bank(1, -1, -6.45),
    [...foot(-3.12), ...foot(-5.9), true],
  ],
  [
    [...foot(3.12), ...foot(5.6), true],
    ...bank(1, 1, 7.7).reverse(),
    [3.42, 12.9, -1.3, 13.4],
    [3.4, 11.75, -1.4, 12.9],
    [2.95, 10.6, -1.5, 12.5],
    [2.05, 9.62, -1.6, 12.1],
    [0.85, 8.92, -1.7, 11.8],
    [-0.7, 8.34, -1.8, 11.5],
    [-2, 8.12, -1.8, 11.15],
    [-3.1, 8.26, -1.84, 10.94],
    [...seam(2.69), ...seam(5.6), true],
  ],
];
// Hermite curve through the readings, straight between two corners.
const dense = rows.map((row) => {
  const chord = (a: Row, b: Row) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const slope = (i: number, side: number): Pair => {
    const p = row[i];
    const lo = p[4] && side > 0 ? p : (row[i - 1] ?? p),
      hi = p[4] && side < 0 ? p : (row[i + 1] ?? p);
    const d = chord(lo, hi);
    return [(hi[0] - lo[0]) / d, (hi[1] - lo[1]) / d];
  };
  const out: Row[] = [row[0]];
  for (let i = 1; i < row.length; i++) {
    const a = row[i - 1],
      b = row[i],
      l = chord(a, b),
      m = slope(i - 1, 1),
      k = slope(i, -1),
      n = Math.ceil(l / 0.62);
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        h = 1 - t;
      const curve = (c: 0 | 1) =>
        h * h * (1 + 2 * t) * a[c] +
        t * t * (3 - 2 * t) * b[c] +
        l * t * h * (h * m[c] - t * k[c]);
      out.push([
        curve(0),
        curve(1),
        blend(a[2], b[2], t),
        blend(a[3], b[3], t),
      ]);
    }
  }
  return out;
});
export const cocoteroRims = dense.map((row) => row.map(([e, s]) => plan(e, s)));
export const cocoteroBacks = dense.map((row) =>
  row.map(([, , e, s]) => plan(e, s)),
);
export const cocoteroOutline = cocoteroRims.flat();

// Fit one quartic surface to the terrain around the three carriageways, so
// there is no ridge where they meet. It stays within 9 cm of the terrain.
const arms: Pair[][] = [
  [
    [17.6, -36.6],
    [12, -22.1],
    [8.3, -8.4],
    [6.3, 1.4],
    [6, 16.9],
    [6.4, 28.8],
  ],
  [
    [4, -6],
    [-3, -4],
    [-9.9, -8.3],
    [-27, -23.7],
  ],
  [
    [-14, 14],
    [-9, 9],
    [-3, 6],
    [4, 7],
  ],
];
const reach = (e: number, s: number, arm: Pair[]) => {
  let min = Infinity;
  for (let i = 1; i < arm.length; i++) {
    const [a, b] = arm[i - 1],
      [u, v] = arm[i],
      t =
        ((e - a) * (u - a) + (s - b) * (v - b)) / ((u - a) ** 2 + (v - b) ** 2),
      k = Math.max(0, Math.min(1, t));
    min = Math.min(min, Math.hypot(e - blend(a, u, k), s - blend(b, v, k)));
  }
  return min;
};
const powers: Pair[] = [];
for (let i = 0; i <= 4; i++)
  for (let j = 0; i + j <= 4; j++) powers.push([i, j]);
const terms = (e: number, s: number) =>
  powers.map(([i, j]) => (e / 30) ** i * (s / 30) ** j);
const fits = new WeakMap<Network, { mean: number; row: number[] }>();
function surface(net: Network) {
  const known = fits.get(net);
  if (known) return known;
  const n = powers.length,
    m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  const mean = net.groundHeight(x0, z0);
  for (let e = -30; e <= 26; e += 2)
    for (let s = -42; s <= 36; s += 2) {
      const d = Math.min(...arms.map((arm) => reach(e, s, arm))),
        w = Math.exp(-((d / 5) ** 2));
      if (w < 0.01) continue;
      const f = [...terms(e, s), net.groundHeight(x0 + e, z0 + s) - mean];
      for (let i = 0; i < n; i++)
        for (let j = 0; j <= n; j++) m[i][j] += w * f[i] * f[j];
    }
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++)
      if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j;
    [m[i], m[p]] = [m[p], m[i]];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const k = m[j][i] / m[i][i];
      for (let c = i; c <= n; c++) m[j][c] -= k * m[i][c];
    }
  }
  const fit = { mean, row: m.map((r, i) => r[n] / r[i]) };
  fits.set(net, fit);
  return fit;
}
export function cocoteroHeight(net: Network, p: Point, base: number) {
  const e = p.x - x0,
    s = p.z - z0;
  if (e < -30 || e > 24 || s < -34 || s > 30) return base;
  // Fade on the ordinary links and behind the pavements.
  const c = frame(p, cocoteroWalks[0].axis);
  const { u } = frame(p, acaciaAxis);
  const strip = (i: number) => ease(reach(e, s, arms[i]), 11.5, 6.4);
  const bosch = strip(0) * ease(s, -33, -23) * ease(s, 29, 21);
  const exit = strip(1) * ease(c.u, 18, 9);
  const entry = strip(2) * ease(u, 66, 74);
  const w = 1 - (1 - bosch) * (1 - exit) * (1 - entry);
  if (!w) return base;
  const { mean, row } = surface(net);
  const f = terms(e, s);
  return blend(base, mean + row.reduce((sum, k, i) => sum + k * f[i], 0), w);
}

// Lane towards the straight arrow. Rows hold the station south of the
// origin, the easting and its slope. The imported axis runs between the
// two lanes, and the link ends return to it.
const guide = [
  [-49.6, 24.8, -0.65],
  [-36, 18.95, -0.42],
  [-22.3, 14.95, -0.34],
  [-13.2, 12.05, -0.29],
  [-4.2, 9.65, -0.23],
  [1.5, 8.55, -0.13],
  [9, 8.02, -0.03],
  [17, 7.95, -0.03],
  [28.8, 7.3, -0.02],
  [42.3, 8.7, 0.25],
];
export const boschLane = (s: number) => interpolate(guide, s);
export function cocoteroPose(p: Pose, i: number): Pose {
  if (i >= 63206 && i <= 63213) {
    const s = p.z - z0,
      slope = (boschLane(s + 0.05) - boschLane(s - 0.05)) / 0.1;
    return { x: x0 + boschLane(s), z: p.z, yaw: Math.atan2(1, slope) };
  }
  if (i === 33841) {
    // Leave the crossing by its middle and recover the axis after the bay.
    const { axis } = cocoteroWalks[0];
    const { u, q } = frame(p, axis),
      drift = Math.tan(p.yaw - axis.yaw),
      w = ease(u, 6, 26),
      t = Math.max(0, Math.min(1, (u - 6) / 20));
    const slope = drift * w + (q * 6 * t * (1 - t)) / 20;
    return { ...at(u, q * w, axis), yaw: axis.yaw + Math.atan(slope) };
  }
  return p;
}

// Distance from the bumper to the line of the exit that the car is taking.
// Outside that lane the line does not apply.
export function cocoteroClearance(
  i: number,
  p: Pose,
  length: number,
  width: number,
) {
  const line = cocoteroBars[i];
  const { u, q } = frame(p, line),
    yaw = p.yaw - line.yaw;
  if (Math.abs(q) > 2.5 || u < -7 || u > 3 || Math.cos(yaw) < 0.5) return;
  return (
    -line.width / 2 -
    u -
    0.5 * (length * Math.abs(Math.cos(yaw)) + width * Math.abs(Math.sin(yaw)))
  );
}
export class CocoteroStop {
  // The two bars share the approach, and the split has no graph node.
  private lines = cocoteroBars.map(
    (_, i) =>
      new MarkedStop([1], (p, l, w) => cocoteroClearance(i, p, l, w) ?? 0),
  );
  check(p: Pose, length: number, width: number, kph: number) {
    let missed = false;
    for (const [i, line] of this.lines.entries()) {
      const gap = nearCocotero(p)
        ? cocoteroClearance(i, p, length, width)
        : undefined;
      if (line.check(gap === undefined ? 0 : 1, p, length, width, kph))
        missed = true;
    }
    return missed;
  }
}

// Positions of three posts read by eye from their shadows and arms. The
// other two follow the usual spacing.
export const cocoteroPosts: [number, number, number][] = [
  [...plan(3.7, -10.3), 3.4],
  [...plan(-2.55, 9.2), 1.9],
  [...plan(9.3, -25.2), 2.8],
  [...plan(13.4, 4), 0],
  [...plan(...walk(0, 9.5, 2.6)), cocoYaw + Math.PI / 2],
];
// Estimated occupancy of the bays, clear of the crossings.
export const cocoteroCars: Parked[] = [];
for (const [e, s, yaw, index] of [
  [11.2, 1.9, 1.61, 3],
  [10.9, 7.8, 1.62, 0],
])
  cocoteroCars.push({ x: x0 + e, z: z0 + s, yaw, index });
cocoteroCars.push({ ...at(11.8, -2.55, cocoteroWalks[0].axis), index: 1 });
