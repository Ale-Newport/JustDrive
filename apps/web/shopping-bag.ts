import * as T from "three";

// Origin at the grip. A folded paper gusset at each end, a turned edge
// around the opening and two cord loops. Share the geometry across the pool.
function paper() {
  const pos: number[] = [],
    tint: number[] = [],
    indices: number[] = [];
  const point = (x: number, y: number, z: number, shade: number) => {
    pos.push(x, y, z);
    tint.push(shade, shade, shade);
  };
  const join = (first: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = first + i,
        b = first + ((i + 1) % n);
      indices.push(a, a + n, b, b, a + n, b + n);
    }
  };
  const layers = [
    [-0.424, 0.063, 0.151, 0.006, 0.56],
    [-0.413, 0.068, 0.155, 0.007, 0.96],
    [-0.373, 0.066, 0.155, 0.009, 0.83],
    [-0.368, 0.066, 0.155, 0.01, 1],
    [-0.177, 0.049, 0.153, 0.032, 1],
    [-0.157, 0.047, 0.153, 0.034, 0.63],
    [-0.147, 0.047, 0.153, 0.034, 0.91],
    [-0.147, 0.042, 0.148, 0.034, 0.79],
    [-0.218, 0.041, 0.148, 0.033, 0.15],
  ];
  for (const [k, [y, w, d, fold, shade]] of layers.entries()) {
    for (const s of [1, -1]) {
      point(s * w, y, -s * d, shade);
      point(s * w, y, s * d, shade);
      point(0, y, s * (d - fold), shade * 0.51);
    }
    if (k) join((k - 1) * 6, 6);
  }
  indices.push(0, 1, 3, 3, 4, 0);
  const a = 6 * (layers.length - 1);
  indices.push(a, a + 3, a + 1, a, a + 4, a + 3);
  for (const s of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(s * 0.05, -0.172, -0.079),
      new T.Vector3(s * 0.028, -0.031, -0.052),
      new T.Vector3(s * 0.012, 0, 0),
      new T.Vector3(s * 0.028, -0.031, 0.052),
      new T.Vector3(s * 0.05, -0.172, 0.079),
    ]);
    const cord = new T.TubeGeometry(path, 12, 0.006, 5);
    const v = cord.getAttribute("position"),
      base = pos.length / 3;
    for (let i = 0; i < v.count; i++)
      point(v.getX(i), v.getY(i), v.getZ(i), 0.37);
    for (const i of cord.index!.array) indices.push(base + i);
    cord.dispose();
  }
  // Separate face normals keep the pleats and creases sharp.
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(indices);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

let shared: T.BufferGeometry | undefined;
export function shoppingBag() {
  const m = new T.Mesh(
    (shared ??= paper()),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  m.name = "paper-bag";
  m.receiveShadow = m.castShadow = true;
  return m;
}
