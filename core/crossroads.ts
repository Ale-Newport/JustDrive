import {
  angle,
  clamp,
  distance,
  width,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";

// Curve between the lanes of two consecutive links. Each lane is an offset
// of its own straight axis, so the ends do not meet at the node.
export type Turn = {
  // Metres used at the end of the first link and the start of the second.
  before: number;
  after: number;
  length: number;
  radius: number;
  at: (s: number) => Pose;
};
const turns = new WeakMap<Network, Map<string, Turn>>();
export function turnBetween(net: Network, i: number, j: number) {
  let cache = turns.get(net);
  if (!cache) turns.set(net, (cache = new Map()));
  const key = i + ">" + j,
    hit = cache.get(key);
  if (hit) return hit;
  const bend = Math.abs(angle(net.segment(j).yaw - net.segment(i).yaw)),
    slide = distance(net.point(i, 1, true), net.point(j, 0, true)),
    room = 6 + 3 * clamp(bend / 1.2, 0, 1) + (bend < 0.6 ? 5 * slide : 0);
  const before = Math.min(net.len(i) / 2, room),
    after = Math.min(net.len(j) / 2, room);
  // A slip road ends on the axis of the main one. Take longer to slide into
  // the lane than to go round a corner.
  const p = net.point(i, 1 - before / net.len(i), true),
    q = net.point(j, after / net.len(j), true);
  const chord = distance(p, q),
    theta = Math.abs(angle(q.yaw - p.yaw));
  // Length of the handles of a circular arc with the same deflection.
  const h = chord / (3 * Math.cos(Math.min(theta, 2.8) / 4) ** 2);
  const c = [
    [p.x, p.z],
    [p.x + h * Math.cos(p.yaw), p.z + h * Math.sin(p.yaw)],
    [q.x - h * Math.cos(q.yaw), q.z - h * Math.sin(q.yaw)],
    [q.x, q.z],
  ];
  const steps = 16,
    rows: (Point & { s: number })[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps,
      u = 1 - t;
    const f = (n: number) =>
      u ** 3 * c[0][n] +
      3 * u * u * t * c[1][n] +
      3 * u * t * t * c[2][n] +
      t ** 3 * c[3][n];
    const row = { x: f(0), z: f(1), s: 0 },
      last = rows.at(-1);
    if (last) row.s = last.s + distance(last, row);
    rows.push(row);
  }
  const length = Math.max(0.01, rows[steps].s);
  const heading = (k: number) => {
    if (k <= 0) return p.yaw;
    if (k >= steps) return q.yaw;
    const a = rows[k - 1],
      b = rows[k + 1];
    return Math.atan2(b.z - a.z, b.x - a.x);
  };
  let tight = 0;
  for (let k = 1; k < steps; k++)
    tight = Math.max(
      tight,
      Math.abs(angle(heading(k + 1) - heading(k - 1))) /
        Math.max(0.01, rows[k + 1].s - rows[k - 1].s),
    );
  const turn = {
    before,
    after,
    length,
    radius: 1 / Math.max(0.002, tight),
    at(s: number) {
      let k = 0;
      while (k < steps - 1 && rows[k + 1].s < s) k++;
      const a = rows[k],
        b = rows[k + 1],
        t = clamp((s - a.s) / Math.max(1e-6, b.s - a.s), 0, 1),
        yaw = heading(k);
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        yaw: yaw + angle(heading(k + 1) - yaw) * t,
      };
    },
  };
  cache.set(key, turn);
  return turn;
}
// Place on a smoothed lane. `scale` converts metres of the curve into metres
// of the link.
export function onTurn(
  net: Network,
  from: number,
  i: number,
  next: number,
  t: number,
) {
  const s = t * net.len(i);
  if (next) {
    const turn = turnBetween(net, i, next),
      into = s - net.len(i) + turn.before;
    if (into > 0) {
      const scale = (turn.before + turn.after) / turn.length;
      return { ...turn.at(into / scale), scale, radius: turn.radius };
    }
  }
  if (from) {
    const turn = turnBetween(net, from, i);
    if (s < turn.after) {
      const scale = (turn.before + turn.after) / turn.length;
      return {
        ...turn.at((turn.before + s) / scale),
        scale,
        radius: turn.radius,
      };
    }
  }
}
export const turnSpeed = (radius: number, wet: boolean) =>
  Math.sqrt((wet ? 1.7 : 2.4) * radius);

// A car on its way to a junction, or still leaving it.
export type Approach = {
  car: Pose;
  into: number;
  out: number;
  // Metres from the middle of the car to the node. Negative after it.
  d: number;
  v: number;
  held: number;
  id: number;
};
type Arms = {
  arms: Map<number, number>;
  into: Map<number, number[]>;
  conflicts: Map<string, boolean>;
};
const memory = new WeakMap<Network, Arms>();
const known = (net: Network) => {
  let m = memory.get(net);
  if (!m)
    memory.set(
      net,
      (m = { arms: new Map(), into: new Map(), conflicts: new Map() }),
    );
  return m;
};
// Physical arms of the node, whatever the permitted direction.
export function armCount(net: Network, node: number) {
  const { arms } = known(net);
  if (!arms.size)
    for (let i = 1; i < net.edges.length / 3; i++)
      for (const n of [net.from(i), net.to(i)])
        arms.set(n, (arms.get(n) ?? 0) + 1);
  return arms.get(node) ?? 0;
}
// Order of preference of an approach. Signs mapped a few metres before the
// junction count for it. Otherwise the class of the road decides.
export function rank(net: Network, i: number) {
  let e = i,
    back = 0;
  for (let n = 0; n < 5 && back < 18; n++) {
    const c = net.controls.get(n ? net.to(e) : net.to(i));
    const applies =
      c && !((c[4] === "forward" && e < 0) || (c[4] === "backward" && e > 0));
    if (applies && c[2] === "stop") return 100;
    if (applies && c[2] === "give_way") return 90;
    if (applies && c[2] === "traffic_signals") return -1;
    back += net.len(e);
    if (armCount(net, net.from(e)) !== 2) break;
    const r = net.way(e)[0];
    let previous = 0;
    for (
      let j = net.head[net.from(e)];
      j;
      j = net.next[Math.abs(j) * 2 + Number(j < 0)]
    )
      if (j !== e && net.way(j)[0] === r) previous = -j;
    if (!previous) break;
    e = previous;
  }
  const kind = net.way(i)[3];
  // A slip road gives way to the road that it joins.
  return kind === 8 || kind === 15
    ? 20
    : kind >= 9 && kind < 14
      ? kind - 8.5
      : kind;
}
function crosses(net: Network, a: Approach, b: Approach) {
  const { conflicts } = known(net),
    key = [a.into, a.out, b.into, b.out].join();
  let hit = conflicts.get(key);
  if (hit === undefined) {
    if (a.out === b.out) hit = true;
    else {
      const p = turnBetween(net, a.into, a.out),
        q = turnBetween(net, b.into, b.out);
      hit = false;
      for (let s = 0; s <= p.length && !hit; s += 0.8)
        for (let u = 0; u <= q.length && !hit; u += 0.8)
          hit = distance(p.at(s), q.at(u)) < 2.3;
    }
    conflicts.set(key, hit);
  }
  return hit;
}
// The body of a car that is still on the path of the other one.
function occupies(net: Network, a: Approach, { car }: Approach) {
  const path = turnBetween(net, a.into, a.out);
  for (let s = 0; s <= path.length; s += 0.8) {
    const p = path.at(s);
    for (const u of [-1.7, 0, 1.7])
      if (
        Math.hypot(
          car.x + u * Math.cos(car.yaw) - p.x,
          car.z + u * Math.sin(car.yaw) - p.z,
        ) < 1.95
      )
        return true;
  }
  return false;
}
// True if `a` has to let `b` through.
export function givesWay(net: Network, a: Approach, b: Approach) {
  const ya = net.segment(a.into).yaw,
    yb = net.segment(b.into).yaw,
    between = angle(yb - ya),
    left = angle(net.segment(a.out).yaw - ya) < -0.6,
    otherLeft = angle(net.segment(b.out).yaw - yb) < -0.6;
  // Whoever is already in a roundabout goes first.
  const circling = Number(!!net.way(a.into)[9]),
    other = Number(!!net.way(b.into)[9]);
  if (circling !== other) return !circling;
  let ra = rank(net, a.into),
    rb = rank(net, b.into);
  const opposite = Math.abs(between) > 2.3;
  if (ra === -1 && rb === -1) return opposite && left && !otherLeft;
  if (ra < 90 && rb < 90) {
    // The driver who stays on the same street is on the main one.
    const stays = (e: Approach) => net.way(e.into)[0] === net.way(e.out)[0];
    if (stays(a) && !stays(b)) rb += 0.5;
    if (stays(b) && !stays(a)) ra += 0.5;
  }
  if (opposite && Math.abs(ra - rb) < 50) return left && !otherLeft;
  if (ra !== rb) return ra > rb;
  return between < -0.35 && between > -2.5;
}
const lines = new WeakMap<Network, Map<number, number>>();
// Metres before the node where the bonnet has to stop. At a merge the lanes
// already overlap long before the node, so measure them.
export function setback(net: Network, i: number) {
  let cache = lines.get(net);
  if (!cache) lines.set(net, (cache = new Map()));
  const hit = cache.get(i);
  if (hit !== undefined) return hit;
  let half = 0,
    merge = 0;
  const node = net.to(i),
    yaw = net.segment(i).yaw;
  for (
    let j = net.head[node];
    j;
    j = net.next[Math.abs(j) * 2 + Number(j < 0)]
  ) {
    if (j === -i) continue;
    if (Math.abs(Math.sin(net.segment(j).yaw - yaw)) > 0.5)
      half = Math.max(half, width(net.way(j)) / 2);
  }
  // Incoming links, including the one-way ones that cannot be left.
  for (const m of incoming(net, node)) {
    if (m === i || Math.abs(angle(net.segment(m).yaw - yaw)) > 1.1) continue;
    let s = 0;
    for (; s < 55; s++) {
      const p = behind(net, i, s);
      if (!p) break;
      let near = Infinity;
      for (let e = m, n = 0; e && n < 4; n++) {
        const t = net.project(p, e).t;
        near = Math.min(near, distance(p, net.point(e, t, true)));
        e = before(net, e);
      }
      if (near > 2.35) break;
    }
    merge = Math.max(merge, s ? s + 2.7 : 0);
  }
  const line = Math.max(clamp(half, 1.6, 9) + 3.2, merge);
  cache.set(i, line);
  return line;
}
function incoming(net: Network, node: number) {
  const { into } = known(net);
  if (!into.size)
    for (let i = 1; i < net.edges.length / 3; i++) {
      const add = (e: number) => {
        const list = into.get(net.to(e));
        if (list) list.push(e);
        else into.set(net.to(e), [e]);
      };
      add(i);
      if (!net.way(i)[4]) add(-i);
    }
  return into.get(node) ?? [];
}
// The only link that leads to this one, if there is no junction between.
function before(net: Network, i: number) {
  const list = incoming(net, net.from(i)).filter((j) => j !== -i);
  return list.length === 1 ? list[0] : 0;
}
function behind(net: Network, i: number, s: number) {
  for (let e = i, n = 0; e && n < 12; n++) {
    if (s <= net.len(e)) return net.point(e, 1 - s / net.len(e), true);
    s -= net.len(e);
    e = before(net, e);
  }
}
// Seconds to travel some metres while speeding up.
const travel = (metres: number, v: number, a = 1.8) =>
  (Math.sqrt(v * v + 2 * a * Math.max(0, metres)) - v) / a;
// Metres that `a` can still travel before the line of the junction, or
// nothing if the way is clear.
export function crossroadsGap(net: Network, a: Approach, others: Approach[]) {
  const stop = setback(net, a.into);
  // It is already inside and has to finish. Two cars that join the same lane
  // at once go in through it one behind the other.
  if (a.d < stop - 1.1) {
    let room: number | undefined;
    for (const b of others)
      if (
        b.car !== a.car &&
        b.into !== a.into &&
        b.out === a.out &&
        b.d >= 0 &&
        b.d < setback(net, b.into) - 1.1 &&
        (b.d < a.d - 0.01 || (Math.abs(b.d - a.d) <= 0.01 && b.id < a.id)) &&
        Math.cos(b.car.yaw - a.car.yaw) > 0.3
      )
        room = Math.min(room ?? Infinity, a.d - b.d - 5.4);
    return room;
  }
  const enter = travel(a.d - stop, a.v),
    clear = travel(a.d + 9, Math.min(a.v, 9));
  for (const b of others) {
    if (b.car === a.car || b.into === a.into) {
      // Do not stop on top of the junction behind a queue.
      if (b.car !== a.car && b.out === a.out && b.d < 0 && b.d > -10 && b.v < 1)
        return a.d - stop;
      continue;
    }
    if (b.d < 0 && b.out === a.out && b.d > -10 && b.v < 1) return a.d - stop;
    if (!crosses(net, a, b)) continue;
    if (b.d < setback(net, b.into) - 1.1) {
      // The other car is crossing. Let its tail out.
      if (a.d - stop < 14 && b.d > 0 && b.v > 0.4) return a.d - stop;
      if (a.d - stop < 14 && b.d > -9 && occupies(net, a, b)) return a.d - stop;
      continue;
    }
    if (!givesWay(net, a, b)) continue;
    const idle = b.v < 0.4;
    // Two cars waiting for each other. The one that has waited longer goes.
    if (
      idle &&
      a.held > 2.5 &&
      // It is not even at the line, so something else is holding it.
      (b.d > setback(net, b.into) + 2.5 ||
        a.held > b.held + 0.5 ||
        (a.held > b.held - 0.5 && a.id < b.id))
    )
      continue;
    // Someone lets a car in after a long wait, if there is room to brake.
    if (a.held > 25 && b.d - setback(net, b.into) > 3 + (b.v * b.v) / 4)
      continue;
    const arrival = b.d / Math.max(b.v, 2.4);
    if (arrival < clear + 1.2 && arrival > enter - 5) return a.d - stop;
  }
}
