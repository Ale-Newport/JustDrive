import {
  ringInk,
  ringPoint,
  ringArms,
  ringWays,
  valeriano,
  outer,
  radius,
  kerb,
} from "./valeriano.ts";
import {
  radialContact,
  radialArms,
  radialPaint,
  radialRoad,
  radialEnd,
} from "./radiales.ts";
import ends from "./avenue-ends.json";
import promenade from "./paseo.json";
import walks from "./avenue-walk.json";
import lights from "./avenue-lamps.json";
import { indexPaint, type Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { grateContact, support, type Patch } from "./surface.ts";
import plan from "./avenue.json";
import {
  at,
  frame,
  feloWest,
  feloEast,
  escaleritasEast,
} from "./light-frame.ts";
import type { Point, Pose } from "./network.ts";

export { plan as avenuePlan };
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export function interpolate(line: number[][], u: number) {
  let i = 1;
  while (i < line.length - 1 && u > line[i][0]) i++;
  const [v, q] = line[i - 1],
    [w, r] = line[i];
  return q + ((r - q) * (u - v)) / (w - v);
}

export const paseoAxis = {
  ...at(0, promenade.offset, feloWest),
  yaw: feloWest.yaw + Math.atan(promenade.slope),
};
export const paseoEnd = 178.25;
// The two halves of the median terminate on the same transverse line.
export const avenues = plan.tracks.map((axis, i) => {
  const site = i ? feloEast : feloWest;
  const route = plan.routes[i];
  const survey = walks[i];
  const rows = survey.walks.map(({ node, stripes }) => {
    const lo = Math.min(...stripes.map((p) => p.lo));
    const hi = Math.max(...stripes.map((p) => p.hi));
    return { lo, hi, node, stripes, peaks: stripes.map((p) => p.q) };
  });
  const { edges, walks: outer, way } = ends.tracks[i];
  if (way !== axis.way) throw Error("Cruces sobre un eje incorrecto");
  const extra = outer.map((row) => ({
    ...row,
    lo: Math.min(...row.stripes.map((p) => p.lo)),
    hi: Math.max(...row.stripes.map((p) => p.hi)),
    peaks: row.stripes.map((p) => p.q),
  }));
  const lo = axis.axis[0][0],
    hi = axis.axis.at(-1)![0];
  const toe = frame(at(paseoEnd, i ? -6.5 : 5.25, paseoAxis), site).u;
  return {
    ...axis,
    site,
    route,
    lo,
    hi,
    toe,
    extended: [edges[0], ...axis.axis, edges[1]],
    fromU: Math.max(lo - 36, edges[0][0]),
    toU: Math.min(hi + 36, edges[1][0]),
    ends: extra,
    allRows: [...rows, ...extra],
    stop: frame(route.stops[0], site).u,
    survey,
    rows,
    crossings: rows.filter((c) => c.node !== site.node),
    signal: rows.find((c) => c.node === site.node)!,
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
// Trim only the road geometry shared with the two neighbouring segments.
// Bus routing retains its original graph edges and stops.
export function avenueTrim(way: number, start: Point, end: Point, len: number) {
  const a = avenue(way);
  if (!a) return;
  const u = frame(start, a.site).u,
    v = frame(end, a.site).u;
  if (v <= a.fromU + 0.01 || u >= a.toU - 0.01 || v <= u) return;
  const atCut = (x: number) => (len * (x - u)) / (v - u);
  return {
    start: v > a.toU + 0.01 ? atCut(a.toU) : 0,
    end: u < a.fromU - 0.01 ? atCut(a.fromU) : v > a.toU + 0.01 ? len : 0,
  };
}
export function pastMedian(a: Avenue, u: number) {
  return a === avenues[0] ? u > a.toe : u < a.toe;
}
export function crossingAt(node?: number) {
  if (node === 1721571396 || (node && node >= 4278024220 && node <= 4278024232))
    for (const a of avenues) {
      const cross =
        a.crossings.find((c) => c.node === node) ??
        a.ends.find((c) => c.node === node);
      if (cross) return { a, cross };
    }
}

// Separate the survey line from the graph axis. Use the latter only to
// transition back into the generated layout near the boundaries.
export function crossSection(a: Avenue, u: number) {
  const axis = interpolate(a.extended, u);
  const reach = Math.min(a.hi - u, u - a.lo);
  const west = a === avenues[0];
  const north = west ? u - a.fromU : a.toU - u;
  const south = west ? a.toU - u : u - a.fromU;
  const k = smooth(north / 28);
  const path = smooth(north / 28) * smooth(south / 24);
  const line = a.offset + a.slope * u;
  const bus = line + 1.72;
  const right = (1 - k) * (axis + 3.12) + k * (line + 3.44);
  const left =
    (1 - k) * (axis - 3.12) +
    k * (line - 2 * a.gap - 2.04 + (west ? 0.04 * smooth((u - 145) / 24) : 0));
  const main = (1 - path) * (axis + 1.56) + path * (line - a.gap * 0.5);
  const median = interpolate(a.median, u);
  const clear = Math.min(...a.allRows.map((c) => Math.max(c.lo - u, u - c.hi)));
  return { axis, k, line, bus, right, left, main, median, clear, reach };
}
// The last curb cuts and the tip of the planted median are shared by
// the rendered panels and the tyre collision solver.
export function gardenPoint(angle: number, scale = 1) {
  return at(
    paseoEnd + 4.54 * Math.sin(angle) * scale,
    -0.61 + 5.85 * Math.cos(angle) * scale,
    paseoAxis,
  );
}
const hub = frame(valeriano, paseoAxis);
export const flares = avenues.map((a) => {
  const sign = a === avenues[0] ? 1 : -1;
  const start = frame(
    at(a.toe, crossSection(a, a.toe).right, a.site),
    paseoAxis,
  );
  const section = (t: number, d: number) => {
    const q = d * (start.q + sign * 1.52 * t * t * t);
    const s = paseoEnd + (start.u - paseoEnd) * d;
    const end = hub.u - Math.sqrt((outer - 0.025) ** 2 - (q - hub.q) ** 2);
    return at(s + (end - s) * t, q, paseoAxis);
  };
  return { sign, start, section };
});
function walls(n: number, point: (t: number) => Point, normal: number) {
  return Array.from({ length: n }, (_, i) => {
    const { x, z } = point(i / n),
      end = point((i + 1) / n);
    const length = Math.hypot(end.x - x, end.z - z),
      tx = (end.x - x) / length,
      tz = (end.z - z) / length;
    return {
      x,
      z,
      length,
      tx,
      tz,
      nx: -normal * tz,
      nz: normal * tx,
      height: 0.145,
    };
  });
}
// Close each gap between the eight flares with a bevelled, curved footway.
// End sections align with the radial pavement (or the promenade's own normal).
// Trim the taper where adjacent footways meet before reaching full depth.
const endsOfArms = radialArms
  .flatMap(({ site, legs }) =>
    legs.map(({ sign, flare }) => ({
      point: at(Math.sqrt(outer ** 2 - flare ** 2), sign * flare, site),
      normal: site.yaw + (sign * Math.PI) / 2,
    })),
  )
  .concat(
    flares.map(({ section, sign }) => ({
      point: section(1, 1),
      normal: paseoAxis.yaw + (sign * Math.PI) / 2,
    })),
  );
function polar(p: Point) {
  return Math.atan2(p.z - valeriano.z, p.x - valeriano.x);
}
endsOfArms.sort((a, b) => polar(a.point) - polar(b.point));
export const outerWalks = Array.from({ length: 4 }, (_, j) => {
  const left = endsOfArms[2 * j],
    right = endsOfArms[2 * j + 1];
  const move = (end: typeof left, d: number) => ({
    x: end.point.x + d * Math.cos(end.normal),
    z: end.point.z + d * Math.sin(end.normal),
  });
  const angle = polar(right.point) - polar(left.point);
  const length = angle * outer;
  const count = Math.ceil(length / 0.64);
  let width = 3.19;
  while (polar(move(right, width)) - polar(move(left, width)) < angle * 0.02)
    width -= 0.025;
  function section(t: number, d: number) {
    const l = move(left, d),
      r = move(right, d);
    const alpha = polar(l) * (1 - t) + polar(r) * t;
    const h = radius(l) * (1 - t) + radius(r) * t;
    // The wide corners recover the full width away from the adjacent
    // kerbs. Keep the two narrow corners inside their converging normals.
    const blend = Math.min(1, length / 16) * Math.sin(t * Math.PI);
    return ringPoint(alpha, h + (outer + d - h) * blend);
  }
  return {
    section,
    length,
    count,
    width,
    edges: walls(count, (t) => section(t, 0), 1),
  };
});
export const cornerEdges = outerWalks.flatMap((w) => w.edges);
export const mouthEdges = [
  ...walls(36, (t) => gardenPoint(t * Math.PI), 1),
  ...flares.flatMap(({ section, sign }) =>
    walls(16, (t) => section(t, 1), -sign),
  ),
];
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

// Local coordinates are always station first, signed cross-track distance
// second. Keep signal paint and the remaining strokes in the same index.
export const paint = new Map<Avenue, Mark[]>();
export const avenueGrates = new Map<Avenue, Mark[]>();
// The bright parts in the orthophotos are above the pavement. Head
// parallax acts in opposite directions in the two local frames. Estimate
// the arm from a common overhang rather than equating a head with a foot.
export const lampSetback = 0.85;
export const lampReach = lampSetback + 1.7;
export const avenueLamps = new Map(
  avenues.map((a, i) => {
    const row = lights[i];
    if (row.way !== a.way) throw Error("Eje de iluminación incorrecto");
    return [
      a,
      row.heads.map(({ u, trees }) => {
        // Keep the intended line of poles, but do not plant a base in a
        // ramp, a driveway or a mapped tree. Minimise the station correction.
        for (let n = 0; n <= 66; n++)
          for (const sign of [-1, 1]) {
            const t = u + sign * n * 0.05;
            const lane = crossSection(a, t);
            if (
              lane.clear < 1.37 ||
              a.openings.some(([lo, hi]) => t > lo - 0.7 && t < hi + 0.7)
            )
              continue;
            const q = lane.right + lampSetback;
            if (trees.every(([, x, y]) => Math.hypot(t - x, q - y) >= 1.1))
              return t;
          }
        throw Error("Farola sin espacio en Pintor Felo Monzón");
      }),
    ] as const;
  }),
);
export const avenueOrigin = { x: 45512, z: 11254 };
export function avenueLocal(a: { site: Pose }, m: Mark): Mark {
  const point = ([u, q]: number[]): [number, number] => {
    const { x, z } = at(u, q, a.site);
    return [x - avenueOrigin.x, z - avenueOrigin.z];
  };
  return { a: point(m.a), b: point(m.b), width: m.width };
}
for (const a of avenues) {
  const marks: Mark[] = [];
  function line(
    lo: number,
    hi: number,
    q: number,
    width: number,
    slope = a.slope,
  ) {
    marks.push({ a: [lo, q], b: [hi, q + slope * (hi - lo)], width });
  }
  for (const c of a.allRows)
    for (const s of c.stripes) line(s.lo, s.hi, s.q, s.width, 0);
  for (const { u, start, end, width } of a.survey.bars)
    marks.push({ a: [u, start], b: [u, end], width });
  const west = a === avenues[0];
  const start = Math.ceil(west ? a.lo - 15 : a.lo + 9),
    end = Math.floor(west ? a.hi - 9 : a.hi + 15);
  const blocked = a.rows.map((c) => {
    // End the separator before the nearest transverse stripe, keeping
    // the other upstream bands continuous across all three lanes.
    const bar = a.survey.bars.find((b) => b.u < c.lo && b.u > c.lo - 3)!;
    return [bar.u - bar.width * 0.5 - 0.16, c.hi + 0.35];
  });
  for (const c of a.ends) {
    const { u, first, last, width } = c.bars[1];
    const lane = crossSection(a, u);
    const left = Math.max(
      lane.left + 0.25,
      Math.min(first, lane.line - 2 * a.gap),
    );
    const right = Math.min(lane.right - 0.25, Math.max(last, lane.line + 2.6));
    marks.push({ a: [u, left], b: [u, right], width });
    blocked.push([u - width * 0.5 - 0.16, c.hi + 0.35]);
  }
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
    let u = (a === avenues[0] ? -130.2 : -129.4) - 18 * 7.45;
    u < end;
    u += 7.45
  ) {
    segment(u, u + 1.93, -a.gap, 0.139);
    segment(u, u + 1.16, -2 * a.gap, 0.113);
  }
  paint.set(a, marks);
  const grates: Mark[] = [];
  for (let u = -194; u < 212; u += 26) {
    const l = crossSection(a, u);
    if (l.reach < 31 || l.clear < 1) continue;
    const edge = (x: number): [number, number] => [
      x,
      crossSection(a, x).right - 0.206,
    ];
    grates.push({ a: edge(u - 0.382), b: edge(u + 0.382), width: 0.34 });
  }
  avenueGrates.set(a, grates);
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
// The painted crossing is wider than its walking axis. Clear the
// waiting area on the pavement and the whole path through the median.
export function avenueAccess(p: Point) {
  if (
    Math.abs(p.x - avenueOrigin.x) > 102 ||
    Math.abs(p.z - avenueOrigin.z) > 272
  )
    return false;
  return avenues.some((a) => {
    const { u, q } = frame(p, a.site);
    const c = crossSection(a, u);
    return c.clear < 0.32 && q > c.median - 0.3 && q < c.right + 2.9;
  });
}
export function onValeriano(id: number, p: Point) {
  return ringWays.has(id) || (ringArms.has(id) && radius(p) < radialEnd + 6);
}
export function avenuePavement(id: number, p: Point) {
  const a = avenue(id);
  if (onValeriano(id, p) && radius(p) >= kerb && radius(p) <= outer + 0.05)
    return true;
  if ((ringArms.has(id) || ringWays.has(id)) && radialRoad(p)) return true;
  if (a || ringWays.has(id)) {
    const { u, q } = frame(p, paseoAxis);
    if (u >= paseoEnd && u <= 196 && Math.abs(q) < 16.25)
      return ((q + 0.61) / 5.85) ** 2 + ((u - paseoEnd) / 4.54) ** 2 >= 1;
  }
  if (a) {
    const { u, q } = frame(p, a.site);
    if (u < a.fromU - 0.015 || u > a.toU + 0.015) return false;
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
  for (const { u, q } of a.survey.ovals) {
    const oval = (centre: number, w: number, h: number, thickness: number) => {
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
    oval(0, 0.889, 1.13, 0.139);
    oval(0.311, 0.191, 0.69, 0.113);
    strokes.push(
      [u - 0.73, q - 0.213, u + 0.73, q - 0.213, 0.116],
      [u + 0.71, q - 0.22, u - 0.23, q - 0.54, 0.108],
      [u - 0.213, q - 0.59, u - 0.213, q - 0.052, 0.116],
    );
  }
  symbols.set(a, strokes);
  for (const [u, q, v, r, width] of strokes)
    paint.get(a)!.push({ a: [u, q], b: [v, r], width });
}

// One stencil for rendering, projected into both tyre indices so a
// nearest-edge change cannot switch off the paint under a wheel.
export const hatch: Mark[] = ends.diagonals[1].map(
  ({ lo, hi, offset, width }) => ({
    a: [lo, lo + offset],
    b: [hi, hi + offset],
    width,
  }),
);
// The last lane dividers flare into the junction. End each segment
// against the transverse give-way markings in the promenade frame.
export const entryInk: Mark[] = [];
function curve(width: number, ...p: [number, number][]) {
  for (let j = 1; j < p.length; j++)
    entryInk.push({ a: p[j - 1], b: p[j], width });
}
curve(0.17, [178.7, -8.43], [184, -8.43], [187, -8.72], [188.96, -9.08]);
curve(0.16, [178.7, -11.01], [184, -11.06], [187, -11.37], [189.96, -12.1]);
curve(0.18, [178.7, -13.7], [184, -13.72], [187, -14.06], [190.6, -14.82]);
curve(0.17, [178.5, 7.39], [185, 7.4], [189.62, 7.54]);
curve(0.16, [178.5, 10.08], [185, 10.14], [188.8, 10.24], [190.96, 10.55]);
curve(0.16, [178.5, 12.81], [183, 12.88], [188.8, 13.36], [192.77, 14.07]);
curve(
  0.17,
  [188.96, -9.08],
  [188.43, -5.7],
  [188.18, -2],
  [188.38, 1.3],
  [188.97, 4.7],
  [189.62, 7.54],
);
for (const [u, q, slant] of [
  [184.97, 8.79, 0.04],
  [186.8, 11.56, 0.12],
  [189, 15.34, 0.23],
]) {
  const p = (s: number, d: number): [number, number] => [
    u + s - slant * d,
    q + d + slant * s,
  ];
  curve(0.19, p(0, 0), p(3.04, -0.61), p(3.04, 0.61), p(0, 0));
}
for (let j = 0; j < 7; j++) {
  const q = 7.94 + j * 1.35;
  const atBar = (x: number): [number, number] => [185.88 + 0.524 * x, x];
  curve(0.42, atBar(q), atBar(q + 0.87));
}
const ringSite = { x: valeriano.x, z: valeriano.z, yaw: 0 };
export const approachStrokes = [...hatch, ...entryInk]
  .map((m) => avenueLocal({ site: paseoAxis }, m))
  .concat(
    ringInk.map((m) => avenueLocal({ site: ringSite }, m)),
    radialPaint.flatMap((r) => r.marks.map((m) => avenueLocal(r, m))),
  );
export const avenueStrokes = avenues
  .flatMap((a) => paint.get(a)!.map((m) => avenueLocal(a, m)))
  .concat(approachStrokes);
export const avenueDrains = avenues.flatMap((a) =>
  avenueGrates.get(a)!.map((m) => avenueLocal(a, m)),
);
const contact = new Map(
  avenues.map((a) => {
    const project = ([s, d]: number[]): [number, number] => {
      const { u, q } = frame(
        { x: s + avenueOrigin.x, z: d + avenueOrigin.z },
        a.site,
      );
      return [u, q];
    };
    const marks = paint.get(a)!.concat(
      approachStrokes.map((m) => ({
        a: project(m.a),
        b: project(m.b),
        width: m.width,
      })),
    );
    return [
      a,
      {
        point: indexPaint(marks),
        paint: coverage(marks),
        metal: coverage(avenueGrates.get(a)!),
      },
    ] as const;
  }),
);
export function avenueMark(a: Avenue, p: Point) {
  const { u, q } = frame(p, a.site);
  return contact.get(a)!.point(u, q);
}
export function avenueArea(
  a: Avenue,
  p: Point,
  yaw: number,
  tread: number,
  scale = 1,
) {
  const { u, q } = frame(p, a.site);
  return contact.get(a)!.paint(u, q, yaw - a.site.yaw, tread, 0, scale);
}

export const avenueLip = (a: Avenue, u: number) =>
  0.021 + 0.124 * Math.max(0, Math.min(1, crossSection(a, u).clear));
// The west side of the promenade meets the kerb 2.11–2.25 m
// beyond the crossing. Finish the ramp before the paving grid begins.
export const rampEnd = (a: Avenue, inner: boolean) =>
  inner && a === avenues[0] ? 2.1 : 2.66;
export function avenueSlab(a: Avenue, u: number, d: number, inner = false) {
  const h = avenueLip(a, u);
  const tile = h - 0.009 * smooth((d - 0.18) / 0.12);
  return (
    tile +
    (0.145 - tile) *
      Math.max(0, Math.min(1, (d - 0.84) / (rampEnd(a, inner) - 0.84)))
  );
}
export function avenueContact(
  a: Avenue,
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p, a.site);
  if (u < a.fromU || u > a.toU)
    return radialContact(p, yaw, patch, tread, steer, scale);
  const lane = crossSection(a, u);
  const heading = yaw - a.site.yaw;
  if (Math.abs(lane.right - q) < 0.62)
    grateContact(
      contact.get(a)!.metal,
      u,
      q,
      heading,
      patch,
      tread,
      steer,
      scale,
    );
  if (lane.clear > 2.9) return;
  // The projected axis can be off centre by several metres.
  const side = q > (lane.left + lane.right) * 0.5 ? 1 : -1;
  if (side < 0 && pastMedian(a, u)) return;
  const lip = (x: number) => {
    const l = crossSection(a, x);
    return side === 1 ? l.right : -l.left;
  };
  const d = q * side - lip(u);
  if (d < -0.44 || d > 5.24) return;
  const fade = (x: number) => smooth((2.9 - crossSection(a, x).clear) / 1.9);
  const rise = (x: number, y: number) => {
    const depth = y * side - lip(x);
    return (
      avenueSlab(a, x, depth, side < 0) *
      smooth((depth + 0.2) / 0.4) *
      fade(x) *
      smooth((5 - depth) / 2)
    );
  };
  support(
    u,
    q,
    heading,
    patch,
    tread,
    steer,
    scale,
    lip,
    rise,
    fade(u) * smooth((5 - d) / 2),
    side,
  );
}
