import { albahaca, curb, laneCentre } from "./saramago.ts";
import stopPlan from "./transit.json";
import { north, south } from "./surface.ts";
import measurements from "./parque.json";
import { bodyCenter, resolveContact, type Contact } from "./contact.ts";
import { lateralSpace } from "./formation.ts";
import {
  angle,
  distance,
  rng,
  width,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";
import { cars, shift, step, type Vehicle, type Input } from "./vehicle.ts";

export type Parked = Pose & { index: number };
export type Bay = {
  edge: number;
  t: number;
  center: Pose;
  width: number;
  length: number;
  origin: Pose;
  halfWidth: number;
  curbStart: number;
  curbEnd: number;
  parked: Parked[];
};
export function offset(p: Pose, along: number, right: number): Pose {
  const x = Math.cos(p.yaw),
    z = Math.sin(p.yaw);
  return {
    x: p.x + along * x - right * z,
    z: p.z + along * z + right * x,
    yaw: p.yaw,
  };
}
export function local(p: Point, ref: Pose) {
  const x = Math.cos(ref.yaw),
    z = Math.sin(ref.yaw),
    dx = p.x - ref.x,
    dz = p.z - ref.z;
  return { along: dx * x + dz * z, right: dz * x - dx * z };
}

// Verify both endpoints against the imported axis, independent of edge numbering.
// Occupancy and the practice opening are simulated, not observed parking rules.
export function hoyaAxis(net: Network) {
  for (const i of net.near(north.x, north.z, 12)) {
    const way = net.way(i);
    if (way[0] !== 32196776 || way[4] || way[8]) continue;
    const { a, b } = net.segment(i);
    if (distance(a, north) > 0.3 || distance(b, south) > 0.3) continue;
    return { edge: i, origin: net.point(i, 0), len: net.len(i), way };
  }
}
export function hoyaBay(net: Network): Bay | undefined {
  const axis = hoyaAxis(net);
  if (!axis) return;
  const { edge: i, origin, len, way } = axis,
    edge = -i,
    band = lateralSpace(way, len);
  const station = 47.2,
    length = 8;
  const center = offset(
    net.point(edge, 1 - station / len),
    0,
    (width(way) + band) / 2,
  );
  const parked: Parked[] = [];
  const put = (along: number, index: number) =>
    parked.push({ ...offset(center, along, 0), index });
  put((length + cars[2].length) / 2, 2);
  put(-(length + cars[8].length) / 2, 8);
  const random = rng(317);
  for (let d = 14; d < len - 12; d += 6.5) {
    if (random() < 0.38) continue;
    const model = [2, 4, 5, 8, 1, 7, 10][Math.floor(random() * 7)];
    if (Math.abs(station - d) > 12) put(station - d, model);
  }
  return {
    edge,
    t: 1 - (station - 6.3) / len,
    center,
    width: band,
    length,
    origin,
    halfWidth: width(way) / 2 + band,
    curbStart: station - (measurements.crossing.from - 1),
    curbEnd: station,
    parked,
  };
}

// Project the tyre onto a curb normal. The part of the tyre reaching the
// top of the simulated 14.4 cm curb depends on radius and steering angle.
export function wheelExtent(spec: (typeof cars)[number], heading: number) {
  return (
    spec.width * 0.067 * Math.abs(Math.cos(heading)) +
    Math.sqrt(0.144 * (2 * spec.wheel - 0.144)) * Math.abs(Math.sin(heading))
  );
}

// The wheel envelope, unlike a body rectangle, allows overhang at the curb.
// The curb is only present on the modelled straight section, clear of driveways.
export function curbContact(c: Vehicle, bay: Bay): Contact | undefined {
  return straightCurb(
    c,
    bay.origin,
    bay.halfWidth,
    0,
    measurements.crossing.from - 1,
  );
}

export function schoolCurb(c: Vehicle) {
  const [south, north] = stopPlan.crossings;
  return straightCurb(
    c,
    offset(albahaca, 0, laneCentre),
    curb,
    south.hi + 1,
    north.lo - 1,
  );
}

function straightCurb(
  c: Vehicle,
  base: Pose,
  halfWidth: number,
  from: number,
  to: number,
): Contact | undefined {
  const origin = local(c, base),
    spec = cars[c.index];
  if (
    origin.along < from - 3 ||
    origin.along > to + 3 ||
    Math.abs(Math.abs(origin.right) - halfWidth) > 3.4
  )
    return;
  const side = Math.sign(origin.right);
  const yaw = c.yaw - base.yaw,
    cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  let depth = 0,
    lever = 0;
  for (let i = 0; i < 4; i++) {
    const u = ((i < 2 ? 1 : 0) - spec.staticFront) * spec.base,
      v = (i % 2 ? 1 : -1) * spec.track * 0.5;
    const arm = u * cos - v * sin,
      d = origin.along + arm;
    if (d < from || d > to) continue;
    const heading = yaw + c.tyres[i].steer;
    const span = wheelExtent(spec, heading);
    const pen = side * (origin.right + u * sin + v * cos) + span - halfWidth;
    if (pen > depth) {
      depth = pen;
      lever = -side * arm;
    }
  }
  if (depth > 0)
    return {
      nx: side * Math.sin(base.yaw),
      nz: -side * Math.cos(base.yaw),
      depth,
      lever,
    };
}
export function constrainCurb(c: Vehicle, bay: Bay) {
  const hit = curbContact(c, bay);
  if (hit) return resolveContact(c, hit, bay.center);
}

export function parkingPosition(c: Vehicle, bay: Bay) {
  const spec = cars[c.index],
    body = bodyCenter(c, spec);
  const { along, right } = local(body, bay.center);
  const yaw = angle(body.yaw - bay.center.yaw),
    x = Math.abs(Math.cos(yaw)),
    z = Math.abs(Math.sin(yaw));
  const halfLength = (spec.length * x + spec.width * z) / 2,
    halfWidth = (spec.width * x + spec.length * z) / 2;
  const ahead = bay.length / 2 - halfLength - along,
    behind = bay.length / 2 - halfLength + along,
    curb = bay.width / 2 - halfWidth - right,
    lane = bay.width / 2 - halfWidth + right;
  return {
    along,
    right,
    yaw,
    ahead,
    behind,
    curb,
    lane,
    inside:
      Math.min(ahead, behind) >= 0.25 &&
      Math.min(curb, lane) >= 0 &&
      Math.abs(yaw) <= Math.PI / 36,
  };
}
export function parkingAttempt(c: Vehicle, bay: Bay) {
  return {
    ...parkingPosition(c, bay),
    reverse: 0,
    held: 0,
    touches: 0,
    touching: false,
    contactCooldown: 0,
    done: false,
  };
}
export type ParkingAttempt = ReturnType<typeof parkingAttempt>;
export function practiceParking(
  attempt: ParkingAttempt,
  c: Vehicle,
  bay: Bay,
  hand: boolean,
  contact: boolean,
) {
  if (attempt.done) return;
  const position = parkingPosition(c, bay);
  Object.assign(attempt, position);
  // Merge contact chatter from successive tyres into one episode.
  if (contact && !attempt.contactCooldown) attempt.touches++;
  attempt.contactCooldown = contact
    ? 0.35
    : Math.max(0, attempt.contactCooldown - step);
  attempt.touching = contact;
  if (
    c.gear === -1 &&
    c.v < 0 &&
    Math.abs(position.along) < 12 &&
    Math.abs(position.right) < 5
  )
    attempt.reverse -= c.v * step;
  const steady = Math.hypot(c.v, c.side) < 0.028 && Math.abs(c.spin) < 0.02;
  if (
    position.inside &&
    attempt.reverse >= 1 &&
    (hand || c.park) &&
    steady &&
    !contact
  )
    attempt.held += step;
  else attempt.held = 0;
  attempt.done = attempt.held >= 1 - 1e-8;
}

// Demonstration on this one approach, with the school automatic on dry asphalt.
// All movements go through the same idle torque, steering rate and brakes as a drive.
export function demonstrateParking(c: Vehicle, u: Input, t: number) {
  const end = c.dist >= 7.32;
  const target = c.dist < 0.1 || c.dist >= 7.08 ? 0 : c.dist < 3.36 ? 1 : -1;
  u.steer += Math.max(-3.8 * step, Math.min(3.8 * step, target - u.steer));
  u.brake = t < 1.65 || end ? 1 : 0;
  u.hand = t < 1.4 || (end && Math.abs(c.v) < 0.02);
  if (t > 0.85 && c.gear !== -1) shift(c, -1, 0);
  return t < 1.65
    ? "Señaliza, observa y selecciona R"
    : end
      ? "Detén el coche y acciona el freno de mano"
      : target === 1
        ? "Gira a la derecha y vigila el frontal"
        : target === -1
          ? "Contravolante a la izquierda"
          : c.dist < 0.1
            ? "Suelta el freno con suavidad"
            : "Centra el volante";
}
