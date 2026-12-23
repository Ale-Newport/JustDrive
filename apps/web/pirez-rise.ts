import { streetLens } from "./street-lighting.ts";
import { stairSide, stepCount, landingHeight } from "../../core/palm-steps.ts";
import { palmPoint, palmHalfWidth } from "../../core/palm-crossing.ts";
import { at } from "../../core/light-frame.ts";
import { albahaca } from "../../core/pirez.ts";
import {
  pathBreak,
  riseRims,
  riseLane,
  riseSurvey,
} from "../../core/pirez-rise.ts";
import { blend } from "../../core/profile.ts";
import type { Network, Point } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// Retain the masonry beneath the former pitches as seen from below. The
// coping follows the back of the sidewalk, not the coarse bank of the MDT.
export function riseGround(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  detail: boolean,
  block: (data: number[]) => void,
) {
  if (inside(46051, 10796)) linkSteps(b, props, net);
  for (const [x, z, height] of [
    [46051.37, 10791.1, 7.37],
    [46051.34, 10805.2, 6.42],
  ]) {
    if (!inside(x, z)) continue;
    const y = net.height(x, z);
    palm(props, x, y - 0.56, z, height, detail);
    posts.push({ x, z, radius: 0.35 });
  }
  const top = (p: Point, h: number): V => [p.x, net.height(p.x, p.z) + h, p.z];
  for (const [side, rim] of riseRims.entries()) {
    const west = side === 1;
    const wall = rim.map((r) => at(...r.back, albahaca));
    for (let j = 1; j < wall.length; j++) {
      const s = rim[j].station;
      // Leave the path past the courts and the crossing open.
      if (west ? s > pathBreak.start && s < pathBreak.end : s > -4.5) continue;
      const a = wall[j - 1],
        c = wall[j];
      if (!inside((a.x + c.x) / 2, (a.z + c.z) / 2)) continue;
      const len = Math.hypot(c.x - a.x, c.z - a.z);
      const yaw = Math.atan2(c.z - a.z, c.x - a.x);
      const high = west && s <= pathBreak.start;
      const bottom = high ? -6.5 : -2.63;
      const cap = high ? 0.88 : west ? 0.69 : 0.56;
      const rail = high ? 2.36 : 1.32;
      const face = west ? -1 : 1;
      const v = (t: number, d: number, h: number): V => {
        const p = at(len * t, d * face, { ...a, yaw });
        return [p.x, blend(top(a, 0)[1], top(c, 0)[1], t) + h, p.z];
      };
      const pair = (t: number, d: number) => {
        const [x, , z] = v(t, d, 0);
        return [x * 10, z * 10];
      };
      block([
        0,
        ...pair(-0.03, -0.125),
        ...pair(1.03, -0.125),
        ...pair(1.03, 0.125),
        ...pair(-0.03, 0.125),
      ]);
      const strip = (y: number, Y: number, d: number, col: number) =>
        b.quad(v(0, d, y), v(1, d, y), v(1, d, Y), v(0, d, Y), col);
      const faceStart = b.xyz.length;
      strip(bottom, cap, 0, high ? 0xaa957c : 0xa8a493);
      b.pavement.add(faceStart, b.xyz.length, 10, 0, 1);
      strip(0.142, 0.29, 0.012, high ? 0x736455 : 0x858073);
      strip(cap - 0.079, cap, 0.013, 0x897c69);
      if (j % 5 === 1)
        props.beam(v(0, 0.015, 0.29), v(0, 0.015, cap), 0.012, 0x716756);
      member(props, v(0, 0, cap), v(1, 0, cap), 0.26, 0.084, 0xd4c9b8);
      if (j % 4 === 0)
        member(
          props,
          v(0, 0, cap),
          v(0, 0, rail + 0.029),
          0.061,
          0.06,
          0x3e4744,
        );
      for (const h of [cap + 0.13, rail])
        props.beam(v(0, 0, h), v(1, 0, h), 0.028, 0x46534c);
      const n = Math.max(1, Math.round(len / 0.143));
      for (let k = 0; k < n; k++)
        props.beam(v(k / n, 0, cap), v(k / n, 0, rail), 0.012, 0x354441);
    }
  }
  // The poles and lanterns are illustrative. Store a solid base and the
  // light source together so that either is removed on a sector change.
  for (const [site, lateral] of [
    ...[28, 56, 82, 104].map((s) => [riseLane(s, 0), 3.87] as const),
    ...[-88, -61, -34, -6.8].map(
      (s) => [palmPoint(s, 0), -(palmHalfWidth(s) + 0.71)] as const,
    ),
  ]) {
    const p = at(0, lateral, site);
    if (!inside(p.x, p.z)) continue;
    const peg = (d: number, h: number): V => {
      const a = at(0, -Math.sign(lateral) * d, p);
      return [a.x, net.height(p.x, p.z) + h, a.z];
    };
    const bar = (a: V, c: V, d: number, thick: number, col = 0x5d6768) =>
      member(props, a, c, d, thick, col);
    bar(peg(0, -0.24), peg(0, 0.56), 0.212, 0.212, 0x454947);
    bar(peg(0, 0.52), peg(0, 7.44), 0.125, 0.125);
    bar(peg(0, 7.37), peg(0.72, 7.95), 0.109, 0.109);
    bar(peg(0.72, 7.95), peg(1.96, 8.07), 0.077, 0.077);
    bar(peg(1.71, 8.07), peg(2.85, 8.07), 0.412, 0.147);
    bar(peg(1.81, 7.99), peg(2.75, 7.99), 0.324, 0.049, streetLens(0xffe7ac));
    props.lamps.push(peg(2.28, 7.96));
    posts.push({ x: p.x, z: p.z, radius: 0.106, fixture: "lamp" });
  }
}

// On the 2021 flight one of the south end lines is hidden. Retain the
// measured MA line there. The inner sports markings are approximations.
export function oldPitches(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
) {
  const fields = riseSurvey.sidelines;
  for (const [i, pitch] of fields[1].entries()) {
    const [a, d] = pitch.limits.map((p) => p![0]);
    const [start, centre, end] = pitch.cross.map(
      (p, j) => (p ?? fields[0][i].cross[j])![0],
    );
    const mid = (a + d) * 0.5;
    const c = at(mid, centre, riseSurvey.pitch);
    if (!inside(c.x, c.z)) continue;
    const loc = (x: number, z: number, h = 0.056): V => {
      const p = at(x, z, riseSurvey.pitch);
      return [p.x, net.height(p.x, p.z) + h, p.z];
    };
    const tile = (x: number, z: number, X: number, Z: number, col: number) =>
      b.quad(loc(x, z), loc(x, Z), loc(X, Z), loc(X, z), col);
    const surfaceStart = b.xyz.length;
    const L = i ? blend(fields[1][i - 1].limits[1]![0], a, 0.5) : a - 1.65;
    const R = i < 2 ? blend(d, fields[1][i + 1].limits[0]![0], 0.5) : d + 1.65;
    for (let k = 0; k < 24; k++) {
      const z = blend(start, end, k / 24),
        Z = blend(start, end, (k + 1) / 24);
      tile(L, z, a, Z, 0x985e4a);
      tile(d, z, R, Z, 0x935a4b);
      for (let j = 0; j < 12; j++) {
        tile(
          blend(a, d, j / 12),
          z,
          blend(a, d, (j + 1) / 12),
          Z,
          [0x818b68, 0x808a68, 0x7d8868, 0x80896b][
            (j * 13 + k * 19 + j * k) % 4
          ],
        );
      }
    }
    for (let j = 0; j < 12; j++) {
      const l = blend(L, R, j / 12),
        r = blend(L, R, (j + 1) / 12);
      tile(l, start - 1.66, r, start, 0x985e4a);
      tile(l, end, r, end + 1.65, 0x965742);
    }
    b.pavement.add(
      surfaceStart,
      b.xyz.length,
      9,
      Math.cos(riseSurvey.pitch.yaw),
      Math.sin(riseSurvey.pitch.yaw),
    );
    // Short ribbons follow the terrain, including under the bottom arc.
    function line(
      x: number,
      z: number,
      X: number,
      Z: number,
      w = 0.124,
      col = 0xebe6d3,
    ) {
      const l = Math.hypot(X - x, Z - z),
        dx = ((Z - z) * w) / (2 * l),
        dz = ((x - X) * w) / (2 * l);
      const steps = Math.ceil(l / 1.35);
      const v = (j: number, s: number) =>
        loc(
          blend(x, X, j / steps) + s * dx,
          blend(z, Z, j / steps) + s * dz,
          0.081,
        );
      for (let j = 0; j < steps; j++)
        props.quad(v(j, -1), v(j, 1), v(j + 1, 1), v(j + 1, -1), col);
    }
    line(a, start, a, end);
    line(d, start, d, end);
    for (const z of [start, centre, end]) line(a, z, d, z);
    for (const z of [start, end]) {
      const sign = z === start ? 1 : -1;
      const arc = (angle: number, r: number) =>
        [mid + r * Math.cos(angle), z + sign * r * Math.sin(angle)] as const;
      for (const r of [6.04, 9.12]) {
        for (let j = 0; j < 32; j++) {
          if (r > 7 && j % 2) continue;
          const [x, y] = arc((j * Math.PI) / 32, r),
            [X, Y] = arc(((j + 1) * Math.PI) / 32, r);
          line(x, y, X, Y, r > 7 ? 0.077 : 0.117, r > 7 ? 0xc1bdac : 0xe5e1c8);
        }
      }
      for (const x of [mid - 1.5, mid + 1.5]) {
        member(props, loc(x, z), loc(x, z, 2.1), 0.093, 0.093, 0xd7d5c1);
        props.beam(loc(x, z, 2.06), loc(x, z - 0.91 * sign), 0.029, 0x74776c);
      }
      member(
        props,
        loc(mid - 1.55, z, 2.1),
        loc(mid + 1.55, z, 2.1),
        0.092,
        0.092,
        0xe5e1d3,
      );
    }
    for (const x of [mid - 5.45, mid + 5.45, mid - 4.1, mid + 4.1])
      line(x, centre - 11.9, x, centre + 11.9, 0.074, 0xb7b795);
    for (const z of [centre - 11.9, centre + 11.9])
      line(mid - 5.45, z, mid + 5.45, z, 0.083, 0xb7b795);
  }
}
// The canopy centres and shadows move between orthophotos. Place the
// stems inside the planting beds, never on a traffic lane or the stairs.
function palm(
  props: Batch,
  x: number,
  y: number,
  z: number,
  h: number,
  detail: boolean,
) {
  const sides = detail ? 13 : 8;
  const stem = (t: number, a: number, d: number): V => [
    x + t * t * 0.19 + Math.cos(a) * d,
    y + t * h,
    z - t * 0.1 + Math.sin(a) * d,
  ];
  const rings = detail ? Math.ceil(h / 0.184) : 9;
  for (let j = 0; j < rings; j++) {
    const r = (t: number) =>
      0.302 + 0.14 * Math.exp(-t * 14) + 0.16 * Math.exp((t - 1) * 11);
    const p = (k: number, t: number) =>
      stem(
        t / rings,
        (k * 2 * Math.PI) / sides,
        r(t / rings) + 0.015 * (t % 2),
      );
    for (let k = 0; k < sides; k++)
      props.quad(
        p(k, j),
        p(k + 1, j),
        p(k + 1, j + 1),
        p(k, j + 1),
        [0x795b3e, 0x806248, 0x896e53, 0x755c42][(k + j * 3) % 4],
      );
  }
  const count = detail ? 45 : 33;
  for (let j = 0; j < count; j++) {
    const theta = j * 2.399963,
      rank = j / count,
      cos = Math.cos(theta),
      sin = Math.sin(theta);
    const reach = 1.2 + rank * 3.1 + 0.36 * Math.sin(j * 12.23);
    const spine = (t: number, q = 0, dy = 0): V => {
      const d = 0.14 + reach * t;
      const lateral = q + 0.37 * t * t * Math.sin(j * 1.32);
      return [
        x + 0.19 + d * cos - lateral * sin,
        y + h + 2.9 * t - 5.64 * rank * t * t + dy,
        z - 0.1 + d * sin + lateral * cos,
      ];
    };
    const dried = rank > 0.904;
    const col = (
      dried ? [0x826440, 0x94794e, 0x79532e] : [0x394f27, 0x647433, 0x455b2b]
    )[j % 3];
    for (let k = 0; k < 8; k++) {
      const t = k / 8,
        T = (k + 1) / 8;
      const w = detail ? 0.055 : 0.29 * Math.sin(Math.PI * (t + 0.06));
      props.quad(
        spine(t, -w),
        spine(t, w),
        spine(T, w * 0.69),
        spine(T, -w * 0.69),
        col,
      );
      if (k < 3)
        props.beam(spine(t), spine(T), 0.041, dried ? 0x765034 : 0x66783d);
    }
    if (!detail) continue;
    for (let k = 0; k < 27; k++) {
      const t = 0.08 + (0.902 * k) / 27;
      const d =
        (0.17 + 0.318 * Math.sin(Math.PI * t)) *
        (0.91 + 0.14 * Math.sin(k * 57 + j)) *
        (t > 0.8 ? 5 * (1 - t) : 1);
      for (const side of [-1, 1]) {
        const tip = spine(
          t + 0.086,
          d * side,
          -d * (0.67 + 0.26 * Math.cos(j + k)),
        );
        props.tri(
          spine(t, 0.018 * side),
          spine(t + 0.029, 0.023 * side),
          tip,
          col,
        );
      }
    }
  }
}
function linkSteps(b: Batch, props: Batch, net: Network) {
  // Span the difference between the two road profiles. Interpolate each
  // flank from its own landing to avoid a vertical slit on the lower side.
  const steps = stepCount;
  const side = (s: number, high: boolean): V => {
    const p = stairSide(s, high);
    return [p.x, landingHeight(net, p, high), p.z];
  };
  const span = (i: number, j: number, s: number): V => {
    const a = side(s, false),
      c = side(s, true);
    return [
      blend(a[0], c[0], i / steps),
      blend(a[1], c[1], j / steps),
      blend(a[2], c[2], i / steps),
    ];
  };
  for (let i = 0; i < steps; i++) {
    const c = i + 1;
    b.quad(
      span(i, c, -1),
      span(c, c, -1),
      span(c, c, 1),
      span(i, c, 1),
      i % 4 ? 0xb5ac9e : 0xc2b7a3,
    );
    b.quad(
      span(i, i, -1),
      span(i, c, -1),
      span(i, c, 1),
      span(i, i, 1),
      0x89796a,
    );
    member(props, span(i, c, -1), span(i, c, 1), 0.064, 0.022, 0xd1ccbf);
  }
  for (const s of [-1, 1]) {
    const f = (t: number, h: number): V => {
      const p = span(t, t, s);
      p[1] += h;
      return p;
    };
    b.quad(f(0, -2.86), f(steps, -2.86), f(steps, 0.24), f(0, 0.24), 0x9a8d7b);
    member(props, f(0, 0.237), f(steps, 0.237), 0.24, 0.104, 0xd0c3ad);
    for (const h of [0.59, 1.08])
      member(props, f(0, h), f(steps, h), 0.058, 0.064, 0x323d3e);
    for (let i = 0; i <= 7; i++) {
      const t = (steps * i) / 7;
      member(props, f(t, 0.28), f(t, 1.08), 0.049, 0.056, 0x454947);
    }
  }
}
