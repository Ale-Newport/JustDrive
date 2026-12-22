import * as T from "three";
import { feria, mixPoint } from "../../core/feria.ts";
import { rng, type Point, type Network } from "../../core/network.ts";
import { offset, type Parked } from "../../core/parking.ts";
import type { Batch, V } from "./world.ts";

const { lot } = feria;
const geo = ([x, z]: number[]) => ({ x: x / 10, z: z / 10 });
const space = (u: number, v: number) => offset(lot, u, -v);
// The southern row is anchored to the detected ticks. The northern row
// bends with the wall, so use a separate alignment and leave the gate clear.
const rows = [
  lot.ticks.map((u) => space(u, 0.45)),
  Array.from({ length: 7 }, (_, i) => space(6.7 + 2.55 * i, 18.64 - i * 0.4)),
  Array.from({ length: 8 }, (_, i) => space(26.1 + i * 2.52, 17.92 - i * 0.33)),
];
export function schoolLot() {
  const cars: Parked[] = [];
  const rand = rng(lot.id);
  for (const [j, row] of rows.entries()) {
    for (let i = 1; i < row.length; i++) {
      if (rand() < 0.21) continue;
      const pos = mixPoint(row[i - 1], row[i], 0.5);
      const yaw = lot.yaw + (j ? Math.PI / 2 : -Math.PI / 2);
      cars.push({
        ...offset({ ...pos, yaw }, 2.54, 0),
        yaw: yaw + (rand() < 0.4 ? 0 : Math.PI),
        index: [0, 1, 2, 4, 5][Math.floor(rand() * 5)],
      });
    }
  }
  return cars;
}
export function parkingArea(b: Batch, net: Network) {
  const outline = lot.boundary.map(geo);
  const at = (p: Point, h = 0): V => [p.x, net.height(p.x, p.z) + h, p.z];
  // Subdivide longest edge, keeping adjacent faces on the same height field.
  const tri = (a: Point, c: Point, d: Point) => {
    const delta = (x: Point, y: Point) => Math.hypot(x.x - y.x, x.z - y.z);
    const l = delta(a, c),
      m = delta(c, d),
      r = delta(d, a);
    if (Math.max(l, m, r) < 2.12) {
      b.tri(at(a), at(c), at(d), 0x656462);
      return;
    }
    if (m > l && m >= r) return tri(c, d, a);
    if (r > l) return tri(d, a, c);
    const mid = mixPoint(a, c, 0.5);
    tri(a, mid, d);
    tri(mid, c, d);
  };
  for (const [a, c, d] of T.ShapeUtils.triangulateShape(
    outline.map((p) => new T.Vector2(p.x, p.z)),
    [],
  ))
    tri(outline[a], outline[c], outline[d]);
  for (const [i, row] of rows.entries()) {
    for (const p of row) {
      const shape = (d: number, q: number) =>
        at(offset(p, q, d * (i ? 1 : -1)), 0.039);
      for (let j = 0; j < 5; j++)
        b.quad(
          shape(j, -0.051),
          shape(j + 1, -0.051),
          shape(j + 1, 0.051),
          shape(j, 0.051),
          0xe1dfd3,
        );
      b.quad(
        shape(4.3, -0.48),
        shape(4.46, -0.48),
        shape(4.46, 0.48),
        shape(4.3, 0.48),
        0xe1dfd3,
      );
    }
  }
}
// The mapped plots are irregular quadrilaterals. Keep all four corners
// rather than tiling the entire site with an invented orthogonal grid.
export function allotments(b: Batch, props: Batch, net: Network) {
  for (const bed of feria.beds) {
    const [a, c, d, e] = bed.pts.map(geo);
    const plot = (t: number, u: number, h: number): V => {
      const { x, z } = mixPoint(mixPoint(a, c, t), mixPoint(e, d, t), u);
      return [x, net.height(x, z) + h, z];
    };
    const rand = rng(bed.id);
    const soil = rand() > 0.45 ? 0x775641 : 0x624a37;
    for (let j = 0; j < 5; j++) {
      const t = j / 5,
        v = (j + 1) / 5;
      for (let k = 0; k < 4; k++) {
        const u = k / 4,
          w = (k + 1) / 4;
        b.quad(
          plot(t, u, 0.01),
          plot(t, w, 0.01),
          plot(v, w, 0.01),
          plot(v, u, 0.01),
          soil,
        );
      }
      for (const s of [0, 1])
        props.beam(plot(t, s, 0.06), plot(v, s, 0.06), 0.068, 0xa18b69);
    }
    for (const s of [0, 1])
      props.beam(plot(s, 0, 0.06), plot(s, 1, 0.06), 0.068, 0x927c61);
    const rest = rand() < 0.17;
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5;
      for (let j = 0; j < 3; j++) {
        const t = j / 3,
          v = (j + 1) / 3;
        for (const side of [-0.066, 0.066])
          b.quad(
            plot(t, u, 0.088),
            plot(t, u + side, 0.016),
            plot(v, u + side, 0.016),
            plot(v, u, 0.088),
            0x84694b,
          );
        props.beam(plot(t, u, 0.103), plot(v, u, 0.103), 0.017, 0x252928);
      }
      if (rest || rand() < 0.12) continue;
      const height = 0.14 + rand() * 0.32;
      const color = [0x496a32, 0x598435, 0x567629, 0x68792e, 0x3c5723][
        Math.floor(rand() * 5)
      ];
      for (let j = 0; j < 12; j++) {
        const t = (j + 0.5) / 12;
        const h = height * (0.84 + rand() * 0.21);
        for (let k = 0; k < 5; k++) {
          const theta = k * 2.4 + j;
          const x = Math.cos(theta) * 0.04,
            z = Math.sin(theta) * 0.072;
          b.tri(
            plot(t, u, 0.091),
            plot(t + x, u + z, h * 0.83 + 0.05),
            plot(t + x * 0.5 - z * 0.26, u + z * 0.5 + x, h + 0.08),
            k % 2 ? color : 0x65893b,
          );
        }
      }
    }
  }
}

export function schoolWall(
  props: Batch,
  pt: (t: number, d: number, h: number) => V,
  a: number,
  c: number,
  id: number,
) {
  const school = id === 158811026;
  const limestone = school ? 0xc99c76 : 0xc9ae9b;
  const line = (u: number, v: number, w: number, col: number) =>
    props.beam(pt(a, 0, u), pt(c, 0, v), w, col);
  for (const side of [-1, 1]) {
    const band = (l: number, h: number, col: number) =>
      props.quad(
        pt(a, side * 0.098, l),
        pt(c, side * 0.098, l),
        pt(c, side * 0.098, h),
        pt(a, side * 0.098, h),
        col,
      );
    band(-0.71, 0.32, 0x827766);
    band(0.32, 1.53, limestone);
  }
  line(0.33, 0.33, 0.111, 0x998876);
  line(1.54, 1.54, 0.136, 0xe5d1b3);
  props.beam(
    pt(a, 0, -0.55),
    pt(a, 0, 1.65),
    0.158,
    school ? 0xb87f5b : 0xaf8066,
  );
  props.beam(pt(a, -0.16, 1.66), pt(a, 0.16, 1.66), 0.16, 0xd4bea1);
}
