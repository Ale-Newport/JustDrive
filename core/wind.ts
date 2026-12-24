import type { Point } from "./network.ts";

// Training scenarios. Bearings indicate the source in degrees clockwise
// from grid north. All the vector components below are velocities in m/s.
export const winds = [
  { title: "Calma", from: 0, speed: 0, gust: 0, code: "" },
  { title: "Brisa del nordeste", from: 45, speed: 5, gust: 2, code: "NE" },
  { title: "Rachas del nordeste", from: 45, speed: 9, gust: 8, code: "NE" },
  { title: "Rachas del oeste", from: 270, speed: 10, gust: 10, code: "O" },
  { title: "Rachas del este", from: 90, speed: 10, gust: 10, code: "E" },
];
const still = { x: 0, z: 0 };
export function prevailing(index: number) {
  const w = winds[index];
  if (!w?.speed) return still;
  const a = (w.from * Math.PI) / 180;
  return { x: -Math.sin(a) * w.speed, z: Math.cos(a) * w.speed };
}

// A travelling front, fixed in map coordinates. Pausing, replaying an
// incident or restarting from the same seed does not consume any RNG.
export function windAt(
  index: number,
  seed: number,
  t: number,
  p: Point,
  tunnel = false,
): Point {
  const w = winds[index];
  if (!w?.speed || tunnel) return still;
  const { x, z } = prevailing(index);
  const a = (x * p.x + z * p.z) / w.speed;
  const b = (x * p.z - z * p.x) / w.speed;
  const phase = t - a / w.speed + (seed % 7919) * 0.311;
  const envelope =
    0.5 +
    0.5 * Math.sin(phase * 0.93 + 0.027 * b + 0.68 * Math.sin(phase * 0.49));
  const strength =
    w.speed +
    w.gust *
      (0.97 * envelope ** 3 + 0.13 * Math.sin(phase * 2.35 + b * 0.14) - 0.1);
  const shift =
    w.gust *
    (0.08 * Math.sin(phase * 0.88) + 0.045 * Math.sin(b * 0.21 + phase * 3.23));
  return {
    x: (strength * x - shift * z) / w.speed,
    z: (strength * z + shift * x) / w.speed,
  };
}
export function relativeAir(
  c: { yaw: number; v: number; side: number },
  wind: Point,
) {
  const dx = Math.cos(c.yaw),
    dz = Math.sin(c.yaw);
  return {
    along: wind.x * dx + wind.z * dz - c.v,
    across: -wind.x * dz + wind.z * dx - c.side,
  };
}

// Integrate side pressure at two Gauss points along a rectangular profile.
// Its effective pressure centre remains 7.4% of body length ahead of the
// mass centre. The lever about that point changes sign between samples.
export const pressureLead = 0.074,
  pressureArm = 1 / Math.sqrt(12);
export type BodyWind = Point & { nose?: Point; tail?: Point };
export function sideLoad(
  c: { yaw: number; v: number; side: number },
  car: { length: number; height: number },
  wind: BodyWind,
) {
  function force(w: Point) {
    const air = relativeAir(c, w);
    const pressure = 0.61 * Math.hypot(air.along, air.across);
    return pressure * 0.61 * car.length * car.height * air.across;
  }
  const front = force(wind.nose ?? wind),
    rear = wind.tail ? force(wind.tail) : front;
  const lateral = (front + rear) * 0.5;
  return {
    lateral,
    yaw:
      car.length *
      (pressureLead * lateral + pressureArm * (front - rear) * 0.5),
  };
}
