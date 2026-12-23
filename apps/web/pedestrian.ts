import { stepGait } from "../../core/palm-steps.ts";
import * as T from "three";
import type { Pose } from "../../core/network.ts";
import type { Walker } from "../../core/crossing.ts";

// One instanced draw per person. Local forward is -Z. The stance foot travels
// backwards at ground speed while the other clears the road. Solve the knee
// between hip and ankle, then counter-rotate the shoulders and upper arms.
export class Pedestrian {
  mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 10),
    new T.MeshLambertMaterial(),
    36,
  );
  private part = new T.Object3D();
  private color = new T.Color();
  private count = 0;
  constructor(private index: number) {
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.2);
  }
  private draw(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    rot = 0,
  ) {
    const p = this.part;
    p.position.set(x, y, z);
    p.rotation.x = rot;
    p.scale.set(w, h, l);
    p.updateMatrix();
    this.mesh.setMatrixAt(this.count, p.matrix);
    this.mesh.setColorAt(this.count++, this.color.setHex(c));
  }
  private bone(
    c: number,
    x: number,
    y: number,
    z: number,
    Y: number,
    Z: number,
    r: number,
  ) {
    this.draw(
      c,
      x,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      Math.hypot(Y - y, Z - z) / 2 + r * 0.6,
      r,
      Math.atan2(Z - z, Y - y),
    );
  }
  move(p: Pose | Walker, y: number, t: number, stepHeight = 0) {
    this.mesh.position.set(p.x, y, p.z);
    this.mesh.rotation.y = -p.yaw - Math.PI / 2;
    this.count = 0;
    const steps = "steps" in p ? p.steps : undefined;
    const style = "route" in p && p.route === "palmeras" ? 0 : this.index % 3;
    const skin = [0xb47854, 0xd39872, 0x89553a][style],
      hair = 0x34251e,
      shirt = [0xaf4926, 0x2a7082, 0xdfa33c][style],
      jeans = 0x293848,
      walking = !("walking" in p) || p.walking;
    const cycles = steps
      ? stepGait(steps.fraction, steps.up, -1).phase
      : "distanceWalked" in p && p.distanceWalked !== undefined
        ? p.distanceWalked / 1.36
        : "progress" in p && p.progress > 0 && p.progress < 1
          ? (p.progress * 12.6) / 1.36
          : t * 0.97;
    const phase = cycles % 1;
    const hip =
      (steps ? 0.846 : 0.921) +
      (walking ? -0.023 * Math.cos(4 * Math.PI * phase) : 0);
    this.draw(jeans, 0, hip, 0.01, 0.183, 0.141, 0.137);
    this.draw(shirt, 0, hip + 0.265, -0.025, 0.203, 0.355, 0.143, -0.06);
    this.draw(shirt, 0, hip + 0.419, -0.045, 0.24, 0.14, 0.132);
    this.draw(skin, 0, hip + 0.54, -0.055, 0.071, 0.121, 0.072);
    this.draw(skin, 0, hip + 0.703, -0.071, 0.107, 0.144, 0.123);
    this.draw(skin, 0, hip + 0.688, -0.183, 0.024, 0.029, 0.03);
    this.draw(hair, 0, hip + 0.776, -0.043, 0.114, 0.095, 0.134);
    this.draw(hair, 0, hip + 0.703, 0.009, 0.1, 0.115, 0.072);
    for (const s of [-1, 1]) {
      const f = (phase + (s > 0 ? 0.5 : 0)) % 1;
      const swing = 2 * f - 1;
      const gait = steps ? stepGait(steps.fraction, steps.up, s) : undefined;
      const ankleZ = gait
        ? -gait.forward
        : walking
          ? f < 0.5
            ? 1.36 * f - 0.34
            : 0.34 * Math.cos(Math.PI * swing)
          : 0.036 * s;
      const ankleY =
        0.095 +
        (gait
          ? gait.offset * stepHeight + gait.lift
          : walking && swing > 0
            ? 0.138 * Math.sin(swing * Math.PI)
            : 0);
      const norm = Math.hypot(ankleZ, hip - ankleY);
      const bend =
        Math.sqrt(Math.max(0, 0.446 ** 2 - (norm * 0.5) ** 2)) / norm;
      const kneeY = (hip + ankleY) / 2 - bend * ankleZ,
        kneeZ = ankleZ / 2 - bend * (hip - ankleY);
      const x = s * 0.102;
      this.bone(jeans, x, hip, 0, kneeY, kneeZ, 0.096);
      this.bone(jeans, x, kneeY, kneeZ, ankleY, ankleZ, 0.075);
      this.draw(jeans, x, kneeY, kneeZ, 0.079, 0.081, 0.082);
      this.draw(
        0x302d28,
        x,
        ankleY - 0.022,
        ankleZ - 0.046,
        0.073,
        0.064,
        0.148,
      );
      this.draw(0xe4ddca, x, ankleY - 0.07, ankleZ - 0.046, 0.073, 0.023, 0.15);
      const shoulder = s * 0.213,
        arm = walking ? 0.198 * Math.cos(f * 2 * Math.PI) : 0;
      const elbowY = hip + 0.138 + arm * arm,
        elbowZ = arm - 0.016;
      this.bone(
        shirt,
        shoulder,
        hip + 0.415,
        -0.04,
        elbowY + 0.068,
        elbowZ * 0.79,
        0.076,
      );
      this.bone(
        skin,
        shoulder,
        elbowY + 0.12,
        elbowZ * 0.6,
        elbowY,
        elbowZ,
        0.057,
      );
      this.bone(
        skin,
        shoulder,
        elbowY,
        elbowZ,
        elbowY - 0.247,
        arm * 1.6 - 0.104,
        0.046,
      );
      this.draw(
        skin,
        shoulder,
        elbowY - 0.281,
        arm * 1.6 - 0.119,
        0.041,
        0.08,
        0.048,
        -0.1,
      );
    }
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
