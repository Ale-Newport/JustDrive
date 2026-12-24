import { archAxis, archLevel, archU, upperU } from "../core/archivero.ts";
import { albahacaWalk, albahacaLevel } from "../core/albahaca-norte.ts";
import { at } from "../core/light-frame.ts";
import { profesorRing } from "../core/profesor-ring.ts";
import {
  profesorSlab,
  profesorPoint,
  profesorRims,
  profesorPaint,
  profesorPavement,
  profesorPosition,
} from "../core/profesor-road.ts";
import { meshProbe } from "./check-hill.mjs";

// Check the actual float32 buffers loaded across the adjacent tiles.
// Exclude the kerb face itself when probing the carriageway.
export function checkProfesor(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    45741,
    45975,
    10277,
    10556,
    true,
  );
  const test = (p, offset, k, tol = 0.024) =>
    check(p, net.height(p.x, p.z) + offset, k, tol, 0.38);
  for (let u = -64; u < 28; u += 0.27)
    for (let v = -60; v < 97; v += 0.29) {
      const p = profesorPoint(u, v);
      if (
        profesorPavement(p) &&
        profesorPavement(profesorPoint(u + 0.012, v + 0.012)) &&
        profesorPavement(profesorPoint(u - 0.012, v - 0.012))
      )
        test(p, 0, "road");
    }
  for (const {
    a: [x, z],
    b: [u, v],
  } of profesorPaint) {
    for (let j = 1; j <= 5; j++)
      test(
        profesorPoint(x + ((u - x) * j) / 6, z + ((v - z) * j) / 6),
        0.016,
        "paint",
        0.01,
      );
  }
  for (const line of profesorRims)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        l = Math.hypot(u - x, v - z);
      const mid = (d) =>
        profesorPoint(
          (x + u) / 2 - (d * (v - z)) / l,
          (z + v) / 2 + (d * (u - x)) / l,
        );
      test(mid(0.05), 0, "lip");
      test(
        mid(-0.09),
        (profesorSlab(x, z, 0.09) + profesorSlab(u, v, 0.09)) / 2,
        "raised",
        0.016,
      );
    }
  for (let j = 0; j < 720; j++) {
    const a = (j * Math.PI) / 360;
    for (const r of [18.5, 20, 21.42, 22.64, 24.3])
      test(profesorPosition(a, r), 0, "circle");
    for (const r of [1.73, 6.12, 12, 16.9])
      test(
        profesorPosition(a, r),
        0.13 + 0.065 * (1 - (r * r) / (profesorRing.radius - 0.235) ** 2),
        "lawn",
      );
  }
  for (let i = 0; i < 701; i++)
    for (const u of [-0.22, 0, 0.22]) {
      const p = at(u, (i - 350) / 50, albahacaWalk.axis);
      test(p, albahacaLevel(p), "soles", 0.022);
    }
  for (let i = 0; i <= 1740; i++)
    for (const delta of [-0.22, 0, 0.22]) {
      const p = at(archU + delta, -27.72 + i * 0.02, archAxis);
      test(p, archLevel(p), "archivero", 0.022);
    }
  for (let i = 0; i <= 1740; i++)
    for (const delta of [-0.22, 0, 0.22]) {
      const p = at(upperU + delta, -27.5 + i * 0.02, archAxis);
      test(p, archLevel(p), "upper", 0.022);
    }
  for (let i = 0; i < 617; i++)
    for (const mid of [1.1, -21.5])
      for (let j = -15; j <= 15; j++) {
        const p = at(-184 + 0.24 * i, mid + j * 0.296, archAxis);
        if (profesorPavement(p)) test(p, 0, "upperRoad");
      }
  if (gaps.length)
    throw Error(JSON.stringify({ gaps: gaps.slice(0, 4), samples, errors }));
  return { samples, errors, gaps };
}
