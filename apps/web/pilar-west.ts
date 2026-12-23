import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// Local metres in the MA frame. Follow the corner of OSM wall 1302934271.
// The little roof is traced from above. Its clearance and finish and the
// height, spacing and mesh of the ball stop are artistic estimates.
export function pilarCourt(
  props: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
  quality: number,
) {
  for (const [x, z, n] of [
    [-37.4, -47.1, 10],
    [-108.2, -84, 20],
  ]) {
    const at = (t: number, h: number) =>
      pos(-66 + (x + 66) * t, -26.3 + (z + 26.3) * t, h);
    for (let i = 0; i < n; i++) {
      const left = i / n,
        right = (i + 1) / n,
        mid = (left + right) * 0.5;
      if (!own(-66 + (x + 66) * mid, -26.3 + (z + 26.3) * mid)) continue;
      const frame = 0x304543,
        steel = 0x506660;
      if (i || n === 10)
        member(props, at(left, -0.28), at(left, 5.63), 0.105, 0.105, frame);
      member(props, at(left, 5.58), at(right, 5.58), 0.077, 0.072, steel);
      member(props, at(left, 2.4), at(right, 2.4), 0.065, 0.054, frame);
      if (!quality) continue;
      // Thin crossed wires, one quad per strand. End wires at the lower rail.
      const strand = (
        s: number,
        h: number,
        t: number,
        H: number,
        w: number,
      ) => {
        const dx = n * (t - s),
          dy = H - h,
          len = Math.hypot(dx, dy);
        const r = (w * dy) / (len * n),
          a = (w * dx) / len;
        props.quad(
          at(s - r, h + a),
          at(t - r, H + a),
          at(t + r, H - a),
          at(s + r, h - a),
          0x384b44,
        );
      };
      for (let j = 1; j < 12; j++) {
        const s = (i + j / 12) / n;
        strand(s, 1.58, s, 5.58, 0.0037);
        const h = 1.58 + j / 3;
        strand(left, h, right, h, 0.0085);
      }
      if (i === 0 || i === n - 1)
        member(props, at(left, 2.46), at(right, 5.52), 0.049, 0.052, steel);
    }
  }
  if (!own(-61, -32)) return;
  const [x, y, z] = pos(-65.15, -27.48);
  const p = (u: number, v: number, h: number): V => [
    x + 0.809 * u - 0.588 * v,
    y + h,
    z - 0.588 * u - 0.809 * v,
  ];
  const rail = (
    a: number,
    b: number,
    q: number,
    h: number,
    w: number,
    d: number,
    col: number,
  ) => member(props, p(a, q, h), p(b, q, h), w, d, col);
  rail(0, 12.41, 1.79, 1.02, 3.54, 4.07, 0xc0ad99);
  rail(-0.1, 12.51, 1.79, 3.09, 3.79, 0.16, 0xd7d0bc);
  rail(0.03, 12.38, 1.79, 3.2, 3.51, 0.086, 0x985e4d);
  for (const q of [-0.04, 3.61])
    rail(-0.1, 12.51, q, 3.275, 0.13, 0.2, 0xe5dcca);
  for (const u of [0, 6.17, 12.41])
    member(props, p(u, -0.04, 3.27), p(u, 3.63, 3.27), 0.13, 0.2, 0xe5dcca);
  if (quality) {
    for (let u = 0.26; u < 12.36; u += 0.34)
      member(
        props,
        p(u, 0.05, 3.244),
        p(u, 3.55, 3.244),
        0.038,
        0.021,
        0xb57b62,
      );
    for (const u of [1.32, 7.53]) {
      rail(u, u + 2.34, 0, 2.402, 0.081, 0.79, 0x4c5856);
      for (let j = 0; j < 6; j++)
        rail(u, u + 2.34, -0.053, 2.09 + j * 0.12, 0.063, 0.042, 0x8e968f);
    }
  }
}
