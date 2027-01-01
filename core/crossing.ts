import { walkSegment } from "./walker-motion.ts";
import { southLane } from "./home.ts";
import { bodyCenter } from "./contact.ts";
import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { hoyaAxis, local, offset } from "./parking.ts";
import { rest as between, type Rest } from "./rest-walk.ts";
import stripes from "./hoya-crossing.json";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";

import { stopBar } from "./surface.ts";
const center = (stripes.fromU + stripes.toU) / 2;
type Moving = Pose & { v?: number };
type Sole = { u: number; q: number; h: number };
export type Walker = Pose & {
  walking: boolean;
  progress: number;
  elevation?: number;
  distanceWalked?: number;
  leg?: {
    length: number;
    distance: number;
    turn: number;
    boulevard?: number;
    footway?: number;
    pace?: number;
    check?: import("./walk-motion.ts").CheckStep;
    stance?: import("./walk-motion.ts").Stance;
    gaze?: number;
  };
  route?: "palmeras" | "paseo" | "alferez";
  stride?: { cycle: number; left: Sole; right: Sole };
  style?: number;
  shopping?: boolean;
  // Extra upper-body effort while hurrying out of a vehicle's path.
  // The foot cycle is still sampled from the actual distance travelled.
  hurry?: number;
  // From 1 when walking to 0 standing in the middle of the street, what they
  // do meanwhile and where they look.
  pace?: number;
  action?: "phone" | "chat" | "look";
  gaze?: number;
  crossingNode?: number;
  landing?: number;
  steps?: { fraction: number; stride: number; up: boolean };
};
export type CrossingAttempt = {
  margin: number;
  held: number;
  stop?: number;
  waiting: number;
  missed: boolean;
  clear: boolean;
  done: boolean;
};
export function crossingAttempt(): CrossingAttempt {
  return {
    margin: Infinity,
    held: 0,
    waiting: 0,
    missed: false,
    clear: false,
    done: false,
  };
}

export function crossingSite(net: Network) {
  const axis = hoyaAxis(net);
  return axis && { edge: axis.edge, t: 149 / axis.len };
}

// One request shared by both lanes. The markings come from PNOA, but the
// walker, schedule and stopping criteria are local practice assumptions.
export class ParkCrossing {
  readonly at: Pose;
  person?: Walker;
  // The same person between two crossings.
  resting?: Rest;
  private since = 0;
  private entered?: number;
  private cycle = 0;
  private guided = false;
  constructor(
    origin: Pose,
    along = center,
    private readonly setback = 4.45,
  ) {
    this.at = offset(origin, along, 0);
  }
  attempt?: CrossingAttempt;
  get requested() {
    return !!this.person && this.person.progress < 1;
  }
  gap(p: Pose) {
    if (!this.requested || distance(p, this.at) > 90) return Infinity;
    const { along, right } = local(p, this.at);
    const dir = Math.cos(p.yaw - this.at.yaw);
    if (Math.abs(right) > 4.4 || Math.abs(dir) < 0.85) return Infinity;
    const remaining = -Math.sign(dir) * along;
    // The target-speed law in Traffic leaves another 3.1 m to body centre.
    // Vehicles already over the stripes need room to clear them.
    return remaining > this.setback ? remaining - this.setback : Infinity;
  }
  tick(time: number, player: Moving, agents: Moving[]) {
    this.resting = undefined;
    if (distance(player, this.at) > 180) {
      this.person = undefined;
      this.since = time;
      this.entered = undefined;
      return;
    }
    const a = this.attempt;
    const t = time - this.since;
    if (t < 0.5 || this.guided) {
      const dir = this.cycle % 2 === 0 ? 1 : -1;
      this.resting = between(
        {
          ...offset(this.at, 0, -8.7 * dir),
          yaw: this.at.yaw + (dir * Math.PI) / 2,
        },
        this.since - 17,
        this.guided ? Infinity : this.since + 0.5,
      );
      return;
    }
    const progress =
      this.entered === undefined ? 0 : clamp((time - this.entered) / 9.6, 0, 1);
    const direction = this.cycle % 2 === 0 ? 1 : -1;
    const rest = this.entered === undefined ? 0 : time - this.entered - 9.6;
    if (rest > 2) {
      this.person = undefined;
      this.entered = undefined;
      this.since = time + 17;
      this.cycle++;
      this.guided = !!a;
      return;
    }
    const approach = Math.max(0, 2.4 - (t - 0.5) * 1.32);
    const q =
      direction *
      ((progress - 0.5) * 12.6 - approach + Math.max(0, rest) * 1.1);
    this.person = {
      ...offset(this.at, 0, q),
      yaw: this.at.yaw + (direction * Math.PI) / 2,
      walking: approach > 0 || this.entered !== undefined,
      distanceWalked:
        2.4 - approach + 12.6 * progress + Math.max(0, rest) * 1.1,
      progress,
    };
    // Each phase has its own end. The approach cannot advance onto
    // the stripes until a clear gap has actually been granted.
    if (approach > 0) walkSegment(this.person, 1.32, approach);
    else if (this.entered !== undefined) {
      // Subtraction at the far kerb can leave a fraction of a picosecond.
      if (rest < -1e-9)
        walkSegment(this.person, 12.6 / 9.6, 12.6 * (1 - progress), 12.6);
      else walkSegment(this.person, 1.1, (2 - rest) * 1.1);
    }
    if (progress >= 1 && a) a.clear = true;
    if (
      t < 3 ||
      this.entered !== undefined ||
      (a && !a.missed && a.stop === undefined)
    )
      return;
    // Wait when anyone is already inside the crossing or could not brake in
    // time. Avoid stepping into a car committed to the junction on request.
    const unsafe = (p: Moving) => {
      if (distance(p, this.at) > 90) return false;
      const { along, right } = local(p, this.at);
      if (Math.abs(right) > 5.45) return false;
      const v = (p.v ?? 0) * Math.cos(p.yaw - this.at.yaw);
      return (
        Math.abs(along) < 4.6 ||
        (along * v < 0 &&
          Math.abs(along) < 4.6 + Math.abs(v) * 0.65 + (v * v) / 6)
      );
    };
    if (!unsafe(player) && !agents.some(unsafe)) this.entered = time;
  }
}

// Measure the leading and trailing corners, including body overhang and yaw.
export function practiceCrossing(a: CrossingAttempt, c: Vehicle, at: Pose) {
  if (a.done || a.missed) return;
  const spec = cars[c.index],
    p = bodyCenter(c, spec);
  const { along, right } = local(p, at);
  const yaw = angle(c.yaw - at.yaw),
    half =
      (Math.abs(Math.cos(yaw)) * spec.length +
        Math.abs(Math.sin(yaw)) * spec.width) /
      2;
  const margin = stopBar - center - along - half;
  if (!a.clear) {
    a.margin = margin;
    if (margin < 0) {
      a.missed = true;
      return;
    }
    if (
      margin <= 8 &&
      right > 0.22 &&
      right < 3.12 &&
      Math.abs(yaw) < 0.35 &&
      Math.hypot(c.v, c.side) < 0.06
    ) {
      a.held += step;
      if (a.held >= 0.75 - 1e-8 && a.stop === undefined) a.stop = margin;
      if (a.stop !== undefined) a.waiting += step;
    } else a.held = 0;
  } else if (
    along - half > stripes.toU - center &&
    right > 0 &&
    right < 3.12 &&
    a.stop !== undefined
  )
    a.done = true;
}

export function crossingPrompt(a: CrossingAttempt) {
  if (a.done) return "Paso completado · Vehículo fuera de las franjas";
  if (a.missed)
    return "Has rebasado la línea antes de tiempo · Repite la práctica";
  if (a.clear) return "Paso despejado · Comprueba ambos lados y avanza";
  if (a.stop !== undefined)
    return "Mantén el freno hasta que el peatón termine de cruzar";
  return (
    (a.margin > 24
      ? "Observa el paso"
      : a.margin > 8
        ? "Frena progresivamente"
        : "Detente antes de la línea") +
    " · " +
    Math.ceil(a.margin) +
    " m"
  );
}

// A feedback controller drives the same car and uses the same pedals. The
// exercise can also be completed by the player without this controller.
export function demonstrateCrossing(
  c: Vehicle,
  u: Input,
  t: number,
  a: CrossingAttempt,
  at: Pose,
) {
  const { right, along } = local(c, at);
  const target =
    a.done || a.missed || t < 0.65
      ? 0
      : a.clear
        ? 5.5
        : Math.min(8.15, Math.sqrt(Math.max(0, 3.8 * (a.margin - 1.6))));
  const demand = target === 0 ? -3 : clamp((target - c.v) * 1.75, -2.4, 2.6);
  const motor = target > 0 ? clamp(0.19 + demand * 0.21, 0, 0.81) : 0;
  const brake = target === 0 ? 0.41 : clamp((-demand - 0.76) / 9.6, 0, 0.45);
  u.gas += clamp(motor - u.gas, -step * 3, step * 1.1);
  u.brake += clamp(brake - u.brake, -step * 2.7, step * 1.8);
  // Keep the hill brake engaged while the transmission takes up torque.
  u.hand = (t < 1.6 || (a.clear && !a.done && c.v < 0.1)) && u.gas < 0.46;
  u.steer = clamp(
    0.16 * (southLane(center + along + 5) - right) -
      1.8 * angle(c.yaw - at.yaw),
    -0.15,
    0.15,
  );
}
