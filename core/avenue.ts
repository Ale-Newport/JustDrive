import plan from "./avenue.json";
import {
  at,
  frame,
  feloWest,
  feloEast,
  escaleritasEast,
} from "./light-frame.ts";
import type { Point } from "./network.ts";

export { plan as avenuePlan };
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export function interpolate(line: number[][], u: number) {
  let i = 1;
  while (i < line.length - 1 && u > line[i][0]) i++;
  const [v, q] = line[i - 1],
    [w, r] = line[i];
  return q + ((r - q) * (u - v)) / (w - v);
}

export const avenues = plan.tracks.map((axis, i) => {
  const site = i ? feloEast : feloWest;
  const route = plan.routes[i];
  const spans = i
    ? [
        [-82.3, -75.8],
        [77.5, 83.9],
        [143, 147],
      ]
    : [
        [-146.6, -142.5],
        [-83.7, -77.1],
        [76.4, 82.9],
      ];
  return {
    ...axis,
    site,
    route,
    lo: axis.axis[0][0],
    hi: axis.axis.at(-1)![0],
    stop: frame(route.stops[0], site).u,
    crossings: spans.map(([lo, hi], k) => ({
      lo,
      hi,
      node: axis.zebras[k],
      peaks: axis.peaks[k],
    })),
    openings: i
      ? [
          [-118.9, -109.7],
          [-62, -49.4],
          [88.5, 95.6],
        ]
      : [
          [-63.8, -54.4],
          [98.6, 105.6],
        ],
    speeds: i ? [-97.9, -26] : [-52.4, -25.2],
    front: i ? 5.1 : 6.04,
  };
});
export type Avenue = (typeof avenues)[number];
export function avenue(way: number) {
  if (way === 820950676 || way === 31545156) return avenues[0];
  if (way === 158857616) return avenues[1];
}
export function avenueEdge(way: number, p: Point) {
  const a = avenue(way);
  if (a) {
    const { u } = frame(p, a.site);
    if (u > a.lo - 0.02 && u < a.hi - 0.02) return a;
  }
}
export function crossingAt(node?: number) {
  if (node === 1721571396 || (node && node >= 4278024222 && node <= 4278024230))
    for (const a of avenues) {
      const cross = a.crossings.find((c) => c.node === node);
      if (cross) return { a, cross };
    }
}

// Separate the survey line from the graph axis. Use the latter only to
// transition back into the generated layout near the boundaries.
export function crossSection(a: Avenue, u: number) {
  const axis = interpolate(a.axis, u);
  const reach = Math.min(a.hi - u, u - a.lo);
  const k = smooth(reach / 35);
  const line = a.offset + a.slope * u;
  const bus = line + 1.72;
  const right = (1 - k) * (axis + 3.12) + k * (line + 3.44);
  const left = (1 - k) * (axis - 3.12) + k * (line - 2 * a.gap - 2.04);
  const main = (1 - k) * (axis + 1.56) + k * (line - a.gap * 0.5);
  const median = interpolate(a.median, u);
  const clear = Math.min(
    Math.abs(u) - 2.15,
    ...a.crossings.map((c) => Math.max(c.lo - u, u - c.hi)),
  );
  return { axis, k, line, bus, right, left, main, median, clear, reach };
}
export function avenuePose(a: Avenue, u: number, bus = false) {
  const centre = (x: number) => {
    const lane = crossSection(a, x);
    return bus
      ? lane.bus + 0.21 * smooth((19 - Math.abs(x - a.stop + 4)) / 13)
      : lane.main;
  };
  return {
    ...at(u, centre(u), a.site),
    yaw: a.site.yaw + Math.atan(centre(u + 0.5) - centre(u - 0.5)),
  };
}

// Paint both longitudinal edges with the same slope as the measured
// separator. Bucket the rectangles for four independent contact points.
export type Strip = {
  lo: number;
  hi: number;
  q: number;
  half: number;
  slope: number;
};
const buckets = new Map<Avenue, Map<number, Strip[]>>();
export const paint = new Map<Avenue, Strip[]>();
for (const a of avenues) {
  const marks: Strip[] = [];
  const byMetre = new Map<number, Strip[]>();
  function line(
    lo: number,
    hi: number,
    q: number,
    width: number,
    slope = a.slope,
  ) {
    const m = { lo, hi, q, half: width * 0.5, slope };
    marks.push(m);
    for (let i = Math.floor(lo); i <= hi; i++) {
      if (!byMetre.has(i)) byMetre.set(i, []);
      byMetre.get(i)!.push(m);
    }
  }
  for (const c of a.crossings)
    for (const q of c.peaks) line(c.lo, c.hi, q, 0.49, 0);
  const start = Math.ceil(a.lo + 35),
    end = Math.floor(a.hi - 35);
  const blocked = [
    ...a.crossings.map((c) => [c.lo - 0.9, c.hi + 0.35]),
    [a.site.stop - 0.3, 2.4],
  ];
  function segment(lo: number, hi: number, offset: number, width: number) {
    for (let x = Math.max(start, lo); x < Math.min(end, hi) - 0.001;) {
      const stop = blocked.find(([a, b]) => x >= a && x < b);
      if (stop) {
        x = stop[1];
        continue;
      }
      const next = Math.min(
        hi,
        end,
        ...blocked.map(([a]) => (a > x ? a : Infinity)),
      );
      line(x, next, a.offset + a.slope * x + offset, width);
      x = next;
    }
  }
  let x = start;
  for (const [lo, hi] of a.openings) {
    segment(x, lo, 0, 0.19);
    for (let u = lo + 1; u < hi; u += 2.05)
      segment(u, Math.min(hi, u + 1.05), 0, 0.18);
    x = hi;
  }
  segment(x, end, 0, 0.19);
  for (
    let u = (a === avenues[0] ? -130.2 : -129.4) - 74.5;
    u < end;
    u += 7.45
  ) {
    segment(u, u + 1.93, -a.gap, 0.139);
    segment(u, u + 1.16, -2 * a.gap, 0.113);
  }
  buckets.set(a, byMetre);
  paint.set(a, marks);
}
export function avenueMark(a: Avenue, p: Point) {
  const { u, q } = frame(p, a.site);
  return (
    symbolMark(a, u, q) ||
    !!buckets
      .get(a)
      ?.get(Math.floor(u))
      ?.some(
        (m) =>
          u >= m.lo &&
          u <= m.hi &&
          Math.abs(q - m.q - (u - m.lo) * m.slope) < m.half,
      )
  );
}

export const splitEdge = [
  [-69, 3.43],
  [-58, 4.27],
  [-42.6, 6.83],
  [-31, 9.12],
  [-20, 12.4],
  [-13.15, 14.46],
  [-9.5, 16.9],
  [-8.22, 19.5],
];
export function splitWay(id: number) {
  return (
    id === escaleritasEast.way ||
    id === 32004980 ||
    id === 1327399454 ||
    id === 246519190
  );
}
export function splitInfill(id: number, p: Point, side: number) {
  if (!splitWay(id)) return false;
  const { u, q } = frame(p, escaleritasEast);
  if (id === 246519190) return u < 9.8 && q > 2;
  if (id === 32004980) return true;
  return side > 0 && u >= -69 && u < 7;
}
export function avenuePavement(id: number, p: Point) {
  const a = avenue(id);
  if (a) {
    const { u, q } = frame(p, a.site);
    if (u < a.lo - 0.015 || u > a.hi + 0.015) return false;
    const c = crossSection(a, u);
    return q >= c.left && q <= c.right;
  }
  if (splitWay(id)) {
    const { u, q } = frame(p, escaleritasEast);
    return (
      u >= -69 &&
      u < 9 &&
      q > 0 &&
      q <= (u < -8.22 ? interpolate(splitEdge, u) : 20)
    );
  }
  return false;
}

// Surface paint with longitudinal foreshortening. Render and tyre queries
// use the same line segments, including the two digits.
export type Stroke = [number, number, number, number, number];
export const symbols = new Map<Avenue, Stroke[]>();
for (const a of avenues) {
  const strokes: Stroke[] = [];
  for (const u of a.speeds) {
    const c = crossSection(a, u);
    for (const q of [c.line - a.gap * 1.5, c.main, c.bus]) {
      const oval = (
        centre: number,
        w: number,
        h: number,
        thickness: number,
      ) => {
        for (let i = 0; i < 32; i++) {
          const x = (Math.PI * i) / 16,
            y = x + Math.PI / 16;
          strokes.push([
            u + Math.cos(x) * h,
            q + centre + Math.sin(x) * w,
            u + Math.cos(y) * h,
            q + centre + Math.sin(y) * w,
            thickness,
          ]);
        }
      };
      oval(0, 0.914, 1.6, 0.139);
      oval(0.311, 0.191, 0.69, 0.113);
      strokes.push(
        [u - 0.73, q - 0.213, u + 0.73, q - 0.213, 0.116],
        [u + 0.71, q - 0.22, u - 0.23, q - 0.54, 0.108],
        [u - 0.213, q - 0.59, u - 0.213, q - 0.052, 0.116],
      );
    }
  }
  symbols.set(a, strokes);
}
function symbolMark(a: Avenue, u: number, q: number) {
  if (!a.speeds.some((x) => Math.abs(u - x) < 1.7)) return false;
  return symbols.get(a)!.some(([x, z, y, w, r]) => {
    const dx = y - x,
      dz = w - z;
    const t = Math.max(
      0,
      Math.min(1, ((u - x) * dx + (q - z) * dz) / (dx * dx + dz * dz)),
    );
    return (u - x - dx * t) ** 2 + (q - z - dz * t) ** 2 < r * r * 0.25;
  });
}
