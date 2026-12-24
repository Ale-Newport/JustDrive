import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { mimosaAxis as axis } from "./mimosa-grid.ts";
import { gardenBar } from "./violeta.ts";
import { join } from "./mimosa-line.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { turnPace } from "./gardenia.ts";
import { acaciaGap } from "./acacia-lanes.ts";

export const violetaEntries = [30849, -56957, 56956];
export const nardoEntries = [229030, -159648, 30851];
export const guidedEntries = [...violetaEntries, ...nardoEntries, 56949];
export function violetaRoute(net: Network, source: number, dest: number) {
  const nardo = nardoEntries.includes(source);
  const a = (nardo ? nardoEntries : violetaEntries).indexOf(source);
  if (a < 0 || !net.choices(source).includes(dest)) return;
  const main = dest === (nardo ? 159651 : 30850);
  if (!main && !(nardo ? dest === -229030 || dest === 159648 : dest === 56957))
    return;
  const p = net.point(source, 0, true),
    entry = net.point(source, 1, true);
  // End the guide on the tangent of the next link. Retain the distance
  // already travelled on it, including when a second guide takes over.
  const turn = angle(net.segment(dest).yaw - p.yaw);
  const signal = Math.abs(turn) < 0.4 ? 0 : Math.sign(turn);
  const before = nardo
    ? main
      ? [6.23, 8.25, 9.5][a]
      : 8.2
    : signal
      ? [5.85, 7.15, 5.86][a]
      : 10;
  const bend = nardo
    ? main
      ? [6.9, 9.5, 6.93][a]
      : signal
        ? 7.56
        : 9
    : signal
      ? [7.28, 5.52, 5.91][a]
      : 10;
  const narrow = nardo && main && a === 1;
  const tangent = narrow ? 1.3 : 2.55;
  const exit = bend + tangent;
  const b = at(-before, 0, entry),
    c = net.point(dest, bend / net.len(dest), true),
    end = net.point(dest, exit / net.len(dest), true);
  const lead = distance(p, b),
    handle = distance(b, c) * (narrow ? 0.43 : signal ? 0.39 : 1 / 3);
  const curve = path(
    [
      join(p, b, lead / 3, lead / 3),
      join(b, c, handle, handle),
      join(c, end, tangent / 3, tangent / 3),
    ],
    (s, q) => at(s, q, axis),
  );
  const length = curve.lengthMetres;
  const position = (s: number) => {
    const v = curve(s),
      lo = curve(s - 0.72),
      hi = curve(s + 0.72);
    v.yaw = Math.atan2(hi.z - lo.z, hi.x - lo.x);
    return v;
  };
  // Keep the entire front overhang behind the stripe on the one-way
  // approach. The other waiting points are estimates outside the turn.
  const hold =
    net.len(source) -
    (nardo ? 11.6 : a === 2 ? frame(entry, axis).q - gardenBar + 3.82 : 10.4);
  return {
    edges: [
      {
        edge: source,
        length,
        next: dest,
        position: (t: number) => position(clamp(t, 0, 1) * length),
      },
    ],
    index: 0,
    violeta: {
      a,
      nardo,
      acacia: false,
      main,
      hold,
      exit,
      signal,
      position,
      length,
      pace: turnPace(position, length),
    },
  };
}
export type Guide = NonNullable<ReturnType<typeof violetaRoute>>;
export function onVioleta(lane?: Lane): lane is Guide {
  return !!lane && "violeta" in lane;
}

export type Actor = Pose & {
  v?: number;
  lane?: Lane;
  t?: number;
  bus?: number;
};
// Distances relative to the centre line of Nardo. The two directions
// of line 35 share this road. Do not hold a turning car behind the bus
// which is itself following that car, or behind an opposite through lane.
function nardoConflict(
  g: Guide["violeta"],
  v: Actor,
  u: number,
  q: number,
  speed: number,
) {
  const z = q + 49.92,
    x = u + 18.62 - 0.074 * z;
  const long = Math.sin(v.yaw - axis.yaw);
  const across = Math.cos(v.yaw - axis.yaw);
  const coach = v.bus !== undefined;
  const reach = coach ? 11.2 : 6.25;
  const straight = g.a < 2 && !g.main;
  if (Math.abs(x) < 3.05 && Math.abs(long) > 0.83) {
    const arm = long < 0 ? 0 : 1;
    if (g.a === arm && z * long < 0) return false;
    if (straight && g.a !== arm && Math.abs(x) > 1.05) return false;
    if (Math.abs(z) < reach) return true;
    if (
      z * long < 0 &&
      speed > 0.4 &&
      Math.abs(z) < reach + speed * (coach ? 5.3 : 3.85)
    )
      return true;
    return (
      !g.main &&
      z * long > 0 &&
      long * g.signal <= 0 &&
      Math.abs(z) < reach + 10 &&
      speed < 2.1
    );
  }
  if (Math.abs(z) < 5.9 && Math.abs(x) < 6.2) return true;
  if (g.main && x < 0 && x > -21 && Math.abs(z - 0.194 * x) < 2.57) return true;
  return (
    speed > 0.4 &&
    across < -0.86 &&
    x > 0 &&
    x < 6.7 + speed * 3.9 &&
    Math.abs(z) < 2.15 &&
    g.a !== 2
  );
}
// Reserve the common swept area until the tail clears the turn. Arrival
// order on each arm is measured along the path, including past its apex.
export function violetaGap(l: Guide, t: number, vehicles: Actor[]) {
  if (l.violeta.acacia) return acaciaGap(l, t, vehicles);
  const g = l.violeta,
    s = t * g.length,
    room = g.hold - s;
  let following = Infinity;
  for (const v of vehicles) {
    if (v.lane === l) continue;
    const { u, q } = frame(v, axis);
    if (Math.abs(u - (g.nardo ? -18 : 92)) > 55 || Math.abs(q + 48) > 65)
      continue;
    const speed = Math.max(0, v.v ?? 0);
    if (onVioleta(v.lane) && v.lane.violeta.nardo === g.nardo) {
      const h = v.lane.violeta,
        other = h.length * v.t!;
      if (h.a === g.a) {
        const delta = other - s;
        if (delta > 0 && room > -0.2)
          following = Math.min(following, delta - 3.85, room + 3.1);
        continue;
      }
      if (room < -0.2) continue;
      // Opposite through traffic on Nardo can proceed in parallel.
      // Rank the conflicting paths only until one commits. The tie
      // breaker is a simulation rule, not a verified priority sign.
      if (g.nardo && h.a < 2 && g.a < 2 && !g.main && !h.main) continue;
      const d = h.hold - other;
      const rank = (k: Guide["violeta"]) =>
        !k.nardo ? k.a : k.a === 2 ? 4 : k.a + (k.main ? 2 : 0);
      if (d < -0.2 || (rank(h) < rank(g) && d < Math.max(3, 3.8 * speed)))
        following = Math.min(following, room + 3.1);
      continue;
    }
    if (room < -0.2) continue;
    if (g.nardo) {
      if (nardoConflict(g, v, u, q, speed))
        following = Math.min(following, room + 3.1);
      continue;
    }
    // Do not enter with a stationary player in the junction, an incoming
    // player about to reach it, or a queue on the intended exit.
    const dir = v.yaw - axis.yaw;
    const cross = Math.abs(q + 48.45) < 5.9 && Math.abs(u - 92.5) < 6.6;
    const exit = g.main
      ? u > 73 && u < 92.55 && Math.abs(q + 48.6) < 2.16
      : q > -48.6 && q < -30 && Math.abs(u - 91.24) < 1.9;
    const incoming =
      speed > 0.4 &&
      ((g.a !== 0 &&
        Math.cos(dir) < -0.8 &&
        Math.abs(q + 48.5) < 2.2 &&
        u > 92 &&
        u < 99 + speed * 3.25) ||
        (Math.abs(u - 92.6) < 3.05 &&
          Math.abs(Math.sin(dir)) > 0.8 &&
          Math.sign(q + 48.45) * Math.sin(dir) < 0 &&
          Math.abs(q + 48.45) < 6 + speed * 3.25));
    if (cross || exit || incoming) following = Math.min(following, room + 3.1);
  }
  return following;
}
