import type { Network, Point } from "./network.ts";
function weights(t: number) {
  const h = 1 - t;
  return [
    (h * h * h) / 6,
    (4 - 6 * t * t + 3 * t ** 3) / 6,
    (4 - 6 * h * h + 3 * h ** 3) / 6,
    (t * t * t) / 6,
  ];
}
// The caller keeps a two-cell margin at the positive sides of the grid.
export function terrainGrid(
  point: (u: number, q: number) => Point,
  left: number,
  bottom: number,
  cols: number,
  rows: number,
) {
  const heights = new WeakMap<Network, Float64Array>();
  return (net: Network, u: number, q: number) => {
    let grid = heights.get(net);
    if (!grid) {
      grid = new Float64Array(cols * rows);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const p = point(left + 5 * i, bottom + 5 * j);
          grid[j * cols + i] = net.groundHeight(p.x, p.z);
        }
      heights.set(net, grid);
    }
    const a = (u - left) / 5,
      b = (q - bottom) / 5,
      i = Math.floor(a),
      j = Math.floor(b);
    const U = weights(a - i),
      Q = weights(b - j);
    let y = 0;
    for (let k = 0; k < 4; k++)
      for (let m = 0; m < 4; m++)
        y += grid[(j + k - 1) * cols + i + m - 1] * Q[k] * U[m];
    return y;
  };
}
