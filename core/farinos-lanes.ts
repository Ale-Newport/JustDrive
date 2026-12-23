import { farinos, farinosRing, farinosClip } from "./farinos.ts";
import { path } from "./ring-lanes.ts";
import type { Network, Pose } from "./network.ts";

import { circleGap, type Link } from "./circle-gap.ts";
const cache = new WeakMap<Network, Map<number, Link>>();
// Cubic handles in metres along the tangents at the pavement cuts
// and circulating lane. The graph still decides which exit to take.
const handles: Record<number, [number, number]> = {
  1415458139: [6, 12.5],
  32005844: [11.5, 6.5],
  31545092: [6.5, 10.75],
  31545102: [10, 4],
  824199619: [4, 11.5],
  38062339: [11, 7],
  197021776: [6, 11],
  1332411819: [9.25, 4.25],
};
export function farinosLinks(net: Network) {
  const known = cache.get(net);
  if (known) return known;
  const links = new Map<number, Link>();
  const nearby = [...net.near(farinos.x, farinos.z, 74)];
  const ring = nearby.filter((i) => farinosRing.has(net.way(i)[0]));
  for (const [key, [a, b]] of Object.entries(handles)) {
    const id = Number(key);
    const edges = nearby.filter(
      (i) => net.way(i)[0] === id && farinosClip(id, net.point(i)),
    );
    const first = edges.find(
      (i) => !edges.some((j) => net.to(j) === net.from(i)),
    );
    if (!first) continue;
    const chain = [first];
    while (chain.length < edges.length) {
      const n = edges.find((i) => net.from(i) === net.to(chain.at(-1)!));
      if (!n || chain.includes(n)) break;
      chain.push(n);
    }
    const last = chain.at(-1)!;
    const before =
      ring.find((i) => net.to(i) === net.from(first)) ??
      nearby.find((i) => net.to(i) === net.from(first));
    const after =
      ring.find((i) => net.from(i) === net.to(last)) ??
      nearby.find(
        (i) =>
          net.from(i) === net.to(last) &&
          (id !== 38062339 || net.way(i)[0] === 824199620),
      );
    if (!after || (!before && id !== 824199619)) continue;
    const start = id === 824199619 ? -afterEast(net, nearby, first) : before!;
    if (!start) continue;
    const p = net.point(start, 1, true),
      q = net.point(after, 0, true);
    const handle = (p: Pose, s: number): [number, number] => [
      p.x + Math.cos(p.yaw) * s,
      p.z + Math.sin(p.yaw) * s,
    ];
    const curve = path(
      [[handle(p, 0), handle(p, a), handle(q, -b), handle(q, 0)]],
      (x, z) => ({ x, z }),
    );
    const ratio =
      curve.lengthMetres / chain.reduce((sum, i) => sum + net.len(i), 0);
    const entry = farinosRing.has(net.way(after)[0]) ? id : 0;
    let hold = curve.lengthMetres;
    if (entry)
      while (hold > 0 && radialDistance(curve(hold)) < 6.4) hold -= 0.1;
    let offset = 0;
    for (const i of chain) {
      const s = offset,
        length = net.len(i) * ratio;
      links.set(i, {
        length,
        entry,
        merge: bearing(q),
        back: curve.lengthMetres - hold,
        hold: hold - s,
        position: (t) => curve(s + length * t),
      });
      offset += length;
    }
  }
  cache.set(net, links);
  return links;
}
function afterEast(net: Network, nearby: number[], first: number) {
  // At the eastern end the two directions still share a two-way edge.
  return (
    nearby.find(
      (i) => net.way(i)[0] === 824199620 && net.from(i) === net.from(first),
    ) ?? 0
  );
}
export function farinosLink(net: Network, edge: number) {
  return handles[net.way(edge)[0]] ? farinosLinks(net).get(edge) : undefined;
}

const [cx, cz, divider] = farinos.lane;
const outer = divider + 2.03;
function bearing(p: Pose) {
  return Math.atan2(p.z - cz, p.x - cx);
}
function radialDistance(p: Pose) {
  return Math.hypot(p.z - cz, p.x - cx) - outer;
}
export const farinosGap = circleGap(farinosRing, farinosLink, bearing, outer);
