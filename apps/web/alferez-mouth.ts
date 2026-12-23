import { streetLens } from "./street-lighting.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { forkPoint, forkSite } from "../../core/pirez-fork.ts";
import { mouthRims, mouthIsland, mouthEdge } from "../../core/alferez-mouth.ts";
import {
  mouthSurvey,
  mouthCuts,
  islandEast,
  islandWest,
} from "../../core/mouth-frame.ts";
import { alferezWalk } from "../../core/alferez.ts";
import { at, frame } from "../../core/light-frame.ts";
import { albahaca } from "../../core/pirez.ts";
import { blend, ease } from "../../core/profile.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// Run the upper wall out to the point of the island. Tile the lower half
// separately. The two road elevations can differ by nearly half a metre.
export function mouthStreet(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  block: (data: number[]) => void,
) {
  const here = (u: number, q: number) => {
    const p = forkPoint(u, q);
    return inside(p.x, p.z);
  };
  const xyz = (u: number, q: number, h: number): V => {
    const p = forkPoint(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const column = (j: number) => {
    const u = mouthCuts[j],
      west = islandWest(u),
      east = islandEast(u);
    const a = at(...mouthIsland[0][j].edge, albahaca),
      c = at(...mouthIsland[1][j].edge, albahaca);
    const top = net.height(a.x, a.z),
      low = net.height(c.x, c.z);
    const p = (s: number, h: number): V => [
      blend(a.x, c.x, s),
      blend(top, low, s) + h,
      blend(a.z, c.z, s),
    ];
    const wall = east + blend(0.37, 0.91, ease(u, 17.58, 24.5));
    const f = (q: number, h: number): V => {
      const d = forkPoint(u, wall + q);
      return [d.x, top + h, d.z];
    };
    return { p, top, low, width: west - east, u, f, wall };
  };
  for (let i = 1; i < mouthCuts.length; i++) {
    const a = column(i - 1),
      c = column(i);
    if (!here(0.5 * (a.u + c.u), a.wall)) continue;
    for (const sign of [-1, 1]) {
      const pt = (s: typeof a, d: number, h: number) => {
        const edge = Math.min(0.5, d / Math.max(0.0001, s.width));
        const t = sign < 0 ? edge : 1 - edge;
        const p = s.p(t, h);
        if (s.u < 25.5 && sign === 1) p[1] = s.low + h;
        return p;
      };
      const face = (
        x: number,
        y: number,
        d: number,
        e: number,
        color: number,
        tile = false,
      ) => {
        b.quad(pt(a, x, d), pt(c, x, d), pt(c, y, e), pt(a, y, e), color);
        if (tile) b.pavement.panel(b.xyz.length, -2, a.u, c.u, x, x, y, y);
      };
      face(0, 0, -0.32, 0.128, 0x897e70);
      face(0, 0.026, 0.128, 0.145, 0xd4cfc5);
      face(0.026, 0.181, 0.145, 0.145, i % 5 ? 0xc0bbb1 : 0xb1aaa0);
      face(0.181, 0.207, 0.145, 0.137, 0x80776d);
      const fill = (s: typeof a) => {
        const p = s.p(0.5, 0.138);
        if (s.u <= 25.5) p[1] = s.low + 0.138;
        return p;
      };
      const start = pt(a, 0.207, 0.137),
        end = pt(c, 0.207, 0.137);
      b.quad(start, end, fill(c), fill(a), sign < 0 ? 0xc1bba9 : 0xcac1b1);
      b.pavement.panel(
        b.xyz.length,
        -2,
        a.u,
        c.u,
        0.207,
        0.207,
        0.5 * c.width,
        0.5 * a.width,
      );
    }
    if (c.u > 25.4) continue;
    const rail = (s: typeof a, h: number) => s.f(0, h);
    const corner = (s: typeof a, d: number) => {
      const [x, , z] = s.f(d, 0);
      return [x * 10, z * 10];
    };
    block([
      0,
      ...corner(a, -0.187),
      ...corner(a, 0.187),
      ...corner(c, 0.187),
      ...corner(c, -0.187),
    ]);
    for (const k of [-1, 1]) {
      const p = (s: typeof a, h: number) => s.f(k * 0.168, h);
      const base = b.xyz.length;
      b.quad(p(a, -0.61), p(c, -0.61), p(c, 0.473), p(a, 0.473), 0xaba08b);
      b.pavement.add(
        base,
        b.xyz.length,
        10,
        Math.cos(forkSite.yaw),
        Math.sin(forkSite.yaw),
      );
    }
    member(props, rail(a, 0.507), rail(c, 0.507), 0.41, 0.08, 0xcac2ac);
    if (i % 5 === 1)
      member(props, rail(a, 0.5), rail(a, 1.485), 0.062, 0.062, 0x39464a);
    for (const h of [0.65, 0.89, 1.16, 1.45])
      member(props, rail(a, h), rail(c, h), 0.042, 0.042, 0x39464a);
    if (mouthCuts[i + 1] > 25.4) {
      b.quad(
        c.f(-0.168, -0.38),
        c.f(0.168, -0.38),
        c.f(0.168, 0.48),
        c.f(-0.168, 0.48),
        0x9f907c,
      );
      member(props, rail(c, 0.46), rail(c, 1.49), 0.083, 0.083, 0x39464a);
    }
  }
  // The front wall of the OSM block runs from q = -14.47 to -13.80.
  // Continue the paving from the actual back edge around the corner,
  // spanning both road meshes. Split the apron to follow the steep grade.
  const apron = mouthRims[0].map((r) =>
    frame(at(...r.back, albahaca), forkSite),
  );
  for (const p of alferezWalk[1].slice(1)) {
    const t = frame(
      { x: p.x + p.width * p.nx, z: p.z + p.width * p.nz },
      forkSite,
    );
    if (t.u > 55.9) break;
    apron.push(t);
  }
  for (let i = 1; i < apron.length; i++) {
    const a = apron[i - 1],
      c = apron[i];
    if (!here((a.u + c.u) / 2, (a.q + c.q) / 2)) continue;
    const band = (s: typeof a, d: number, h = 0.133) =>
      xyz(
        s.u,
        blend(
          s.q + 0.025,
          Math.min(s.q - 0.11, -14.53 + 0.47 * ease(s.u, 32, 55)),
          d,
        ),
        h,
      );
    for (let k = 0; k < 6; k++) {
      const l = k / 6,
        r = (k + 1) / 6;
      b.quad(
        band(a, l),
        band(c, l),
        band(c, r),
        band(a, r),
        k === 5 ? 0xafa596 : 0xbdb6a8,
      );
      b.pavement.panel(
        b.xyz.length,
        -2,
        a.u,
        c.u,
        (a.q + 14.5) * (1 - l),
        (c.q + 14.5) * (1 - l),
        (c.q + 14.5) * (1 - r),
        (a.q + 14.5) * (1 - r),
      );
    }
    b.quad(
      band(a, 1),
      band(c, 1),
      band(c, 1, -1.42),
      band(a, 1, -1.42),
      0x877761,
    );
    if (i === apron.length - 1)
      b.quad(
        band(c, 0),
        band(c, 1),
        band(c, 1, -0.62),
        band(c, 0, -0.62),
        0x847b70,
      );
  }
  // Render the street-facing perimeter of the garden in small panels.
  // Stop the coping at the corner of the residential block.
  const path = mouthSurvey.garden.path;
  for (let i = 8; i > 0; i--) {
    const [u, q] = path[i],
      [v, r] = path[i - 1];
    const count = Math.ceil(Math.hypot(u - v, q - r) / 0.55);
    for (let j = 0; j < count; j++) {
      const a = blend(u, v, j / count),
        c = blend(u, v, (j + 1) / count),
        l = blend(q, r, j / count),
        m = blend(q, r, (j + 1) / count);
      if (!here((a + c) * 0.5, (l + m) * 0.5)) continue;
      b.quad(
        xyz(a, l, -0.69),
        xyz(c, m, -0.69),
        xyz(c, m, 0.268),
        xyz(a, l, 0.268),
        0x897864,
      );
      member(props, xyz(a, l, 0.29), xyz(c, m, 0.29), 0.187, 0.125, 0xc0ad95);
    }
  }
  // Illustrative lighting, distinct from the measured edges and dashes.
  for (const [u, k] of [
    [29, -1],
    [34, 1],
    [44, -1],
    [46, 1],
  ]) {
    const q = mouthEdge(u, k) + 0.65 * k;
    if (!here(u, q)) continue;
    const f = (r: number, h: number): V => {
      const p = xyz(u, q, h);
      p[0] += Math.sin(forkSite.yaw) * k * r;
      p[2] -= Math.cos(forkSite.yaw) * k * r;
      return p;
    };
    const root = forkPoint(u, q);
    posts.push({ ...root, radius: 0.085, fixture: "lamp" });
    props.beam(f(0, -0.17), f(0, 7.36), 0.076, 0x485256);
    props.beam(f(0, 0.11), f(0, 0.48), 0.109, 0x3e4748);
    member(props, f(0, 7.28), f(0.91, 7.91), 0.11, 0.12, 0x455356);
    member(props, f(0.91, 7.91), f(2, 8.06), 0.099, 0.089, 0x455356);
    member(props, f(1.86, 8.04), f(2.84, 8.04), 0.43, 0.156, 0x525d5f);
    member(
      props,
      f(1.93, 7.957),
      f(2.79, 7.957),
      0.339,
      0.034,
      streetLens(0xfff1cf),
    );
    props.lamps.push(f(2.36, 7.95));
  }
}
