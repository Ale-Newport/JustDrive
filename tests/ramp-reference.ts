import assert from "node:assert/strict";

// Independent midpoint rule over 1,600 small cells in a steered patch.
// The callback receives signed lateral and longitudinal offsets in metres.
export function checkRamp(
  value: number,
  slab: (q: number, u: number) => number,
  angle = 0,
  tread = 0.2,
  scale = 1,
  tolerance = 0.00008,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    n = 40;
  let sum = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const u = ((i + 0.5) / n - 0.5) * tread * 0.7 * scale,
        q = ((j + 0.5) / n - 0.5) * tread;
      sum += slab(q * c + u * s, u * c - q * s);
    }
  const average = sum / (n * n);
  assert.ok(
    Math.abs(value - average) < tolerance,
    value + " frente a " + average,
  );
}
export function rampEntry(d: number, half = 0.2) {
  const t = Math.min(1, Math.max(0, (d + half) / (half * 2)));
  return t * t * (3 - 2 * t);
}
