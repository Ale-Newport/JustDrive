import type { Network } from "../../core/network.ts";
import { guillermoLines, mouthPoint } from "../../core/guillermo-island.ts";
import type { Batch, V } from "./world.ts";

// Stations along and across the first long outbound lane. Join the
// roundabout on one side and the mitred pavement of 19710 on the other.
// The centre markings are in the same frame as the tyre test.
export function buildGuillermoMouth(b: Batch, net: Network, asphalt: number) {
  type Pair = [number, number];
  const left: Pair[] = [
    [-4.4, -10.97],
    [-1.9, -11.52],
    [0.2, -11.81],
    [3, -12.1],
    [6.1, -12.23],
    [9.3, -12.04],
    [12, -11.73],
    [14.5, -11.37],
    [17.6, -10.74],
    [20.743, -9.93931],
  ];
  const right: Pair[] = [
    [1.52, 10.05],
    [2.1, 8.74],
    [3.02, 7.36],
    [4.4, 6.1],
    [6.16, 4.96],
    [8.8, 3.98],
    [11.3, 3.02],
    [13.46, 2.45],
    [15.65, 2.12],
    [17.44, 2.29483],
  ];
  const point = (p: Pair, h: number): V => {
    const { x, z } = mouthPoint(...p);
    return [x, net.height(x, z) + h, z];
  };
  const between = (a: Pair, b: Pair, f: number): Pair => [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
  ];
  for (let i = 1; i < left.length; i++) {
    const h = (k: number) => (k === left.length - 1 ? 0 : 0.021);
    const at = (k: number, j: number) =>
      point(between(left[k], right[k], j / 9), h(k));
    for (let j = 0; j < 9; j++)
      b.quad(at(i - 1, j), at(i, j), at(i, j + 1), at(i - 1, j + 1), asphalt);
  }
  const kerb = (line: Pair[], side: number) => {
    const end = line.length - 1;
    const cross = (k: number, w: number, h: number) => {
      const p = line[k];
      const a = line[Math.max(0, k - 1)],
        d = line[Math.min(k + 1, end)];
      const angle = Math.atan2(d[1] - a[1], d[0] - a[0]);
      const outer: Pair =
        k === end
          ? side < 0
            ? [21.2988, -11.99794]
            : [16.88414, 4.35346]
          : [
              p[0] - side * 2.1 * Math.sin(angle),
              p[1] + side * 2.1 * Math.cos(angle),
            ];
      return point(between(p, outer, w / 2.1), h);
    };
    const cap = (u: number, v: number, h: number) => {
      const a = cross(0, u, h),
        d = cross(0, v, h),
        p = cross(0, v, -0.72),
        q = cross(0, u, -0.72);
      if (side === 1) b.quad(a, d, p, q, 0xb7afa2);
      else b.quad(q, p, d, a, 0xb7afa2);
    };
    cap(0, 0.22, 0.145);
    cap(0.22, 2.1, 0.122);
    for (let k = 1; k <= end; k++) {
      const strip = (
        a: number,
        h: number,
        d: number,
        y: number,
        color: number,
      ) => {
        const l = cross(k - 1, a, h),
          r = cross(k, a, h),
          p = cross(k, d, y),
          q = cross(k - 1, d, y);
        if (side === 1) b.quad(l, r, p, q, color);
        else b.quad(q, p, r, l, color);
      };
      strip(0, 0.01, 0, 0.145, 0xd3cfc5);
      strip(0, 0.145, 0.22, 0.145, k % 2 ? 0xd4cfc5 : 0xcac7bf);
      strip(0.22, 0.145, 0.22, 0.122, 0xb5b0a7);
      strip(0.22, 0.122, 2.1, 0.122, 0xaaa79f);
      strip(2.1, 0.122, 2.1, -0.77, 0x867869);
      strip(-0.18, 0.032, 0, 0.032, 0x76746e);
    }
  };
  kerb(left, -1);
  kerb(right, 1);
  for (const { u, q, l, dx, dz, width } of guillermoLines) {
    const at = (s: number, f: number) =>
      point(
        [u + dx * s - (dz * f * width) / 2, q + dz * s + (dx * f * width) / 2],
        0.062,
      );
    const count = Math.ceil(l / 1.1);
    for (let i = 0; i < count; i++) {
      const a = (l * i) / count,
        d = (l * (i + 1)) / count;
      b.quad(at(a, -1), at(d, -1), at(d, 1), at(a, 1), 0xebe8dc);
    }
  }
}
