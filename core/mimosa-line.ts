import type { Network, Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { mimosaAxis as axis } from "./mimosa.ts";
import { path } from "./ring-lanes.ts";

type Pair = [number, number];
const control = (p: Pose, d: number): Pair => {
  const { u, q } = frame(at(d, 0, p), axis);
  return [u, q];
};
export const join = (p: Pose, q: Pose, a: number, b: number) => [
  control(p, 0),
  control(p, a),
  control(q, -b),
  control(q, 0),
];
export const knot = (s: number, q: number, yaw = 0) => ({
  ...at(s, q, axis),
  yaw: axis.yaw + (yaw * Math.PI) / 180,
});

// The corner of the Nardo block projects inside the turn. Keep a
// separate turning envelope for each direction, including the two
// platform tangents. Stations of the crossings stay on their OSM edges.
export function mimosaLine(net: Network, back: boolean) {
  const start = net.point(back ? 229030 : -229030, back ? 1 : 0, true);
  const finish = net.point(back ? -56863 : 56863, back ? 0 : 1, true);
  const a = back ? knot(-14.67, -10.65, 85.5) : knot(-17.19, -12, 85.5);
  const b = back ? knot(-4.23, -0.81) : knot(-3.11, 1.98);
  const parts = [
    join({ ...start, yaw: axis.yaw + (85.5 * Math.PI) / 180 }, a, 12, 12),
    join(a, b, back ? 6.42 : 7.4, back ? 6.54 : 7.4),
  ];
  const anchors = back
    ? [
        b,
        knot(34, -1.01),
        knot(78, -0.84),
        knot(106, -2.74),
        knot(112, -3.04),
        knot(129, -3.04),
        knot(154, -1.32),
        { ...finish, yaw: finish.yaw + Math.PI },
      ]
    : [
        b,
        knot(30, 2.39),
        knot(56, 3.17),
        knot(72, 3.17),
        knot(96, 2.79),
        knot(124, 2.93),
        knot(154, 2.07),
        finish,
      ];
  for (let i = 1; i < anchors.length; i++) {
    const p = anchors[i - 1],
      q = anchors[i],
      d = Math.hypot(p.x - q.x, p.z - q.z) / 3;
    parts.push(join(p, q, d, d));
  }
  const curve = path(parts, (s, q) => at(s, q, axis));
  const cuts = [
    0,
    path(parts.slice(0, 1), (s, q) => at(s, q, axis)).lengthMetres + 9,
  ];
  for (const u of [0, 43.7, 73.65, 92.59, 106.32]) {
    let l = cuts.at(-1)!,
      r = curve.lengthMetres;
    for (let j = 0; j < 20; j++) {
      const m = (l + r) / 2;
      if (frame(curve(m), axis).u < u) l = m;
      else r = m;
    }
    cuts.push((l + r) / 2);
  }
  cuts.push(curve.lengthMetres);
  const ids = [229030, 56858, 56859, 56860, 56861, 56862, 56863];
  return ids.map((edge, i) => {
    const sign = back ? -1 : 1;
    return {
      edge: (i ? 1 : -1) * edge * sign,
      length: cuts[i + 1] - cuts[i],
      position: (t: number) => {
        const p = curve(cuts[i] + (cuts[i + 1] - cuts[i]) * (back ? 1 - t : t));
        return back ? { ...p, yaw: p.yaw + Math.PI } : p;
      },
    };
  });
}
