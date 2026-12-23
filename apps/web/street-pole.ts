import type { Batch, V } from "./world.ts";
import { streetLens } from "./street-lighting.ts";
import { member } from "./matias.ts";

// Estimate the housing around the registered optical centre. This is
// a local pole frame: reach across the road, vertical, along the kerb.
// Set the foot height once so the curved arm never follows the road bank.
export function streetPole(
  b: Batch,
  point: (reach: number, h: number, along?: number) => V,
  reach: number,
  height: number,
  foot: number,
) {
  const steel = 0x5a686c;
  const top = height + 0.12;
  const ring = (y: number, r: number, i: number) => {
    const phi = (i * Math.PI) / 4;
    return point(Math.cos(phi) * r, y, Math.sin(phi) * r);
  };
  const shaft = (a: number, c: number, r: number, R: number, color: number) => {
    for (let j = 0; j < 8; j++) {
      b.quad(
        ring(a, r, j),
        ring(a, r, j + 1),
        ring(c, R, j + 1),
        ring(c, R, j),
        color,
      );
    }
  };
  shaft(-0.18, 0.27, foot, foot, 0x3e4543);
  shaft(0.27, 0.31, foot, foot * 0.89, 0x717777);
  shaft(0.31, 0.88, foot * 0.89, foot * 0.8, steel);
  shaft(0.88, 0.96, foot * 0.8, foot * 0.68, 0x7d888a);
  shaft(0.96, top - 0.54, foot * 0.68, foot * 0.42, steel);
  const hatch = foot * 0.84;
  member(b, point(hatch, 0.39), point(hatch, 0.76), foot, 0.016, 0x303a3b);
  member(
    b,
    point(hatch + 0.004, 0.42),
    point(hatch + 0.004, 0.73),
    foot * 0.8,
    0.02,
    0x657376,
  );
  for (let i = 0; i < 5; i++) {
    const p = (n: number) =>
      point(
        0.55 * (1 - Math.cos((n * Math.PI) / 10)),
        top - 0.55 + 0.55 * Math.sin((n * Math.PI) / 10),
      );
    member(b, p(i), p(i + 1), 0.093, 0.091, steel);
  }
  const L = reach > 2 ? 0.48 : 0.392;
  member(
    b,
    point(0.535, top),
    point(reach - L + 0.08, top),
    0.089,
    0.084,
    steel,
  );
  member(
    b,
    point(reach - L - 0.13, top),
    point(reach - L + 0.12, top),
    0.131,
    0.109,
    0x455356,
  );
  member(
    b,
    point(reach - L, top),
    point(reach + L, top),
    0.37,
    0.112,
    0x424e52,
  );
  member(
    b,
    point(reach - L + 0.07, top + 0.068),
    point(reach + L - 0.07, top + 0.068),
    0.308,
    0.028,
    0x667376,
  );
  for (const side of [-1, 1]) {
    member(
      b,
      point(reach - L + 0.03, top - 0.041, side * 0.18),
      point(reach + L - 0.03, top - 0.041, side * 0.18),
      0.022,
      0.052,
      0x748082,
    );
    member(
      b,
      point(reach - L + 0.055, top - 0.076, side * 0.08),
      point(reach + L - 0.055, top - 0.076, side * 0.08),
      0.144,
      0.041,
      streetLens(0xffefd1),
    );
  }
  b.lamps.push(point(reach, height));
}
