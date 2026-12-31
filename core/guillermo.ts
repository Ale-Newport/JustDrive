import type { Network } from "./network.ts";
import { terrainGrid } from "./terrain-grid.ts";
import { blend, ease } from "./profile.ts";
import east from "./guillermo.json";
import access from "./guillermo-access.json";
import type { Pair } from "./pilar.ts";
import type { Mark } from "./markings.ts";

// Local metres east/south, with the origin on OSM node 480987712.
// The paint has moved between flights. Only use the latest survey here.
const { bands, bars } = east.images[0].zebra;
const yaw = 0.624,
  c = Math.cos(yaw),
  s = Math.sin(yaw);
const x0 = 106.62,
  z0 = 71.2;
export function paseo(u: number, q: number): Pair {
  return [x0 + c * u - s * q, z0 + s * u + c * q];
}
const mid = -0.26;
const station =
  bands.reduce((sum, [a, b]) => sum + (a + b) * 0.5, 0) / bands.length;
const [x, z] = paseo(0, mid);
export const guillermoWalk = {
  node: 480987712,
  axis: { x: 46365.48 + x, z: 10128.6 + z, yaw },
  half: 3.8,
  u: station,
};
export function guillermoLand(x: number, z: number) {
  const dx = x - x0,
    dz = z - z0;
  if (Math.abs(dz * c - dx * s - mid) > 4.18) return Infinity;
  return Math.abs(dx * c + dz * s - station);
}
export function guillermoSetback(edge: number) {
  const [a, b] = bars[+(edge < 0)];
  return Math.abs((a + b) * 0.5);
}
// Match both unmodified road strips at the cut, in their own frames.
// 76366 starts at 76580. 224648 runs from the car park towards the road.
export const paseoEnd = 17;
export const accessEnd = 2.15;
export function paseoJoin(q: number): Pair {
  const a = Math.atan2(12.2, 17.6);
  return [
    119.42 + paseoEnd * Math.cos(a) - q * Math.sin(a),
    80 + paseoEnd * Math.sin(a) + q * Math.cos(a),
  ];
}
export function accessJoin(q: number): Pair {
  const a = Math.atan2(-5.8, 0.8);
  return [
    117.82 + accessEnd * Math.cos(a) - q * Math.sin(a),
    90.2 + accessEnd * Math.sin(a) + q * Math.cos(a),
  ];
}
const latest = access.flights[0];
export const accessKerb = latest.kerb
  .filter(([u]) => u >= 9 && u < 30)
  .map(([u, q]) => paseo(u, q));
// Where the bank meets the car park, the 5 m DEM puts part of the
// downhill face inside the carriageway. Smooth across both approaches
// in a single frame and retain the longitudinal grade along the paint.
const elevations = terrainGrid(
  (u, q) => {
    const [x, z] = paseo(u, q);
    return { x: x + 46365.48, z: z + 10128.6 };
  },
  -50,
  -25,
  21,
  11,
);
export function paseoHeight(net: Network, x: number, z: number, base: number) {
  const dx = x - x0,
    dz = z - z0;
  const u = c * dx + s * dz,
    q = c * dz - s * dx;
  if (u <= -34 || u >= 39 || Math.abs(q) >= 10) return base;
  const weight = ease(u, -34, -16) * ease(u, 39, 23) * ease(Math.abs(q), 10, 4);
  return blend(base, elevations(net, u, mid + (q - mid) * 0.54), weight);
}
// At the parking exit three asphalt strips overlap. The generic profile
// switches from the closest road to its verge in the middle of the bar.
// Ease both the contact plane and terrain onto the same fitted surface.
export function accessSurface(
  net: Network,
  x: number,
  z: number,
  base: number,
) {
  if (x <= 46457 || x >= 46515 || z <= 10198 || z >= 10282) return base;
  // At the outer aisle the alignment cuts through the row of cars.
  // Keep the 5 m DEM grade across both parking rows, including the
  // pedestrian link. Fade before the footway on the main street.
  const X = x - 46486.2,
    Z = z - 10221.5;
  const along = -0.568 * X - 0.823 * Z,
    across = 0.823 * X - 0.568 * Z;
  const south =
    ease(along, -40, -32) *
    ease(along, 6, 2) *
    ease(across, -23, -18) *
    ease(across, 5.3, 2.7);
  const north =
    ease(x, 46457, 46463) *
    ease(x, 46486, 46481) *
    ease(z, 10207, 10213) *
    ease(z, 10232, 10225);
  // Follow the curved heads of the east bays. At the two ends the road
  // alignment crosses the dividers and otherwise lifts the paint and one
  // wheel. Ease back to the main carriageway behind the raised pavement.
  const eastOffset = x - 46497.2 + 0.0104 * (z - 10247) ** 2;
  const eastRow =
    ease(z, 10221, 10226) *
    ease(z, 10282, 10275) *
    ease(eastOffset, -6, -2) *
    ease(eastOffset, 8.4, 5.9);
  const bend =
    ease(z, 10244, 10251) *
    ease(z, 10282, 10273) *
    ease(x, 46473, 46478) *
    ease(x, 46497, 46492);
  // Smooth the corner where the two different road profiles meet.
  const island =
    ease(along, -14, -8) *
    ease(along, 4, 0) *
    ease(across, 1, 3) *
    ease(across, 9, 6.8);
  const parking = Math.max(south, north, eastRow, bend, island);
  const dx = x - 46472.1,
    dz = z - 10199.8;
  const u = c * dx + s * dz,
    q = c * dz - s * dx;
  const blendIn =
    ease(u, 5, 12) * ease(u, 31, 22) * ease(q, -5, -1) * ease(q, 9.5, 6);
  const weight = Math.max(blendIn, parking);
  return weight > 0 ? blend(base, net.surfaceHeight(x, z), weight) : base;
}
export const paseoMarks: Mark[] = bands.map(([a, b, q, width]) => ({
  a: paseo(a, q),
  b: paseo(b, q),
  width,
}));
const gaps = latest.gaps.slice();
gaps.splice(3, 0, access.fourth);
const divider = (u: number) => paseo(u, latest.offset + u * latest.slope);
for (const [j, [lo, hi]] of bars.entries()) {
  const u = (lo + hi) * 0.5;
  const edge = j ? -3.69 : 3.07;
  paseoMarks.push({ a: paseo(u, mid), b: paseo(u, edge), width: hi - lo });
  const from: Pair = j ? divider(gaps[0][0]) : [85.94, 56.67];
  paseoMarks.push({ a: from, b: paseo(u, mid), width: 0.173 });
}
// Keep the broken line and the bar at the parking exit in the same
// stroke list as the tyre contact patches. Blend back to OSM at the bend.
for (const [i, [, start]] of gaps.entries())
  paseoMarks.push({
    a: divider(start),
    b: divider(gaps[i + 1]?.[0] ?? 27),
    width: 0.173,
  });
paseoMarks.push({ a: divider(27), b: paseoJoin(0), width: 0.173 });
const [lo, hi, q, width] = access.entry;
paseoMarks.push({ a: paseo(lo, q), b: paseo(hi, q), width });
