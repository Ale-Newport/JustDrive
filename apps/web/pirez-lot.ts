import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";
import { pirezRims, pirezSurvey } from "../../core/pirez.ts";
import { albahaca } from "../../core/saramago.ts";
import { at } from "../../core/light-frame.ts";
import { yardFence } from "./albahaca.ts";
import { member } from "./matias.ts";

type UV = [number, number];
const wall = pirezSurvey.wall[0];
const limit = (q: number) => wall.intercept + wall.slope * q;
const edge = limit(yardFence);
const stone = 0x8e8072,
  coping = 0xcebfac,
  iron = 0x475553;

// The diagonal boundary is persistent across all three flights. The red
// rectangle, containers and vegetation use the most recent image only.
export function pirezLot(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  block: (data: number[]) => void,
) {
  const centre = at(164, -19, albahaca);
  if (!inside(centre.x, centre.z)) return;
  const f = (u: number, q: number, h: number): V => {
    const { x, z } = at(u, q, albahaca);
    return [x, net.height(x, z) + h, z];
  };
  function polygon(corners: number[][]) {
    block([
      0,
      ...corners.flatMap(([u, q]) => {
        const { x, z } = at(u, q, albahaca);
        return [10 * x, 10 * z];
      }),
    ]);
  }
  function barrier([a, b]: UV, [c, d]: UV) {
    const scale = 0.19 / Math.hypot(c - a, d - b);
    const u = (d - b) * scale,
      q = (a - c) * scale;
    // Cap both ends. Adjacent spans overlap even through the taper.
    const i = q * 0.45,
      j = -u * 0.45;
    polygon([
      [a + u + i, b + q + j],
      [c + u - i, d + q - j],
      [c - u - i, d - q - j],
      [a - u + i, b - q + j],
    ]);
  }
  // Back wall along the south side of the crossing.
  const path = pirezRims[5];
  for (let i = 1; i < path.length; i++) {
    const [u, q] = path[i - 1].back,
      [v, r] = path[i].back;
    barrier([u - 0.12, q], [v - 0.12, r]);
  }

  // A regular grid on the slope, clipped to the oblique wall.
  const first = b.xyz.length;
  for (let j = 0; j < 24; j++) {
    const q = yardFence - 2 * j,
      r = Math.max(-56, q - 2);
    const tile = (i: number, q: number) =>
      f(140 + ((limit(q) - 140) * i) / 28, q, 0.029);
    for (let i = 0; i < 28; i++)
      b.quad(tile(i, q), tile(i + 1, q), tile(i + 1, r), tile(i, r), 0x676463);
  }
  b.pavement.add(
    first,
    b.xyz.length,
    5,
    Math.cos(albahaca.yaw),
    Math.sin(albahaca.yaw),
  );
  function fence(a: UV, d: UV, n: number) {
    const uv = (t: number): UV => [
      a[0] + ((d[0] - a[0]) * t) / n,
      a[1] + ((d[1] - a[1]) * t) / n,
    ];
    const p = (t: number, h: number) => f(...uv(t), h);
    for (let i = 0; i < n; i++) {
      barrier(uv(i), uv(i + 1));
      props.quad(
        p(i, -0.49),
        p(i, 1.04),
        p(i + 1, 1.04),
        p(i + 1, -0.49),
        i % 4 ? stone : 0x958477,
      );
      member(props, p(i, 1.04), p(i + 1, 1.04), 0.26, 0.105, coping);
      member(props, p(i, 0.18), p(i + 1, 0.18), 0.17, 0.146, 0x6a6457);
      props.beam(p(i, 0.26), p(i, 1.04), 0.026, 0x736e60);
      props.beam(p(i, 1.05), p(i, 2.2), 0.047, iron);
      props.beam(p(i, 2.17), p(i + 1, 2.17), 0.03, iron);
      for (const h of [1.32, 1.66, 1.98])
        props.beam(p(i, h), p(i + 1, h), 0.011, 0x5f6b65);
      for (let j = 1; j <= 12; j++) {
        const t = i + j / 12;
        props.beam(p(t, 1.07), p(t, 2.17), 0.012, 0x56655d);
      }
    }
  }
  fence([149, yardFence], [edge, yardFence], 7);
  fence([edge, yardFence], [limit(-56), -56], 19);
  const roof = pirezSurvey.roof[0]!;
  polygon(roof.outline);
  const [a, d, , e] = roof.outline;
  const h = f(a[0], a[1], 0)[1];
  const cabin = (t: number, r: number, y: number): V => {
    const p = at(
      a[0] + t * (d[0] - a[0]) + r * (e[0] - a[0]),
      a[1] + t * (d[1] - a[1]) + r * (e[1] - a[1]),
      albahaca,
    );
    return [p.x, h + y, p.z];
  };
  for (const v of [0, 1]) {
    props.quad(
      cabin(v, 0, -0.32),
      cabin(v, 1, -0.32),
      cabin(v, 1, 3.01),
      cabin(v, 0, 3.28),
      0xccbfa7,
    );
    props.quad(
      cabin(0, v, -0.32),
      cabin(1, v, -0.32),
      cabin(1, v, 3.28 - 0.27 * v),
      cabin(0, v, 3.28 - 0.27 * v),
      0xb7aa96,
    );
  }
  const top = (t: number, r: number) => cabin(t, r, 3.32 - 0.27 * r);
  props.quad(
    top(-0.02, -0.023),
    top(1.02, -0.023),
    top(1.02, 1.023),
    top(-0.02, 1.023),
    0xb34f3c,
  );
  for (let i = 0; i <= 24; i++)
    member(
      props,
      top(i / 24, -0.023),
      top(i / 24, 1.023),
      0.036,
      0.053,
      0xc1654d,
    );
  for (const r of [-0.023, 1.023])
    member(props, top(-0.02, r), top(1.02, r), 0.071, 0.153, 0x873f32);
  for (const t of [-0.02, 1.02])
    member(props, top(t, -0.023), top(t, 1.023), 0.071, 0.153, 0x873f32);
  member(props, cabin(0.12, 1, 1.21), cabin(0.36, 1, 1.21), 0.09, 2.42, iron);
  for (const t of [0.46, 0.68]) {
    member(
      props,
      cabin(t, 1, 1.74),
      cabin(t + 0.2, 1, 1.74),
      0.116,
      1.13,
      0x655b4f,
    );
    member(
      props,
      cabin(t + 0.008, 1.012, 1.74),
      cabin(t + 0.192, 1.012, 1.74),
      0.05,
      1,
      0x384950,
    );
  }
  member(
    props,
    cabin(0.095, 1.07, 2.6),
    cabin(0.924, 1.07, 2.6),
    0.82,
    0.11,
    coping,
  );
  // Open steel bins with stiffeners and folded rims. Their sizes and
  // colours are illustrative. No inventory is inferred from aerial pixels.
  function bin(u: number, q: number, angle: number, h: number, color: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const uv = (i: number, j: number): UV => [
      u + c * i - s * j,
      q + s * i + c * j,
    ];
    const p = (i: number, j: number, y: number) => f(...uv(i, j), y);
    polygon([uv(-1.18, -3), uv(-1.18, 3), uv(1.18, 3), uv(1.18, -3)]);
    props.quad(
      p(-1.18, -3, 0.29),
      p(-1.18, 3, 0.29),
      p(1.18, 3, 0.29),
      p(1.18, -3, 0.29),
      0x392f2a,
    );
    for (const k of [-1, 1]) {
      member(
        props,
        p(1.16 * k, -3, h * 0.5 + 0.14),
        p(1.16 * k, 3, h * 0.5 + 0.14),
        0.074,
        h - 0.27,
        color,
      );
      member(
        props,
        p(-1.18, k * 3, h * 0.5 + 0.14),
        p(1.18, k * 3, h * 0.5 + 0.14),
        0.07,
        h - 0.27,
        color,
      );
      member(
        props,
        p(1.16 * k, -3, h),
        p(1.16 * k, 3, h),
        0.135,
        0.121,
        0x766357,
      );
      member(
        props,
        p(-1.18, k * 3, h),
        p(1.18, k * 3, h),
        0.135,
        0.121,
        0x766357,
      );
      for (let j = -3; j <= 3; j++)
        member(
          props,
          p(k * 1.19, j, 0.22),
          p(k * 1.19, j, h),
          0.104,
          0.094,
          color,
        );
      member(
        props,
        p(k * 0.89, -3, 0.18),
        p(k * 0.89, 3, 0.18),
        0.18,
        0.27,
        0x463d35,
      );
    }
  }
  for (const [i, color] of [0x634536, 0x644d43, 0x874631].entries())
    bin(137.8 + i * 3.1, -13.68, 0.04, 1.55 + i * 0.19, color);
  for (const [i, color] of [0x7b8792, 0xa25638, 0x6f5842, 0x54514d].entries())
    bin(180.42 + 1.47 * i, -43.1 - 2.63 * i, 2.08, 2.05 - i * 0.13, color);
}
