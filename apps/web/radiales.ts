import { at } from "../../core/light-frame.ts";
import {
  radialArms,
  outerLip,
  innerLip,
  slab,
  radialEnd,
  type Arm,
  type Leg,
} from "../../core/radiales.ts";
import { outer } from "../../core/valeriano.ts";
import { blend } from "../../core/profile.ts";
import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";

// Radial fans meet the outer circle on one end, and the two straight
// carriageways on the other. The nose of the refuge begins beyond the fan.
export function buildRadiales(
  b: Batch,
  pavement: Batch,
  net: Network,
  road: number,
  inside: (x: number, z: number) => boolean,
) {
  for (const a of radialArms)
    for (const l of a.legs) {
      const pos = (u: number, q: number, h = 0): V => {
        const { x, z } = at(u, q, a.site);
        return [x, net.height(x, z) + h, z];
      };
      const owner = (u: number) => {
        const { x, z } = at(u, l.sign * l.lane, a.site);
        return inside(x, z);
      };
      const seam = 34;
      const start = Math.sqrt(outer ** 2 - l.flare ** 2);
      const cuts = [
        seam,
        a.nose,
        radialEnd,
        ...[-3.63, -2.22, -0.23, 0.23, 2.22, 3.63].map((d) => a.u + d),
      ].sort((x, y) => x - y);
      const stations = [start];
      const subdivide = (x: number, step: number) => {
        const last = stations.at(-1)!;
        const n = Math.ceil((x - last) / step);
        for (let i = 1; i <= n; i++) stations.push(blend(last, x, i / n));
      };
      for (const x of cuts)
        subdivide(
          x,
          x <= seam ? 0.62 : x <= a.nose ? 1 : x <= a.u + 3.64 ? 0.34 : 1,
        );
      for (let i = 1; i < stations.length; i++) {
        const u = stations[i - 1],
          v = stations[i];
        if (!owner((u + v) * 0.5)) continue;
        const span = (x: number, s: number) => {
          const q = blend(a.middle, l.sign * outerLip(l, x), s);
          if (x >= seam) return pos(x, q);
          const q0 = blend(a.middle, l.sign * l.flare, s);
          const arc = Math.sqrt(outer ** 2 - q0 ** 2) - 0.009;
          return pos(blend(arc, seam, (x - start) / (seam - start)), q);
        };
        const count = Math.ceil(l.flare - a.middle * l.sign);
        for (let j = 0; j < count; j++) {
          const x = j / count,
            y = (j + 1) / count;
          pavement.quad(span(u, x), span(v, x), span(v, y), span(u, y), road);
        }
        walk(b, a, l, u, v, false, pos);
        if (u >= a.nose) walk(b, a, l, u, v, true, pos);
      }
    }
}

function walk(
  b: Batch,
  a: Arm,
  l: Leg,
  u: number,
  v: number,
  inner: boolean,
  pos: (u: number, q: number, h: number) => V,
) {
  const mid = (u + v) / 2;
  const crossing = Math.abs(mid - a.u) < 2.22;
  const edge = (x: number) => (inner ? innerLip(a, l, x) : outerLip(l, x));
  const avail = (x: number) =>
    inner ? Math.max(0, edge(x) - l.sign * a.middle) : 3.19;
  const point = (x: number, d: number, dy = 0) => {
    const depth = Math.min(avail(x), d);
    return pos(
      x,
      l.sign * (edge(x) + (inner ? -depth : depth)),
      slab(a, x, depth, inner) + dy,
    );
  };
  function band(
    lo: number,
    hi: number,
    c: number,
    h = 0,
    H = 0,
    mode?: -2 | -3 | -8,
  ) {
    if (Math.max(avail(u), avail(v)) <= lo && lo > 0 && hi !== lo) return;
    b.quad(
      point(u, lo, h),
      point(v, lo, h),
      point(v, hi, H),
      point(u, hi, H),
      c,
    );
    if (mode)
      b.pavement.panel(
        b.xyz.length,
        mode,
        u,
        v,
        Math.min(lo, avail(u)),
        Math.min(lo, avail(v)),
        Math.min(hi, avail(v)),
        Math.min(hi, avail(u)),
      );
  }
  band(0, 0, 0x928d84, -0.36, -0.016);
  band(0, 0.026, 0xd4cdc1, -0.016);
  band(0.026, 0.18, Math.floor(mid * 1.52) % 2 ? 0xc2bcb1 : 0xd0cbbf);
  band(0.18, 0.27, 0x918579);
  band(0.27, 0.79, crossing ? 0xb85c41 : 0xaca8a0, 0, 0, crossing ? -3 : -2);
  const guide = Math.abs(mid - a.u) < 0.23;
  const end = inner ? Math.max(avail(u), avail(v)) : 3.19;
  for (let d = 0.79; d < end; d += 0.53)
    band(
      d,
      Math.min(end, d + 0.53),
      guide ? 0xc87950 : 0xaaa79f,
      0,
      0,
      guide ? -8 : -2,
    );
  if (!inner) band(3.19, 3.19, 0x89857a, 0, -0.43);
}
