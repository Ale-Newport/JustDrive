import * as T from "three";
import type { Rider } from "../../core/cycling.ts";
import { kerbHeight, matias } from "../../core/matias.ts";
import { clamp, type Network } from "../../core/network.ts";
type P = [number, number, number];
const up = new T.Vector3(0, 1, 0);
const tyre = 0x1b2024,
  frame = 0x273440,
  steel = 0xa9adae;
function instances(geometry: T.BufferGeometry, capacity: number) {
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial(),
    capacity,
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.5);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}
// Forward is -Z. The wheel angle is driven by distance and the freewheel
// lets the pedals stop while the rider brakes. The planted foot stays down
// through the wait. Solve the knee position in the pedal plane.
export class Cyclist {
  readonly root = new T.Group();
  private tubes = instances(new T.CylinderGeometry(1, 1, 1, 7), 82);
  private parts = instances(new T.SphereGeometry(1, 14, 10), 66);
  private rings = instances(new T.TorusGeometry(1, 0.067, 7, 40), 6);
  private part = new T.Object3D();
  private colour = new T.Color();
  private diff = new T.Vector3();
  constructor() {
    this.root.add(this.tubes, this.parts, this.rings);
  }
  private append(mesh: T.InstancedMesh, col: number) {
    this.part.updateMatrix();
    mesh.setMatrixAt(mesh.count, this.part.matrix);
    mesh.setColorAt(mesh.count++, this.colour.setHex(col));
  }
  private oval(
    col: number,
    [x, y, z]: P,
    w: number,
    h: number,
    l: number,
    rot = 0,
  ) {
    this.part.position.set(x, y, z);
    this.part.rotation.set(rot, 0, 0);
    this.part.scale.set(w, h, l);
    this.append(this.parts, col);
  }
  private link(c: number, a: P, b: P, w: number, soft = false) {
    const d = this.diff.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const k = d.length();
    this.part.position.set(
      a[0] + d.x * 0.5,
      a[1] + d.y * 0.5,
      a[2] + d.z * 0.5,
    );
    this.part.quaternion.setFromUnitVectors(up, d.normalize());
    this.part.scale.set(w, soft ? k / 2 + 0.63 * w : k, w);
    this.append(soft ? this.parts : this.tubes, c);
  }
  private rim(c: number, y: number, z: number, r: number, x = 0) {
    this.part.position.set(x, y, z);
    this.part.rotation.set(0, Math.PI * 0.5, 0);
    this.part.scale.set(r, r, r);
    this.append(this.rings, c);
  }
  move(r: Rider, net: Network, near: boolean) {
    const h = (d: number) =>
      net.height(r.x + d * Math.cos(r.yaw), r.z + d * Math.sin(r.yaw)) +
      kerbHeight(r.u + d * Math.cos(r.yaw - matias.yaw));
    const a = h(-0.53),
      b = h(0.53);
    const idle = clamp(1 - r.v / 1.1, 0, 1);
    this.root.position.set(r.x, 0.016 + (a + b) * 0.5, r.z);
    this.root.rotation.set(
      Math.atan((b - a) / 1.06),
      -r.yaw - Math.PI / 2,
      -r.lean + 0.075 * idle,
      "YXZ",
    );
    this.tubes.count = this.parts.count = this.rings.count = 0;
    const dark = 0x181b24,
      paint = [0xed5429, 0x2595af, 0xe5ac24, 0x86b843][r.id % 4];
    const top = [0xf1ba24, 0xdc4834, 0x287299, 0xe5712a][r.id % 4],
      skin = [0xb97954, 0xd39872, 0x83533a][r.id % 3];
    const rear: P = [0, 0.344, 0.53],
      front: P = [0, 0.344, -0.53],
      crank: P = [0, 0.285, 0.065],
      seat: P = [0, 0.763, 0.2],
      stem: P = [0, 0.735, -0.407];
    for (const p of [rear, front]) {
      this.rim(tyre, 0.344, p[2], 0.323);
      this.rim(steel, 0.344, p[2], 0.296);
      this.link(steel, [-0.072, 0.344, p[2]], [0.072, 0.344, p[2]], 0.036);
      const phase = r.travel / 0.344;
      if (near)
        for (let k = 0; k < 8; k++) {
          const angle = phase + (k * Math.PI) / 8,
            y = 0.295 * Math.cos(angle),
            z = -0.295 * Math.sin(angle);
          this.link(
            0x78838b,
            [0, 0.344 + y, p[2] + z],
            [0, 0.344 - y, p[2] - z],
            0.0045,
          );
        }
      this.oval(
        0xf6a027,
        [0, 0.344 + 0.232 * Math.cos(phase), p[2] - 0.232 * Math.sin(phase)],
        0.012,
        0.025,
        0.026,
      );
    }
    this.link(paint, crank, seat, 0.023);
    this.link(paint, crank, [0, 0.64, -0.441], 0.032);
    this.link(paint, seat, stem, 0.026);
    this.link(frame, [0, 0.63, -0.433], [0, 0.924, -0.376], 0.031);
    this.link(steel, seat, [0, 0.89, 0.235], 0.018);
    this.oval(dark, [0, 0.881, 0.218], 0.103, 0.04, 0.143);
    this.link(frame, [-0.31, 0.926, -0.39], [0.31, 0.926, -0.39], 0.016);
    this.rim(steel, 0.285, 0.065, 0.09, 0.078);
    this.link(tyre, [0.078, 0.368, 0.065], [0.078, 0.381, 0.53], 0.007);
    this.link(tyre, [0.078, 0.204, 0.065], [0.078, 0.311, 0.53], 0.007);
    this.oval(0xfe332c, [0, 0.78, 0.252], 0.05, 0.037, 0.023);
    this.oval(0xffefd7, [0, 0.825, -0.456], 0.04, 0.04, 0.043);
    const bounce = 0.012 * Math.sin(2 * r.crank) * (1 - idle);
    const hip = 0.962 + bounce - idle * 0.104,
      hipZ = 0.202 - 0.112 * idle;
    this.oval(dark, [0, hip, hipZ], 0.165, 0.117, 0.146);
    this.oval(top, [0, hip + 0.202, hipZ - 0.146], 0.171, 0.286, 0.13, -0.59);
    this.oval(top, [0, hip + 0.351, hipZ - 0.25], 0.21, 0.113, 0.144, -0.65);
    this.oval(
      0x253342,
      [0, hip + 0.312, hipZ - 0.062],
      0.155,
      0.219,
      0.087,
      -0.61,
    );
    this.oval(
      0xd0d5ca,
      [0, hip + 0.282, hipZ + 0.02],
      0.134,
      0.014,
      0.024,
      -0.61,
    );
    const faceY = hip + 0.53,
      faceZ = hipZ - 0.342;
    this.oval(skin, [0, hip + 0.435, faceZ + 0.055], 0.074, 0.12, 0.068, -0.57);
    this.oval(skin, [0, faceY, faceZ], 0.101, 0.132, 0.113, 0.15);
    this.oval(0x313947, [0, faceY + 0.013, faceZ - 0.077], 0.108, 0.033, 0.052);
    this.oval(frame, [0, faceY + 0.081, faceZ + 0.018], 0.12, 0.099, 0.149);
    this.oval(
      0xe4e9e9,
      [0, faceY + 0.105, faceZ + 0.013],
      0.123,
      0.086,
      0.151,
      -0.1,
    );
    for (const sign of [-1, 1]) {
      const x = 0.111 * sign;
      this.oval(
        frame,
        [sign * 0.042, faceY + 0.178, faceZ + 0.011],
        0.012,
        0.011,
        0.061,
        -0.12,
      );
      for (const pt of [seat, crank])
        this.link(frame, [sign * 0.06, 0.344, 0.53], pt, 0.014);
      this.link(paint, [sign * 0.057, 0.344, -0.53], stem, 0.018);
      this.link(
        tyre,
        [sign * 0.21, 0.926, -0.39],
        [sign * 0.31, 0.926, -0.39],
        0.024,
      );
      const hand: P = [sign * 0.271, 0.937, -0.392],
        elbow: P = [sign * 0.232, hip + 0.121, -0.188];
      this.link(
        top,
        [sign * 0.157, hip + 0.35, hipZ - 0.24],
        elbow,
        0.067,
        true,
      );
      this.link(skin, elbow, hand, 0.046, true);
      this.oval(dark, hand, 0.047, 0.05, 0.058);
      const pedal: P = [
        x,
        0.285 + 0.166 * sign * Math.cos(r.crank),
        0.065 - 0.166 * sign * Math.sin(r.crank),
      ];
      this.link(steel, [0.078 * sign, 0.285, 0.065], pedal, 0.017);
      this.link(
        dark,
        [x * 0.74, pedal[1], pedal[2]],
        [x * 1.5, pedal[1], pedal[2]],
        0.019,
      );
      const plant = sign < 0 ? idle : 0;
      const footX = x - 0.104 * plant;
      const ankleZ = T.MathUtils.lerp(pedal[2] + 0.051, 0.174, plant),
        ankleY = T.MathUtils.lerp(pedal[1] + 0.093, 0.111, plant);
      const dY = hip - ankleY,
        dZ = ankleZ - hipZ;
      const span = Math.hypot(dY, dZ),
        bend =
          Math.sqrt(Math.max(0.001, 0.431 ** 2 - 0.25 * span * span)) / span;
      const knee: P = [
        x,
        (hip + ankleY) / 2 - bend * dZ,
        (hipZ + ankleZ) / 2 - bend * dY,
      ];
      this.link(dark, [x, hip, hipZ], knee, 0.087, true);
      this.oval(0x293342, knee, 0.073, 0.079, 0.081);
      this.link(0x283140, knee, [footX, ankleY, ankleZ], 0.061, true);
      this.oval(
        0xe4e2d4,
        [footX, ankleY - 0.026, ankleZ - 0.05],
        0.066,
        0.056,
        0.134,
        -0.08,
      );
      this.oval(
        dark,
        [footX, ankleY - 0.064, ankleZ - 0.05],
        0.068,
        0.022,
        0.135,
        -0.06,
      );
    }
    for (const mesh of [this.parts, this.tubes, this.rings]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
}
