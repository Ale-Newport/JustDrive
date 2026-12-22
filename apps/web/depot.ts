import { coaches } from "../../core/ramal.ts";
import plan from "../../core/ramal.json";
import type { Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

type Contains = (x: number, z: number) => boolean;

function coach(b: Batch, net: Network, id: number, low: boolean) {
  const { x, z, yaw, length, width } = coaches[id],
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const h = (d: number, q: number) =>
    net.height(x + d * c - s * q, z + d * s + c * q);
  const y = (h(-3.65, 0) + h(3.65, 0)) / 2;
  const g = (h(3.65, 0) - h(-3.65, 0)) / 7.3;
  const bank = (h(0, 1.05) - h(0, -1.05)) / 2.1;
  const P = (d: number, q: number, a: number): V => [
    x + d * c - s * q,
    y + d * g + q * bank + a,
    z + d * s + c * q,
  ];
  const bar = (
    a: number,
    v: number,
    q: number,
    u: number,
    w: number,
    t: number,
    col: number,
  ) => member(b, P(a, q, u), P(v, q, u), w, t, col);
  const l = length / 2,
    r = width * 0.5;
  const paint = [0x147fb7, 0x138ec3, 0x1678ab, 0x128cc2, 0x3eabd1, 0x157ca8][
    id
  ];
  const trim = 0x18272c;
  bar(-l + 0.05, l - 0.04, 0, 1.02, width, 1.42, paint);
  bar(-l + 0.1, l - 0.03, 0, 2.38, width - 0.042, 1.44, trim);
  bar(-l + 0.02, l - 0.03, 0, 3.152, width, 0.17, paint);
  bar(-l + 0.32, l - 0.3, 0, 3.264, width - 0.12, 0.091, 0x90c5cc);
  bar(-1.78, 1.41, 0, 3.38, 1.56, 0.212, 0xc0caca);
  for (const d of [-1.23, -0.33, 0.57])
    bar(d, d + 0.65, 0, 3.493, 0.84, 0.026, foot);
  // Rear glazing, ventilation grilles, light clusters, bumper and registration.
  for (const j of [1, -1]) {
    const U = (q: number, a: number, w: number, t: number, col: number) =>
      member(
        b,
        P((l - 0.07) * j, q - w / 2, a),
        P((l - 0.07) * j, q + w / 2, a),
        0.17,
        t,
        col,
      );
    U(0, 0.378, 2.42, 0.19, trim);
    U(0, 0.52, 2.36, 0.097, 0xabc4c2);
    U(0, 0.72, 0.56, 0.14, 0xefecdc);
    U(0, 0.913, 1.78, 0.09, 0xccedec);
    U(0, 2.44, 2.23, 1.04, 0x254652);
    for (const k of [-1, 1]) {
      U(k * 1.04, 1.073, 0.164, 0.69, trim);
      U(k * 1.04, 1.24, 0.177, 0.146, 0xc83529);
      U(k * 1.04, 1.03, 0.177, 0.12, 0xffac23);
      U(k * 1.04, 0.838, 0.177, 0.096, 0xda3128);
      U(k * 0.994, 3.05, 0.138, 0.059, 0xd54728);
    }
    if (!low)
      for (let k = 0; k < 8; k++)
        U(0, 1.091 + k * 0.073, 1.46, 0.036, 0x254453);
    bar(-l + 0.1, l - 0.1, j * r, 0.968, 0.032, 0.141, 0xecf2e7);
    bar(-l + 0.15, l - 0.15, j * r, 1.18, 0.032, 0.022, trim);
    for (let k = 0; k < 8; k++) {
      const d = -l + 0.214 + k * 1.51;
      bar(
        d,
        d + 1.436,
        j * (r - 0.006),
        2.36,
        0.021,
        1.11,
        k % 3 === 0 ? 0x28444c : 0x325363,
      );
      if (!low) bar(d, d + 1.436, j * r, 2.661, 0.021, 0.032, trim);
    }
    for (const d of [-3.7, 3.6]) {
      const wheel = (a: number, q: number, t: number): V =>
        P(d + t * Math.cos(a), q * j, 0.499 + t * Math.sin(a));
      for (let k = 0; k < 14; k++) {
        const a = (k * Math.PI) / 7,
          v = ((k + 1) * Math.PI) / 7;
        b.quad(
          wheel(a, 1, 0.504),
          wheel(v, 1, 0.504),
          wheel(v, 1.28, 0.504),
          wheel(a, 1.28, 0.504),
          0x212327,
        );
        b.quad(
          wheel(a, 1.28, 0.504),
          wheel(v, 1.28, 0.504),
          wheel(v, 1.28, 0.309),
          wheel(a, 1.28, 0.309),
          0x171b1c,
        );
        b.tri(
          wheel(a, 1.28, 0.309),
          wheel(v, 1.28, 0.309),
          wheel(0, 1.28, 0),
          0x929996,
        );
      }
    }
  }
}
const foot = 0x596165;
export function depot(
  b: Batch,
  props: Batch,
  net: Network,
  inside: Contains,
  simple: boolean,
) {
  const wall = (z: number) => 46373.7 - 0.098 * (z - 11740);
  const p = (x: number, z: number, u: number): V => [
    x,
    net.height(x, z) + u,
    z,
  ];
  for (let z = 11740; z < 11837; z += 2) {
    const v = Math.min(z + 2, 11837),
      x = wall(z);
    if (!inside(x - 9, z)) continue;
    for (let j = 0; j < 20; j += 2) {
      const f = (t: number, d: number) => p(wall(t) - d, t, -0.053);
      b.quad(f(z, j), f(z, j + 2), f(v, j + 2), f(v, j), 0x595858);
    }
    const edge = (t: number, h: number) => p(wall(t), t, h);
    member(props, edge(z, 0.105), edge(v, 0.105), 0.24, 0.38, 0xc5c4ba);
    member(props, edge(z, 0.25), edge(z, 1.6), 0.061, 0.066, foot);
    for (const a of [0.62, 1.54])
      member(props, edge(z, a), edge(v, a), 0.055, 0.046, foot);
    if (!simple)
      for (let j = 1; j < 10; j++)
        member(
          props,
          edge(z + j * 0.2, 0.265),
          edge(z + j * 0.2, 1.55),
          0.022,
          0.021,
          0x899398,
        );
  }
  for (const z of plan.depot.bars) {
    if (!inside(wall(z), z)) continue;
    for (let k = 0; k < 8; k++) {
      const q = wall(z) - 0.162 - k * 1.92;
      const mark = (x: number, t: number) =>
        p(x, z + (x - 46362) * 0.11 + t, 0.012);
      b.quad(
        mark(q, -0.053),
        mark(q, 0.053),
        mark(q - 1.92, 0.053),
        mark(q - 1.92, -0.053),
        0xece7cc,
      );
    }
  }
  coaches.forEach(({ x, z }, j) => {
    if (inside(x, z)) coach(props, net, j, simple);
  });
}
