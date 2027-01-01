import type { Network } from "../../core/network.ts";
import {
  footway,
  lowEnd,
  highEnd,
  rampEdge,
  dropLevel,
  type HoyaLanding,
} from "../../core/hoya-landing.ts";
import type { Batch, V } from "./world.ts";

export function landingZebra(
  b: Batch,
  net: Network,
  r: HoyaLanding,
  paint: number,
) {
  const corner = (u: number, q: number): V => {
    const p = r.world(u, q);
    return [p.x, net.height(p.x, p.z) + 0.047, p.z];
  };
  for (const {
    a: [u, q],
    b: [v, t],
    width,
  } of r.bands) {
    const h = width / 2;
    b.quad(
      corner(u, q - h),
      corner(v, t - h),
      corner(v, t + h),
      corner(u, q + h),
      paint,
    );
  }
}

export function landingBar(
  b: Batch,
  net: Network,
  r: HoyaLanding,
  paint: number,
) {
  const {
    a: [u, q],
    b: [v, t],
    width,
  } = r.bar;
  const scale = width / 2 / Math.hypot(v - u, t - q);
  const at = (x: number, z: number, side: number): V => {
    const p = r.world(x - (t - q) * scale * side, z + (v - u) * scale * side);
    return [p.x, net.height(p.x, p.z) + 0.047, p.z];
  };
  b.quad(at(u, q, -1), at(v, t, -1), at(v, t, 1), at(u, q, 1), paint);
}

export function landingPanels(
  b: Batch,
  net: Network,
  r: HoyaLanding,
  dir: number,
  side: number,
  end: number,
  origin = 0,
) {
  // The two halves share the bisector of the bend. The terminal row
  // joins the normal sidewalk perpendicular to its own edge.
  const point = (d: number, over: number, h: number): V => {
    const pos = r.point(dir * d, side, over);
    return [pos.x, net.height(pos.x, pos.z) + h, pos.z];
  };
  const panel = (a: V, c: V, d: V, e: V, color: number) => {
    if (dir * side > 0) b.quad(a, c, d, e, color);
    else b.quad(e, d, c, a, color);
  };
  const rows = [0, lowEnd, highEnd, Infinity];
  for (let i = 1; i < rows.length; i++) {
    const at = (k: number, v: number, z?: number, lip = false) => {
      const u = Number.isFinite(rows[k]) ? rows[k] : r.station(end, side, v);
      return point(
        u,
        v,
        z ??
          dropLevel(
            u,
            lip ? Math.max(0.001, v) : Math.max(rampEdge + 0.001, v),
          ),
      );
    };
    const strip = (left: number, right: number, col: number, lip = false) => {
      panel(
        at(i - 1, left, undefined, lip),
        at(i, left, undefined, lip),
        at(i, right, undefined, lip),
        at(i - 1, right, undefined, lip),
        col,
      );
      if (!lip) {
        const [q, t] = dir * side > 0 ? [left, right] : [right, left];
        const from = origin + dir * rows[i - 1],
          to = origin + dir * (i === rows.length - 1 ? end : rows[i]);
        b.pavement.panel(
          b.xyz.length,
          left === rampEdge && i === 1 ? -3 : -2,
          from,
          to,
          q,
          q,
          t,
          t,
        );
      }
    };
    strip(0, rampEdge, 0xcac7bf, true);
    strip(rampEdge, 0.73, i === 1 ? 0xb27859 : 0xaba8a1);
    strip(0.73, 1.56, 0xb7b4ab);
    strip(1.56, footway, 0xaaa79f);
    panel(
      at(i - 1, 0, 0),
      at(i, 0, 0),
      at(i, 0, undefined, true),
      at(i - 1, 0, undefined, true),
      0xd3cfc5,
    );
    panel(
      at(i - 1, footway),
      at(i, footway),
      at(i, footway, -0.72),
      at(i - 1, footway, -0.72),
      0x897d6d,
    );
    if (i > 1)
      panel(
        at(i - 1, rampEdge, undefined, true),
        at(i, rampEdge, undefined, true),
        at(i, rampEdge),
        at(i - 1, rampEdge),
        0xb3ada2,
      );
  }
}

// Straight sidewalk between the two ramps. Keep the 12.2 cm walking
// surface and the 14.4 cm kerb used by tyre contact. Close both vertical
// faces instead of leaving a gap between the two horizontal decks.
export function solarPaving(
  b: Batch,
  f: (s: number, q: number, h: number) => V,
  from: number,
  to: number,
  q: number,
  side: number,
) {
  const at = (s: number, v: number, h: number) => f(s, q + side * v, h);
  const piece = (
    a: number,
    h: number,
    c: number,
    H: number,
    color: number,
    low: number,
    high: number,
  ) => {
    const start = b.xyz.length;
    b.quad(at(from, a, h), at(to, a, h), at(to, c, H), at(from, c, H), color);
    b.pavement.kerb(start, b.xyz.length, from, to, low, high, true);
  };
  piece(0, 0, 0, 0.118, 0xb5b0a7, -0.118, 0);
  piece(0, 0.118, 0.026, 0.144, 0xd3cfc5, 0, 0.026);
  piece(0.026, 0.144, rampEdge, 0.144, 0xd4cfc5, 0.026, rampEdge);
  piece(rampEdge, 0.144, rampEdge, 0.122, 0xa49d90, rampEdge, rampEdge + 0.022);
  const start = b.xyz.length;
  b.quad(
    at(from, rampEdge, 0.122),
    at(to, rampEdge, 0.122),
    at(to, footway, 0.122),
    at(from, footway, 0.122),
    0xaaa79f,
  );
  if (b.xyz.length - start === 18)
    b.pavement.panel(
      b.xyz.length,
      -2,
      from,
      to,
      rampEdge,
      rampEdge,
      footway,
      footway,
    );
}
