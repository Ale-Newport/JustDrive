import type { Network, Point } from "./network.ts";
import type { Mark } from "./markings.ts";
import { at, frame } from "./light-frame.ts";
import { blend, ease, interpolate, groundProfile } from "./profile.ts";
import { mimosaAxis, relative } from "./mimosa-grid.ts";
import survey from "./violeta.json";

type Pair = [number, number];
// Both flights resolve all five axes. Use the most recent centres and
// widths. Recover only the obscured ends from the older visible runs.
const [ma, previous] = survey.flights;
const marks: Mark[] = ma.stripes.map(([q, width, a, b], i) => ({
  a: relative(Math.min(a, previous.stripes[i][2]), q),
  b: relative(b, q),
  width,
}));
const centre = 42.4,
  across = -49.03,
  half = 2.57;
const axis = {
  ...at(centre, across, mimosaAxis),
  yaw: mimosaAxis.yaw - Math.PI,
};
// No approach bar is identifiable at the crossing. Reserve the upstream
// edge and 1.15 m beyond it relative to the OSM node on edge 30850.
const setback = Math.max(...ma.stripes.map((x) => x[3])) - 41.97 + 1.15;
export const violetaWalk = {
  node: survey.node,
  axis,
  half,
  u: 0,
  marks,
  stops: [] as Mark[],
  setback,
  setbacks: [setback, setback],
};
const [q, width, u, v] = ma.bar;
export const violetaPaint: Mark[] = [
  ...marks,
  { a: relative(u, q), b: relative(v, q), width },
];
export const gardenBar = q;

// Cuts are measured in metres along the original graph tangents.
const cuts = [
  [30851, 20, 3.12, 45817.7, 9975.1, 38.5, -46.8],
  [56956, -20, 3.12, 45785.5, 10014.1, -69.3, -52.6],
  [30849, -32, 3.12, 45785.5, 10014.1, 28.1, -34.8],
  [56957, 23, 6.24, 45785.5, 10014.1, -33.4, -25.3],
];
export function violetaTrim(edge: number, l: number) {
  if (edge === 30850) return { start: 0, end: 0 };
  const row = cuts.find((c) => c[0] === edge);
  if (row)
    return row[1] < 0
      ? { start: 0, end: l + row[1] }
      : { start: row[1], end: l };
}
function end(i: number, side: number): Pair {
  const [, cut, width, x, z, dx, dz] = cuts[i];
  const { u, q } = frame(
    at(cut, side * width * 0.5, { x, z, yaw: Math.atan2(dz, dx) }),
    mimosaAxis,
  );
  return [u, q];
}
const bank = (side: number) =>
  [-4.5, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 4.5].map(
    (s): Pair => [centre + s, across + side * half],
  );
// The kerb returns, parking widths and hidden edges under cars are estimates.
const lines: Pair[][] = [
  [
    end(0, 1),
    [31, -51.28],
    ...bank(-1),
    [70, -50.93],
    [84.9, -50.82],
    [87.46, -51.3],
    [88.95, -53.12],
    [89.64, -54.78],
    [89.68, -60.4],
    end(1, 1),
  ],
  [
    end(1, -1),
    [95.43, -60.69],
    [95.78, -55.16],
    [96.24, -53.56],
    [97.46, -52.32],
    [99.62, -50.86],
    [113, -50.55],
    end(2, 1),
  ],
  [
    end(2, -1),
    [113, -46.21],
    [100.75, -46.21],
    [98.83, -45.34],
    [97.48, -43.62],
    [96.55, -41.43],
    [96.34, -36.53],
    end(3, -1),
  ],
  [
    end(3, 1),
    [89.74, -37.32],
    [89.43, -41.68],
    [88.75, -43.61],
    [87.12, -45.66],
    [85.1, -46.36],
    [70, -46.55],
    ...bank(1).reverse(),
    [31, -46.86],
    end(0, -1),
  ],
];
export const violetaRims = lines.map((line) => [
  relative(...line[0]),
  ...line.slice(1).flatMap(([s, q], i) => {
    const [a, b] = line[i],
      n = Math.ceil(Math.hypot(s - a, q - b));
    return Array.from({ length: n }, (_, j) =>
      relative(blend(a, s, (j + 1) / n), blend(b, q, (j + 1) / n)),
    );
  }),
]);
export const violetaOutline = violetaRims.flat();

// Filter the 5 m terrain along both streets. Carry the main road grade
// across both mouths and ease the crown away through the swept turn.
const middle = (s: number) => -48.43 + 0.011 * (s - 92.54);
const centreline = (q: number) => 92.54 + 0.027 * (q + 48.43);
const profile = groundProfile<Network>(20, 125, (s) =>
  at(s, middle(s), mimosaAxis),
);
const side = groundProfile<Network>(-70, -15, (q) =>
  at(centreline(q), q, mimosaAxis),
);
export function violetaHeight(net: Network, p: Point, base: number) {
  const { u, q } = frame(p, mimosaAxis);
  if (q >= -16 || q < -69 || u < 21 || u > 125) return base;
  const offset = q - middle(u),
    delta = u - centreline(q);
  const depth = Math.abs(offset),
    across = Math.abs(delta);
  const w = ease(u, 22, 36) * ease(u, 124, 111) * ease(depth, 8, 4);
  const v = ease(q, -68, -57) * ease(q, -16, -29) * ease(across, 9, 4.8);
  if (!w && !v) return base;
  const crown = (d: number) => (Math.hypot(d, 0.75) - 0.75) * 0.016;
  const height =
    interpolate(profile(net), u) - crown(offset) * ease(across, 4, 10);
  const cross = interpolate(side(net), q) - crown(delta);
  return blend(
    base,
    // The crossing grades must merge over the length of both returns.
    // A shorter blend doubled the diagonal height difference under
    // the car as it turned from Gardenia onto Violeta.
    blend(
      cross,
      height,
      blend(ease(depth, 20, 0), 1, w * ease(across, 4.8, 9)),
    ),
    Math.max(w, v),
  );
}
