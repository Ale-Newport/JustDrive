import { angle, clamp, distance, type Network } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { acaciaAxis as axis, acaciaHold, acaciaLane } from "./acacia.ts";
import { join } from "./mimosa-line.ts";
import { mimosaAxis } from "./mimosa-grid.ts";
import { path } from "./ring-lanes.ts";
import { turnPace } from "./gardenia.ts";
import { onVioleta, type Actor, type Guide } from "./violeta-lanes.ts";

export const acaciaEntry = 56949,
  acaciaExit = 159655;
// Left turn from the single lane of Acacia. The bend starts before the
// bar, because the near lane of Hortensia is only two metres beyond it.
export function acaciaRoute(
  net: Network,
  source: number,
  dest: number,
): Guide | undefined {
  if (source !== acaciaEntry || dest !== acaciaExit) return;
  const length = net.len(source);
  const pose = (s: number) => net.point(source, s / length, true);
  const bend = 6.6,
    exit = bend + 2.6;
  const start = length - 6.45;
  const knots = [0, 1.5, 4, 6.5, 9, 11.5, 14, 20, 30, start].map(pose);
  const parts = knots.slice(1).map((q, i) => {
    const d = distance(knots[i], q) / 3;
    return join(knots[i], q, d, d);
  });
  const b = knots.at(-1)!,
    c = net.point(dest, bend / net.len(dest), true),
    end = net.point(dest, exit / net.len(dest), true);
  const handle = distance(b, c) * 0.39;
  parts.push(
    join(b, c, handle, handle),
    join(c, end, (exit - bend) / 3, (exit - bend) / 3),
  );
  const curve = path(parts, (s, q) => at(s, q, mimosaAxis));
  const total = curve.lengthMetres;
  const position = (s: number) => {
    const v = curve(s),
      lo = curve(s - 0.72),
      hi = curve(s + 0.72);
    v.yaw = Math.atan2(hi.z - lo.z, hi.x - lo.x);
    return v;
  };
  // The shift from the imported lane makes the path a little longer.
  let hold = length + acaciaHold;
  for (let i = 0; i < 4; i++)
    hold += acaciaHold - frame(position(hold), acaciaLane).u;
  return {
    edges: [
      {
        edge: source,
        length: total,
        next: dest,
        position: (t: number) => position(clamp(t, 0, 1) * total),
      },
    ],
    index: 0,
    violeta: {
      a: 0,
      nardo: false,
      acacia: true,
      main: false,
      hold,
      exit,
      signal: -1,
      position,
      length: total,
      pace: turnPace(position, total),
    },
  };
}
export function acaciaGap(l: Guide, t: number, vehicles: Actor[]) {
  const g = l.violeta,
    s = t * g.length,
    room = g.hold - s;
  let following = Infinity;
  for (const v of vehicles) {
    if (v.lane === l) continue;
    if (Math.abs(v.x - axis.x) > 90 || Math.abs(v.z - axis.z) > 90) continue;
    if (onVioleta(v.lane) && v.lane.violeta.acacia) {
      const delta = v.lane.violeta.length * v.t! - s;
      if (delta > 0) following = Math.min(following, delta - 3.85);
      continue;
    }
    // Once the nose has passed the line, finish the turn.
    if (room < -0.2) continue;
    const { u, q } = frame(v, axis),
      speed = Math.max(0, v.v ?? 0);
    const coach = v.bus !== undefined;
    // Traffic on Hortensia has priority. Wait as well for a tail that would
    // leave this car standing across the street.
    const inside =
      u > 4 - (coach ? 4 : 0) &&
      u < 25.5 + (coach ? 4 : 0) &&
      Math.abs(q + 0.9) < 2.3;
    const incoming =
      speed > 0.35 &&
      u <= 5 &&
      u > -5 - speed * 6.2 &&
      Math.abs(q + 0.9) < 2.6 &&
      Math.cos(angle(v.yaw - axis.yaw)) > 0.6;
    // Somebody driving up the mouth, against the arrow.
    const { u: along, q: across } = frame(v, acaciaLane);
    const mouth = along > -13 && along < 0 && Math.abs(across) < 2.4;
    const opposite = mouth && Math.cos(angle(v.yaw - acaciaLane.yaw)) < -0.4;
    if (inside || incoming || opposite)
      following = Math.min(following, room + 3.1);
  }
  return following;
}
