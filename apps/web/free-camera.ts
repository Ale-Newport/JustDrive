import { clamp } from "../../core/network.ts";
import type { PerspectiveCamera } from "three";

// Coordinates relative to the stopped simulation's floating origin. This
// is an inspection camera, independent of the vehicle's collision solver.
export class FreeCamera {
  x: number;
  z: number;
  height = 2.15;
  pitch = -0.186;
  yaw: number;
  constructor(heading: number) {
    this.yaw = heading;
    this.x = -6.66 * Math.cos(heading);
    this.z = -6.66 * Math.sin(heading);
  }
  rotate(dx: number, dy: number) {
    this.yaw += dx * 0.004;
    this.pitch = clamp(this.pitch - dy * 0.004, -1.55, 1.55);
  }
  move(keys: ReadonlySet<string>, dt: number) {
    const axis = (a: string, b: string) =>
      Number(keys.has(a)) - Number(keys.has(b));
    const u = axis("ArrowUp", "ArrowDown"),
      v = axis("ArrowRight", "ArrowLeft"),
      up = axis("PageUp", "PageDown");
    const ds =
      ((keys.has("ShiftLeft") ? 12 : 3.85) * clamp(dt, 0, 0.12)) /
      Math.max(1, Math.hypot(u, v, up));
    const x = this.x + ds * (u * Math.cos(this.yaw) - v * Math.sin(this.yaw));
    const z = this.z + ds * (u * Math.sin(this.yaw) + v * Math.cos(this.yaw));
    const k = 1 / Math.max(1, Math.hypot(x, z) / 72);
    this.x = x * k;
    this.z = z * k;
    this.height = clamp(this.height + ds * up, 0.24, 42);
  }
  apply(cam: PerspectiveCamera, floor: number) {
    const h = floor + this.height;
    cam.position.set(this.x, h, this.z);
    cam.lookAt(
      this.x + Math.cos(this.yaw),
      h + Math.tan(this.pitch),
      this.z + Math.sin(this.yaw),
    );
  }
}
