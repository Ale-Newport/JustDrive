import { easing, east, west, frame, length, station } from "./fondos.ts";
import { angle, type Pose, clamp } from "./network.ts";

// Only for the surveyed straight on Fondos del Segura. Both lanes are in
// the same direction. Signal first, then interpolate in metres (not time).
export type Pass = {
  side: -1 | 1;
  started?: number;
  signal: number;
  obstacle: number;
};
type Car = Pose & { v?: number; passing?: Pass };
export function passPose(pass: Pass, u: number) {
  const sign = pass.side;
  const k =
    pass.started === undefined ? 0 : clamp((u - pass.started) / 32, 0, 1);
  const q =
    (sign === 1 ? -west : east) * 0.5 + sign * easing(k) * (west + east) * 0.5;
  const slope =
    (sign * 30 * k * k * (1 - k) * (1 - k) * (west + east) * 0.5) / 32;
  const p = station(u, q);
  p.yaw += Math.atan(slope);
  return p;
}
export function planPass(
  a: Car & { v: number; indicator: number },
  traffic: Car[],
  dt: number,
) {
  const { u } = frame(a);
  const p = a.passing;
  if (p?.started !== undefined && u >= p.started + 32) {
    if (p.side === 1) {
      a.passing = undefined;
      return;
    }
    a.passing = { side: 1, signal: 0, obstacle: p.obstacle };
  }
  const phase = a.passing;
  if (phase?.started !== undefined) {
    a.indicator = phase.side;
    return;
  }
  const returning = phase?.side === 1;
  if (!returning && (u < 4 || u > length - 157)) {
    a.passing = undefined;
    return;
  }
  let nearest = Infinity,
    clear = true;
  const sign = returning ? 1 : -1;
  for (const b of traffic) {
    if (b === a) continue;
    const { u: v, q } = frame(b);
    const d = v - u;
    if (d < -82 || d > 94 || q < -west - 0.12 || q > east + 0.12) continue;
    const speed = (b.v ?? 0) * Math.cos(angle(b.yaw - a.yaw));
    if (q > 0.45 && d > 0 && speed < 2.8) nearest = Math.min(nearest, d);
    // Reserve the destination lane while a car is signalling or crossing.
    // Test both current and projected bumper spacing in the road frame.
    if (
      q * sign > -0.45 ||
      (b.passing?.side === sign && (sign < 0 || b.passing.signal > 0))
    ) {
      const approach = Math.max(0, Math.sign(d) * (a.v - speed));
      if (Math.abs(d) < 14 + approach * 3.6) clear = false;
    }
  }
  const possible = returning
    ? u > phase.obstacle + 17
    : nearest >= 34 && nearest < 55;
  if (!possible || !clear) {
    if (returning) {
      phase.signal = 0;
      // Leave room to rejoin if the destination lane is temporarily occupied.
      return length - u - 36;
    }
    a.passing = undefined;
    // Keep an approach distance for a second attempt when another car
    // has reserved the left lane. Do not enter a gap we cannot finish.
    if (possible) return nearest - 33;
    return;
  }
  const intent = (a.passing ??= {
    side: sign,
    signal: 0,
    obstacle: u + nearest,
  });
  if (!returning) intent.obstacle = u + nearest;
  intent.signal += dt;
  a.indicator = sign;
  if (intent.signal >= 0.95) intent.started = u;
  else if (!returning) return nearest - 33;
  else return length - u - 36;
  return;
}
