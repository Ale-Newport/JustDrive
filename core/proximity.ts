import { fixtures, nearPad } from "./forecourt.ts";
import { overlapsLevel, trafficModel, type Extent } from "./contact.ts";
import { type Pose, type Network, clamp } from "./network.ts";
import { bumperAt, offset, local, type Parked } from "./parking.ts";
import { type Participant } from "./traffic.ts";
import { busBody } from "./transit.ts";
import { cars, type Vehicle } from "./vehicle.ts";

export const range = 1.8;
// Intersection along a ray in the local coordinates of an oriented hull.
// Parallel rays outside a slab must miss, including the grazing case.
function intercept(x: number, z: number, dx: number, dz: number, body: Extent) {
  let lo = 0,
    hi = range;
  const slab = (q: number, v: number, span: number) => {
    if (Math.abs(v) < 1e-8) return Math.abs(q) <= span;
    const a = (-span - q) / v,
      b = (span - q) / v;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
    return hi >= lo;
  };
  return slab(x, dx, body.length / 2) && slab(z, dz, body.width / 2)
    ? lo
    : Infinity;
}

export function scanBumper(
  c: Vehicle,
  net: Network,
  edge: number,
  parked: Parked[],
  actors: Participant[],
) {
  const rear = bumperAt(c, 0);
  const probes = [-0.41, -0.14, 0.14, 0.41].map((q) =>
    offset(rear, 0, q * cars[c.index].width),
  );
  const distances = [Infinity, Infinity, Infinity, Infinity];
  const sense = (p: Pose, spec: Extent, i: number) => {
    if (
      Math.abs(p.x - rear.x) > 9 ||
      Math.abs(p.z - rear.z) > 9 ||
      !overlapsLevel(net, c, edge, p, i)
    )
      return;
    for (let n = 0; n < 4; n++) {
      const q = local(probes[n], p);
      const yaw = rear.yaw - p.yaw + (n === 0 ? 0.34 : n === 3 ? -0.34 : 0);
      for (let k = -8; k <= 8; k++) {
        const a = yaw + k * 0.064;
        distances[n] = Math.min(
          distances[n],
          intercept(q.along, q.right, -Math.cos(a), -Math.sin(a), spec),
        );
      }
    }
  };
  if (nearPad(c)) for (const p of fixtures) sense(p, p, 0);
  for (const p of parked) sense(p, cars[p.index], 0);
  actors.forEach((p, j) =>
    sense(
      p,
      p.bus !== undefined ? busBody : cars[trafficModel(p.slot ?? j)],
      p.edge ?? 0,
    ),
  );
  const nearest = Math.min(...distances);
  if (!Number.isFinite(nearest)) return { distances, nearest, pan: 0 };
  // Equal distances should produce a central alert.
  let weight = 0,
    pan = 0;
  distances.forEach((v, i) => {
    const w = clamp(1 - (v - nearest) / 0.22, 0, 1);
    weight += w;
    pan += (w * (i - 1.5)) / 1.5;
  });
  return { distances, nearest, pan: pan / weight };
}
export type Scan = ReturnType<typeof scanBumper>;
