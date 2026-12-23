import type { Network, Pose } from "./network.ts";
import { terraceWay } from "./alferez-terrace.ts";

type Driver = Pose & {
  edge: number;
  next: number;
  t: number;
  v: number;
  fromTerrace?: number;
};
const northIn = 56415,
  southIn = -56419;
const northOut = 188670,
  southOut = -188665;
const northMain = -56416,
  southMain = 56418;
// Opposite lanes do not intersect at the southern split. At the
// northern split the turning car already waits before committing.
// Two independent generic give-way checks could lock both cars.
export const oppositeAtSplit = (a: number, b: number) =>
  (a === northIn && b === northMain) ||
  (a === northMain && b === northIn) ||
  (a === southIn && b === southMain) ||
  (a === southMain && b === southIn);
const turn = 7;
const through = (e: number) => (e === northIn ? 56416 : -56418);
export const terraceEntry = (e: number) => e === northIn || e === southIn;
export const terraceExit = (e: number) => e === northOut || e === southOut;

// Route ambient cars straight on if another trip already needs the narrow
// lane. Keep both directions available to the player and to the router.
export function chooseTerrace(
  net: Network,
  a: Driver,
  agents: Driver[],
  playerEdge: number,
) {
  if (a.next !== -northOut && a.next !== -southOut) return;
  if (
    (playerEdge && net.way(playerEdge)[0] === terraceWay) ||
    agents.some(
      (b) =>
        a !== b &&
        (net.way(b.edge)[0] === terraceWay ||
          b.next === -northOut ||
          b.next === -southOut),
    )
  )
    a.next = through(a.edge);
}

// A left turn crosses the uphill lane. On exit there is also a merge.
// Check the next two short links before the mouth so a car can brake
// on the slope, leaving the full lane clear of the waiting car's nose.
export function terraceGap(
  net: Network,
  a: Driver,
  agents: Driver[],
  player: Pose,
  playerEdge: number,
) {
  const entering = a.edge === northIn && a.next === -northOut;
  const north =
    a.edge === northOut || a.edge === northOut - 1 || a.edge === northOut - 2;
  const south = a.edge === southOut || a.edge === southOut - 1;
  if (!entering && !north && !south) return Infinity;
  const end = entering ? northIn : north ? northOut : southOut;
  let d = net.len(a.edge) * (1 - a.t);
  for (let i = a.edge + 1; i <= end; i++) d += net.len(i);
  if (d > 38 || d < 9.3) return Infinity;
  const junction = net.node(net.to(end));
  const conflict = (b: Pose & { v?: number }, edge: number) => {
    if (b === a) return false;
    const crosses = entering
      ? edge === northMain
      : north
        ? edge === northMain || edge === northIn
        : edge === southMain || edge === southIn;
    const leaves =
      entering || north
        ? edge === -northIn
        : edge === -southIn || edge === -southMain;
    if (!crosses && !leaves && edge !== 0) return false;
    const x = junction.x - b.x,
      z = junction.z - b.z;
    const approaching = x * Math.cos(b.yaw) + z * Math.sin(b.yaw) > 0;
    const clearance = Math.hypot(x, z);
    return (
      clearance <
      (approaching ? Math.max(14, 6 + Math.max(0, b.v ?? 0) * 4.4) : 10)
    );
  };
  return conflict(player, playerEdge) || agents.some((b) => conflict(b, b.edge))
    ? d - 7.6
    : Infinity;
}

export function terraceTurn(
  net: Network,
  a: Pick<Driver, "edge" | "next" | "t" | "fromTerrace">,
) {
  let i = a.edge,
    j = a.next;
  let u = (a.t - 1) * net.len(i);
  if (i === -northOut || i === -southOut || a.fromTerrace) {
    j = i;
    i = a.fromTerrace ?? (i === -northOut ? northIn : southIn);
    u = a.t * net.len(j);
  } else if (terraceExit(i)) j = i === northOut ? -northIn : -southIn;
  else if (!terraceEntry(i) || (j !== -northOut && j !== -southOut)) return;
  if (Math.abs(u) >= turn) return;
  // Interpolate position AND heading, including the 1.56 m offset
  // between the through lane and the centre of the access.
  const A = net.point(i, 1 - turn / net.len(i), true),
    B = net.point(j, turn / net.len(j), true);
  const t = (u + turn) / (2 * turn),
    s = 1 - t;
  const point = (p: number, q: number, v: number, w: number) => {
    const a = 2 * turn * v,
      b = 2 * turn * w;
    return [
      p + (q - p) * t * t * (3 - 2 * t) + t * s * (s * a - t * b),
      6 * t * s * (q - p) + s * (1 - 3 * t) * a + t * (3 * t - 2) * b,
    ];
  };
  const [x, dx] = point(A.x, B.x, Math.cos(A.yaw), Math.cos(B.yaw));
  const [z, dz] = point(A.z, B.z, Math.sin(A.yaw), Math.sin(B.yaw));
  return { x, z, yaw: Math.atan2(dz, dx) };
}

// The centreline of 188665 cuts straight across the northbound through
// lane. Score the actual turning arc against both main lanes. Reproject
// along the tangent so a driver tracking the bend does not switch back
// to the main street before clearing the junction.
export function terraceMatch(
  net: Network,
  p: Pick<Pose, "x" | "z"> & { yaw?: number },
  edge: number,
  prev: number,
  t: number,
) {
  if (
    p.yaw === undefined ||
    ![188665, 56419, 56414, 56415, 56416, 188670, 188669].includes(edge)
  )
    return;
  const side = edge === 188665 || edge === northOut;
  const length = net.len(edge);
  const entry = Math.cos(p.yaw - net.segment(edge).yaw) >= 0;
  const arc = (v: number) => {
    const i = entry ? edge : -edge;
    const s = entry ? v : 1 - v;
    if (side) {
      const turn = terraceTurn(net, {
        edge: i,
        t: s,
        next:
          edge === northOut
            ? entry
              ? -northIn
              : -188669
            : entry
              ? 188666
              : 56419,
      });
      if (turn) return turn;
    }
    return net.point(i, s, true);
  };
  let a = arc(t);
  for (let k = 0; k < 2; k++) {
    const step = (p.x - a.x) * Math.cos(a.yaw) + (p.z - a.z) * Math.sin(a.yaw);
    t = Math.max(0, Math.min(1, t + (entry ? step : -step) / length));
    a = arc(t);
  }
  const score =
    Math.hypot(p.x - a.x, p.z - a.z) + 1.4 * Math.sin(p.yaw - a.yaw) ** 2;
  return {
    t,
    score: score - (Math.abs(prev) === edge && t > 0 && t < 1 ? 0.16 : 0),
  };
}
