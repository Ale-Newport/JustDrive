import { streetLens } from "./street-lighting.ts";
import { aulagaRims, aulagaSurvey } from "../../core/aulaga.ts";
import { northStreet } from "./alferez-norte.ts";
import { northRims, northIsland } from "../../core/alferez-norte.ts";
import { mouthStreet } from "./alferez-mouth.ts";
import { forkStreet } from "./pirez-fork.ts";
import { mouthRims, mouthIsland } from "../../core/alferez-mouth.ts";
import { forkRims } from "../../core/pirez-fork.ts";
import { terraceRims } from "../../core/alferez-terrace.ts";
import { terraceStreet } from "./alferez-terrace.ts";
import { palmRims } from "../../core/palm-crossing.ts";
import { riseRims } from "../../core/pirez-rise.ts";
import { courtRims } from "../../core/pirez-court.ts";
import { pirezStreet } from "./pirez-street.ts";
import { pirezRims, pirezSurvey } from "../../core/pirez.ts";
import type { Trunk } from "../../core/contact.ts";
import {
  albahaca,
  curb,
  laneCentre,
  schoolRows,
  schoolSurvey,
  schoolLip,
  schoolSlab,
  schoolLocal,
  schoolStrokes,
  schoolDrains,
} from "../../core/saramago.ts";
import { at } from "../../core/light-frame.ts";
import type { Network } from "../../core/network.ts";
import type { Mark } from "../../core/markings.ts";
import { alferezGrates } from "../../core/alferez.ts";
import { mallGrates } from "../../core/mall.ts";
import { avenueDrains } from "../../core/avenue.ts";
import { member } from "./matias.ts";
import { streetMask } from "./street-mask.ts";
import type { Batch, V } from "./world.ts";

// Both outer sections meet the offset cross-sections of the next
// unsurveyed graph segments. Keep the landings level through both zebras.
export const southTie = -16.8021802474;
// The east slip lane terminates at the same node as Hoya del Enamorado.
// Keep the two incoming mouths separate up to the end of the island.
const slip = (side: number): [number, number] => [
  -22.795213 - side * 1.95 * Math.sin(-0.021391215),
  3.088409 + side * 1.95 * Math.cos(-0.021391215),
];
const paving = schoolSurvey.paving.map((p) => [
  p.u - p.length * 0.5,
  p.u + p.length * 0.5,
]);
function stations() {
  const cuts = [southTie, -7.5, 148, ...paving.flat()];
  for (const row of schoolRows)
    cuts.push(
      row.lo - 1.07,
      row.lo,
      row.u - 0.22,
      row.u + 0.22,
      row.hi,
      row.hi + 1.07,
    );
  for (let i = -16; i < 148; i += 1.02)
    if (!cuts.some((d) => Math.abs(i - d) < 0.035)) cuts.push(i);
  return cuts.sort((x, y) => x - y);
}
const cuts = stations();
export function schoolSection(
  u: number,
  side: number,
  d = 0,
): [number, number] {
  const t = Math.max(0, (-7.5 - u) / (-7.5 - southTie));
  const offset = side * (3.12 + d);
  const bend = 0.3203557087345341;
  return [
    u - t * offset * Math.sin(bend),
    (1 - t) * (laneCentre + side * (curb + d)) +
      t * (-2.450865 + offset * Math.cos(bend)),
  ];
}
function outside(u: number, s: number, d = 0): [number, number] {
  const end = schoolSection(u, s, d);
  if (s < 0 || u >= -7.5) return end;
  return [
    end[0],
    end[1] +
      ((u + 7.5) / (southTie + 7.5)) * (5.186 - schoolSection(southTie, 1)[1]),
  ];
}
const gutters = [-1, 1].flatMap((side) =>
  cuts.slice(1).map((u, i): Mark =>
    schoolLocal({
      a: outside(cuts[i], side),
      b: outside(u, side),
      width: 1.49,
    }),
  ),
);
for (const rim of [
  ...pirezRims,
  ...aulagaRims,
  ...courtRims,
  ...riseRims,
  ...palmRims,
  ...forkRims,
  ...mouthRims,
  ...mouthIsland,
  ...northRims,
  ...northIsland,
  ...terraceRims,
])
  for (let i = 1; i < rim.length; i++)
    gutters.push(
      schoolLocal({ a: rim[i - 1].edge, b: rim[i].edge, width: 1.49 }),
    );
const bindSchool = streetMask(
  albahaca,
  schoolStrokes,
  gutters,
  schoolDrains,
  alferezGrates.length + mallGrates.length + avenueDrains.length,
);

export function schoolStreet(
  b: Batch,
  props: Batch,
  pavement: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  road: number,
  posts: Trunk[],
  block: (data: number[]) => void,
) {
  terraceStreet(b, props, net, inside, posts, block);
  forkStreet(b, props, net, inside, posts, block);
  northStreet(b, props, net, inside, posts, block);
  mouthStreet(b, props, net, inside, posts, block);
  const f = (u: number, q: number, h = 0): V => {
    const { x, z } = at(u, q, albahaca);
    return [x, net.height(x, z) + h, z];
  };
  const path = (u: number, i: number) => {
    const [x, z] = schoolSection(u, -1);
    const [X, Z] = outside(u, 1);
    if (u >= -7.5) return f(x + ((X - x) * i) / 10, z + ((Z - z) * i) / 10);
    const t = (u + 7.5) / (southTie + 7.5);
    const [midU, midQ] = schoolSection(southTie, 1);
    const m = -7.5 + t * (midU + 7.5),
      q = laneCentre + curb * 0.2 + t * (midQ - laneCentre - curb * 0.2);
    return i <= 6
      ? f(x + ((m - x) * i) / 6, z + ((q - z) * i) / 6)
      : f(m + ((X - m) * (i - 6)) / 4, q + ((Z - q) * (i - 6)) / 4);
  };
  // Join to the last complete three-metre slab of the generic approaches.
  type UV = [number, number];
  function link(a: UV, b0: UV, c: UV, d: UV, h0 = 0.144, h1 = 0.144) {
    const p = (pt: UV, h: number) => f(...pt, h);
    const v = (a: UV, b: UV, t: number): UV => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
    const edge = (x: UV, y: UV) =>
      b.quad(p(x, -0.3), p(y, -0.3), p(y, h1), p(x, h0), 0x897d6a);
    edge(a, b0);
    edge(d, c);
    const v1 = v(a, d, 0.09),
      v2 = v(b0, c, 0.09);
    b.quad(p(a, h0), p(b0, h1), p(v2, h1), p(v1, h0), 0xbdb9ae);
    b.quad(p(v1, h0), p(v2, h1), p(c, h1), p(d, h0), 0xbab5a9);
    b.pavement.panel(
      b.xyz.length,
      -2,
      0,
      Math.hypot(a[0] - b0[0], a[1] - b0[1]),
      0,
      0,
      2.1,
      2.1,
    );
  }
  const join = at(-20, 3, albahaca);
  if (inside(join.x, join.z)) {
    const [u, q] = slip(-1),
      [v, r] = slip(1);
    link(
      [-18.731814, -6.378331],
      schoolSection(southTie, -1),
      schoolSection(southTie, -1, 2.58),
      [-18.070515, -8.37149],
      0.122,
    );
    link([v, r], outside(southTie, 1), outside(southTie, 1, 2.58), [
      v,
      r + 2.58,
    ]);
    link(
      [-23.544186, -1.400512],
      [-19.25, 0.025],
      [-19.25, 0.607],
      [-24.205485, 0.592647],
      0.122,
    );
    link(
      [-19.25, 0.025],
      schoolSection(southTie, 1),
      schoolSection(southTie, 1),
      [-19.25, 0.607],
    );
    const bridge = (i: number) =>
      f(u + ((v - u) * i) / 4, q + ((r - q) * i) / 4);
    for (let i = 0; i < 4; i++)
      pavement.quad(
        bridge(i),
        path(southTie, 6 + i),
        path(southTie, 7 + i),
        bridge(i + 1),
        road,
      );
  }
  for (let j = 1; j < cuts.length; j++) {
    const u = cuts[j - 1],
      v = cuts[j],
      mid = (u + v) / 2;
    const p = at(mid, 0, albahaca);
    if (!inside(p.x, p.z)) continue;
    for (let i = 0; i < 10; i++)
      pavement.quad(
        path(u, i),
        path(v, i),
        path(v, i + 1),
        path(u, i + 1),
        road,
      );
    const step = schoolRows.find((r) => mid >= r.lo && mid <= r.hi);
    const guide = step && Math.abs(mid - step.u) < 0.22;
    const band = paving.some(([lo, hi]) => lo < mid && hi > mid);
    for (const s of [-1, 1]) {
      const pt = (x: number, d: number, h: number) => f(...outside(x, s, d), h);
      function edge(
        start: number,
        end: number,
        color: number,
        h0: number,
        h1: number,
      ) {
        b.quad(
          pt(u, start, schoolLip(u) + h0),
          pt(v, start, schoolLip(v) + h0),
          pt(v, end, schoolLip(v) + h1),
          pt(u, end, schoolLip(u) + h1),
          color,
        );
      }
      function slab(
        start: number,
        end: number,
        color: number,
        code: -2 | -3 | -8 = -2,
      ) {
        b.quad(
          pt(u, start, schoolSlab(u, start)),
          pt(v, start, schoolSlab(v, start)),
          pt(v, end, schoolSlab(v, end)),
          pt(u, end, schoolSlab(u, end)),
          color,
        );
        b.pavement.panel(b.xyz.length, code, u, v, start, start, end, end);
      }
      edge(0, 0, 0x897e70, -0.34, -0.017);
      edge(0, 0.026, 0xd3cfc5, -0.017, 0);
      edge(0.026, 0.18, j % 6 ? 0xbdb9ae : 0xcac6bc, 0, 0);
      edge(0.18, 0.24, 0x887f73, 0, -0.008);
      const stone = s > 0 ? (band ? 0x918e87 : 0xc4bfb4) : 0xaea698;
      slab(0.24, 0.84, step ? 0xbd6243 : stone, step ? -3 : -2);
      slab(0.84, 1.69, guide ? 0xc4775c : stone, guide ? -8 : -2);
      slab(1.69, 2.54, guide ? 0xc4775c : stone, guide ? -8 : -2);
      const depth = 2.58;
      slab(2.54, depth, 0x8c8274);
      b.quad(
        pt(u, depth, 0.144),
        pt(v, depth, 0.144),
        pt(v, depth, -0.25),
        pt(u, depth, -0.25),
        0x897d6a,
      );
    }
  }
  pirezStreet(b, props, pavement, inside, road, f, posts);
  bindSchool(pavement);
  for (const { u, side } of [
    ...[...schoolSurvey.lamps, pirezSurvey.lamp].map(({ u }) => ({
      u,
      side: 1,
    })),
    ...aulagaSurvey.lamps.map(([m]) => ({ u: m!.x, side: -1 })),
  ]) {
    const q = side > 0 ? 6.96 : -5.85;
    const p = at(u, q, albahaca);
    if (!inside(p.x, p.z)) continue;
    posts.push({ x: p.x, z: p.z, radius: 0.119, fixture: "lamp" });
    const steel = 0x626963;
    member(props, f(u, q, -0.18), f(u, q, 0.48), 0.238, 0.238, 0x4b5354);
    member(props, f(u, q, 0.48), f(u, q, 7.61), 0.138, 0.138, steel);
    member(
      props,
      f(u, q, 7.55),
      f(u, q - side * 0.68, 8.04),
      0.115,
      0.115,
      steel,
    );
    member(
      props,
      f(u, q - side * 0.68, 8.04),
      f(u, q - side * 1.85, 8.19),
      0.089,
      0.089,
      steel,
    );
    member(
      props,
      f(u, q - side * 1.7, 8.2),
      f(u, q - side * 2.85, 8.22),
      0.43,
      0.134,
      0x596165,
    );
    member(
      props,
      f(u, q - side * 1.82, 8.12),
      f(u, q - side * 2.74, 8.14),
      0.36,
      0.043,
      streetLens(0xffedb5),
    );
    props.lamps.push(f(u, q - side * 2.28, 8.08));
  }
}
