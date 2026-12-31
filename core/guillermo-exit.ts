import type { Network, Pose } from "./network.ts";
import { path } from "./ring-lanes.ts";

// Leaving the outside lane at Fernando Giménez Navarro. The motorway
// below is independent. The first 2.77 m of the avenue still lie in the
// roundabout. Offsetting each link separately doubles back over the nose.
const outgoing = [21757, 21758, -19713, -19712, -19711];
const incoming = [19711, 19712, 19713, 228927];
type Pair = [number, number];
const handle = (p: Pose, d: number): Pair => [
  p.x + Math.cos(p.yaw) * d,
  p.z + Math.sin(p.yaw) * d,
];
function fit(net: Network, entry: boolean) {
  const route = entry ? incoming : outgoing;
  const a = net.point(route[0], 0.5, true),
    b = net.point(route.at(-1)!, entry ? 1 : 0.5, true);
  const arc = path(
    [
      [
        handle(a, 0),
        handle(a, entry ? 8.8 : 7.6),
        handle(b, entry ? -8.35 : -7),
        handle(b, 0),
      ],
    ],
    (x, z) => ({ x, z }),
  );
  const shifts = new Map<number, number>();
  let span = -net.len(route[0]) / 2;
  for (const e of route) {
    shifts.set(e, span);
    span += net.len(e);
  }
  if (!entry) span -= net.len(-19711) / 2;
  const extra = span - arc.lengthMetres;
  return (edge: number, t: number) => {
    const u = (shifts.get(edge)! + net.len(edge) * t) / span;
    if (u < 0 || u > 1) return;
    // Ease the excess map length out gradually. The derivative is one at
    // both tangencies, so entry, exit and residual travel across a node
    // all use the same physical speed.
    const s = u * span - extra * u * u * (3 - 2 * u);
    const scale = 1 / (1 - (6 * u * (1 - u) * extra) / span);
    const pose = arc(s);
    const prev = arc(s - 0.14),
      next = arc(s + 0.14);
    pose.yaw = Math.atan2(next.z - prev.z, next.x - prev.x);
    return { ...pose, scale, radius: entry ? 8 : 6 };
  };
}
const curves = new WeakMap<Network, ReturnType<typeof fit>>();
export function guillermoExit(net: Network, edge: number, t: number) {
  if (!outgoing.includes(edge)) return;
  let at = curves.get(net);
  if (!at) curves.set(net, (at = fit(net, false)));
  return at(edge, t);
}

// Approaching from the avenue, join the ring after the yield line. Cars
// already circulating must keep their own lane over the very same link.
const entries = new WeakMap<Network, ReturnType<typeof fit>>();
export function guillermoEntry(
  net: Network,
  edge: number,
  t: number,
  from?: number,
) {
  if (!incoming.includes(edge) || (edge === 228927 && from !== 19713)) return;
  let at = entries.get(net);
  if (!at) entries.set(net, (at = fit(net, true)));
  return at(edge, t);
}
export function approachLink(i: number) {
  return (i >= 19711 && i <= 19713) || i === 228927;
}

export function guillermoLink(i: number) {
  return (
    approachLink(i) ||
    (i >= 21757 && i <= 21758) ||
    (i >= -19713 && i <= -19711)
  );
}
