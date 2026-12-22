import { clamp, type Network, type Pose } from "./network.ts";
import { cars, type Vehicle } from "./vehicle.ts";

export type Extent = { length: number; width: number };
export type Contact = { nx: number; nz: number; depth: number; lever: number };
export const trafficModel = (slot: number) =>
  [1, 4, 5, 8, 2, 10, 9, 7][slot % 8];

// Broad phase is intentionally two-dimensional. Deck elevations then reject
// overpasses. The narrow phase projects both oriented hulls onto all four axes.
export function overlapsLevel(
  net: Network,
  a: Pose,
  i: number,
  b: Pose,
  j: number,
) {
  if (!net.decks.has(Math.abs(i)) && !net.decks.has(Math.abs(j))) return true;
  return Math.abs(net.roadHeight(a, i) - net.roadHeight(b, j)) < 2.35;
}
export function hullContact(
  a: Pose,
  body: Extent,
  b: Pose,
  other: Extent,
): Contact | undefined {
  const x = b.x - a.x,
    z = b.z - a.z;
  if (
    x * x + z * z >
    0.5 *
      (body.length ** 2 +
        body.width ** 2 +
        other.length ** 2 +
        other.width ** 2)
  )
    return;
  const c = Math.cos(a.yaw),
    s = Math.sin(a.yaw),
    d = Math.cos(b.yaw),
    e = Math.sin(b.yaw);
  const u = Math.abs(c * d + s * e),
    v = Math.abs(s * d - c * e);
  let depth = Infinity,
    nx = 0,
    nz = 0;
  const overlap = (dx: number, dz: number, span: number) => {
    const separation = x * dx + z * dz;
    const h = 0.5 * span - Math.abs(separation);
    if (h <= 0) return false;
    if (h < depth) {
      depth = h;
      const side = separation > 0 ? -1 : 1;
      nx = dx * side;
      nz = dz * side;
    }
    return true;
  };
  if (
    !overlap(c, s, body.length + other.length * u + other.width * v) ||
    !overlap(-s, c, body.width + other.length * v + other.width * u) ||
    !overlap(d, e, other.length + body.length * u + body.width * v) ||
    !overlap(-e, d, other.width + body.length * v + body.width * u)
  )
    return;
  // Midpoint of the common interval along the contact tangent.
  const extent =
    0.5 *
    (body.length * Math.abs(c * nz - s * nx) +
      body.width * Math.abs(c * nx + s * nz));
  const otherExtent =
    0.5 *
    (other.length * Math.abs(d * nz - e * nx) +
      other.width * Math.abs(d * nx + e * nz));
  const offset = x * nz - z * nx;
  const lever =
    (Math.max(-extent, offset - otherExtent) +
      Math.min(extent, offset + otherExtent)) *
    0.5;
  return { nx, nz, depth, lever };
}

// The traffic planner controls the other body. Remove inward speed at the
// point of contact while preserving motion parallel to the obstacle.
export function resolveContact(
  car: Vehicle,
  hit: Contact,
  other: Pose,
  speed = 0,
) {
  const c = Math.cos(car.yaw),
    s = Math.sin(car.yaw);
  const { nx, nz, lever } = hit;
  const forward = nx * c + nz * s,
    right = nz * c - nx * s;
  const relative =
    car.v * forward +
    car.side * right +
    car.spin * lever -
    speed * (nx * Math.cos(other.yaw) + nz * Math.sin(other.yaw));
  const correction = Math.min(0.28, hit.depth + 0.0005);
  car.x += nx * correction;
  car.z += nz * correction;
  if (relative >= 0) return 0;
  const spec = cars[car.index],
    inertia = (spec.width ** 2 + spec.length ** 2) / 12;
  const impulse =
    (-relative * (Math.abs(relative) > 2 ? 1.06 : 1)) /
    (1 + (lever * lever) / inertia);
  car.v += forward * impulse;
  car.side += right * impulse;
  car.spin = clamp(car.spin + (lever * impulse) / inertia, -2.6, 2.6);
  // Avoid releasing the pre-impact energy of spinning wheels as a second launch.
  if (-relative > 1) {
    for (const t of car.tyres) t.omega = car.v / spec.wheel;
  }
  return -relative;
}
