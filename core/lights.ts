import data from "./signals.json";
import type { Network, Point } from "./network.ts";

export const { sites, plan } = data;
export const [central, feloWest, feloEast, escaleritasWest, escaleritasEast] =
  sites;
export type Site = (typeof sites)[number];
const byNode = new Map(sites.map((s) => [s.node, s]));
const byWay = new Map(sites.map((s) => [s.way, s]));
export function signalPlan(node?: number) {
  return node ? byNode.get(node) : undefined;
}
export function frame(p: Point, s = central) {
  const c = Math.cos(s.yaw),
    d = Math.sin(s.yaw),
    x = p.x - s.x,
    z = p.z - s.z;
  return { u: c * x + d * z, q: c * z - d * x };
}
export function at(u: number, q: number, s = central) {
  const c = Math.cos(s.yaw),
    d = Math.sin(s.yaw);
  return { x: s.x + c * u - d * q, z: s.z + d * u + c * q, yaw: s.yaw };
}
export function signalSite(net: Network) {
  const n = net.nearest(at(-58, 0), 4, true);
  if (n.edge && net.way(n.edge)[0] === central.way && n.d < 1)
    return { edge: n.edge, t: n.t };
}
export function setback(s: Site | undefined, i: number) {
  return s ? (i < 0 && s.opposite ? s.opposite : -s.stop) : 1.96;
}
type Mark = { lo: number; hi: number; left: number; right: number };
const markings = new Map<Site, Mark[]>();
for (const s of sites) {
  const lines: Mark[] = [];
  function rect(lo: number, hi: number, left: number, right: number) {
    lines.push({ lo, hi, left, right });
  }
  for (const u of s.rows)
    for (const q of s.dots) rect(u - 0.25, u + 0.25, q - 0.25, q + 0.25);
  rect(s.stop - 0.2, s.stop + 0.2, s.opposite ? 0 : -3.12, 3.12);
  if (s.opposite) {
    rect(s.opposite - 0.2, s.opposite + 0.2, -3.12, 0);
    rect(-28, s.stop, -0.073, 0.073);
    rect(s.opposite, 23, -0.073, 0.073);
    for (const u of [-63.3, -56.4, -47.8, -33.2, -17.7, -3.1])
      rect(u - 0.085, u + 0.085, 3.12, 5.3);
    for (let u = -80; u < -4; u += 2.5) rect(u, u + 1, 3.06, 3.18);
  }
  markings.set(s, lines);
}
export function signalMarks(s: Site) {
  return markings.get(s)!;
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
    green = s === central ? 21 : 31;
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
const centre = (s: Site) => (s.rows[0] + s.rows[1]) / 2;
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
  const a = at(centre(west), margin, west),
    b = at(centre(east), west === east ? -margin : margin, east);
  const duration = Math.hypot(a.x - b.x, a.z - b.z) / 1.26;
  paths.set(west, { a, b, duration, owner: true });
  if (east !== west) paths.set(east, { a, b, duration, owner: false });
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
  return {
    x: a.x + k * (b.x - a.x),
    z: a.z + k * (b.z - a.z),
    yaw: Math.atan2(b.z - a.z, b.x - a.x),
  };
}
