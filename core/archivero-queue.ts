import type { Pose } from "./network.ts";
import { frame } from "./light-frame.ts";
import { archIn, archAxis } from "./archivero.ts";
import { cars } from "./vehicle.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import { busBody } from "./bus-body.ts";

type Body = Pose & { v?: number; index?: number; slot?: number; bus?: number };

// Adjacent edges on the exit are shorter than the braking distance.
// Reserve the space beyond the crossing, measured to the rear corner
// of the queue, while the follower can still stop before the paint.
export function archQueue(
  road: typeof archIn,
  follower: Body,
  length: number,
  player: Body,
  others: Body[],
  buses: Body[],
) {
  const blocks = (p: Body) => {
    if (p === follower || (p.v ?? 0) > 2.2) return false;
    const size =
      p.bus !== undefined
        ? busBody
        : (cars[p.index ?? trafficModel(p.slot ?? 0)] ?? cars[0]);
    const centre =
      p === player ? bodyCenter(p, cars[p.index ?? 0] ?? cars[0]) : p;
    const c = road.direction * Math.cos(p.yaw - archAxis.yaw);
    if (c < 0.42) return false;
    const s = Math.abs(Math.sin(p.yaw - archAxis.yaw));
    const { u, q } = frame(centre, road.axis);
    const station = road.direction * u;
    const rear = station - 0.5 * (size.length * c + size.width * s);
    if (station < -1.6 || rear > length + 6.1) return false;
    const lane =
      road === archIn
        ? 0.71 + 0.012 * Math.max(0, station) ** 2
        : road.direction > 0
          ? 0.54
          : -2.8;
    const half = 0.5 * (size.width * c + size.length * s);
    return Math.abs(lane - q) < half + 1.24;
  };
  return blocks(player) || others.some(blocks) || buses.some(blocks);
}
