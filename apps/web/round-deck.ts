import type { Trunk } from "../../core/contact.ts";
import type { Network, Point, Pose } from "../../core/network.ts";
import type { Mark } from "../../core/markings.ts";
import type { Batch, V } from "./world.ts";
import { at, frame } from "../../core/light-frame.ts";
import { albahacaSlab } from "../../core/albahaca-norte.ts";
import { streetPole } from "./street-pole.ts";
import { paintStrokes } from "./diego.ts";
import { penichetDeck } from "./penichet.ts";
type Pair = [number, number];
export function roundDeck({
  centre,
  island,
  outline,
  rims,
  paint,
  slab,
  walks,
  medians,
  widths,
  backs,
  posts: lights,
  tactile,
}: {
  centre: Point & { radius: number };
  island: Pair[];
  outline: Pair[];
  rims: Pair[][];
  paint: Mark[];
  slab: (x: number, z: number, d: number) => number;
  walks: { axis: Pose; half: number }[];
  medians: number[];
  widths: number[];
  // Matching points at the back of a pavement whose width varies.
  backs?: Pair[][];
  // Posts of a roundabout reach towards its centre. On a street, the
  // third value is the direction from the lane to the post.
  posts: (Pair | [number, number, number])[];
  tactile: boolean[];
}) {
  const eastings = outline.map((p) => p[0]),
    from = Math.floor(Math.min(...eastings)),
    to = Math.max(...eastings);
  const deck = island.length
    ? penichetDeck(outline, -63, 260, [island])
    : penichetDeck(outline, from, 2 * (Math.ceil(to) - from) + 1);

  const refuges = medians.map((k) => penichetDeck(rims[k], -60, 230));
  const normals = rims.map((row, k) =>
    row.map((p, i): Pair => {
      const last = row.length - 1,
        loop = island.length > 0 && k === rims.length - 1;
      const normal = ([x, z]: Pair, [u, v]: Pair) => {
        const l = Math.hypot(u - x, v - z);
        return [(v - z) / l, (x - u) / l];
      };
      const [a, c] = normal(
        row[i ? i - 1 : loop ? last - 1 : 0],
        row[i || loop ? i : 1],
      );
      const [d, e] = normal(
        row[i === last && !loop ? i - 1 : i],
        row[i < last ? i + 1 : loop ? 1 : last],
      );
      const w = Math.max(0.94, 1 + a * d + c * e);
      return [(a + d) / w, (c + e) / w];
    }),
  );

  function refugeHeight(x: number, z: number) {
    const p = { x: x + centre.x, z: z + centre.z };
    for (const w of walks) {
      const { u, q } = frame(p, w.axis),
        d = Math.abs(q) - w.half;
      if (Math.abs(u) < 3.13 && d >= -0.001 && d < 1.7)
        return albahacaSlab(u, Math.max(0, d)) - 0.004;
    }
    return 0.128;
  }

  return function render(
    b: Batch,
    props: Batch,
    posts: Trunk[],
    net: Network,
    inside: (x: number, z: number) => boolean,
    road: number,
    quality: number,
  ) {
    const own = (x: number, z: number) => inside(centre.x + x, centre.z + z);
    const pos = (x: number, z: number, h = 0): V => [
      centre.x + x,
      net.height(centre.x + x, centre.z + z) + h,
      centre.z + z,
    ];
    function surface(strips: typeof deck, color: number, refuge = false) {
      const step = refuge ? 0.33 : 1;
      const sample = (x: number, z: number) =>
        pos(x, z, refuge ? refugeHeight(x, z) : 0);
      for (const { a, b: end, l, L, r, R } of strips) {
        if (end - a < 1e-8 || !own((a + end) * 0.5, (l + L + r + R) * 0.25))
          continue;
        let p = sample(a, l),
          q = sample(end, L);
        for (
          let j = Math.floor(Math.min(l, L) / step) + 1;
          j <= Math.ceil(Math.max(r, R) / step);
          j++
        ) {
          const u = sample(a, Math.max(l, Math.min(j * step, r))),
            v = sample(end, Math.max(L, Math.min(j * step, R)));
          b.quad(p, q, v, u, color);
          p = u;
          q = v;
        }
      }
    }
    surface(deck, road);
    for (const refuge of refuges) surface(refuge, 0xcdbfae, true);
    paintStrokes(b, pos, own, paint);
    // Only the tagged crossings have tactile paving. Follow the
    // changing slope of each ramp and stop before its chamfer.
    for (const [i, w] of walks.entries()) {
      if (!tactile[i]) continue;
      for (const side of [-1, 1]) {
        const vertex = (u: number, d: number) => {
          const p = at(u, side * (w.half + d), w.axis);
          return pos(
            p.x - centre.x,
            p.z - centre.z,
            albahacaSlab(u, d) + 0.009,
          );
        };
        const mid = vertex(0, 0.62);
        if (!inside(mid[0], mid[2])) continue;
        for (let j = 0; j < 12; j++)
          for (let k = 0; k < 2; k++) {
            const u = (j - 6) * 0.336,
              d = 0.29 + k * 0.34;
            b.quad(
              vertex(u, d),
              vertex(u + 0.333, d),
              vertex(u + 0.333, d + 0.337),
              vertex(u, d + 0.337),
              0xc69a67,
            );
          }
      }
    }
    // Pole locations and reach are estimates. Keep the foot on the
    // pavement while the light source projects over the outside lane.
    for (const [u, v, a = Math.atan2(v, u)] of lights) {
      if (!own(u, v)) continue;
      const cx = Math.cos(a),
        cz = Math.sin(a);
      const [x, y, z] = pos(u, v, 0.134);
      posts.push({ x, z, radius: 0.11, fixture: "lamp" });
      streetPole(
        props,
        (d, h, t = 0) => [x - d * cx - t * cz, y + h, z - d * cz + t * cx],
        3.54,
        9.36,
        0.11,
      );
    }
    for (const [k, row] of rims.entries()) {
      const w = widths[k];
      const joints = row.map(([x, z], i) => {
        const [dx, dz] = normals[k][i];
        const back = backs?.[k][i];
        return (d: number, offset = 0) => {
          if (!back || d <= 0.24)
            return pos(x + dx * d, z + dz * d, slab(x, z, d) + offset);
          // Spread the slabs from the gutter to the surveyed back.
          const t = (d - 0.24) / (w - 0.24);
          const u = x + dx * 0.24,
            v = z + dz * 0.24;
          const X = u + (back[0] - u) * t,
            Z = v + (back[1] - v) * t;
          return pos(X, Z, slab(x, z, Math.hypot(X - x, Z - z)) + offset);
        };
      });
      let station = 0;
      for (let i = 1; i < row.length; i++) {
        const [x, z] = row[i - 1],
          [u, v] = row[i],
          length = Math.hypot(x - u, z - v);
        station += length;
        if (!own((x + u) / 2, (z + v) / 2)) continue;
        const A = joints[i - 1],
          B = joints[i];
        b.quad(A(0, -0.51), B(0, -0.51), B(0, -0.018), A(0, -0.018), 0x837d75);
        b.quad(A(0, -0.018), B(0, -0.018), B(0.026), A(0.026), 0xe5e0d1);
        b.quad(
          A(0.026),
          B(0.026),
          B(0.19),
          A(0.19),
          i % 4 ? 0xbcb7a9 : 0xcac5bb,
        );
        b.quad(A(0.19), B(0.19), B(0.244), A(0.244), 0x958f83);
        if (!w) continue;
        const n = Math.ceil((w - 0.24) / 0.54);
        for (let j = 0; j < n; j++) {
          const l = 0.24 + ((w - 0.24) * j) / n,
            r = 0.24 + ((w - 0.24) * (j + 1)) / n;
          const accent =
            j === 1 ||
            (Math.floor((station - length * 0.5) / 2.16) % 3 === 0 &&
              j === n - 1);
          b.quad(A(l), B(l), B(r), A(r), accent ? 0x918b82 : 0xc6bfb1);
          b.pavement.panel(
            b.xyz.length,
            -2,
            station - length,
            station,
            l,
            l,
            r,
            r,
          );
        }
        b.quad(A(w), B(w), B(w, -0.91), A(w, -0.91), 0x89857e);
      }
    }
    // Model the low crown of the lawn independently of the surveyed rim.
    const radius = centre.radius - 0.235;
    const lawn = (r: number) => 0.13 + 0.075 * (1 - (r / radius) ** 2);
    const vertex = (a: number, r: number, h = 0) =>
      pos(r * Math.cos(a), r * Math.sin(a), lawn(r) + h);
    const n = quality ? 22 : 14;
    for (let j = 0; island.length && j < 216; j++) {
      const a = (j * Math.PI) / 108,
        d = ((j + 1) * Math.PI) / 108;
      for (let i = 0; i < n; i++) {
        const r = (radius * i) / n,
          R = (radius * (i + 1)) / n,
          mid = (r + R) * 0.5,
          t = (a + d) * 0.5;
        if (own(mid * Math.cos(t), mid * Math.sin(t)))
          b.quad(
            vertex(a, r),
            vertex(a, R),
            vertex(d, R),
            vertex(d, r),
            0x4e693a,
          );
      }
    }
    return { vertex, own };
  };
}
