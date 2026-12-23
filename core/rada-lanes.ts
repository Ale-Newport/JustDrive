import type { Network, Pose } from "./network.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { pilarLocal, pilarPoint, type Pair } from "./pilar.ts";
import { radaBar } from "./pablo-rada.ts";
import { bodyCenter, hullDistance, trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";

export type RadaTurn = "NW" | "NE" | "WN" | "EN";
export const radaTurns: RadaTurn[] = ["NW", "NE", "WN", "EN"];
type Curve = Lane & {
  rada: RadaTurn;
  station: number[];
  stop: number;
  length: number;
  position: (s: number) => Pose;
};
const route: Record<RadaTurn, number[]> = {
  NW: [160790, 160791, -224660],
  NE: [160790, 160791, 224661],
  WN: [224660, -160791, -160790],
  EN: [-224661, -160791, -160790],
};
const cache = new WeakMap<Network, Map<RadaTurn, Curve>>();
// Use the graph's lane endpoints, but not the angle between the two
// short links in the junction. Split the turn by distance travelled.
export function radaRoute(net: Network, turn: RadaTurn): Curve {
  let routes = cache.get(net);
  if (!routes) cache.set(net, (routes = new Map()));
  const prior = routes.get(turn);
  if (prior) return { ...prior };
  const ids = route[turn];
  const start = pilarLocal(net.point(ids[0], 0, true)),
    end = pilarLocal(net.point(ids[2], 1, true));
  const curves: Record<RadaTurn, Pair[][]> = {
    NW: [
      [start, [-117.04, -79], [-115.29, -38.24], [-114.41, -17.35]],
      [
        [-114.41, -17.35],
        [-114.25, -13.68],
        [-116.79, -11.07],
        [-120.65, -11.04],
      ],
      [[-120.65, -11.04], [-132.3, -10.98], [-154.54, -10.82], end],
    ],
    NE: [
      [start, [-117.04, -79], [-115.29, -38.24], [-114.38, -16.1]],
      [
        [-114.38, -16.1],
        [-114.18, -11.14],
        [-110.98, -7.95],
        [-105.65, -8.04],
      ],
      [[-105.65, -8.04], [-103.7, -8.07], [-100.39, -8.11], end],
    ],
    WN: [
      [start, [-153.8, -7.71], [-134.71, -7.85], [-119.58, -7.94]],
      [
        [-119.58, -7.94],
        [-114.64, -7.97],
        [-110.84, -11.34],
        [-111.09, -16.83],
      ],
      [[-111.09, -16.83], [-112.03, -37.32], [-114.02, -80.2], end],
    ],
    EN: [
      [start, [-100.32, -11.24], [-103.4, -11.14], [-105.2, -11.11]],
      [
        [-105.2, -11.11],
        [-109.04, -11.05],
        [-111.01, -13.53],
        [-111.17, -17.05],
      ],
      [[-111.17, -17.05], [-112.13, -38.82], [-113.98, -79.24], end],
    ],
  };
  const parts = curves[turn],
    curve = path(parts, pilarPoint);
  const length = curve.lengthMetres,
    first = path([parts[0]], pilarPoint).lengthMetres;
  const throat = path([parts[1]], pilarPoint).lengthMetres;
  const north = turn[0] === "N";
  const stop = north ? first + (radaBar - parts[0][3][1]) : first;
  const station = north
    ? [0, stop - 0.82, first + throat * 0.67, length]
    : [0, first + throat * 0.42, first + throat * 0.84, length];
  const position = (s: number) => {
    const a = curve(s - 0.12),
      b = curve(s + 0.12);
    return { ...curve(s), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  const lane = {
    rada: turn,
    index: 0,
    station,
    stop,
    length,
    position,
    edges: ids.map((edge, j) => {
      const start = station[j],
        len = station[j + 1] - start;
      return {
        edge,
        next: ids[j + 1],
        length: len,
        position: (t: number) => position(start + len * t),
      };
    }),
  };
  routes.set(turn, lane);
  return { ...lane };
}
export function radaLane(
  net: Network,
  edge: number,
  next: number,
  random: () => number,
) {
  if (edge === 160790 && next === 160791)
    return radaRoute(net, random() < 0.5 ? "NW" : "NE");
  if (next === -160791) {
    if (edge === 224660) return radaRoute(net, "WN");
    if (edge === -224661) return radaRoute(net, "EN");
  }
}
export const onRada = (lane?: Lane): lane is Curve => !!lane && "rada" in lane;
type Driver = Pose & {
  edge: number;
  slot?: number;
  t: number;
  v: number;
  wait: number;
  done: boolean;
  lane?: Lane;
};
const station = (a: Driver, l: Curve) =>
  l.station[l.index] + a.t * l.edges[l.index].length;
export function radaIndicator(a: Driver, l: Curve) {
  const d = l.stop - station(a, l);
  return d > Math.max(19, 3.8 * a.v) || d < -10
    ? 0
    : l.rada === "NW" || l.rada === "EN"
      ? 1
      : -1;
}
type Body = Pose & { v?: number; bus?: number };
// Near the STOP the tangent of an incoming right turn intersects
// the opposite lane. Test the actual swept path against a stationary
// player. This still brakes if their nose protrudes into our path.
export function radaDriverGap(
  a: Driver,
  l: Curve,
  b: Body & { index?: number },
) {
  if (
    l.rada[1] !== "N" ||
    l.index === 2 ||
    b.index === undefined ||
    Math.abs(b.v ?? 0) > 0.12
  )
    return;
  const s = station(a, l),
    end = Math.min(s + 14, l.length);
  const model = cars[trafficModel(a.slot ?? 0)],
    driver = cars[b.index];
  const p = bodyCenter(b, driver);
  for (let q = s; q <= end; q += 0.2) {
    if (hullDistance(l.position(q), model, p, driver) < 0.68)
      return q - s + 3.1;
  }
  return Infinity;
}
export function radaReserve(
  a: Driver,
  others: Body[],
  walk: boolean,
  dt: number,
) {
  const l = a.lane;
  if (!onRada(l)) {
    // Straight traffic has priority at this T. Keep ordinary car-following
    // and the independent reservation of the pedestrian crossing.
    if (a.edge === 224660 || a.edge === -224661) return Infinity;
    return;
  }
  const turn = l.rada,
    north = turn[0] === "N";
  if (turn === "EN" || l.index !== 0 || a.done) return Infinity;
  const distance = l.stop - station(a, l);
  const bumper = distance - cars[trafficModel(a.slot ?? 0)].length / 2;
  if (north) {
    if (bumper < 1.38 && a.v < 0.07) a.wait += dt;
    if (a.wait < 1.5) return bumper - 0.86 + 3.1;
  }
  // Do not block the merge while waiting behind a vehicle stopped at
  // the zebra, even if the exit itself looks clear from the stop line.
  const occupied = (b: Body) => {
    if (a === b) return false;
    const [u, q] = pilarLocal(b),
      speed = Math.max(0, b.v ?? 0);
    const pad = b.bus !== undefined ? 5.8 : 0;
    if (q < -15.45 || q > -5.15) return false;
    if (
      Math.cos(b.yaw) < -0.28 &&
      u > -120 - pad &&
      u < -104 + speed * 3.1 + pad
    )
      return true;
    if (
      turn === "NE" &&
      Math.cos(b.yaw) > 0.25 &&
      u < -99 + pad &&
      // Include the stationary left-turn pocket before the west
      // car restarts. Its nose is already in the conflict area.
      u > -126 - 4.1 * speed - pad
    )
      return true;
    return Math.abs(u + 112.7) < 5.4 && q > -13.2 && q < -6.1;
  };
  if ((turn === "NE" && walk) || others.some(occupied))
    return bumper - 0.86 + 3.1;
  if (bumper < 1.4) a.done = true;
  return Infinity;
}
