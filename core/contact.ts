import { loadedSpec } from "./payload.ts";
import { clamp, type Network, type Pose } from "./network.ts";
import {
  cars,
  drivingSpec,
  type Vehicle,
  yawInertiaPerMass,
} from "./vehicle.ts";

export type Extent = { length: number; width: number };
export type Contact = { nx: number; nz: number; depth: number; lever: number };
export const trafficModel = (slot: number) =>
  [1, 4, 5, 8, 2, 10, 9, 7][slot % 8];

// The solver integrates the centre of mass. The body and its collision box
// share a centre midway between the axles, with equal front and rear overhang.
export function bodyCenter(
  p: Pose & { loadout?: number },
  spec: (typeof cars)[number],
): Pose {
  if (p.loadout && !spec.laden) spec = loadedSpec(spec, p.loadout);
  const offset = (0.5 - spec.staticFront) * spec.base;
  const side = spec.laden?.balance?.offset ?? 0;
  return {
    x: p.x + Math.cos(p.yaw) * offset + Math.sin(p.yaw) * side,
    z: p.z + Math.sin(p.yaw) * offset - Math.cos(p.yaw) * side,
    yaw: p.yaw,
  };
}

export function vehicleContact(car: Vehicle, other: Pose, size: Extent) {
  const spec = drivingSpec(car),
    center = bodyCenter(car, spec);
  const contact = hullContact(center, spec, other, size);
  if (contact)
    contact.lever +=
      (center.x - car.x) * contact.nz - (center.z - car.z) * contact.nx;
  return contact;
}

// Exact plan distance between two rectangular collision envelopes. For
// separated convex polygons the nearest pair includes at least one vertex.
export function hullDistance(a: Pose, body: Extent, b: Pose, other: Extent) {
  if (hullContact(a, body, b, other)) return 0;
  let closest = Infinity;
  function corners(p: Pose, w: Extent, r: Pose, s: Extent) {
    const c = Math.cos(r.yaw),
      d = Math.sin(r.yaw);
    const x = (p.x - r.x) * c + (p.z - r.z) * d,
      z = (p.z - r.z) * c - (p.x - r.x) * d;
    const u = Math.cos(p.yaw - r.yaw),
      v = Math.sin(p.yaw - r.yaw);
    for (const i of [-w.length * 0.5, w.length * 0.5])
      for (const j of [-w.width * 0.5, w.width * 0.5]) {
        const dx = Math.max(0, Math.abs(x + u * i - v * j) - s.length * 0.5);
        const dz = Math.max(0, Math.abs(z + v * i + u * j) - s.width * 0.5);
        closest = Math.min(closest, dx * dx + dz * dz);
      }
  }
  corners(a, body, b, other);
  corners(b, other, a, body);
  return Math.sqrt(closest);
}

// Broad phase is intentionally two-dimensional. Deck elevations then reject
// overpasses. The narrow phase projects both oriented hulls onto all four axes.
export function overlapsLevel(
  net: Network,
  a: Pose,
  i: number,
  b: Pose,
  j: number,
) {
  if (!separated(net, i) && !separated(net, j)) return true;
  return sameLevel(net.roadHeight(a, i), net.roadHeight(b, j));
}

const separated = (net: Network, i: number) =>
  net.decks.has(Math.abs(i)) || net.gc23.byEdge.has(Math.abs(i));
const sameLevel = (a: number, b: number) => Math.abs(a - b) < 2.35;

// A car can be compared with dozens of others on and under the GC-23.
// Sample its road at most once per pose. The sequential traffic solver
// updates one pose at a time, so invalidate that slot as soon as it moves.
export class RoadLevels {
  private layered: boolean[] = [];
  private heights: (number | undefined)[] = [];
  private edges: number[] = [];
  place(net: Network, slot: number, edge: number) {
    this.layered[slot] = separated(net, edge);
    this.edges[slot] = edge;
    this.heights[slot] = undefined;
  }
  overlap(net: Network, i: number, a: Pose, j: number, b: Pose) {
    if (!this.layered[i] && !this.layered[j]) return true;
    return sameLevel(
      (this.heights[i] ??= net.roadHeight(a, this.edges[i])),
      (this.heights[j] ??= net.roadHeight(b, this.edges[j])),
    );
  }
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
  return projectedContact(a, body, b, other, x, z);
}

// Keep the closure and the four projection axes off the common
// rejection path for parked rows and traffic on other lanes.
function projectedContact(
  a: Pose,
  body: Extent,
  b: Pose,
  other: Extent,
  x: number,
  z: number,
) {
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
  const spec = drivingSpec(car),
    inertia = yawInertiaPerMass(spec);
  const target = -relative * (relative < -2 ? 1.06 : 1);
  const free = target / (1 + (lever * lever) / inertia);
  const spin = clamp(car.spin + (lever * free) / inertia, -2.6, 2.6);
  // If the yaw limiter saturates, its missing angular contribution
  // would leave the contact closing and cause a second impact.
  const impulse = target - (spin - car.spin) * lever;
  car.v += forward * impulse;
  car.side += right * impulse;
  car.spin = spin;
  // Cap the energy released by a spinning wheel after a hard impact.
  // An oblique hit changes the rolling speed differently on each corner.
  // Never accelerate a locked wheel or reverse it with the body impulse.
  if (-relative > 1) {
    for (const [j, t] of car.tyres.entries()) {
      const dx = ((j < 2 ? 1 : 0) - spec.staticFront) * spec.base,
        dy =
          (j % 2 ? 0.5 : -0.5) * spec.track -
          (spec.laden?.balance?.offset ?? 0);
      const speed =
        (car.v - car.spin * dy) * Math.cos(t.steer) +
        (car.side + car.spin * dx) * Math.sin(t.steer);
      const rolling = speed / spec.wheel;
      t.omega = clamp(t.omega, Math.min(0, rolling), Math.max(0, rolling));
    }
  }
  return -relative;
}

export type Trunk = {
  x: number;
  z: number;
  radius: number;
  fixture?:
    | "lamp"
    | "bollard"
    | "stop"
    | "shelter"
    | "hydrant"
    | "yield"
    | "bin"
    | "sign";
};
// Closest point of the finite body, including a rounded contact normal
// when the bumper just clips a tree. The lever is about the mass centre.
export function trunkContact(c: Vehicle, tree: Trunk): Contact | undefined {
  if (Math.abs(tree.x - c.x) > 4 || Math.abs(tree.z - c.z) > 4) return;
  const spec = drivingSpec(c),
    body = bodyCenter(c, spec);
  const x = tree.x - body.x,
    z = tree.z - body.z,
    dx = Math.cos(c.yaw),
    dz = Math.sin(c.yaw);
  const u = dx * x + dz * z,
    v = dx * z - dz * x;
  const du = spec.length / 2,
    dv = spec.width / 2;
  let a = clamp(u, -du, du),
    b = clamp(v, -dv, dv);
  let right = b - v,
    forward = a - u;
  const dist = Math.hypot(right, forward);
  let depth = tree.radius - dist;
  if (depth <= 0) return;
  if (dist > 1e-8) {
    forward /= dist;
    right /= dist;
  } else if (du - Math.abs(u) < dv - Math.abs(v)) {
    forward = u > 0 ? -1 : 1;
    right = 0;
    a = -du * forward;
    depth += du - Math.abs(u);
  } else {
    right = v > 0 ? -1 : 1;
    forward = 0;
    b = -dv * right;
    depth += dv - Math.abs(v);
  }
  return {
    nx: dx * forward - dz * right,
    nz: dz * forward + dx * right,
    depth,
    lever:
      (a + (0.5 - spec.staticFront) * spec.base) * right -
      (b - (spec.laden?.balance?.offset ?? 0)) * forward,
  };
}
