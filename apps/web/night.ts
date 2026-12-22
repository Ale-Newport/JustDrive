import * as T from "three";
import { clamp } from "../../core/network.ts";
import type { Participant } from "../../core/traffic.ts";
import type { World, V } from "./world.ts";
import { halfAngle } from "./headlights.ts";

// Fixed light count for the lifetime of a scene. Fade the most distant
// source at the boundary of the budget before handing it to the next pole.
export class NightStreet {
  readonly street: T.SpotLight[] = [];
  private cars: T.SpotLight[] = [];
  private dusk: number;
  constructor(
    scene: T.Scene,
    quality: number,
    altitude: number,
    dipped: T.DataTexture,
  ) {
    this.dusk = 1 - T.MathUtils.smoothstep(altitude, -3, 5);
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
  }
  setAltitude(altitude: number) {
    const next = 1 - T.MathUtils.smoothstep(altitude, -3, 5);
    if (this.dusk > 0 && next === 0)
      for (const light of [...this.street, ...this.cars]) light.intensity = 0;
    this.dusk = next;
  }
  update(world: World, origin: T.Vector3, actors: Participant[]) {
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
      .map((p) => ({ p, d: Math.hypot(p.x + origin.x, p.z + origin.z) }))
      .filter((a) => a.d < 58)
      .sort((a, b) => a.d - b.d);
    const limit = visible[this.cars.length]?.d ?? 58;
    for (const [i, lamp] of this.cars.entries()) {
      const car = visible[i];
      if (!car) {
        lamp.intensity = 0;
        continue;
      }
      const p = car.p,
        edge = p.edge ?? 0;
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
      lamp.intensity = 6200 * this.dusk * clamp((limit - car.d) / 7, 0, 1);
    }
  }
  dispose() {
    for (const light of [...this.street, ...this.cars]) {
      light.target.removeFromParent();
      light.removeFromParent();
      light.dispose();
    }
  }
}
