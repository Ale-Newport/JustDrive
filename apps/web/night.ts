import { streetPower } from "./street-lighting.ts";
import * as T from "three";
import { cars } from "../../core/vehicle.ts";
import { trafficModel } from "../../core/contact.ts";
import { clamp } from "../../core/network.ts";
import type { Participant } from "../../core/traffic.ts";
import type { World, V } from "./world.ts";
import { halfAngle } from "./headlights.ts";

// Project a short pool from the midpoint of the two rear lenses.
// The housing follows the full sprung body transform, including roll.
export function tailBeam(
  lamp: T.SpotLight,
  model: T.Group,
  origin: T.Vector3,
  length: number,
  reversing: boolean,
  braking: boolean,
  lights: boolean,
  power = 1,
) {
  const y = model.userData.tail.y;
  lamp.intensity =
    power * (reversing ? 4.7 : braking ? 1.7 : lights ? 0.34 : 0);
  lamp.color.setHex(reversing ? 0xf3f7ff : 0xff2212);
  lamp.position
    .set(0, y, length * 0.5 + 0.045)
    .applyQuaternion(model.quaternion)
    .add(model.position)
    .add(origin);
  lamp.target.position
    .set(0, -y - 0.18, 3)
    .applyQuaternion(model.quaternion)
    .add(lamp.position);
}

// Fixed light count for the lifetime of a scene. Fade the most distant
// source at the boundary of the budget before handing it to the next pole.
export class NightStreet {
  readonly street: T.SpotLight[] = [];
  private cars: T.SpotLight[] = [];
  readonly tail?: T.SpotLight;
  private dusk: number;
  constructor(
    scene: T.Scene,
    quality: number,
    altitude: number,
    dipped: T.DataTexture,
  ) {
    this.dusk = streetPower(altitude);
    for (let i = 0; i < [1, 3, 5][quality]; i++) {
      const light = new T.SpotLight(0xffdaae, 0, 24, 1.22, 0.72, 1.27);
      this.street.push(light);
      scene.add(light, light.target);
    }
    for (let i = 0; i < quality; i++) {
      const light = new T.SpotLight(0xfaf5e9, 0, 44, halfAngle, 0.3, 2);
      light.map = dipped;
      this.cars.push(light);
      scene.add(light, light.target);
    }
    if (quality > 0) {
      this.tail = new T.SpotLight(0xff2212, 0, 8, 1.02, 0.54, 1.62);
      scene.add(this.tail, this.tail.target);
    }
  }
  setAltitude(altitude: number) {
    const next = streetPower(altitude);
    if (this.dusk > 0 && next === 0)
      for (const light of [...this.street, ...this.cars]) light.intensity = 0;
    this.dusk = next;
    if (this.tail && !next) this.tail.intensity = 0;
  }
  update(
    world: World,
    origin: T.Vector3,
    actors: Participant[],
    models?: T.Group[],
  ) {
    const nearby: { d: number; p: V }[] = [];
    for (const sector of world.lamps.values()) {
      for (const p of sector) {
        const x = p[0] + origin.x,
          z = p[2] + origin.z,
          dy = p[1] + origin.y - 7;
        if (Math.abs(x) > 75 || Math.abs(z) > 75 || Math.abs(dy) > 12) continue;
        nearby.push({ d: Math.hypot(x, z, dy), p });
      }
    }
    nearby.sort((a, b) => a.d - b.d);
    const cutoff = Math.min(75, nearby[this.street.length]?.d ?? 75);
    for (const [i, lamp] of this.street.entries()) {
      const source = nearby[i];
      if (!source) {
        lamp.intensity = 0;
        continue;
      }
      lamp.position.set(...source.p).add(origin);
      lamp.target.position.copy(lamp.position);
      lamp.target.position.y -= 1;
      lamp.intensity = this.dusk * 33 * clamp((cutoff - source.d) / 9, 0, 1);
    }
    if (!this.cars.length) return;
    const visible = actors
      .map((p, i) => ({ p, i, d: Math.hypot(p.x + origin.x, p.z + origin.z) }))
      .filter((a) => a.d < 58)
      .sort((a, b) => a.d - b.d);
    const limit = visible[this.cars.length]?.d ?? 58;
    if (this.tail) {
      this.tail.intensity = 0;
      const candidates = visible.filter(
        ({ p, d }) =>
          p.bus === undefined && d < 29 && (p.braking || p.reversing),
      );
      const active =
        candidates.find(({ p }) => p.bus === undefined && p.reversing) ??
        candidates[0];
      if (active && active.p.bus === undefined) {
        const slot = active.p.slot ?? active.i,
          model = models?.[slot];
        if (model)
          tailBeam(
            this.tail,
            model,
            origin,
            cars[trafficModel(slot)].length,
            !!active.p.reversing,
            !!active.p.braking,
            true,
            this.dusk * clamp((29 - active.d) / 9, 0, 1),
          );
      }
    }
    for (const [i, lamp] of this.cars.entries()) {
      const car = visible[i];
      if (!car) {
        lamp.intensity = 0;
        continue;
      }
      const p = car.p,
        edge = p.edge ?? 0;
      const slot = p.bus === undefined ? (p.slot ?? car.i) : undefined;
      const model = slot !== undefined ? models?.[slot] : undefined;
      // The pooled traffic light represents both lenses. Anchor it to
      // their midpoint, just ahead of the actual bumper. Use the same
      // pitch, roll, ride height and up axis as the rendered vehicle.
      if (model && slot !== undefined) {
        const s = cars[trafficModel(slot)];
        lamp.position
          .set(0, model.userData.projector.y, -s.length * 0.5 - 0.045)
          .applyQuaternion(model.quaternion)
          .add(model.position)
          .add(origin);
        lamp.target.position
          .set(0, 0, -1)
          .applyQuaternion(model.quaternion)
          .add(lamp.position);
        lamp.shadow.camera.up.set(0, 1, 0).applyQuaternion(model.quaternion);
      } else {
        const grade = world.net.grade(p, edge);
        const dx = Math.cos(p.yaw),
          dz = Math.sin(p.yaw),
          front = p.bus !== undefined ? 6.2 : 2.43;
        lamp.position
          .set(
            p.x + front * dx,
            world.net.roadHeight(p, edge) + 0.69 + grade * front,
            p.z + front * dz,
          )
          .add(origin);
        lamp.target.position.set(dx, grade, dz).add(lamp.position);
        lamp.shadow.camera.up.set(0, 1, 0);
      }
      lamp.intensity = 6200 * this.dusk * clamp((limit - car.d) / 7, 0, 1);
    }
  }
  dispose() {
    if (this.tail) {
      this.tail.target.removeFromParent();
      this.tail.removeFromParent();
      this.tail.dispose();
    }
    for (const light of [...this.street, ...this.cars]) {
      light.target.removeFromParent();
      light.removeFromParent();
      light.dispose();
    }
  }
}
