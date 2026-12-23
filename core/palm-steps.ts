import { at } from "./light-frame.ts";
import { riseAxis, riseRow, halfRise, riseSlab } from "./pirez-rise.ts";
import {
  palmAxis,
  palmRow,
  palmHalf,
  palmDepth,
  palmSlab,
} from "./palm-crossing.ts";
import { blend } from "./profile.ts";
import type { Network, Pose } from "./network.ts";
import type { Walker } from "./crossing.ts";

export const stepCount = 15;
export function stairSide(s: number, high: boolean) {
  // Both ends stay behind the pavement. Flare the lower edge to
  // follow the two different road headings at the foot and head.
  if (high) {
    const u = palmRow.u + s * 1.78;
    return at(u, palmHalf + palmDepth(u, 1) - 0.056, palmAxis);
  }
  return at(riseRow.u + s * 1.74, -(6.17 - 0.16 * s * s), riseAxis);
}
const foot = stairSide(0, false),
  head = stairSide(0, true);
const bottom = at(riseRow.u, -halfRise - 0.82, riseAxis);
const top = at(palmRow.u, palmHalf + 0.82, palmAxis);
const dist = (a: Pose, b: Pose) => Math.hypot(a.x - b.x, a.z - b.z);
const approach = dist(bottom, foot) / 1.16,
  climb = stepCount * 0.47,
  leave = dist(head, top) / 1.16;
export const transferTime = approach + climb + leave;
const stride = dist(foot, head) / stepCount;
export const landingHeight = (net: Network, p: Pose, upper: boolean) =>
  net.height(p.x, p.z) + (upper ? 0.143 : 0.147);
export function linkWalker(t: number, up: boolean): Walker {
  const time = Math.max(0, Math.min(transferTime, up ? t : transferTime - t));
  const first = time < approach,
    last = time > approach + climb;
  const [a, b, k] = first
    ? ([bottom, foot, time / approach] as const)
    : last
      ? ([head, top, (time - approach - climb) / leave] as const)
      : ([foot, head, (time - approach) / climb] as const);
  const d = dist(a, b);
  const steps = first || last ? undefined : { fraction: k, stride, up };
  return {
    x: blend(a.x, b.x, k),
    z: blend(a.z, b.z, k),
    yaw: Math.atan2(b.z - a.z, b.x - a.x) + (up ? 0 : Math.PI),
    walking: true,
    progress: Math.min(0.999999, t / transferTime),
    steps,
    distanceWalked: (up ? k : 1 - k) * d,
    elevation: first
      ? riseSlab(riseRow.u, 0.82 + k * d)
      : last
        ? palmSlab(palmRow.u, 0.82 + (1 - k) * d)
        : 0,
    route: "palmeras",
  };
}
// Centre of each tread is halfway from one riser to the next. The
// standing foot remains planted on that tread while the other one lifts.
export function stepGait(fraction: number, up: boolean, leg: number) {
  const phase = (up ? fraction : 1 - fraction) * stepCount;
  const cycle = phase + (leg > 0 ? 1 : 0);
  const f = cycle % 2;
  const stance = phase - f + 0.5;
  const swing = Math.max(0, f - 1);
  const back = stance - phase;
  const ahead = back + 2 * swing * swing * (3 - 2 * swing);
  const physical = (k: number) =>
    Math.max(0, Math.min(stepCount, up ? k : stepCount - k));
  const sole = (k: number) => Math.ceil(physical(k));
  const lift = Math.sin(swing * Math.PI);
  const rise = blend(
    sole(stance),
    sole(stance + 2),
    swing * swing * (3 - 2 * swing),
  );
  return {
    forward: ahead * stride,
    lift: lift * 0.164,
    offset: rise - stepCount * fraction,
    phase: cycle * 0.5,
  };
}
export function stepElevation(net: Network, k: number) {
  const y = landingHeight(net, foot, false),
    h = landingHeight(net, head, true);
  return { y: blend(y, h, k), pitch: (h - y) / stepCount };
}
