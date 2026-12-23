import type { Network, Pose } from "./network.ts";
import type { Orbit } from "./valeriano-orbit.ts";
import { valerianoLink } from "./valeriano-lanes.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";

type Body = Pose & { edge?: number; slot?: number; index?: number; v?: number };
type Driver = Body & { edge: number; t: number; v: number; orbit?: Orbit };
type Segment = {
  x: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  s: number;
  end: number;
};
type Guide = { segments: Segment[]; down: number };
const cache = new WeakMap<Network, Map<number, Guide>>();

// The exit bends away from the driver's forward cone before the rear
// bumper is visible along the tangent. Keep distance on the driven arc,
// including the first car already past its last graph node.
function guide(net: Network, edge: number) {
  let routes = cache.get(net);
  if (!routes) cache.set(net, (routes = new Map()));
  const known = routes.get(edge);
  if (known) return known;
  const link = valerianoLink(net, edge);
  if (!link?.limit || link.entry) return;
  const [down] = net.choices(edge);
  const segments: Segment[] = [];
  function append(position: (t: number) => Pose, base: number, span: number) {
    const n = Math.ceil(span / 0.8);
    let a = position(0);
    for (let j = 1; j <= n; j++) {
      const b = position(j / n),
        length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length > 1e-5)
        segments.push({
          x: a.x,
          z: a.z,
          dx: (b.x - a.x) / length,
          dz: (b.z - a.z) / length,
          length,
          s: base + (span * (j - 1)) / n,
          end: base + (span * j) / n,
        });
      a = b;
    }
  }
  append(link.position, 0, link.length);
  if (down) {
    const ratio = Math.min(1, 21 / net.len(down));
    append(
      (t) => net.point(down, t * ratio, true),
      link.length,
      net.len(down) * ratio,
    );
  }
  const route = { segments, down };
  routes.set(edge, route);
  return route;
}
function project(route: Guide, p: Pose) {
  let best = Infinity,
    at = -Infinity,
    yaw = 0;
  for (const { x, z, dx, dz, length, s, end } of route.segments) {
    const u = p.x - x,
      v = p.z - z;
    if (Math.abs(u) > 4 || Math.abs(v) > 4) continue;
    const t = Math.max(0, Math.min(length, u * dx + v * dz));
    const d = (u - t * dx) ** 2 + (v - t * dz) ** 2;
    if (d < best) {
      best = d;
      at = s + ((end - s) * t) / length;
      yaw = Math.atan2(dz, dx);
    }
  }
  if (best > 2.42 ** 2) return;
  return { at, yaw };
}

export function exitGap(net: Network, a: Driver, b: Body, wet: boolean) {
  const link = valerianoLink(net, a.edge);
  if (!link || link.entry) return Infinity;
  const station = a.orbit
    ? a.orbit.base + a.t * link.length - a.orbit.station
    : a.t * link.length;
  if (station < -32 || Math.abs(a.x - b.x) > 35 || Math.abs(a.z - b.z) > 35)
    return Infinity;
  const edge = a.orbit?.exit ?? a.edge;
  const route = guide(net, edge);
  if (!route) return Infinity;
  if (b.slot !== undefined && b.edge !== edge && b.edge !== route.down)
    return Infinity;
  const target =
    b.index !== undefined ? cars[b.index] : cars[trafficModel(b.slot ?? 0)];
  const p = b.index !== undefined ? bodyCenter(b, target) : b;
  const hit = project(route, p);
  if (!hit || hit.at <= station || Math.cos(hit.yaw - b.yaw) < 0.22)
    return Infinity;
  const length = cars[trafficModel(a.slot ?? 0)].length;
  const rear =
    (target.length * Math.abs(Math.cos(hit.yaw - b.yaw)) +
      target.width * Math.abs(Math.sin(hit.yaw - b.yaw))) /
    2;
  const closing = Math.max(0, a.v - (b.v ?? 0) * Math.cos(hit.yaw - b.yaw));
  // The longitudinal solver subtracts a 3.1 m queue offset.
  return (
    hit.at -
    station -
    length / 2 -
    rear -
    1.6 -
    closing * (wet ? 0.68 : 0.49) +
    3.1
  );
}

// Distance to the downstream edge of the keep-clear area, in the lane
// rather than along a tangent. Only these four short exit approaches
// have been checked. The crossing and braking constraints remain active.
export function exitPace(
  net: Network,
  edge: number,
  remaining: number,
  leader: { edge: number; t: number; v: number },
) {
  if (
    remaining <= 6.2 ||
    remaining > 25 ||
    (edge !== 56491 && edge !== 19412 && edge !== 26572 && edge !== 56554)
  )
    return Infinity;
  let past: number;
  if (leader.edge === edge) {
    past =
      -(1 - leader.t) * (valerianoLink(net, edge)?.length ?? net.len(edge));
    if (past <= -remaining) return Infinity;
  } else if (leader.edge === edge + 1) past = leader.t * net.len(leader.edge);
  else return Infinity;
  if (past >= 11.5) return Infinity;
  // Approach the waiting position as the leader frees the far side.
  // Limit the forecast at walking pace for a stationary queue. The floor
  // never authorises crossing a reserved bar or passing another car.
  const seconds = (11.5 - past) / Math.min(6, Math.max(1.45, leader.v + 0.75));
  return Math.max(0.68, (remaining - 6.2) / seconds);
}
