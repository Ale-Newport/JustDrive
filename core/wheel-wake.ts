import type { Network, Pose, RoadPlane } from "./network.ts";
import { cars, drivingSpec, tyreClearance, type Vehicle } from "./vehicle.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import type { Participant } from "./traffic.ts";
import { busBody } from "./bus-body.ts";
import { grateGrid } from "./grate-grid.ts";
import { patchHalfLength } from "./paint-area.ts";

// A local water deficit, not tyre friction. A vehicle passing through
// shallow standing water cannot turn wet asphalt into dry asphalt.
export const gridSize = 512,
  metres = 32;
const perMetre = gridSize / metres,
  radius = metres / 2;
const rewetSeconds = 1.8;
type Contact = { x: number; z: number; y: number; time: number };
type Wheel = Contact & {
  strength: number;
  speed: number;
  vx: number;
  vz: number;
};
type Cell = Contact & { amount: number };
const key = (x: number, z: number) => x + z * 4194304;
const inlets = grateGrid(perMetre, key);
const clamp = (v: number) => Math.max(0, Math.min(v, 1));

export class WheelWake {
  private cells = new Map<number, Cell>();
  private other = new Map<number, Cell>();
  constructor(private readonly maxInterval = 0.09) {}
  get stacked() {
    return this.other.size > 0;
  }
  private wheels = new Map<number, Wheel>();
  private nextSweep = 0;
  time = 0;
  height = 0;
  get size() {
    return this.cells.size + this.other.size;
  }
  begin(time: number, x: number, z: number, y: number) {
    if (time < this.time || time - this.time > 0.5) {
      this.cells.clear();
      this.other.clear();
      this.wheels.clear();
      this.nextSweep = time;
    }
    this.time = time;
    this.height = y;
    if (time >= this.nextSweep) {
      this.nextSweep = time + 0.25;
      const expired = (p: Cell) =>
        time - p.time > 8 ||
        Math.abs(p.x - x) > radius + 2 ||
        Math.abs(p.z - z) > radius + 2;
      for (const [id, p] of this.other) if (expired(p)) this.other.delete(id);
      for (const [id, p] of this.cells)
        if (expired(p)) {
          const spare = this.other.get(id);
          if (spare) {
            this.cells.set(id, spare);
            this.other.delete(id);
          } else this.cells.delete(id);
        }
      for (const [id, p] of this.wheels)
        if (time - p.time > 0.15) this.wheels.delete(id);
    }
  }
  private deficit(p: Cell) {
    return p.amount * Math.exp((p.time - this.time) / rewetSeconds);
  }
  private at(x: number, z: number, y: number) {
    const id = key(x, z),
      p = this.cells.get(id);
    if (!p) return 0;
    if (Math.abs(y - p.y) < 1.2) return this.deficit(p);
    const second = this.other.size ? this.other.get(id) : undefined;
    return second && Math.abs(y - second.y) < 1.2 ? this.deficit(second) : 0;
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
    vx = 0,
    vz = 0,
    mappedDrains = false,
  ) {
    const previous = this.wheels.get(id);
    if (!wet || load <= 0 || !speed) {
      this.wheels.delete(id);
      return;
    }
    const time = this.time;
    if (previous?.time === time) return;
    const strength =
      clamp(wet) *
      (0.2 + 0.34 * clamp((Math.abs(speed) - 1) / 12)) *
      clamp(Math.sqrt(load));
    this.wheels.set(id, { x, y, z, time, strength, speed, vx, vz });
    // Preserve the last low-speed contact for a start or a stop between
    // samples. Never join opposite directions across the stationary tyre.
    if (!previous || previous.speed * speed <= 0) return;
    const startSpeed = Math.abs(previous.speed),
      endSpeed = Math.abs(speed);
    if (Math.max(startSpeed, endSpeed) <= 1) return;
    const dt = time - previous.time,
      dx = x - previous.x,
      dz = z - previous.z;
    const length = Math.hypot(dx, dz);
    if (
      dt > this.maxInterval ||
      length < 1e-5 ||
      length > 0.2 + (startSpeed + endSpeed) * dt * 0.8 ||
      Math.abs(y - previous.y) > 1
    )
      return;
    const ax = dx / length,
      az = dz / length;
    // Split consecutive strips on the same normal to the contact path.
    // Using a different chord at each end double-counts the inside of a
    // turn and leaves holes along its outside. Fit a cubic in chord space.
    const forward0 = previous.vx * ax + previous.vz * az,
      forward1 = vx * ax + vz * az;
    const curve = forward0 > 0.8 * startSpeed && forward1 > 0.8 * endSpeed;
    const slope0 = curve ? (previous.vz * ax - previous.vx * az) / forward0 : 0;
    const slope1 = curve ? (vz * ax - vx * az) / forward1 : 0;
    const extent = width * 0.5 + 0.5 / perMetre;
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
        if (
          curve
            ? (px - previous.x) * previous.vx +
                (pz - previous.z) * previous.vz <
                0 || (px - x) * vx + (pz - z) * vz >= 0
            : u < 0 || u >= length
        )
          continue;
        const fraction = clamp(u / length);
        const mid =
          length *
          fraction *
          (1 - fraction) *
          (slope0 * (1 - fraction) - slope1 * fraction);
        const q = Math.abs(
          (pz - previous.z) * ax - (px - previous.x) * az - mid,
        );
        if (q >= extent) continue;
        // A cell starts to refill when the tyre passes its centre, not
        // at the next traffic or replay sample. Interpolate only inside
        // an uninterrupted strip, never across a stop or lost contact.
        const h = previous.y + (y - previous.y) * fraction;
        // For constant acceleration v² varies linearly with distance.
        // Recover elapsed time from mean speed without subtracting two
        // nearly equal roots. Keep a continuous onset between 1 and 2 m/s.
        const speedHere = Math.sqrt(
          startSpeed * startSpeed +
            fraction * (endSpeed * endSpeed - startSpeed * startSpeed),
        );
        if (speedHere <= 1) continue;
        const elapsed =
          (fraction * (startSpeed + endSpeed)) / (startSpeed + speedHere);
        const crossed = previous.time + dt * elapsed;
        const amount =
          (previous.strength + (strength - previous.strength) * elapsed) *
          clamp(speedHere - 1);
        const id = key(i, j),
          first = this.cells.get(id);
        const map =
          first && Math.abs(first.y - h) >= 1.2 ? this.other : this.cells;
        const prior = map === this.cells ? first : map.get(id);
        const same = prior && Math.abs(prior.y - h) < 1.2 ? prior : undefined;
        // Two vehicles can stamp one cell in the same tick. Never run
        // its decay backwards when they are visited in the other order.
        const latest = same ? Math.max(crossed, same.time) : crossed;
        const drainage = mappedDrains ? 1 - 0.65 * (inlets.get(id) ?? 0) : 1;
        const removed = amount * drainage * clamp((extent - q) * perMetre);
        const firstPass = same && same.time > crossed;
        const old = same
          ? (firstPass ? removed : same.amount) *
            Math.exp(-Math.abs(crossed - same.time) / rewetSeconds)
          : 0;
        const fresh = firstPass ? same.amount : removed;
        map.set(id, {
          x: px,
          z: pz,
          y: h,
          time: latest,
          amount: Math.min(0.8, old + (1 - old) * fresh),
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
    steer = 0,
  ) {
    const c = Math.cos(body.yaw),
      s = Math.sin(body.yaw);
    // Recorded vehicles follow the guide at the centre between axles.
    // Their rack angle already incorporates steering lock. Older incident
    // files without a rack sample retain the straight-line approximation.
    const spin = car ? car.spin : (speed * Math.tan(steer)) / spec.base;
    const drift = car
      ? car.side + spin * (0.5 - spec.staticFront) * spec.base
      : 0;
    for (let i = 0; i < 4; i++) {
      const tyre = car?.tyres[i],
        patch = plane.patches?.[i];
      const nominal = car ? cars[car.index] : spec;
      const staticShare = i < 2 ? nominal.staticFront : 1 - nominal.staticFront;
      const load =
        car && tyre
          ? tyreClearance(tyre) > 0
            ? 0
            : tyre.load / (cars[car.index].mass * 9.81 * staticShare * 0.5)
          : (ratios?.[i] ?? 1);
      const u = (i < 2 ? 0.5 : -0.5) * spec.base;
      const q = (i % 2 ? 0.5 : -0.5) * spec.track;
      const forward = speed - spin * q;
      const tail = u - Math.sign(forward) * (0.085 + 0.46 * spec.tread);
      const side = drift + spin * tail;
      // Use speed at the contact for displacement, and the velocity at
      // the trailing edge for the cubic tangent of the deposited strip.
      const rolling =
        spin || drift
          ? Math.sign(forward) * Math.hypot(forward, drift + spin * u)
          : speed;
      this.stamp(
        4 * id + i,
        body.x + c * tail - s * q,
        body.z + s * tail + c * q,
        h + plane.grade * tail + plane.bank * q,
        spec.tread,
        rolling,
        load,
        (patch?.rain ?? 1) *
          (plane.mappedDrains ? 1 : 1 - 0.65 * (patch?.drainShare ?? 0)),
        c * forward - s * side,
        s * forward + c * side,
        plane.mappedDrains,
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
    const spec = drivingSpec(car);
    this.begin(time, car.x, car.z, net.roadHeight(car, edge));
    // Emit strips on traffic ticks only. Read the film on every 120 Hz
    // physics step. Camera refreshes and quality settings cannot change it.
    if (!actors) return;
    this.mark(
      -1,
      bodyCenter(car, spec),
      spec,
      car.v + car.spin * (spec.laden?.balance?.offset ?? 0),
      this.height,
      road,
      car,
    );
    for (const [j, a] of actors.entries()) {
      if (
        !a.edge ||
        !a.v ||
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
        bus ? a.steer : a.wheel,
      );
    }
  }
  // R stores the displaced fraction. G is height relative to the player,
  // B coverage. Divide G by B after filtering so a faint wake still
  // has an accurate height, even next to an empty texel.
  write(
    data: Uint8Array,
    x: number,
    z: number,
    y: number,
    second?: Uint8Array,
  ) {
    data.fill(0);
    let count = 0;
    // Use one horizontal partition across the footprint, including its
    // unpaired fringe. Filtering cannot average deck and underpass heights
    // into an imaginary third surface at a crossing.
    let split = Infinity;
    if (second && this.other.size) {
      second.fill(0);
      const id = this.other.keys().next().value!;
      split = (this.other.get(id)!.y + this.cells.get(id)!.y) * 0.5;
    }
    // Use the original key at a stacked crossing. Traversing the wet map
    // directly also avoids materialising an iterator result for each cell.
    const pack = (p: Cell, id: number, cells: Map<number, Cell>) => {
      if (
        Math.abs(p.x - x) >= radius ||
        Math.abs(p.z - z) >= radius ||
        Math.abs(p.y - y) >= 8
      )
        return;
      const u = Math.floor((p.x - x + radius) * perMetre);
      const v = Math.floor((p.z - z + radius) * perMetre);
      const k = 4 * (v * gridSize + u);
      const n = Math.round(255 * this.deficit(p));
      let upper = p.y > split;
      if (this.other.size) {
        const peer = (cells === this.cells ? this.other : this.cells).get(id);
        if (peer) {
          // A second crossing can be at an entirely different elevation.
          // Sort each pair even where both sides fall above the first split.
          if (second) upper = p.y > peer.y;
          else if (Math.abs(peer.y - y) < Math.abs(p.y - y)) return;
        }
      }
      const out = upper ? second! : data;
      out[k] = n;
      out[k + 1] = Math.round(255 * (0.5 + (p.y - y) / 16));
      out[k + 2] = 255;
      count++;
    };
    this.cells.forEach(pack);
    if (this.other.size) this.other.forEach(pack);
    return count;
  }
}
