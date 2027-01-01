import type { Lane } from "./ring-lanes.ts";
import { exits } from "./exits.ts";
import { approachFrom, transferBend, scheduledBend } from "./transfer-bends.ts";
import { Loops } from "./loops.ts";
import { departures, type Departure } from "./district-demand.ts";
import { cruise } from "./manners.ts";
import { angle, type Network, type Point, type Pose } from "./network.ts";

// Load circuits before their car can be seen, and forget them later.
const loadRange = 950,
  dropRange = 1300;
// Share of the stored circuits for each traffic setting.
const share = [0, 0.3, 0.6, 1];

type Track = {
  slot: number;
  delay: number;
  edges: number[];
  // Seconds from the start of the circuit to the start of each link.
  at: Float64Array;
  period: number;
  target: number;
  // Position in the timetable at time zero.
  phase: number;
  preview?: {
    car: Ghost;
    place: ReturnType<Network["laneSampler"]>;
    x: number;
    z: number;
    reach: number;
  };
};
export type Ghost = Pose & {
  slot: number;
  edge: number;
  t: number;
  v: number;
  leg: number;
};
export type Driver = {
  slot?: number;
  edge: number;
  t: number;
  // Position in the circuit. Cars without a circuit have none.
  leg?: number;
  detour?: number[];
};
const unit = (n: number) =>
  ((Math.imul(n + 1, 2654435761) ^ (n * 40503)) >>> 0) / 4294967296;

function placeTransfer(net: Network, edges: number[], car: Ghost) {
  if (!transferBend(car.edge)) return car;
  const p = scheduledBend(net, edges, car.leg, car.t);
  if (p) {
    car.x = p.x;
    car.z = p.z;
    car.yaw = p.yaw;
  }
  return car;
}

// All the simulated cars of the island. Far from the player each one follows
// the timetable of its circuit. The traffic model takes over nearby.
export class Fleet {
  size: number;
  private tracks = new Map<number, Track>();
  // Delay or advance of the cars that have already been simulated.
  private shift = new Map<number, number>();
  private net: Network;
  private loops: Loops;
  // Seconds of traffic before this drive. It changes who is where.
  private epoch: number;
  private extra = new Map<number, Departure>();
  constructor(
    net: Network,
    loops: Loops,
    density: number,
    epoch = 0,
    private departureHour?: number,
  ) {
    this.epoch = epoch;
    this.net = net;
    this.loops = loops;
    const part = share[density] ?? 1;
    this.size = Math.round(loops.count * part);
    this.extra = departures(loops.count, part, departureHour, epoch);
  }
  // Share of the stored circuits in use, from 0 to 1.
  fill(part: number) {
    this.size = Math.round(this.loops.count * Math.max(0, Math.min(1, part)));
    this.extra = departures(
      this.loops.count,
      Math.max(0, Math.min(1, part)),
      this.departureHour,
      this.epoch,
    );
    for (const id of this.tracks.keys())
      if (!this.includes(id)) this.tracks.delete(id);
  }
  includes(id: number) {
    return id < this.size || this.extra.has(id);
  }
  private track(id: number, run?: Departure) {
    const { net } = this,
      edges = this.loops.edges(run?.route ?? id),
      at = new Float64Array(edges.length),
      target = 0.72 + 0.26 * unit(id * 3 + 1);
    let s = 0;
    edges.forEach((i, k) => {
      at[k] = s;
      const next = edges[(k + 1) % edges.length];
      const bend = Math.abs(angle(net.segment(next).yaw - net.segment(i).yaw));
      s +=
        net.len(i) / (net.way(i)[9] ? 5 : cruise(net, i) * target) +
        (bend > 0.5 ? 1.6 : 0);
    });
    let phase = unit(id) * s + this.epoch;
    if (run) {
      const k = edges.indexOf(run.edge);
      if (k < 0) return;
      phase = at[k] + 0.5 * ((at[k + 1] ?? s) - at[k]) - run.eta;
    }
    return {
      slot: id,
      delay: this.shift.get(id) ?? 0,
      edges,
      at,
      period: s,
      target,
      phase,
    };
  }
  // A circuit outside the wider radius cannot enter the load circle
  // until the driver travels at least the padding. Keep the candidate
  // ids in the original order, including at the circular boundary.
  private candidates: number[] = [];
  private centre?: Point;
  private scanned = 0;
  near(p: Point, active: Set<number>) {
    const padding = 160;
    if (
      !this.centre ||
      this.scanned !== this.size ||
      Math.hypot(this.centre.x - p.x, this.centre.z - p.z) >= padding
    ) {
      this.centre = { x: p.x, z: p.z };
      this.scanned = this.size;
      this.candidates.length = 0;
      for (let id = 0; id < this.size; id++)
        if (this.loops.within(id, p.x, p.z, loadRange + padding + 0.001))
          this.candidates.push(id);
    }
    // Old tracks outside the search disc may still be active. Revisit
    // them until the traffic model hands them back, even after a jump.
    for (const id of this.tracks.keys())
      if (
        id < this.size &&
        !active.has(id) &&
        this.loops.away(id, p.x, p.z) > dropRange
      )
        this.tracks.delete(id);
    for (const id of this.candidates)
      if (!this.tracks.has(id) && this.loops.within(id, p.x, p.z, loadRange))
        this.tracks.set(id, this.track(id)!);
    for (const run of this.extra.values()) {
      const { slot, route } = run;
      if (this.tracks.has(slot)) {
        if (!active.has(slot) && this.loops.away(route, p.x, p.z) > dropRange)
          this.tracks.delete(slot);
      } else if (this.loops.within(route, p.x, p.z, loadRange)) {
        const track = this.track(slot, run);
        if (track) this.tracks.set(slot, track);
      }
    }
  }
  ids() {
    return this.tracks.keys();
  }
  target(id: number) {
    return this.tracks.get(id)!.target;
  }
  // Only the renderer may borrow the preview until the next frame. Cars
  // handed to the simulation and callers keeping a snapshot own their pose.
  pose(id: number, time: number, borrow = false): Ghost {
    return this.locate(this.tracks.get(id)!, time, borrow)!;
  }
  // The same lookup serves the preview and the one-second transfer to
  // physical traffic. Never let a borrowed pose escape into simulation.
  nearby(
    id: number,
    time: number,
    centre: Point,
    radius: number,
    borrow: boolean,
  ) {
    return this.locate(this.tracks.get(id)!, time, borrow, centre, radius);
  }
  // Iterate the loaded records directly in insertion order. The caller
  // chooses whether the camera may borrow this frame's mutable poses.
  inView(
    centre: Point,
    time: number,
    radius: number,
    active: ReadonlySet<number>,
    out: Ghost[],
    borrow: boolean,
  ) {
    for (const track of this.tracks.values()) {
      if (active.has(track.slot)) continue;
      const p = this.locate(track, time, borrow, centre, radius);
      if (!p) continue;
      const x = p.x - centre.x,
        z = p.z - centre.z;
      if (
        Math.abs(x) < radius &&
        Math.abs(z) < radius &&
        Math.hypot(x, z) < radius
      )
        out.push(p);
    }
  }
  private locate(
    track: Track,
    time: number,
    borrow: boolean,
    centre?: Point,
    radius = 0,
  ): Ghost | undefined {
    const { slot: id, edges, at, period, phase, target } = track;
    let s = (phase + time + track.delay) % period;
    if (s < 0) s += period;
    let lo = track.preview?.car.leg ?? 0,
      hi = lo + 1;
    if (s < at[lo] || s >= (at[hi] ?? period)) {
      lo = 0;
      hi = edges.length;
    }
    while (hi > lo + 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid] > s) hi = mid;
      else lo = mid;
    }
    const t = (s - at[lo]) / ((at[lo + 1] ?? period) - at[lo]),
      edge = edges[lo];
    if (borrow || centre) {
      if (!track.preview || track.preview.car.edge !== edge) {
        const axis = this.net.segment(edge);
        // Reject remote links before evaluating surveyed bends. The box
        // extends 160 m (one full map tile) beyond both ends for junctions,
        // ramps and lane shifts. Always use the fitted lane near the limit.
        track.preview = {
          x: (axis.a.x + axis.b.x) * 0.5,
          z: (axis.a.z + axis.b.z) * 0.5,
          reach:
            160 +
            0.5 *
              Math.max(
                Math.abs(axis.b.x - axis.a.x),
                Math.abs(axis.b.z - axis.a.z),
              ),
          place: this.net.laneSampler(edge, axis),
          car: {
            x: 0,
            z: 0,
            yaw: 0,
            slot: id,
            edge,
            t,
            v: cruise(this.net, edge) * target,
            leg: lo,
          },
        };
      }
      const { car, place, x, z, reach } = track.preview;
      if (
        centre &&
        (Math.abs(x - centre.x) > radius + reach ||
          Math.abs(z - centre.z) > radius + reach)
      )
        return;
      const out = borrow ? car : { ...car };
      out.t = t;
      out.leg = lo;
      place(t, out);
      return placeTransfer(this.net, edges, out);
    }
    const out = {
      ...this.net.point(edge, t, true),
      slot: id,
      edge,
      t,
      v: cruise(this.net, edge) * target,
      leg: lo,
    };
    return placeTransfer(this.net, edges, out);
  }
  // Move a car along its timetable, in seconds.
  delay(id: number, seconds: number) {
    this.setDelay(id, (this.shift.get(id) ?? 0) + seconds);
  }
  private setDelay(id: number, value: number) {
    this.shift.set(id, value);
    const track = this.tracks.get(id);
    if (track) track.delay = value;
  }
  // Return a simulated car to the timetable at the place where it is.
  release(a: Driver, time: number) {
    const id = a.slot!,
      { at, period, phase, edges } = this.tracks.get(id)!,
      leg = a.leg!;
    const t = a.edge === edges[leg] ? a.t : 0;
    const s = at[leg] + t * ((at[leg + 1] ?? period) - at[leg]);
    this.setDelay(id, s - phase - time);
  }
  private ahead(a: Driver, edge: number, legs: number) {
    const { edges } = this.tracks.get(a.slot!)!;
    for (let k = 0; k <= legs && k < edges.length; k++) {
      const leg = (a.leg! + k) % edges.length;
      if (edges[leg] === edge) return leg;
    }
  }
  // The guided junctions offer several exits. Accept those that return to
  // the circuit.
  fits(a: Driver, edge: number) {
    return this.ahead(a, edge, 60) !== undefined;
  }
  next(a: Driver) {
    const { edges } = this.tracks.get(a.slot!)!;
    const leg = this.ahead(a, a.edge, 60);
    if (leg !== undefined) {
      a.leg = leg;
      a.detour = undefined;
      return edges[(leg + 1) % edges.length];
    }
    // A local rule sent the car another way. Find the way back.
    let k = a.detour?.indexOf(a.edge) ?? -1;
    if (k < 0) {
      a.detour = this.rejoin(a);
      k = 0;
    }
    return a.detour?.[k + 1] ?? 0;
  }
  approach(g: Ghost) {
    if (!transferBend(g.edge)) return;
    const { edges } = this.tracks.get(g.slot)!;
    return approachFrom(
      g.edge,
      edges[(g.leg + edges.length - 1) % edges.length],
    );
  }
  // Links from the current one onwards.
  upcoming(a: Driver, count = 11) {
    if (a.leg === undefined) return [a.edge];
    const { edges } = this.tracks.get(a.slot!)!,
      leg = this.ahead(a, a.edge, 60);
    if (leg === undefined)
      return a.detour?.slice(Math.max(0, a.detour.indexOf(a.edge))) ?? [a.edge];
    return Array.from(
      { length: count },
      (_, k) => edges[(leg + k) % edges.length],
    );
  }
  private rejoin(a: Driver) {
    const { edges } = this.tracks.get(a.slot!)!,
      goals = new Map<number, number>();
    for (let k = 120; k >= 1; k--) {
      const leg = (a.leg! + k) % edges.length;
      goals.set(edges[leg], leg);
    }
    const prior = new Map([[a.edge, 0]]),
      queue = [a.edge];
    for (let n = 0; n < queue.length && n < 4000; n++)
      for (const j of exits(this.net, queue[n])) {
        if (prior.has(j)) continue;
        prior.set(j, queue[n]);
        if (!goals.has(j)) {
          queue.push(j);
          continue;
        }
        const path = [j];
        while (prior.get(path[0])) path.unshift(prior.get(path[0])!);
        a.leg = goals.get(j)!;
        return path;
      }
  }
  // Try the draws of a guided junction until one follows the circuit.
  choose<T extends Lane>(
    a: Driver,
    pick: (random: () => number) => T | undefined,
  ) {
    let lane: T | undefined;
    for (let n = 0; n < 20; n++) {
      const first = (n * 0.381966 + 0.05) % 1;
      let k = 0;
      lane = pick(() => (first + 0.618034 * k++) % 1);
      if (!lane || this.fits(a, lane.edges.at(-1)!.edge)) break;
    }
    return lane;
  }
}
