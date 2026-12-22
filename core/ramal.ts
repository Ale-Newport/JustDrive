import plan from "./ramal.json";
import type { Network, Point } from "./network.ts";
import type { Volume } from "./tunnel.ts";
import { coverage } from "./paint-area.ts";
import { indexPaint, type Mark } from "./markings.ts";

export const start = 11711.5,
  portal = 11806,
  end = 12236.9;
export const nose = 11935,
  divider = 11826;
function ease(z: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (z - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function blend(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function interpolate(p: number[][], z: number) {
  let lo = 0,
    hi = p.length - 1;
  while (hi - lo > 1) {
    const j = (lo + hi) >> 1;
    if (z < p[j][0]) hi = j;
    else lo = j;
  }
  const [a, x, m] = p[lo],
    [b, y, n] = p[hi];
  if (z < a) return x + (z - a) * m;
  if (z > b) return y + (z - b) * n;
  const t = (z - a) / (b - a);
  return (
    blend(x, y, t * t * (3 - 2 * t)) +
    (b - a) * t * (1 - t) * ((1 - t) * m - t * n)
  );
}
export const outer = (z: number) => interpolate(plan.outer, z);
export const median = (z: number) =>
  interpolate(plan.median, Math.max(portal - 2, z));
export function right(z: number) {
  const m = interpolate(plan.right, z);
  return blend(m, blend(outer(z), median(z), 0.25), ease(z, 11939, 11962));
}
export function inner(z: number) {
  return Math.min(
    right(z),
    blend(interpolate(plan.inner, z), right(z), ease(z, 11926, nose)),
  );
}
// A lane is added on the outside. The previous slow lane continues next
// to it, despite both OSM axes ending at the same topological vertex.
export function laneX(z: number, through = false) {
  if (through) return blend(right(z), median(z), 1 / 6);
  const x = blend(outer(z), inner(z), 0.5);
  return blend(46383.2 - (z - start) * 0.05882, x, ease(z, start, 11730));
}
export function motorwayPose(z: number, through = false) {
  return {
    x: laneX(z, through),
    z,
    yaw: Math.atan2(0.2, laneX(z + 0.1, through) - laneX(z - 0.1, through)),
  };
}
export const gate = (z: number) => z >= 11837 && z <= 11848;
export function railX(z: number, sign: number, ramp: boolean) {
  if (z < divider && ramp && sign > 0) return inner(z) + 0.98;
  if (z < divider && !ramp && sign < 0) return right(z) - 1.55;
  const width = Math.hypot(1, 5 * (outer(z + 0.1) - outer(z - 0.1)));
  return sign > 0
    ? median(z) + 0.88 * width
    : outer(z) - width * blend(0.97, 2.54, ease(z, 11810, 11882));
}
const strokes: Mark[] = [];
function line(f: (z: number) => number, a: number, b: number, width: number) {
  for (let z = a; z < b; z += 1) {
    const v = Math.min(z + 1, b);
    strokes.push({ a: [f(z), z], b: [f(v), v], width });
  }
}
line(outer, start, end, 0.2);
line(inner, start, nose, 0.2);
line(median, portal, end, 0.2);
line(right, portal, 11962, 0.21);
for (const [j, list] of plan.dashes.entries()) {
  const f = (z: number) => blend(right(z), median(z), j / 3);
  for (const [a, b] of list) line(f, a, Math.min(b, end), 0.15);
  // Interpolate the rhythm only in the shadow of the two decks.
  for (const a of [11969, 11987]) line(f, a + j * 0.42, a + j * 0.42 + 6, 0.15);
}
for (const z of plan.chevrons) {
  const mid = (right(z) + inner(z)) * 0.5,
    t = z + 0.95 * (right(z) - inner(z)) * 0.5;
  for (const f of [right, inner])
    strokes.push({ a: [mid, z], b: [f(t), t], width: 0.92 });
}
export const rampMarks = strokes;
export const rampPaint = indexPaint(strokes);
export const rampArea = coverage(strokes);

// Longitudinal shelter follows the skew of the two carriageways overhead.
// The pavement dries partially under each slab, not on the road above it.
export function shelter(x: number, z: number) {
  const offset = z - 11982.4 - (x - 46373) * 0.366;
  const distance = Math.abs(Math.abs(offset) - 5.35);
  return 1 - 0.64 * (1 - ease(distance, 1.9, 5.5));
}

// The opposing carriageway is projected onto its own OSM line.
export function opposite(z: number) {
  const m = z < 11968 ? 11.3 / 161.4 : 6 / 53.1;
  return 46391.6 - (z - 11968) * m;
}
export const eastWall = (z: number) =>
  opposite(z) + 7.88 + Math.max(0, 11968 - z) * 0.12;
type Branch = "entry" | "through" | "four";
type Section = { branch: Branch; edge: number; a: number; b: number };
export class Ramp {
  byEdge = new Map<number, Section>();
  private profile: number[][] = [];
  inbound = 0;
  outbound = 0;
  readonly north = new Set<number>();
  readonly bridges = new Set<number>();
  constructor(net: Network) {
    const near = net.near(46365, 11980, 320);
    const paths: [number, Branch, number[]][] = [
      [158806400, "entry", [start, 11806.7]],
      [763979019, "entry", [11806.7, 11842.8, 11879.9, 11921.9, 11957.4]],
      [700496096, "through", [portal, 11896.1, 11918.4, 11957.4]],
      [
        203236854,
        "four",
        [11957.4, 11994.3, 12048.1, 12075.5, 12122.3, 12164.9, 12200.5, end],
      ],
    ];
    for (const edge of near) {
      const id = net.way(edge)[0];
      const { a, b } = net.segment(edge);
      if (id === 158806400 && a.z === 11699.7 && b.z === start)
        this.inbound = edge;
      if (id === 203236854 && a.z === end && b.z === 12284.6)
        this.outbound = edge;
      if (
        (id === 178175784 && a.x === 46348.9 && b.x === 46411.4) ||
        (id === 178175794 && a.x === 46414.2 && b.x === 46350.5)
      )
        this.bridges.add(edge);
      if (
        (id === 700494190 && a.z === 12021.1 && b.z === 11968) ||
        (a.z === 11968 && (id === 700494186 || id === 700494185))
      )
        this.north.add(edge);
      for (const [way, branch, z] of paths) {
        if (
          id !== way ||
          z.indexOf(a.z) === -1 ||
          z[z.indexOf(a.z) + 1] !== b.z
        )
          continue;
        this.byEdge.set(edge, { branch, edge, a: a.z, b: b.z });
      }
    }
    if (
      this.byEdge.size !== 15 ||
      this.bridges.size !== 2 ||
      this.north.size !== 3 ||
      !net.gc23.byEdge.size
    ) {
      this.byEdge.clear();
      this.bridges.clear();
      this.north.clear();
      this.inbound = this.outbound = 0;
    }
  }
  position(net: Network, s: Section, t: number, through: boolean) {
    const stay = s.branch === "through" || (through && s.branch === "four");
    const z = blend(s.a, s.b, t);
    if (s.b !== end || !this.outbound || z < 12204)
      return motorwayPose(z, stay);
    // The following road is expressed at right angles to its chord.
    // Reparametrise the last stations to meet both of its lane centres.
    const dest = net.point(this.outbound, 0, true, stay);
    const u = ease(z, 12204, end);
    const q = z + (dest.z - end) * u;
    const goal = motorwayPose(q, stay);
    return {
      x: goal.x + (dest.x - laneX(dest.z, stay)) * u,
      z: q,
      yaw: blend(goal.yaw, dest.yaw, u),
    };
  }
  prepare(net: Network) {
    if (!this.byEdge.size) return;
    // Sample away from the raised MDT hump under Cronista Martín Moreno.
    // The gap is bridged with a single cubic, including the transverse grade.
    this.profile = [
      [start, net.height(46383.2, start), -0.041],
      [11745, net.height(46381.3, 11745), -0.008],
      [11775, net.height(46379.5, 11775), 0.017],
      [portal, net.height(46388.4, portal), 0.048],
      ...[11840, 11885, 11938, 12017, 12062, 12107, 12153, 12200].map((z) => {
        const x = (right(z) + median(z)) / 2;
        const h = (v: number) => net.height((right(v) + median(v)) / 2, v);
        return [z, net.height(x, z), (h(z + 6) - h(z - 6)) / 12];
      }),
      [end, net.height(46266.8, end), 0.087],
    ];
  }
  height(x: number, z: number) {
    if (!this.profile.length) return 0;
    // Keep the low road below both upper slabs, allowing for the
    // modelled 85 cm ribs and the transverse grade of the decks.
    const base =
      interpolate(this.profile, z) -
      0.57 * ease(z, 11939, 11980) * (1 - ease(z, 11992, 12023));
    if (z < portal || z > end) return base;
    const axis = (v: number) => (right(v) + median(v)) / 2;
    const m = axis(z + 0.5) - axis(z - 0.5);
    const g =
      interpolate(this.profile, z + 0.5) - interpolate(this.profile, z - 0.5);
    // Grade is along the curved road, not north/south. Add an inferred
    // superelevation of up to 2.2% towards the inside of the bend.
    const bank = 0.022 * ease(z, 11975, 12110);
    const cross =
      ((m * g) / (1 + m * m) + bank / Math.hypot(1, m)) *
      ease(z, portal, 11835) *
      (1 - ease(z, 12204, end));
    return base + (x - axis(z)) * cross;
  }
  approach(edge: number) {
    return !!edge && (edge === this.inbound || edge === this.outbound);
  }
  // An axle may still be on the measured section after the vehicle's
  // centre has moved onto an ordinary OSM edge. Extend the same surface
  // across both joins, then fade into the terrain beyond the wheelbase.
  adjacent(p: Point, h: number, edge: number) {
    const w =
      edge === this.inbound
        ? ease(p.z, start - 8.5, start - 4.1)
        : 1 - ease(p.z, end + 5, end + 22);
    return w ? blend(h, this.height(p.x, p.z), w) : h;
  }
  northHeight(p: Point, h: number) {
    const w = ease(p.z, 11937, 11962) * (1 - ease(p.z, 12003, 12021.1));
    return blend(h, this.height(p.x, p.z) + 0.48, w);
  }
  at(z: number, through = false) {
    for (const s of this.byEdge.values()) {
      if (
        z < s.a ||
        z > s.b ||
        (s.branch !== "four" && through !== (s.branch === "through"))
      )
        continue;
      return { edge: s.edge, t: (z - s.a) / (s.b - s.a) };
    }
  }
  tracking(p: Point, prev: number, r: number) {
    if (
      !this.byEdge.size ||
      p.z < start ||
      p.z > end ||
      p.x < 46250 ||
      p.x > 46401
    )
      return;
    const branch = this.byEdge.get(Math.abs(prev))?.branch;
    if (!branch && !(p.z >= portal && p.z < portal + 8 && prev > 0)) return;
    const through = branch === "through" || (!branch && p.z >= portal);
    if (p.z < portal && through) return;
    if (p.x < railX(p.z, -1, !through) - 1 || p.x > railX(p.z, 1, !through) + 1)
      return;
    const pos = this.at(p.z, through);
    if (pos) {
      const d = Math.abs(p.x - laneX(p.z, through));
      if (d <= r) return { ...pos, d };
    }
  }
  cuts(lo: number, hi: number) {
    const result: Volume[] = [];
    if (!this.byEdge.size) return result;
    function cut(
      a: number,
      b: number,
      left: (z: number) => number,
      right: (z: number) => number,
    ) {
      for (let u = a; u < b; u += 10) {
        const v = Math.min(u + 10, b);
        if (v < lo || u > hi) continue;
        const l = left(u),
          r = right(u),
          dl = (left(v) - l) / (v - u),
          dr = (right(v) - r) / (v - u);
        result.push({
          minX: Math.min(l, left(v)) - 1,
          maxX: Math.max(r, right(v)) + 1,
          minZ: u,
          maxZ: v,
          planes: [
            (p) => p[2] - u,
            (p) => v - p[2],
            (p) => p[0] - l - dl * (p[2] - u),
            (p) => r + dr * (p[2] - u) - p[0],
          ],
        });
      }
    }
    cut(
      start,
      portal,
      (z) => railX(z, -1, true),
      (z) => railX(z, 1, true),
    );
    cut(
      portal,
      end,
      (z) => railX(z, -1, true),
      (z) => railX(z, 1, false),
    );
    cut(11939, 12021.1, (z) => railX(z, 1, false) - 0.2, eastWall);
    return result;
  }
}

// Long roof centroids provide parking poses, not measured vehicle dimensions.
export const coaches = plan.depot.roofs.map(([x, z]) => ({
  x,
  z,
  yaw: Math.atan(0.1),
  length: 12.4,
  width: 2.46,
}));
