import type { Network } from "./network.ts";
import { terrainGrid } from "./terrain-grid.ts";
import { blend, ease } from "./profile.ts";
import east from "./guillermo.json";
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
// Meet the unmodified section before the parking access at 76580.
export const paseoEnd = 11.5;
export function paseoJoin(q: number): Pair {
  const a = Math.atan2(8.8, 12.8);
  return [
    x0 + paseoEnd * Math.cos(a) - q * Math.sin(a),
    z0 + paseoEnd * Math.sin(a) + q * Math.cos(a),
  ];
}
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
  19,
  11,
);
export function paseoHeight(net: Network, x: number, z: number, base: number) {
  const dx = x - x0,
    dz = z - z0;
  const u = c * dx + s * dz,
    q = c * dz - s * dx;
  if (u <= -34 || u >= 26 || Math.abs(q) >= 10) return base;
  const weight = ease(u, -34, -16) * ease(u, 26, 10) * ease(Math.abs(q), 10, 4);
  return blend(base, elevations(net, u, mid + (q - mid) * 0.54), weight);
}
export const paseoMarks: Mark[] = bands.map(([a, b, q, width]) => ({
  a: paseo(a, q),
  b: paseo(b, q),
  width,
}));
for (const [j, [lo, hi]] of bars.entries()) {
  const u = (lo + hi) * 0.5;
  const edge = j ? -3.69 : 3.07;
  paseoMarks.push({ a: paseo(u, mid), b: paseo(u, edge), width: hi - lo });
  const from: Pair = j ? paseoJoin(0) : [85.94, 56.67];
  paseoMarks.push({ a: from, b: paseo(u, mid), width: 0.173 });
}
