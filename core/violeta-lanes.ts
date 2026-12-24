import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { mimosaAxis as axis } from "./mimosa-grid.ts";
import { gardenBar } from "./violeta.ts";
import { join } from "./mimosa-line.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { turnPace } from "./gardenia.ts";

export const violetaEntries = [30849, -56957, 56956];
export function violetaRoute(net: Network, source: number, dest: number) {
  const a = violetaEntries.indexOf(source);
  if (a < 0 || !net.choices(source).includes(dest)) return;
  const main = dest === 30850;
  if (!main && dest !== 56957) return;
  const p = net.point(source, 0, true),
    entry = net.point(source, 1, true);
  // End the guide on the tangent of the next link. Retain the distance
  // already travelled on it, including when a second guide takes over.
  const turn = angle(net.segment(dest).yaw - p.yaw);
  const signal = Math.abs(turn) < 0.4 ? 0 : Math.sign(turn);
  const before = signal ? [5.85, 7.15, 5.86][a] : 10;
  const bend = signal ? [7.28, 5.52, 5.91][a] : 10;
  const exit = bend + 2.55;
  const b = at(-before, 0, entry),
    c = net.point(dest, bend / net.len(dest), true),
    end = net.point(dest, exit / net.len(dest), true);
  const lead = distance(p, b),
    handle = distance(b, c) * (signal ? 0.39 : 1 / 3);
  const curve = path(
    [
      join(p, b, lead / 3, lead / 3),
      join(b, c, handle, handle),
      join(c, end, 0.85, 0.85),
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
    (a === 2 ? frame(entry, axis).q - gardenBar + 3.82 : 10.4);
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
type Guide = NonNullable<ReturnType<typeof violetaRoute>>;
export function onVioleta(lane?: Lane): lane is Guide {
  return !!lane && "violeta" in lane;
}

type Actor = Pose & { v?: number; lane?: Lane; t?: number };
// Reserve the common swept area until the tail clears the turn. Arrival
// order on each arm is measured along the path, including past its apex.
export function violetaGap(l: Guide, t: number, vehicles: Actor[]) {
  const g = l.violeta,
    s = t * g.length,
    room = g.hold - s;
  let following = Infinity;
  for (const v of vehicles) {
    if (v.lane === l) continue;
    const { u, q } = frame(v, axis);
    if (Math.abs(u - 92) > 55 || Math.abs(q + 48) > 65) continue;
    const speed = Math.max(0, v.v ?? 0);
    if (onVioleta(v.lane)) {
      const h = v.lane.violeta,
        other = h.length * v.t!;
      if (h.a === g.a) {
        const delta = other - s;
        if (delta > 0 && room > -0.2)
          following = Math.min(following, delta - 3.85, room + 3.1);
        continue;
      }
      if (room < -0.2) continue;
      // Once committed, finish the turn. At a tie Violeta proceeds first,
      // then the two-way side. This is a simulation rule, not a road sign.
      const d = h.hold - other;
      if (d < -0.2 || (h.a < g.a && d < Math.max(3, 3.8 * speed)))
        following = Math.min(following, room + 3.1);
      continue;
    }
    if (room < -0.2) continue;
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
