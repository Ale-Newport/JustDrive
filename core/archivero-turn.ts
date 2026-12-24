import type { Network, Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { archAxis } from "./archivero.ts";
import { path, splitLane, type Lane } from "./ring-lanes.ts";

type Pair = [number, number];
const control = (p: Pose, d: number): Pair => {
  const { u, q } = frame(at(d, 0, p), archAxis);
  return [u, q];
};
const join = (p: Pose, q: Pose, h: number, k: number) => [
  control(p, 0),
  control(p, h),
  control(q, -k),
  control(q, 0),
];
const knot = (u: number, q: number, yaw: number) => ({
  ...at(u, q, archAxis),
  yaw: archAxis.yaw + yaw,
});
const cache = new WeakMap<Network, Map<number, Lane>>();
// The street axes meet well inside the junction. Follow the return of
// the kerb instead of rotating across the bus leaving stop 606.
export function archTurn(net: Network, edge: number, next: number) {
  const entering = edge === -57046 && next === -57045;
  if (!entering && !(edge === 20883 && next === 57045)) return;
  const routes = cache.get(net) ?? new Map<number, Lane>();
  const cached = routes.get(edge);
  if (cached) return { ...cached };
  const ids = entering ? [-57046, -57045, 20884] : [20883, 57045, 57046];
  const a = net.point(edge, 0, true),
    b = net.point(ids[2], 1, true);
  const c = entering ? knot(-36.34, 10.43, -1.77) : knot(-48.9, 1.43, -0.003);
  const d = entering ? knot(-27.43, 1.445, 0.0041) : knot(-39.09, 11.86, 1.25);
  const parts = entering
    ? [join(a, c, 4, 4), join(c, d, 5.68, 5.94), join(d, b, 9, 9)]
    : [join(a, c, 40, 40), join(c, d, 8.35, 6.3), join(d, b, 4.4, 4.6)];
  const curve = path(parts, (u, q) => at(u, q, archAxis));
  const lane = splitLane(net, ids, curve, entering ? [12, 31] : [135, 10]);
  cache.set(net, routes);
  routes.set(edge, lane);
  return { ...lane };
}
