import {
  angle,
  clamp,
  distance,
  type Pose,
  type RoadPlane,
} from "./network.ts";
import { patchGrip } from "./surface.ts";
import { cars, step } from "./vehicle.ts";
import type { Chassis } from "./traffic.ts";

type Spec = Pick<
  (typeof cars)[number],
  "base" | "track" | "steer" | "wheel" | "staticFront" | "cg"
>;
export type Ride = {
  pitch: number;
  roll: number;
  pitchRate: number;
  rollRate: number;
  lateral: number;
  loads?: number[];
};
export function restingRide(): Ride {
  return { pitch: 0, roll: 0, pitchRate: 0, rollRate: 0, lateral: 0 };
}

// Recover travel at the *rear axle* from the chord of the midpoint
// between axles. Use the mid-heading to preserve sign, including at ±π.
export function wheelPath(s: Spec, from: Pose, to: Pose) {
  const chord = distance(from, to),
    turn = angle(to.yaw - from.yaw);
  const mid = from.yaw + turn * 0.5;
  const forward =
    (to.x - from.x) * Math.cos(mid) + (to.z - from.z) * Math.sin(mid);
  const half = turn * 0.5;
  const sinc = Math.abs(half) < 1e-6 ? 1 : Math.sin(half) / half;
  const rear = Math.sqrt(
    Math.max(0, (chord / sinc) ** 2 - (s.base * half) ** 2),
  );
  // Discontinuities between graph edges can exceed the steering lock.
  const length = Math.sign(forward) * Math.max(rear, chord * Math.cos(s.steer));
  const lock = Math.tan(s.steer) / s.base;
  const curvature = length ? clamp(turn / length, -lock, lock) : 0;
  return { length, curvature };
}

export function tyrePath(s: Spec, index: number, curvature: number) {
  const x = 1 - curvature * (index % 2 ? 0.5 : -0.5) * s.track;
  const y = index < 2 ? curvature * s.base : 0;
  return { steer: Math.atan2(y, x), scale: Math.hypot(x, y) };
}

// Free traffic is lane guided. This is a conservative planning envelope,
// not the full combined-slip solver used by the player's car.
export function trafficLimits(
  s: Spec,
  plane: RoadPlane,
  wet: boolean,
  lateral: number,
  reverse = false,
  loadRatios?: readonly number[],
) {
  const { bank, patches } = plane;
  const grade = reverse ? -plane.grade : plane.grade;
  const normal = 9.81 / Math.hypot(1, grade, bank);
  let grip = 0;
  const total = loadRatios?.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) {
    const fraction = i < 2 ? s.staticFront : 1 - s.staticFront;
    // The total normal force already includes grade and bank below.
    const share = loadRatios && total ? loadRatios[i] / total : fraction * 0.5;
    grip += share * patchGrip(patches?.[i], wet);
  }
  const cornering = lateral + bank * normal;
  const available = Math.sqrt(
    Math.max(0, (normal * grip) ** 2 - cornering ** 2),
  );
  const brake = clamp(available + normal * grade, 0, 5);
  // Start slowing earlier on wet markings, while retaining headroom
  // for a sudden stop. Uphill gravity aids braking but opposes traction.
  const plan = clamp(0.34 * available + normal * grade, 0.35, 2.5);
  const power = clamp(available - normal * grade, 0, 1.9);
  return { brake, plan: Math.min(plan, brake), power };
}

// Approximate the four normal forces of a lane-guided car as fractions
// of their sum. The acceleration includes the longitudinal slope and
// lateral bank. Positive yaw loads the left tyres (indices 0 and 2).
export function transferShares(
  s: Spec,
  normal: number,
  longitudinal: number,
  lateral: number,
  out: number[] = [0, 0, 0, 0],
) {
  const front = clamp(
    s.staticFront - (s.cg * longitudinal) / (s.base * normal),
    0.05,
    0.95,
  );
  const left = clamp(0.5 + (s.cg * lateral) / (s.track * normal), 0.03, 0.97);
  out[0] = front * left;
  out[1] = front * (1 - left);
  out[2] = (1 - front) * left;
  out[3] = (1 - front) * (1 - left);
  return out;
}

export function wheelAngles(
  s: Spec,
  path: ReturnType<typeof wheelPath>,
  previous?: Chassis,
) {
  return [0, 1, 2, 3].map(
    (j) =>
      ((previous?.rotation[j] ?? 0) +
        (path.length * tyrePath(s, j, path.curvature).scale) / s.wheel) %
      (2 * Math.PI),
  );
}

export function trafficRide(
  s: Spec,
  plane: RoadPlane,
  state: Ride,
  from: Pose & { v: number },
  to: Pose & { v: number },
  dt: number,
  previous?: Chassis,
) {
  const path = wheelPath(s, from, to);
  const rotation = wheelAngles(s, path, previous);
  const normal = 9.81 / Math.hypot(1, plane.grade, plane.bank);
  const longitudinal = (to.v - from.v) / dt + plane.grade * normal;
  const lateral = (0.5 * (from.v + to.v) * angle(to.yaw - from.yaw)) / dt;
  // Filter short changes of tangent between successive road segments.
  state.lateral +=
    (clamp(lateral, -6, 6) - state.lateral) * (1 - Math.exp(-dt * 9));
  state.loads = transferShares(
    s,
    normal,
    longitudinal,
    state.lateral + plane.bank * normal,
    state.loads,
  );
  const pitch = clamp((longitudinal * s.cg) / (22 * s.base), -0.048, 0.033);
  const roll = clamp(
    ((state.lateral + plane.bank * normal) * s.cg) / (27 * s.track),
    -0.064,
    0.064,
  );
  const n = Math.max(1, Math.ceil(dt / step)),
    h = dt / n;
  for (let j = 0; j < n; j++) {
    state.pitchRate += h * (141 * (pitch - state.pitch) - 16 * state.pitchRate);
    state.rollRate += h * (115 * (roll - state.roll) - 14 * state.rollRate);
    state.pitch += h * state.pitchRate;
    state.roll += h * state.rollRate;
  }
  const rise = (j: number) => plane.patches?.[j].rise ?? 0;
  const front = (rise(0) + rise(1)) * 0.5,
    rear = (rise(2) + rise(3)) * 0.5;
  const cross = (rise(1) + rise(3) - rise(0) - rise(2)) * 0.5;
  const chassis: Chassis = {
    pitch: Math.atan(plane.grade + (front - rear) / s.base) + state.pitch,
    roll: Math.atan(plane.bank + cross / s.track) + state.roll,
    rise: 0.5 * (front + rear),
    rotation,
  };
  return { chassis, wheel: Math.atan(path.curvature * s.base) };
}
