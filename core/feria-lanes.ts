import {
  approaches,
  feria,
  feriaArm,
  feriaRing,
  radial,
  type Approach,
} from "./feria.ts";
import { path, splitLane } from "./ring-lanes.ts";
import type { Network, Point } from "./network.ts";

type Pair = [number, number];
const pair = (p: Point): Pair => [p.x, p.z];
const circle = (angle: number, r: number, t = 0): Pair => [
  feria.x + Math.cos(angle) * r + Math.sin(angle) * t,
  feria.z + Math.sin(angle) * r - Math.cos(angle) * t,
];

// The four graph nodes are on the centre lines. Use them to select
// exits, but merge tangentially and split the travelled length afterwards.
export function feriaCurve(a: Approach, b: Approach, bus = false) {
  const steps = (a.i - b.i + 4) % 4 || 4;
  const sweep =
    a.yaw -
    b.yaw +
    2 *
      Math.PI *
      Math.round(((steps * Math.PI) / 2 - a.yaw + b.yaw) / (2 * Math.PI));
  const angle = steps === 1 ? sweep / 2 : 0.936;
  const radius =
    steps === 1 ? (bus ? 11.05 : a.i === 2 ? 10.88 : 11.28) : bus ? 10.3 : 9.78;
  const connect = (s: Approach, sign: number) => {
    const f = (u: number, q: number) => pair(radial(s, u, q));
    const q0 = s.axis + sign * 1.56;
    const direction = s.yaw + sign * angle;
    const turn = (
      sign < 0 ? [-5.42, -4.76, -3.18, -3.32] : [4.18, 4.35, 5.08, 4.44]
    )[s.i];
    const mid = 17.4,
      h = 3;
    const j = sign * (s.i === 3 ? 1.18 : 0.82);
    const k = Math.min(5.35, (s.origin - mid) * 0.38);
    return [
      [
        f(s.origin, q0),
        f(s.origin - k, q0),
        f(mid + h, turn - j),
        f(mid, turn),
      ],
      [
        f(mid, turn),
        f(mid - h, turn + j),
        circle(direction, radius, sign * (steps === 1 ? 4.7 : 5.35)),
        circle(direction, radius),
      ],
    ];
  };
  const parts = connect(a, -1),
    span = sweep - 2 * angle;
  const n = Math.ceil(span / 1.1);
  for (let i = 0; i < n; i++) {
    const h = span / n,
      theta = a.yaw - angle - h * i,
      w = (4 * radius * Math.tan(h / 4)) / 3;
    parts.push([
      circle(theta, radius),
      circle(theta, radius, w),
      circle(theta - h, radius, -w),
      circle(theta - h, radius),
    ]);
  }
  parts.push(
    ...connect(b, 1)
      .reverse()
      .map((pts) => pts.reverse()),
  );
  return path(parts, (x, z) => ({ x, z }));
}
export function feriaLane(net: Network, route: number[], bus = false) {
  if (!feriaRing.has(net.way(route[1])[0])) return;
  const a = feriaArm(net.way(route[0])[0]),
    b = feriaArm(net.way(route.at(-1)!)[0]);
  if (!a || !b) return;
  const curve = feriaCurve(a, b, bus);
  return splitLane(net, route, curve, [
    a.origin - a.inner + 4,
    b.origin - b.inner + 4,
  ]);
}
export function chooseFeria(
  net: Network,
  i: number,
  first: number,
  random: () => number,
) {
  const route = [i];
  for (let j = first; j && route.length < 18;) {
    route.push(j);
    const options = net.choices(j);
    const exit = options.find((k) => !net.way(k)[9]),
      next = options.find((k) => feriaRing.has(net.way(k)[0]));
    if (exit && (next === first || random() < 0.5))
      return feriaLane(net, [...route, exit]);
    if (!next || next === first) return;
    j = next;
  }
}
// The lesson uses a crossing-anchored route even after graph renumbering.
export function feriaSite(net: Network) {
  const a = approaches[1],
    p = radial(a, 53, a.axis);
  const start = net.nearest(p, 4, true);
  if (!start.edge || net.way(start.edge)[0] !== a.way) return;
  const edge =
    net.controls.get(net.to(start.edge))?.[1] === a.node
      ? start.edge
      : -start.edge;
  if (net.controls.get(net.to(edge))?.[1] !== a.node) return;
  const entry = net.choices(edge).find((i) => net.way(i)[0] === a.way);
  if (!entry || !net.choices(entry).some((k) => feriaRing.has(net.way(k)[0])))
    return;
  return { edge, t: net.project(p, edge).t };
}
