import { busBody } from "./bus-body.ts";
import { clamp, type Network, type RoadPlane } from "./network.ts";
import { tyrePath } from "./traffic-ride.ts";
import type { Coach } from "./transit.ts";

// Ratios to one quarter of the weight on level ground. The rigid service
// coach uses equal static axle shares. A positive turn loads the left tyres.
// Treat the guide acceleration as a force demand in the road tangent plane.
export function coachLoads(
  road: RoadPlane,
  acceleration: number,
  lateral: number,
) {
  const { base, track, cg } = busBody;
  const g = 9.81,
    normal = g / Math.hypot(1, road.grade, road.bank);
  const front = clamp(
    0.5 - ((acceleration / normal + road.grade) * cg) / base,
    0,
    1,
  );
  const left = clamp(0.5 + ((lateral / normal + road.bank) * cg) / track, 0, 1);
  // A diagonal road input transfers load without changing the total or
  // either axle or side sum. 10 cm is an estimated suspension deflection
  // under the nominal load. Bound transfer at the first wheel lift.
  const share = front * left;
  const fl = clamp(
    share + road.twist / (4 * 0.1),
    Math.max(0, front + left - 1),
    Math.min(front, left),
  );
  const weight = (4 * normal) / g;
  return [fl, front - fl, left - fl, 1 - front - left + fl].map(
    (v) => Math.max(0, v) * weight,
  );
}

// A sample is held for one simulation step. Calculate the tyre heading
// independently at each stub axle, also when the bus holds its lock.
export function coachPlane(net: Network, a: Coach) {
  const curvature = Math.tan(a.steer) / busBody.base;
  const tyres = [0, 1, 2, 3].map((i) => ({
    steer: tyrePath(busBody, i, curvature).steer,
    loadRatio: a.loadRatios?.[i],
  }));
  return net.contactPlane(
    { x: a.x, z: a.z, yaw: a.yaw, tyres },
    a.edge,
    busBody,
  );
}
