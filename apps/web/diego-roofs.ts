import survey from "../../core/diego-roofs.json";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

type Part = (typeof survey.roofs)[number];
const rows = new Map<number, Part[]>();
for (const part of survey.roofs) {
  const x = part.key[1];
  const bucket = rows.get(x) ?? [];
  bucket.push(part);
  rows.set(x, bucket);
}

export function roofPart(raw: number[]) {
  return rows
    .get(raw[1])
    ?.find(
      ({ key }) =>
        key.length === raw.length && key.every((k, j) => k === raw[j]),
    );
}

// The current image is the colour reference, the older ones help damp
// differences in exposure. A median RGB is an approximation to the albedo.
export function roofColour(part: Part) {
  const [a, b, c] = part.rgb;
  return a.reduce(
    (sum, v, i) => sum * 256 + Math.round(0.7 * v + 0.15 * (b[i] + c[i])),
    0,
  );
}

export function diegoDeck(
  b: Batch,
  part: Part,
  pts: V[],
  faces: number[][],
  near: boolean,
) {
  const tone = roofColour(part);
  const y = pts[0][1];
  const special = part.src === "triangle";
  for (const [a, d, c] of faces)
    b.tri(pts[a], pts[d], pts[c], special ? 0xb9b6ac : tone);
  if (!special) {
    if (!near) return;
    // Keep the coping attached to its own block across stepped roof lines.
    for (const [j, p] of pts.entries()) {
      const q = pts[(j + 1) % pts.length];
      if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.64) continue;
      member(
        b,
        [p[0], y + 0.107, p[2]],
        [q[0], y + 0.107, q[2]],
        0.164,
        0.242,
        0xcac0b1,
      );
    }
    return;
  }
  // Three low annexes follow the original outline. The upper grey surface
  // connects only the three corners measured across the flights.
  const h = y + 0.27;
  const point = (i: number, dy = 0): V => [pts[i][0], h + dy, pts[i][2]];
  b.tri(point(0), point(9), point(1), tone);
  for (const {
    edge: [i, j],
    bands,
  } of survey.rim) {
    b.quad(pts[i], pts[j], point(j), point(i), 0xaba9a4);
    if (!near) continue;
    const [offset, width] = bands[0]!;
    const dx = pts[j][0] - pts[i][0],
      dz = pts[j][2] - pts[i][2];
    const along = Math.hypot(dx, dz);
    const coping = (k: number, t: number): V => [
      pts[k][0] - (dz * t) / along,
      h + 0.116,
      pts[k][2] + (dx * t) / along,
    ];
    member(b, coping(i, offset), coping(j, offset), width, 0.28, 0xf5f2e8);
    // A darker strip where the finish turns up at the wall.
    const inset = offset + width / 2;
    const shadow = (k: number, t: number): V => {
      const v = coping(k, t);
      v[1] = h + 0.012;
      return v;
    };
    b.quad(
      shadow(i, inset),
      shadow(j, inset),
      shadow(j, inset + 0.16),
      shadow(i, inset + 0.16),
      0x424245,
    );
  }
  if (!near) return;
  // Small positive contrasts recur at these positions. Their height
  // and function cannot be recovered from an overhead view.
  for (const [x, z, w, d] of [
    [46339.6, 10149.85, 1.3, 0.86],
    [46339.05, 10156.5, 0.69, 0.76],
    [46338.05, 10158.02, 0.58, 0.68],
  ]) {
    const box = (dy: number, width: number, thickness: number, col: number) =>
      member(
        b,
        [x - w / 2, h + dy, z],
        [x + w / 2, h + dy, z],
        width,
        thickness,
        col,
      );
    box(0.036, d + 0.21, 0.082, 0x353639);
    box(0.173, d, 0.238, 0x9a9893);
    box(0.327, d + 0.09, 0.08, 0xeee9db);
  }
}
