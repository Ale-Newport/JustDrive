import type { Network, Point, Pose } from "./network.ts";
import { diegoPoint, diegoFrame } from "./diego.ts";
import { paradaTrim, paradaSpan, paradaLane, paradaEnd } from "./parada.ts";
import { miniCentre, type Pair } from "./mini.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { at } from "./light-frame.ts";
type Curve = Pair[][];
type Arm = "S" | "N" | "W" | "E";
const src: Record<number, Arm> = {
  56593: "S",
  [-56594]: "N",
  56700: "W",
  [-188671]: "E",
};
export const miniEntry = (i: number) => src[i];
const south: Pair = [paradaEnd, 3.98],
  southOut: Pair = [paradaEnd, -2.16];
const north: Pair = [148.502, -1.34],
  northOut: Pair = [148.502, 3.79];
const west: Pair = [128.41, -11],
  east: Pair = [124.09, 13.07],
  eastOut: Pair = [119.61, 11.91];
// One clockwise decrease in screen angle is counterclockwise in plan.
// Each shared arc is tangent to both the entering and leaving cubics.
function arc(a: number, b: number, r = 5.52) {
  const out: Curve = [];
  const steps = Math.ceil((a - b) / 50);
  const step = ((b - a) * Math.PI) / 180 / steps;
  const h = (4 / 3) * Math.tan(step / 4);
  const p = (angle: number, t = 0): Pair => [
    miniCentre.u + r * (Math.cos(angle) - t * Math.sin(angle)),
    miniCentre.q + r * (Math.sin(angle) + t * Math.cos(angle)),
  ];
  for (let i = 0; i < steps; i++) {
    const c = (a * Math.PI) / 180 + i * step;
    out.push([p(c), p(c, h), p(c + step, -h), p(c + step)]);
  }
  return out;
}
const circle = (angle: number, along = 0): Pair => {
  const c = (angle * Math.PI) / 180;
  return [
    miniCentre.u + 5.52 * Math.cos(c) + along * Math.sin(c),
    miniCentre.q + 5.52 * Math.sin(c) - along * Math.cos(c),
  ];
};
const enter: Record<Arm, Curve> = {
  S: [[south, [117.5, 4.49], circle(118, -3.14), circle(118)]],
  N: [
    [north, [143.53, -1.57], [139.26, -1.84], [136, -2.44]],
    [[136, -2.44], [133.11, -2.97], circle(-64, -1.95), circle(-64)],
  ],
  W: [[west, [128.41, -7.2], circle(-152, -3.85), circle(-152)]],
  E: [[east, [126.79, 9.85], circle(35, -3.3), circle(35)]],
};

const leave: Record<Exclude<Arm, "W">, Curve> = {
  S: [[circle(-116), circle(-116, 3.3), [117.62, -2.48], southOut]],
  N: [
    [circle(65), circle(65, 2.4), [134.42, 5.37], [137.47, 4.65]],
    [[137.47, 4.65], [140.28, 3.99], [144.22, 3.59], northOut],
  ],
  E: [[circle(180), circle(180, 3.78), [121.38, 8.28], eastOut]],
};
const right: Record<string, Curve> = {
  SE: [
    [south, [116.05, 4.28], [117.36, 4.79], [118.63, 6.12]],
    [[118.63, 6.12], [120.09, 7.65], [120.63, 9.82], eastOut],
  ],
  EN: [
    [east, [128.76, 7.53], [131.24, 5.19], [138.51, 4.38]],
    [[138.51, 4.38], [142, 3.99], [145, 3.63], northOut],
  ],
  WS: [
    [west, [128.41, -5.71], [124.87, -2.99], [120.38, -2.68]],
    [[120.38, -2.68], [118.24, -2.53], [116.23, -2.36], southOut],
  ],
};
const angles: Record<string, [number, number]> = {
  SN: [118, 65],
  NS: [-64, -116],
  NE: [-64, -180],
  ES: [35, -116],
  WE: [-152, -180],
  WN: [-152, -295],
};
const stops: Record<Arm, Pair> = {
  S: [117.97, 4.87],
  N: [137, -2.2],
  E: [126.44, 10.62],
  W: [128.13, -6.7],
};
export type MiniLane = Lane & { mini: string; hold: number; release: number };
export function isMini(lane?: Lane): lane is MiniLane {
  return !!lane && "mini" in lane;
}
const cache = new Map<string, MiniLane>();
export function miniLane(i: number, next: number): MiniLane | undefined {
  const from = src[i],
    to = src[-next];
  if (!from || !to || from === to || to === "W") return;
  const key = from + to;
  const existing = cache.get(key);
  if (existing) return { ...existing };
  const parts = right[key] ?? [
    ...enter[from],
    ...arc(...angles[key]),
    ...leave[to],
  ];
  const curve = path(parts, diegoPoint);
  const L = curve.lengthMetres;
  const pre = from === "S" ? paradaSpan : 0,
    post = to === "S" ? paradaSpan : 0;
  const split = L * (from === "N" ? 0.62 : to === "N" ? 0.35 : 0.5);
  const sample = (s: number): Pose => {
    if (s < 0) return paradaLane(paradaEnd + s, 1);
    if (s > L) return paradaLane(paradaEnd - (s - L), -1);
    const a =
      s < 0.16 && pre ? paradaLane(paradaEnd + s - 0.16, 1) : curve(s - 0.16);
    const b =
      s > L - 0.16 && post
        ? paradaLane(paradaEnd - (s + 0.16 - L), -1)
        : curve(s + 0.16);
    return { ...curve(s), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  const bar = diegoPoint(...stops[from]);
  let hold = 0,
    best = Infinity;
  for (let d = 0; d < L * 0.78; d += 0.05) {
    const p = curve(d);
    const sep = Math.hypot(bar.x - p.x, bar.z - p.z);
    if (sep < best) {
      best = sep;
      hold = d;
    }
  }
  const first = split + pre,
    second = L - split + post;
  const lane: MiniLane = {
    mini: key,
    index: 0,
    hold: pre + hold,
    release: pre + L - (to === "N" ? 10.8 : to === "S" ? 4 : 0),
    edges: [
      {
        edge: i,
        next,
        length: first,
        position: (t) => sample(t * first - pre),
      },
      {
        edge: next,
        next: 0,
        length: second,
        position: (t) => sample(Math.min(L + post, split + t * second)),
      },
    ],
  };
  cache.set(key, lane);
  return { ...lane };
}
const outer = new WeakMap<Network, Map<number, ReturnType<typeof path>>>();
function pair(p: Point): Pair {
  const { u, q } = diegoFrame(p);
  return [u, q];
}
const reverse = (parts: Curve) =>
  parts
    .slice()
    .reverse()
    .map((p) => p.slice().reverse());
function outside(net: Network, i: number) {
  let map = outer.get(net);
  if (!map) outer.set(net, (map = new Map()));
  const found = map.get(i);
  if (found) return found;
  const s = net.segment(Math.abs(i));
  const shift = (d: number, q: number) =>
    pair(at(d, q, { ...s.a, yaw: s.yaw }));
  const n = net.len(i);
  let parts: Curve;
  if (i === 56699)
    parts = [
      [shift(0, 0), shift(6, 0), shift(11, 0), shift(15.52, 0)],
      [shift(15.52, 0), shift(20.7, 0), [128.41, -16.03], west],
    ];
  else if (Math.abs(i) === 56595) {
    const incoming = i < 0,
      d = incoming ? -1.56 : 1.56;
    parts = [
      [
        incoming ? north : northOut,
        incoming ? [153, -1.13] : [153.1, 4.01],
        shift(10, d),
        shift(14, d),
      ],
      [shift(14, d), shift(15, d), shift(17, d), shift(n, d)],
    ];
  } else {
    const incoming = i < 0,
      d = incoming ? -1.56 : 1.56;
    parts = [
      [
        incoming ? east : eastOut,
        incoming ? [120.98, 16.76] : [118.03, 15.15],
        shift(12, d),
        shift(17, d),
      ],
      [shift(17, d), shift(27, d), shift(39, d), shift(n, d)],
    ];
  }
  const curve = path(i < 0 ? reverse(parts) : parts, diegoPoint);
  map.set(i, curve);
  return curve;
}
export function miniPose(net: Network, i: number, t: number) {
  if (i === 56699 || Math.abs(i) === 188672 || Math.abs(i) === 56595) {
    const p = outside(net, i);
    return p(t * p.lengthMetres);
  }
  const route =
    i === 56593 || i === 56594
      ? miniLane(56593, 56594)
      : i === -56594 || i === -56593
        ? miniLane(-56594, -56593)
        : i === 56700
          ? miniLane(56700, -56593)
          : i === 188671
            ? miniLane(56593, 188671)
            : i === -188671
              ? miniLane(-188671, 56594)
              : undefined;
  if (!route) return;
  const edge = route.edges[Number(route.edges[1].edge === i)];
  if (Math.abs(i) === 56593) {
    const len = net.len(i),
      x = (i > 0 ? t : 1 - t) * len;
    const station =
      x <= paradaTrim
        ? (x * paradaSpan) / paradaTrim
        : paradaSpan +
          ((x - paradaTrim) * (edge.length - paradaSpan)) / (len - paradaTrim);
    return edge.position(
      i > 0 ? station / edge.length : 1 - station / edge.length,
    );
  }
  return edge.position(t);
}

type Driver = Pose & { lane?: Lane; t: number };
const centre = diegoPoint(miniCentre.u, miniCentre.q);
const range = (p: Point) => Math.hypot(p.x - centre.x, p.z - centre.z);
export const inMini = (p: Point) => range(p) < 21;
function station(a: Driver, l: MiniLane) {
  return a.t * l.edges[l.index].length + (l.index ? l.edges[0].length : 0);
}
// Commit one vehicle at a time across the very short weave. The head
// of the queue may be on the next edge before its tail clears the ring.
export class MiniPriority {
  private owner?: Driver;
  update(cars: Driver[], player: Pose, buses: Pose[]) {
    const owner = this.owner;
    if (
      owner &&
      cars.includes(owner) &&
      isMini(owner.lane) &&
      station(owner, owner.lane) < owner.lane.release + 2.6
    )
      return;
    this.owner = undefined;
    if (range(player) < 9.3 || buses.some((p) => range(p) < 19)) return;
    let nearest = 7;
    for (const a of cars) {
      if (!isMini(a.lane) || a.lane.index) continue;
      const gap = a.lane.hold - station(a, a.lane);
      if (gap < nearest) {
        nearest = gap;
        this.owner = a;
      }
    }
  }
  gap(a: Driver) {
    const l = a.lane;
    if (!isMini(l)) return;
    if (this.owner === a || l.index) return Infinity;
    return l.hold - station(a, l) - 3.4 + 3.1;
  }
}
