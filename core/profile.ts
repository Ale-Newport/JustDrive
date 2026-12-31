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
  const left = p[lo],
    right = p[hi];
  const a = left[0],
    x = left[1],
    m = left[2],
    b = right[0],
    y = right[1],
    n = right[2];
  if (z < a) return x + (z - a) * m;
  if (z > b) return y + (z - b) * n;
  const t = (z - a) / (b - a);
  return (
    blend(x, y, t * t * (3 - 2 * t)) +
    (b - a) * t * (1 - t) * ((1 - t) * m - t * n)
  );
}

// Apply a binomial filter along the road at the 5 m terrain spacing.
// Keep one set of Hermite knots per network and per alignment.
export function groundProfile<
  T extends { groundHeight(x: number, z: number): number },
>(start: number, end: number, axis: (u: number) => { x: number; z: number }) {
  const cache = new WeakMap<T, number[][]>();
  return (net: T) => {
    const prior = cache.get(net);
    if (prior) return prior;
    const samples: number[] = [];
    for (let u = start - 15; u <= end + 15; u += 5) {
      const { x, z } = axis(u);
      samples.push(net.groundHeight(x, z));
    }
    const heights = samples
      .slice(4)
      .map(
        (e, i) =>
          (samples[i] +
            4 * samples[i + 1] +
            6 * samples[i + 2] +
            4 * samples[i + 3] +
            e) /
          16,
      );
    const knots = heights
      .slice(1, -1)
      .map((y, i) => [start + i * 5, y, (heights[i + 2] - heights[i]) / 10]);
    cache.set(net, knots);
    return knots;
  };
}
