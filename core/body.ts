import { cars } from "./vehicle.ts";
import { type Network, type Pose } from "./network.ts";

// Vehicle loft coordinates. Forward points down the local negative Z axis.
export function windscreenProfile(index: number) {
  const front = index === 10 ? -0.74 : index === 7 ? -0.18 : -0.39;
  const foot = index === 10 ? -1.23 : -1.088;
  const roofH = index === 7 ? 1.413 : 1.46;
  return { front, foot, roofH, bottom: 0.937, top: roofH - 0.089 };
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
  const spec = cars[car.index];
  const { front, foot, bottom, top } = windscreenProfile(car.index);
  const z = ((foot + (front - 0.1 - foot) * amount) * spec.length) / 4.27;
  const y = ((bottom + (top - bottom) * amount) * spec.height) / 1.46;
  const p = net.contactPlane(car, 0, spec);
  const v = bodyFrame(car.yaw, p.grade, p.bank)({ x: 0, y, z });
  return {
    x: car.x + v.x,
    y: net.roadHeight(car, 0) + 0.021 + v.y,
    z: car.z + v.z,
    yaw: car.yaw,
  };
}
