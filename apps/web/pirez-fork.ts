import { streetLens } from "./street-lighting.ts";
import type { Batch, V } from "./world.ts";
import { at, frame } from "../../core/light-frame.ts";
import { albahaca } from "../../core/pirez.ts";
import {
  forkPoint,
  forkRims,
  forkSite,
  forkStop,
  spurPoint,
  westEdge,
  eastEdge,
} from "../../core/pirez-fork.ts";
import type { Network, Point } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { member } from "./matias.ts";

// Use the same letter strokes for both the road stencil and the sign.
import { forkLetters } from "../../core/pirez-fork.ts";

export function forkStreet(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  block: (data: number[]) => void,
) {
  const tip = forkPoint(-18, 5.61);
  if (inside(tip.x, tip.z)) garden(b, props, net);

  const pin = spurPoint(forkStop - 0.43, 5.19);
  if (inside(pin.x, pin.z)) stopSign(props, net, posts, pin);

  // Follow the surveyed west wall to its short return. The base follows
  // the paving in steps. The cap and fence heights remain estimates.
  const path = forkRims[1];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      c = path[i];
    if (c.station > 25.87) break;
    const left = at(...a.back, albahaca),
      right = at(...c.back, albahaca);
    if (!inside((left.x + right.x) / 2, (left.z + right.z) / 2)) continue;
    const ends = [a, c].map((r) => {
      const p = at(...r.edge, albahaca);
      return net.height(p.x, p.z);
    });
    function v(j: number, o: number, h: number): V {
      const p = at(0, o, { ...(j ? right : left), yaw: forkSite.yaw });
      return [p.x, ends[j] + h, p.z];
    }
    const pair = (j: number, d: number) => {
      const [x, , z] = v(j, d, 0);
      return [x * 10, z * 10];
    };
    block([
      0,
      ...pair(0, -0.095),
      ...pair(1, -0.095),
      ...pair(1, 0.125),
      ...pair(0, 0.125),
    ]);
    function face(h: number, H: number, d: number, col: number) {
      b.quad(v(0, d, h), v(1, d, h), v(1, d, H), v(0, d, H), col);
    }
    const start = b.xyz.length;
    face(-4, 0.88, 0, 0xa59581);
    b.pavement.add(
      start,
      b.xyz.length,
      10,
      Math.cos(forkSite.yaw),
      Math.sin(forkSite.yaw),
    );
    face(0.125, 0.242, -0.013, 0x6a6561);
    face(0.723, 0.806, -0.016, 0x887663);
    member(props, v(0, 0, 0.86), v(1, 0, 0.86), 0.288, 0.097, 0xd3c5b2);
    if (i % 5 === 1) {
      member(
        props,
        v(0, -0.014, 0.15),
        v(0, -0.014, 0.774),
        0.018,
        0.018,
        0x736559,
      );
      member(
        props,
        v(0, 0.012, 0.9),
        v(0, 0.012, 1.77),
        0.065,
        0.065,
        0x40504f,
      );
      member(
        props,
        v(0, 0.012, 0.9),
        v(0, 0.012, 1.025),
        0.113,
        0.113,
        0x696b65,
      );
    }
    for (const h of [1.01, 1.724])
      member(props, v(0, 0, h), v(1, 0, h), 0.043, 0.044, 0x344442);
    for (let k = 0; k < 3; k++) {
      const pt = (h: number) =>
        v(0, 0, h).map((a, l) => a + ((v(1, 0, h)[l] - a) * k) / 3) as V;
      member(props, pt(1.02), pt(1.72), 0.024, 0.021, 0x475555);
    }
    if (path[i + 1].station > 25.87) {
      const x = v(1, 0, 0.86);
      member(
        props,
        x,
        [46042.3, net.height(46042.3, 10857.2) + 1.55, 10857.2],
        0.22,
        0.11,
        0xd3c5b2,
      );
    }
  }
  for (const [s, k] of [
    [-13, -1],
    [9, 1],
    [18, -1],
  ]) {
    const q = k === 1 ? westEdge(s) : eastEdge(s),
      p = forkPoint(s, q + k * 0.66);
    if (!inside(p.x, p.z)) continue;
    const edge = forkPoint(s, q);
    const y = net.height(edge.x, edge.z);
    const v = (d: number, h: number): V => {
      const a = at(0, -k * d, p);
      return [a.x, y + h, a.z];
    };
    posts.push({ ...p, radius: 0.097, fixture: "lamp" });
    props.beam(v(0, -0.21), v(0, 7.36), 0.07, 0x475558);
    props.beam(v(0, 0.08), v(0, 0.48), 0.116, 0x374548);
    member(props, v(0, 7.3), v(0.96, 7.94), 0.109, 0.114, 0x455356);
    member(props, v(0.96, 7.94), v(2.07, 8.06), 0.093, 0.082, 0x455356);
    member(props, v(1.88, 8.05), v(2.85, 8.05), 0.437, 0.16, 0x525d5f);
    member(
      props,
      v(1.96, 7.97),
      v(2.78, 7.97),
      0.34,
      0.04,
      streetLens(0xfff1cf),
    );
    props.lamps.push(v(2.37, 7.94));
  }
}
function garden(b: Batch, props: Batch, net: Network) {
  // Gravel and rosettes sit between the two pavements, inside the tip.
  const ring = [
    [-28, 5.62],
    [-27.6, 8.59],
    [-23.2, 6.52],
    [-21.45, 5.68],
    [-19.1, 5.51],
    [-21.6, 5.3],
    [-25.51, 5.61],
  ];
  const height = (u: number, q: number, h: number): V => {
    const p = forkPoint(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const c = height(-24.57, 6.26, 0.225);
  for (let i = 0; i < ring.length; i++) {
    const [u, q] = ring[i],
      [v, r] = ring[(i + 1) % ring.length];
    const n = Math.ceil(Math.hypot(u - v, q - r) / 0.36);
    const edge = (t: number, h: number) =>
      height(u + (v - u) * t, q + (r - q) * t, h);
    for (let j = 0; j < n; j++) {
      const p = edge(j / n, 0.194),
        a = edge((j + 1) / n, 0.194);
      b.tri(p, a, c, j % 3 ? 0xab906c : 0xae936f);
      b.quad(p, a, edge((j + 1) / n, -1), edge(j / n, -1), 0x897761);
      member(props, p, a, 0.089, 0.073, 0xc0ad8e);
    }
  }
  const foliage = [0x476039, 0x38582f, 0x849350, 0x667c41, 0x709057];
  for (const [k, [u, q, size]] of [
    [-27.41, 7.45, 0.64],
    [-26.31, 7.16, 0.52],
    [-25.3, 6.99, 0.64],
    [-23.85, 6.33, 0.47],
    [-23.24, 5.84, 0.62],
    [-22.1, 5.95, 0.49],
    [-20.74, 5.53, 0.39],
    [-19.62, 5.5, 0.39],
  ].entries()) {
    const [x, y, z] = height(u, q, 0.185);
    for (let j = 0; j < 39; j++) {
      const a = 2.4 * j + 1.9 * k,
        t = j / 39;
      const point = (d: number, l: number, h: number): V => [
        x + size * (Math.cos(a) * d - Math.sin(a) * l),
        y + size * h,
        z + size * (Math.sin(a) * d + Math.cos(a) * l),
      ];
      const root = point(0, 0, 0),
        tip = point(0.88 - 0.7 * t, 0, 0.21 + 0.84 * t),
        mid = point(0.39 - 0.31 * t, 0, 0.43 + 0.21 * t);
      for (const dir of [-1, 1]) {
        const side = point(0.38 - 0.31 * t, dir * 0.086, 0.35 + 0.21 * t);
        props.tri(root, side, mid, foliage[(k + j) % 3]);
        props.tri(mid, side, tip, foliage[(k + j + dir + 5) % 5]);
      }
    }
  }
}

export function stopSign(
  props: Batch,
  net: Network,
  posts: Trunk[],
  pin: import("../../core/network.ts").Pose,
) {
  const here = net.height(pin.x, pin.z);
  const peg = (d: number, q: number, h: number): V => {
    const p = at(d, q, pin);
    return [p.x, here + h, p.z];
  };
  posts.push({ ...pin, radius: 0.051, fixture: "stop" });
  props.beam(peg(0, 0, -0.28), peg(0, 0, 2.95), 0.046, 0x737e83);
  props.beam(peg(0, 0, 0.115), peg(0, 0, 0.285), 0.082, 0x444949);
  for (const height of [2.41, 2.81])
    member(
      props,
      peg(-0.045, -0.32, height),
      peg(-0.045, 0.32, height),
      0.052,
      0.049,
      0x99988a,
    );
  // A solid octagonal back prevents the word showing through from behind.
  for (const [d, r, col] of [
    [-0.071, 0.497, 0x686f6f],
    [-0.086, 0.487, 0xfffcf4],
    [-0.091, 0.452, 0xb4271b],
  ]) {
    const point = (i: number) =>
      peg(
        d,
        r * Math.sin((i * Math.PI) / 4 + Math.PI / 8),
        2.61 + r * Math.cos((i * Math.PI) / 4 + Math.PI / 8),
      );
    for (let i = 0; i < 8; i++)
      props.tri(peg(d, 0, 2.61), point(i), point(i + 1), col);
  }
  for (const [i, letter] of forkLetters.entries()) {
    const path = letter
      .split(" ")
      .map((p) =>
        peg(
          -0.101,
          (i - 1.5) * 0.177 + (Number(p[0]) - 1) * 0.056,
          2.61 + (2 - Number(p[1])) * 0.059,
        ),
      );
    for (let j = 1; j < path.length; j++)
      member(props, path[j - 1], path[j], 0.014, 0.028, 0xfff9eb);
  }
}
