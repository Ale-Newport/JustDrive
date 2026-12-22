// Piecewise Hermite interpolation with linear continuations. Each station
// stores its coordinate, value and derivative in the same units.
export function ease(z: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (z - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function blend(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
export function interpolate(p: number[][], z: number) {
  let lo = 0,
    hi = p.length - 1;
  while (hi - lo > 1) {
    const j = (lo + hi) >> 1;
    if (z < p[j][0]) hi = j;
    else lo = j;
  }
  const [a, x, m] = p[lo],
    [b, y, n] = p[hi];
  if (z < a) return x + (z - a) * m;
  if (z > b) return y + (z - b) * n;
  const t = (z - a) / (b - a);
  return (
    blend(x, y, t * t * (3 - 2 * t)) +
    (b - a) * t * (1 - t) * ((1 - t) * m - t * n)
  );
}
