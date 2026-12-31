import type { Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import type { Network, Point } from "./network.ts";
import { support, type Patch } from "./surface.ts";

// The two crossing nodes on Calle de la Hoya del Enamorado south of
// the park. The 3.24 m zebra is the existing model width. The dropped
// kerb, tactile strip and slope are estimates, not surveyed profiles.
export const hoyaCrossing = (node: number) => node === 27324 || node === 27325;
export const approachSpan = 3;
export const footway = 2.1;
export const halfStreet = 3.12;
export const lowEnd = 1.65;
export const highEnd = 2.52;
export const rampEdge = 0.22;
export function dropLevel(u: number, over: number) {
  if (over <= 0 || over > footway) return 0;
  const transition = Math.min(
    1,
    Math.max(0, (Math.abs(u) - lowEnd) / (highEnd - lowEnd)),
  );
  const flat =
    0.018 + 0.104 * Math.min(1, Math.max(0, (over - rampEdge) / 1.34));
  return flat + transition * ((over <= rampEdge ? 0.144 : 0.122) - flat);
}

function site(net: Network, node: number) {
  const into = node === 27324 ? 26555 : 26556;
  const a = net.segment(into).yaw,
    b = net.segment(into + 1).yaw;
  const yaw = (a + b) / 2,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const h = (b - a) / 2,
    cos = Math.cos(h),
    sin = Math.sin(h);
  const origin = net.node(node);
  const lip = (u: number, side: number) =>
    (halfStreet + side * Math.abs(u) * sin) / cos;
  // Paint follows each road axis and is clipped at the bisector. Geometry
  // and tyre contact take the same parallelograms including their ends.
  const bands: (Mark & { cutAtStations: true })[] = [];
  for (const q of [-2.55, -1.53, -0.51, 0.51, 1.53, 2.55]) {
    const at = (u: number): [number, number] => [
      u,
      (q + Math.abs(u) * sin) / cos,
    ];
    for (const u of [-1.62, 0])
      bands.push({
        a: at(u),
        b: at(u + 1.62),
        width: 0.52 / cos,
        cutAtStations: true,
      });
  }
  const paint = coverage(bands);
  function local(p: Point) {
    const dx = p.x - origin.x,
      dz = p.z - origin.z;
    return { u: c * dx + s * dz, q: c * dz - s * dx };
  }
  return {
    ...origin,
    yaw,
    lip,
    local,
    bands,
    world(u: number, q: number) {
      return { x: origin.x + u * c - q * s, z: origin.z + u * s + q * c };
    },
    point(u: number, side: number, over: number) {
      const q = side * (lip(u, side) + over / cos);
      return { x: origin.x + u * c - q * s, z: origin.z + u * s + q * c };
    },
    station(d: number, side: number, over: number) {
      return d * cos - side * (halfStreet + over) * sin;
    },
    level(p: Point) {
      const { u, q } = local(p);
      if (Math.abs(u) > 7) return;
      const side = Math.sign(q);
      return dropLevel(u, (Math.abs(q) - lip(u, side)) * cos);
    },
    support(
      p: Point,
      heading: number,
      tread: number,
      steer: number,
      scale: number,
      patch: Patch,
    ) {
      const { u, q } = local(p);
      if (Math.abs(u) < 1.9 && Math.abs(q) < 3.2) {
        const share = paint(u, q, heading + steer - yaw, tread, 0, scale);
        if (share > 0) {
          if (share >= 0.5) patch.material = "paint";
          patch.paintShare = share;
          patch.height = 0.001 * share;
        }
      }
      if (Math.abs(u) > 8 || Math.abs(q) < 2.4 || Math.abs(q) > 5.9) return;
      const side = Math.sign(q);
      const edge = (x: number) => lip(x, side);
      const fade = Math.min(1, 8 - Math.abs(u));
      const rise = (x: number, y: number) =>
        dropLevel(x, (side * y - edge(x)) * cos) *
        Math.min(1, Math.max(0, 8 - Math.abs(x)));
      if ((side * q - edge(u)) * cos > footway) return;
      support(
        u,
        q,
        heading - yaw,
        patch,
        tread,
        steer,
        scale,
        edge,
        rise,
        fade,
      );
    },
  };
}
export type HoyaLanding = ReturnType<typeof site>;
const ramps = new WeakMap<Network, Map<number, HoyaLanding>>();
export function hoyaLanding(net: Network, node: number) {
  if (!hoyaCrossing(node)) return;
  let cache = ramps.get(net);
  if (!cache) ramps.set(net, (cache = new Map()));
  let s = cache.get(node);
  if (!s) cache.set(node, (s = site(net, node)));
  return s;
}
export function nearLanding(net: Network, p: Point) {
  for (let node = 27324; node <= 27325; node++) {
    const s = hoyaLanding(net, node)!;
    if (Math.abs(p.x - s.x) < 12 && Math.abs(p.z - s.z) < 12) return s;
  }
}
