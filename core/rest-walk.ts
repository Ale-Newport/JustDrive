import type { Walker } from "./crossing.ts";
import { angle, clamp, type Pose } from "./network.ts";

// Someone who has crossed and will cross again. Meanwhile they walk along
// the pavement and come back, always between the same two times.
export type Rest = { end: Walker; since: number; until: number };
const pace = 1.2,
  spin = 0.8,
  // Face the road a little before the next crossing.
  early = 2.4,
  longest = 12;

// `end` looks away from the road. The next crossing starts from there.
export function rest(
  start: Pose & Partial<Walker>,
  since: number,
  until: number,
): Rest {
  return {
    end: {
      ...start,
      yaw: start.yaw + Math.PI,
      walking: false,
      progress: 1,
      distanceWalked: 0,
      leg: undefined,
      steps: undefined,
      stride: undefined,
    },
    // The first visit begins with the person already on the way back.
    since: Math.min(since, until - 9),
    until,
  };
}

// Length and direction of the stroll. `free` tells how far the pavement
// continues from the end of the crossing.
export function outing(
  end: Pose,
  side: number,
  free: (p: Pose, dir: number) => number,
) {
  const reach = free(end, side);
  if (reach >= 3) return { dir: side, reach };
  const other = free(end, -side);
  return other > reach ? { dir: -side, reach: other } : { dir: side, reach };
}

export function strolling(
  end: Walker,
  t: number,
  period: number,
  dir: number,
  reach: number,
): Walker & { away: number } {
  const last = period - early,
    room = (last - 3 * spin - 1) / 2,
    d = Math.max(0, Math.min(reach, room * pace, longest)),
    leg = d / pace;
  // Heading: along the pavement, back, and towards the road.
  const out = end.yaw + (dir * Math.PI) / 2,
    turn = (from: number, to: number, k: number) => {
      const u = clamp(k, 0, 1);
      return from + angle(to - from) * u * u * (3 - 2 * u);
    };
  let s = 0,
    yaw: number,
    walked = 0,
    walking = false;
  if (t < spin) yaw = turn(end.yaw, out, t / spin);
  else if (t < spin + leg) {
    s = walked = (t - spin) * pace;
    yaw = out;
    walking = true;
  } else if (t < last - 2 * spin - leg) {
    s = d;
    // Half a turn, always over the same shoulder.
    const u = clamp((t - (last - 3 * spin - leg)) / spin, 0, 1);
    yaw = out + dir * Math.PI * u * u * (3 - 2 * u);
  } else if (t < last - 2 * spin) {
    walked = (t - (last - 2 * spin - leg)) * pace;
    s = d - walked;
    yaw = out + Math.PI;
    walking = true;
  } else
    yaw = turn(out + Math.PI, end.yaw + Math.PI, (t - last + 2 * spin) / spin);
  return {
    ...end,
    x: end.x + Math.cos(out) * s,
    z: end.z + Math.sin(out) * s,
    yaw,
    walking,
    progress: 1,
    distanceWalked: walked,
    leg: d ? { length: d, distance: walked, turn: 0 } : undefined,
    away: s,
  };
}
