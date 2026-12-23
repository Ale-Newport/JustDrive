import type { Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";
import { riderSize } from "./cycling.ts";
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
  spin?: number;
  wheel?: number;
  steer?: number;
};
export type CheckStep = { start: number; end: number; phase: number };
export type Stance = { station: number; phase: number };
const acceleration = 1.85;
type Motion = {
  rested: number;
  checked?: number[];
  glance?: number;
  stance?: Stance;
  check?: CheckStep;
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
function threat(
  person: Pose,
  speed: number,
  remaining: number,
  p: Body,
  bicycle = false,
) {
  const v = p.v ?? 0;
  const range = 10 + 2.35 * Math.abs(v);
  if (Math.abs(p.x - person.x) > range || Math.abs(p.z - person.z) > range)
    return;
  const spec = bicycle
    ? riderSize
    : p.bus !== undefined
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
  // A vehicle can swing back across the zebra after the walker has
  // checked its initial tangent. Predict only a short arc. At each
  // sample bound the motion of the furthest corner over half a tick.
  const rate =
    p.spin ??
    (v * Math.tan(p.wheel ?? p.steer ?? 0)) /
      ("base" in spec ? Number(spec.base) : 1);
  if (!bicycle && Math.abs(rate) > 0.06 && Math.abs(v) > 0.3) {
    const omega = Math.max(-1.1, Math.min(1.1, rate));
    const duration = Math.min(1.65, remaining / speed);
    const count = Math.ceil(duration / 0.08);
    const dt = duration / count;
    const reserve =
      0.84 +
      0.5 *
        dt *
        (speed +
          Math.abs(v) +
          Math.hypot(spec.length, spec.width) * 0.5 * Math.abs(omega));
    const r = v / omega;
    for (let i = 0; i < count; i++) {
      const t = dt * (i + 0.5);
      const arc = omega * t;
      const centre = at(r * Math.sin(arc), r * (1 - Math.cos(arc)), body);
      centre.yaw += arc;
      const { u, q } = frame(at(t * speed, 0, person), centre);
      if (
        Math.abs(u) > spec.length / 2 + reserve ||
        Math.abs(q) > spec.width / 2 + reserve
      )
        continue;
      const ahead = frame(centre, person);
      if (ahead.u <= 0) continue;
      const angle = person.yaw - centre.yaw;
      const extent =
        (spec.length * Math.abs(Math.cos(angle)) +
          spec.width * Math.abs(Math.sin(angle))) /
        2;
      return {
        enter: dt * i,
        limit: Math.max(0, ahead.u - extent - 0.84),
        gaze: Math.max(-1.07, Math.min(1.07, -Math.atan2(ahead.q, ahead.u))),
      };
    }
  }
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

// A yielding coach can hide a second lane. Cast a sight line from
// the walker to a point 18 m upstream in the adjacent lane. Solve
// for the station where that ray just clears the selected corner.
// Looking past the tail reverses both the longitudinal axis and gaze.
// All distances are estimates in the road plane.
export function coachSight(person: Pose, bus: Body, rear = false) {
  if (bus.bus === undefined || Math.abs(bus.v ?? 0) > 0.22) return;
  const { u, q } = frame(person, bus);
  const direction = rear ? -1 : 1;
  const clearance = direction * u - busBody.length / 2;
  const sine = Math.sin(person.yaw - bus.yaw);
  if (clearance < 1 || clearance > 6.2 || Math.abs(sine) < 0.92) return;
  const sign = Math.sign(sine);
  const edge = busBody.width / 2;
  const side = q * sign;
  if (side < -edge - 1 || side > edge) return;
  // At the corner the ray must pass outside the full body width.
  const along = direction * Math.cos(person.yaw - bus.yaw);
  const clear = (s: number) => {
    const t = (clearance + s * along) / 18;
    return (side + s * Math.abs(sine)) * (1 - t) + (edge + 1.63) * t >= edge;
  };
  if (clear(0)) return;
  let lo = 0,
    hi = 4;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) * 0.5;
    if (clear(mid)) hi = mid;
    else lo = mid;
  }
  return { distance: hi, gaze: direction * sign * -1.05 };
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
  riders?: Body[],
) {
  if (trip.depart === undefined) return;
  const m = (trip.motion ??= {
    time: trip.depart,
    distance: 0,
    velocity: speed,
    until: 0,
    decel: 0,
    rested: 0,
    gaze: 0,
  });
  const dt = Math.max(0, time - m.time);
  if (!dt) return m;
  m.time = time;
  const person = at(m.distance, 0, path);
  const remaining = length - m.distance;
  let risk = threat(person, speed, remaining, player);
  for (const list of [vehicles, buses, riders]) {
    if (!list) continue;
    for (const actor of list) {
      const other = threat(person, speed, remaining, actor, list === riders);
      if (other && (!risk || other.enter < risk.enter)) risk = other;
    }
  }
  const stride = stepLength(length);
  if (!risk && m.target === undefined && m.velocity === speed) {
    for (const bus of buses) {
      if (bus.bus === undefined || m.checked?.includes(bus.bus)) continue;
      const sight = coachSight(person, bus) ?? coachSight(person, bus, true);
      if (!sight || sight.distance > 1.3 || remaining - sight.distance < 2.1)
        continue;
      const station = m.distance + sight.distance;
      const target = (Math.ceil(station / stride - 0.5) + 0.5) * stride;
      if (target - m.distance > 1.03 || target - m.distance < 0.26) continue;
      (m.checked ??= []).push(bus.bus);
      m.glance = sight.gaze;
      m.target = target;
      m.decel = speed ** 2 / (2 * (target - m.distance));
      m.until = time + (2 * (target - m.distance)) / speed + 0.68;
      break;
    }
  }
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
    const planted =
      first - m.distance > stride * 0.951 ||
      first - m.distance < stride * 0.049;
    const shorten =
      !planted &&
      m.velocity < speed &&
      !m.check &&
      first - m.distance - stride * 0.05 > risk.limit;
    const dest = shorten
      ? m.distance +
        Math.max(0, Math.min(risk.limit, speed * risk.enter, m.velocity * 0.21))
      : planted &&
          (m.velocity < 0.42 ||
            (next === first && first - m.distance < stride * 0.049))
        ? m.distance
        : next - m.distance <= risk.limit
          ? next
          : first - m.distance > stride * 0.951
            ? m.distance
            : Math.max(m.distance, first - stride * 0.049);
    if (dest < length && dest - m.distance <= speed * risk.enter + 0.025) {
      if (shorten) m.check = { start: m.distance, end: dest, phase: 0 };
      m.target = dest;
      m.decel = Math.max(
        1.42,
        (m.velocity * m.velocity) / (2 * Math.max(0.001, dest - m.distance)),
      );
    }
  }
  if (m.target !== undefined && risk) m.until = time + 0.36;
  if (m.target !== undefined && m.check && m.check.phase < 1)
    m.check = { ...m.check, phase: Math.min(1, m.check.phase + dt / 0.32) };
  if (m.target !== undefined && m.velocity === 0) {
    m.rested += dt;
    // Finish a step already in the air before leaving again. Only the
    // rear shoe moves, so the front of the stance never enters the lane.
    // A brief look past a corner needs no extra half-step when the
    // reserved pause is almost over. Gather the feet if traffic persists.
    if (
      m.rested >= 0.66 &&
      time < m.until &&
      (m.glance === undefined || !!risk) &&
      !m.stance &&
      !m.check
    )
      m.stance = { station: m.distance, phase: 0 };
    if (m.stance && m.stance.phase < 1)
      m.stance = {
        station: m.stance.station,
        phase: Math.min(1, m.stance.phase + dt / 0.43),
      };
    if (
      time >= m.until &&
      (!m.stance || m.stance.phase === 1) &&
      (!m.check || m.check.phase === 1)
    ) {
      m.target = undefined;
      m.glance = undefined;
      m.rested = 0;
    }
  }
  const gaze = m.target !== undefined && risk ? risk.gaze : (m.glance ?? 0);
  m.gaze += (gaze - m.gaze) * (1 - Math.exp(-dt * 6.2));
  if (m.target !== undefined) {
    // A second arrival can catch the walker mid-swing just after
    // restarting. Complete that swing instead of crawling to a stop
    // for several seconds at a fraction of normal walking speed.
    const d0 = m.target - m.distance;
    const peak = Math.min(
      speed,
      Math.sqrt(
        ((2 * d0 * acceleration + m.velocity ** 2) * m.decel) /
          (acceleration + m.decel),
      ),
    );
    const up = Math.min(dt, Math.max(0, (peak - m.velocity) / acceleration));
    const top = m.velocity + acceleration * up;
    const first = ((m.velocity + top) * up) / 2;
    const coast = Math.min(
      dt - up,
      Math.max(
        0,
        (d0 - first - top ** 2 / (2 * m.decel)) / Math.max(top, 1e-8),
      ),
    );
    const down = dt - up - coast;
    const v = Math.max(0, top - m.decel * down);
    const d = m.distance + first + coast * top + (v + top) * 0.5 * down;
    if (v <= 1e-8 || d >= m.target - 1e-8) {
      m.distance = m.target;
      m.velocity = 0;
    } else {
      m.distance = d;
      m.velocity = v;
    }
  } else {
    const v = Math.min(speed, m.velocity + acceleration * dt);
    m.distance +=
      speed * dt -
      ((speed - m.velocity) ** 2 - (speed - v) ** 2) / (2 * acceleration);
    m.velocity = v;
  }
  if (m.stance && m.distance > m.stance.station + stride) m.stance = undefined;
  if (m.check && m.distance > m.check.start + stride) m.check = undefined;
  m.distance = Math.min(length, m.distance);
  return m;
}
