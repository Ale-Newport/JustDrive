import * as T from "three";

export type Beam = "dipped" | "main" | "fog";
export const halfAngle = 0.74;
// Angular intensity distribution on a plane one metre in front of a
// lamp. x points to the right, y upwards, both in the vehicle frame.
// These are synthetic profiles for visual training, not photometry.
export function distribution(mode: Beam, x: number, y: number) {
  const fall = (u: number, v: number) => Math.exp(-u * u - v * v);
  const cut = -0.013 + Math.min(0.037, Math.max(0, x * 0.2));
  const edge = 1 - T.MathUtils.smoothstep(y, cut - 0.008, cut + 0.004);
  const low =
    edge *
    (0.69 * fall((x - 0.037) / 0.215, (y + 0.023) / 0.036) +
      0.106 * fall(x / 0.47, (y + 0.055) / 0.072) +
      0.006 * fall(x / 0.58, (y + 0.14) / 0.14));
  if (mode === "main")
    return (
      low +
      1.24 * fall(x / 0.15, (y + 0.002) / 0.044) +
      0.14 * fall(x / 0.31, y / 0.09)
    );
  if (mode === "fog")
    return (
      low +
      0.147 *
        fall(x / 0.66, (y + 0.081) / 0.048) *
        (1 - T.MathUtils.smoothstep(y, -0.068, -0.031))
    );
  return low;
}
function pattern(mode: Beam) {
  // Half float preserves the weak foreground without quantized rings.
  const w = 256,
    h = 512,
    data = new Uint16Array(w * h * 4);
  const project = (i: number, n: number) =>
    (((i + 0.5) * 2) / n - 1) * Math.tan(halfAngle);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const v = distribution(mode, project(i, w), project(j, h)),
        k = (j * w + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = T.DataUtils.toHalfFloat(v);
      data[k + 3] = 0x3c00;
    }
  const texture = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
export class Headlights {
  private patterns = new Map<Beam, T.DataTexture>();
  readonly lamps = [new T.SpotLight(), new T.SpotLight()];
  constructor(scene: T.Scene, quality: number) {
    for (const light of this.lamps) {
      light.angle = halfAngle;
      light.color.setHex(0xffefd5);
      light.intensity = 8300;
      light.decay = 2;
      light.penumbra = 0.24;
      light.castShadow = quality === 2;
      light.shadow.mapSize.setScalar(768);
      light.shadow.camera.near = 0.11;
      light.shadow.bias = -0.000034;
      light.shadow.normalBias = 0.021;
      light.shadow.radius = 1.3;
      scene.add(light, light.target);
    }
  }
  pattern(mode: Beam) {
    if (!this.patterns.has(mode)) this.patterns.set(mode, pattern(mode));
    return this.patterns.get(mode)!;
  }
  place(
    model: T.Object3D,
    origin: T.Vector3,
    width: number,
    height: number,
    length: number,
    mode: Beam | undefined,
    intensity = 1,
  ) {
    const mount = model.userData.projector;
    for (const [i, lamp] of this.lamps.entries()) {
      // Changing the number of projectors invalidates every lit material.
      // Keep both in the scene in daylight too. With the beam off, no
      // shadow pass is needed after its first allocation.
      lamp.intensity = mode ? 8300 * intensity : 0;
      lamp.shadow.autoUpdate = !!mode || !lamp.shadow.map;
      lamp.map = this.pattern(mode ?? "dipped");
      lamp.distance = mode === "main" ? 132 : 80;
      // Use exactly the same suspension, roll, pitch and road plane as
      // the body. Roll the projector as well as translating its lens.
      lamp.position
        .set(
          (i ? 1 : -1) * (mount?.x ?? width * 0.367),
          mount?.y ?? height * 0.427,
          -length * 0.5 - 0.045,
        )
        .applyQuaternion(model.quaternion)
        .add(model.position)
        .add(origin);
      lamp.target.position
        .set(0, 0, -1)
        .applyQuaternion(model.quaternion)
        .add(lamp.position);
      lamp.shadow.camera.up.set(0, 1, 0).applyQuaternion(model.quaternion);
    }
  }
  dispose() {
    this.patterns.forEach((t) => t.dispose());
    this.lamps.forEach((l) => l.dispose());
  }
}
