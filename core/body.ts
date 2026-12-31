import { cabinPose, drivingSpec } from "./vehicle.ts";
import { type Network, type Pose } from "./network.ts";

// Original proportions in the unscaled loft. Local forward is negative Z.
// Glass foot and top, roof crown, back of roof, base of rear glass,
// roof half-width and B pillar. The centre of the wheelbase is z = 0.
const profiles = [
  [-1.088, -0.39, 1.424, 1.22, 1.923, 0.714, 0.17],
  [-1.126, -0.417, 1.424, 1.27, 1.925, 0.705, 0.154],
  [-1.255, -0.572, 1.424, 1.38, 1.97, 0.676, 0.345],
  [-1.191, -0.468, 1.424, 1.32, 1.928, 0.699, 0.098],
  [-1.012, -0.279, 1.424, 0.908, 1.604, 0.692, 0.251],
  [-1.174, -0.501, 1.385, 1.48, 1.957, 0.734, 0.126],
  [-1.063, -0.49, 1.385, 1.64, 1.992, 0.769, 0.184],
  [-0.927, -0.104, 1.424, 0.558, 1.62, 0.633, 0.406],
  [-1.088, -0.39, 1.424, 1.293, 1.86, 0.697, 0.173],
  [-1.23, -0.261, 1.424, 0.828, 1.847, 0.68, 0.283],
  [-1.307, -0.789, 1.424, 1.879, 2.035, 0.787, 0.211],
  [-1.045, -0.374, 1.385, 1.635, 1.958, 0.725, 0.174],
];
export function windscreenProfile(index: number) {
  const [foot, front, roofH, end, rear, roofW, pillar] = profiles[index];
  return {
    front,
    foot,
    roofH,
    end,
    rear,
    roofW,
    pillar,
    bottom: 0.937,
    top: roofH - 0.089,
  };
}

// Right / up / rear in the body frame, east / up / south in the map.
export type Vector = { x: number; y: number; z: number };
export function bodyFrame(yaw: number, grade: number, bank: number) {
  const c = Math.cos(yaw),
    d = Math.sin(yaw);
  const cp = 1 / Math.hypot(1, grade),
    sp = grade * cp;
  const cr = 1 / Math.hypot(1, bank),
    sr = bank * cr;
  return ({ x, y, z }: Vector) => {
    const right = cr * x - sr * y;
    const u = sr * x + cr * y;
    const along = -cp * z - sp * u;
    return {
      x: c * along - d * right,
      y: cp * u - sp * z,
      z: d * along + c * right,
    };
  };
}

// Material point on the windscreen centre line. The parked vehicle has the
// same YXZ rotation, mesh scale and underbody clearance as in the renderer.
export function windscreenPoint(
  net: Network,
  car: Pose & { index: number },
  amount: number,
) {
  const spec = drivingSpec(car),
    anchor = cabinPose(car);
  const { front, foot, bottom, top } = windscreenProfile(car.index);
  const z = ((foot + (front - 0.1 - foot) * amount) * spec.length) / 4.27;
  const y = ((bottom + (top - bottom) * amount) * spec.height) / 1.46;
  const p = net.contactPlane(car, 0, spec);
  const v = bodyFrame(car.yaw, p.grade, p.bank)({ x: 0, y, z });
  return {
    x: anchor.x + v.x,
    y: net.roadHeight(anchor, 0) + 0.021 + v.y,
    z: anchor.z + v.z,
    yaw: car.yaw,
  };
}
