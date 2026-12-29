// Path and steering used by the free runs and the mixed traffic trial.
import { frame, at } from "../core/light-frame.ts";
import { angle, clamp } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { barryRoute, barryTurns } from "../core/barry-lanes.ts";
export const segment = (edge) => ({
  edge,
  length: net.len(edge),
  position: (t) => net.point(edge, t, true),
});
export function extend(route, before, after) {
  const edges = [...before.map(segment), ...route.edges, ...after.map(segment)];
  const length = edges.reduce((s, e) => s + e.length, 0);
  const position = (s) => {
    for (const e of edges) {
      if (s <= e.length) return e.position(s / e.length);
      s -= e.length;
    }
    return edges.at(-1).position(1);
  };
  return {
    ...route,
    position,
    length,
    edges,
    stop:
      route.stop === undefined
        ? undefined
        : route.stop + before.reduce((s, id) => s + net.len(id), 0),
  };
}
export function barryRoutes() {
  const legs = {
    W: [57014, 57015],
    S: [228909, 228910, 228911, 228912],
    E: [-89703],
  };
  return barryTurns.map((key) => {
    const route = barryRoute(net, key);
    const before = legs[key[0]].map((n) => -n).reverse();
    const after = legs[key[1]];
    const approach = (edge) =>
      Math.abs(edge) === 57015
        ? {
            edge,
            length: 21,
            position: (t) =>
              net.point(
                edge,
                edge > 0
                  ? (t * 21) / net.len(edge)
                  : 1 - ((1 - t) * 21) / net.len(edge),
                true,
              ),
          }
        : segment(edge);
    return extend(
      {
        ...route,
        pilar: key,
        edges: [
          ...before.map(approach),
          ...route.edges,
          ...after.map(approach),
        ],
      },
      [],
      [],
    );
  });
}

export function drivePedals(
  point,
  travel,
  spec,
  c,
  edge,
  limit,
  aisle = false,
) {
  const rear = at(-spec.staticFront * spec.base, 0, c);
  // In the aisles the reference runs through the centre of the body.
  // Aim slightly inside the bend to avoid tracking the centreline with
  // the rear axle. Keep the steering rate and lock of the virtual wheel.
  const preview = point(travel + (aisle ? 2.4 : 3.1));
  const target = aisle
    ? at(0, 0.35 * angle(preview.yaw - point(travel).yaw), preview)
    : preview;
  const local = frame(target, rear);
  const rack = Math.atan(
    (2 * spec.base * local.q) / (local.u ** 2 + local.q ** 2),
  );
  // A driver who can see the turn can slow before the steering reaches its stop.
  for (let s = 0; s < 8; s += 1.2) {
    const change = Math.abs(
      angle(point(travel + s + 1).yaw - point(travel + s - 1).yaw),
    );
    limit = Math.min(
      limit,
      // change spans two metres. Aim for 0.55 m/s² lateral in
      // parking manoeuvres and 1.6 m/s² in through traffic.
      Math.sqrt(
        (aisle ? 1.1 : 3.2) / Math.max(0.001, change) + 2 * Math.max(s - 3, 0),
      ),
    );
  }
  const command = (limit - c.v) * 1.6 + net.grade(c, edge) * 9.81;
  const pedals = {
    gas: clamp(0.05 + command / 3.5, 0, 1),
    brake: clamp(-command / 6, 0, 1),
    steer: clamp((rack * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1),
    clutch: 0,
    hand: false,
  };
  return pedals;
}
