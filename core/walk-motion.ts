import type { Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";
import { busBody } from "./bus-body.ts";

export const walkCycle = 1.28;
export function stepLength(length: number) {
  return length / Math.max(1, Math.round(length / (walkCycle / 2)));
}

type Body = Pose & {
  v?: number;
  index?: number;
  slot?: number;
  bus?: number;
  clearingRise?: boolean;
};
type Motion = {
  time: number;
  distance: number;
  velocity: number;
  until: number;
  target?: number;
  decel: number;
  gaze: number;
};
export type WalkTrip = { depart?: number; motion?: Motion };

// Clip relative motion against the two axes of the moving vehicle.
// Relative time starts at the current simulation tick. The envelope
// includes the shoulders, the forward shoe and a small clearance.
function threat(person: Pose, speed: number, remaining: number, p: Body) {
  const v = p.v ?? 0;
  const range = 10 + 2.35 * Math.abs(v);
  if (Math.abs(p.x - person.x) > range || Math.abs(p.z - person.z) > range)
    return;
  const spec =
    p.bus !== undefined
      ? busBody
      : (cars[p.slot === undefined ? (p.index ?? 0) : trafficModel(p.slot)] ??
        cars[0]);
  const body =
    p.index === undefined || p.bus !== undefined
      ? p
      : bodyCenter(p, cars[p.index] ?? cars[0]);
  const pos = frame(person, body);
  // A driver already yielding on the hill is slowing towards the bar.
  // Discard the constant-speed prediction only while there is room
  // to stop at a moderate 2.5 m/s² before reaching the pedestrian.
  if (
    p.clearingRise === false &&
    pos.u * v > 0 &&
    Math.abs(pos.u) > spec.length / 2 + 0.84 + (v * v) / 5
  )
    return;
  const a = person.yaw - body.yaw,
    c = Math.cos(a),
    s = Math.sin(a);
  let enter = 0,
    exit = Math.min(2.35, remaining / speed);
  function clip(pos: number, rate: number, extent: number) {
    if (Math.abs(rate) < 1e-6) return Math.abs(pos) < extent;
    const t = -pos / rate,
      span = extent / Math.abs(rate);
    enter = Math.max(enter, t - span);
    exit = Math.min(exit, t + span);
    return enter <= exit;
  }
  if (
    !clip(pos.u, speed * c - v, spec.length / 2 + 0.84) ||
    !clip(pos.q, speed * s, spec.width / 2 + 0.84)
  )
    return;
  const local = frame(body, person);
  // Don't halt a person already clearing the far side of the vehicle.
  const forward = local.u + v * c * enter;
  if (forward <= 0) return;
  return {
    enter,
    // At right angles the nose can arrive after the next planted
    // step. Keep that step clear of the whole lane swept by the body.
    limit:
      Math.abs(s) > 0.7
        ? (Math.abs(pos.q) - spec.width / 2 - 0.84) / Math.abs(s)
        : Infinity,
    gaze: Math.max(
      -1.07,
      Math.min(1.07, -Math.atan2(local.q, Math.max(0, local.u))),
    ),
  };
}

// Reserve the zebra until the walker's actual progress reaches the far
// pavement. A halt is timed for double support, with both shoes still
// planted at their own stations. Starting again never rewinds the trip.
export function walkMotion(
  trip: WalkTrip,
  time: number,
  path: Pose,
  length: number,
  speed: number,
  player: Body,
  vehicles: Body[],
  buses: Body[],
) {
  if (trip.depart === undefined) return;
  const m = (trip.motion ??= {
    time: trip.depart,
    distance: 0,
    velocity: speed,
    until: 0,
    decel: 0,
    gaze: 0,
  });
  const dt = Math.max(0, time - m.time);
  if (!dt) return m;
  m.time = time;
  const person = at(m.distance, 0, path);
  const remaining = length - m.distance;
  let risk = threat(person, speed, remaining, player);
  for (const list of [vehicles, buses]) {
    for (const actor of list) {
      const other = threat(person, speed, remaining, actor);
      if (other && (!risk || other.enter < risk.enter)) risk = other;
    }
  }
  const stride = stepLength(length);
  if (risk && m.target === undefined) {
    const first = (Math.ceil(m.distance / stride - 0.5) + 0.5) * stride;
    const second = first + stride;
    // If the next support is too close to brake comfortably, take
    // another step only while the predicted path is still clear.
    const next =
      first - m.distance < 0.31 &&
      second - m.distance < Math.min(speed * risk.enter - 0.08, risk.limit)
        ? second
        : first;
    // Each double support spans ±5% of the step. With little space,
    // use its leading edge or hold the current stance if both feet
    // are still down. Never move a planted foot backwards.
    const dest =
      next - m.distance <= risk.limit
        ? next
        : first - m.distance > stride * 0.951
          ? m.distance
          : Math.max(m.distance, first - stride * 0.049);
    if (dest < length && dest - m.distance <= speed * risk.enter + 0.025) {
      m.target = dest;
      m.decel =
        (m.velocity * m.velocity) / (2 * Math.max(0.001, dest - m.distance));
    }
  }
  if (m.target !== undefined && risk) m.until = time + 0.36;
  if (m.target !== undefined && m.velocity === 0 && time >= m.until)
    m.target = undefined;
  const gaze = m.target !== undefined && risk ? risk.gaze : 0;
  m.gaze += (gaze - m.gaze) * (1 - Math.exp(-dt * 6.2));
  if (m.target !== undefined) {
    const v = Math.max(0, m.velocity - m.decel * dt);
    const d = m.distance + (v + m.velocity) * 0.5 * dt;
    if (v <= 1e-8 || d >= m.target - 1e-8) {
      m.distance = m.target;
      m.velocity = 0;
    } else {
      m.distance = d;
      m.velocity = v;
    }
  } else {
    const v = Math.min(speed, m.velocity + 1.85 * dt);
    m.distance +=
      speed * dt - ((speed - m.velocity) ** 2 - (speed - v) ** 2) / (2 * 1.85);
    m.velocity = v;
  }
  m.distance = Math.min(length, m.distance);
  return m;
}
