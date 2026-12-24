import { nardoPaint } from "../core/nardo.ts";
import { acaciaPaint, acaciaWalks } from "../core/acacia.ts";
import { cocoteroPaint, cocoteroWalks } from "../core/cocotero.ts";
import { violetaPaint } from "../core/violeta.ts";
import {
  mimosaPoint,
  districtWalks,
  mimosaPavement,
  mimosaPaint,
} from "../core/mimosa.ts";
import { at } from "../core/light-frame.ts";
import { albahacaSlab } from "../core/albahaca-norte.ts";
import { meshProbe } from "./check-hill.mjs";

export const checkMimosa = (world, net) =>
  inspect(
    world,
    net,
    [45696, 45894, 9884, 10052],
    [-64, 121, -74, 89],
    [...mimosaPaint, ...violetaPaint, ...nardoPaint],
    districtWalks.filter(
      (w) => !acaciaWalks.includes(w) && !cocoteroWalks.includes(w),
    ),
  );
// Look at one half of the street per view, where every sector is loaded.
export const checkAcacia = (world, net, east) => {
  const box = east ? [148, 226, -178, -68] : [98, 176, -128, -44];
  const own = ([x, z]) => x > box[0] && x < box[1] && z > box[2] && z < box[3];
  return inspect(
    world,
    net,
    [45770 + box[0], 45770 + box[1], 9960 + box[2], 9960 + box[3]],
    box,
    acaciaPaint.filter((m) => own(m.a) && own(m.b)),
    [acaciaWalks[Number(east)]],
  );
};
export const checkCocotero = (world, net) =>
  inspect(
    world,
    net,
    [45970, 46018, 9754, 9813],
    [200, 248, -206, -147],
    cocoteroPaint,
    cocoteroWalks,
  );
function inspect(world, net, area, [west, east, north, south], marks, walks) {
  const { check, samples, gaps, errors } = meshProbe(world, ...area, true);
  const test = (p, h, key, tol = 0.024) =>
    check(p, net.height(p.x, p.z) + h, key, tol, 0.38);
  for (let u = west; u <= east; u += 0.28)
    for (let v = north; v <= south; v += 0.31) {
      const p = mimosaPoint(u, v);
      if (
        mimosaPavement(p) &&
        [
          [-0.018, -0.018],
          [0.018, -0.018],
          [-0.018, 0.018],
          [0.018, 0.018],
        ].every(([x, z]) => mimosaPavement(mimosaPoint(x + u, z + v)))
      )
        test(p, 0, "road");
    }
  for (const {
    a: [x, z],
    b: [u, v],
  } of marks)
    for (let i = 1; i <= 5; i++)
      test(
        mimosaPoint(x + ((u - x) * i) / 6, z + ((v - z) * i) / 6),
        0.016,
        "paint",
        0.01,
      );
  for (const w of walks)
    for (const d of [-1, 1])
      for (let i = 0; i < 60; i++) {
        const depth = 0.07 + i * 0.024;
        test(
          at(0, d * (w.half + depth), w.axis),
          albahacaSlab(0, depth),
          "ramp",
          0.024,
        );
      }
  if (gaps.length)
    throw Error(JSON.stringify({ gaps: gaps.slice(0, 4), samples, errors }));
  return { samples, errors, gaps };
}
