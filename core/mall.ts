import { dashEnds } from "./dash-ends.ts";
import details from "./mall-walk.json";
import { grateContact, support, type Patch } from "./surface.ts";
import { indexPaint } from "./markings.ts";
import edges from "./mall-edge.json";
import { coverage } from "./paint-area.ts";
import type { Mark } from "./markings.ts";
import data from "./mall.json";
import survey from "./commercial.json";
import { frame, at } from "./light-frame.ts";
import type { Point } from "./network.ts";

const point = (p: Point): [number, number] => [p.x, p.z];
export const mallOrigin = { x: 45249, z: 12045 };
export const mallMedians = details.medians;
export const boulevards = data.map((r, index) => {
  const [x, z] = r.end;
  const measurements = survey.find((m) => m.way === r.way)!;
  const yaw = Math.atan2(z - r.z, x - r.x);
  const profile = details.kerbs.find((k) => k.way === r.way);
  const outer = profile
    ? (profile.first + profile.last) / 2
    : edges.find((e) => e.way === r.way)!.curb!;
  const crossings = r.crossings.map((s) => {
    const scan = details.walks.find((w) => w.node === s.node)!;
    const { slope, u, width } = scan.bars[scan.source];
    const end = (q: number) => point(at(u + q * slope, q, s));
    const bar: Mark = { a: end(scan.ends[0]), b: end(scan.ends[1]), width };
    // Re-centre the pedestrian trajectory on the measured row. Retain
    // individual widths and the offset of every stripe in the new frame.
    const centre = (scan.stripes[0].q + scan.stripes.at(-1)!.q) * 0.5;
    const stripes = scan.stripes.map((p) => ({ ...p, q: p.q - centre }));
    const pose = at(0, centre, s);
    const reach = (side: number) => {
      let reach = 5;
      for (const row of stripes)
        for (const d of [row.start, row.end]) {
          const v = frame(at(d, row.q, pose), { ...r, yaw });
          reach = Math.max(reach, v.q * side + row.width * 0.5 + 0.11);
        }
      return Math.ceil(reach * 100) / 100;
    };
    return {
      ...s,
      ...pose,
      count: stripes.length,
      bar,
      stripes,
      left: reach(-1),
      right: reach(1),
    };
  });
  return {
    ...measurements,
    ...r,
    index,
    profile,
    outer,
    crossings,
    yaw,
    length: Math.hypot(x - r.x, z - r.z),
  };
});
export type Boulevard = (typeof boulevards)[number];
const roads = new Map(boulevards.map((r) => [r.way, r]));
export const mallZebras = new Set(
  data.flatMap((r) => r.crossings.map((c) => c.node)),
);
// The southern crossing continues onto the next OSM way.
export const boulevardWay = (way: number) =>
  way === 183863634 ? boulevards[2] : roads.get(way);
export function boulevard(way: number, p: Point, pad = 0) {
  const road = boulevardWay(way);
  if (!road) return;
  const { u, q } = frame(p, road);
  return u >= -pad && u <= road.length + pad && Math.abs(q) < 15
    ? road
    : undefined;
}
export function kerbWidth(road: Boulevard, u: number, side: number) {
  const [a, b] = road.crossings;
  const start = side > 0 ? a.right : a.left,
    end = side > 0 ? b.right : b.left;
  const outside = Math.max(-u, u - road.length);
  if (outside > 6) {
    const lip = u < 0 ? start : end;
    return lip + (3.12 - lip) * Math.min(1, (outside - 6) / 6);
  }
  const blend = (v: number) => Math.max(0, Math.min(1, (14 - v) / 10));
  const { profile } = road;
  const reach =
    side < 0
      ? 4.93
      : profile
        ? profile.first + ((profile.last - profile.first) * u) / road.length
        : road.outer;
  return (
    reach + (start - reach) * blend(u) + (end - reach) * blend(road.length - u)
  );
}
export function stripeCenters(count: number) {
  return Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
}
export const mallStops = new Set(
  survey.flatMap((r) => r.stops.map((s) => s.id)),
);

type Line = Boulevard["middle"];
export const stripeQ = (line: Line, u: number) => line.q + u * line.slope;

// Stream the same intervals the tyres sample. Preserve phase at the intermediate
// OSM node and on either side of a rendering tile boundary.
export function* paintBands(road: Boulevard) {
  const end = road.length - 6;
  for (const line of [road.left, road.right]) {
    if (line) yield { line, start: 6, end, half: 0.054 };
  }
  const { first, step, size } = road.pattern;
  for (let i = 0, u = first; u - size / 2 < end; i++, u += step) {
    const [a, b] = dashEnds(road.way, i, u - size / 2, u + size / 2);
    const start = Math.max(6, a);
    if (b > start)
      yield {
        line: road.middle,
        start,
        end: Math.min(end, b),
        half: 0.069,
      };
  }
}
export function commercialLane(road: Boulevard, u: number) {
  const path = (v: number) => {
    const center = 0.5 * (stripeQ(road.middle, v) + stripeQ(road.right, v));
    const k = Math.min(1, Math.max(0, Math.min(v, road.length - v) / 18));
    return 1.56 + (center - 1.56) * k * k * (3 - 2 * k);
  };
  const p = at(u, path(u), road);
  p.yaw += Math.atan((path(u + 0.05) - path(u - 0.05)) / 0.1);
  return p;
}
export function mallLocal(m: Mark): Mark {
  const move = ([x, z]: number[]): [number, number] => [
    x - mallOrigin.x,
    z - mallOrigin.z,
  ];
  return { a: move(m.a), b: move(m.b), width: m.width };
}
export const mallBars = boulevards.flatMap((r) =>
  r.crossings.map((z) => z.bar),
);
export const mallMarks: Mark[] = [];
export const mallGrates: Mark[] = [];
const ink = new Map(
  boulevards.map((r) => {
    const local: (Mark & { cutAtStations?: boolean })[] = [];
    const toLocal = ([x, z]: number[]): [number, number] => {
      const { u, q } = frame({ x, z }, r);
      return [u, q];
    };
    const add = (m: Mark) => {
      mallMarks.push(m);
      local.push({ a: toLocal(m.a), b: toLocal(m.b), width: m.width });
    };
    for (const z of r.crossings) {
      for (const p of z.stripes)
        add({
          a: point(at(p.start, p.q, z)),
          b: point(at(p.end, p.q, z)),
          width: p.width,
        });
      add(z.bar);
    }
    for (const { line, start, end, half } of paintBands(r)) {
      const a = stripeQ(line, start),
        b = stripeQ(line, end);
      local.push({
        a: [start, a],
        b: [end, b],
        width: 2 * half,
        cutAtStations: true,
      });
      mallMarks.push({
        a: point(at(start, a, r)),
        b: point(at(end, b, r)),
        width: 2 * half,
      });
    }
    // Keep the original synthetic spacing of the inlets. The mesh and
    // footprint now use one rectangle along the sloping outside edge.
    const drains: Mark[] = [];
    for (let u = 11.5; u < r.length - 6; u += 24) {
      const lip = (x: number) => kerbWidth(r, x, 1) - 0.201;
      const a = u - 0.34,
        b = u + 0.34;
      const width = 0.358;
      drains.push({ a: [a, lip(a)], b: [b, lip(b)], width });
      mallGrates.push({
        a: point(at(a, lip(a), r)),
        b: point(at(b, lip(b), r)),
        width,
      });
    }
    return [
      r.way,
      {
        paint: indexPaint(local),
        area: coverage(local),
        metal: coverage(drains),
      },
    ] as const;
  }),
);
export function mallPaint(r: Boulevard, p: Point) {
  const { u, q } = frame(p, r);
  return ink.get(r.way)!.paint(u, q);
}
export function mallArea(
  r: Boulevard,
  p: Point,
  yaw: number,
  tread: number,
  scale = 1,
) {
  const { u, q } = frame(p, r);
  return ink.get(r.way)!.area(u, q, yaw - r.yaw, tread, 0, scale);
}
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const mallGap = (r: Boulevard, u: number) =>
  Math.min(Math.abs(u), Math.abs(r.length - u)) - 3.25;
export const mallLip = (r: Boulevard, u: number) =>
  0.023 + 0.117 * clamp(mallGap(r, u) / 1.44);
export const mallSlab = (r: Boulevard, u: number, d: number) => {
  const h = mallLip(r, u);
  const tile = h - 0.009 * smooth((d - 0.18) / 0.12);
  return tile + (0.14 - tile) * clamp((d - 0.89) / 1.88);
};
// The crossing pair shares a 14 cm promenade. The shallow strip on
// either side follows the nearer carriageway, including at the taper.
export function mallFoot(p: Point, index: number) {
  let h = 0.14;
  for (let i = index; i < index + 2; i++) {
    const r = boulevards[i];
    const { u, q } = frame(p, r);
    const depth = Math.abs(q) - kerbWidth(r, u, Math.sign(q));
    if (depth <= -0.1) return 0.002;
    // The sole spans the sloping kerb return at the end of the
    // carriageway. Blend over the contact width of the shoe.
    const blend = smooth((depth + 0.1) / 0.2);
    h = Math.min(h, 0.002 + blend * (mallSlab(r, u, depth) - 0.002));
  }
  return h;
}
export function mallContact(
  r: Boulevard,
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p, r),
    side = Math.sign(q);
  const heading = yaw - r.yaw;
  if (q > 3)
    grateContact(
      ink.get(r.way)!.metal,
      u,
      q,
      heading,
      patch,
      tread,
      steer,
      scale,
    );
  if (!side || mallGap(r, u) > 3.2) return;
  const lip = (x: number) => kerbWidth(r, x, side);
  const d = Math.abs(q) - lip(u);
  // Include a full projected tyre on either side of the ramp.
  if (d < -0.44 || d > 6.24) return;
  const fade = (x: number) => smooth((3.2 - mallGap(r, x)) / 1.76);
  const height = (x: number, y: number) => {
    const depth = y * side - lip(x);
    return (
      mallSlab(r, x, depth) *
      smooth((depth + 0.2) / 0.4) *
      fade(x) *
      smooth((6 - depth) / 3)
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
    height,
    fade(u) * smooth((6 - d) / 3),
  );
}

// Extend the outer ends to the nearest complete generic three-metre
// panel so the painted crossing straddles the node without a seam.
export const approachEdges = [19415, 19423, 72334, 79975];
export const joinsAtEnd = (i: number) => i === 1 || i === 2;
export function extension(i: number, length: number) {
  return joinsAtEnd(i) ? 12 : length - Math.floor((length - 12) / 3) * 3;
}
export function replacedMall(i: number, mid: number, length: number) {
  const k = approachEdges.indexOf(i);
  return k >= 0 && (joinsAtEnd(k) ? mid : length - mid) < extension(k, length);
}
