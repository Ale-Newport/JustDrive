import type { Chassis, Participant } from "./traffic.ts";
import type { Pose } from "./network.ts";
import { wheelAngles, wheelPath } from "./traffic-ride.ts";

// Decisions and road support are integrated at 30 Hz. The camera, contact
// solver and player run at 120 Hz. Between two decisions continue along the
// last measured chord for at most 25 ms. Do not feed it back into the AI.
const tau = 2 * Math.PI;
function delta(a: number) {
  return a - tau * Math.round(a / tau);
}

// A newly promoted timetable car already has one real step, from the
// controller's first integration. Bind it to that particular chassis and
// owner. A recording, skipped decision or reused slot has no such history.
const starts = new WeakMap<
  Chassis,
  {
    owner: Participant;
    dx: number;
    dz: number;
    turn: number;
    rotation: number[];
  }
>();
export function firstMotion(
  spec: Parameters<typeof wheelPath>[0],
  from: Pose,
  p: Participant & { v: number },
  k: number,
) {
  if (!p.chassis || p.bus !== undefined || p.leg === undefined || p.v < 0.45)
    return;
  const dx = p.x - from.x,
    dz = p.z - from.z,
    turn = delta(p.yaw - from.yaw);
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    step = p.v / 30;
  if (
    Math.abs(turn) >= 0.06 ||
    dx * c + dz * s <= 0 ||
    dx * dx + dz * dz >= (step + 0.16) ** 2
  )
    return;
  // The controller blends k of its target into the previous pose. Carry
  // the remaining offset once, with a constant-speed target on this tangent.
  const x = (1 - k) * dx + k * step * c,
    z = (1 - k) * dz + k * step * s,
    yaw = (1 - k) * turn;
  const path = wheelPath(spec, p, { x: p.x + x, z: p.z + z, yaw: p.yaw + yaw });
  starts.set(p.chassis, {
    owner: p,
    dx: x,
    dz: z,
    turn: yaw,
    rotation: wheelAngles(spec, path),
  });
}

class Sample {
  tick = -1;
  at = -1;
  x = 0;
  z = 0;
  yaw = 0;
  dx = 0;
  dz = 0;
  turn = 0;
  distance = 0;
  travel = 0;
  roll = [0, 0, 0, 0];
  angles = [0, 0, 0, 0];
  suspension: Chassis = { pitch: 0, roll: 0, rise: 0, rotation: [0, 0, 0, 0] };
  hasWheels = false;
  active = false;
  pose: Participant;

  constructor(p: Participant) {
    this.pose = p.bus === undefined ? { x: p.x, z: p.z, yaw: p.yaw } : { ...p };
  }

  record(p: Participant, tick: number) {
    const first = this.tick < 0;
    const dx = p.x - this.x,
      dz = p.z - this.z;
    const turn = delta(p.yaw - this.yaw);
    // A transfer, an itinerary reset or a new vehicle must never inherit
    // someone else's motion. Allow for the lateral motion of a lane change.
    const limit = Math.abs(p.v ?? 0) / 30 + 0.16;
    this.active =
      tick - this.tick === 4 &&
      this.tick >= 0 &&
      dx * dx + dz * dz < limit * limit &&
      Math.abs(turn) < 0.17 &&
      (dx !== 0 || dz !== 0 || turn !== 0);
    this.dx = dx;
    this.dz = dz;
    this.turn = turn;
    this.x = p.x;
    this.z = p.z;
    this.yaw = p.yaw;
    this.tick = tick;
    this.at = -1;
    const q = this.pose;
    if (p.bus !== undefined) {
      this.distance = p.travel - this.travel;
      this.travel = p.travel;
      if (Math.abs(this.distance) > limit) this.active = false;
      Object.assign(q, p);
    } else if (q.bus === undefined) {
      q.slot = p.slot;
      q.leg = p.leg;
      q.v = p.v;
      q.edge = p.edge;
      q.indicator = p.indicator;
      q.braking = p.braking;
      q.reversing = p.reversing;
      q.wheel = p.wheel;
    }
    const ride = p.chassis;
    q.chassis = ride;
    if (ride) {
      const start = first && starts.get(ride);
      if (start && start.owner === p) {
        starts.delete(ride);
        this.dx = start.dx;
        this.dz = start.dz;
        this.turn = start.turn;
        this.active = true;
      }
      const axle = this.suspension;
      axle.pitch = ride.pitch;
      axle.roll = ride.roll;
      axle.rise = ride.rise;
      for (let j = 0; j < 4; j++) {
        const a = ride.rotation[j];
        const diff = a - this.angles[j];
        // At motorway speed the wheel can rotate more than half a
        // revolution in one decision. Unwrap in the direction of travel.
        this.roll[j] =
          start && start.owner === p
            ? start.rotation[j]
            : !this.hasWheels
              ? 0
              : diff < -Math.PI || (diff < -0.5 && (p.v ?? 0) > 2)
                ? diff + tau
                : diff > Math.PI && (p.v ?? 0) <= 0
                  ? diff - tau
                  : diff;
        this.angles[j] = a;
      }
      q.chassis = axle;
    }
    this.hasWheels = !!ride;
  }
  read(p: Participant, tick: number) {
    const steps = tick - this.tick;
    if (!this.active || steps <= 0 || steps >= 4) return p;
    const q = this.pose;
    if (this.at !== tick) {
      this.at = tick;
      const t = steps * 0.25;
      q.x = this.x + this.dx * t;
      q.z = this.z + this.dz * t;
      q.yaw = this.yaw + this.turn * t;
      if (q.bus !== undefined && p.bus !== undefined)
        q.travel = p.travel + this.distance * t;
      if (q.chassis)
        for (let j = 0; j < 4; j++)
          q.chassis.rotation[j] = this.angles[j] + this.roll[j] * t;
    }
    return q;
  }
}

export class TrafficMotion {
  private history = new WeakMap<Participant, Sample>();
  private buffer: Participant[] = [];

  record(actors: readonly Participant[], tick: number) {
    for (const a of actors) {
      let s = this.history.get(a);
      if (!s) this.history.set(a, (s = new Sample(a)));
      s.record(a, tick);
    }
  }

  at(p: Participant, tick: number) {
    return this.history.get(p)?.read(p, tick) ?? p;
  }

  // Transient like the distant fleet. Recordings must copy the chassis.
  frame(actors: Participant[], tick: number) {
    if (tick % 4 === 0) return actors;
    const out = this.buffer;
    out.length = actors.length;
    for (let i = 0; i < actors.length; i++) out[i] = this.at(actors[i], tick);
    return out;
  }
}
