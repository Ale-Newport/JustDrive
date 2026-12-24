import type { Network, Point } from "./network.ts";
// One cyclic Hermite spline for the grade and one for the crossfall.
// Bound the latter before interpolation, without a change of slope at north.
export function roundGrade(centre: Point, radius: number, postFilter = 0) {
  const levels = new WeakMap<Network, number[][][]>();
  return (net: Network) => {
    const prior = levels.get(net);
    if (prior) return prior;
    const n = 96;
    const rows = Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n;
      const h = (r: number) =>
        net.groundHeight(
          centre.x + Math.cos(a) * r,
          centre.z + Math.sin(a) * r,
        );
      return [h(radius), (h(radius + 4.5) - h(radius - 4.5)) / 9];
    });
    const rowsByAxis = [0, 1].map((k) => {
      let values = rows.map((row) => row[k]);
      const read = (i: number) => values[(i + n) % n];
      for (let j = 0; j <= 4 + postFilter; j++) {
        if (j === 4 && k)
          values = values.map((v) => Math.max(-0.019, Math.min(0.019, v)));
        if (j === 4 + postFilter) break;
        values = values.map(
          (h, i) =>
            (read(i - 2) +
              4 * read(i - 1) +
              6 * h +
              4 * read(i + 1) +
              read(i + 2)) /
            16,
        );
      }
      return Array.from({ length: n + 1 }, (_, i) => [
        i,
        read(i),
        (read(i + 1) - read(i - 1)) / 2,
      ]);
    });
    levels.set(net, rowsByAxis);
    return rowsByAxis;
  };
}
