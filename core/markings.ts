type Pair = [number, number];
export type Mark = { a: Pair; b: Pair; width: number };
// Index the painted rectangles once. The same outlines feed the map,
// the 3D mesh and the four contact patches on a wet or dry road.
export function indexPaint(markings: Mark[]) {
  const cells = new Map<number, ((u: number, v: number) => boolean)[]>();
  function cell(x: number) {
    return Math.floor(x / 4);
  }
  for (const {
    a: [u, v],
    b: [U, V],
    width,
  } of markings) {
    const x = U - u,
      z = V - v,
      l2 = x * x + z * z;
    const contains = (i: number, j: number) => {
      const t = (i - u) * x + (j - v) * z;
      return (
        t >= 0 &&
        t <= l2 &&
        ((i - u) * z - (j - v) * x) ** 2 <= 0.25 * width * width * l2
      );
    };
    for (
      let i = cell(Math.min(u, U) - width);
      i <= cell(Math.max(u, U) + width);
      i++
    )
      for (
        let j = cell(Math.min(v, V) - width);
        j <= cell(Math.max(v, V) + width);
        j++
      ) {
        const k = i * 64 + j;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k)!.push(contains);
      }
  }
  return (u: number, v: number) =>
    cells.get(cell(u) * 64 + cell(v))?.some((mark) => mark(u, v)) ?? false;
}

// Shared line stencil. World-space orientation belongs to the road survey.
export function forty(
  stroke: (x: number, y: number, X: number, Y: number, width?: number) => void,
) {
  function oval(
    middle: number,
    w: number,
    h: number,
    n: number,
    width: number,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        d = (2 * Math.PI * (i + 1)) / n;
      stroke(
        middle + w * Math.cos(a),
        h * Math.sin(a),
        middle + w * Math.cos(d),
        h * Math.sin(d),
        width,
      );
    }
  }
  oval(0, 0.71, 1.04, 40, 0.125);
  oval(0.235, 0.147, 0.46, 22, 0.097);
  stroke(-0.153, -0.47, -0.44, 0.165);
  stroke(-0.463, 0.16, -0.058, 0.16);
  stroke(-0.145, -0.467, -0.145, 0.477);
}
