import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import { at } from "../../core/light-frame.ts";
import { albahaca } from "../../core/pirez.ts";
import { aulagaSurvey } from "../../core/aulaga.ts";
import { rng, type Network } from "../../core/network.ts";
import { ease } from "../../core/profile.ts";

type Inside = (x: number, z: number) => boolean;
const ridge = aulagaSurvey.bank[0].q;
export function aulagaBank(
  b: Batch,
  props: Batch,
  net: Network,
  inside: Inside,
  block: (data: number[]) => void,
) {
  const f = (u: number, q: number, h = 0): V => {
    const p = at(u, q, albahaca);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const owns = (u: number, q: number) => {
    const p = at(u, q, albahaca);
    return inside(p.x, p.z);
  };
  // The orthophoto gives a bright rim, but not its height. Bridge the
  // difference between the corrected pavement and the rising model.
  const lip = (u: number) =>
    Math.max(0.63, f(u, 11.86)[1] - f(u, ridge)[1] + 0.27) *
    (0.5 + 0.5 * ease(u, 177, 183));
  const wall = (u: number, h = 0, offset = 0) => f(u, ridge + offset, h);
  const corner = (u: number, q: number) => {
    const p = at(u, q, albahaca);
    return [p.x * 10, p.z * 10];
  };
  for (let i = 0; i < 38; i++) {
    const u = 177 + 2 * i,
      v = u + 2;
    if (!owns(u + 1, ridge)) continue;
    const random = rng(27653 + i);
    const top = lip(u),
      end = lip(v);
    block([
      0,
      ...corner(u - 0.08, ridge - 0.16),
      ...corner(u - 0.08, ridge + 0.16),
      ...corner(v + 0.08, ridge + 0.16),
      ...corner(v + 0.08, ridge - 0.16),
    ]);
    b.quad(
      wall(u, -0.52),
      wall(v, -0.52),
      wall(v, end),
      wall(u, top),
      0x726a5c,
    );
    member(
      props,
      wall(u, top + 0.035),
      wall(v, end + 0.035),
      0.37,
      0.092,
      0xcabda6,
    );
    // Stagger the joints between courses. The dark backing is exposed
    // through the mortar and behind the tapered end blocks.
    const n = Math.max(2, Math.round((top + end) / 0.47));
    for (let j = 0; j < n; j++) {
      const count = j % 2 ? 4 : 5;
      for (let k = 0; k < count; k++) {
        const s = (k + 0.02) / count,
          t = (k + 0.98) / count;
        const col = [0xa39581, 0xa99d8d, 0x948979, 0x93806a, 0x8d8072][
          Math.floor(random() * 5)
        ];
        const p = (a: number, y: number) =>
          wall(u + 2 * a, (y * (top + (end - top) * a)) / n, -0.022);
        b.quad(
          p(s, j + 0.044),
          p(t, j + 0.044),
          p(t, j + 0.95),
          p(s, j + 0.95),
          col,
        );
      }
    }
    const start = b.xyz.length;
    const slope = (x: number, j: number): V => {
      const y = f(x, ridge + j * 0.72 + 0.08);
      const h = f(x, ridge)[1] + lip(x);
      y[1] = j === 0 ? h : Math.max(h - 0.046, y[1] + 0.01);
      return y;
    };
    for (let j = 0; j < 12; j++) {
      for (let k = 0; k < 2; k++) {
        const d = u + k;
        b.quad(
          slope(d, j),
          slope(d + 1, j),
          slope(d + 1, j + 1),
          slope(d, j + 1),
          0x80715b,
        );
      }
    }
    b.pavement.add(
      start,
      b.xyz.length,
      8,
      Math.cos(albahaca.yaw),
      Math.sin(albahaca.yaw),
    );
    if (i === 0 || i === 37) {
      const x = i ? v : u;
      for (let j = 0; j < 12; j++)
        b.quad(
          slope(x, j),
          slope(x, j + 1),
          f(x, ridge + (j + 1) * 0.72, -0.54),
          f(x, ridge + j * 0.72, -0.54),
          0x857663,
        );
    }
  }
  // Lower the far edges into the coarser terrain. Keep the ground
  // under the scattered rocks at the same elevation as their roots.
  for (let u = 207; u < 255; u += 2) {
    for (let q = -34; q < -8; q += 2) {
      if (!owns(u + 1, q + 1)) continue;
      const tile = (x: number, y: number) =>
        f(
          x,
          y,
          0.017 -
            0.76 *
              (1 -
                ease(x, 207, 209) *
                  ease(x, 255, 253) *
                  ease(y, -34, -32) *
                  ease(y, -8, -10)),
        );
      const start = b.xyz.length;
      b.quad(
        tile(u, q),
        tile(u + 2, q),
        tile(u + 2, q + 2),
        tile(u, q + 2),
        0x897a66,
      );
      b.pavement.add(
        start,
        b.xyz.length,
        8,
        Math.cos(albahaca.yaw),
        Math.sin(albahaca.yaw),
      );
    }
  }
  // The orthophotos localise rough patches in the vacant lots. Split
  // clumps deterministically, keeping all plants outside the road.
  for (const [u, q, contrast] of aulagaSurvey.clumps) {
    if (!owns(u, q)) continue;
    const random = rng(u * 193 + q);
    for (let i = 0; i < 5; i++) {
      const x = u + random() * 2 - 1,
        z = q + random() * 2 - 1;
      const base = f(x, z);
      const h = Math.min(0.93, ((0.08 + random() * 0.56) * contrast) / 29);
      const tone = [0x69723a, 0x8b8245, 0xa88b4e, 0x5e572e][
        Math.floor(random() * 4)
      ];
      const root: V = [base[0], base[1] - 0.14, base[2]];
      if (i < 2) {
        const top: V = [base[0], base[1] + h * 0.38, base[2]];
        const ring = Array.from({ length: 7 }, (_, k): V => {
          const a = (k * Math.PI * 2) / 7,
            r = 0.17 + random() * 0.37;
          return f(
            x + Math.cos(a) * r,
            z + Math.sin(a) * r,
            -0.04 + random() * 0.15,
          );
        });
        for (let k = 0; k < 7; k++) {
          const p = ring[k],
            d = ring[(k + 1) % 7];
          props.tri(p, d, top, k % 2 ? 0x746352 : 0x887260);
          props.tri(p, d, [root[0], root[1] - 0.64, root[2]], 0x625448);
        }
      }
      for (let j = 0; j < 19; j++) {
        const a = j * 2.399 + random(),
          r = 0.14 + h * random();
        const dx = Math.cos(a) * r,
          dz = Math.sin(a) * r;
        const y = base[1] + h * (0.47 + random() * 0.6);
        const left: V = [
          base[0] + dx * 0.51 - dz * 0.147,
          y,
          base[2] + dz * 0.51 + dx * 0.147,
        ];
        const right: V = [
          base[0] + dx * 0.51 + dz * 0.147,
          y,
          base[2] + dz * 0.51 - dx * 0.147,
        ];
        props.tri(root, left, right, j % 2 ? 0x575330 : 0x72663e);
        props.tri(
          left,
          right,
          [base[0] + dx, y + h * (0.62 - r), base[2] + dz],
          j % 4 ? tone : 0xab9358,
        );
      }
    }
  }
}
