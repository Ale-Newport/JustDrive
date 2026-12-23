import { streetLens } from "./street-lighting.ts";
import { station, centre } from "../../core/fondos.ts";
import survey from "../../core/tribuna.json";
import type { Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

// The frontage is oblique to the street. Reference the outer vertices of
// the two OSM end gates, then work in metres along and out from that face.
const [[u, q], [v, r]] = survey.front;
const span = Math.hypot(v - u, r - q),
  c = (v - u) / span,
  s = (r - q) / span;
export function terracePosition(t: number, d: number) {
  return station(u + c * t - s * d, q + s * t + c * d);
}
const [upper, lower] = survey.bands;
const seams = [
  survey.seams[0] - (survey.seams[2] - survey.seams[0]) / 2,
  ...survey.seams,
];
const rails = [0.26, ...seams, span - 0.26];
const runs = [upper - 2.02, lower - 2.12, lower + 0.57];
const stride = 0.325;
const end = runs[2] + stride * 5;
export function eastStand(b: Batch, net: Network, detail: boolean) {
  const floor = net.groundHeight(45136, 11596) + 18.85;
  const steel = 0x46525b,
    zinc = 0xb7bdba,
    blue = 0x234760,
    slate = 0x474747;
  const point = (t: number, d: number, h: number): V => {
    const { x, z } = terracePosition(t, d);
    return [x, h, z];
  };
  const ground = (t: number, d: number) => {
    const { x, z } = terracePosition(t, d);
    return net.height(x, z);
  };
  // The MDT contains a smoothed slope. Place the lower landing just
  // above it and absorb the residual rise over the three simulated flights.
  const foot = (t: number) => ground(t, end) + 0.19;
  const height = (t: number, k: number) =>
    floor + 0.045 + ((foot(t) - floor - 0.045) * k) / 15;
  const curb = (t: number) => {
    const a = u + c * t;
    return (-10.04 - centre(a) - q - s * t) / (c - 0.006997 * -s);
  };
  const tiles = (a: V, b1: V, c1: V, d: V, col: number) => {
    const from = b.xyz.length;
    b.quad(a, b1, c1, d, col);
    const dx = b1[0] - a[0],
      dz = b1[2] - a[2],
      len = Math.hypot(dx, dz);
    if (len > 0.001) b.pavement.add(from, b.xyz.length, 1, dx / len, dz / len);
  };
  const panels = Math.ceil(span / 1.1);
  for (let i = 0; i < panels; i++) {
    const a = (span * i) / panels,
      d = (span * (i + 1)) / panels;
    const face = (depth: number, k: number) => point(a, depth, height(a, k));
    const other = (depth: number, k: number) => point(d, depth, height(d, k));
    const tile = (low: number, high: number, k: number, col: number) =>
      tiles(face(low, k), other(low, k), other(high, k), face(high, k), col);
    const base = i % 3 === 0 ? 0xc0b9ab : 0xcac1b2;
    tile(-2.87, runs[0], 0, base);
    for (let j = 0; j < 3; j++) {
      const x = runs[j];
      for (let l = 0; l < 5; l++) {
        const k = j * 5 + l,
          y = x + stride * l;
        b.quad(
          face(y, k),
          other(y, k),
          other(y, k + 1),
          face(y, k + 1),
          l % 2 ? 0x847c71 : 0x938b7f,
        );
        if (detail) {
          tile(y, y + 0.047, k + 1, 0x776d5f);
          tile(y + 0.047, y + stride, k + 1, base);
        } else tile(y, y + stride, k + 1, base);
      }
      if (j < 2)
        tile(
          x + 5 * stride,
          runs[j + 1],
          5 * (j + 1),
          i % 4 ? 0x9c9489 : 0x968e84,
        );
    }
    // Join the open forecourt to the back of the pavement in short
    // strips, tapering to zero where the steps already reach the walk.
    const last = (t: number, j: number) => {
      const x = end + (Math.max(end, curb(t) + 0.24) - end) * (j / 10);
      return point(t, x, ground(t, x) + 0.19 - (0.028 * j) / 10);
    };
    if (curb(d) + 0.24 > end)
      for (let j = 0; j < 10; j++)
        tiles(
          last(a, j),
          last(d, j),
          last(d, j + 1),
          last(a, j + 1),
          i % 4 ? 0xada697 : 0xb1aa9c,
        );
  }
  for (const t of rails) {
    const at = (d: number, k: number, h: number) =>
      point(t, d, height(t, k) + h);
    const outer = t === rails[0] || t === rails.at(-1);
    const chain = (a: number, k: number, z: number, l: number) => {
      for (const h of detail ? [0.54, 1.01] : [1.01])
        member(
          b,
          at(a, k, h),
          at(z, l, h),
          0.055,
          0.046,
          h > 0.7 ? zinc : steel,
        );
      if (outer) {
        const btm = (x: number) => point(t, x, ground(t, x) - 0.22);
        b.quad(btm(a), btm(z), at(z, l, 0.13), at(a, k, 0.13), 0x897864);
        member(b, at(a, k, 0.13), at(z, l, 0.13), 0.34, 0.096, 0xcac0ad);
      }
      if (detail)
        member(b, at(a, k, -0.16), at(a, k, 1.01), 0.059, 0.063, steel);
    };
    chain(0.14, 0, runs[0] - 0.12, 0);
    for (let j = 0; j < 3; j++) {
      chain(runs[j] - 0.12, 5 * j, runs[j] + 4 * stride, 5 * j + 5);
      chain(
        runs[j] + 4 * stride,
        5 * j + 5,
        j < 2 ? runs[j + 1] - 0.12 : end + 0.24,
        5 * j + 5,
      );
    }
    member(
      b,
      at(end + 0.24, 15, -0.11),
      at(end + 0.24, 15, 1.01),
      0.059,
      0.063,
      steel,
    );
  }
  // Recessed entry bays between the five service volumes. No invented
  // gate numbers. The blue blades and turnstiles are schematic.
  for (const t of seams) {
    const f = (dt: number, y: number, d = 0) => point(t + dt, d, floor + y);
    const panel = (
      a: number,
      l: number,
      h: number,
      H: number,
      d: number,
      col: number,
    ) => b.quad(f(a, h, d), f(l, h, d), f(l, H, d), f(a, H, d), col);
    panel(-2.12, 2.12, 0, 3, -1.91, 0x1e2b30);
    for (const side of [-1, 1]) {
      const x = side * 2.08;
      b.quad(
        f(x, 0, -1.93),
        f(x, 0, 0.06),
        f(x, 3, 0.06),
        f(x, 3, -1.93),
        slate,
      );
      member(b, f(x, 0.03, 0.12), f(x, 3.54, 0.12), 0.19, 0.18, steel);
    }
    b.quad(
      f(-2.24, 2.95, -1.91),
      f(2.24, 2.95, -1.91),
      f(2.24, 2.95, 0.87),
      f(-2.24, 2.95, 0.87),
      0x92867d,
    );
    panel(-2.24, 2.24, 2.95, 3.6, 0.87, blue);
    panel(-2.24, 2.24, 3.53, 3.61, 0.89, 0xe9bd58);
    if (!detail) continue;
    for (let j = -1; j <= 1; j++) {
      const x = j * 1.29;
      panel(x - 0.5, x + 0.5, 0.04, 2.82, -1.46, 0x111c21);
      member(
        b,
        f(x - 0.54, 0.03, -0.83),
        f(x - 0.54, 2.9, -0.83),
        0.086,
        0.1,
        zinc,
      );
      member(b, f(x, 0, -0.8), f(x, 2.82, -0.8), 0.085, 0.085, steel);
      for (let k = 0; k < 8; k++) {
        const h = 0.29 + k * 0.26;
        member(b, f(x - 0.5, h, -0.8), f(x + 0.5, h, -0.8), 0.044, 0.042, zinc);
        member(b, f(x, h, -1.31), f(x, h, -0.29), 0.044, 0.042, zinc);
      }
      panel(x - 0.36, x + 0.36, 2.82, 2.92, 0.1, streetLens(0xffedb5));
    }
  }
}
