import { homeLines, homeSite } from "../../core/home.ts";
import { axisPaint, poleSites, stripeHalf } from "../../core/hoya-axis.ts";
import { at } from "../../core/light-frame.ts";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// Emit each piece into its own streaming sector, including distant stripes
// when the central pedestrian crossing is already outside the loaded area.
export function hoyaAxis(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
) {
  for (const {
    a: [u, q],
    b: [v, r],
    width,
  } of homeLines) {
    const length = Math.hypot(v - u, r - q),
      count = Math.ceil(length / 1.15);
    const x = ((r - q) * width) / (2 * length),
      z = ((u - v) * width) / (2 * length);
    const pt = (t: number, s: number): V => {
      const p = at(u + t * (v - u) + s * x, q + t * (r - q) + s * z, homeSite);
      return [p.x, net.height(p.x, p.z) + 0.037, p.z];
    };
    for (let j = 0; j < count; j++) {
      const mid = pt((j + 0.5) / count, 0);
      if (!inside(mid[0], mid[2])) continue;
      const a = j / count,
        d = (j + 1) / count;
      b.quad(pt(a, -1), pt(d, -1), pt(d, 1), pt(a, 1), 0xece9d5);
    }
  }
  for (const [a, end, q] of axisPaint) {
    for (let u = a; u < end; u += 1.25) {
      const v = Math.min(end, u + 1.25);
      const mid = at((u + v) / 2, q);
      if (!inside(mid.x, mid.z)) continue;
      const point = (d: number, s: number): V => {
        const { x, z } = at(d, q + s * stripeHalf);
        return [x, net.height(x, z) + 0.042, z];
      };
      b.quad(point(u, -1), point(v, -1), point(v, 1), point(u, 1), 0xf2f0de);
    }
  }
  for (const [u, q, headU, headQ] of poleSites) {
    const base = at(u, q);
    if (!inside(base.x, base.z)) continue;
    const ground = net.height(base.x, base.z);
    const tip = at(headU, headQ);
    const reach = Math.hypot(tip.x - base.x, tip.z - base.z);
    const dx = (tip.x - base.x) / reach,
      dz = (tip.z - base.z) / reach;
    const p = (d: number, h: number, side = 0): V => [
      base.x + dx * d - dz * side,
      ground + h,
      base.z + dz * d + dx * side,
    ];
    // Tapered pole, base collar and anchor nuts. The plan position of
    // the head is separate from that of the post between the mapped trees.
    const tube = (
      low: number,
      high: number,
      a: number,
      b: number,
      color: number,
    ) => {
      const ring = (i: number, h: number, r: number) =>
        p(Math.cos((i * Math.PI) / 4) * r, h, Math.sin((i * Math.PI) / 4) * r);
      for (let j = 0; j < 8; j++)
        props.quad(
          ring(j, low, a),
          ring(j, high, b),
          ring(j + 1, high, b),
          ring(j + 1, low, a),
          color,
        );
    };
    member(props, p(0, 0.121), p(0, 0.175), 0.374, 0.374, 0x353c3e);
    for (const a of [-0.14, 0.14])
      for (const b of [-0.14, 0.14])
        member(props, p(a, 0.175, b), p(a, 0.213, b), 0.047, 0.047, 0x929999);
    tube(0.168, 0.87, 0.137, 0.12, 0x41494b);
    tube(0.87, 0.916, 0.13, 0.115, 0x283437);
    tube(0.916, 6.99, 0.1, 0.049, 0x657377);
    // Inspection hatch, swept arm and recessed diffuser.
    member(props, p(0.132, 0.32), p(0.125, 0.68), 0.107, 0.018, 0x31383c);
    member(props, p(0, 6.93), p(0.29, 7.36), 0.104, 0.104, 0x71777a);
    member(props, p(0.27, 7.35), p(0.65, 7.53), 0.086, 0.092, 0x71777a);
    member(props, p(0.63, 7.52), p(reach - 0.34, 7.64), 0.081, 0.083, 0x727978);
    member(
      props,
      p(reach - 0.48, 7.61),
      p(reach + 0.48, 7.63),
      0.39,
      0.139,
      0x313b3d,
    );
    for (const sign of [-1, 1]) {
      member(
        props,
        p(reach - 0.4, 7.53, 0.085 * sign),
        p(reach + 0.4, 7.55, 0.085 * sign),
        0.148,
        0.073,
        0xffefd1,
      );
      member(
        props,
        p(reach - 0.43, 7.684, 0.119 * sign),
        p(reach + 0.37, 7.7, 0.119 * sign),
        0.034,
        0.046,
        0x555d5d,
      );
    }
    props.lamps.push(p(reach, 7.41));
  }
}
