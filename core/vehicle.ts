import {
  inputShaft,
  selectRatio,
  neutral,
  synchronize,
} from "./synchronizer.ts";
import {
  accessories,
  safetyCircuit,
  electricalState,
  type Switches,
} from "./electrics.ts";
import { retainHillBrake } from "./hill-assist.ts";
import { starterState, crank } from "./starter.ts";
import { idleConverter } from "./converter.ts";
import {
  barRatio,
  wheelMass,
  rideRate,
  stopForce,
  radialRate,
} from "./spring.ts";
import { loadedSpec, loadId, yawInertiaPerMass } from "./payload.ts";
import { coldClutch, dryClutch, clutchPressure } from "./clutch.ts";
import { relativeAir, sideLoad, type BodyWind } from "./wind.ts";
import { footprintScale } from "./paint-area.ts";
import type { WheelWake } from "./wheel-wake.ts";
import { wheelFilm, waterContact } from "./water.ts";
import { surfaces, patchGrip } from "./surface.ts";
import { clamp, type Pose, type RoadPlane } from "./network.ts";
export const step = 1 / 120;

export { yawInertiaPerMass } from "./payload.ts";
type Spec = [
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  number,
];
const specs: Spec[] = [
  // Nombre, caja, kg, batalla, longitud, ancho, alto, kW, Nm, grupo, CdA, tracción, pintura, litros o kWh
  [
    "Compacto escuela",
    "Automático",
    1340,
    2.64,
    4.27,
    1.8,
    1.46,
    96,
    225,
    3.8,
    0.65,
    "F",
    "#ffbd19",
    48,
  ],
  [
    "Compacto escuela",
    "Manual",
    1290,
    2.62,
    4.24,
    1.8,
    1.46,
    85,
    200,
    3.9,
    0.65,
    "F",
    "#d9e6ef",
    50,
  ],
  [
    "Urbano",
    "Manual",
    982,
    2.4,
    3.66,
    1.66,
    1.48,
    53,
    98,
    4.4,
    0.61,
    "F",
    "#58bcc4",
    36,
  ],
  [
    "Urbano",
    "Automático",
    1050,
    2.46,
    3.8,
    1.68,
    1.5,
    65,
    136,
    4.1,
    0.63,
    "F",
    "#d94135",
    38,
  ],
  [
    "Berlina",
    "Automático",
    1540,
    2.85,
    4.82,
    1.83,
    1.43,
    145,
    310,
    3.4,
    0.57,
    "R",
    "#4177bd",
    60,
  ],
  [
    "SUV compacto",
    "Manual",
    1460,
    2.68,
    4.36,
    1.84,
    1.63,
    110,
    250,
    4.1,
    0.79,
    "F",
    "#c66b3c",
    50,
  ],
  [
    "SUV grande",
    "Automático",
    2110,
    2.94,
    4.95,
    1.98,
    1.81,
    194,
    420,
    3.65,
    0.91,
    "4",
    "#748980",
    72,
  ],
  [
    "Deportivo",
    "Manual",
    1410,
    2.51,
    4.39,
    1.92,
    1.28,
    236,
    415,
    3.45,
    0.64,
    "R",
    "#e32c35",
    56,
  ],
  [
    "Eléctrico urbano",
    "Eléctrico",
    1310,
    2.54,
    4.02,
    1.74,
    1.54,
    90,
    250,
    8.5,
    0.58,
    "F",
    "#79b495",
    44,
  ],
  [
    "Gran turismo EV",
    "Eléctrico",
    2030,
    2.97,
    4.89,
    1.91,
    1.45,
    285,
    520,
    9.3,
    0.51,
    "4",
    "#b0c1d9",
    83,
  ],
  [
    "Furgoneta ligera",
    "Manual",
    1730,
    2.97,
    4.76,
    1.91,
    1.93,
    100,
    310,
    4.25,
    0.99,
    "F",
    "#e1e4dc",
    65,
  ],
  [
    "Familiar",
    "Automático",
    1615,
    2.78,
    4.71,
    1.84,
    1.52,
    130,
    320,
    3.7,
    0.67,
    "4",
    "#853745",
    58,
  ],
];
const emptyCars = specs.map(
  (
    [
      name,
      box,
      mass,
      base,
      length,
      width,
      height,
      kw,
      torque,
      final,
      drag,
      drive,
      color,
      tank,
    ],
    i,
  ) => ({
    name,
    box,
    mass,
    base,
    length,
    width,
    height,
    kw,
    torque,
    final,
    drag,
    drive,
    color,
    tank,
    ev: box === "Eléctrico",
    auto: box !== "Manual",
    track: width * 0.86,
    tread: (width * 0.134 * 0.207) / 0.236,
    staticFront: drive === "F" ? 0.598 : drive === "R" ? 0.49 : 0.534,
    wheel: 0.29 + (height - 1.3) * 0.1,
    cg: height * 0.36,
    steer: 0.6 - (base - 2.5) * 0.11,
    brake: i === 7 ? 11 : 9.6,
    ratios:
      box === "Eléctrico"
        ? [0, 1]
        : box === "Manual"
          ? [0, 3.62, 2.05, 1.36, 1.03, 0.82, 0.68]
          : [0, 4.1, 2.43, 1.62, 1.13, 0.91, 0.72, 0.59],
  }),
);
export type CarSpec = (typeof emptyCars)[number] & {
  laden?: {
    curbMass: number;
    curbFront: number;
    yawRadius2: number;
    frontSpring: number;
    rearSpring: number;
    balance?: {
      offset: number;
      roll: number;
      front: { mass: number; spring: number };
      rear: { mass: number; spring: number };
    };
    heave: number;
    pitch: number;
  };
};
export const cars: CarSpec[] = emptyCars;
export type Input = {
  gas: number;
  brake: number;
  clutch: number;
  steer: number;
  direct?: boolean;
  hillAssist?: boolean;
  hand: boolean;
};
export function drivingSpec(c: { index: number; loadout?: number }) {
  const base = cars[c.index];
  return c.loadout ? loadedSpec(base, c.loadout) : base;
}

// All map spawn points and camera mounts use the original reference
// vehicle. Only the physics pose moves with the mass centre.
function shiftPose(p: Pose, distance: number, offset = 0): Pose {
  return {
    x: p.x + distance * Math.cos(p.yaw) - offset * Math.sin(p.yaw),
    z: p.z + distance * Math.sin(p.yaw) + offset * Math.cos(p.yaw),
    yaw: p.yaw,
  };
}
export function cabinPose(c: Pose & { index: number; loadout?: number }) {
  if (!c.loadout) return c;
  const s = drivingSpec(c);
  return shiftPose(
    c,
    (cars[c.index].staticFront - s.staticFront) * s.base,
    -(s.laden?.balance?.offset ?? 0),
  );
}
export function vehicle(index: number, p: Pose, loadout = 0) {
  const id = loadId(loadout);
  const s = loadedSpec(cars[index], id);
  return {
    ...(id
      ? shiftPose(
          p,
          (s.staticFront - cars[index].staticFront) * s.base,
          s.laden?.balance?.offset,
        )
      : p),
    ...(id ? { loadout: id } : {}),
    v: 0,
    side: 0,
    spin: 0,
    wheel: 0,
    ax: 0,
    // Part of dv/dt that does not act at road level, in m/s².
    pitchCorrection: 0,
    brakeYaw: 0,
    ay: 0,
    rollRate: 0,
    pitchRate: 0,
    changeTime: 0,
    clutch: coldClutch(),
    shaft: inputShaft(),
    starter: starterState(),
    electrical: electricalState(),
    pressure: 0,
    servoReserve: 1,
    brakeStroke: 0,
    hillTime: 0,
    hillHolding: false,
    pitchDemand: 0,
    pitchVelocity: 0,
    longitudinalTransfer: 0,
    rollDemand: 0,
    rollVelocity: 0,
    transferredAcceleration: 0,
    abs: false,
    tc: false,
    esc: false,
    tyres: Array.from({ length: 4 }, () => ({
      load: 0,
      force: 0,
      lateral: 0,
      omega: 0,
      angle: 0,
      steer: 0,
      windup: 0,
      slip: 0,
      compression: 0,
      damper: 0,
      grip: 0,
      film: 0,
      waterLoad: 0,
      waterDrag: 0,
      driveTorque: 0,
      tractionBrake: 0,
      brakeTemp: 20,
      valve: 0,
      brakeLimit: 0,
      yawRelief: 0,
      appliedBrake: 0,
      brakeSlip: 0,
      brakePower: 0,
      profile: 0,
      roadRise: 0,
      freeRise: 9.81 / radialRate,
      hub: 0,
      hubSpeed: 0,
      sprung: 0,
      springSpeed: 0,
      vertical: 0,
      thump: 0,
      rumble: 0,
    })),
    bodyRise: s.laden?.heave ?? 0,
    bodyPitch: s.laden?.pitch ?? 0,
    bodyRoll: s.laden?.balance?.roll ?? 0,
    roll: 0,
    pitch: 0,
    rpm: s.ev ? 0 : 850,
    gear: s.auto ? 1 : 0,
    gearFrom: 0,
    selected: false,
    converterWatts: 0,
    converterJoules: 0,
    park: false,
    on: true,
    dist: 0,
    index,
    energy: s.tank,
    temp: 20,
  };
}
export type Vehicle = ReturnType<typeof vehicle>;
// IndexedDB reports can predate the four-point vertical model. Start
// retries from a deep copy so the incident stored in memory stays intact.
export function restoreVehicle(saved: Vehicle): Vehicle {
  const fresh = vehicle(saved.index, {
    x: saved.x,
    z: saved.z,
    yaw: saved.yaw,
  });
  return {
    ...fresh,
    ...saved,
    clutch: { ...fresh.clutch, ...saved.clutch },
    shaft: { ...fresh.shaft, ...saved.shaft },
    starter: { ...fresh.starter, ...saved.starter },
    electrical: { ...fresh.electrical, ...saved.electrical },
    tyres: fresh.tyres.map((tyre, j) => ({
      ...tyre,
      ...saved.tyres?.[j],
      hub: saved.tyres?.[j]?.hub ?? saved.tyres?.[j]?.roadRise ?? 0,
    })),
  };
}
export function gearRPM(c: Vehicle, gear: number) {
  const s = cars[c.index];
  return (
    (carrierSpeed(c) *
      s.final *
      (gear === -1 ? (s.ev ? -1 : -3.35) : s.ratios[gear]) *
      30) /
    Math.PI
  );
}
export function shift(c: Vehicle, n: number, clutch: number, assist = false) {
  const s = cars[c.index];
  if (!s.auto && !assist && clutch < 0.7 && n !== 0) return false;
  if (
    !Number.isInteger(n) ||
    n < -1 ||
    n >= s.ratios.length ||
    (Math.abs(c.v) > 0.4 && ((n < 0 && c.v > 0) || (n > 0 && c.v < 0)))
  )
    return false;
  if (!s.auto && !assist && c.gear !== n && n > 0 && gearRPM(c, n) > 6600)
    return false;
  c.park = false;
  const firstDrive = s.auto && !s.ev && !c.selected && n === 1 && c.gear === 1;
  if (c.gear !== n || firstDrive) {
    if (!s.auto && !assist) {
      if (c.gear && !c.shaft.active) c.shaft.rpm = gearRPM(c, c.gear);
      selectRatio(c.shaft, gearRPM(c, n), n > 0 && Math.abs(c.v) > 0.4);
    }
    c.gearFrom = firstDrive ? 0 : c.gear;
    c.changeTime = 0.15;
  }
  c.selected = n !== 0;
  c.gear = n;
  return true;
}
// First-order lateral force response to distance rolled. The fit in
// Sensors 22 (2022), 6380, eq. 6 and table 2 uses m/s and N. Limit the
// inputs to the range used here and fade to the static solver at low speed.
export function lateralLength(load: number, speed: number) {
  const f = clamp(load, 2000, 6000),
    v = clamp(Math.abs(speed), 30 / 3.6, 70 / 3.6);
  return -0.14 + 0.021 * v + 0.00019 * f - 1.6e-8 * f * f;
}
export function relaxLateral(
  previous: number,
  target: number,
  load: number,
  speed: number,
  dt = step,
) {
  const v = Math.abs(speed);
  if (v <= 3 || load <= 0) return target;
  const blend = clamp((v - 3) / (30 / 3.6 - 3), 0, 1);
  const memory =
    blend *
    blend *
    (3 - 2 * blend) *
    Math.exp((-dt * v) / lateralLength(load, v));
  return target + (previous - target) * memory;
}

// Symmetric open axle. At the carrier the rotational speed is the
// mean of the two half-shafts, including during reverse and cornering.
export function carrierSpeed(c: Vehicle) {
  const s = cars[c.index],
    [fl, fr, rl, rr] = c.tyres;
  if (!c.dist) return c.v / s.wheel;
  const front = (fl.omega + fr.omega) / 2,
    rear = (rl.omega + rr.omega) / 2;
  return s.drive === "F" ? front : s.drive === "R" ? rear : (front + rear) / 2;
}
// Lumped rotor/pad model, not an instrument reading. Effective heat
// capacities, pressure time constants and fade curve are sim parameters.
export const brakeFactor = (temperature: number) =>
  1 - 0.42 * clamp((temperature - 340) / 245, 0, 1);
// One sprung roll degree of freedom in equivalent lateral-acceleration
// units. Direct load transfer is immediate. The remaining roll moment is
// reacted by the spring and damper, not by the inertia of the body.
export function rollTransfer(c: Vehicle, support: number, dt = step) {
  const w = 10.1 * Math.sqrt(0.54 / drivingSpec(c).cg);
  const damping = 0.76 * w;
  const direct = 0.28;
  if (!c.dist && !c.tyres[0].load) c.rollDemand = support;
  c.rollVelocity +=
    dt * (w * w * (support - c.rollDemand) - damping * c.rollVelocity);
  c.rollDemand += dt * c.rollVelocity;
  const reaction = c.rollDemand + (damping * c.rollVelocity) / (w * w);
  c.transferredAcceleration = direct * support + (1 - direct) * reaction;
  return c.transferredAcceleration;
}
// The tyre forces act below the centre of mass. Only part of this moment
// goes straight through the suspension links. The displacement state
// drives the body, while displacement plus damper force loads the axles.
// Both are expressed in equivalent m/s². Seed static support on a hill.
export function pitchTransfer(c: Vehicle, support: number, dt = step) {
  const stiffness = 141,
    damping = 16,
    direct = 0.32;
  if (!c.dist && !c.tyres[0].load) c.pitchDemand = support;
  c.pitchVelocity +=
    dt * (stiffness * (support - c.pitchDemand) - damping * c.pitchVelocity);
  c.pitchDemand += dt * c.pitchVelocity;
  const reaction = c.pitchDemand + (damping * c.pitchVelocity) / stiffness;
  c.longitudinalTransfer = direct * support + (1 - direct) * reaction;
  return c.longitudinalTransfer;
}
// Reduce only the lateral peak of an overloaded contact. The unloaded
// contact never exceeds the friction circle of its current material.
export function cornerPeak(cap: number, load: number, nominal: number) {
  return cap * (1 - 0.115 * clamp(load / nominal - 1, 0, 1.5));
}
// Per-wheel simplified hydraulic modulator. Brake forces are represented
// at the rim in newtons. The previous wheel speed is the feedback channel.
// Use a slip band above the knee of the implicit tyre force curve.
const refillRate = 2.7;
const outletRate = 8;
export function modulate(
  tyre: Vehicle["tyres"][number],
  request: number,
  longitudinal: number,
  radius: number,
  nominal: number,
  enabled: boolean,
) {
  const v = Math.abs(longitudinal);
  const slip = clamp(
    1 - (tyre.omega * radius * Math.sign(longitudinal)) / Math.max(0.3, v),
    -1,
    1,
  );
  const delta = slip - tyre.brakeSlip;
  tyre.brakeSlip = slip;
  // Vary the outlet duty continuously around the two slip thresholds.
  // Crossing one threshold by a tiny amount must not cause a full
  // pressure dump in one tick. Rapid lock-up still opens it fully.
  const outlet = clamp(
    Math.max(
      (slip - 0.102) / 0.012,
      Math.min((slip - 0.069) / 0.01, (delta - 0.011) / 0.006),
    ),
    0,
    1,
  );
  if (!enabled || v < 1.6 || request < 0.01 * nominal) {
    tyre.valve = 0;
    tyre.brakeLimit = request;
  } else if (outlet > 0) {
    tyre.valve = -1;
    // Rapid pressure release. A wheel which is still slowing after one
    // control step opens the outlet further.
    tyre.brakeLimit = Math.max(
      0,
      Math.min(request, tyre.brakeLimit) -
        nominal *
          step *
          outlet *
          (outletRate + 40 * Math.min(0.35, Math.max(0, delta))),
    );
  } else if (tyre.valve && slip > 0.058) {
    tyre.valve = 1;
    tyre.brakeLimit = Math.min(request, tyre.brakeLimit);
  } else if (tyre.valve) {
    tyre.brakeLimit = Math.min(
      request,
      tyre.brakeLimit + step * nominal * refillRate,
    );
    tyre.valve = tyre.brakeLimit < request ? 2 : 0;
  } else tyre.brakeLimit = request;
  return tyre.brakeLimit;
}
type Corner = Vehicle["tyres"][number];
const verticalStep = step / 4;
// Load transfer changes how far the hub can rise before the tyre leaves
// the road. Keep that distance alongside the instantaneous suspension state.
export { radialRate };
export function tyreClearance(
  t: Pick<Corner, "hub" | "roadRise" | "freeRise">,
) {
  return Math.max(
    0,
    (t.hub ?? 0) - (t.roadRise ?? 0) - (t.freeRise ?? 9.81 / radialRate),
  );
}

// Mean radial reaction per kg over one suspension substep. Interpolate
// compression linearly and integrate just the interval in which the tyre
// both touches the surface and pushes on it. Damping cannot act across air.
export function radialSupport(
  compression: number,
  closing: number,
  dt = verticalStep,
) {
  const damp = 0.74 * closing;
  const start = radialRate * compression + Math.min(0, damp);
  const end = start + radialRate * closing * dt;
  const impact = Math.max(0, damp);
  if (start <= 0 && end <= 0) return 0;
  if (start >= 0 && end >= 0) return 0.5 * (start + end) + impact;
  const positive = Math.max(start, end);
  return (0.5 * positive + impact) * (positive / Math.abs(end - start));
}
function settled(t: Corner, rise: number) {
  return (
    !rise && !t.roadRise && !t.hub && !t.sprung && !t.hubSpeed && !t.springSpeed
  );
}
function settle(t: Corner, rise: number, reaction: number) {
  t.roadRise = rise;
  if (
    !rise &&
    Math.abs(t.hub) +
      Math.abs(t.hubSpeed) +
      Math.abs(t.sprung) +
      Math.abs(t.springSpeed) <
      1e-8
  ) {
    t.hub = t.hubSpeed = t.sprung = t.springSpeed = t.vertical = 0;
  }
  t.load = reaction > 1e-8 ? reaction : 0;
}
// Integrate wheel and quarter-body about static equilibrium. The vertical
// tyre cannot pull the wheel down after lift-off.
function corner(
  t: Corner,
  road: number,
  slope: number,
  body: number,
  wheel: number,
  reference: number,
  rate: number,
  preload: number,
  bar: number,
) {
  const travel = t.hub - t.sprung;
  const relative = t.hubSpeed - t.springSpeed;
  // Dynamics are relative to the loaded rest position. The spring
  // stop acts on total compression, with its static force removed.
  const stop = stopForce(travel + preload) - stopForce(preload);
  const spring =
    (reference - wheel) *
      (rate * rate * travel + (relative > 0 ? 5.4 : 8.2) * relative + stop) +
    bar;
  // Subtract the static support before multiplying by mass so a car
  // spawned on a raised platform remains exactly at equilibrium.
  const reaction = radialSupport(
    t.freeRise + (road - t.hub),
    slope - t.hubSpeed,
  );
  const tyre = reference * (reaction - radialRate * t.freeRise);
  t.vertical = spring / body;
  t.hubSpeed += (verticalStep * (tyre - spring)) / wheel;
  t.springSpeed += verticalStep * t.vertical;
  t.hub += verticalStep * t.hubSpeed;
  t.sprung += verticalStep * t.springSpeed;
  t.thump = Math.max(t.thump, Math.min(1.2, Math.abs(relative) * 0.75));
  // freeRise already encodes the loaded support. Convert the radial
  // response with the same reference mass as the hub equation or a
  // raised contact would apply the payload a second time.
  return reference * reaction;
}
// Anti-roll torque from local suspension travel. Read BOTH deflections
// before stepping either corner. The bar redistributes force in the axle,
// never adding a common heave input or duplicating inertial roll transfer.
function suspension(
  left: Corner,
  right: Corner,
  a: number,
  b: number,
  mass: number,
  unloaded: number,
  loadL: number,
  loadR: number,
  front: boolean,
  preload: number,
  bias?: { mass: number; spring: number },
) {
  left.freeRise = loadL / (unloaded * radialRate);
  right.freeRise = loadR / (unloaded * radialRate);
  left.thump *= 1 - 14 * step;
  right.thump *= 1 - 14 * step;
  if (settled(left, a) && settled(right, b)) {
    left.vertical = right.vertical = 0;
    left.load = Math.max(0, loadL);
    right.load = Math.max(0, loadR);
    return;
  }
  const wheel = wheelMass(unloaded);
  const body = mass - wheel;
  const rate = rideRate(front);
  const stiffness = (unloaded - wheel) * rate * rate * barRatio(front);
  const slopeL = (a - left.roadRise) / step,
    slopeR = (b - right.roadRise) / step;
  let sumL = 0,
    sumR = 0;
  for (let n = 0; n < 4; n++) {
    const bar =
      stiffness * (left.hub - left.sprung - (right.hub - right.sprung));
    sumL += corner(
      left,
      left.roadRise + slopeL * n * verticalStep,
      slopeL,
      body - (bias?.mass ?? 0),
      wheel,
      unloaded,
      rate,
      preload - (bias?.spring ?? 0),
      bar,
    );
    sumR += corner(
      right,
      right.roadRise + slopeR * n * verticalStep,
      slopeR,
      body + (bias?.mass ?? 0),
      wheel,
      unloaded,
      rate,
      preload + (bias?.spring ?? 0),
      -bar,
    );
  }
  settle(left, a, sumL / 4);
  settle(right, b, sumR / 4);
}
const stopSpeed = 0.028;
// Solve the static contact reactions before locking the body. The hand
// lever acts on the back axle. A free wheel can carry lateral load, but
// has no longitudinal reaction along its own heading in neutral.
function brakeEquilibrium(
  c: Vehicle,
  hand: boolean,
  patches: RoadPlane["patches"],
  target: number,
  side: number,
  airMoment: number,
  drive: number,
  brakeBias: number,
  regen: number,
) {
  const s = drivingSpec(c),
    m = s.mass;
  const contacts = c.tyres.map((tyre, j) => {
    const front = j < 2;
    const axle = s.drive === "4" ? 0.5 : Number(front === (s.drive === "F"));
    const service =
      m * c.pressure * s.brake * (front ? brakeBias : 1 - brakeBias) * 0.5;
    const brake =
      service * brakeFactor(tyre.brakeTemp) +
      regen * m * axle * 0.5 +
      (hand && !front ? 3 * (s.laden?.curbMass ?? m) : 0);
    const patch = patches?.[j];
    const ramp = tyre.load * (patch?.grade ?? 0);
    target += ramp;
    return {
      tyre,
      front,
      ramp,
      bank: tyre.load * (patch?.bank ?? 0),
      cos: Math.cos(tyre.steer),
      sin: Math.sin(tyre.steer),
      cap: tyre.load * tyre.grip,
      drive: drive * axle * 0.5,
      brake,
      arm: (j % 2 ? 0.5 : -0.5) * s.track - (s.laden?.balance?.offset ?? 0),
      low: 0,
      high: 0,
      x: 0,
      y: 0,
    };
  });
  const frontLoad = c.tyres[0].load + c.tyres[1].load,
    rearLoad = c.tyres[2].load + c.tyres[3].load;
  // Split longitudinal grip can create a yaw couple. Correct it by
  // transferring lateral support between axles. Fail back to sliding
  // dynamics if the force and moment constraints cannot be satisfied.
  let frontSide = side * s.staticFront - airMoment / s.base;
  for (let pass = 0; pass < 12; pass++) {
    let lower = 0,
      upper = 0,
      base = 0;
    for (const p of contacts) {
      const y = p.front ? frontSide : side - frontSide;
      const load = p.front ? frontLoad : rearLoad;
      if (!load && Math.abs(y) > 1e-6) return false;
      p.y = p.bank + (load ? (y * p.tyre.load) / load : 0);
      if (Math.abs(p.y) > p.cap) return false;
      // Intersect the friction circle with the range of torques
      // available about the wheel spindle in the turned frame.
      const limit = Math.sqrt(Math.max(0, p.cap * p.cap - p.y * p.y));
      const demand = p.drive - p.sin * p.y;
      p.low = Math.max(-limit, (demand - p.brake) / p.cos);
      p.high = Math.min(limit, (demand + p.brake) / p.cos);
      if (p.low > p.high) return false;
      p.x = clamp(0, p.low, p.high);
      base += p.x;
      lower += p.low;
      upper += p.high;
    }
    if (target < lower || target > upper) return false;
    const bound = target > base ? upper : lower;
    const share = bound === base ? 0 : (target - base) / (bound - base);
    let moment = airMoment;
    for (const p of contacts) {
      p.x += share * ((target > base ? p.high : p.low) - p.x);
      moment -= p.arm * (p.x - p.ramp);
    }
    const next = side * s.staticFront - moment / s.base;
    if (Math.abs(next - frontSide) < 0.001) {
      for (const p of contacts) {
        p.tyre.force = p.cos * p.x + p.sin * p.y;
        p.tyre.lateral = p.cos * p.y - p.sin * p.x;
        p.tyre.driveTorque = p.drive * s.wheel;
      }
      return true;
    }
    frontSide = next;
  }
  return false;
}

export function advance(
  c: Vehicle,
  u: Input,
  ground: number | RoadPlane,
  wet = false,
  assist = false,
  rough = false,
  wind?: BodyWind,
  filmMM = 0,
  switches?: Switches,
  wake?: WheelWake,
) {
  const s = drivingSpec(c),
    dt = step,
    m = s.mass,
    g = 9.81,
    patches = typeof ground === "number" ? undefined : ground.patches;

  const speed = Math.abs(c.v),
    auto = s.auto || assist;
  // A calibrated handwheel already reports a position. Only apply the
  // speed-dependent assist and slew limit to virtual controls.
  if (u.direct && Number.isFinite(u.steer))
    c.wheel = clamp(u.steer, -1, 1) * s.steer;
  else
    c.wheel += clamp(
      ((Number.isFinite(u.steer) ? u.steer : 0) * s.steer) /
        (1 + 0.012 * speed ** 2) -
        c.wheel,
      -dt * 1.65,
      dt * 1.65,
    );
  const { grade, bank, twist } =
    typeof ground === "number" ? { grade: ground, bank: 0, twist: 0 } : ground;
  const normal = g / Math.sqrt(1 + grade * grade + bank * bank),
    gravity = normal * grade,
    gravityRight = normal * bank;
  const { staticFront, track } = s;
  const bias = s.laden?.balance,
    offset = bias?.offset ?? 0;
  // Payload changes the sprung body. Keep the original wheels, tyre
  // reference patches, handbrake torque and brake thermal mass.
  const curbMass = s.laden?.curbMass ?? m;
  const curbFront = s.laden?.curbFront ?? staticFront;
  const nominalFront = curbMass * g * curbFront * 0.5;
  const nominalRear = curbMass * g * (1 - curbFront) * 0.5;
  // CdA is already an area. Estimate lateral projected area separately.
  // Reference pressure centre above the ground and ahead of the CG.
  const air = wind && (wind.x || wind.z) ? relativeAir(c, wind) : undefined;
  const pressure = 0.61 * (air ? Math.hypot(air.along, air.across) : speed);
  const aero = air
    ? pressure * s.drag * air.along
    : -0.61 * s.drag * c.v * speed;
  const loadAir =
    wind && (air || wind.nose || wind.tail) ? sideLoad(c, s, wind) : undefined;
  const lateralAir = loadAir?.lateral ?? 0;
  const airYaw = loadAir?.yaw ?? 0;
  const rollMoment = lateralAir * 0.55 * s.height;
  // dv/dt includes yaw rate times lateral velocity (rotating frame).
  // Approximate drag as acting at the centre of mass, so coasting
  // through still air alone does not pitch the chassis. Use the
  // correction from the same integration step as ax.
  const airCorrection = aero / m;
  const correction = !speed && !c.spin ? airCorrection : c.pitchCorrection;
  const longitudinal = pitchTransfer(c, c.ax + gravity - correction);
  const front = clamp(
    staticFront - (longitudinal * s.cg) / (s.base * normal),
    0.22,
    0.84,
  );
  const lateralShift = clamp(
    (rollTransfer(c, c.ay + gravityRight - rollMoment / (m * s.cg)) * s.cg) /
      (normal * track),
    -0.46,
    0.46,
  );
  // Positive offset moves the centre of mass to the right. Keep
  // the static transfer in kg independent of fore/aft acceleration.
  const shiftFront = bias
    ? clamp(lateralShift - bias.front.mass / (m * front), -0.46, 0.46)
    : lateralShift;
  const shiftRear = bias
    ? clamp(lateralShift - bias.rear.mass / (m * (1 - front)), -0.46, 0.46)
    : lateralShift;
  // Equal and opposite transfer between diagonals leaves axle loads and
  // the total normal force unchanged even when one corner is nearly unloaded.
  const diagonalLimit =
    0.94 *
    m *
    normal *
    Math.min(front, 1 - front) *
    (0.5 - Math.max(Math.abs(shiftFront), Math.abs(shiftRear)));
  const diagonal = clamp(m * 45 * twist, -diagonalLimit, diagonalLimit);
  c.abs = c.tc = c.esc = false;
  c.changeTime = Math.max(0, c.changeTime - dt);
  if (auto && c.gear > 0 && !s.ev && c.changeTime === 0) {
    const shiftUp = 2550 + 2650 * u.gas;
    if (c.rpm > shiftUp && c.gear < s.ratios.length - 1) {
      c.gear++;
      c.changeTime = 0.29;
    } else if (c.gear > 1 && c.rpm < 1100 + u.gas * 530) {
      c.gear--;
      c.changeTime = 0.21;
    }
  }
  const ratio =
    (c.gear === -1 ? (s.ev ? -1 : -3.35) : s.ratios[c.gear]) * s.final;
  const coupled = carrierSpeed(c) * ratio * 9.5493;
  const syncing = !auto && c.shaft.active;
  let reaction = 0;
  if (!auto) {
    if (ratio) reaction = synchronize(c.shaft, coupled, dt);
    else neutral(c.shaft, c.rpm, clutchPressure(u.clutch), dt);
    if (syncing) c.changeTime = Math.max(0.05, c.changeTime);
  }
  const engagement = syncing ? 0 : clamp(1 - c.changeTime / 0.25, 0, 1);
  let drive = 0,
    pumpLoss = 0;
  c.converterWatts = 0;
  if (c.energy <= 0) {
    c.on = false;
    c.rpm = 0;
  }
  crank(
    c,
    s,
    u.clutch,
    assist,
    dt,
    safetyCircuit(u.brake > 0.1, switches?.blink),
  );
  accessories(c, s.ev, dt, u.brake > 0.1 || c.hillHolding, switches);
  if (!auto && !c.on) dryClutch(c.clutch, 0, 0, s.torque, speed, dt);
  if (s.ev) {
    c.rpm = Math.abs(coupled);
    if (c.on && ratio)
      drive =
        Math.sign(ratio) *
        u.gas *
        Math.min(
          (s.torque * Math.abs(ratio)) / s.wheel,
          (s.kw * 1000) / Math.max(1, speed),
        );
  } else if (c.on) {
    const rpm = c.rpm,
      limit = clamp((6600 - rpm) / 480, 0, 1);
    // The converter remains filled on tip-in. Transfer to the coupled
    // path as turbine speed rises, independently of pedal position.
    const fluidRange =
      s.auto && c.selected && Math.abs(c.gear) === 1
        ? clamp((1550 - coupled) / 720, 0, 1)
        : 0;
    const targetIdle = 910 + 1520 * u.gas * fluidRange;
    const throttle = Math.max(
      u.gas * (auto ? 0.48 + 0.52 * engagement : 1),
      auto
        ? clamp(
            (targetIdle - rpm) / 515 +
              (s.auto && c.selected ? 0.1 * clamp((846 - rpm) / 65, 0, 1) : 0),
            0,
            0.7,
          )
        : clamp(
            (910 - rpm) / 515 + 0.26 * clamp((840 - rpm) / 210, 0, 1),
            0,
            0.89,
          ),
    );
    const torque = Math.min(
      s.torque * clamp(0.61 + rpm / 5000, 0.55, 1),
      (s.kw * 9549) / Math.max(rpm, 600),
    );
    const governor = clamp((1320 - rpm) / 360, 0, 1) * c.electrical.idleTorque;
    const engine =
      Math.min(torque, torque * throttle + governor) * limit -
      s.torque * (0.075 + rpm * 0.000019) -
      c.electrical.loadTorque;
    const grip = auto
      ? clamp((speed + u.gas * 2.7) / 2.75, 0, 1)
      : clutchPressure(u.clutch);
    const capacity = s.torque * 1.65 * grip * engagement;
    const target = auto ? Math.max(825 + u.gas * 530, coupled) : coupled;
    const coupledTorque = !auto
      ? dryClutch(
          c.clutch,
          ratio ? rpm - coupled : 0,
          ratio ? capacity : 0,
          s.torque,
          speed,
          dt,
        )
      : ratio
        ? clamp(
            (rpm - target) * 0.82,
            auto && coupled < target ? 0 : -capacity,
            capacity,
          )
        : 0;
    // Select D or R explicitly for idle creep. Preserve the stationary
    // initial D and the independent EV and dry-clutch paths.
    let clutch = coupledTorque,
      output = clutch;
    if (fluidRange && coupled < rpm) {
      const fluid = idleConverter(rpm, coupled, s.torque);
      const blend = fluidRange * clamp((rpm - coupled) / 120, 0, 1);
      const fraction = blend * engagement;
      clutch = coupledTorque * (1 - blend) + fluid.pump * fraction;
      output = coupledTorque * (1 - blend) + fluid.output * fraction;
      c.converterWatts = fluid.watts * fraction;
      pumpLoss = Math.min(
        c.converterWatts,
        (fluid.pump * fraction * rpm * Math.PI) / 30,
      );
      c.converterJoules += c.converterWatts * dt;
    }
    c.rpm = clamp(
      rpm +
        ((engine - clutch) * 9.5493 * dt) /
          (auto ? 0.24 : 0.13 + 0.00055 * s.torque),
      auto ? 810 : 0,
      7400,
    );
    if (c.rpm < 415) {
      c.on = false;
      c.rpm = 0;
    }
    drive = (output * ratio * 0.91) / s.wheel;
  }
  drive += (reaction * ratio) / s.wheel;
  // Body coordinates are forward / right. Positive yaw turns clockwise.
  const lf = s.base * (1 - staticFront),
    lr = s.base * staticFront;
  const desired = ((c.v + c.spin * offset) * Math.tan(c.wheel)) / s.base;
  // Normalized vacuum store. When the control valve returns, air in
  // the working chamber enters the low-pressure chamber. A held foot
  // therefore keeps its assistance even after the engine stops. Model
  // the electric booster as independent of the traction motor.
  const stroke = clamp(u.brake, 0, 1);
  if (s.ev) c.servoReserve = 1;
  else if (c.on) {
    c.servoReserve = Math.min(
      1,
      c.servoReserve + dt * (0.51 + 0.16 * clamp((c.rpm - 850) / 1500, 0, 1)),
    );
  } else {
    c.servoReserve = Math.max(
      0,
      c.servoReserve - 0.36 * Math.max(0, c.brakeStroke - stroke),
    );
  }
  c.brakeStroke = stroke;
  const pedal = stroke * (0.28 + 0.72 * c.servoReserve);
  const beforeRelease = c.pressure;
  c.pressure +=
    (pedal - c.pressure) *
    (1 - Math.exp(-dt / (pedal > c.pressure ? 0.048 : 0.031)));
  if (Math.abs(pedal - c.pressure) < 1e-6) c.pressure = pedal;
  const regen = s.ev && c.on && ratio ? (1 - u.gas) * 0.78 * (curbMass / m) : 0;
  const brakeBias = clamp(0.2 * 0.68 + 0.8 * front, 0.52, 0.79);
  const effectiveWheelMass = 15 + curbMass * 0.0019;
  // Blend the static capture and the moving contact model over the
  // same speed range as the lateral and yaw solvers.
  const mix = clamp((speed - 1) / 2.6, 0, 1);
  let coast = 0,
    rollingX = 0,
    fx = 0,
    fy = 0,
    moment = 0,
    recovery = 0,
    work = 0;
  let rampForce = 0;
  const moving = !c.park && (speed > 0 || c.side !== 0 || c.spin !== 0);
  // Zero contact force also occurs during lift-off. Seed the static
  // position only once, while every corner is still uninitialised.
  const initialRest =
    !c.dist && !speed && c.tyres.every((w) => !w.load && settled(w, 0));
  // Determine both tyre budgets before applying torque to either side.
  // Traction control limits the common command within each driven axle.
  const water = wet && filmMM > 0,
    cos = Math.cos(c.yaw),
    sin = Math.sin(c.yaw);
  let gripSum = 0;
  let frontLimit = Infinity,
    rearLimit = Infinity,
    frontHigh = 0,
    rearHigh = 0;
  for (let j = 0; j < 4; j++) {
    const tyre = c.tyres[j],
      steering = j < 2,
      sign = j % 2 ? 1 : -1;
    const dx = steering ? lf : -lr,
      dy = sign * track * 0.5 - offset;
    const loadShare = steering ? front : 1 - front;
    const shift = steering ? shiftFront : shiftRear;
    const transferred =
      m * normal * loadShare * (0.5 - sign * shift) +
      (steering ? -sign : sign) * diagonal;
    const nominal = steering ? nominalFront : nominalRear;
    const patch = patches?.[j],
      rise = patch?.rise ?? 0;
    if (sign < 0) {
      const other = c.tyres[j + 1],
        opposite = patches?.[j + 1]?.rise ?? 0;
      if (initialRest) {
        tyre.hub = tyre.sprung = tyre.roadRise = rise;
        other.hub = other.sprung = other.roadRise = opposite;
      }
      const rightLoad =
        m * normal * loadShare * (0.5 - shift) +
        (steering ? -diagonal : diagonal);
      suspension(
        tyre,
        other,
        rise,
        opposite,
        (m * g * (steering ? staticFront : 1 - staticFront) * 0.5) / g,
        nominal / g,
        transferred,
        rightLoad,
        steering,
        (steering ? s.laden?.frontSpring : s.laden?.rearSpring) ?? 0,
        steering ? bias?.front : bias?.rear,
      );
    }
    const load = tyre.load;
    // The local ramp is additional to the road plane. Its longitudinal
    // reaction follows the actual suspension load on this tyre.
    if (patch?.grade) rampForce += load * patch.grade;
    const surface = surfaces[patches?.[j].material ?? "asphalt"];
    let mu = patchGrip(patch, wet, rough);
    const steer = steering
      ? Math.atan(
          (s.base * Math.tan(c.wheel)) /
            (s.base - sign * track * 0.5 * Math.tan(c.wheel)),
        )
      : 0;
    tyre.film = tyre.waterLoad = tyre.waterDrag = 0;
    if (water) {
      const x = c.x + cos * dx - sin * dy,
        z = c.z + sin * dx + cos * dy;
      const scale = footprintScale(load, nominal);
      tyre.film = wheelFilm(
        filmMM,
        patch,
        grade,
        bank,
        x,
        z,
        c.yaw + steer,
        s.tread,
        scale,
        wake,
      );
      if (moving && load > 0 && tyre.film > 0) {
        const vx = c.v - c.spin * dy,
          vy = c.side + c.spin * dx;
        const v2 = vx * vx + vy * vy;
        const { lift, drag } = waterContact(
          load,
          nominal,
          s.tread,
          v2,
          tyre.film,
        );
        tyre.waterLoad = lift;
        tyre.waterDrag = drag;
        mu *= 1 - lift / load;
        const k = drag / Math.max(0.001, Math.sqrt(v2));
        fx -= k * vx;
        fy -= k * vy;
        moment += k * (dy * vx - dx * vy);
      }
    }
    tyre.grip = mu;
    gripSum += mu;
    tyre.profile = patches?.[j].height ?? 0;
    const base = patches?.[j].paintBase;
    const texture = base ? surfaces[base] : surface;
    const share = patch?.gravelShare ?? patch?.pavingShare;
    const other =
      patch?.pavingShare !== undefined ? surfaces.paving : surfaces.gravel;
    const amplitude =
      share === undefined ? texture.height : other.height * share;
    const resistance =
      share === undefined
        ? texture.coast
        : surfaces.asphalt.coast +
          share * (other.coast - surfaces.asphalt.coast);
    tyre.rumble = rough ? 1 : amplitude / 0.021;
    // The rolling loss belongs to the loaded part of this tyre. Water
    // lift is supported by the film, whose drag was already applied above.
    // Keep passive losses out of motor work and regenerative braking.
    const loss =
      ((rough ? 0.84 : resistance) * (load - tyre.waterLoad)) / normal;
    coast += ((1 - mix) * loss) / m;
    if (mix && loss > 0) {
      const a = Math.cos(steer),
        b = Math.sin(steer);
      const along = a * (c.v - c.spin * dy) + b * (c.side + c.spin * dx);
      // Lateral and yaw accelerations are already weighted by mix below.
      const drag = -loss * clamp(along / stopSpeed, -1, 1);
      rollingX += mix * a * drag;
      fy += b * drag;
      moment += (dx * b - dy * a) * drag;
    }
    // Convert the two sprung displacements to corner travel. Direct
    // link forces and damper forces transfer load without adding a second
    // spring displacement. Roughness is already integrated in corner().
    const compliance = s.cg / (steering ? 47 : 44);
    const dive = (steering ? -0.5 : 0.5) / s.base;
    const lean = (-sign * (steering ? staticFront : 1 - staticFront)) / track;
    tyre.compression = clamp(
      compliance * (dive * c.pitchDemand + lean * c.rollDemand),
      -0.1,
      0.1,
    );
    tyre.damper = compliance * (dive * c.pitchVelocity + lean * c.rollVelocity);
    // At a standstill the contact patch twists relative to the rim. Fresh
    // rubber entering the patch releases this deflection as the tyre rolls.
    if (steering) {
      const travel = Math.max(
        Math.hypot(c.v - c.spin * dy, c.side + c.spin * dx),
        Math.abs(tyre.omega) * s.wheel,
      );
      const change = steer - tyre.steer + c.spin * dt;
      tyre.windup =
        load > 0
          ? clamp(
              (tyre.windup + change) *
                Math.exp(-dt * (0.35 + travel / (0.6 * s.tread))),
              -0.09,
              0.09,
            )
          : 0;
    }
    tyre.steer = steer;
    tyre.driveTorque = tyre.tractionBrake = tyre.brakePower = 0;
    tyre.brakeTemp =
      20 + (tyre.brakeTemp - 20) * Math.exp(-dt * (0.0028 + 0.00032 * speed));
  }
  // Evaluate capture after all four spring reactions are known. Use the
  // same forces as brakeEquilibrium and the sliding contact calculation.
  const rampGravity = rampForce / m;
  if (u.hillAssist && !u.hand) {
    retainHillBrake(
      c,
      pedal,
      beforeRelease,
      gravity + rampGravity,
      drive / m,
      dt,
    );
  } else if (c.hillTime || c.hillHolding) {
    c.hillTime = 0;
    c.hillHolding = false;
  }
  const brakeDemand = c.pressure * s.brake + regen;
  let atRest =
    c.park ||
    (speed < stopSpeed &&
      Math.abs(c.side) < 0.06 &&
      // During breakaway the rear axle briefly gains load. Do not
      // recapture a car that is still accelerating away from rest.
      (u.hand
        ? c.v * c.ax <= 0
        : brakeDemand + 0.13 >= Math.abs(drive / m - gravity - rampGravity) ||
          (auto && !c.selected && c.dist === 0 && u.gas === 0 && ratio > 0)));
  // Pedal pressure is only a request. At a standstill the available
  // torque still depends on rotor temperature and the normal load on
  // each tyre. Solve the same force and yaw balance as with the lever.
  const testHold = atRest && !c.park && (u.hand || c.pressure > 0);
  if (testHold)
    atRest = brakeEquilibrium(
      c,
      u.hand,
      patches,
      m * gravity - aero,
      m * gravityRight - lateralAir,
      airYaw,
      drive,
      brakeBias,
      regen,
    );
  for (let j = 0; j < 4; j++) {
    const tyre = c.tyres[j],
      steering = j < 2;
    const load = tyre.load;
    if (atRest) {
      tyre.valve = tyre.appliedBrake = tyre.brakeLimit = tyre.brakeSlip = 0;
      tyre.yawRelief = 0;
      tyre.omega = tyre.slip = 0;
      if (!testHold) {
        tyre.lateral = (gravityRight * load) / normal;
        tyre.force = (gravity * load) / normal;
      }
      continue;
    }
    const dx = steering ? lf : -lr,
      dy = (j % 2 ? 0.5 : -0.5) * track - offset;
    const nominal = steering ? nominalFront : nominalRear;
    const mu = tyre.grip,
      steer = tyre.steer;
    const a = Math.cos(steer),
      b = Math.sin(steer);
    const vx = c.v - c.spin * dy,
      vy = c.side + c.spin * dx;
    const longitudinal = a * vx + b * vy,
      transverse = -b * vx + a * vy;
    const cap = load * mu;
    const speedRef = Math.max(2.4, Math.abs(longitudinal));
    const slipAngle = Math.atan(transverse / speedRef);
    const peak = cornerPeak(cap, load, nominal);
    const steady =
      -peak * Math.tanh(((steering ? 10.6 : 12.25) * slipAngle) / mu);
    // Previous lateral force is already part of replay snapshots. A
    // newly unloaded or slippery wheel cannot retain its old force budget.
    const corner = clamp(
      relaxLateral(tyre.lateral, steady, load, longitudinal),
      -peak,
      peak,
    );
    tyre.lateral = corner;
    const reserve = Math.sqrt(Math.max(0, cap * cap - (corner * 0.86) ** 2));
    if (steering) {
      frontLimit = Math.min(frontLimit, reserve);
      frontHigh = Math.max(frontHigh, reserve);
    } else {
      rearLimit = Math.min(rearLimit, reserve);
      rearHigh = Math.max(rearHigh, reserve);
    }
  }
  const averageGrip = gripSum * 0.25;
  const error =
    c.spin -
    clamp(
      desired,
      (-averageGrip * normal) / Math.max(1, speed),
      (averageGrip * normal) / Math.max(1, speed),
    );
  const stabilise = auto && !u.hand && speed > 7 && Math.abs(error) > 0.15;
  c.esc = stabilise;
  // Under sustained ABS intervention, limit the yaw moment on split grip.
  // Bleed the side driving the error. Do not prescribe a restoring torque.
  // Both the tyre model and the hydraulic channel can still limit braking.
  const braking = !atRest && !u.hand && pedal > 0.24 && speed > 3.5;
  const modulating = braking && c.tyres.some((t) => t.valve !== 0);
  // Steering transients also cause yaw error. Only enable split-grip
  // relief where the two track surfaces differ. Compare their available
  // forces at equal normal load to one nominal outlet pulse. This keeps
  // load transfer from masquerading as a change of surface.
  const frontSplit = modulating
    ? Math.min(
        1,
        Math.abs(c.tyres[0].grip - c.tyres[1].grip) / (dt * outletRate),
      )
    : 0;
  const rearSplit = modulating
    ? Math.min(
        1,
        Math.abs(c.tyres[2].grip - c.tyres[3].grip) / (dt * outletRate),
      )
    : 0;
  // A rate-only controller leaves a sustained heading error on split
  // friction. Integrate the difference from the driver's requested turn
  // while ABS is active. Bleed this short memory on steering input,
  // and clear it immediately when the driver releases the brake.
  const straight = clamp(1 - Math.abs(c.wheel) / 0.045, 0, 1);
  c.brakeYaw =
    braking && straight > 0
      ? clamp(
          c.brakeYaw * Math.exp(-dt * (0.6 + 10 * (1 - straight))) +
            dt * straight * error * Math.max(frontSplit, rearSplit),
          -0.02,
          0.02,
        )
      : 0;
  const yawDemand = error + 3.2 * straight * c.brakeYaw;
  const balance = modulating
    ? clamp((Math.abs(yawDemand) - 0.004) * (8 + 1.6 * speed), 0, 0.62)
    : 0;
  if (!atRest)
    for (let j = 0; j < 4; j++) {
      const tyre = c.tyres[j],
        steering = j < 2,
        sign = j % 2 ? 1 : -1;
      const dx = steering ? lf : -lr,
        dy = sign * track * 0.5 - offset;
      const a = Math.cos(tyre.steer),
        b = Math.sin(tyre.steer);
      const longitudinal = a * (c.v - c.spin * dy) + b * (c.side + c.spin * dx);
      const load = tyre.load,
        corner = tyre.lateral,
        cap = load * tyre.grip;
      const reserve = Math.sqrt(Math.max(0, cap * cap - (corner * 0.86) ** 2));
      const patch = patches?.[j];
      const speedRef = Math.max(2.4, Math.abs(longitudinal));
      const axle =
        s.drive === "4" ? 0.5 : Number(steering === (s.drive === "F"));
      const parkingBrake = u.hand && !steering;
      const service =
        ((brakeDemand - regen) * m * (steering ? brakeBias : 1 - brakeBias)) /
        2;
      // Reversing flips the yaw moment of a given wheel's brake.
      const assistBrake =
        stabilise && sign === -Math.sign(error * c.v)
          ? Math.min(0.33 * cap, Math.abs(error) * m)
          : 0;
      const electric = regen * m * axle * 0.5;
      // A relieved channel cannot jump back to pedal pressure in one
      // tick when ABS stops regulating or the vehicle slows below 3.5 m/s.
      // Refill through the same bounded inlet as the slip controller.
      const demandBrake =
        (service + assistBrake) * brakeFactor(tyre.brakeTemp) + electric;
      const nominal = steering ? nominalFront : nominalRear;
      const bleed =
        sign === Math.sign(yawDemand * c.v)
          ? balance * (steering ? frontSplit : rearSplit)
          : 0;
      tyre.yawRelief = Math.min(
        demandBrake,
        Math.max(
          demandBrake * bleed,
          tyre.yawRelief - nominal * step * refillRate,
        ),
      );
      if (tyre.yawRelief > 0) c.esc = true;
      const requested = demandBrake - tyre.yawRelief;
      if (!c.dist && speed > 0 && tyre.omega === 0)
        tyre.omega = longitudinal / s.wheel;
      const modulated = modulate(
        tyre,
        requested,
        longitudinal,
        s.wheel,
        nominal,
        !parkingBrake && u.brake > 0.01,
      );
      if (tyre.valve) c.abs = true;
      const brake = modulated + (parkingBrake ? curbMass * 3 : 0);
      const demand = drive * axle * 0.5;
      const common = steering ? frontLimit : rearLimit;
      if (Math.abs(demand) > common && u.gas > 0.1) c.tc = true;
      // A brake on the low-grip side can react part of the common
      // half-shaft torque. Limit the intervention, never redirect braking
      // torque into propulsion, and account for the drive work it absorbs.
      const powered =
        u.gas > 0.1 && Math.sign(demand) === Math.sign(ratio) && !parkingBrake;
      const limit = powered
        ? Math.min(steering ? frontHigh : rearHigh, common + 0.31 * m * g)
        : common;
      // With the tyre in the air there is no road torque. The unloaded
      // half-shaft can still accelerate the rotor until the traction brake
      // catches up. Bound free acceleration and taper near the slip target.
      const angular = tyre.omega * s.wheel;
      const excess = (angular - longitudinal) * Math.sign(demand);
      const headroom =
        powered && !load
          ? effectiveWheelMass * clamp((0.14 * speedRef - excess) * 18, 0, 26)
          : 0;
      const availableTorque = Math.max(limit, headroom);
      const shaft = clamp(demand, -availableTorque, availableTorque);
      const motor = clamp(shaft, -reserve - headroom, reserve + headroom);
      tyre.driveTorque = shaft * s.wheel;
      tyre.tractionBrake = Math.abs(shaft - motor) * s.wheel;
      // Backward Euler for wheel inertia and linear longitudinal stiffness.
      // The friction ellipse then limits the resultant at each contact patch.
      // In flight the same inertial update integrates any brake torque.
      // On landing the slip reaction is bounded by the new normal load.
      const free = angular + (dt * motor) / effectiveWheelMass;
      const stiffness = (load * 16) / speedRef;
      const response = dt / effectiveWheelMass;
      // At zero angular speed a brake can hold the wheel, never drive it
      // backwards. Test static equilibrium with the road reaction included,
      // then solve the slipping branch only if brake torque is exhausted.
      // Cable torque is finite even off the ground. As the rear tyre
      // slides, relax its longitudinal peak towards kinetic friction.
      const slide = parkingBrake
        ? clamp(
            (Math.abs(longitudinal) - Math.sign(longitudinal) * angular) /
              speedRef -
              0.12,
            0,
            0.88,
          ) / 0.88
        : 0;
      const peak = reserve * (1 - 0.2 * slide);
      // A locked rear tyre slides along the velocity of its own patch,
      // including the contribution from yaw. Project one kinetic force
      // onto the two axes. At the capture speed it tapers to zero.
      const across = parkingBrake
        ? a * (c.side + c.spin * dx) - b * (c.v - c.spin * dy)
        : 0;
      const kinetic = parkingBrake
        ? (cap * 0.8) / Math.max(stopSpeed, Math.hypot(longitudinal, across))
        : 0;
      const locked = parkingBrake
        ? -longitudinal * kinetic
        : clamp(-stiffness * longitudinal, -peak, peak);
      const residual = free - response * locked;
      const trial = free - Math.sign(residual) * brake * response;
      const held = Math.abs(residual) <= brake * response;
      const contact = held
        ? locked
        : clamp(
            (stiffness * (trial - longitudinal)) / (1 + stiffness * response),
            -peak,
            peak,
          );
      const available = Math.sqrt(Math.max(0, cap * cap - contact * contact));
      const circum = free - response * contact;
      const next =
        Math.sign(circum) * Math.max(0, Math.abs(circum) - brake * response);
      const lateral =
        parkingBrake && held
          ? -across * kinetic
          : clamp(corner, -available, available) * (1 - 0.78 * slide);
      // Energy dissipated at the rotor is the reacted torque times
      // angular travel, not the tyre-road work of a locked wheel.
      const reacted = Math.min(brake, Math.abs(circum) / response);
      tyre.appliedBrake = reacted;
      // The reaction is an impulse averaged over the tick. A rotor which
      // stops early sees the full brake torque only until capture. Use
      // the same travel for rotation, heat and electrical recovery.
      const capture = held && angular !== 0 && brake > 0;
      const fraction = capture
        ? Math.abs(angular) /
          Math.max(
            Math.abs(angular),
            response * (brake - Math.sign(angular) * (motor - contact)),
          )
        : 1;
      const meanRim = 0.5 * (angular + next) * fraction;
      // If the road spins the wheel through zero in one tick, the
      // signed arcs cancel in the angle but both dissipate energy.
      const speedAtRim =
        angular * next < 0
          ? (angular ** 2 + next ** 2) / (2 * Math.abs(next - angular))
          : Math.abs(meanRim);
      const sliding = capture ? brake : reacted;
      const generator = Math.min(electric, sliding);
      const effectiveMass = curbMass * (steering ? 0.0065 : 0.0045);
      tyre.brakePower =
        (sliding - generator + tyre.tractionBrake / s.wheel) * speedAtRim;
      tyre.brakeTemp += (tyre.brakePower * dt) / (effectiveMass * 480);
      recovery += generator * speedAtRim;
      tyre.omega = next / s.wheel;
      tyre.angle = (tyre.angle + (dt * meanRim) / s.wheel) % (2 * Math.PI);
      tyre.slip = (next - longitudinal) / speedRef;
      tyre.force = contact;
      tyre.lateral = lateral;
      const forward = a * contact - b * lateral - load * (patch?.grade ?? 0),
        right = b * contact + a * lateral - load * (patch?.bank ?? 0);
      fx += forward;
      fy += right;
      moment += dx * right - dy * forward;
      work += Math.max(
        0,
        shaft * (load ? longitudinal : 0.5 * (angular + next)),
      );
    }
  if (atRest) {
    c.v = c.side = c.spin = c.ay = c.ax = 0;
  } else {
    const previous = c.v;
    const accel = (fx + rollingX) / m - gravity + aero / m + c.spin * c.side;
    const next = c.v + dt * accel;
    c.v = Math.sign(next) * Math.max(0, Math.abs(next) - dt * coast);
    if (
      previous * c.v < 0 &&
      u.brake > 0.03 &&
      Math.abs(gravity + rampGravity) < brakeDemand
    )
      c.v = 0;
    c.pitchCorrection = c.spin * c.side + airCorrection;
    c.ax = clamp((c.v - previous) / dt, -16, 16);
    c.ay = (fy + lateralAir) / m - gravityRight;
    moment += airYaw;
    c.spin +=
      dt *
      (mix * (moment / (m * yawInertiaPerMass(s)) - 0.18 * c.spin) +
        (1 - mix) * (desired - c.spin) * 22);
    c.side +=
      dt *
      (mix * (c.ay - c.spin * c.v) + (1 - mix) * (lr * c.spin - c.side) * 22);
  }
  const [fl, fr, rl, rr] = c.tyres;
  c.bodyRise =
    (s.laden?.heave ?? 0) +
    (fl.sprung + fr.sprung + rl.sprung + rr.sprung) * 0.25;
  c.bodyPitch =
    (s.laden?.pitch ?? 0) +
    (fl.sprung + fr.sprung - rl.sprung - rr.sprung) / (2 * s.base);
  c.bodyRoll =
    (bias?.roll ?? 0) +
    (fr.sprung + rr.sprung - fl.sprung - rl.sprung) / (2 * track);
  const pitch =
    (fl.compression + fr.compression - rl.compression - rr.compression) /
    (2 * s.base);
  const roll =
    (fl.compression + rl.compression - fr.compression - rr.compression) /
    (2 * track);
  // A single damped mode per axis. The quarter-car responses above
  // remain independent of the inertial pitch and roll.
  c.pitchRate = (fl.damper + fr.damper - rl.damper - rr.damper) / (2 * s.base);
  c.rollRate = (fl.damper + rl.damper - fr.damper - rr.damper) / (2 * track);
  c.pitch = pitch;
  c.roll = roll;
  c.yaw += c.spin * dt;
  c.x += (Math.cos(c.yaw) * c.v - Math.sin(c.yaw) * c.side) * dt;
  c.z += (Math.sin(c.yaw) * c.v + Math.cos(c.yaw) * c.side) * dt;
  c.dist += Math.hypot(c.v, c.side) * dt;
  const recovered =
    s.ev && c.on && ratio
      ? Math.min(recovery, Math.max(0, -fx * c.v)) * 0.62
      : 0;
  // Only wheel work is counted above. A stalled turbine still loads
  // the engine. With a back-driven turbine some loss comes from the road.
  work += pumpLoss + c.electrical.input;
  // Lumped thermal estimate, degrees Celsius.
  const targetTemp = c.on ? (s.ev ? 29 + work / 7400 : 87 + work / 9600) : 20;
  c.temp +=
    ((targetTemp - c.temp) * (1 + speed * 0.01) * dt) / (c.on ? 175 : 670);
  c.energy = clamp(
    c.energy -
      ((work - recovered) / (s.ev ? 3.3e6 : 9e6) +
        (c.on && !s.ev ? 0.0002 : 0)) *
        dt,
    0,
    s.tank,
  );
}
