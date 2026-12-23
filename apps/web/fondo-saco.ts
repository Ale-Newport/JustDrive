import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import {
  sackPoint,
  sackFrame,
  sackLip,
  sackStart,
  sackStations,
  endCrossings,
  sackCorners,
  sackEnd,
  sackKerbHeight,
  covers,
} from "../../core/fondo-saco.ts";
import { hillPoint, promenadeLevel } from "../../core/graderio.ts";
import { blend, ease } from "../../core/profile.ts";
import type { Batch, V } from "./world.ts";
import { garden, stairFit, bands, landing } from "../../core/patio-alto.json";
import { member } from "./matias.ts";
import { streetPole } from "./street-pole.ts";

// The two aisles meet the upper end of the school promenade on a
// common edge. Measure the pavement to that edge in the road frame.
const limit = sackFrame(hillPoint(40, 8.56));
const ridge = sackFrame(hillPoint(40, 21.28));
const back = (q: number) =>
  blend(ridge.u, limit.u, Math.min(1, (q - ridge.q) / (limit.q - ridge.q)));
function width(u: number, side: number) {
  if (side < 0)
    return (
      blend(sackLip(u, side) - ridge.q, 2.4, ease(u, -12, 8)) *
      (1 - 0.56 * ease(u, 65, 72))
    );
  const clearance = blend(13.71, 15.58, ease(u, -7, 2.719));
  const offset = u < garden[0][0] ? clearance : gardenEdge(u);
  return blend(offset - sackLip(u, 1) - 0.11, 1.6, ease(u, 62, 72));
}

function gardenEdge(u: number) {
  for (let j = 1; j < garden.length; j++) {
    const [x, y] = garden[j - 1],
      [X, Y] = garden[j];
    if (u <= X) return blend(y, Y, (u - x) / (X - x));
  }
  return garden.at(-1)![1];
}
// Clip only the coarse 5 m triangles. The finely draped garden and its
// retaining wall meet the pavement independently of the ground mesh.
export function serviceTerrain(net: Network, x: number, z: number, h: number) {
  const { u, q } = sackFrame({ x, z });
  if (u < -14 || u > 69 || q < 1 || q > 22) return h;
  const edge = sackLip(u, 1);
  if (q > edge + width(u, 1) + (u < 10 ? 8 : 5.2)) return h;
  const p = sackPoint(u, edge);
  return Math.min(h, net.height(p.x, p.z) + 0.05);
}

function gardenStair(b: Batch, props: Batch, net: Network) {
  const [first, run] = stairFit;
  const start = first - run,
    n = bands.length;
  const lip = (u: number) => {
    const a = sackPoint(u, sackLip(u, 1));
    return net.height(a.x, a.z) + sackKerbHeight + 0.016 * width(u, 1);
  };
  const lo = lip(45);
  const to = sackPoint(44.7, 15.1);
  const top = net.height(to.x, to.z) + 0.095;
  const rise = (top - lo) / n;
  const at = (k: number, s: number, h: number): V => {
    const a = landing[s < 0 ? 0 : 3],
      d = landing[s < 0 ? 1 : 2];
    const u = blend(a[0], d[0], k / n);
    const { x, z } = sackPoint(u, start + k * run);
    return [x, lo + h * rise, z];
  };
  const seam = (u: number): V => {
    const p = sackPoint(u, sackLip(u, 1) + width(u, 1));
    return [p.x, lip(u), p.z];
  };
  b.quad(seam(43), seam(47), at(0, 1, 0), at(0, -1, 0), 0xc4bdac);
  for (let i = 0; i < n; i++) {
    const a = at(i, -1, i + 1),
      c = at(i, 1, i + 1);
    b.quad(at(i, -1, i), at(i, 1, i), c, a, 0x897d6d);
    b.quad(a, c, at(i + 1, 1, i + 1), at(i + 1, -1, i + 1), 0xbcb7a8);
    b.pavement.panel(
      b.xyz.length,
      -2,
      0,
      3.98,
      i * run,
      i * run,
      (i + 1) * run,
      (i + 1) * run,
    );
    member(props, a, c, 0.053, 0.025, 0xd7d1bd);
    for (const s of [-1, 1])
      b.quad(
        at(i, s, -2),
        at(i + 1, s, -2),
        at(i + 1, s, i + 1),
        at(i, s, i + 1),
        0x897e70,
      );
  }
  for (const s of [-1, 1]) {
    const p = (j: number, k: number) => at(j, s, j + k / rise);
    b.quad(p(0, -0.42), p(n, -0.42), p(n, 0.29), p(0, 0.29), 0x8e8067);
    member(props, p(0, 0.26), p(n, 0.26), 0.23, 0.12, 0xe2d6c6);
    for (let j = 0; j <= n; j += 3)
      member(props, p(j, 0.28), p(j, 1.05), 0.047, 0.047, 0x445556);
    member(props, p(0, 1.05), p(n, 1.05), 0.063, 0.055, 0x405158);
  }
  for (let i = n; i < n + 6; i++) {
    b.quad(
      at(i, -1, n),
      at(i, 1, n),
      at(i + 1, 1, n),
      at(i + 1, -1, n),
      0xbeb9ac,
    );
    b.pavement.panel(
      b.xyz.length,
      -2,
      0,
      3.99,
      i * run,
      i * run,
      (i + 1) * run,
      (i + 1) * run,
    );
  }
}

export function serviceScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
) {
  const own = (u: number, q: number) => {
    const a = sackPoint(u, q);
    return inside(a.x, a.z);
  };
  const pos = (u: number, q: number, h = 0): V => {
    const a = sackPoint(u, q);
    return [a.x, net.height(a.x, a.z) + h, a.z];
  };
  // Recess the asphalt below the cast inserts. The physics model
  // integrates the true disc over a rectangular tyre footprint.
  const base = (u: number, q: number) => {
    let drop = 0;
    if (u < 0)
      for (const [x, z, r] of covers)
        drop = Math.min(
          drop,
          -0.027 * ease(Math.hypot(u - x, q - z), r + 0.38, r + 0.04),
        );
    return pos(u, q, drop);
  };
  const kerb = sackKerbHeight;
  for (let j = 1; j < sackStations.length; j++) {
    const u = sackStations[j - 1],
      v = sackStations[j],
      mid = (u + v) / 2;
    if (!own(mid, 0)) continue;
    const band = (x: number, t: number) =>
      blend(sackLip(x, -1), sackLip(x, 1), t);
    const n = u >= -4 && u < 0 ? 80 : 16;
    for (let k = 0; k < n; k++) {
      const a = k / n,
        d = (k + 1) / n;
      b.quad(
        base(u, band(u, a)),
        base(v, band(v, a)),
        base(v, band(v, d)),
        base(u, band(u, d)),
        road,
      );
    }
    for (const s of [-1, 1]) {
      const point = (x: number, d: number, h = 0): V => {
        const q = sackLip(x, s),
          a = pos(x, q, kerb),
          o = sackPoint(x, q + s * d);
        return [o.x, a[1] + h + 0.016 * d, o.z];
      };
      const course = (
        l: number,
        r: number,
        c: number,
        h = 0,
        H = 0,
        pave = false,
      ) => {
        const end = (x: number) => (r < 0 ? width(x, s) : r);
        b.quad(
          point(u, l, h),
          point(v, l, h),
          point(v, end(v), H),
          point(u, end(u), H),
          c,
        );
        if (pave)
          b.pavement.panel(b.xyz.length, -2, u, v, l, l, end(v), end(u));
      };
      course(0, 0, 0x897f71, -0.25, -0.016);
      course(0, 0.026, 0xdedacc, -0.016);
      course(0.026, 0.174, Math.floor(mid * 1.5) % 2 ? 0xbcb2a3 : 0xc9c2b9);
      course(0.174, 0.236, 0x938778);
      course(0.236, -1, 0xc1baab, 0, 0, true);
      const corner = (x: number, h: number) => point(x, width(x, s), h);
      b.quad(
        corner(u, 0),
        corner(v, 0),
        corner(v, -1.32),
        corner(u, -1.32),
        0x897e70,
      );
      // Low retaining wall at the garden. Keep the stair break open.
      if (s > 0 && mid > 2.72 && mid < 62 && (mid < 43 || mid > 47)) {
        const cap = (x: number, offset: number) =>
          point(x, width(x, s) + offset, 1.04);
        b.quad(corner(u, 0), corner(v, 0), cap(v, 0), cap(u, 0), 0xb2997e);
        b.quad(cap(u, 0), cap(v, 0), cap(v, 0.24), cap(u, 0.24), 0xe2cdb1);
        b.quad(
          cap(u, 0.24),
          cap(v, 0.24),
          point(v, width(v, s) + 0.24, -0.61),
          point(u, width(u, s) + 0.24, -0.61),
          0x897e70,
        );
        member(props, cap(u, 0.104), cap(v, 0.104), 0.29, 0.07, 0xdfcfb3);
      }
    }
  }
  if (own(45, 10)) gardenStair(b, props, net);
  if (own(sackEnd, 0)) {
    for (const { path, side, last } of sackCorners) {
      const row = (i: number, d: number, h = 0): V => {
        const t = i / (path.length - 1);
        const a = path[i];
        const q = side * (1.95 + width(sackEnd, side));
        const backU = blend(sackEnd, last.u, t),
          backQ = blend(q, last.q, t);
        const along = d < 0 ? 1 : d / Math.hypot(a.u - backU, a.q - backQ);
        const u = blend(a.u, backU, along),
          z = blend(a.q, backQ, along);
        const p = pos(u, z, blend(kerb, 0.122, t) + h);
        p[1] += blend(0.016 * width(sackEnd, side), 0, t) * along;
        return p;
      };
      const pavement = (i: number) => pos(path[i].u, path[i].q);
      const inner = (i: number) => pos(path[i].u, side * 1.95);
      for (let i = 1; i < path.length; i++) {
        b.quad(inner(i - 1), inner(i), pavement(i), pavement(i - 1), road);
        b.quad(
          pavement(i - 1),
          pavement(i),
          row(i, 0),
          row(i - 1, 0),
          0x897f71,
        );
        b.quad(
          row(i - 1, 0),
          row(i, 0),
          row(i, 0.19),
          row(i - 1, 0.19),
          0xd4cfc5,
        );
        b.quad(
          row(i - 1, 0.19),
          row(i, 0.19),
          row(i, -1),
          row(i - 1, -1),
          0xbeb9ac,
        );
        b.pavement.add(
          b.xyz.length - 18,
          b.xyz.length,
          1,
          Math.cos(sackPoint(0, 0).yaw),
          Math.sin(sackPoint(0, 0).yaw),
        );
        b.quad(
          row(i - 1, -1),
          row(i, -1),
          row(i, -1, -1),
          row(i - 1, -1, -1),
          0x897d6d,
        );
      }
    }
  }

  if (own(sackStart, 0)) {
    const cuts = [ridge.q, ...endCrossings, limit.q].sort((a, b) => a - b);
    const edge = (q: number, d: number, h = 0): V => {
      const z = Math.max(q, endCrossings[0]);
      const a = pos(sackStart, z, kerb + 0.016 * (z - q));
      const p = sackPoint(sackStart - d, q);
      const y = promenadeLevel(net, 40) + 0.148;
      return [p.x, blend(a[1], y, ease(d, 0.24, sackStart - back(q))) + h, p.z];
    };
    for (let i = 1; i < cuts.length; i++) {
      const q = cuts[i - 1],
        r = cuts[i],
        u = sackStart;
      const w = (z: number) => u - back(z);
      if (q >= endCrossings[0]) {
        b.quad(
          edge(q, 0, -0.31),
          edge(r, 0, -0.31),
          edge(r, 0, -0.018),
          edge(q, 0, -0.018),
          0x867c6f,
        );
        b.quad(
          edge(q, 0, -0.018),
          edge(r, 0, -0.018),
          edge(r, 0.021),
          edge(q, 0.021),
          0xd6cdb9,
        );
        b.quad(
          edge(q, 0.021),
          edge(r, 0.021),
          edge(r, 0.2),
          edge(q, 0.2),
          i % 2 ? 0xb1a99c : 0xcac1b2,
        );
      }
      const start = q >= endCrossings[0] ? 0.2 : 0;
      b.quad(
        edge(q, start),
        edge(r, start),
        edge(r, w(r)),
        edge(q, w(q)),
        0xbeb9ac,
      );
      b.pavement.panel(b.xyz.length, -2, q, r, start, start, w(r), w(q));
    }
    const q = endCrossings.at(-1)!;
    b.quad(
      edge(q, 0),
      edge(q, sackStart - back(q)),
      edge(q, sackStart - back(q), -1.6),
      edge(q, 0, -1.6),
      0x938579,
    );
  }
  for (const [x, z, r] of covers) {
    if (!own(x, z)) continue;
    const point = (i: number, d: number, h: number) =>
      pos(
        x + d * Math.cos((i * Math.PI) / 16),
        z + d * Math.sin((i * Math.PI) / 16),
        h,
      );
    for (let i = 0; i < 32; i++) {
      b.tri(
        pos(x, z, -0.008),
        point(i, r, -0.008),
        point(i + 1, r, -0.008),
        0x535553,
      );
      for (const [a, d, h, k, c] of [
        [r, r + 0.018, -0.008, 0.002, 0x282925],
        [r + 0.018, r + 0.044, 0.002, 0.003, 0x7b7569],
        [r + 0.044, r + 0.099, 0.003, 0.001, 0x373a38],
        [r + 0.099, r + 0.39, 0.001, 0.003, road],
      ]) {
        b.quad(
          point(i, a, h),
          point(i + 1, a, h),
          point(i + 1, d, k),
          point(i, d, k),
          c,
        );
      }
    }
    // Stagger the short raised bars on the cover.
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const u = x + i * 0.048,
          q = z + (j + 0.5 * (i % 2)) * 0.041;
        if (Math.hypot(u - x, q - z) > r - 0.024) continue;
        b.quad(
          pos(u - 0.015, q - 0.012, -0.004),
          pos(u + 0.019, q + 0.002, -0.004),
          pos(u + 0.015, q + 0.012, -0.004),
          pos(u - 0.019, q - 0.002, -0.004),
          0x96948b,
        );
      }
  }
  for (const u of [-2, 22, 51]) {
    const q = sackLip(u, -1) - 0.52;
    if (!own(u, q)) continue;
    const [x, y, z] = pos(u, q);
    posts.push({ x, z, radius: 0.1, fixture: "lamp" });
    streetPole(
      props,
      (d, h, along = 0) => {
        const p = sackPoint(u + along, q + d);
        return [p.x, y + h, p.z];
      },
      1.94,
      7.23,
      0.1,
    );
  }
}
