import plan from "./guillermo-island.json";
import type { Point } from "./network.ts";

const [x, z, yaw] = plan.origin;
const c = Math.cos(yaw),
  s = Math.sin(yaw);
export function mouthPoint(u: number, q: number) {
  return { x: x + u * c - q * s, z: z + u * s + q * c };
}
export const guillermoLines = [
  ...plan.border,
  ...plan.hatch,
  ...plan.yield,
].map(([u, q, end, far, width]) => {
  const l = Math.hypot(end - u, far - q);
  return { u, q, l, dx: (end - u) / l, dz: (far - q) / l, width };
});

export function islandPaint(p: Point) {
  const x0 = p.x - x,
    z0 = p.z - z;
  if (Math.abs(x0) > 19 || Math.abs(z0) > 14) return false;
  const a = c * x0 + s * z0,
    b = c * z0 - s * x0;
  if (a < -4.4 || a > 15.5 || b < -10 || b > 0.7) return false;
  for (const { u, q, l, dx, dz, width } of guillermoLines) {
    const along = (a - u) * dx + (b - q) * dz;
    if (
      along >= 0 &&
      along <= l &&
      Math.abs((b - q) * dx - (a - u) * dz) <= width * 0.5
    )
      return true;
  }
  return false;
}
