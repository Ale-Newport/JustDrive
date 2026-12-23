import {
  aulagaRims,
  armSpans,
  armPoint,
  armCuts,
  section,
  northStations,
  verges,
} from "../../core/aulaga.ts";
import { courtStreet } from "./pirez-court.ts";
import { northGrid, northRims, northSlab } from "../../core/alferez-norte.ts";
import { northRow } from "../../core/norte-frame.ts";
import { mouthGrid, mouthRims } from "../../core/alferez-mouth.ts";
import { forkRims, forkGrid } from "../../core/pirez-fork.ts";
import {
  driveway,
  terraceRims,
  terraceSlab,
} from "../../core/alferez-terrace.ts";
import { palmRims, palmRow, palmSlab } from "../../core/palm-crossing.ts";
import { riseRims, riseRow, riseSlab } from "../../core/pirez-rise.ts";
import { courtRims } from "../../core/pirez-court.ts";
import type { Batch, V } from "./world.ts";
import { at } from "../../core/light-frame.ts";
import { albahaca } from "../../core/saramago.ts";
import {
  branchAxis,
  branchHalf,
  pirezRims,
  spine,
  arm,
  outer,
  sideRoad,
  corners,
  mouth,
  pirezPaving,
  pirezRow,
  type Rim,
} from "../../core/pirez.ts";
import { member } from "./matias.ts";
import type { Trunk } from "../../core/contact.ts";
type UV = [number, number];
type Project = (u: number, q: number, h?: number) => V;
function lerp(a: UV, b: UV, t: number): UV {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
export function pirezStreet(
  b: Batch,
  props: Batch,
  pavement: Batch,
  inside: (x: number, z: number) => boolean,
  road: number,
  f: Project,
  posts: Trunk[],
) {
  const owns = (p: UV) => {
    const { x, z } = at(...p, albahaca);
    return inside(x, z);
  };
  // The two transverse grids and the fans meet at q=6.35. Only one
  // sector emits each slab, even on the cell boundary through the bend.
  for (const [cuts, profile, n] of [
    [spine, outer, 10],
    [arm, sideRoad, 8],
    [northStations, section, 10],
  ] as const) {
    const lane = (u: number, i: number) =>
      f(...lerp(profile(u, -1), profile(u, 1), i / n));
    for (let j = 1; j < cuts.length; j++) {
      const a = cuts[j - 1],
        r = cuts[j];
      if (!owns(lerp(profile(a, -1), profile(r, 1), 0.5))) continue;
      for (let i = 0; i < n; i++)
        pavement.quad(
          lane(a, i),
          lane(r, i),
          lane(r, i + 1),
          lane(a, i + 1),
          road,
        );
    }
  }
  for (const rim of corners) {
    const centre: UV = [rim.at(-1)!.edge[0], mouth];
    if (!owns(centre)) continue;
    const point = (j: number, t: number) =>
      f(...lerp(centre, rim[j].edge, t / 8));
    for (let i = 1; i < rim.length; i++) {
      pavement.tri(f(...centre), point(i - 1, 1), point(i, 1), road);
      for (let k = 1; k < 8; k++)
        pavement.quad(
          point(i - 1, k),
          point(i - 1, k + 1),
          point(i, k + 1),
          point(i, k),
          road,
        );
    }
  }
  // Stretch the same station grid across the flare. Every slab owns
  // its sector independently, including the 10560 m tile boundary.
  for (let i = 1; i < armSpans.length; i++) {
    const p = (j: number, k: number) => armPoint(j, armCuts[k][1]);
    for (let k = 1; k < armCuts.length; k++) {
      const a = p(i - 1, k - 1),
        d = p(i, k);
      if (owns(lerp(a, d, 0.5)))
        pavement.quad(
          f(...a),
          f(...p(i - 1, k)),
          f(...d),
          f(...p(i, k - 1)),
          road,
        );
    }
    for (const verge of verges) {
      const a = verge[i - 1],
        d = verge[i];
      if (!owns([(a.u + d.u) / 2, (a.q + d.q) / 2])) continue;
      const start = b.xyz.length;
      const gravel = (pt: typeof a, w: number) =>
        f(pt.u + pt.nx * w, pt.q + pt.nz * w, w === 0 ? 0 : 0.018);
      for (const w of [0, 0.8, 1.6])
        b.quad(
          gravel(a, w),
          gravel(d, w),
          gravel(d, w + 0.8),
          gravel(a, w + 0.8),
          0x89765b,
        );
      b.pavement.add(
        start,
        b.xyz.length,
        5,
        Math.cos(albahaca.yaw),
        Math.sin(albahaca.yaw),
      );
    }
  }
  courtStreet(pavement, inside, road, f);
  for (const [left, right] of [
    riseRims,
    palmRims,
    terraceRims,
    ...forkGrid,
    ...mouthGrid,
    ...northGrid,
  ]) {
    const slice = (j: number, t: number) =>
      lerp(left[j].edge, right[j].edge, t);
    for (let j = 1; j < left.length; j++) {
      if (!owns(lerp(slice(j - 1, 0.5), slice(j, 0.5), 0.5))) continue;
      const point = (k: number, i: number) => f(...slice(k, i / 18));
      for (let i = 0; i < 18; i++)
        pavement.quad(
          point(j - 1, i),
          point(j, i),
          point(j, i + 1),
          point(j - 1, i + 1),
          road,
        );
    }
  }
  for (const path of [
    ...pirezRims,
    ...aulagaRims,
    ...courtRims,
    ...riseRims,
    ...palmRims,
    ...forkRims,
    ...mouthRims,
    ...northRims,
    terraceRims[0],
  ]) {
    const terrace = path === terraceRims[0];
    const palm = palmRims.includes(path),
      north = northRims.includes(path);
    const upper = riseRims.includes(path);
    const row = north ? northRow : palm ? palmRow : upper ? riseRow : pirezRow;
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        r = path[j],
        mid = lerp(a.edge, r.edge, 0.5);
      if (!owns(mid)) continue;
      const pt = (s: Rim, d: number, h: number): V => {
        const p = f(...lerp(s.edge, s.back, d / s.depth), h);
        // Keep the walk flat next to the retaining wall. Sampling its
        // back from the terrain would draw a ramp up the vertical face.
        if (
          forkRims.includes(path) ||
          (palm && s.station > 4 && path === palmRims[0])
        ) {
          const weight = palm ? Math.min(1, (s.station - 4) / 6) : 1;
          p[1] += (f(...s.edge, h)[1] - p[1]) * weight;
        }
        return p;
      };
      const face = (
        d: number,
        e: number,
        y: number,
        Y: number,
        color: number,
      ) =>
        b.quad(
          pt(a, d, a.height + y),
          pt(r, d, r.height + y),
          pt(r, e, r.height + Y),
          pt(a, e, a.height + Y),
          color,
        );
      face(0, 0, -0.31, -0.019, 0x897e70);
      face(0, 0.026, -0.019, 0, 0xd4cfc5);
      face(0.026, 0.18, 0, 0, j % 8 ? 0xbdb9ae : 0xcac6bc);
      face(0.18, 0.24, 0, -0.008, 0x897f74);
      const x = (a.station + r.station) * 0.5;
      const step =
        (north || palm || upper || a.branch) && x > row.lo && x < row.hi;
      const guide = step && Math.abs(x - row.u) < 0.22;
      const tile = (s: Rim, d: number) =>
        pt(
          s,
          d,
          terrace
            ? terraceSlab(s.station, d)
            : north
              ? northSlab(s.station, d)
              : palm
                ? palmSlab(s.station, d)
                : upper
                  ? riseSlab(s.station, d)
                  : s.branch
                    ? pirezPaving(s.station, d)
                    : 0.136 +
                      0.008 * Math.max(0, Math.min(1, (d - 0.84) / 1.7)),
        );
      const shade =
        terrace && driveway(x) ? 0x9e9789 : a.dark ? 0x8e8d87 : 0xc5c1b6;
      for (const [lo, hi, c, id] of [
        [0.24, 0.84, step ? 0xbd6243 : shade, step ? -3 : -2],
        [0.84, Infinity, guide ? 0xc4775c : shade, guide ? -8 : -2],
      ] as const) {
        const left = Math.min(hi, a.depth),
          right = Math.min(hi, r.depth);
        b.quad(tile(a, lo), tile(r, lo), tile(r, right), tile(a, left), c);
        b.pavement.panel(
          b.xyz.length,
          id,
          a.station,
          r.station,
          lo,
          lo,
          right,
          left,
        );
      }
      b.quad(
        pt(a, a.depth, 0.144),
        pt(r, r.depth, 0.144),
        pt(r, r.depth, -0.36),
        pt(a, a.depth, -0.36),
        0x897d6a,
      );
      if (a.branch && mid[0] < branchAxis) {
        const wall = (s: Rim, h: number) => f(s.back[0] - 0.12, s.back[1], h);
        b.quad(
          wall(a, -0.42),
          wall(r, -0.42),
          wall(r, 1.02),
          wall(a, 1.02),
          0xa7947f,
        );
        member(props, wall(a, 1.05), wall(r, 1.05), 0.28, 0.11, 0xd6cbb7);
        member(props, wall(a, 2.4), wall(r, 2.4), 0.036, 0.035, 0x404f4c);
        if (j % 3 === 1)
          member(props, wall(a, 1), wall(a, 2.44), 0.059, 0.063, 0x384849);
        for (let i = 0; i < 4; i++) {
          const [u, q] = lerp(a.back, r.back, i / 4);
          props.beam(
            f(u - 0.11, q, 1.07),
            f(u - 0.11, q, 2.39),
            0.012,
            0x6a7165,
          );
        }
      }
    }
  }
  // The yield marking is visible in all three flights. The vertical
  // support is an interpretation, outside the turning envelope.
  const u = 162.62,
    q = 11.46;
  if (owns([u, q])) {
    const p = at(u, q, albahaca);
    posts.push({ x: p.x, z: p.z, radius: 0.052, fixture: "yield" });
    props.beam(f(u, q, -0.3), f(u, q, 2.85), 0.052, 0x69757a);
    props.beam(f(u, q, 0.16), f(u, q, 0.33), 0.087, 0x4e5658);
    const y = f(u, q, 2.61)[1];
    const tri = (w: number, t: number, c: number) => {
      const pt = (a: number, h: number): V => {
        const [x, , z] = f(u + a, q + t);
        return [x, y + h, z];
      };
      props.tri(pt(-w, 0.58 * w), pt(w, 0.58 * w), pt(0, -1.15 * w), c);
    };
    tri(0.493, 0.052, 0x4c5051);
    tri(0.48, 0.068, 0xf4eee1);
    tri(0.452, 0.075, 0xb32c20);
    tri(0.322, 0.082, 0xfffcf4);
    for (const h of [2.41, 2.73])
      props.beam(f(u - 0.13, q, h), f(u + 0.13, q, h), 0.025, 0x9b9d96);
  }
}
