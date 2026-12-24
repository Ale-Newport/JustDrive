import { juanBar } from "./juan-carlos.ts";
import {
  at,
  frame,
  sites,
  central,
  centralLip,
  feloEast,
  feloWest,
  escaleritasEast,
  escaleritasWest,
  type Site,
} from "./light-frame.ts";
export * from "./light-frame.ts";
import { avenueFoot } from "./paseo.ts";
import walk from "./central-walk.json";
import { coverage } from "./paint-area.ts";
import type { Mark as Stroke } from "./markings.ts";
import type { Network, Point } from "./network.ts";
import { crossSection, avenues, avenuePlan } from "./avenue.ts";
const [[u0, q0], [u1, q1]] = avenuePlan.ramp;
// The signal node and both approach bearings come from OSM. Paint is
// obscured by the canopy here, so all transverse extents are estimates.
export const slipSignal: Site = {
  ...at(u1, q1, escaleritasEast),
  yaw: escaleritasEast.yaw + Math.atan2(q1 - q0, u1 - u0),
  way: 32004980,
  node: 4301852127,
  rows: [-1.6, 1.6],
  stop: -2.98,
  dots: [-1.49, -0.49, 0.51, 1.51, 2.51, 3.51],
};
const crossings = [...sites, slipSignal];
const byNode = new Map(crossings.map((s) => [s.node, s]));
const byWay = new Map(crossings.map((s) => [s.way, s]));
export function signalPlan(node?: number) {
  return node ? byNode.get(node) : undefined;
}
export function signalSite(net: Network, night = false) {
  const n = net.nearest(at(night ? 61 : -58, 0), 4, true);
  if (n.edge && net.way(n.edge)[0] === central.way && n.d < 1)
    return night
      ? net.way(n.edge)[4]
        ? undefined
        : { edge: -n.edge, t: 1 - n.t }
      : { edge: n.edge, t: n.t };
}
export function setback(s: Site | undefined, i: number) {
  return s ? (i < 0 && s.opposite ? s.opposite : -s.stop) : 1.96;
}
export function barHalf(s: Site, dir: number) {
  const track = avenues.find((a) => a.site === s);
  if (track) return track.survey.bars[track.survey.stop].width * 0.5;
  return s === central
    ? walk.bars[dir < 0 ? 1 : 0] / 2
    : s === slipSignal
      ? 0.186
      : 0.2;
}
// Reserve the leading paint edge when approaching a stop. Unmapped
// controls retain their default clearance to the node.
export function stopEdge(s: Site | undefined, dir: number) {
  return s
    ? setback(s, dir) + barHalf(s, dir)
    : (juanBar(dir) ?? setback(s, dir));
}
export const crossingLimits = [
  Math.min(...walk.dots[0].map((m) => m.lo)),
  Math.max(...walk.dots[1].map((m) => m.hi)),
];
export const blueBays = [-15.19, -10.41, -5.7];
type Mark = {
  lo: number;
  hi: number;
  left: number;
  right: number;
  blue?: boolean;
};
const markings = new Map<Site, Mark[]>();
for (const s of crossings) {
  const lines: Mark[] = [];
  function rect(lo: number, hi: number, left: number, right: number) {
    lines.push({ lo, hi, left, right });
  }
  if (s === slipSignal) {
    for (const q of s.dots) rect(s.rows[0], s.rows[1], q - 0.245, q + 0.245);
    rect(s.stop - 0.186, s.stop + 0.186, -1.89, 3.83);
    markings.set(s, lines);
    continue;
  }
  const track = avenues.find((a) => a.site === s);
  if (track) {
    for (const { lo, hi, q, width } of track.signal.stripes)
      rect(lo, hi, q - width / 2, q + width / 2);
    const { u, width, start, end } = track.survey.bars[track.survey.stop];
    rect(u - width / 2, u + width / 2, start, end);
    markings.set(s, lines);
    continue;
  }
  const dots = s.dots;
  if (s === central) {
    for (const row of walk.dots)
      for (const { lo, hi, left, right } of row) rect(lo, hi, left, right);
  } else
    for (const u of s.rows)
      for (const q of dots) rect(u - 0.25, u + 0.25, q - 0.25, q + 0.25);
  rect(
    s.stop - barHalf(s, 1),
    s.stop + barHalf(s, 1),
    s.opposite ? 0 : -3.12,
    3.12,
  );
  if (s.opposite) {
    rect(s.opposite - barHalf(s, -1), s.opposite + barHalf(s, -1), -3.12, 0);
    rect(-29.9, s.stop, -0.073, 0.073);
    rect(s.opposite, 25.5, -0.073, 0.073);
    for (const u of [-63.3, -56.4, -47.8, -33.2, -17.7, -3.1])
      rect(u - 0.085, u + 0.085, 3.12, centralLip(u, 1) - 0.034);
    for (const { lo, hi } of walk.dashes)
      rect(lo, hi, walk.q - 0.06, walk.q + 0.06);
    // Blue paint and its white pictogram have one surface response.
    for (const u of blueBays)
      lines.push({
        lo: u - 2.27,
        hi: u + 2.27,
        left: 3.34,
        right: 5.1,
        blue: true,
      });
  }
  markings.set(s, lines);
}
export function signalMarks(s: Site) {
  return markings.get(s)!;
}
export function signalLines(s: Site): (Stroke & { blue?: boolean })[] {
  return signalMarks(s).map(({ lo, hi, left, right, blue }) => ({
    blue,
    a: [lo, (left + right) / 2],
    b: [hi, (left + right) / 2],
    width: right - left,
  }));
}
const painted = new Map(crossings.map((s) => [s, coverage(signalLines(s))]));
export function signalArea(
  s: Site,
  p: Point,
  yaw: number,
  tread: number,
  scale = 1,
) {
  const { u, q } = frame(p, s);
  return painted.get(s)!(u, q, yaw - s.yaw, tread, 0, scale);
}
export function nearbySignal(way: number, p: Point) {
  const s = byWay.get(way);
  if (
    s &&
    Math.abs(p.x - s.x) < 25 &&
    Math.abs(p.z - s.z) < (s === central ? 85 : 11)
  )
    return s;
}
export function marked(s: Site, p: Point) {
  const { u, q } = frame(p, s);
  return signalMarks(s).some(
    (m) => u >= m.lo && u <= m.hi && q >= m.left && q <= m.right,
  );
}
// Training cycles. No municipal timing or demand data are supplied by OSM.
export function lightTime(s: Site, time: number) {
  const cycle = s === central ? 46 : 58,
    green = s === central ? 21 : s === feloWest || s === feloEast ? 33 : 31;
  const t = ((time % cycle) + cycle) % cycle;
  return {
    t,
    green,
    color:
      t < green
        ? ("red" as const)
        : t < cycle - 3
          ? ("green" as const)
          : ("amber" as const),
  };
}
const centre = (s: Site) => {
  const row = avenues.find((a) => a.site === s)?.signal;
  return row ? (row.lo + row.hi) / 2 : (s.rows[0] + s.rows[1]) / 2;
};
const paths = new Map<
  Site,
  { a: Point; b: Point; duration: number; owner: boolean }
>();
for (const [west, east] of [
  [central, central],
  [feloWest, feloEast],
  [escaleritasWest, escaleritasEast],
]) {
  const margin = west === east ? 6.1 : 4.15;
  const outside = (s: Site) => {
    const a = avenues.find((a) => a.site === s);
    return a
      ? crossSection(a, centre(s)).right + 0.68
      : s === escaleritasEast
        ? 5.04
        : margin;
  };
  const a = at(centre(west), outside(west), west),
    b = at(centre(east), west === east ? -margin : outside(east), east);
  const duration = Math.hypot(a.x - b.x, a.z - b.z) / 1.26;
  paths.set(west, { a, b, duration, owner: true });
  if (east !== west) paths.set(east, { a, b, duration, owner: false });
}
paths.set(slipSignal, {
  a: at(0, 4.76, slipSignal),
  b: at(0, -2.61, slipSignal),
  duration: 7.37 / 1.26,
  owner: true,
});
export function passagePlan(s: Site) {
  return {
    cycle: s === central ? 46 : 58,
    start: 2,
    duration: paths.get(s)!.duration,
  };
}
export function progress(s: Site, time: number) {
  const { t } = lightTime(s, time),
    { duration } = paths.get(s)!;
  const k = (t - 2) / duration;
  return k >= 0 && k < 1 ? k : null;
}
export function traverse(s: Site, k: number) {
  const { a, b, owner } = paths.get(s)!;
  if (!owner) return;
  const p = {
    x: a.x + k * (b.x - a.x),
    distanceWalked: k * Math.hypot(b.x - a.x, b.z - a.z),
    z: a.z + k * (b.z - a.z),
    yaw: Math.atan2(b.z - a.z, b.x - a.x),
  };
  return s === feloWest
    ? {
        ...p,
        style: 14,
        walking: true,
        progress: k,
        elevation: avenueFoot(p),
      }
    : p;
}
