import type { Batch, V } from "./world.ts";
import type { Network, Point } from "../../core/network.ts";
import {
  ringPoint,
  kerb,
  outer,
  sectors,
  valeriano,
} from "../../core/valeriano.ts";
import { paseoFrame, paseoPoint, paseoEnd } from "../../core/paseo.ts";
import { flares } from "../../core/avenue.ts";

// Tie the different survey frames to the outer circumference. All the
// artwork, including the give-way bars, uses the same surface mask.
export function buildValeriano(
  b: Batch,
  pavement: Batch,
  net: Network,
  road: number,
  inside: (x: number, z: number) => boolean,
) {
  const pos = ({ x, z }: Point, h = 0): V => [x, net.height(x, z) + h, z];
  if (inside(valeriano.x, valeriano.z)) {
    for (let j = 0; j < sectors; j++) {
      const a = (-j * Math.PI * 2) / sectors,
        t = (-(j + 1) * Math.PI * 2) / sectors;
      const band = (
        l: number,
        r: number,
        c: number,
        h = 0,
        k = h,
        batch = b,
      ) => {
        batch.quad(
          pos(ringPoint(a, l), h),
          pos(ringPoint(t, l), h),
          pos(ringPoint(t, r), k),
          pos(ringPoint(a, r), k),
          c,
        );
      };
      for (let i = 0; i < 10; i++)
        band(
          kerb + ((outer - kerb) * i) / 10,
          kerb + ((outer - kerb) * (i + 1)) / 10,
          road,
          0,
          0,
          pavement,
        );
      band(kerb, kerb, 0x9c948b, -0.18, 0.13);
      band(kerb, kerb - 0.025, 0xd7d1c6, 0.13, 0.148);
      band(kerb - 0.025, kerb - 0.265, j % 2 ? 0xc2bcb1 : 0xd0cbbf, 0.148);
      band(kerb - 0.265, kerb - 0.32, 0x897e70, 0.148, 0.128);
      for (let i = 0; i < 14; i++) {
        const r = (kerb - 0.32) / 14;
        band(i * r, (i + 1) * r, i < 9 ? 0x6a7645 : 0xb8a188, 0.128);
      }
    }
  }
  for (const { sign, start, section } of flares) {
    const pin = paseoPoint(paseoEnd, start.q * 0.5);
    if (!inside(pin.x, pin.z)) continue;
    const p = (j: number, i: number) => pos(section(j / 16, i / 16));
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++)
        pavement.quad(p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1), road);
      const side = (j: number, x: number, h: number) => {
        const { u, q } = paseoFrame(section(j / 16, 1));
        return pos(paseoPoint(u, q + sign * x), h);
      };
      const strip = (lo: number, hi: number, c: number, h: number, H = h) => {
        b.quad(
          side(j, lo, h),
          side(j + 1, lo, h),
          side(j + 1, hi, H),
          side(j, hi, H),
          c,
        );
      };
      strip(0, 0, 0x90877c, -0.28, 0.13);
      strip(0, 0.026, 0xd3cabe, 0.13, 0.145);
      strip(0.026, 0.18, j % 3 ? 0xd0cbbf : 0xc2bcb1, 0.145);
      strip(0.18, 0.24, 0x8c8278, 0.145, 0.136);
      strip(0.24, 3.8, 0xaaa79f, 0.136, 0.145);
      b.pavement.panel(
        b.xyz.length,
        -2,
        start.u + j,
        start.u + j + 1,
        0.24,
        0.24,
        3.8,
        3.8,
      );
      strip(3.8, 3.8, 0x8c8278, 0.145, -0.31);
    }
  }
}
