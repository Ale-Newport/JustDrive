import { indexPaint } from "./markings.ts";
import survey from "./juan-carlos.json";
import type { Network, Point, Pose } from "./network.ts";
import type { Patch } from "./surface.ts";
import type { Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { at, frame } from "./light-frame.ts";
import { albahacaSlab, rampSupport } from "./albahaca-norte.ts";
import { blend, ease, groundProfile, interpolate } from "./profile.ts";

// The two axes run in opposite directions. Each entry is a cut on an
// existing straight, in the local coordinates of the corresponding axis.
// Keep the full transverse vector at the seam (a heading error of 0.4°
// would otherwise open a visible wedge at the uphill kerb).
const cuts = [
  {
    way: 31538779,
    from: -71.860819,
    to: 91.488108,
    q: -0.382614,
    delta: 0.00430479,
    edge: 19388,
  },
  {
    way: 246155244,
    from: -118.679725,
    to: 94,
    q: -0.026042,
    delta: 0.0068537,
    edge: 100014,
  },
];
type Section = (typeof cuts)[number] & {
  axis: Pose;
  node: number;
  mid: number;
  setback: number;
  marks: Mark[];
  ref: number;
  pole: Pose;
  divider: (u: number, j: number) => number;
  profile: ReturnType<typeof groundProfile<Network>>;
};
const endBlend = (r: (typeof cuts)[number], u: number) =>
  ease(u, r.from, r.from + 15) * ease(u, r.to, r.to - 15);
export function juanBand(r: Section, u: number) {
  const first = r.divider(u, 0),
    last = r.divider(u, 1);
  // Extrapolate half a lane beyond the outside wheel tracks. Widths at
  // the shoulders and the kerb tapers are estimates, not survey points.
  const share = endBlend(r, u);
  const mid = blend(u < r.from + 15 ? r.q : 0, (first + last) / 2, share);
  const half = blend(4.68, 1.5 * (last - first), share);
  return { mid, half };
}
export function juanPoint(r: Section, u: number, q: number) {
  const delta = r.delta * ease(u, r.from + 12, r.from);
  return at(
    u - Math.sin(delta) * (q - r.q),
    r.q + Math.cos(delta) * (q - r.q),
    r.axis,
  );
}
export const juanOpening = (r: Section, u: number, side: number) =>
  r.ref === 403 && side > 0 && (Math.abs(u) < 2.5 || Math.abs(u + 54.5) < 2.55);
export const juanRoads: Section[] = cuts.map((cut, i) => {
  const [x, z, yaw] = survey.axes[i],
    axis = { x, z, yaw };
  const { bar, zebra, stripes, dividers } = survey.current[i];
  const mid = (zebra[0] + zebra[1]) / 2;
  const divider = (u: number, j: number) => {
    const [m, b] = dividers[j].line;
    return m * u + b;
  };
  const marks: Mark[] = stripes.map((q) => ({
    a: [zebra[0], q],
    b: [zebra[1], q],
    width: 0.5,
  }));
  const stop = (bar[0] + bar[1]) / 2;
  marks.push({
    a: [stop, stripes[0] - 0.56],
    b: [stop, stripes.at(-1)! + 0.56],
    width: bar[1] - bar[0],
  });
  for (const [j, d] of dividers.entries())
    for (const [a, b] of d.marks)
      marks.push({
        a: [a, divider(a, j)],
        b: [b, divider(b, j)],
        width: i && j ? 0.22 : 0.145,
      });
  const signal = survey.points.find(([n]) => n === survey.nodes[i])!;
  const setback = frame({ x: signal[1], z: signal[2] }, axis).u - bar[0];
  const [, px, pz] = survey.points.find(([n]) => n === survey.platforms[i])!;
  const section = {
    ...cut,
    axis,
    node: survey.nodes[i],
    mid,
    setback,
    marks,
    ref: 403 + i,
    pole: { x: px, z: pz, yaw },
    divider,
    profile: groundProfile<Network>(
      Math.floor(cut.from / 5) * 5,
      Math.ceil(cut.to / 5) * 5,
      (u) => at(u, 0, axis),
    ),
  };
  const { u, q } = frame(section.pole, axis),
    band = juanBand(section, u);
  // The mapped point for 404 lies on the kerb. Keep the post on the walk.
  section.pole = at(u, Math.max(q, band.mid + band.half + 0.53), axis);
  return section;
});
const stripes = juanRoads.map((r) => indexPaint(r.marks));
export function juanLevel(p: Point, node: number) {
  const road = juanSignal(node);
  if (!road) return;
  const { u, q } = frame(p, road.axis);
  const { mid, half } = juanBand(road, u);
  const depth = Math.abs(q - mid) - half;
  if (depth >= 0) return albahacaSlab(u - road.mid, depth);
  return depth > -0.065 || stripes[road.ref - 403](u, q) ? 0.018 : 0.002;
}
export function juanWalk(road: Section) {
  const { mid, half } = juanBand(road, road.mid);
  return { mid, span: 2 * half + 2.6 };
}
const ink = juanRoads.map((r) => coverage(r.marks));
export const juanWay = (way: number) =>
  way === 31538779
    ? juanRoads[0]
    : way === 246155244
      ? juanRoads[1]
      : undefined;
// At Camelia and Cerraja the closest centreline can switch while a
// wheel is still on the avenue. Keep the kerbs and paint active without
// moving the lane guide or the route of the intersecting street.
export function juanSurface(way: number, p: Point) {
  const road =
    way === 159554251 || way === 313006474 ? juanRoads[0] : juanWay(way);
  if (!road) return;
  const { u, q } = frame(p, road.axis);
  if (u >= road.from - 4 && u <= road.to + 4 && Math.abs(q) <= 10) return road;
}
export const juanSignal = (node?: number) =>
  node === survey.nodes[0]
    ? juanRoads[0]
    : node === survey.nodes[1]
      ? juanRoads[1]
      : undefined;
export const juanBar = (edge: number) =>
  edge === 19388
    ? juanRoads[0].setback
    : edge === 100014
      ? juanRoads[1].setback
      : undefined;
export function juanTrim(i: number, length: number) {
  if (i === 125291) return { start: 8.6, end: length };
  if (i === 57020) return { start: 0, end: length - 8.5 };
  if (i === 19387) return { start: 0, end: 24 };
  if (i === 100015) return { start: 94, end: length };
  if ((i >= 19388 && i <= 19390) || (i >= 100012 && i <= 100014))
    return { start: 0, end: 0 };
}
export function juanLane(road: Section, p: Pose) {
  const { u } = frame(p, road.axis);
  if (u <= road.from || u >= road.to) return;
  const lane = (d: number) => {
    const { mid, half } = juanBand(road, d);
    return juanPoint(road, d, mid + (half * 2) / 3);
  };
  const a = lane(u - 0.1),
    b = lane(u + 0.1);
  return { ...lane(u), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
}
export function juanHeight(net: Network, x: number, z: number, base: number) {
  for (const road of juanRoads) {
    const { u, q } = frame({ x, z }, road.axis);
    const weight = ease(Math.abs(q), 9.2, 6.1) * endBlend(road, u);
    if (!weight) continue;
    const h = interpolate(road.profile(net), u);
    return blend(base, h - 0.016 * q, weight);
  }
  return base;
}
export function juanSupport(
  road: Section,
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.196,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p, road.axis);
  if (u < road.from || u > road.to) return;
  const { mid, half } = juanBand(road, u);
  const angle = yaw - road.axis.yaw;
  rampSupport(u - road.mid, q - mid, half, angle, patch, tread, steer, scale);
  const share = ink[road.ref - 403](u, q, angle + steer, tread, 0, scale);
  if (!share) return;
  patch.paintShare = Math.max(share, patch.paintShare ?? 0);
  patch.height = (patch.rise ?? 0) + 0.001 * patch.paintShare;
  if (patch.paintShare >= 0.5) patch.material = "paint";
}
export const juanWalls = juanRoads.map((road) => {
  const walls = [];
  for (const side of [-1, 1]) {
    const lip = (u: number) => {
      const { mid, half } = juanBand(road, u);
      return juanPoint(road, u, mid + side * half);
    };
    const n = Math.ceil((road.to - road.from) * 2.5);
    for (let j = 0; j < n; j++) {
      const u = blend(road.from, road.to, j / n),
        v = blend(road.from, road.to, (j + 1) / n),
        m = (u + v) / 2;
      const height = albahacaSlab(m - road.mid, 0);
      if (height < 0.072 || juanOpening(road, m, side)) continue;
      const p = lip(u),
        q = lip(v),
        length = Math.hypot(q.x - p.x, q.z - p.z),
        tx = (q.x - p.x) / length,
        tz = (q.z - p.z) / length;
      walls.push({
        x: p.x,
        z: p.z,
        tx,
        tz,
        nx: side * tz,
        nz: -side * tx,
        length,
        height,
      });
    }
  }
  return walls;
});
