import { rng } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";

// Single close-up tree on the island. Its proportions, pruning, colour
// and lean are illustrative. No height or species survey is available.
export function islandPalm(b: Batch, x: number, y: number, z: number) {
  const rand = rng(32005955);
  const height = 6.38;
  const trunk = (u: number, a: number, k = 0): V => {
    const f = u / height;
    const r = 0.258 + 0.126 * (1 - f) ** 6 + 0.12 * f ** 7 + k;
    return [
      x + 0.19 * f * f + r * Math.cos(a),
      y + u,
      z - 0.13 * f + r * Math.sin(a),
    ];
  };
  const n = 14,
    step = (Math.PI * 2) / n;
  // Stagger the old leaf bases in alternating rows. Let the raised faces
  // catch the sun and cast shadows into the smaller dark joints.
  const tiers = 34;
  for (let i = 0; i < tiers; i++) {
    const u = (i / tiers) * height,
      v = ((i + 1) / tiers) * height;
    for (let j = 0; j < n; j++) {
      const a = step * (j + (i % 2) * 0.5);
      const l = trunk(u, a),
        r = trunk(u, a + step);
      const top = trunk(v, a + step * 0.5);
      const peak = trunk(
        0.34 * u + 0.66 * v,
        a + step * 0.5,
        0.024 + rand() * 0.025,
      );
      const tint = [0x806143, 0x85694d, 0x7f624e, 0x896e51][
        Math.floor(rand() * 4)
      ];
      b.tri(l, peak, r, 0x564331);
      b.tri(l, top, peak, tint);
      b.tri(peak, top, r, 0x77583e);
      b.tri(top, trunk(v, a + 1.5 * step), r, 0x624a37);
    }
  }
  // Each frond has a bent midrib and two ranks of alternating leaflets.
  // Lower leaves droop past the crown. The young leaves stay upright.
  for (let j = 0; j < 42; j++) {
    const age = j / 41;
    const a = 2.39996323 * j + rand() * 0.18;
    const cos = Math.cos(a),
      sin = Math.sin(a);
    const reach = 0.65 + 3.26 * Math.sin(age * 1.77) + rand() * 0.42;
    const tip = 2.78 - 5.06 * age ** 1.25 + rand() * 0.26;
    const bow = 1.05 + age * 0.52;
    const bend = (rand() - 0.5) * 0.81;
    const at = (f: number, d = 0, h = 0): V => {
      const r = f * reach;
      const side = d + bend * f * f;
      return [
        x + 0.19 + r * cos - side * sin,
        y + height + 0.51 - 0.78 * age + tip * f + bow * 4 * f * (1 - f) + h,
        z - 0.13 + r * sin + side * cos,
      ];
    };
    const green = [0x556932, 0x6a813e, 0x698037, 0x587238, 0x4c662d, 0x536d35][
      j % 6
    ];
    const tone = age > 0.91 ? 0x7a7336 : age < 0.13 ? 0x88943d : green;
    const count = 21 + Math.floor(age * 8);
    for (let i = 0; i < count; i++) {
      const u = i / count,
        v = (i + 1) / count;
      const stem = (f: number) => 0.054 * (1 - f) + 0.005;
      b.quad(
        at(u, -stem(u)),
        at(v, -stem(v)),
        at(v, stem(v)),
        at(u, stem(u)),
        i < 5 ? 0x82723f : 0x93954a,
      );
      if (i < 2) continue;
      for (const s of [-1, 1]) {
        const mid = u + (0.24 + 0.14 * s) / count;
        const span = Math.sin(Math.PI * mid) ** 0.66;
        const width = span * (0.36 + rand() * 0.23);
        const droop = span * (0.04 + age * 0.37 + rand() * 0.16);
        const end = mid + (1 - mid) * 0.13;
        const start = at(mid),
          fold = at(
            (mid + end) / 2,
            s * width * 0.55,
            0.07 * span - 0.31 * droop,
          );
        const outer = at(end, s * width, -droop);
        const rear = at(Math.min(1, mid + 0.94 / count));
        b.tri(start, fold, rear, tone);
        b.tri(rear, fold, outer, rand() > 0.42 ? tone : 0x435729);
      }
    }
  }
}
