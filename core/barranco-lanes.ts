import { straightGuide } from "./reina-recta.ts";
import { hillGuide, entranceHeading, approachHeading } from "./reina-talud.ts";
import { southGuide, southHeading } from "./reina-sur.ts";
import { trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";
import { gardenWalk } from "./reina.ts";
import type { Network, Point, Pose } from "./network.ts";
import type { Pair } from "./pilar.ts";
import {
  bendGuide,
  reinaGuide,
  beside,
  plazaPoint,
  plazaWalks,
  plazaBar,
} from "./barranco.ts";
import { path, type Lane } from "./ring-lanes.ts";

type Piece = Lane["edges"][number] & { base: number };
type Plaza = Omit<Lane, "edges"> & {
  plaza: true;
  edges: Piece[];
  entry: number;
  exit: number;
  length: number;
  position: (s: number) => Pose;
};
const pieces = new Map<number, Piece>();
let route: Plaza | undefined;
function curve(points: Pair[], a: number, b: number, q = 0) {
  const angles = points.map((_, j) =>
    j === 0
      ? a
      : j === points.length - 1
        ? b
        : Math.atan2(
            points[j + 1][1] - points[j - 1][1],
            points[j + 1][0] - points[j - 1][0],
          ),
  );
  const anchors = points.map(([x, z], j) => beside(x, z, angles[j], 0, q));
  const segments = anchors.slice(1).map((B, j) => {
    const A = anchors[j],
      d = Math.hypot(B[0] - A[0], B[1] - A[1]) / 3;
    return [
      A,
      beside(...A, angles[j], d, 0),
      beside(...B, angles[j + 1], -d, 0),
      B,
    ];
  });
  const trace = path(segments, plazaPoint),
    length = trace.lengthMetres;
  const position = (s: number) => {
    const lo = trace(s - 0.15),
      hi = trace(s + 0.15);
    return {
      ...trace(s),
      yaw:
        s <= 1e-7
          ? a
          : s >= length - 1e-7
            ? b
            : Math.atan2(hi.z - lo.z, hi.x - lo.x),
    };
  };
  return { length, position };
}
function road(
  first: number,
  guide: Pair[],
  a: number,
  b: number,
  spans: number[],
) {
  const total = spans.reduce((sum, n) => sum + n);
  for (const dir of [1, -1]) {
    const { length, position } = curve(guide, a, b, 1.56 * dir);
    let base = 0;
    for (const [j, l] of spans.entries()) {
      const start = base,
        span = (length * l) / total,
        edge = dir * (first + j);
      pieces.set(edge, {
        edge,
        next: edge + 1,
        length: span,
        base,
        position: (t: number) => {
          const p = position(start + (dir > 0 ? t : 1 - t) * span);
          if (dir < 0) p.yaw += Math.PI;
          return p;
        },
      });
      base += span;
    }
  }
}
// The first lane diverges before the OSM turn node to make space for the
// island. The bend remains a through lane for all other journeys.
function build() {
  const west = Math.atan2(-42.7, -73);
  road(
    57013,
    [
      [-263.88, -43.3],
      [-272.68, -49],
      [-280.18, -53.7],
      [-353.18, -96.4],
    ],
    Math.atan2(-5.7, -8.8),
    west,
    [10.485, 8.851, 84.571],
  );
  const turn = Math.atan2(7.5, -4.6);
  road(
    89703,
    [
      [-239.48, -67.5],
      [-254.18, -54.6],
      [-258.48, -50.2],
      [-261.38, -46.9],
      [-263.88, -43.3],
    ],
    Math.atan2(19.4, -18.2),
    turn,
    [19.558, 6.152, 4.393, 4.383],
  );
  road(
    228908,
    [
      [-263.88, -43.3],
      [-265.98, -37.3],
    ],
    turn,
    Math.atan2(6, -2.1),
    [6.357],
  );
  road(
    228909,
    bendGuide,
    Math.atan2(6, -2.1),
    Math.atan2(0.5, 5.9),
    [4.63, 4.6, 4.08, 8.49, 6.11, 6.94, 9.85],
  );
  road(25531, hillGuide, entranceHeading, approachHeading, [
    Math.hypot(11.8, 14.5),
    Math.hypot(33.4, 33),
  ]);
  road(25533, straightGuide, approachHeading, southHeading, [
    Math.hypot(36.2, 35.8),
  ]);
  road(
    25535,
    southGuide,
    southHeading,
    Math.atan2(-15.3, 4.9),
    [16.88, 19.59, 16.07],
  );
  road(
    25538,
    reinaGuide,
    Math.atan2(-15.3, 4.9),
    (Math.atan2(-22.1, 30.1) + Math.atan2(-14.3, 20.8)) / 2,
    [17.42, 19.72, 16.03, 18.04, 37.34],
  );
  const start = pieces.get(228912)!.position(0),
    end = pieces.get(228915)!.position(1);
  const { position, length } = curve(
    [
      [start.x - 46365.48, start.z - 10128.6],
      [-265.86, -19.44],
      [-266.4, -16.24],
      [-268.68, -12.8],
      [-272.65, -8.19],
      [-275.97, -1.62],
      [-282.74, 12.3],
      [-288.67, 24.53],
      [-291.9, 32.2],
      [-292.63, 46.6],
      [-292.71, 53.42],
      [-291.9, 56.53],
      [-289.65, 58.83],
      [-286.55, 59.68],
      [-283.43, 58.86],
      [-281.13, 56.57],
      [-278.54, 50.48],
      [-275.16, 42.57],
      [-266.47, 23.93],
      [-258.01, 8.35],
      [-252.88, 2.76],
      [-249.18, 0],
      [-244.09, -5.53],
      [end.x - 46365.48, end.z - 10128.6],
    ],
    start.yaw,
    end.yaw,
  );
  function station(w: number, d: number) {
    const { axis } = plazaWalks[w];
    let lo = w ? length - 25 : 0,
      hi = w ? length : 20;
    for (let j = 0; j < 20; j++) {
      const mid = (lo + hi) / 2,
        p = position(mid);
      if (
        (p.x - axis.x) * Math.cos(axis.yaw) +
          (p.z - axis.z) * Math.sin(axis.yaw) <
        d
      )
        lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  const entry = station(0, 0),
    exit = station(1, plazaBar);
  // Project the internal junctions onto the fitted loop. Keep the final
  // braking area within one edge so its dwell survives until the merge.
  const bases = [
    0,
    6.32,
    16.64,
    54.42,
    66.08,
    89.68,
    92.3,
    94.46,
    exit - 14,
    length,
  ];
  const ids = [
    228912, 188731, 188732, 188733, 188734, 188735, 188736, 188737, 188738,
  ];
  const edges = ids.map((edge, j) => {
    const base = bases[j],
      len = bases[j + 1] - base;
    const piece = {
      edge,
      base,
      next: ids[j + 1] ?? 224671,
      length: len,
      position: (t: number) => position(base + t * len),
    };
    if (j) pieces.set(edge, piece);
    return piece;
  });
  route = { plaza: true, edges, index: 0, entry, exit, length, position };
}
export const inAisle = (e: number) => e >= 188731 && e <= 188738;
const fitted = (e: number) =>
  (e >= 57013 && e <= 57015) ||
  (e >= 89703 && e <= 89706) ||
  (e >= 228908 && e <= 228915) ||
  (e >= 25531 && e <= 25533) ||
  (e >= 25535 && e <= 25542) ||
  inAisle(e);
export function plazaPose(e: number, t: number) {
  if (!fitted(Math.abs(e))) return;
  if (!route) build();
  return pieces.get(e)?.position(t);
}
export function plazaRoute(): Plaza {
  if (!route) build();
  return { ...route! };
}
export function plazaLane(i: number, next: number) {
  if (!inAisle(i) && !(i === 228912 && next === 188731)) return;
  const lane = plazaRoute();
  lane.index = inAisle(i) ? i - 188730 : 0;
  return lane;
}
export function plazaMatch(
  net: Network,
  p: Point & { yaw?: number },
  i: number,
  t: number,
) {
  if (!fitted(i) || p.yaw === undefined) return;
  if (!route) build();
  const sign = inAisle(i) || Math.cos(p.yaw - net.segment(i).yaw) >= 0 ? 1 : -1;
  const segment = pieces.get(i * sign)!;
  let u = sign > 0 ? t : 1 - t;
  for (let j = 0; j < 4; j++) {
    const q = segment.position(u);
    u = Math.min(
      1,
      Math.max(
        0,
        u +
          ((p.x - q.x) * Math.cos(q.yaw) + (p.z - q.z) * Math.sin(q.yaw)) /
            segment.length,
      ),
    );
  }
  const q = segment.position(u);
  const d = Math.hypot(p.x - q.x, p.z - q.z);
  return {
    d,
    t: sign > 0 ? u : 1 - u,
    score: d + 2.85 * Math.sin(p.yaw - q.yaw) ** 2,
  };
}

export const onPlaza = (lane?: Lane): lane is Plaza =>
  !!lane && "plaza" in lane;
type Motorist = Pose & {
  edge: number;
  t: number;
  v: number;
  slot?: number;
  done: boolean;
  wait: number;
};
type Body = Pose & { v?: number; edge?: number; bus?: number };
export function plazaReserve(
  a: Motorist,
  lane: Plaza,
  others: Body[],
  request: Set<number>,
  occupied: Set<number>,
  dt: number,
) {
  const piece = lane.edges[lane.index];
  const s = piece.base + a.t * piece.length;
  const front = cars[trafficModel(a.slot ?? 0)].length / 2;
  const before = lane.entry - s - front;
  const [first, last] = plazaWalks;
  // Once committed, clear the zebra. The walker checks the sweep before
  // stepping off the kerb, and holds the reservation until fully across.
  if (
    (occupied.has(first.node) && before > 0) ||
    (request.has(first.node) && before > 2.65 + a.v * dt + (a.v * a.v) / 7)
  )
    return before - 3.05 + 3.1;
  const margin = lane.exit - s - front;
  if (margin > 24 || margin < -0.5 || a.done) return Infinity;
  if (margin < 1.38 && a.v < 0.07) a.wait += dt;
  const wait = margin - 0.92 + 3.1;
  if (a.wait < 1.5 || request.has(last.node) || request.has(gardenWalk.node))
    return wait;
  // Check the receiving lane as far as the downstream crossing. Leave
  // the pedestrian landing free while a queue blocks the merge.
  for (const b of others) {
    if (a === b || inAisle(b.edge ?? 0)) continue;
    const x = b.x - 46365.48,
      z = b.z - 10128.6,
      pad = b.bus === undefined ? 0 : 5.7;
    if (x > -230 + pad || x < -268 - pad || z > -4.5 + pad || z < -26 - pad)
      continue;
    if (b.edge !== undefined && b.edge < 0 && pad === 0) continue;
    const speed = Math.max(0, b.v ?? 0);
    if (
      (Math.cos(b.yaw) > 0.19 || Math.sin(b.yaw) > 0.73) &&
      x > -249 - pad - 4 * speed
    )
      return wait;
  }
  a.done = true;
  return Infinity;
}
