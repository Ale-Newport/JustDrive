import { streetLens } from "./street-lighting.ts";
import { buildGuillermoMouth } from "./guillermo-mouth.ts";
import { escaleritas as site, outerLine } from "../../core/escaleritas.ts";
import { rng, type Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

// White rings and the divider are fitted in geo/gc23.py. The gardens,
// light fixtures and sculptural marker are an original visual approximation.
export function buildEscaleritas(
  b: Batch,
  props: Batch,
  net: Network,
  wet: boolean,
  detail: boolean,
) {
  const { x, z, inner, divider, outer, kerb, count, phase } = site;
  const tau = Math.PI * 2;
  const base = net.height(x, z);
  const at = (a: number, r: number, h: number): V => {
    const X = x + r * Math.cos(a),
      Z = z + r * Math.sin(a);
    const y = net.height(X, Z);
    return [X, (r < 7 ? base + ((y - base) * r) / 7 : y) + h, Z];
  };
  const n = count * 12,
    stone = 0xafaa9e,
    paint = 0xeeeae0,
    asphalt = wet ? 0x343b40 : 0x47494c;
  buildGuillermoMouth(b, net, asphalt);
  for (let i = 0; i < n; i++) {
    const a = phase + (tau * (i - 2)) / n,
      d = a + tau / n;
    const band = (l: number, r: number, y: number, col: number, t = y) =>
      b.quad(at(a, l, y), at(d, l, y), at(d, r, t), at(a, r, t), col);
    for (const j of [0, 1, 2, 3]) {
      const w = (outer + 1.1 - kerb) / 4;
      band(kerb + j * w, kerb + (j + 1) * w, 0.038, asphalt);
    }
    band(inner - 0.086, inner + 0.086, 0.065, paint);
    if (i % 12 < 4) band(divider - 0.08, divider + 0.08, 0.065, paint);
    if (outerLine(Math.atan2(Math.sin(a), Math.cos(a))))
      band(outer - 0.086, outer + 0.086, 0.066, paint);
    band(kerb, kerb, -0.28, 0x67635c, 0.204);
    band(kerb, kerb - 0.24, 0.204, i % 2 ? stone : 0xbab5a8);
    band(kerb - 0.24, 27.7, 0.2, i % 5 ? 0x89857e : 0x726f68);
    band(27.7, 27.58, 0.22, 0x5c514c);
    for (let r = 12; r < 27; r += 3)
      band(r, Math.min(r + 3, 27.65), 0.23, 0x553832);
    band(27, 27.65, 0.23, 0x553832);
    band(9.4, 12.1, 0.245, 0x938b80);
    band(6.6, 9.4, 0.248, 0x4b322b);
    band(6.6, 6.6, 0.24, stone, 0.42);
    band(6.6, 6.28, 0.42, paint);
    b.tri(
      at(a, 6.28, 0.418),
      at(d, 6.28, 0.418),
      [x, base + 0.418, z],
      0xb8a894,
    );
    const middle = Math.atan2(Math.sin(a), Math.cos(a));
    if (outerLine(middle)) {
      band(outer + 0.52, outer + 0.52, -0.65, 0x848078, 0.174);
      band(outer + 0.52, outer + 0.79, 0.174, 0xc3bfb7);
      band(outer + 0.79, outer + 2.99, 0.16, i % 3 ? 0xb7afa2 : 0xb1a99c);
      band(outer + 2.99, outer + 2.99, 0.16, 0x938e84, -0.61);
      if (
        !outerLine(Math.atan2(Math.sin(a - tau / n), Math.cos(a - tau / n)))
      ) {
        b.quad(
          at(a, outer + 0.52, -0.53),
          at(a, outer + 0.52, 0.17),
          at(a, outer + 2.99, 0.17),
          at(a, outer + 2.99, -0.53),
          0x928b82,
        );
      }
      if (!outerLine(Math.atan2(Math.sin(d), Math.cos(d)))) {
        b.quad(
          at(d, outer + 0.52, -0.53),
          at(d, outer + 0.52, 0.17),
          at(d, outer + 2.99, 0.17),
          at(d, outer + 2.99, -0.53),
          0x928b82,
        );
      }
    }
    if (i % 36 === 0) {
      const p = at(a, 10.7, 0.28);
      member(props, p, [p[0], p[1] + 0.28, p[2]], 0.42, 0.51, 0x4d5053);
      member(
        props,
        [p[0], p[1] + 0.28, p[2]],
        [p[0], p[1] + 0.3, p[2]],
        0.35,
        0.39,
        streetLens(0xffefd1),
      );
    }
  }
  const random = rng(203236856);
  const plant = (p: V, size: number) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39,
        l = size * (0.87 - 0.065 * i),
        c = Math.cos(a),
        s = Math.sin(a);
      props.tri(
        [p[0] - 0.069 * s, p[1] - 0.08, p[2] + 0.069 * c],
        [p[0] + 0.069 * s, p[1] - 0.08, p[2] - 0.069 * c],
        [p[0] + l * c, p[1] + size * (0.32 + 0.072 * i), p[2] + l * s],
        i % 2 ? 0x70834a : 0x566338,
      );
    }
  };
  for (let j = 0; j < 4; j++) {
    const alpha = 0.112 + (j * Math.PI) / 2;
    const bed = (angle: number, r: number, dy: number) => {
      const a = 21.1 + r * Math.cos(angle),
        q = r * Math.sin(angle);
      return at(alpha + Math.atan2(q, a), Math.hypot(a, q), dy);
    };
    for (let k = 0; k < 3; k++) {
      const u = Math.PI + (k * tau) / 3,
        v = u + tau / 3;
      b.quad(
        bed(u, 6.44, 0.32),
        bed(v, 6.44, 0.32),
        bed(v, 4.52, 0.32),
        bed(u, 4.52, 0.32),
        0x978879,
      );
      b.tri(
        bed(u, 4.52, 0.326),
        bed(v, 4.52, 0.326),
        bed(u, 0, 0.33),
        0x49413c,
      );
      if (detail)
        for (let l = 0; l < 10; l++) {
          const point = bed(u + (random() * tau) / 3, random() * 2.75, 0.41);
          plant(point, 0.49 + random() * 0.31);
        }
    }
    for (let i = 0; i < (detail ? 38 : 9); i++) {
      const p = at(alpha + 0.36 + random() * 0.85, 14 + random() * 12, 0.27);
      plant(p, 0.35 + 0.51 * random());
    }
  }
  // An abstract weathered steel mast. Two tapered flanges catch the light.
  const steel = 0x914936,
    shade = 0x692f26;
  const foot = (u: number, v: number, h: number): V => [
    x + u * 0.635 + v * 0.772,
    base + 0.4 + h,
    z + v * 0.635 - u * 0.772,
  ];
  member(props, foot(0, 0, 0), foot(0, 0, 0.42), 3.7, 3.8, 0x857b70);
  member(props, foot(0, 0, 0.4), foot(0, 0, 21.8), 1.2, 1.34, shade);
  for (const k of [-1, 1]) {
    member(
      props,
      foot(k * 0.87, 0, 0.4),
      foot(k * 0.65, 0, 22.64),
      1.87,
      0.21,
      steel,
    );
    member(
      props,
      foot(k * 0.89, 0.86, 0.4),
      foot(k * 0.68, 0.86, 23.1),
      0.23,
      0.23,
      0xa65737,
    );
    member(
      props,
      foot(0, k * 0.74, 0.4),
      foot(0, k * 0.74, 19.5),
      0.09,
      1.53,
      steel,
    );
    member(
      props,
      foot(0, k * 0.58, 17.1),
      foot(0, k * 2.5, 17.1),
      0.9,
      0.68,
      shade,
    );
    member(
      props,
      foot(0, k * 2.5, 16.75),
      foot(0, k * 2.5, 18.3),
      0.74,
      0.94,
      steel,
    );
    member(
      props,
      foot(k * 0.47, 0, 21.5),
      foot(k * 0.47, 0, 25),
      0.8,
      0.44,
      0xb05b39,
    );
  }
  member(props, foot(-0.87, 0, 21.9), foot(0.87, 0, 21.9), 1.6, 0.22, 0xbc714c);
}
