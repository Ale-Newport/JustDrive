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
  for (const [u, q] of poleSites) {
    const base = at(u, q);
    if (!inside(base.x, base.z)) continue;
    const ground = net.height(base.x, base.z);
    const p = (d: number, h: number): V => {
      const { x, z } = at(u, q - Math.sign(q) * d);
      return [x, ground + h, z];
    };
    // Two-stage shaft, inspection hatch, swept arm and recessed diffuser.
    member(props, p(0, 0.1), p(0, 0.86), 0.218, 0.218, 0x444849);
    member(props, p(0, 0.85), p(0, 4.96), 0.137, 0.137, 0x535f64);
    member(props, p(0, 4.92), p(0, 6.98), 0.103, 0.103, 0x687275);
    member(props, p(0.111, 0.32), p(0.111, 0.68), 0.107, 0.018, 0x31383c);
    member(props, p(0, 6.93), p(0.29, 7.36), 0.104, 0.104, 0x71777a);
    member(props, p(0.27, 7.35), p(0.65, 7.53), 0.086, 0.092, 0x71777a);
    member(props, p(0.63, 7.52), p(2.83, 7.64), 0.081, 0.083, 0x727978);
    member(props, p(2.69, 7.61), p(3.69, 7.63), 0.39, 0.139, 0x313b3d);
    member(props, p(2.79, 7.53), p(3.6, 7.55), 0.31, 0.073, 0xffefd1);
    props.lamps.push(p(3.2, 7.41));
  }
}
