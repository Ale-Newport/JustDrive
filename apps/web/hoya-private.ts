import { access, edges } from "../../core/central-walk.json";
import { at, centralAxis } from "../../core/light-frame.ts";
import { driveHalfWidth } from "../../core/home.ts";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";

// OSM 158806402 is private. This scenery is deliberately absent from the
// routing graph. Only the width of the street-facing east leg was sampled.
export function privateFrontage(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  color: number,
) {
  const [a, c, d, e] = access;
  const half = (edges[1] - edges[0]) / 2,
    middle = (edges[0] + edges[1]) / 2;
  const pt = (u: number, q: number, h = 0): V => {
    const { x, z } = at(u, q);
    return [x, net.height(x, z) + h, z];
  };
  // Across each corner the same two lines meet at the bisector. Keep
  // the measured edges straight for the complete joint sample interval.
  const path = [
    [a[0], a[1] - 10.18, driveHalfWidth],
    [middle, -17, half],
    [middle, -35, half],
    [...c, half],
    [...d, half],
    [e[0], e[1] - 12, half],
    [e[0], e[1] - 10.18, driveHalfWidth],
  ];
  const directions = path
    .slice(1)
    .map(([v, r], i) => Math.atan2(r - path[i][1], v - path[i][0]));
  const corners = path.map(([u, q, width], i) => {
    const start = directions[Math.max(0, i - 1)],
      end = directions[Math.min(i, directions.length - 1)];
    const x = -Math.sin(start) - Math.sin(end),
      y = Math.cos(start) + Math.cos(end);
    const m = 1 + Math.cos(start - end);
    return { u, q, width, x: x / m, y: y / m };
  });
  const ends = [a, e];
  const mouth = (k: number, side: number, depth: number, h: number) => {
    const [u, q] = ends[k];
    const d = (k === 0 ? 1 : -1) * side * driveHalfWidth;
    const rate = d === 0 ? 0 : (centralAxis(u + d) - centralAxis(u)) / d;
    const angle = Math.atan(rate);
    return pt(
      u + d * Math.cos(angle) + depth * Math.sin(angle),
      q + d * Math.sin(angle) - depth * Math.cos(angle),
      h,
    );
  };
  for (const k of [0, 1]) {
    const [u, q] = ends[k];
    const center = at(u, q - 8);
    if (!inside(center.x, center.z)) continue;
    for (const side of [-1, 1]) {
      const p = (s: number, t: number, h = 0) => mouth(k, s, t, h);
      b.quad(p(0, 5.33), p(side, 5.33), p(side, 10.18), p(0, 10.18), color);
      b.quad(
        p(side, 5.33),
        p(side, 10.18),
        p(side, 10.18, 0.02),
        p(side, 5.33, 0.02),
        0x897d6d,
      );
    }
  }
  for (let i = 0; i < corners.length - 1; i++) {
    const p = corners[i],
      q = corners[i + 1];
    const count = Math.ceil(Math.hypot(p.u - q.u, p.q - q.q) / 1.8);
    const point = (j: number, s: number, d = 0, h = 0) => {
      const t = j / count;
      if (i === 0 && j === 0)
        return mouth(0, s * (1 + d / driveHalfWidth), 10.18, h);
      if (i === corners.length - 2 && j === count)
        return mouth(1, s * (1 + d / driveHalfWidth), 10.18, h);
      const a = s * (p.width + d),
        b = s * (q.width + d);
      return pt(
        (p.u + p.x * a) * (1 - t) + (q.u + q.x * b) * t,
        (p.q + p.y * a) * (1 - t) + (q.q + q.y * b) * t,
        h,
      );
    };
    for (let j = 0; j < count; j++) {
      const [x, , z] = point(j + 0.5, 0);
      if (!inside(x, z)) continue;
      for (const s of [-1, 1]) {
        b.quad(
          point(j, 0),
          point(j, s),
          point(j + 1, s),
          point(j + 1, 0),
          color,
        );
        const band = (
          d: number,
          D: number,
          h: number,
          H: number,
          c: number,
        ) => {
          b.quad(
            point(j, s, d, h),
            point(j, s, D, H),
            point(j + 1, s, D, H),
            point(j + 1, s, d, h),
            c,
          );
        };
        band(0, 0, -0.51, 0.112, 0xa69e90);
        band(0, 0.18, 0.112, 0.129, 0xd7d1c3);
        band(0.18, 1.12, 0.129, 0.124, 0xb7b0a1);
        band(1.12, 1.12, 0.124, -0.78, 0x897d6d);
        // Low retaining wall on the uphill return. Keep the two openings
        // unobstructed. Retaining heights and finishes are illustrative.
        if (i < 3 && s < 0 && (i > 0 || j > 0) && (i < 2 || j + 1 < count)) {
          band(1.12, 1.12, 0.08, 1.03, 0xb4a799);
          band(1.36, 1.36, -0.65, 1.03, 0xaba194);
          band(1.07, 1.41, 1.06, 1.06, 0xddd4c6);
          band(1.07, 1.07, 0.975, 1.06, 0xc0b29e);
        }
      }
    }
  }
}
