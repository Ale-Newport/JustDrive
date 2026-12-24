import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { mimosaAxis as axis, mimosaLaneCentre } from "./mimosa.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { join, knot } from "./mimosa-line.ts";

// Lane centrelines in the painted section, measured from the crossings.
// The OpenStreetMap centreline through the junction drifts by over a metre.
const left = 73.65,
  right = 106.32;
const main = (u: number, sign: number) =>
  knot(u, mimosaLaneCentre(sign), sign > 0 ? 0 : 180);
export const gardenEntries = [56861, -56862, 56957, 202572];
export const gardenExits = [-56861, 56862, -56958, -202573];
const approach = [56861, -56862, 56958, 202573];
// Start the bend early enough to keep the overhang off the kerb.
// Each arc is tangent to the surveyed street or the imported side road.
export function gardenRoute(net: Network, source: number, dest: number) {
  const a = gardenEntries.indexOf(source),
    b = gardenExits.indexOf(dest);
  if (a < 0 || b < 0 || a === b || !net.choices(approach[a]).includes(dest))
    throw new Error("Gardenia");
  const p =
    a === 0
      ? main(left, 1)
      : a === 1
        ? main(right, -1)
        : net.point(a === 2 ? 56957 : 202571, a === 2 ? 0 : 1, true);
  const q =
    b === 0
      ? main(left, -1)
      : b === 1
        ? main(right, 1)
        : net.point(b === 2 ? -56957 : -202571, 0, true);
  const turn = angle(q.yaw - p.yaw);
  const signal = Math.abs(turn) < 0.4 ? 0 : Math.sign(turn);
  const before =
    a === 0
      ? main(b === 3 ? 83 : 85, 1)
      : a === 1
        ? main(b === 2 ? 100.9 : 99, -1)
        : a === 2
          ? b === 1
            ? knot(92.125, -6.2, 88.4)
            : knot(92.03, -9.6, 88.4)
          : knot(91.86, 9.7, -82);
  const after =
    b === 0
      ? main(a === 2 ? 83.6 : 81.4, -1)
      : b === 1
        ? main(a === 3 ? 98.5 : 98.52, 1)
        : b === 2
          ? q
          : knot(88.89, 9.3, 96.8);
  const straight = (x: Pose, y: Pose) =>
    join(x, y, distance(x, y) / 3, distance(x, y) / 3);
  const control = [
    [
      [0, 0],
      [0, 0],
      [5.6, 5.25],
      [3.14, 3.54],
    ],
    [
      [0, 0],
      [0, 0],
      [3.15, 3.15],
      [5.59, 5.4],
    ],
    [
      [4.7, 4.7],
      [5.57, 3.89],
      [0, 0],
      [6.3, 6.3],
    ],
    [
      [6.0, 5.6],
      [3.73, 3.44],
      [5.43, 5.43],
      [0, 0],
    ],
  ][a][b];
  const pieces =
    !signal && a < 2
      ? [straight(p, q)]
      : [straight(p, before), join(before, after, control[0], control[1])];
  if ((signal || a >= 2) && after !== q) pieces.push(straight(after, q));
  const curve = path(pieces, (s, q) => at(s, q, axis)),
    length = curve.lengthMetres;
  const position = (s: number) => {
    const p = curve(s),
      a = curve(s - 0.72),
      b = curve(s + 0.72);
    p.yaw = Math.atan2(b.z - a.z, b.x - a.x);
    return p;
  };
  const ids = [source],
    starts = [0];
  if (a >= 2) {
    ids.push(approach[a]);
    starts.push(distance(p, before));
  }
  ids.push(dest);
  const exit = b === 3 ? distance(q, after) : 0;
  const split =
    !signal && a < 2
      ? a === 0
        ? 92.59 - left
        : right - 92.59
      : (distance(p, before) + length - distance(q, after)) / 2;
  starts.push(split);
  if (b === 3) {
    ids.push(-202572);
    starts.push(length - exit);
  }
  starts.push(length);
  const edges = ids.map((edge, j) => {
    const s = starts[j],
      metres = starts[j + 1] - s;
    return {
      edge,
      length: metres,
      next: ids[j + 1],
      position: (t: number) => position(s + clamp(t, 0, 1) * metres),
    };
  });
  const yieldAt =
    a === 2
      ? distance(p, knot(92.03, -9.6))
      : a === 3
        ? distance(p, before)
        : a === 0
          ? 8.6
          : 6.65;
  return {
    edges,
    index: 0,
    garden: {
      a,
      b,
      starts,
      signal,
      split,
      yieldAt,
      length,
      position,
      pace: turnPace(position, length),
    },
  };
}
type Guide = ReturnType<typeof gardenRoute>;
export function onGarden(lane?: Lane): lane is Guide {
  return !!lane && "garden" in lane;
}
export function gardenTravel(l: Guide, t: number) {
  return l.garden.starts[l.index] + l.edges[l.index].length * t;
}
export function chooseGarden(
  net: Network,
  i: number,
  next: number,
  random: () => number,
) {
  const a = gardenEntries.indexOf(i);
  if (a < 0) return;
  const choices = net.choices(approach[a]);
  const dest = a < 2 ? next : choices[Math.floor(random() * choices.length)];
  if (!choices.includes(dest)) return;
  return gardenRoute(net, i, dest);
}
type Actor = Pose & { v?: number; bus?: number; lane?: Lane; t?: number };
export function gardenGap(l: Guide, t: number, vehicles: Actor[]) {
  const g = l.garden;
  const s = gardenTravel(l, t),
    room = g.yieldAt - s;
  let following = Infinity;
  for (const v of vehicles) {
    if (v.lane === l) continue;
    const { u, q } = frame(v, axis);
    if (Math.abs(u - 92) > 55) continue;
    const heading = v.yaw - axis.yaw;
    const forward = Math.cos(heading);
    const coach = v.bus !== undefined;
    const speed = Math.max(0, v.v ?? 0);
    const lane = v.lane;
    // The swept arc can hide a stopped car behind the kerb return.
    // Wait outside the intersection if there is no space to finish
    // the turn and leave the downstream pedestrian crossing clear.
    if (room >= -0.15 && g.a >= 2 && g.b < 2 && speed < 1.6) {
      const sign = g.b === 0 ? -1 : 1;
      const beyond = sign * (u - (g.b === 0 ? left : right));
      const sameExit =
        sign * forward > 0.6 && Math.abs(q - mimosaLaneCentre(sign)) < 1.9;
      if (sameExit && beyond > -9 && beyond < (coach ? 10.3 : 7.6)) {
        following = Math.min(following, 3.1 + room);
        continue;
      }
    }
    if (onGarden(lane)) {
      const other = lane.garden;
      if (g.a === other.a) {
        // In a bend, projecting onto the current tangent can lose sight of
        // the leader altogether. Maintain spacing by distance along the arc.
        const delta = gardenTravel(lane, v.t!) - s;
        if (delta > 0 && (g.b === other.b || s < g.yieldAt + 2)) {
          following = Math.min(following, delta - 4.45);
          if (
            room >= -0.15 &&
            g.b === other.b &&
            gardenTravel(lane, v.t!) < other.length - 3
          )
            following = Math.min(following, 3.1 + room);
        }
        continue;
      }
      if (room < -0.15 || Math.abs(q) > 15) continue;
      const there = gardenTravel(lane, v.t!) - other.yieldAt;
      // Leave the box to a driver who has already committed. Otherwise
      // through traffic precedes left turns, and the side streets enter last.
      if (there < 0.15) {
        const order = (a: number, k: number) =>
          (a >= 2 ? 4 : 0) + (k < 0 ? 2 : 0) + (a % 2);
        if (
          order(g.a, g.signal) < order(other.a, other.signal) ||
          there < -Math.max(3, 3.8 * speed)
        )
          continue;
      }
      if (
        there > 0 &&
        other.b < 2 &&
        (other.b === 1 ? u > 101 : u < 83) &&
        other.b !== g.b
      )
        continue;
      if (
        there > 0 &&
        other.b >= 2 &&
        (other.b === 2 ? q < -6 : q > 6) &&
        other.b !== g.b
      )
        continue;
      if (there > 0 && other.b === g.b && Math.abs(u - 92) > 11) continue;
      if (g.a < 2 && other.a < 2 && g.signal >= 0 && other.signal >= 0)
        continue;
      following = Math.min(following, 3.1 + room);
      continue;
    }
    if (room < -0.15) continue;
    if (Math.abs(forward) > 0.72 && Math.abs(q) < 5.4) {
      const side = forward > 0 ? 0 : 1;
      if (g.a < 2 && (g.a === side || g.signal >= 0)) continue;
      const d = (92.6 - u) * Math.sign(forward),
        half = coach ? 5.3 : 2.5;
      // Do not mistake a bus at the platform for a moving one. Leave
      // room for the entire vehicle to pass the return after pull-out.
      if (d > -half - 6 && d < half + 7 + 4.15 * speed)
        following = Math.min(following, 3.1 + room);
    } else if (Math.abs(u - 92.6) < 6.2 && Math.abs(q) < 6.1)
      following = Math.min(following, 3.1 + room);
  }
  return following;
}

export function turnPace(position: (s: number) => Pose, length: number) {
  // Speed envelope from the curvature under a wheelbase and comfortable
  // braking on approach. v² is integrated backwards in distance, including
  // across graph edges. The support solver still limits actual tyre forces.
  const step = 0.25,
    count = Math.ceil(length / step);
  const dry = new Float32Array(count + 1),
    wet = new Float32Array(count + 1);
  for (let j = count; j >= 0; j--) {
    const s = j * step,
      lo = Math.max(0, s - 0.9),
      hi = Math.min(length, s + 0.9);
    const k = Math.max(
      0.001,
      Math.abs(angle(position(hi).yaw - position(lo).yaw)) / (hi - lo),
    );
    dry[j] = Math.min(2.02 / k, (dry[j + 1] ?? 42) + step * 3.65, 42);
    wet[j] = Math.min(1.59 / k, (wet[j + 1] ?? 32) + step * 3.12, 32);
  }
  // The rear axle and the sprung body leave the arc after the nose.
  for (let j = 1; j <= count; j++) {
    dry[j] = Math.min(dry[j], dry[j - 1] + step * 2.7);
    wet[j] = Math.min(wet[j], wet[j - 1] + step * 2.4);
  }
  return (s: number, rain: boolean) =>
    Math.sqrt((rain ? wet : dry)[clamp(Math.round(s / step), 0, count)]);
}
