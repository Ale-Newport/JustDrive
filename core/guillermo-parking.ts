import east from "./guillermo-bays.json";
import survey from "./guillermo-parking.json";
import { at, frame } from "./light-frame.ts";
import { blend, ease } from "./profile.ts";
import type { Parked } from "./parking.ts";
import type { Pair } from "./pilar.ts";
import type { Network, Point, Pose } from "./network.ts";
import { indexPaint, type Mark } from "./markings.ts";

// These are two one-way aisles at different levels. Their markings do
// not align with the chord between routing nodes, especially on the turn.
const fit = [
  { before: 4.25, after: 2.65, left: -2.52, right: 2.52 },
  { before: 5.55, after: 2.45, left: -1.96, right: 2.36 },
];
export const parkingWalks = survey.map((axis, i) => {
  const { left, right, before, after } = fit[i];
  const u =
    axis.bands.reduce((sum, [a, b]) => sum + a + b, 0) /
    (2 * axis.bands.length);
  return {
    node: axis.node,
    axis,
    u,
    half: (right - left) * 0.5,
    centre: (left + right) * 0.5,
    before,
    after,
    left,
    right,
  };
});
const nodes = new Map(parkingWalks.map((w) => [w.node, w]));
export const parkingWalk = (id?: number) =>
  id === undefined ? undefined : nodes.get(id);
const local = (axis: Pose, u: number, q = 0): Pair => {
  const p = at(u, q, axis);
  return [p.x - 46365.48, p.z - 10128.6];
};
export const parkingStrokes: Mark[] = survey.flatMap((axis) => {
  const [l, r, u, width] = axis.bar;
  return [
    ...axis.bands.map(([a, b, q, width]) => ({
      a: local(axis, a, q),
      b: local(axis, b, q),
      width,
    })),
    { a: local(axis, u, l), b: local(axis, u, r), width },
  ];
});
const cuts = new Map<number, number>();
for (const { axis, before, after } of parkingWalks) {
  cuts.set(axis.edge, -before);
  cuts.set(axis.edge + 1, after);
}
export function parkingTrim(i: number, l: number) {
  const d = cuts.get(i);
  if (d !== undefined)
    return d < 0 ? { start: 0, end: l + d } : { start: d, end: l };
}
// Join the unmodified 3.9 m road at both cuts. Leave a margin outside
// the measured bars and the last bands before easing into the bend.
export function parkingDeck(net: Network, walk: (typeof parkingWalks)[number]) {
  const { axis, before, after, left, right } = walk;
  const { edge } = axis;
  const start = net.point(edge, 0),
    end = net.point(edge + 1, 0);
  const [a, b] = limits(walk);
  const side = (sign: number, q: number) => [
    local(start, net.len(edge) - before, 1.95 * sign),
    local(axis, a, q),
    local(axis, b, q),
    local(end, after, 1.95 * sign),
  ];
  return [...side(-1, left), ...side(1, right).reverse()];
}

const [outer, inner] = parkingWalks;
// Approximate the shadowed link with the terrain grade. Neither the
// number of steps nor the transverse slope can be read in this flight.
export const parkingLink = [
  local(outer.axis, outer.u - 1.42, outer.left),
  local(outer.axis, outer.u + 1.42, outer.left),
  local(inner.axis, inner.u + 1.42, inner.right),
  local(inner.axis, inner.u - 1.42, inner.right),
];

// The outer landing faces the street island. The inner landing ends at
// the curved building. Both ramps lie inside the straight stretch.
// Ramp height, depth and shoulder widths are estimates.
function limits(walk: typeof outer) {
  const { bar, bands } = walk.axis;
  return [
    bar[2] - bar[3] * 0.5 - 0.1,
    Math.max(...bands.map((v) => v[1])) + 0.12,
  ];
}
export const parkingRamps = parkingWalks.map((walk, i) => {
  const side = i ? -1 : 1;
  const centre = at(walk.u, walk.centre, walk.axis);
  const lip = () => walk.half;
  const [a, b] = limits(walk);
  const rim = [a, walk.u - 1.65, walk.u - 1.2, walk.u + 1.2, b].map((u) =>
    local(walk.axis, u, walk.centre + side * walk.half),
  );
  // The collision normal points into the moving lane.
  if (side > 0) rim.reverse();
  else {
    // Follow 188703 and 188704 to the ends of the curved facade. The
    // intermediate stations meet the two cuts of parkingDeck. These
    // offsets are projections of the 1.95 m road margin, not wall data.
    // Continue to the projecting entrances. Intersections of the
    // 1.95 m offsets of 188698–188708 keep the visible kerb and the
    // collision line together. Keep the existing cuts at 188703–4.
    rim.unshift(
      local(walk.axis, -31.406, -21.881),
      local(walk.axis, -24.354, -12.691),
      local(walk.axis, -20.425, -8.956),
      local(walk.axis, -13.496, -4.231),
      local(walk.axis, -7.605, -2.159),
      local(walk.axis, -5.495, -2.101),
    );
    rim.push(
      local(walk.axis, 2.176, -2.252),
      local(walk.axis, 8.581, -3.09),
      local(walk.axis, 14.565, -5.865),
      local(walk.axis, 19.847, -9.906),
      local(walk.axis, 24.164, -13.653),
    );
  }
  const depth = i ? 2.68 : 2.55;
  const slab = (u: number, d: number) =>
    blend(
      0.018,
      0.146,
      Math.max(ease(Math.abs(u), 1.2, 1.65), ease(d, 0, 1.3)),
    );
  const fade = (u: number, d: number) =>
    ease(u, a - walk.u, -1.2) * ease(u, b - walk.u, 1.2) * ease(d, depth, 1.7);
  const rise = (u: number, q: number) => {
    const d = q * side - walk.half;
    return slab(u, d) * ease(d, -0.185, 0.185) * fade(u, d);
  };
  return {
    walk,
    side,
    centre,
    lip,
    slab,
    fade,
    rise,
    rim,
    depth,
    a: a - walk.u,
    b: b - walk.u,
  };
});

// The link and the bands share the same 16 mm visual lift. Sample the
// actual quadrilateral so each shoe leaves it at the edge of its own aisle.
const onBand = indexPaint(parkingStrokes);
export const linkLift = 0.016;
export function parkingLevel(p: Point) {
  const x = p.x - 46365.48,
    z = p.z - 10128.6;
  if (onBand(x, z)) return 0.016;
  for (const ramp of parkingRamps) {
    const { u, q } = frame(p, ramp.centre);
    const d = q * ramp.side - ramp.walk.half;
    if (u >= ramp.a && u <= ramp.b && d >= 0 && d <= ramp.depth)
      return ramp.slab(u, d);
  }
  for (let i = 0; i < parkingLink.length; i++) {
    const [u, q] = parkingLink[i],
      [v, r] = parkingLink[(i + 1) % parkingLink.length];
    if ((v - u) * (z - q) > (r - q) * (x - u)) return 0;
  }
  return linkLift;
}

// Approximate radial rows on either side of the pedestrian link. The
// dimensions follow the exposed tips and the ends of the rows. Vehicles
// obscure most dividers, so space those within each arc by interpolation.
export const bayFloors: Pair[][] = [];
export const bayCars: Parked[] = [];
export const bendCars: Parked[] = [];
export const bayPaint: Mark[] = [];
// The back of each row separates moving vehicles on both sides.
// Keep both faces and the short returned ends in the wheel solver.
export const bayKerbs: Pair[][] = [];
const radius = 5.16;
export const bayLip = 0.135;
export const bayKerbWidth = 0.24;
function bays(
  x: number,
  z: number,
  r: number,
  a: number,
  b: number,
  slots: number[],
  extension: number[] = [],
) {
  const origin = { x: 46450 + x, z: 10170 + z, yaw: a };
  const step = (b - a) / slots.length;
  const count = slots.length + extension.length;
  const side = (i: number, d: number, q = 0) =>
    local({ ...origin, yaw: a + step * i }, r + d, q);
  const front: Pair[] = [],
    rear: Pair[] = [];
  for (let j = 0; j <= 4 * count; j++) {
    front.push(side(j / 4, radius));
    rear.push(side(j / 4, radius + bayKerbWidth));
  }
  bayKerbs.push([...front, ...rear.reverse(), front[0]]);
  for (let i = 0; i <= count; i++) {
    const tip = i === 0 && a > -1 ? 0.52 : 0;
    bayPaint.push(
      { a: side(i, tip), b: side(i, 4.92), width: 0.11 },
      { a: side(i, tip, -0.25), b: side(i, tip, 0.25), width: 0.11 },
    );
    if (i === count) break;
    bayFloors.push([
      side(i, -1.98),
      side(i, 7.42),
      side(i + 1, 7.42),
      side(i + 1, -1.98),
    ]);
    const original = i < slots.length;
    const index = original ? slots[i] : extension[i - slots.length];
    if (index < 0) continue;
    const yaw = a + (i + 0.5) * step;
    const p = at(r + (original ? 2.52 : 2.7), 0, { ...origin, yaw });
    (original ? bayCars : bendCars).push({
      ...p,
      index,
      yaw: yaw + (i % 3 === 0 ? Math.PI : 0),
    });
  }
  const i = a < -1 ? slots.length : 0;
  const sign = i === 0 ? -1 : 1;
  bayFloors.push([
    side(i, -1.98),
    side(i, 7.42),
    local(outer.axis, outer.u + sign * 1.42, outer.left),
    local(inner.axis, inner.u + sign * 1.42, inner.right),
  ]);
}
bays(
  1.8,
  78.5,
  34.9,
  -0.57,
  0.222,
  [-1, 3, 8, 2, -1, 1, 5, -1, 8, 2, 0],
  [8, 3, 2, -1, -1],
);
bays(4, 76.5, 33.2, -1.468, -0.79, [0, 3, -1, 1, 2, -1, 3, 8, -1]);

// East row below the three mapped trees. The flight gives the divider
// heads in metres east and south of (46450,10170). An occluded divider
// keeps its fitted neighbour spacing. Depth and occupancy are estimates.
export const eastDividers = east.map(([x, z, yaw, support]) => ({
  x: 46450 + x,
  z: 10170 + z,
  yaw,
  support,
}));
const endOfBay = 5.18;
const eastLocal = (x: number, z: number): Pair => [x + 84.52, z + 41.4];
export const eastPaint: Mark[] = [];
export const eastCars: Parked[] = [];
const occupancy = [
  2, -1, 3, -1, 0, 8, -1, 2, -1, -1, 3, -1, -1, 8, -1, 2, 0, -1, 3,
];
for (const [i, p] of eastDividers.entries()) {
  eastPaint.push(
    { a: local(p, 0), b: local(p, 4.92), width: 0.11 },
    { a: local(p, 0, -0.23), b: local(p, 0, 0.23), width: 0.11 },
  );
  if (i === 0) continue;
  const prior = eastDividers[i - 1];
  bayFloors.push([
    local(prior, -1.92),
    local(prior, 5.3),
    local(p, 5.3),
    local(p, -1.92),
  ]);
  const index = occupancy[i - 1];
  if (index < 0) continue;
  const a = at(2.6, 0, prior),
    b = at(2.6, 0, p);
  eastCars.push({
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    yaw: (p.yaw + prior.yaw) * 0.5 + (i % 3 === 0 ? 0 : Math.PI),
    index,
  });
}
// Return the pavement around the ends of the row. The western face is
// the wheel stop. The eastern one follows the bend of Guillermo.
const outline: Pair[] = [
  ...eastDividers.map((p) => local(p, endOfBay)),
  ...[
    [45.87, 104.97],
    [46.25, 105.31],
    [47.463, 104.823],
    [49.377, 105.688],
    // Offset of the centreline at way 190433498, ending at the island.
    [59.122, 84.114],
    [60.885, 76.041],
    [60.974, 69.871],
    [59.215, 63.011],
    [55.356, 57.397],
    [50.585, 53.269],
    [47.09, 50.85],
    [42.62, 52.021],
    [42.46, 53.35],
    [43.8, 58.19],
    [48.17, 56.56],
  ].map(([x, z]) => eastLocal(x, z)),
];
export const eastWalk: Pair[] = [];
for (let i = 0; i < outline.length; i++) {
  const [x, z] = outline[i],
    [u, v] = outline[(i + 1) % outline.length];
  const n = Math.ceil(Math.hypot(u - x, v - z) / 0.42);
  for (let j = 0; j < n; j++)
    eastWalk.push([blend(x, u, j / n), blend(z, v, j / n)]);
}
eastWalk.push(eastWalk[0]);
bayFloors.push([
  eastLocal(39.1, 54.9),
  eastLocal(42.5, 53.24),
  eastLocal(43.5, 58.8),
  eastLocal(42.25, 61.1),
  eastLocal(39.1, 58.5),
]);
