import { angle, width, type Network } from "../../core/network.ts";
import { hoyaCrossing } from "../../core/hoya-landing.ts";

// Two-way streets whose ordinary pavements use the 2.10 m section.
// Dedicated frontage meshes, stops, raised crossings and junctions
// retain their own end treatments.
const streets = new Set([
  32005222, // Guillermo Santana Rivero
  40890551, // Hoya del Enamorado, south of the park
  325014761,
  32880557, // Lomo La Plana
  40619370, // Parque Central
  325008492,
  325008479,
  190436821, // Ataulfo Argenta, Falla, Arrieta
]);
export function pavementJoint(net: Network, edge: number) {
  const road = net.way(edge);
  if (!streets.has(road[0]) || road[4] || road[8] || road[9]) return;
  const node = net.to(edge);
  const arms = net.levels?.around(node);
  if (
    arms?.length !== 2 ||
    (net.controls.has(node) && !hoyaCrossing(node)) ||
    net.devices.nodes.has(node)
  )
    return;
  const next = arms[0] === -edge ? arms[1] : arms[0];
  if (net.way(next)[0] !== road[0] || Math.abs(next) === Math.abs(edge)) return;
  // The ring has its own flare and kerb returns.
  if (
    road[0] === 32005222 &&
    (Math.abs(edge) >= 19712 || Math.abs(next) >= 19712)
  )
    return;
  const shortest = Math.min(net.len(edge), net.len(next));
  if (shortest < 5.4) return;
  const bend = angle(net.segment(next).yaw - net.segment(edge).yaw);
  if (Math.abs(bend) > 0.55) return;
  const slope = -Math.tan(bend / 2);
  if (Math.abs(slope) * (width(road) / 2 + 2.1) > 2.35) return;
  return slope;
}

// Fade over three metres so a short last panel cannot fold back on
// itself. Both sides of the joint use the same local bisector.
export function jointStation(
  d: number,
  l: number,
  q: number,
  start: number | undefined,
  end: number | undefined,
) {
  return (
    d +
    q *
      ((start ?? 0) * Math.max(0, 1 - d / 3) +
        (end ?? 0) * Math.max(0, 1 - (l - d) / 3))
  );
}
