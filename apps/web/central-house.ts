import * as T from "three";
import { plan, at, frame } from "../../core/lights.ts";
import { rng, type Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import { serviceWall } from "./hoya-service.ts";

const { parts, front, patios } = plan.residence;
const keys = new Set([front, ...parts].map((p) => p.slice(1, 5).join(",")));
function ring(coords: number[], start = 0) {
  const pts: T.Vector2[] = [];
  for (let i = start; i < coords.length; i += 2)
    pts.push(new T.Vector2(coords[i] / 10, coords[i + 1] / 10));
  return pts;
}
// OSM relation 16898312, stepped volumes from Catastro. The four internal
// patios drop a storey, the two end pieces of the same height close the plan.
// Window divisions, shutters and finishes are a visual interpretation.
export function eastResidence(
  b: Batch,
  raw: number[],
  net: Network,
  near: boolean,
) {
  if (!keys.has(raw.slice(1, 5).join(","))) return false;
  const high = raw[0] === 62;
  const random = rng(raw[1] + raw[2]);
  const rear = at(-6, -27);
  const base = net.height(rear.x, rear.z);
  const top = base + (high ? 6.2 : 0);
  const outline = ring(raw, 1),
    holes = high ? patios.map((row) => ring(row)) : [];
  const V3 = (point: T.Vector2, h: number): V => [point.x, h, point.y];
  const stone = 0xe6ded0,
    cap = 0xf2eee3,
    alloy = 0x5b6260;
  const surface = (
    outer: T.Vector2[],
    cuts: T.Vector2[][],
    h: number,
    color: number,
  ) => {
    const combined = [...outer, ...cuts.flat()];
    for (const [a, d, c] of T.ShapeUtils.triangulateShape(outer, cuts))
      b.tri(V3(combined[a], h), V3(combined[d], h), V3(combined[c], h), color);
  };
  surface(outline, holes, top, high ? 0xacaba6 : 0x858687);
  for (const hole of holes) {
    surface(hole, [], base, 0x737272);
    hole.forEach((v, i) => {
      const next = hole[(i + 1) % hole.length];
      b.quad(V3(v, base), V3(v, top), V3(next, top), V3(next, base), 0xbab5a8);
      member(b, V3(v, top + 0.11), V3(next, top + 0.11), 0.18, 0.26, cap);
    });
  }
  const sign = T.ShapeUtils.isClockWise(outline) ? -1 : 1;
  outline.forEach((a, i) => {
    const d = outline[(i + 1) % outline.length],
      w = a.distanceTo(d);
    if (w < 0.001) return;
    const dx = (d.x - a.x) / w,
      dz = (d.y - a.y) / w;
    const p = (u: number, h: number, q = 0): V => [
      a.x + dx * u + dz * sign * q,
      h,
      a.y + dz * u - dx * sign * q,
    ];
    function panel(
      x: number,
      y: number,
      Y: number,
      width: number,
      offset: number,
      color: number,
    ) {
      b.quad(
        p(x - width / 2, y, offset),
        p(x + width / 2, y, offset),
        p(x + width / 2, Y, offset),
        p(x - width / 2, Y, offset),
        color,
      );
    }
    const { q } = frame({ x: (a.x + d.x) * 0.5, z: (a.y + d.y) * 0.5 });
    const entrance = high && q > -10.6;
    const low = base - 5.8;
    panel(w / 2, low, top, w, 0, high ? stone : 0xc2b7a5);
    if (w < 0.36) return;
    member(b, p(0, top + 0.125), p(w, top + 0.125), 0.188, 0.31, cap);
    if (!near || w < 2.6) return;
    member(
      b,
      p(0, top - 0.14, 0.13),
      p(w, top - 0.14, 0.13),
      0.365,
      0.247,
      cap,
    );
    member(
      b,
      p(0, top - 0.312, 0.08),
      p(w, top - 0.312, 0.08),
      0.21,
      0.084,
      0x847b70,
    );
    if (high)
      member(
        b,
        p(0, top - 3.18, 0.08),
        p(w, top - 3.18, 0.08),
        0.225,
        0.154,
        0xd1c9bd,
      );
    if (!high || entrance) {
      panel(w * 0.5, low, base - 3, w, 0.018, 0x635e58);
      if (entrance) {
        panel(w * 0.5, base - 3.96, base - 0.79, w - 0.62, 0.048, 0x494741);
        panel(w * 0.5, base - 3.96, base - 1.42, 2.1, 0.089, 0x26373a);
        for (const j of [-1, 0, 1])
          panel(
            w * 0.5 + j * 1.04,
            base - 3.96,
            base - 1.42,
            0.09,
            0.115,
            0xa1998b,
          );
      }
    }
    serviceWall(b, net, p, w, high, base);
    const count = Math.max(1, Math.round(w / 3.62));
    for (let k = 0; k < count; k++) {
      const x = (w * (k + 0.5)) / count;
      const windowWidth = Math.min(w / count - 0.58, high ? 1.77 : 2.03);
      const screen = random();
      for (let j = 0; j < (high ? 2 : 1); j++) {
        const h = top - 0.74 - j * 3.1,
          down = h - 1.63;
        panel(x, down - 0.134, h + 0.169, windowWidth + 0.289, 0.049, 0x70685e);
        const idx = b.xyz.length;
        panel(x, down, h, windowWidth, 0.067, 0x354c57);
        if (b.xyz.length - idx === 18) b.glazing.pane(idx, dx, dz);
        member(
          b,
          p(x - windowWidth / 2 - 0.16, down, 0.173),
          p(x + windowWidth / 2 + 0.16, down, 0.173),
          0.326,
          0.115,
          cap,
        );
        for (const m of [-1, 0, 1])
          panel(x + m * windowWidth * 0.5, down, h, 0.073, 0.112, 0xb6b8b2);
        const shutter = Math.floor((j === 0 ? screen : random()) ** 2 * 16);
        if (shutter)
          panel(x, h - shutter * 0.099, h, windowWidth + 0.05, 0.139, 0xe6e1d5);
        for (let m = 0; m < shutter; m++)
          panel(
            x,
            h - (m + 0.96) * 0.099,
            h - (m + 0.8) * 0.099,
            windowWidth,
            0.143,
            0x8c8b80,
          );
        if (high && q > -17 && k % 3 !== 0) {
          member(
            b,
            p(x - 1.06, down + 0.59, 0.371),
            p(x + 1.06, down + 0.59, 0.371),
            0.057,
            0.069,
            alloy,
          );
          for (let m = -7; m <= 7; m++)
            member(
              b,
              p(x + m * 0.149, down, 0.371),
              p(x + m * 0.149, down + 0.59, 0.371),
              0.023,
              0.024,
              alloy,
            );
        }
      }
      if (!high && q > -11 && w > 12 && k % 2 === 1) {
        const r = (w * k) / count;
        member(b, p(r, base + 0.04), p(r, base + 1.08), 0.16, 0.16, stone);
        member(
          b,
          p(r, base + 1.08),
          p(r, base + 1.08, -4.58),
          0.14,
          0.186,
          cap,
        );
      }
    }
  });
  return true;
}
