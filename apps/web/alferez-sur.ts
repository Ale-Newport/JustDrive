import { streetLens } from "./street-lighting.ts";
import {
  upperOrigin,
  upperRoad,
  upperLines,
  upperCrossings,
  upperPanels,
  upperHeight,
  pavingLevel,
  upperLength,
  upperPoint,
  upperLip,
  upperFrame,
  upperIndex,
} from "../../core/alferez-sur.ts";
import { rng, type Network } from "../../core/network.ts";
import { cars } from "../../core/vehicle.ts";
import type { Parked } from "../../core/parking.ts";
import { roadPaint } from "./feria.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

// Modelled occupancy. Use the same filter on both sides, away from the
// crossings and the main entrances, without assigning legal parking status.
export function upperParking(net: Network) {
  const first = net.nearest(upperPoint(12), 4);
  if (
    !first.edge ||
    upperIndex(
      net.way(first.edge)[0],
      net.segment(Math.abs(first.edge)).a.z,
    ) !== 0
  )
    return [];
  const trees: { u: number; q: number }[] = [];
  for (let cx = 286; cx <= 287; cx++)
    for (let cz = 70; cz <= 72; cz++)
      for (const [kind, , x, z] of net.palmas?.layers[cx * 512 + cz] ?? [])
        if (
          (kind === "tree" || kind === "palm") &&
          x > 458970 &&
          x < 459660 &&
          z > 113340 &&
          z < 116010
        )
          trees.push(upperFrame({ x: x / 10, z: z / 10 }));
  const random = rng(158805039);
  const parked: Parked[] = [];
  for (const sign of [-1, 1]) {
    const k = sign > 0 ? 1 : 0;
    for (let d = 17; d < 242; d += 6.13) {
      const u = d + random() * 0.48;
      const index = [0, 1, 2, 4, 5, 7, 9, 10][Math.floor(random() * 8)],
        spec = cars[index];
      if (
        random() < (sign > 0 ? 0.23 : 0.41) ||
        Math.abs(u - 43.8) < 9.2 ||
        Math.abs(u - 251.55) < 10 ||
        Math.abs(u - 181) < 5
      )
        continue;
      const q = (upperRoad.side[k] + sign * upperLip(u, sign)) * 0.5;
      if (
        trees.some(
          (t) =>
            Math.abs(t.u - u) < spec.length * 0.5 + 0.7 &&
            Math.abs(t.q - q) < spec.width * 0.5 + 0.55,
        )
      )
        continue;
      const p = upperPoint(u, q);
      parked.push({ ...p, index, yaw: p.yaw + (sign < 0 ? Math.PI : 0) });
    }
  }
  return parked;
}
const ramp = (t: number) => Math.min(1, Math.max(0, t));
export function upperOutside(u: number, side: number) {
  if (side < 0) return 9.1;
  // The upper forecourt widens between the hipped roof and the kerb.
  return 9.2 + 5.6 * ramp((u - 144) / 30) * ramp((210 - u) / 7);
}
export function buildUpperRoad(
  b: Batch,
  props: Batch,
  net: Network,
  wet: boolean,
  inside: (x: number, z: number) => boolean,
) {
  const road = wet ? 0x343b40 : 0x47494c;
  const v = (u: number, q: number, h = 0): V => {
    const { x, z } = upperPoint(u, q);
    return [x, net.height(x, z) + h, z];
  };
  for (let i = 1; i < upperPanels.length; i++) {
    const start = upperPanels[i - 1],
      end = upperPanels[i],
      mid = (start + end) / 2,
      p = upperPoint(mid);
    if (!inside(p.x, p.z)) continue;
    for (const sign of [-1, 1]) {
      const f = (u: number, d: number, h = 0) =>
        v(u, sign * (upperLip(u, sign) + d), h);
      b.quad(v(start, 0), v(end, 0), f(end, 0), f(start, 0), road);
      b.pavement.panel(
        b.xyz.length,
        -1,
        start,
        end,
        0,
        0,
        sign * upperLip(start, sign),
        sign * upperLip(end, sign),
      );
      // A flush channel, a vertical face and the flat stone on top all
      // use the contact profile. A drooped end returns to paving over 1 m.
      const a = upperHeight(start),
        c = upperHeight(end);
      b.quad(
        f(start, -0.19, 0.008),
        f(end, -0.19, 0.008),
        f(end, 0, 0.008),
        f(start, 0, 0.008),
        0x726f67,
      );
      // The first southern stripe also reaches the flush gutter.
      if (
        upperCrossings.some(({ u, half }) => Math.abs(mid - u) < half + 0.7)
      ) {
        const q = sign * upperLip(start, sign),
          Q = sign * upperLip(end, sign);
        b.pavement.panel(
          b.xyz.length,
          -1,
          start,
          end,
          q - sign * 0.19,
          Q - sign * 0.19,
          q,
          Q,
        );
      }
      b.quad(
        f(start, 0, -0.17),
        f(end, 0, -0.17),
        f(end, 0, c),
        f(start, 0, a),
        0x8b857c,
      );
      b.quad(
        f(start, 0, a),
        f(end, 0, c),
        f(end, 0.205, c),
        f(start, 0.205, a),
        i % 3 === 0 ? 0xc6c0b5 : 0xd9d3c7,
      );
      const w = sign * upperOutside(start, sign),
        W = sign * upperOutside(end, sign);
      const shade = 0xb0aaa2;
      const paving = a < 0.14 || c < 0.14 ? 0xbc7860 : shade;
      b.quad(
        f(start, 0.205, a - 0.004),
        f(end, 0.205, c - 0.004),
        f(end, 1.3, pavingLevel(end, 1.3)),
        f(start, 1.3, pavingLevel(start, 1.3)),
        paving,
      );
      b.pavement.panel(
        b.xyz.length,
        paving === shade ? -2 : -3,
        start,
        end,
        0.205 * sign,
        0.205 * sign,
        1.3 * sign,
        1.3 * sign,
      );
      b.quad(
        f(start, 1.3, pavingLevel(start, 1.3)),
        f(end, 1.3, pavingLevel(end, 1.3)),
        f(end, 3, 0.124),
        f(start, 3, 0.124),
        shade,
      );
      b.pavement.panel(
        b.xyz.length,
        -2,
        start,
        end,
        1.3 * sign,
        1.3 * sign,
        3 * sign,
        3 * sign,
      );
      b.quad(
        f(start, 3, 0.124),
        f(end, 3, 0.124),
        v(end, W, 0.124),
        v(start, w, 0.124),
        shade,
      );
      b.pavement.panel(
        b.xyz.length,
        -2,
        start,
        end,
        3 * sign,
        3 * sign,
        w - sign * upperLip(start, sign),
        W - sign * upperLip(end, sign),
      );
      b.quad(
        v(start, w, 0.124),
        v(end, W, 0.124),
        v(end, W, -1.27),
        v(start, w, -1.27),
        0x857663,
      );
      if (sign > 0 && i % 8 === 1 && a > 0.14) {
        const o = (s: number, t: number) => f(start + s, -0.09 + t, 0.014);
        b.quad(
          o(-0.029, -0.076),
          o(0.029, -0.076),
          o(0.029, 0.076),
          o(-0.029, 0.076),
          0x39362f,
        );
      }
    }
  }
  roadPaint(b, net, upperOrigin, upperLines, inside);
  // Estimated lamp positions and heights. Light pools follow the lamp heads.
  for (let u = 13; u < upperLength - 8; u += 31) {
    const at = upperPoint(u, 6.98);
    if (
      !inside(at.x, at.z) ||
      Math.abs(u - 43.8) < 4 ||
      Math.abs(u - 251.55) < 6
    )
      continue;
    const foot = v(u, 7.14, 0.11),
      head = v(u, 7.14, 7.19);
    member(props, foot, head, 0.118, 0.128, 0x535655);
    member(props, foot, v(u, 7.14, 0.72), 0.185, 0.187, 0x373a38);
    const mid = v(u, 6.81, 7.65),
      tip = v(u, 5.25, 8);
    member(props, head, mid, 0.107, 0.116, 0x646665);
    member(props, mid, tip, 0.091, 0.092, 0x646665);
    member(props, tip, v(u, 4.52, 8), 0.32, 0.154, 0x575958);
    member(
      props,
      v(u, 5.18, 7.908),
      v(u, 4.58, 7.908),
      0.28,
      0.046,
      streetLens(0xe6e1d2),
    );
    props.lamps.push(v(u, 4.89, 7.87));
  }
}
