import survey from "./radiales.json";
import { at, frame } from "./light-frame.ts";
import { blend, ease } from "./profile.ts";
import { support, type Patch } from "./surface.ts";
import { valeriano, outer, radius } from "./valeriano.ts";
import type { Point, Pose } from "./network.ts";
import type { Mark } from "./markings.ts";

// All three frames point out of the roundabout. On either side of the
// refuge q increases away from it when expressed in the driver's frame.
// The last section ties back to the original graph and its lane count.
export const radialEnd = 82;
const cut = 63;
const layouts = [
  // Inner edge, outer edge, q at the ring, running lane, projected graph
  // axis at u=50, slope and half width at the seam.
  [
    [1.02, 11.55, 16.9, 7.83, 6.33, 0.0012, 1.56],
    [0.96, 11.44, 16.7, 7.61, 7.32, 0.0012, 1.56],
  ],
  [
    [8.24, 18.98, 21.5, 15.77, 12.71, 0.0019, 3.12],
    [3.91, 14.31, 18, 11.62, 9.6, 0.003, 3.12],
  ],
  [
    [1.21, 11.61, 15.6, 8.07, 5.88, 0.0002, 3.12],
    [0.78, 11.4, 15.32, 7.72, 5.44, 0.0002, 3.12],
  ],
];
export const radialArms = layouts.map((layout, index) => {
  const rows = survey.crossings.slice(2 * index, 2 * index + 2);
  const yaw = index === 0 ? rows[0].yaw - Math.PI : rows[1].yaw;
  const site = { x: valeriano.x, z: valeriano.z, yaw };
  const middle = (layout[1][0] - layout[0][0]) / 2;
  const nose = [36.93, 34.38, 38.52][index];
  const legs = rows.map(({ sign, way, node, stripes, bars }, j) => {
    const [inner, outerEdge, flare, lane, axis, slope, half] = layout[j];
    const u =
      (sign *
        (Math.min(...stripes.map((t) => t.lo)) +
          Math.max(...stripes.map((t) => t.hi)))) /
      2;
    return {
      sign,
      way,
      node,
      stripes,
      bar: bars[1],
      inner,
      outerEdge,
      flare,
      lane,
      axis,
      slope,
      half,
      u,
    };
  });
  return { index, site, middle, nose, legs, u: (legs[0].u + legs[1].u) / 2 };
});
export type Arm = (typeof radialArms)[number];
export type Leg = Arm["legs"][number];
const byWay = new Map(
  radialArms.flatMap((arm) =>
    arm.legs.map((leg) => [leg.way, { arm, leg }] as const),
  ),
);
export const radialNodes = new Set(survey.crossings.map((c) => c.node));
export const radialWay = (id: number) => byWay.has(id);
export function radialTrim(id: number, a: Point, b: Point, len: number) {
  const road = byWay.get(id);
  if (!road) return;
  const x = frame(a, road.arm.site).u,
    y = frame(b, road.arm.site).u;
  if (Math.min(x, y) >= radialEnd) return;
  if (Math.max(x, y) <= radialEnd) return { start: 0, end: 0 };
  const d = (len * (radialEnd - x)) / (y - x);
  return x > y ? { start: 0, end: d } : { start: d, end: len };
}
const axisAt = (l: Leg, u: number) => l.axis + (u - 50) * l.slope;
export function radialLane(id: number, raw: Pose) {
  const road = byWay.get(id);
  if (!road) return;
  const { arm, leg } = road;
  const { u } = frame(raw, arm.site);
  if (u < 17 || u > radialEnd) return;
  const q = (x: number) => {
    const bend =
      arm.index === 2 ? (leg.sign === 1 ? 1.03 : 1.55) * ease(x, 44, 31) : 0;
    return (
      leg.sign *
      blend(
        leg.lane + bend,
        axisAt(leg, x) + leg.half - 1.56,
        ease(x, cut, radialEnd),
      )
    );
  };
  const pose = at(u, q(u), arm.site);
  pose.yaw +=
    Math.atan((q(u + 0.01) - q(u - 0.01)) * 50) + (leg.sign < 0 ? Math.PI : 0);
  return pose;
}
export function outerLip(l: Leg, u: number) {
  const start = Math.sqrt(outer ** 2 - l.flare ** 2);
  const flare = Math.max(0, Math.min(1, (l.u - 3 - u) / (l.u - 3 - start)));
  return blend(
    l.outerEdge + (l.flare - l.outerEdge) * flare ** 2,
    axisAt(l, u) + l.half,
    ease(u, cut, radialEnd),
  );
}
export function innerLip(a: Arm, l: Leg, u: number) {
  const t = ease(u, a.nose, a.nose + (a.index === 1 ? 6.3 : 1.9));
  return blend(
    blend(l.sign * a.middle, l.inner, Math.sqrt(t)),
    axisAt(l, u) - l.half,
    ease(u, cut, radialEnd),
  );
}
export function lipHeight(a: Arm, u: number) {
  return 0.021 + 0.124 * ease(Math.abs(u - a.u), 2.22, 3.63);
}
export function slab(a: Arm, u: number, d: number, inner: boolean) {
  const h = lipHeight(a, u);
  const tile = h - 0.007 * ease(d, 0.18, 0.27);
  return blend(tile, 0.145, inner ? 0 : ease(d, 0.79, 2.38));
}

export function radialRoad(p: Point, margin = 0) {
  const r = radius(p);
  if (r < outer - 0.05 || r > radialEnd + 5) return;
  for (const a of radialArms) {
    const { u, q } = frame(p, a.site);
    if (u < 20 || u > radialEnd + margin) continue;
    const l = a.legs[Number(q > a.middle)],
      v = l.sign * q;
    if (
      v <= outerLip(l, u) + margin &&
      (u <= a.nose || v >= innerLip(a, l, u) - margin)
    )
      return a;
  }
}
export function radialFoot(a: Arm, p: Point) {
  const { u, q } = frame(p, a.site),
    l = a.legs[Number(q > a.middle)];
  const v = l.sign * q,
    inside = v < l.inner;
  const d = inside ? l.inner - v : v - l.outerEdge;
  return d <= 0 ? 0 : slab(a, u, d, inside) * ease(d, 0, 0.065);
}

export function radialContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  if (radius(p) > 60) return;
  for (const a of radialArms) {
    const { u, q } = frame(p, a.site);
    if (Math.abs(u - a.u) > 5.25 || Math.abs(q) > 24) continue;
    const l = a.legs[Number(q > a.middle)];
    const inner = l.sign * q < (l.inner + l.outerEdge) / 2;
    const side = inner ? -l.sign : l.sign;
    const lip = (x: number) => (inner ? -innerLip(a, l, x) : outerLip(l, x));
    const d = q * side - lip(u);
    if (d < -0.44 || d > 4.74) continue;
    const fade = (x: number, y: number) =>
      ease(Math.abs(x - a.u), 5.25, 3.6) * ease(y, 4.5, 2.6);
    const rise = (x: number, y: number) => {
      const depth = y * side - lip(x);
      return slab(a, x, depth, inner) * ease(depth, -0.2, 0.2) * fade(x, depth);
    };
    support(
      u,
      q,
      yaw - a.site.yaw,
      patch,
      tread,
      steer,
      scale,
      lip,
      rise,
      fade(u, d),
      side,
    );
    return;
  }
}

export const radialPaint = radialArms.map((a) => {
  const marks: Mark[] = [];
  const line = (u: number, q: number, v: number, r: number, width = 0.132) =>
    marks.push({ a: [u, q], b: [v, r], width });
  for (const l of a.legs) {
    for (const s of l.stripes)
      line(l.sign * s.lo, l.sign * s.q, l.sign * s.hi, l.sign * s.q, s.width);
    if (l.bar) {
      const { u, width, first, last } = l.bar;
      line(
        u * l.sign,
        l.sign * Math.max(l.inner + 0.08, first),
        u * l.sign,
        l.sign * Math.min(l.outerEdge - 0.08, last),
        width,
      );
    }
  }
  // The censored portions of diagonal bands are left unpainted. The
  // remaining boundaries, dividers and give-way symbols are fitted guides.
  const tip = survey.tips[a.index];
  const bands = tip.flights[1].map((t) => {
    const { lo, hi, offset, width } = t!;
    const q = (x: number) => offset + tip.slope * (x - 31);
    line(lo, q(lo), hi, q(hi), width);
    return marks.at(-1)!;
  });
  const [left, right] = [
    [-4.15, 6.5],
    [-10.88, 7.05],
    [-5.37, 5.36],
  ][a.index];
  const arc = (q: number) => Math.sqrt(30.36 ** 2 - q * q);
  for (let i = 0; i < 24; i++) {
    const q = blend(left, right, i / 24),
      r = blend(left, right, (i + 1) / 24);
    line(arc(q), q, arc(r), r);
  }
  const guides = [
    [
      [-4.15, -3, -2.61, -2.28],
      [-7.85, -6.98, -6.35, -6.15],
      [6.5, 5.65, 5.32, 5.25],
      [12.15, 10.22, 9.88, 9.62],
    ],
    [
      [-10.88, -10.51, -10.39, -10.35],
      [-14.28, -13.43, -13.02, -12.93],
      [-17.9, -16.38, -15.86, -15.73],
      [7.05, 6.03, 5.67, 5.52],
      [11.52, 9.58, 8.68, 8.56],
    ],
    [
      [-5.37, -4.04, -3.69, -3.39],
      [-9.32, -7.59, -6.61, -6.4],
      [5.36, 3.74, 3.06, 2.9],
      [10.05, 7.55, 6.61, 6.48],
    ],
  ][a.index];
  for (const [x, y, z, end] of guides) {
    const stop = a.legs[1].bar;
    const finish = x > 0 && stop ? stop.u - stop.width * 0.5 : a.u - 2.67;
    const start = arc(x);
    const v = (t: number) =>
      x * (1 - t) ** 3 +
      3 * y * (1 - t) ** 2 * t +
      3 * z * (1 - t) * t * t +
      end * t ** 3;
    for (let j = 0; j < 12; j++)
      line(
        blend(start, finish, j / 12),
        v(j / 12),
        blend(start, finish, (j + 1) / 12),
        v((j + 1) / 12),
      );
  }
  // Broken transverse line at the entrance and hollow inverted triangles.
  const n = a.index === 1 ? 3 : 2;
  const span = a.index === 1 ? 0.348 : 0.277;
  const angle = Math.asin(left / 30.36);
  const dashCount = a.index === 1 ? 10 : 8;
  for (let j = 0; j < dashCount; j++) {
    const t = angle - (j * span) / dashCount,
      s = t - (0.72 * span) / dashCount;
    line(
      30.36 * Math.cos(t),
      30.36 * Math.sin(t),
      30.36 * Math.cos(s),
      30.36 * Math.sin(s),
      0.34,
    );
  }
  for (let j = 0; j < n; j++) {
    const q =
      (guides[j][0] +
        (guides[j + 1]?.[0] < 0 ? guides[j + 1][0] : guides[j][0] - 3.46)) /
      2;
    const u = arc(q) + 1.4;
    const v = u + 3.26,
      r = q + 0.61;
    line(u, q - 0.58, u, q + 0.58, 0.34);
    line(u - 0.12, q - 0.54, v, r, 0.214);
    line(u - 0.12, q + 0.54, v, r, 0.214);
  }
  // Continue the lane dividers beyond the crossings and taper them
  // before the return to the narrower graph section.
  for (const l of a.legs) {
    const separator =
      a.index === 1 ? [l.sign < 0 ? 12.96 : 8.61] : [l.sign < 0 ? 6.26 : 6.14];
    for (const q of separator)
      for (let k = 0; k < 3; k++) {
        const u = (l.sign < 0 ? -l.bar!.u : l.u + 2.55) + 0.51 + 4.57 * k;
        const shift = (x: number) =>
          l.sign * blend(q, axisAt(l, x), ease(x, cut, radialEnd));
        line(u, shift(u), u + 2.2, shift(u + 2.2));
      }
  }
  for (const [index, row] of survey.arrows[a.index].entries()) {
    const { lo, hi, q, width } = row[1]!;
    line(lo + 0.52, q, hi, q, width);
    // The profile locates the stem. Fill the estimated head with overlapping
    // rectangles in the same footprint union that models the crossing.
    for (let j = 0; j < 12; j++) {
      const x = lo + j * 0.134,
        w = 0.072 + 0.038 * j;
      line(x, q - w, x, q + w, 0.149);
    }
    if (a.index === 2 && index === 0) {
      line(hi - 0.35, q, hi - 1.42, q - 0.87, 0.19);
      line(hi - 1.42, q - 0.87, hi - 2.27, q - 0.87, 0.19);
      line(hi - 1.36, q - 1.28, hi - 2.38, q - 0.87, 0.17);
      line(hi - 1.36, q - 0.52, hi - 2.38, q - 0.87, 0.17);
    }
  }
  return { site: a.site, marks, bands };
});
