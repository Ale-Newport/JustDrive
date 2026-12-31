import type { Lane } from "./ring-lanes.ts";
import { exits } from "./exits.ts";
import { Loops } from "./loops.ts";
import { cruise } from "./manners.ts";
import { angle, type Network, type Point, type Pose } from "./network.ts";

// Load circuits before their car can be seen, and forget them later.
const loadRange = 950,
  dropRange = 1300;
// Share of the stored circuits for each traffic setting.
const share = [0, 0.3, 0.6, 1];

type Track = {
  edges: number[];
  // Seconds from the start of the circuit to the start of each link.
  at: Float64Array;
  period: number;
  target: number;
  // Position in the timetable at time zero.
  phase: number;
  preview?: { car: Ghost; place: ReturnType<Network["laneSampler"]> };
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
  constructor(net: Network, loops: Loops, density: number, epoch = 0) {
    this.epoch = epoch;
    this.net = net;
    this.loops = loops;
    this.size = Math.round(loops.count * (share[density] ?? 1));
  }
  // Share of the stored circuits in use, from 0 to 1.
  fill(part: number) {
    this.size = Math.round(this.loops.count * Math.max(0, Math.min(1, part)));
    for (const id of this.tracks.keys())
      if (id >= this.size) this.tracks.delete(id);
  }
  private track(id: number) {
    const { net } = this,
      edges = this.loops.edges(id),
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
    return { edges, at, period: s, target, phase: unit(id) * s + this.epoch };
  }
  // Keep the circuits around the player in memory.
  near(p: Point, active: Set<number>) {
    for (let id = 0; id < this.size; id++) {
      const away = this.loops.away(id, p.x, p.z);
      if (this.tracks.has(id)) {
        if (away > dropRange && !active.has(id)) this.tracks.delete(id);
      } else if (away < loadRange) this.tracks.set(id, this.track(id));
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
    const track = this.tracks.get(id)!;
    const { edges, at, period, phase, target } = track;
    let s = (phase + time + (this.shift.get(id) ?? 0)) % period;
    if (s < 0) s += period;
    let lo = 0,
      hi = edges.length;
    while (hi > lo + 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid] > s) hi = mid;
      else lo = mid;
    }
    const t = (s - at[lo]) / ((at[lo + 1] ?? period) - at[lo]),
      edge = edges[lo];
    if (borrow) {
      if (!track.preview || track.preview.car.edge !== edge) {
        track.preview = {
          place: this.net.laneSampler(edge),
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
      const { car, place } = track.preview;
      car.t = t;
      car.leg = lo;
      place(t, car);
      return car;
    }
    return {
      ...this.net.point(edge, t, true),
      slot: id,
      edge,
      t,
      v: cruise(this.net, edge) * target,
      leg: lo,
    };
  }
  // Move a car along its timetable, in seconds.
  delay(id: number, seconds: number) {
    this.shift.set(id, (this.shift.get(id) ?? 0) + seconds);
  }
  // Return a simulated car to the timetable at the place where it is.
  release(a: Driver, time: number) {
    const id = a.slot!,
      { at, period, phase, edges } = this.tracks.get(id)!,
      leg = a.leg!;
    const t = a.edge === edges[leg] ? a.t : 0;
    const s = at[leg] + t * ((at[leg + 1] ?? period) - at[leg]);
    this.shift.set(id, s - phase - time);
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
