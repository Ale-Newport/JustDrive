import type { Point } from "./network.ts";
import { footfall } from "./district-demand.ts";
import type { Walker } from "./crossing.ts";

// Routes of the people on the pavements. Each route follows the kerb inside
// one sector: a closed walk around a block or a stretch walked there and
// back. The position depends only on the time, so the same person is always
// on the same route and nobody appears or vanishes in the street.
export type Node = {
  x: number;
  z: number;
  // Zero on the walking line, and room available on both sides of it.
  line: number;
  room: number;
  height: number;
};
export const walkLine = 1.55;
const widest = 0.26,
  minimum = 14;

export type Stroll = {
  x: Float32Array;
  z: Float32Array;
  height: Float32Array;
  // Lateral distance that keeps people apart when they meet.
  aside: Float32Array;
  // Distance from the start of the route to each point.
  at: Float32Array;
  length: number;
  closed: boolean;
  seed: number;
  people: number;
  pace: number;
  pause: number;
};
export type Stroller = Walker & {
  id: number;
  style: number;
  // Piece of the route under the feet.
  path: Stroll;
  from: number;
  to: number;
  blend: number;
  child?: boolean;
};

const mix = (a: number) => {
  let t = Math.imul(a ^ (a >>> 15), 2246822507);
  t = Math.imul(t ^ (t >>> 13), 3266489909);
  return (t ^ (t >>> 16)) >>> 0;
};
const part = (seed: number, k: number) =>
  mix((seed + Math.imul(k + 1, 2654435761)) | 0) / 4294967296;

type Cross = { key: number; x: number; z: number; room: number; h: number };
// Collect the walking line of a sector while its grid is being sampled.
export class Trail {
  private links = new Map<number, Cross[]>();
  private points = new Map<number, Cross>();
  constructor(
    private originX: number,
    private originZ: number,
    private size: number,
  ) {}
  // Triangles share their edges, so the pieces join without tolerances.
  triangle(p: Node, q: Node, r: Node) {
    const found: Cross[] = [];
    for (const [a, b] of [
      [p, q],
      [q, r],
      [r, p],
    ])
      if (a.line >= 0 !== b.line >= 0) found.push(this.cross(a, b));
    if (found.length !== 2) return;
    const [a, b] = found;
    if (a.room < 0 || b.room < 0) return;
    this.join(a, b);
    this.join(b, a);
  }
  private vertex(p: Node) {
    return (
      Math.round(p.x - this.originX) * (this.size + 2) +
      Math.round(p.z - this.originZ)
    );
  }
  private cross(p: Node, q: Node) {
    const [a, b] = this.vertex(p) < this.vertex(q) ? [p, q] : [q, p];
    const key =
      this.vertex(a) * 4 +
      (a.x === b.x ? 0 : a.z === b.z ? 1 : a.z < b.z ? 2 : 3);
    let c = this.points.get(key);
    if (!c) {
      const t = a.line / (a.line - b.line),
        of = (u: number, v: number) => u + (v - u) * t;
      c = {
        key,
        x: of(a.x, b.x),
        z: of(a.z, b.z),
        room: of(a.room, b.room),
        h: of(a.height, b.height),
      };
      this.points.set(key, c);
    }
    return c;
  }
  private join(a: Cross, b: Cross) {
    const list = this.links.get(a.key);
    if (list) list.push(b);
    else this.links.set(a.key, [b]);
  }
  // Put the pieces in order. Keep clear of posts, trees and bins.
  routes(
    obstacles: readonly (Point & { radius: number })[],
    spacing: number,
    hour?: number,
  ) {
    const used = new Set<number>(),
      res: Stroll[] = [];
    const next = (c: Cross) =>
      this.links.get(c.key)!.find((o) => !used.has(o.key));
    const follow = (first: Cross) => {
      const list = [first];
      used.add(first.key);
      for (let c = next(first); c; c = next(c)) {
        used.add(c.key);
        list.push(c);
      }
      return list;
    };
    const starts = [...this.links.keys()].filter(
      (k) => this.links.get(k)!.length === 1,
    );
    for (const key of [...starts, ...this.links.keys()]) {
      if (used.has(key)) continue;
      const list = follow(this.points.get(key)!);
      const last = list[list.length - 1];
      const closed =
        list.length > 8 &&
        this.links.get(last.key)!.some((o) => o.key === list[0].key);
      const busy =
        hour === undefined ? 0 : footfall(list[list.length >> 1], hour);
      const route = stroll(
        list,
        closed,
        obstacles,
        spacing / (1 + busy * 0.24),
      );
      if (route) res.push(route);
    }
    return res;
  }
}

function stroll(
  list: Cross[],
  closed: boolean,
  obstacles: readonly (Point & { radius: number })[],
  spacing: number,
): Stroll | undefined {
  // Even spacing of one metre, then a short average to round the corners.
  const source = closed ? [...list, list[0]] : list;
  let total = 0;
  for (let k = 1; k < source.length; k++)
    total += Math.hypot(
      source[k].x - source[k - 1].x,
      source[k].z - source[k - 1].z,
    );
  if (total < minimum) return;
  const n = Math.max(8, Math.round(total)),
    count = closed ? n : n + 1;
  let x = new Float32Array(count),
    z = new Float32Array(count);
  const height = new Float32Array(count);
  let aside = new Float32Array(count);
  let k = 1,
    done = 0;
  for (let j = 0; j < count; j++) {
    const s = (j * total) / n;
    for (;;) {
      const a = source[k - 1],
        b = source[k],
        l = Math.hypot(b.x - a.x, b.z - a.z);
      if (done + l >= s || k === source.length - 1) {
        const t = l ? Math.min(1, (s - done) / l) : 0;
        x[j] = a.x + (b.x - a.x) * t;
        z[j] = a.z + (b.z - a.z) * t;
        height[j] = a.h + (b.h - a.h) * t;
        const room = a.room + (b.room - a.room) * t;
        aside[j] = Math.max(0.1, Math.min(widest, 0.1 + 0.8 * room));
        break;
      }
      done += l;
      k++;
    }
  }
  const pick = (j: number) =>
    closed ? (j + count) % count : Math.max(0, Math.min(count - 1, j));
  const soften = (v: Float32Array<ArrayBuffer>) => {
    const res = new Float32Array(count);
    for (let j = 0; j < count; j++) {
      // The ends of an open route stay where they are.
      const r = closed ? 3 : Math.min(3, j, count - 1 - j);
      let sum = 0;
      for (let d = -r; d <= r; d++) sum += v[pick(j + d)];
      res[j] = sum / (2 * r + 1);
    }
    return res;
  };
  const near = obstacles.filter((o) => {
    for (let j = 0; j < count; j += 3)
      if (Math.abs(x[j] - o.x) < 3 && Math.abs(z[j] - o.z) < 3) return true;
    return false;
  });
  x = soften(x);
  z = soften(z);
  aside = soften(aside);
  if (near.length)
    for (let pass = 0; pass < 2; pass++) {
      for (const o of near) {
        const clear = o.radius + 0.62;
        for (let j = 0; j < count; j++) {
          const dx = x[j] - o.x,
            dz = z[j] - o.z,
            d = Math.hypot(dx, dz);
          if (d >= clear || d < 1e-4) continue;
          x[j] = o.x + (dx * clear) / d;
          z[j] = o.z + (dz * clear) / d;
        }
      }
      if (!pass) {
        x = soften(x);
        z = soften(z);
      }
    }
  const at = new Float32Array(count + (closed ? 1 : 0));
  for (let j = 1; j < at.length; j++) {
    const a = j - 1,
      b = pick(j);
    at[j] = at[a] + Math.hypot(x[b] - x[a], z[b] - z[a]);
  }
  const length = at[at.length - 1];
  const seed = mix(
    Math.round(list[0].x * 16) * 73856093 + Math.round(list[0].z * 16),
  );
  const pace = 1.08 + 0.34 * part(seed, 0),
    pause = 5 + 9 * part(seed, 1);
  // Everyone on a route has the same pace, so nobody catches the next one.
  const cycle = closed ? length / pace : 2 * (length / pace + pause);
  const most = Math.floor(cycle / (closed ? 5 : pause + 4));
  const wanted = length / spacing,
    people = Math.min(
      most,
      Math.floor(wanted) + (part(seed, 2) < wanted % 1 ? 1 : 0),
    );
  if (!people) return;
  return { x, z, height, aside, at, length, closed, seed, people, pace, pause };
}

// Point of the route and direction of travel, to the right of the line.
function place(r: Stroll, s: number, side: number) {
  const n = r.x.length;
  let lo = 0,
    hi = r.at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (r.at[mid] <= s) lo = mid;
    else hi = mid;
  }
  const a = lo,
    b = hi % n,
    l = r.at[hi] - r.at[lo],
    t = l ? Math.max(0, Math.min(1, (s - r.at[lo]) / l)) : 0;
  // Blend the direction of the neighbouring pieces.
  const wrap = (j: number) =>
    r.closed ? (j + n) % n : Math.max(0, Math.min(n - 1, j));
  const p = wrap(a - 2),
    p1 = wrap(a - 1),
    q1 = wrap(b + 1),
    q = wrap(b + 2);
  const dx = (r.x[q1] - r.x[p]) * (1 - t) + (r.x[q] - r.x[p1]) * t,
    dz = (r.z[q1] - r.z[p]) * (1 - t) + (r.z[q] - r.z[p1]) * t,
    d = Math.hypot(dx, dz) || 1;
  // The line of the kerb is shorter around a corner: walk closer to it.
  const step = r.length / (r.at.length - 1),
    aside = r.aside[a] + (r.aside[b] - r.aside[a]) * t,
    off = side * aside * Math.max(0.45, Math.min(1, (d / step / 4 - 0.7) * 4));
  return {
    x: r.x[a] + (r.x[b] - r.x[a]) * t - (off * dz) / d,
    z: r.z[a] + (r.z[b] - r.z[a]) * t + (off * dx) / d,
    yaw: Math.atan2(dz, dx),
    elevation: r.height[a] + (r.height[b] - r.height[a]) * t,
    path: r,
    from: a,
    to: b,
    blend: t,
  };
}
// Nobody walks like a clock. Each person stops from time to time for a few
// seconds and walks a little faster afterwards, so they reach the end of the
// lap at the same moment as if they had not stopped.
const settle = 0.9;
export function rhythm(span: number, room: number, pace: number, seed: number) {
  // Longest stop that does not let the next person catch up.
  const most = Math.min(13, (0.3 * room) / pace - settle, 0.24 * span),
    wanted = 3.5 + 11 * part(seed, 20);
  if (most < 2.5 || part(seed, 21) < 0.28) return;
  const stop = Math.min(most, wanted),
    lost = stop + settle,
    from = 4 + (span - lost - 8) * part(seed, 22);
  if (from < 1 || from + stop + 2 * settle > span - 1) return;
  const fast = span / (span - lost);
  return (t: number): { t: number; pace: number } => {
    const u = t - from;
    if (u <= 0) return { t: t * fast, pace: 1 };
    // Slow down, stand still and start again, without steps in the speed.
    const down = Math.min(u, settle),
      up = Math.max(0, Math.min(settle, u - settle - stop)),
      rest = Math.max(0, u - 2 * settle - stop);
    const walked =
      down - down ** 2 / (2 * settle) + up ** 2 / (2 * settle) + rest;
    return {
      t: (from + walked) * fast,
      pace: u < settle + stop ? 1 - down / settle : up / settle,
    };
  };
}
const actions = ["phone", "phone", "look", "look", "phone"] as const;
const ease = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const mod = (a: number, b: number) => ((a % b) + b) % b;
const turning = 1.6;

// Metres along the path between two people who walk in line.
const inLine = 0.95;
// With some metres behind, the place of whoever follows this person.
export function strollerAt(
  r: Stroll,
  k: number,
  time: number,
  behind = 0,
): Stroller {
  const id = mix(r.seed + k * 7919),
    style = id % 4096;
  const share = (k + 0.35 * part(r.seed, 10 + k)) / r.people;
  const action = accompanied(r, k) ? "chat" : actions[id % actions.length],
    room = r.length / r.people;
  if (r.closed) {
    const dir = part(r.seed, 3) < 0.5 ? 1 : -1,
      period = r.length / r.pace,
      laps = Math.max(1, Math.round(period / 80)),
      span = period / laps,
      at = mod(time / period + share, 1) * period,
      lap = Math.min(laps - 1, Math.floor(at / span)),
      own = rhythm(span, room, r.pace, id + lap),
      now = own?.(at - lap * span),
      s = Math.min(
        r.length,
        (lap * span + (now?.t ?? at - lap * span)) * r.pace,
      );
    const here = behind ? mod(s - behind, r.length) : s;
    const p = place(r, dir > 0 ? here : r.length - here, side(r, k, dir));
    return {
      id,
      style,
      ...p,
      yaw: p.yaw + (dir > 0 ? 0 : Math.PI),
      walking: true,
      progress: 1,
      pace: now?.pace ?? 1,
      action,
      distanceWalked: s + Math.floor(time / period + share) * r.length - behind,
    };
  }
  const leg = r.length / r.pace,
    period = 2 * (leg + r.pause);
  let t = mod(time / period + share, 1) * period;
  const back = t >= leg + r.pause;
  if (back) t -= leg + r.pause;
  const walking = t < leg,
    now = walking
      ? rhythm(leg, 2 * room, r.pace, id + (back ? 1 : 0))?.(t)
      : undefined,
    // Two people share the path: each one leaves room at one of its ends.
    length = r.length - (accompanied(r, k) ? inLine : 0),
    s =
      (walking ? Math.min(r.length, (now?.t ?? t) * r.pace) : r.length) *
      (length / r.length);
  // Turn round during the pause and change to the other side of the line.
  const turn = walking ? 0 : ease((t - leg - (r.pause - turning)) / turning),
    dir = back ? -1 : 1;
  const p = place(
    r,
    (back ? r.length - s : r.length - length + s) - behind,
    dir * (1 - 2 * turn),
  );
  return {
    id,
    style,
    ...p,
    yaw: p.yaw + (back ? Math.PI : 0) + Math.PI * turn,
    walking,
    progress: 1,
    pace: walking ? (now?.pace ?? 1) : 1,
    action,
    distanceWalked: s,
    leg: { length, distance: s, turn: 0 },
  };
}
const side = (r: Stroll, k: number, dir: number) =>
  accompanied(r, k) && r.closed
    ? dir
    : dir * (0.35 + 0.65 * part(r.seed, 60 + k));
// Some people do not walk alone.
export const accompanied = (r: Stroll, k: number) =>
  part(r.seed, 30 + k) < (r.length / r.people > 9 ? 0.3 : 0);
// The one who goes with them: beside on a wide pavement where nobody comes
// the other way, one step apart on the rest. Some are children. They are
// apart in metres, not in seconds: when they stop they do not meet.
export function companionOf(
  r: Stroll,
  k: number,
  time: number,
  leader?: Stroller,
): Stroller | undefined {
  if (!accompanied(r, k)) return;
  const id = mix(r.seed + k * 7919 + 5501),
    child = part(r.seed, 90 + k) < 0.3;
  const asideOf = (p: Stroller) =>
    r.aside[p.from] + (r.aside[p.to] - r.aside[p.from]) * p.blend;
  let behind = inLine;
  if (r.closed) {
    // Where there is no room to walk side by side, one goes after the other.
    const across = 2 * asideOf(leader ?? strollerAt(r, k, time));
    behind = Math.max(
      child ? 0.2 : 0.55,
      Math.sqrt(Math.max(0, (child ? 0.68 : 0.8) ** 2 - across ** 2)),
    );
  }
  const first = strollerAt(r, k, time, behind);
  if (r.closed) {
    const aside = asideOf(first);
    // Across the walking line, where the leader is not.
    const c = Math.cos(first.yaw),
      s = Math.sin(first.yaw),
      off = -2 * aside;
    first.x -= off * s;
    first.z += off * c;
  }
  return { ...first, id, style: id % 4096, action: "chat", child };
}
// Quick test before looking for each person of a route.
export function routeNear(r: Stroll, p: Point, reach: number) {
  for (let j = 0; j < r.x.length; j += 8)
    if (
      Math.abs(r.x[j] - p.x) < reach + 9 &&
      Math.abs(r.z[j] - p.z) < reach + 9
    )
      return true;
  return false;
}
