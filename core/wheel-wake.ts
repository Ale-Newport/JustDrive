import type { Network, Pose, RoadPlane } from "./network.ts";
import { cars, tyreClearance, type Vehicle } from "./vehicle.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import type { Participant } from "./traffic.ts";
import { busBody } from "./bus-body.ts";
import { patchHalfLength } from "./paint-area.ts";

// A local water deficit, not tyre friction. A vehicle passing through
// shallow standing water cannot turn wet asphalt into dry asphalt.
export const gridSize = 512,
  metres = 32;
const perMetre = gridSize / metres,
  radius = metres / 2;
const rewetSeconds = 1.8;
type Contact = { x: number; z: number; y: number; time: number };
type Cell = Contact & { amount: number };
const key = (x: number, z: number) => x + z * 4194304;
const clamp = (v: number) => Math.max(0, Math.min(v, 1));

export class WheelWake {
  private cells = new Map<number, Cell>();
  private wheels = new Map<number, Contact>();
  private nextSweep = 0;
  time = 0;
  height = 0;
  get size() {
    return this.cells.size;
  }
  begin(time: number, x: number, z: number, y: number) {
    if (time < this.time || time - this.time > 0.5) {
      this.cells.clear();
      this.wheels.clear();
      this.nextSweep = time;
    }
    this.time = time;
    this.height = y;
    if (time >= this.nextSweep) {
      this.nextSweep = time + 0.25;
      for (const [id, p] of this.cells)
        if (
          time - p.time > 8 ||
          Math.abs(p.x - x) > radius + 2 ||
          Math.abs(p.z - z) > radius + 2
        )
          this.cells.delete(id);
      for (const [id, p] of this.wheels)
        if (time - p.time > 0.15) this.wheels.delete(id);
    }
  }
  private deficit(p: Cell) {
    return p.amount * Math.exp((p.time - this.time) / rewetSeconds);
  }
  private at(x: number, z: number, y: number) {
    const p = this.cells.get(key(x, z));
    return p && Math.abs(y - p.y) < 1.2 ? this.deficit(p) : 0;
  }
  sample(x: number, z: number, y = this.height) {
    const u = x * perMetre - 0.5,
      v = z * perMetre - 0.5;
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    return (
      (1 - b) * ((1 - a) * this.at(i, j, y) + a * this.at(i + 1, j, y)) +
      b * ((1 - a) * this.at(i, j + 1, y) + a * this.at(i + 1, j + 1, y))
    );
  }
  // Four samples across the loaded, steered footprint.
  remaining(
    x: number,
    z: number,
    yaw: number,
    tread: number,
    scale: number,
    y = this.height,
  ) {
    if (!this.cells.size) return 1;
    const v = tread / (2 * Math.sqrt(3)),
      u = patchHalfLength(v, scale);
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      a = u * c,
      b = u * s,
      d = v * s,
      e = v * c;
    return (
      1 -
      0.25 *
        (this.sample(x + a - d, z + b + e, y) +
          this.sample(x + a + d, z + b - e, y) +
          this.sample(x - a - d, z - b + e, y) +
          this.sample(x - a + d, z - b - e, y))
    );
  }
  // A half-open swept strip covers each point exactly once on a straight
  // run. Deposit behind the contact patch, so the wheel doesn't lower its
  // own incoming water depth at low speed. Never bridge a teleport.
  stamp(
    id: number,
    x: number,
    z: number,
    y: number,
    width: number,
    speed: number,
    load: number,
    wet: number,
  ) {
    const previous = this.wheels.get(id);
    if (!wet || load <= 0 || Math.abs(speed) < 1) {
      this.wheels.delete(id);
      return;
    }
    const time = this.time;
    if (previous?.time === time) return;
    this.wheels.set(id, { x, y, z, time });
    if (!previous) return;
    const dt = time - previous.time,
      dx = x - previous.x,
      dz = z - previous.z;
    const length = Math.hypot(dx, dz);
    if (
      dt > 0.09 ||
      length < 1e-5 ||
      length > 0.2 + Math.abs(speed) * dt * 1.6 ||
      Math.abs(y - previous.y) > 1
    )
      return;
    const ax = dx / length,
      az = dz / length;
    const extent = width * 0.5 + 0.5 / perMetre;
    const strength =
      clamp(wet) *
      (0.2 + 0.34 * clamp((Math.abs(speed) - 1) / 12)) *
      clamp(Math.sqrt(load));
    const lastX = Math.floor((Math.max(x, previous.x) + extent) * perMetre);
    const lastZ = Math.floor((Math.max(z, previous.z) + extent) * perMetre);
    for (
      let j = Math.floor((Math.min(z, previous.z) - extent) * perMetre);
      j <= lastZ;
      j++
    )
      for (
        let i = Math.floor((Math.min(x, previous.x) - extent) * perMetre);
        i <= lastX;
        i++
      ) {
        const px = (i + 0.5) / perMetre,
          pz = (j + 0.5) / perMetre;
        const u = (px - previous.x) * ax + (pz - previous.z) * az;
        if (u < 0 || u >= length) continue;
        const q = Math.abs((pz - previous.z) * ax - (px - previous.x) * az);
        if (q >= extent) continue;
        const h = previous.y + (y - previous.y) * (u / length);
        const old = this.at(i, j, h);
        const removed = strength * clamp((extent - q) * perMetre);
        this.cells.set(key(i, j), {
          x: px,
          z: pz,
          y: h,
          time,
          amount: Math.min(0.8, old + (1 - old) * removed),
        });
      }
  }
  private mark(
    id: number,
    body: Pose,
    spec: typeof busBody,
    speed: number,
    h: number,
    plane: RoadPlane,
    car?: Vehicle,
    ratios?: number[],
  ) {
    const c = Math.cos(body.yaw),
      s = Math.sin(body.yaw);
    for (let i = 0; i < 4; i++) {
      const tyre = car?.tyres[i],
        patch = plane.patches?.[i];
      const staticShare = i < 2 ? spec.staticFront : 1 - spec.staticFront;
      const load =
        car && tyre
          ? tyreClearance(tyre) > 0
            ? 0
            : tyre.load / (cars[car.index].mass * 9.81 * staticShare * 0.5)
          : (ratios?.[i] ?? 1);
      const u = (i < 2 ? 0.5 : -0.5) * spec.base;
      const q = (i % 2 ? 0.5 : -0.5) * spec.track;
      const tail = u - Math.sign(speed) * (0.085 + 0.46 * spec.tread);
      this.stamp(
        4 * id + i,
        body.x + c * tail - s * q,
        body.z + s * tail + c * q,
        h + plane.grade * tail + plane.bank * q,
        spec.tread,
        speed,
        load,
        (patch?.rain ?? 1) * (1 - 0.65 * (patch?.drainShare ?? 0)),
      );
    }
  }
  step(
    net: Network,
    car: Vehicle,
    edge: number,
    road: RoadPlane,
    time: number,
    actors?: readonly Participant[],
  ) {
    const spec = cars[car.index];
    this.begin(time, car.x, car.z, net.roadHeight(car, edge));
    // Emit strips on traffic ticks only. Read the film on every 120 Hz
    // physics step. Camera refreshes and quality settings cannot change it.
    if (!actors) return;
    this.mark(-1, bodyCenter(car, spec), spec, car.v, this.height, road, car);
    for (const [j, a] of actors.entries()) {
      if (
        !a.edge ||
        Math.abs(a.v ?? 0) < 1 ||
        Math.abs(a.x - car.x) > radius ||
        Math.abs(a.z - car.z) > radius
      )
        continue;
      const bus = a.bus !== undefined;
      const i = bus ? 0 : (a.slot ?? j);
      const shape = bus ? busBody : cars[trafficModel(i)];
      const plane = net.contactPlane(a, a.edge, { ...shape, staticFront: 0.5 });
      this.mark(
        bus ? -100 - a.bus : i,
        a,
        shape,
        a.v!,
        net.roadHeight(a, a.edge),
        plane,
        undefined,
        bus ? a.loadRatios : undefined,
      );
    }
  }
  // R stores the displaced fraction. G is height relative to the player,
  // B coverage. Divide G by B after filtering so a faint wake still
  // has an accurate height, even next to an empty texel.
  write(data: Uint8Array, x: number, z: number, y: number) {
    data.fill(0);
    let count = 0;
    for (const p of this.cells.values()) {
      if (
        Math.abs(p.x - x) >= radius ||
        Math.abs(p.z - z) >= radius ||
        Math.abs(p.y - y) >= 8
      )
        continue;
      const u = Math.floor((p.x - x + radius) * perMetre);
      const v = Math.floor((p.z - z + radius) * perMetre);
      const k = 4 * (v * gridSize + u);
      const n = Math.round(255 * this.deficit(p));
      data[k] = n;
      data[k + 1] = Math.round(255 * (0.5 + (p.y - y) / 16));
      data[k + 2] = 255;
      count++;
    }
    return count;
  }
}
