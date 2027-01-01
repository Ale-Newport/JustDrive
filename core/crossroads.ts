import {
  angle,
  clamp,
  distance,
  width,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";
import { hullDistance } from "./contact.ts";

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
// Drivers take the long curves of a slip road faster than a street corner.
export const turnSpeed = (radius: number, wet: boolean, fast = false) =>
  Math.sqrt((wet ? 1.7 : 2.4) * (fast ? 1.5 : 1) * radius);
export const fastRoad = (kind: number) => kind < 2 || kind === 9 || kind === 10;
// Two cars that end up in the same lane, side by side.
const joining = (a: Approach, b: Approach) =>
  a.out === b.out && Math.cos(b.car.yaw - a.car.yaw) > 0.3;
// Metres to brake behind a moving car that is ahead in that lane.
const behindOf = (a: Approach, b: Approach) =>
  a.d - b.d - 5.4 + (b.v * b.v) / 8;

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
// Pairs of places of two movements where the cars would touch.
type Conflict = { hits?: Uint8Array; rows: number; columns: number };
const memory = new WeakMap<Network, Map<string, Conflict>>();
// Physical arms of the node, whatever the permitted direction.
export function armCount(net: Network, node: number) {
  return net.armCount(node);
}
// Order of preference of an approach. Signs mapped a few metres before the
// junction count for it. Otherwise the class of the road decides.
export function rank(net: Network, i: number) {
  let e = i,
    back = 0;
  for (let n = 0; n < 8 && back < 18; n++) {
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
// Outline of a large car with a hand of air on each side.
const body = { length: 4.9, width: 1.95 };
const touch = (a: Pose, b: Pose) => {
  const d = distance(a, b);
  return d < 5.3 && (d < 1.95 || hullDistance(a, body, b, body) === 0);
};
const pace = 0.8;
function conflict(net: Network, a: Approach, b: Approach) {
  let conflicts = memory.get(net);
  if (!conflicts) memory.set(net, (conflicts = new Map()));
  const key = [a.into, a.out, b.into, b.out].join();
  let res = conflicts.get(key);
  if (!res) {
    const p = turnBetween(net, a.into, a.out),
      q = turnBetween(net, b.into, b.out),
      rows = Math.floor(p.length / pace) + 1,
      columns = Math.floor(q.length / pace) + 1,
      hits = new Uint8Array(rows * columns),
      other = Array.from({ length: columns }, (_, u) => q.at(u * pace));
    let any = false;
    for (let k = 0; k < rows; k++) {
      const place = p.at(k * pace);
      for (let u = 0; u < columns; u++)
        if (touch(place, other[u])) {
          hits[k * columns + u] = 1;
          any = true;
        }
    }
    conflicts.set(key, (res = { hits: any ? hits : undefined, rows, columns }));
  }
  return res;
}
const crosses = (net: Network, a: Approach, b: Approach) =>
  a.out === b.out || !!conflict(net, a, b).hits;
// Metres along the turn, negative before it begins.
const progress = (net: Network, a: Approach) => {
  const path = turnBetween(net, a.into, a.out);
  return (
    ((path.before - a.d) * path.length) /
    Math.max(0.1, path.before + path.after)
  );
};
// Metres that two cars inside the junction still have before the first place
// where one of them would touch the other.
function meeting(net: Network, a: Approach, b: Approach) {
  const { hits, rows, columns } = conflict(net, a, b);
  if (!hits) return;
  const s = progress(net, a) / pace,
    u = progress(net, b) / pace,
    first = Math.max(0, Math.floor(s)),
    second = Math.max(0, Math.floor(u));
  let mine = Infinity,
    yours = Infinity;
  for (let k = first; k < rows; k++)
    for (let n = second; n < columns; n++)
      if (hits[k * columns + n]) {
        mine = Math.min(mine, k - s);
        yours = Math.min(yours, n - u);
      }
  if (mine === Infinity) return;
  return [Math.max(0, mine * pace), Math.max(0, yours * pace)];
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
// Metres that a car inside the junction can go when another one is inside too
// and gets first to the place where they meet.
function blocked(net: Network, a: Approach, b: Approach) {
  const at = meeting(net, a, b);
  if (!at) return;
  const [mine, yours] = at;
  if (mine < 0.3) return;
  if (yours > 0.3) {
    // Stopped short of the place, so it leaves the way open.
    if (b.v < 0.4) return;
    const ta = mine / Math.max(a.v, 1.5),
      tb = yours / Math.max(b.v, 1.5);
    if (ta < tb - 0.01 || (ta < tb + 0.01 && a.id < b.id)) return;
  }
  return mine - 0.5;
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
  // Two equal lanes that become one: whoever is ahead goes first.
  if (a.out === b.out && Math.abs(between) <= 0.35)
    return a.d > b.d + 0.01 || (a.d > b.d - 0.01 && a.id > b.id);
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
  for (const m of net.arrivals(node)) {
    if (m === i || Math.abs(angle(net.segment(m).yaw - yaw)) > 1.1) continue;
    let last = 0;
    for (let s = 0; s < 55; s++) {
      const p = behind(net, i, s);
      if (!p) break;
      let near = Infinity;
      for (let e = m, n = 0; e && n < 4; n++) {
        const t = net.project(p, e).t;
        near = Math.min(near, distance(p, net.point(e, t, true)));
        e = before(net, e);
      }
      if (near <= 2.35) last = s + 1;
      // Lanes of different roads can end some metres apart at the node.
      else if (s > 10) break;
    }
    if (last) merge = Math.max(merge, last + 2.7);
  }
  // The lane that leaves almost alongside, in the opposite direction.
  for (const j of leaving(net, i)) {
    let last = 0;
    for (let s = 0; s < 40; s++) {
      const p = behind(net, i, s);
      if (!p) break;
      const { t } = net.project(p, j);
      if (distance(p, net.point(j, t, true)) <= 2.35) last = s + 1;
      else if (s > 10) break;
    }
    if (last > 5) merge = Math.max(merge, last + 2.7);
  }
  const line = Math.max(clamp(half, 1.6, 9) + 3.2, merge);
  cache.set(i, line);
  return line;
}
// Links that a car may take from the node, back past the ones that wait at it.
function leaving(net: Network, i: number) {
  const res: number[] = [],
    { yaw } = net.segment(i);
  for (
    let j = net.head[net.to(i)];
    j;
    j = net.next[Math.abs(j) * 2 + Number(j < 0)]
  )
    if (
      j !== -i &&
      Math.abs(angle(net.segment(j).yaw - yaw - Math.PI)) < 1.1 &&
      net.way(j)[3] !== 8
    )
      res.push(j);
  return res;
}
// The only link that leads to this one, if there is no junction between.
function before(net: Network, i: number) {
  let only = 0;
  for (const j of net.arrivals(net.from(i))) {
    if (j === -i) continue;
    if (only) return 0;
    only = j;
  }
  return only;
}
function behind(net: Network, i: number, s: number) {
  for (let e = i, n = 0; e && n < 12; n++) {
    if (s <= net.len(e)) return net.point(e, 1 - s / net.len(e), true);
    s -= net.len(e);
    e = before(net, e);
  }
}
// A one-way feeder can be shorter than a stopping distance. Check it
// before turning off the previous road. Only a simple two-into-one merge
// with no signal or roundabout may use the ordinary junction rules here.
// The surveyed junctions with reserved paths keep their own priorities.
export function districtMergeGap(
  net: Network,
  approaches: Map<number, Approach[]>,
  car: Pose,
  into: number,
  reserve = 0,
) {
  const node = net.to(into),
    all = approaches.get(node);
  if (
    !all ||
    all.length < 2 ||
    armCount(net, node) !== 3 ||
    net.controls.has(node) ||
    net.way(into)[9] ||
    !net.way(into)[4]
  )
    return;
  const mine = all.find((a) => a.car === car && a.into === into && a.d >= 0);
  if (!mine || !net.way(mine.out)[4] || net.way(mine.out)[9]) return;
  const arrivals = net.arrivals(node);
  if (arrivals.length !== 2) return;
  const other = arrivals[0] === into ? arrivals[1] : arrivals[0];
  if (!net.way(other)[4] || net.way(other)[9]) return;
  if (!all.some((a) => a.into === other && a.out === mine.out)) return;
  const feeding =
    net.way(other)[0] === net.way(mine.out)[0] &&
    net.way(into)[0] !== net.way(mine.out)[0];
  const gap = crossroadsGap(net, mine, all, feeding ? reserve : 0);
  // A turning feeder can begin to point along the receiving lane before
  // its nose is clear of the main road. Do not trade the yield line for
  // a moving gap while a priority car is still reaching that line.
  const stop = setback(net, into),
    room = mine.d - stop;
  if (room >= -1.1 && feeding) {
    for (const b of all) {
      if (
        b.into !== other ||
        b.out !== mine.out ||
        b.v < 0.5 ||
        b.d < -3 ||
        !givesWay(net, mine, b)
      )
        continue;
      const arrival = b.d / b.v;
      if (arrival < 3.2 + reserve && arrival + 1.5 >= travel(room, mine.v))
        return Math.min(gap ?? Infinity, room);
    }
  }
  return gap;
}

// At these two left turns the nose swings across a through lane well
// before the node. Hold on the tangent while the priority car approaches,
// including when its last link is shorter than its own body (132447).
// Neither junction is a simple two-to-one merge.
export function districtTurnGap(
  net: Network,
  approaches: Map<number, Approach[]>,
  car: Pose,
  into: number,
  out: number,
  reserve: number,
) {
  const main =
    into === 132463 && out === 132469
      ? 132447
      : into === -24469 && out === 188563
        ? 24468
        : 0;
  if (!main) return;
  const list = approaches.get(net.to(into));
  if (!list || list.length < 2) return;
  const a = list.find((p) => p.car === car && p.into === into && p.out === out);
  if (!a) return;
  const stop = turnBetween(net, into, out).before + 0.65;
  const room = a.d - stop;
  // Do not stop a driver who has already committed to the bend.
  if (room < (a.v * a.v) / 9 - 0.55) return;
  const enter = travel(room, a.v);
  const clear = travel(a.d + 5, Math.min(5.5, a.v)) + reserve;
  for (const b of list) {
    if (b.into !== main || b.car === car || b.d < -6) continue;
    // Leave room for a waiting driver to start. A distant stationary
    // queue must not block the turn indefinitely.
    const arrival = b.d / Math.max(2.4, b.v);
    if (arrival < clear && (b.d < 9 || arrival + 1.6 >= enter)) return room;
  }
}

// Seconds to travel some metres while speeding up.
const travel = (metres: number, v: number, a = 1.8) =>
  (Math.sqrt(v * v + 2 * a * Math.max(0, metres)) - v) / a;
// Metres that `a` can still travel before the line of the junction, or
// nothing if the way is clear.
export function crossroadsGap(
  net: Network,
  a: Approach,
  others: Approach[],
  mergeReserve = 0,
) {
  const stop = setback(net, a.into);
  // It is already inside and has to finish. Two cars that join the same lane
  // at once go in through it one behind the other.
  if (a.d < stop - 1.1) {
    let room: number | undefined;
    for (const b of others) {
      if (b.car === a.car || b.into === a.into) continue;
      let s: number | undefined;
      if (joining(a, b)) {
        const first =
          b.d < a.d - 0.01 || (Math.abs(b.d - a.d) <= 0.01 && b.id < a.id);
        if (first && b.d >= 0 && b.d < setback(net, b.into) - 1.1)
          s = behindOf(a, b);
      } else if (a.held < 6) s = blocked(net, a, b);
      if (s !== undefined) room = Math.min(room ?? Infinity, s);
    }
    return room;
  }
  const enter = travel(a.d - stop, a.v),
    clear = travel(a.d + 9, Math.min(a.v, 9));
  let room = Infinity;
  for (const b of others) {
    if (b.car === a.car || b.into === a.into) {
      // Do not stop on top of the junction behind a queue.
      if (b.car !== a.car && b.out === a.out && b.d < 0 && b.d > -10 && b.v < 1)
        return Math.min(room, a.d - stop);
      continue;
    }
    if (b.d < 0 && b.out === a.out && b.d > -10 && b.v < 1)
      return Math.min(room, a.d - stop);
    if (!crosses(net, a, b)) continue;
    if (b.d < setback(net, b.into) - 1.1) {
      // It is joining the same lane ahead. Fall in behind it from afar.
      if (joining(a, b) && b.d >= 0 && b.d < a.d && b.v > 0.4) {
        room = Math.min(room, behindOf(a, b));
        continue;
      }
      // The other car is crossing. Let its tail out.
      if (a.d - stop < Math.max(14, (a.v * a.v) / 6) && b.d > 0 && b.v > 0.4)
        return Math.min(room, a.d - stop);
      if (a.d - stop < 14 && b.d > -9 && occupies(net, a, b))
        return Math.min(room, a.d - stop);
      continue;
    }
    if (!givesWay(net, a, b)) {
      // Nobody has preference, as when both go into the same narrow arm: the
      // first to arrive goes on.
      if (a.held < 6 && !joining(a, b) && !givesWay(net, b, a))
        room = Math.min(room, blocked(net, a, b) ?? Infinity);
      continue;
    }
    const joins = joining(a, b) && b.v > 0.4;
    if (joins && b.d < a.d) {
      room = Math.min(room, behindOf(a, b));
      continue;
    }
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
    const arrival = b.d / Math.max(b.v, 2.4),
      // The faster one behind also needs time to slow down.
      closing = joins ? Math.max(0, b.v - Math.max(a.v, 6)) : 0,
      margin =
        1.2 +
        closing ** 2 / (4.4 * Math.max(b.v, 2.4)) +
        (b.out === a.out && !idle ? mergeReserve : 0);
    if (arrival < clear + margin && arrival > enter - 5)
      return Math.min(room, a.d - stop);
  }
  return room < Infinity ? room : undefined;
}
