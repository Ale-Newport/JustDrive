import * as T from "three";

// A continuous tube follows each leg from the waistband to the turned
// hem. The last column is a fabric shade. The two legs share a draw call.
const profile = [
  // position along the two bones, width, depth, shade
  [-0.06, 0.084, 0.092, 0.58],
  [0.08, 0.092, 0.121, 0.74],
  [0.21, 0.091, 0.124, 0.88],
  [0.27, 0.093, 0.119, 1],
  [0.31, 0.088, 0.112, 0.85],
  [0.46, 0.086, 0.106, 1],
  [0.75, 0.075, 0.087, 0.96],
  [0.88, 0.073, 0.082, 1],
  [0.94, 0.071, 0.078, 0.83],
  [1, 0.074, 0.081, 1],
  [1.06, 0.069, 0.074, 0.85],
  [1.14, 0.067, 0.071, 0.92],
  [1.28, 0.069, 0.074, 1],
  [1.52, 0.064, 0.067, 0.96],
  [1.78, 0.057, 0.059, 1],
  [1.84, 0.061, 0.063, 0.91],
  [1.89, 0.058, 0.061, 0.71],
  [1.93, 0.062, 0.066, 1],
  [1.97, 0.062, 0.066, 0.78],
  [1.974, 0.044, 0.044, 0.35],
];
const sides = 16,
  vertices = sides * profile.length;
const ring = Array.from({ length: sides }, (_, i) => {
  const a = (i * Math.PI * 2) / sides;
  return {
    x: Math.cos(a),
    z: Math.sin(a),
    fold: 0.0028 * Math.sin(5 * a) + 0.0016 * Math.cos(3 * a),
  };
});

const hem = 0.8;
export class Trousers {
  private position = new T.BufferAttribute(
    new Float32Array(6 * vertices),
    3,
  ).setUsage(T.DynamicDrawUsage);
  private normal = new T.BufferAttribute(
    new Float32Array(6 * vertices),
    3,
  ).setUsage(T.DynamicDrawUsage);
  mesh = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );

  constructor() {
    const indices: number[] = [];
    const colors: number[] = [];
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < profile.length; j++)
        for (let i = 0; i < sides; i++) {
          const shade =
            profile[j][3] * (i % 8 ? 1 : 0.76) * (1 + ring[i].fold * 20);
          colors.push(shade, shade, shade);
          if (!j) continue;
          const a = k * vertices + (j - 1) * sides + i;
          const b = i === sides - 1 ? a - sides + 1 : a + 1;
          indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
    const g = this.mesh.geometry;
    g.setAttribute("position", this.position);
    g.setAttribute("normal", this.normal);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, -0.4, 0), 0.91);
    this.mesh.visible = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  leg(
    side: number,
    x: number,
    hip: number,
    kneeY: number,
    kneeZ: number,
    ankleY: number,
    ankleZ: number,
    short = false,
  ) {
    // Smoothly turn the cross sections through the knee. A rigid ring
    // normal on each side creates a visible split when the calf lifts.
    const thigh = Math.atan2(kneeZ, hip - kneeY);
    const calf = Math.atan2(ankleZ - kneeZ, kneeY - ankleY);
    let id = side < 0 ? 0 : vertices;
    for (let j = 0; j < profile.length; j++) {
      let [t, width, depth] = profile[j];
      // Shorts end above the knee: the rest of the rings close the hem.
      if (short && t > hem) {
        const last = t > 1.1;
        t = hem;
        width = last ? 0.03 : 0.089;
        depth = last ? 0.03 : 0.103;
      }
      const f = Math.max(0, Math.min(1, (t - 0.73) / 0.54));
      const a = thigh + (calf - thigh) * f * f * (3 - 2 * f);
      const c = Math.cos(a),
        s = Math.sin(a);
      const y =
        t < 1 ? (kneeY - hip) * t : kneeY - hip + (ankleY - kneeY) * (t - 1);
      const z = t < 1 ? kneeZ * t : kneeZ + (ankleZ - kneeZ) * (t - 1);
      for (let i = 0; i < sides; i++) {
        const pt = ring[i];
        const radius = pt.z * (depth + pt.fold);
        this.position.setXYZ(
          id,
          x + pt.x * (width + pt.fold),
          y + s * radius,
          z + c * radius,
        );
        this.normal.setXYZ(id++, pt.x, s * pt.z, c * pt.z);
      }
    }
    if (side > 0) this.position.needsUpdate = this.normal.needsUpdate = true;
  }
}
