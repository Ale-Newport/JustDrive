import { nearMimosa, mimosaWalls } from "./mimosa.ts";
import { nearOjeda, ojedaWalls } from "./ojeda.ts";
import { juanSurface, juanWalls } from "./juan-carlos.ts";
import { nearGregorio, gregorioWalls } from "./gregorio.ts";
import { nearProfesor, profesorWalls } from "./profesor-road.ts";
import { dobleWay, nearDoble, dobleKerbs } from "./diego-norte.ts";
import {
  radialArms,
  outerLip,
  innerLip,
  lipHeight,
  radialEnd,
} from "./radiales.ts";
import { miniKerbs, miniWay, nearMini } from "./mini.ts";
import { paradaKerbs } from "./parada.ts";
import { diegoKerbs, diegoWay } from "./diego.ts";
import { sackKerbs, sackWay } from "./fondo-saco.ts";
import { outer as ringRadius, ringKerb, kerb, radius } from "./valeriano.ts";
import { nearHarald, flickEdges } from "./harald.ts";
import { nearUpper, upperEdges } from "./alferez-sur.ts";
import { boundary, nearPad } from "./forecourt.ts";
import { pedalAtPressure } from "./clutch.ts";
import { localFarinos, farinosSegments } from "./farinos.ts";
import { boulevard, boulevards, kerbWidth, mallLip } from "./mall.ts";
import { nearAlferez, alferezSegments, alferez } from "./alferez.ts";
import { feria, kerbSegments } from "./feria.ts";
import {
  avenue,
  avenueLip,
  pastMedian,
  mouthEdges,
  cornerEdges,
  crossSection,
  avenues,
  avenuePlan,
  splitEdge,
  splitWay,
} from "./avenue.ts";
import { diazUpper, diazKerbs } from "./diaz.ts";
import { escaleritasEast } from "./light-frame.ts";
import { central, centralLip, centralAxis, at, signalSite } from "./lights.ts";
import {
  origin as fondosOrigin,
  kerbLevel,
  obliqueSpaces,
  bays,
  centre,
  changeSite,
  station,
} from "./fondos.ts";
import {
  matias,
  axis as arenaAxis,
  arenaStart,
  arenaEnd,
  curb as eastCurb,
  westCurb,
  kerbHeight,
} from "./matias.ts";
import { northSegments } from "./alferez-norte.ts";
import { nearNorth } from "./norte-frame.ts";
import { mouthSegments } from "./alferez-mouth.ts";
import { terraceSegments } from "./alferez-terrace.ts";
import { forkSegments, nearFork } from "./pirez-fork.ts";
import { nearPalm, palmSegments } from "./palm-crossing.ts";
import { riseSegments } from "./pirez-rise.ts";
import { courtSegments, nearCourt } from "./pirez-court.ts";
import { aulagaSegments } from "./aulaga.ts";
import { pirezSegments } from "./pirez.ts";
import { albahaca, curb, laneCentre, schoolLip } from "./saramago.ts";
import {
  homeLength,
  signalStart,
  signalEnd,
  signalKerb,
  homeKerb,
  eastBand,
  eastLip,
  rowCentre,
  parkRow,
  westLip,
} from "./home.ts";
import { north, south } from "./surface.ts";
import crossing from "./hoya-crossing.json";
import { bodyCenter, resolveContact, type Contact } from "./contact.ts";
import { lateralSpace } from "./formation.ts";
import {
  angle,
  clamp,
  distance,
  rng,
  width,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";
import {
  cars,
  drivingSpec,
  shift,
  step,
  type Vehicle,
  type Input,
} from "./vehicle.ts";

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
export const hoyaStation = 47.2;
export function hoyaBay(net: Network): Bay | undefined {
  const axis = hoyaAxis(net);
  if (!axis) return;
  const { edge: i, origin, len, way } = axis,
    edge = -i,
    band = eastBand;
  const station = hoyaStation,
    length = 8;
  const center = offset(net.point(edge, 1 - station / len), 0, rowCentre);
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
  // Synthetic occupation on the park side. Keep a clear approach to
  // both crossings, out of the junctions and inside the measured band.
  // Independent of the eastern teaching gap and its existing sequence.
  const west = rng(32196776);
  const sizes = [0, 1, 2, 3, 4, 5, 8];
  for (let u = 24; u < 188; u += 6.55) {
    if (west() < 0.32) continue;
    const index = sizes[Math.floor(west() * sizes.length)];
    const p = offset(
      origin,
      u + west() * 0.54,
      parkRow + (west() - 0.5) * 0.11,
    );
    parked.push({ ...p, index });
  }
  return {
    edge,
    t: 1 - (station - 6.3) / len,
    center,
    width: band,
    length,
    origin,
    halfWidth: width(way) / 2 + lateralSpace(way, len),
    curbStart: station - (crossing.fromU - 1),
    curbEnd: station,
    parked,
  };
}

// Project the tyre onto a curb normal. The part of the tyre reaching the
// top of each lip depends on its local height, radius and steering angle.
export function wheelExtent(
  spec: (typeof cars)[number],
  heading: number,
  height = 0.144,
) {
  return (
    spec.width * 0.067 * Math.abs(Math.cos(heading)) +
    Math.sqrt(height * (2 * spec.wheel - height)) * Math.abs(Math.sin(heading))
  );
}

// Offset of the pressure resultant from the hub along the kerb. At the
// height of the lip the wheel section is a rectangle. Cut the two edges
// meeting at the outer corner by the penetration depth and use the midpoint
// of their intersections with the wall. A parallel side contacts at its
// centre. Clipping each half prevents the reaction changing sides on a
// deep overlap. The signed moment arm is independent of kerb orientation.
export function wheelLever(
  spec: (typeof cars)[number],
  heading: number,
  depth: number,
  height = 0.144,
) {
  const x = Math.cos(heading),
    y = Math.sin(heading);
  const reach = (half: number, projection: number) => {
    if (Math.abs(projection) < 1e-8) return 0;
    return (
      Math.sign(projection) *
      Math.max(0, half - (0.5 * depth) / Math.abs(projection))
    );
  };
  return (
    y * reach(spec.width * 0.067, x) -
    x * reach(Math.sqrt(height * (2 * spec.wheel - height)), y)
  );
}

// The wheel envelope, unlike a body rectangle, allows overhang at the curb.
// The curb is only present on the modelled straight section, clear of driveways.
export function curbContact(c: Vehicle, bay: Bay): Contact | undefined {
  return straightCurb(
    c,
    bay.origin,
    (u, side) => (side < 0 ? eastLip(u) : westLip(u)),
    0,
    homeLength,
    "profile",
    // Do not push a car back across the service entrance when it has
    // already left the road and is travelling behind the kerb.
    Math.abs(local(c, bay.origin).along - homeLength) < 5 ? 0.34 : Infinity,
    homeKerb,
  );
}

export function schoolCurb(c: Vehicle) {
  return (
    straightCurb(
      c,
      offset(albahaca, 0, laneCentre),
      curb,
      -7.5,
      148,
      0,
      0.34,
      schoolLip,
    ) ??
    (c.x > 46055 && c.x < 46094 && c.z > 10670 && c.z < 10856
      ? polylineCurb(c, terraceSegments)
      : undefined) ??
    (c.x > 46034 && c.x < 46072 && c.z > 10845 && c.z < 10898
      ? polylineCurb(c, mouthSegments)
      : undefined) ??
    (nearNorth(c) ? polylineCurb(c, northSegments) : undefined) ??
    (nearFork(c) ? polylineCurb(c, forkSegments) : undefined) ??
    (nearPalm(c) ? polylineCurb(c, palmSegments) : undefined) ??
    (c.x > 46030 && c.x < 46056 && c.z > 10711 && c.z < 10816
      ? polylineCurb(c, riseSegments)
      : undefined) ??
    (nearCourt(c) ? polylineCurb(c, courtSegments) : undefined) ??
    (c.z < 10664 && c.z > 10610 && c.x < 45990
      ? polylineCurb(c, pirezSegments)
      : undefined) ??
    (c.z > 10539 && c.z < 10632 && c.x > 45932 && c.x < 45984
      ? polylineCurb(c, aulagaSegments)
      : undefined)
  );
}

// The east bay widens beside the stadium. Test each sidewall against
// the edge drawn at its own station. Let wheels traverse the dropped kerb.
export function arenaCurb(c: Vehicle) {
  return straightCurb(
    c,
    matias,
    (u, side) => (side > 0 ? eastCurb(u) : -westCurb(u)),
    arenaStart,
    arenaEnd,
    "profile",
    0.34,
    kerbHeight,
    arenaAxis,
  );
}
function straightCurb(
  c: Vehicle,
  base: Pose,
  halfWidth: number | ((station: number, side: number) => number),
  from: number,
  to: number,
  direction: number | "profile" = 0,
  maxDepth = typeof halfWidth === "number" ? Infinity : 0.34,
  lip?: (u: number, side: number) => number,
  centre?: (u: number) => number,
): Contact | undefined {
  const origin = local(c, base),
    spec = drivingSpec(c);
  if (
    origin.along < from - 3 ||
    origin.along > to + 3 ||
    (typeof halfWidth === "number"
      ? Math.abs(Math.abs(origin.right) - halfWidth) > 3.4
      : Math.abs(origin.right - (centre?.(origin.along) ?? 0)) > 12.6)
  )
    return;
  const side = Math.sign(origin.right - (centre?.(origin.along) ?? 0));
  const yaw = c.yaw - base.yaw,
    cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  let depth = 0,
    angleAtContact = 0,
    lever = 0;
  for (let i = 0; i < 4; i++) {
    const u = ((i < 2 ? 1 : 0) - spec.staticFront) * spec.base,
      v =
        (i % 2 ? 1 : -1) * spec.track * 0.5 -
        (spec.laden?.balance?.offset ?? 0);
    const arm = u * cos - v * sin,
      d = origin.along + arm;
    if (d < from || d > to) continue;
    const height = lip?.(d, side) ?? 0.144;
    if (height <= 0.072) continue;
    const width =
      typeof halfWidth === "number" ? halfWidth : halfWidth(d, side);
    const offset = side * (origin.right + u * sin + v * cos) - width;
    if (offset < -0.5 || !Number.isFinite(width)) continue;
    let tangent = direction === "profile" ? 0 : direction;
    if (direction === "profile" && typeof halfWidth === "function") {
      const rate =
        (side * (halfWidth(d + 0.04, side) - halfWidth(d - 0.04, side))) / 0.08;
      // A dropped kerb has no vertical wall. Never fit a tangent across its gap.
      if (Number.isFinite(rate)) tangent = Math.atan(rate);
    }
    const heading = yaw + c.tyres[i].steer - tangent;
    const span = wheelExtent(spec, heading, height);
    const pen = offset * Math.cos(tangent) + span;
    if (pen > maxDepth) continue;
    if (pen > depth) {
      depth = pen;
      angleAtContact = tangent;
      lever =
        wheelLever(spec, heading, pen, height) -
        side *
          (arm * Math.cos(tangent) + (u * sin + v * cos) * Math.sin(tangent));
    }
  }
  if (depth > 0)
    return {
      nx: side * Math.sin(base.yaw + angleAtContact),
      nz: -side * Math.cos(base.yaw + angleAtContact),
      depth,
      lever,
    };
}
export function constrainCurb(c: Vehicle, bay: Bay) {
  const hit = curbContact(c, bay);
  if (hit) return resolveContact(c, hit, bay.center);
}

export function parkingPosition(c: Vehicle, bay: Bay) {
  const spec = drivingSpec(c),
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

// Two arcs joined through a finite-rate steering reversal. Estimate how
// far the back axle will move sideways while steering passes through centre,
// then during the return arc. Only used for a demonstration at the Hoya bay.
export class ParkingDriver {
  phase = 0;
  target: Input = { gas: 0, brake: 1, hand: true, steer: 0, clutch: 0 };
  constructor(readonly bay: Bay) {}
  drive(c: Vehicle, u: Input, t: number) {
    const spec = drivingSpec(c),
      v = Math.max(0, -c.v);
    const p = parkingPosition(c, this.bay);
    const limit = Math.min(spec.steer, Math.atan(spec.base / 4.15));
    const rear = p.right - (spec.base / 2) * Math.sin(p.yaw);
    const radius = spec.base / Math.tan(limit / (1 + 0.012 * v * v));
    const crossingTime = (2 * limit) / 1.65;
    const projected =
      rear +
      radius * (1 - Math.cos(p.yaw)) -
      v * (crossingTime + 0.09) * Math.sin(p.yaw);
    if (t > 0.85 && c.gear !== -1) shift(c, -1, u.clutch);
    if (this.phase === 0 && c.dist > 0.1) this.phase = 1;
    // With the fluid path still driving through the steering reversal,
    // start unwinding slightly earlier where the bay allows it.
    const margin =
      spec.auto && !spec.ev
        ? clamp((this.bay.width - spec.width - 0.26) * 0.28, 0, 0.035)
        : 0;
    if (this.phase === 1 && projected >= -margin) this.phase = 2;
    if (
      this.phase === 2 &&
      p.yaw > (-v * (crossingTime * 0.25 + 0.068)) / radius
    )
      this.phase = 3;
    if (this.phase === 3 && p.yaw >= -0.019) this.phase = 4;
    const stop = this.phase === 4,
      hold = t < 1.6 || stop;
    const approach = (a: number, b: number, r: number) =>
      a + clamp(b - a, -step * r, step * r);
    const error = 0.76 - v,
      input = this.target;
    input.steer =
      this.phase === 1
        ? limit / spec.steer
        : this.phase === 2
          ? -limit / spec.steer
          : 0;
    input.gas = hold
      ? 0
      : spec.ev
        ? clamp(0.18 + 0.4 * error, 0, 1)
        : spec.auto
          ? 0
          : clamp(0.14 + 0.08 * error, 0, 1);
    input.clutch = spec.auto
      ? 0
      : hold
        ? 1
        : pedalAtPressure(clamp(0.027 + 0.221 * error, 0, 0.212));
    input.brake = hold ? 1 : clamp(-error * 0.52, 0, 0.4);
    input.hand = t < 1.4 || (stop && Math.abs(c.v) < 0.02);
    u.steer = approach(u.steer, input.steer, 3.8);
    u.gas = approach(u.gas, input.gas, 3.1);
    u.clutch = approach(u.clutch, input.clutch, 1.55);
    u.brake = approach(u.brake, input.brake, 4.8);
    u.hand = input.hand;
    return t < 1.6
      ? "Señaliza, observa y selecciona R"
      : stop
        ? "Detén el coche y acciona el freno de mano"
        : this.phase === 1
          ? "Gira a la derecha y vigila el frontal"
          : this.phase === 2
            ? "Contravolante a la izquierda"
            : this.phase === 3
              ? "Centra el volante"
              : spec.ev
                ? "Acelera con suavidad"
                : spec.auto
                  ? "Suelta el freno con suavidad"
                  : "Busca el punto de fricción";
  }
}

// Pose of the rear bumper along an arc for the current *road* wheel angle.
// d is positive in reverse and measured at the centre of the rear axle.
export function bumperAt(c: Vehicle, d: number) {
  const s = drivingSpec(c),
    k = Math.tan(c.wheel) / s.base,
    theta = -k * d;
  const axle = offset(
    c,
    -s.staticFront * s.base,
    -(s.laden?.balance?.offset ?? 0),
  );
  const at =
    Math.abs(k) < 1e-7
      ? offset(axle, -d, 0)
      : offset(axle, Math.sin(theta) / k, (1 - Math.cos(theta)) / k);
  at.yaw += theta;
  return offset(at, (s.base - s.length) / 2, 0);
}

export function fondosCurb(c: Vehicle, training = false) {
  return straightCurb(
    c,
    fondosOrigin,
    (u, side) =>
      !training && kerbLevel(u) < 0.072
        ? Infinity
        : side * (centre(u) + (side > 0 ? bays.hi : bays.lo)),
    5,
    269,
    "profile",
  );
}
// Simulated occupancy. Reserve the mapped gates and leave a buffer by each
// tree. Use the same positions for occlusion, mirrors, sensors and contacts.
export function fondosParking(net: Network) {
  if (!changeSite(net)) return [];
  const trees: Point[] = [];
  for (let x = 282; x <= 283; x++)
    for (let z = 71; z <= 73; z++)
      for (const [kind, , a, b] of net.palmas?.layers[x * 512 + z] ?? [])
        if (kind === "tree" || kind === "palm")
          trees.push({ x: a / 10, z: b / 10 });
  const random = rng(158857613),
    row: Parked[] = [];
  const place = (p: Pose, index: number) => {
    if (
      trees.some((t) => {
        const { along, right } = local(t, p);
        return (
          Math.abs(along) < cars[index].length * 0.5 + 0.52 &&
          Math.abs(right) < cars[index].width * 0.5 + 0.56
        );
      })
    )
      return;
    row.push({ ...p, index });
  };
  for (const side of [-1, 1]) {
    const q = side > 0 ? bays.hi - 1.02 : bays.lo + 1.04;
    for (let u = 10 + (side > 0 ? 4 : 0); u < 266; u += 6.2) {
      if (random() < 0.33 || [80, 161, 246].some((k) => Math.abs(k - u) < 8))
        continue;
      const index = [0, 1, 2, 4, 5, 8, 10][Math.floor(random() * 7)];
      const p = station(u, q + (random() - 0.5) * 0.11);
      if (side > 0 || net.twoLaneCourse) place(p, index);
    }
  }
  // Draw angled occupancy independently, keeping the east row stable.
  if (!net.twoLaneCourse) {
    const sizes = [0, 1, 2, 3, 8];
    for (const p of obliqueSpaces()) {
      if (random() < 0.32) continue;
      place(p, sizes[Math.floor(random() * sizes.length)]);
    }
  }
  return row;
}

export function centralCurb(c: Vehicle) {
  return straightCurb(
    c,
    central,
    centralLip,
    signalStart,
    signalEnd,
    "profile",
    0.34,
    signalKerb,
    centralAxis,
  );
}
export function centralParking(net: Network): Parked[] {
  if (!signalSite(net)) return [];
  return [-74, -68, -59.6, -53, -42, -36.8, -30, -24].map((u, i) => ({
    ...at(u, 4.23),
    index: [0, 1, 7, 3, 5, 0, 9, 2][i],
  }));
}

// Decorative occupancy with solid bodies. Exclude bus platforms, approaches
// to the crossings and the commercial entrances. No legal parking inference.
export function shoppingParking(net: Network): Parked[] {
  const result: Parked[] = [];
  const strips = [
    [0, 3.54, 24, 44],
    [0, 3.54, 147, 178],
    [1, -3.78, 24, 140],
    [1, 3.78, 45, 141],
    [2, 3.83, 21, 32],
    [2, 3.83, 112, 117],
    [3, -3.78, 20, 90],
  ];
  for (const [i, q, start, end] of strips) {
    const r = boulevards[i],
      random = rng(r.way + start);
    const road = net.nearest(at(start, 0, r), 4);
    if (!road.edge || net.way(road.edge)[0] !== r.way) continue;
    for (let u = start; u <= end; u += 6.38) {
      if (random() < 0.28) continue;
      const index = [0, 1, 2, 4, 7][Math.floor(random() * 5)];
      const drift = q > 0 ? (kerbWidth(r, u, 1) - 4.93) * 0.5 : 0;
      const center = q + drift + random() * 0.08 - 0.04;
      const limit = kerbWidth(r, u, q) - cars[index].width / 2 - 0.12;
      result.push({ ...at(u, clamp(center, -limit, limit), r), index });
    }
  }
  return result;
}

// Indicative occupancy on the four visible rows of Lomo San Lázaro
// and the median on Pintor Felo. Positive q faces away from the ring.
export const radialCars: Parked[] = [
  [0, 50.9, -2.16, 2],
  [0, 55.8, -10.43, 5],
  [0, 49.19, 3.21, 2, -1.1],
  [0, 52.48, 3.32, 1, -1.1],
  [0, 52.96, 10.36, 8],
  [1, 54.1, -9.41, 4],
  [1, 60.09, -9.38, 1],
  [1, 56.9, 5.08, 0],
  [2, 55.08, -10.53, 3],
  [2, 60.75, -10.49, 1],
  [2, 58.4, -2.35, 8],
  [2, 53.79, 1.97, 2],
  [2, 59.45, 1.96, 5],
  [2, 55.08, 10.28, 0],
  [2, 60.98, 10.23, 7],
].map(([j, u, q, index, angle]) => {
  const p = at(u, q, radialArms[j].site);
  return { ...p, yaw: p.yaw + (angle ?? (q < 0 ? Math.PI : 0)), index };
});

export function avenueParking(net: Network): Parked[] {
  const trees: Point[] = [];
  for (let x = 283; x <= 285; x++)
    for (let z = 69; z <= 71; z++)
      for (const [kind, , a, b] of net.palmas?.layers[x * 512 + z] ?? [])
        if (kind === "tree" || kind === "palm")
          trees.push({ x: a / 10, z: b / 10 });
  const result: Parked[] = [];
  for (const a of avenues) {
    const random = rng(a.way);
    const n = net.nearest(a.site, 4);
    if (!n.edge || net.way(n.edge)[0] !== a.way) continue;
    for (let u = -129; u < 132; u += 6.43) {
      const lane = crossSection(a, u);
      if (lane.clear < 7 || lane.reach < 38 || random() < 0.32) continue;
      const p = at(u, lane.left + 1.068, a.site);
      p.yaw += Math.atan(a.slope);
      const index = [0, 1, 2, 4, 7][Math.floor(random() * 5)];
      if (
        trees.some((t) => {
          const { along, right } = local(t, p);
          return (
            Math.abs(along) < cars[index].length / 2 + 0.5 &&
            Math.abs(right) < cars[index].width / 2 + 0.51
          );
        })
      )
        continue;
      result.push({ ...p, index });
    }
  }
  return result;
}

// Polygon boundary in road coordinates. The tyre centres can approach
// rounded corners from either side. Use the closest point of the whole
// perimeter, including finite ends, before selecting the deepest wheel.
const edges = [...avenuePlan.refuges.map((r) => [...r, r[0]]), splitEdge];
const roundEdges = [...mouthEdges, ...cornerEdges];
export function avenueCurb(c: Vehicle, way: number): Contact | undefined {
  const r = radius(c);
  if (Math.abs(r - kerb) < 4) return polylineCurb(c, ringKerb);
  if (r > ringRadius - 3 && r < radialEnd + 7) {
    for (const a of radialArms) {
      const { along, right } = local(c, a.site);
      if (along < 17 || along > radialEnd + 3 || Math.abs(right) > 25) continue;
      const l = a.legs[Number(right > a.middle)];
      const hit = straightCurb(
        c,
        a.site,
        (u, side) => (side === l.sign ? outerLip(l, u) : -innerLip(a, l, u)),
        Math.sqrt(ringRadius ** 2 - l.flare ** 2),
        radialEnd,
        "profile",
        0.34,
        (u, side) => (side !== l.sign && u < a.nose ? 0 : lipHeight(a, u)),
        (u) => l.sign * (innerLip(a, l, u) + outerLip(l, u)) * 0.5,
      );
      if (hit) return hit;
    }
  }
  if (r > 25 && r < 50) {
    const contact = polylineCurb(
      c,
      r < ringRadius + 4 ? roundEdges : mouthEdges,
    );
    if (contact) return contact;
  }
  const section = boulevard(way, c, 3);
  if (section)
    return straightCurb(
      c,
      section,
      (u, side) => kerbWidth(section, u, side),
      0,
      section.length,
      "profile",
      0.34,
      (u) => mallLip(section, u),
    );
  const a = avenue(way);
  if (a)
    return straightCurb(
      c,
      a.site,
      (u, side) => {
        const lane = crossSection(a, u);
        return side > 0 ? lane.right : -lane.left;
      },
      a.fromU,
      a.toU,
      "profile",
      0.34,
      (u) => (pastMedian(a, u) ? 0 : avenueLip(a, u)),
      (u) => {
        const lane = crossSection(a, u);
        return (lane.left + lane.right) * 0.5;
      },
    );
  if (!splitWay(way)) return;
  const s = escaleritasEast,
    p = local(c, s);
  if (p.along < -72 || p.along > 18 || p.right < 0.24 || p.right > 25) return;
  const spec = drivingSpec(c),
    angle = c.yaw - s.yaw;
  let hit: Contact | undefined;
  for (let i = 0; i < 4; i++) {
    const u = ((i < 2 ? 1 : 0) - spec.staticFront) * spec.base,
      v =
        (i % 2 ? 1 : -1) * spec.track * 0.5 -
        (spec.laden?.balance?.offset ?? 0);
    const x = p.along + u * Math.cos(angle) - v * Math.sin(angle);
    const z = p.right + u * Math.sin(angle) + v * Math.cos(angle);
    let shortest = 0.5,
      nx = 0,
      nz = 0;
    for (const line of edges)
      for (let j = 1; j < line.length; j++) {
        const [l, r] = line[j - 1],
          du = line[j][0] - l,
          dq = line[j][1] - r;
        const t = clamp(
          ((x - l) * du + (z - r) * dq) / (du * du + dq * dq),
          0,
          1,
        );
        const dx = x - l - du * t,
          dz = z - r - dq * t,
          d = Math.hypot(dx, dz);
        if (d > 1e-8 && d < shortest) {
          shortest = d;
          nx = dx / d;
          nz = dz / d;
        }
      }
    if (shortest >= 0.5) continue;
    const heading = angle + c.tyres[i].steer - Math.atan2(-nx, nz);
    const span = wheelExtent(spec, heading);
    const depth = span - shortest;
    if (depth > (hit?.depth ?? 0))
      hit = {
        nx: nx * Math.cos(s.yaw) - nz * Math.sin(s.yaw),
        nz: nx * Math.sin(s.yaw) + nz * Math.cos(s.yaw),
        depth,
        lever:
          (x - p.along) * nz -
          (z - p.right) * nx +
          wheelLever(spec, heading, depth),
      };
  }
  return hit;
}

export function padCurb(c: Vehicle) {
  if (nearPad(c)) return polylineCurb(c, boundary);
}
export function farinosCurb(c: Vehicle) {
  if (localFarinos(c)) return polylineCurb(c, farinosSegments);
}
export function feriaCurb(c: Vehicle): Contact | undefined {
  if (Math.abs(c.x - feria.x) > 50 || c.z - feria.z > 52 || c.z - feria.z < -94)
    return;
  return polylineCurb(c, kerbSegments);
}
// Only test nearby panels at physics frequency. Include the same 4 m
// fringe as the narrow phase in each bucket, including both endpoints.
const upperRows = new Map<number, typeof upperEdges>();
for (const panel of [
  ...upperEdges,
  ...flickEdges.filter((e) => e.height > 0.072),
]) {
  for (
    let k = Math.floor((panel.z - 4) / 8);
    k <= Math.floor((panel.z + 4) / 8);
    k++
  ) {
    if (!upperRows.has(k)) upperRows.set(k, []);
    upperRows.get(k)!.push(panel);
  }
}
export function diazCurb(c: Vehicle, way: number) {
  if (diazUpper(way, c)) return polylineCurb(c, diazKerbs);
}
export function alferezCurb(c: Vehicle) {
  if (nearUpper(c) || nearHarald(c)) {
    const row = upperRows.get(Math.floor(c.z / 8));
    return row && polylineCurb(c, row);
  }
  if (nearAlferez(alferez.ways[0], c)) return polylineCurb(c, alferezSegments);
}
import { penichetKerbs, nearPenichet } from "./penichet.ts";
import { pilarWay, nearPilar, pilarWalls } from "./pilar.ts";
// Index exactly the same four-metre neighbourhood used by polylineCurb.
// Insert in arc order so adjoining faces at a corner keep their tie break.
const pilarCells = new Map<number, typeof pilarWalls>();
const cell = (x: number, z: number) =>
  Math.floor(x / 8) * 8192 + Math.floor(z / 8);
for (const k of pilarWalls) {
  for (const x of [k.x - 4, k.x + 4])
    for (const z of [k.z - 4, k.z + 4]) {
      const id = cell(x, z);
      let list = pilarCells.get(id);
      if (!list) pilarCells.set(id, (list = []));
      list.push(k);
    }
}

export function sackCurb(c: Vehicle, way: number) {
  const section = juanSurface(way, c);
  if (section) {
    const hit = polylineCurb(c, juanWalls[section.ref - 403]);
    if (hit) return hit;
  }
  if (nearMimosa(c)) {
    const hit = polylineCurb(c, mimosaWalls);
    if (hit) return hit;
  }
  if (nearOjeda(c)) {
    const hit = polylineCurb(c, ojedaWalls);
    if (hit) return hit;
  }
  if (nearGregorio(c)) {
    const hit = polylineCurb(c, gregorioWalls);
    if (hit) return hit;
  }
  if (nearProfesor(c)) {
    const hit = polylineCurb(c, profesorWalls);
    if (hit) return hit;
  }
  if (nearPilar(c) && pilarWay(way)) {
    const walls = pilarCells.get(cell(c.x, c.z));
    const hit = walls && polylineCurb(c, walls);
    if (hit) return hit;
  }
  if (nearDoble(c) && dobleWay(way)) {
    const hit =
      (nearPenichet(c) && polylineCurb(c, penichetKerbs)) ||
      polylineCurb(c, dobleKerbs);
    if (hit) return hit;
  }
  if (miniWay(way) && nearMini(c)) {
    const hit = polylineCurb(c, miniKerbs);
    if (hit) return hit;
  }
  if (
    (way === diegoWay || way === sackWay || way === 1304250006) &&
    Math.abs(c.x - 46230) < 25 &&
    Math.abs(c.z - 10686) < 56
  ) {
    const hit = polylineCurb(c, diegoKerbs);
    if (hit) return hit;
  }
  if (way === diegoWay && Math.abs(c.z - 10607) < 44)
    return polylineCurb(c, paradaKerbs);
  if (
    way === sackWay ||
    (way === diegoWay && Math.abs(c.x - 46225) < 6 && Math.abs(c.z - 10707) < 9)
  )
    return polylineCurb(c, sackKerbs);
}
function polylineCurb(
  c: Vehicle,
  segments: ((typeof kerbSegments)[number] & { backLimit?: number })[],
) {
  const spec = drivingSpec(c);
  let deepest: Contact | undefined;
  const wheels = c.tyres.map((_, i) =>
    offset(
      c,
      ((i < 2 ? 1 : 0) - spec.staticFront) * spec.base,
      (i % 2 ? 1 : -1) * spec.track * 0.5 - (spec.laden?.balance?.offset ?? 0),
    ),
  );
  for (const { x, z, nx, nz, tx, tz, length, height, backLimit } of segments) {
    if (Math.abs(x - c.x) > 4 || Math.abs(z - c.z) > 4) continue;
    for (let i = 0; i < 4; i++) {
      const w = wheels[i],
        dx = w.x - x,
        dz = w.z - z;
      const u = dx * tx + dz * tz;
      if (u < -0.015 || u > length + 0.015) continue;
      const heading = w.yaw + c.tyres[i].steer - Math.atan2(tz, tx);
      // On a thin divider the opposite face can also fall within the
      // solver's penetration limit. Only the nearer side may push back.
      const distance = nx * dx + nz * dz;
      if (backLimit !== undefined && distance < -backLimit) continue;
      const depth = wheelExtent(spec, heading, height) - distance;
      if (depth > (deepest?.depth ?? 0) && depth < 0.42)
        deepest = {
          nx,
          nz,
          depth,
          lever:
            (w.x - c.x) * nz -
            (w.z - c.z) * nx +
            wheelLever(spec, heading, depth, height),
        };
    }
  }
  return deepest;
}
