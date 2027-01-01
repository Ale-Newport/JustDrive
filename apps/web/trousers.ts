import * as T from "three";

// A continuous tube follows each leg from the waistband to the turned
// hem. The last column is a fabric shade. The two legs share a draw call.
const profile = [
  // position along the two bones, width, depth, shade
  [-0.06, 0.062, 0.065, 0.58],
  [0.08, 0.081, 0.094, 0.74],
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

// Reuse the rings below the cuff for the knee, calf and ankle. The two
// coincident rings leave a sharp colour boundary inside the turned hem.
const shorts = [
  ...profile.slice(0, 7),
  [0.8, 0.089, 0.103, 0.91],
  [0.8, 0.057, 0.066, 0.43],
  [0.8, 0.057, 0.066, 0.62],
  [0.89, 0.055, 0.061, 0.9],
  [0.99, 0.055, 0.061, 1],
  [1.08, 0.049, 0.053, 0.96],
  [1.19, 0.049, 0.05, 1],
  [1.34, 0.052, 0.056, 1],
  [1.47, 0.049, 0.052, 1],
  [1.64, 0.039, 0.044, 1],
  [1.81, 0.031, 0.035, 0.98],
  [1.93, 0.032, 0.034, 0.94],
  [2.035, 0.029, 0.028, 0.72],
];
const skinStart = 9;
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

  private previousSkin?: number;
  private previousCloth?: number;
  private tone = new T.Color();
  private fabric = new T.Color();
  private shades: Float32Array;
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
    const shade = new T.Float32BufferAttribute(colors, 3);
    this.shades = new Float32Array(colors);
    g.setAttribute("color", shade.setUsage(T.DynamicDrawUsage));
    g.setIndex(indices);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, -0.4, 0), 0.91);
    this.mesh.visible = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  dress(cloth: number, skin?: number) {
    if (this.previousCloth === cloth && this.previousSkin === skin) return;
    const attr = this.mesh.geometry.attributes.color as T.BufferAttribute;
    const base = this.mesh.material.color;
    if (skin === undefined) {
      base.setHex(cloth);
      if (this.previousSkin !== undefined) {
        attr.copyArray(this.shades);
        attr.needsUpdate = true;
      }
    } else {
      this.tone.setHex(skin);
      this.fabric.setHex(cloth);
      base.setHex(0xffffff);
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < shorts.length; j++) {
          const bare = j >= skinStart;
          const tint = bare ? this.tone : this.fabric;
          for (let i = 0; i < sides; i++) {
            const id = k * vertices + j * sides + i;
            const shade = bare
              ? shorts[j][3]
              : (this.shades[id * 3] * shorts[j][3]) / profile[j][3];
            attr.setXYZ(id, tint.r * shade, tint.g * shade, tint.b * shade);
          }
        }
      attr.needsUpdate = true;
    }
    this.previousSkin = skin;
    this.previousCloth = cloth;
  }

  leg(
    side: number,
    x: number,
    hip: number,
    kneeY: number,
    kneeZ: number,
    ankleY: number,
    ankleZ: number,
  ) {
    // Smoothly turn the cross sections through the knee. A rigid ring
    // normal on each side creates a visible split when the calf lifts.
    const thigh = Math.atan2(kneeZ, hip - kneeY);
    const calf = Math.atan2(ankleZ - kneeZ, kneeY - ankleY);
    let id = side < 0 ? 0 : vertices;
    const short = this.previousSkin !== undefined;
    const rows = short ? shorts : profile;
    for (let j = 0; j < rows.length; j++) {
      const [t, width, depth] = rows[j];
      const smooth = short && j >= skinStart - 1;
      const f = Math.max(0, Math.min(1, (t - 0.73) / 0.54));
      // The waistband stays level as the leading thigh lifts. Otherwise
      // the rear edge can rise through the shirt at the front of a step.
      const rise = Math.max(0, Math.min(1, t / 0.27));
      const a =
        thigh * rise * rise * (3 - 2 * rise) +
        (calf - thigh) * f * f * (3 - 2 * f);
      const c = Math.cos(a),
        s = Math.sin(a);
      const y =
        t < 1 ? (kneeY - hip) * t : kneeY - hip + (ankleY - kneeY) * (t - 1);
      const z = t < 1 ? kneeZ * t : kneeZ + (ankleZ - kneeZ) * (t - 1);
      for (let i = 0; i < sides; i++) {
        const pt = ring[i];
        const fold = smooth ? 0 : pt.fold;
        const radius = pt.z * (depth + fold);
        this.position.setXYZ(
          id,
          x + pt.x * (width + fold),
          y + s * radius,
          z + c * radius,
        );
        this.normal.setXYZ(id++, pt.x, s * pt.z, c * pt.z);
      }
    }
    if (side > 0) this.position.needsUpdate = this.normal.needsUpdate = true;
  }
}
