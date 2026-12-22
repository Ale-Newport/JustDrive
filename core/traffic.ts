import { passageSpeed } from "./calming.ts";
import { ringLane, type Lane } from "./ring-lanes.ts";
import { ringWay, inJunction } from "./lazaro.ts";
import { approachLane, onStripes } from "./roundabout.ts";
import { ParkCrossing } from "./crossing.ts";
import { hoyaAxis } from "./parking.ts";
import { overlapsLevel } from "./contact.ts";
import {
  Network,
  type Pose,
  type Control,
  distance,
  angle,
  clamp,
  rng,
  width,
} from "./network.ts";
function stage(time: number, yaw: number) {
  return (time + (Math.abs(Math.sin(yaw)) > 0.707 ? 29 : 0)) % 58;
}
export const phase = (time: number, yaw: number) => {
  const n = stage(time, yaw);
  return n < 24 ? "green" : n < 27 ? "amber" : "red";
};
export type Participant = Pose & {
  edge?: number;
  braking?: boolean;
  indicator?: number;
  v?: number;
};
type Agent = Participant & {
  lane?: Lane;
  edge: number;
  next: number;
  indicator: number;
  braking: boolean;
  t: number;
  v: number;
  wait: number;
  target: number;
  done: boolean;
};
export function applies(net: Network, i: number) {
  const c = net.controls.get(net.to(i));
  if ((c?.[4] === "forward" && i < 0) || (c?.[4] === "backward" && i > 0))
    return;
  return c;
}
export function controlled(c: Control | undefined) {
  return (
    c?.[2] === "traffic_signals" ||
    (c?.[2] === "crossing" && c[6] === "traffic_signals")
  );
}
function signalAxis(net: Network, i: number) {
  const node = net.to(i);
  // One reference orientation per pedestrian crossing, even on a bend.
  const ref =
    (net.controls.get(node)?.[2] === "crossing" && net.head[node]) || i;
  return net.segment(ref).yaw;
}
export function signalPhase(net: Network, i: number, time: number) {
  return phase(time, signalAxis(net, i));
}
function passage(net: Network, i: number, time: number) {
  const id = net.to(i);
  if (!controlled(net.controls.get(id))) return pedestrian(time, id);
  const t = stage(time, signalAxis(net, i));
  const duration = Math.min(21, (width(net.way(i)) + 3) / 1.35);
  const start = 29 + (id % 4);
  return t >= start && t < start + duration ? (t - start) / duration : null;
}
// Remaining path along the circulating carriageway. Close on a curve
// does not necessarily mean travelling towards this particular entry.
export function approachingEntry(
  net: Network,
  ring: number,
  other: Pose,
  edge: number,
) {
  if (!edge || !net.way(edge)[9]) return false;
  const merge = net.from(ring),
    speed = Math.max(0, Number("v" in other ? other.v : 5));
  const horizon = Math.min(34, 5.5 + speed * 2.7);
  if (distance(other, net.node(merge)) > horizon + 4) return false;
  let along = net.len(edge) * (1 - net.project(other, edge).t);
  for (let j = 0; j < 40 && along < horizon; j++) {
    if (net.to(edge) === merge) return true;
    const next = net.choices(edge).find((i) => net.way(i)[9]);
    if (!next || next === ring) break;
    along += net.len(next);
    edge = next;
  }
  return false;
}
export class Traffic {
  agents: Agent[] = [];
  crossing?: ParkCrossing;
  random: () => number;
  net: Network;
  density: number;
  constructor(net: Network, density: number, seed: number) {
    this.net = net;
    this.density = density;
    this.random = rng(seed);
    const axis = hoyaAxis(net);
    if (axis) this.crossing = new ParkCrossing(axis.origin);
  }
  populate(p: Pose) {
    const net = this.net;
    this.agents = this.agents.filter((a) => distance(a, p) < 240);
    if (this.agents.length >= this.density * 5) return;
    const edges = [...net.near(p.x, p.z, 150)].filter(
      (i) => net.len(i) > 14 && net.way(i)[3] !== 8,
    );
    for (
      let n = 0;
      n < 40 && this.agents.length < this.density * 5 && edges.length;
      n++
    ) {
      let i = edges[Math.floor(this.random() * edges.length)];
      if (!net.way(i)[4] && this.random() < 0.5) i = -i;
      const t = 0.2 + 0.6 * this.random(),
        pos = approachLane(net, i, t);
      if (
        inJunction(net.way(i)[0], pos, 36) ||
        distance(p, pos) < (this.agents.length ? 45 : 24) ||
        distance(p, pos) > 176 ||
        (this.crossing && distance(pos, this.crossing.at) < 15) ||
        this.agents.some((a) => distance(pos, a) < 14)
      )
        continue;
      this.agents.push({
        ...pos,
        edge: i,
        next: 0,
        indicator: 0,
        braking: false,
        t,
        v: 2,
        wait: 0,
        target: 0.68 + 0.26 * this.random(),
        done: false,
      });
    }
  }
  tick(dt: number, time: number, player: Pose, playerEdge = 0) {
    const net = this.net;
    if (this.density || this.crossing?.attempt)
      this.crossing?.tick(time, player, this.agents);
    for (const a of this.agents) {
      const i = a.edge,
        r = net.way(i),
        d = (a.lane?.edges[a.lane.index].length ?? net.len(i)) * (1 - a.t),
        control = applies(net, i),
        options = net.choices(i);
      if (a.lane) a.next = a.lane.edges[a.lane.index].next ?? 0;
      if (!a.next && options.length)
        a.next = options[Math.floor(this.random() * options.length)];
      const turn = a.next
        ? angle(net.segment(a.next).yaw - net.segment(i).yaw)
        : 0;
      const entering = !!(a.next && !r[9] && net.way(a.next)[9]);
      if (entering && !a.lane && net.way(a.next)[0] === ringWay)
        a.lane = ringLane(net, i, a.next, this.random);
      a.indicator = r[9]
        ? Number(!!a.next && !net.way(a.next)[9] && d < Math.max(14, a.v * 3))
        : !entering &&
            d < Math.max(14, a.v * 3) &&
            Math.abs(turn) > 0.43 &&
            options.length > 1
          ? Math.sign(turn)
          : 0;
      let target =
        Math.min(23, (r[7] || (r[3] <= 2 ? 70 : 30)) / 3.6) * a.target;
      if (
        net.devices.edges.has(Math.abs(i)) ||
        net.devices.edges.has(Math.abs(a.next))
      )
        target = Math.min(target, passageSpeed(net, i, a.next, d));
      if (options.length > 1 || r[9] || entering)
        target = Math.min(target, 5.5);
      if (a.lane) {
        target = Math.min(target, 4.35);
        const segment = a.lane.edges[a.lane.index];
        const radius =
          1.6 /
          Math.max(
            0.01,
            Math.abs(
              angle(segment.position(a.t + 1.6 / segment.length).yaw - a.yaw),
            ),
          );
        target = Math.min(target, Math.sqrt(Math.max(4.5, 2.4 * radius)));
      }
      let gap = options.length ? Infinity : d;
      if (this.crossing?.requested) {
        gap = Math.min(gap, this.crossing.gap(a));
        if (
          d < 19 &&
          a.next &&
          Math.abs(turn) > 0.85 &&
          distance(net.node(net.to(i)), this.crossing.at) < 6
        )
          gap = Math.min(gap, d - 1);
      }
      // Short approach segments can be much shorter than the stopping distance.
      // Anticipate the next stop before passing its upstream junction.
      if (a.next && d < 70) {
        const ahead = applies(net, a.next),
          distance = d + net.len(a.next);
        const crossing = ahead?.[2] === "crossing";
        const phase = controlled(ahead)
          ? signalPhase(net, a.next, time)
          : undefined;
        if (
          ahead?.[2] === "stop" ||
          phase === "red" ||
          (phase === "amber" && distance > 4.8 + (a.v * a.v) / 8) ||
          (crossing && passage(net, a.next, time) !== null)
        )
          // A very short STOP approach must still be entered for the dwell
          // timer on that edge to run. Limit entry to a walking pace.
          gap = Math.min(
            gap,
            ahead?.[2] === "stop"
              ? Math.max(3.3 + d, distance - 0.83)
              : distance - (crossing ? 1.96 : 0.83),
          );
        if (Math.abs(turn) > 0.45)
          target = Math.min(
            target,
            Math.sqrt(
              Math.max(8, 14 / Math.abs(turn)) + 4 * Math.max(0, d - 3),
            ),
          );
      }
      const kind = control?.[2],
        signal = controlled(control);
      const light = signal ? signalPhase(net, i, time) : undefined;
      if (
        light === "red" ||
        (light === "amber" && d > 4.8 + (a.v * a.v) / 8) ||
        (kind === "stop" && !a.done) ||
        (kind === "crossing" && passage(net, i, time) !== null)
      ) {
        gap = Math.min(gap, d + (kind === "crossing" ? -1.96 : -0.83));
        if (kind === "stop" && d < 5.2 && a.v < 0.4) {
          a.wait += dt;
          if (a.wait > 1.5) a.done = true;
        }
      }
      for (const b of [player, ...this.agents]) {
        if (
          b === a ||
          !overlapsLevel(
            net,
            a,
            i,
            b,
            "edge" in b ? (b.edge as number) : playerEdge,
          )
        )
          continue;
        const dx = b.x - a.x,
          dz = b.z - a.z,
          along = dx * Math.cos(a.yaw) + dz * Math.sin(a.yaw),
          across = dz * Math.cos(a.yaw) - dx * Math.sin(a.yaw);
        if (along > 0 && Math.abs(across) < 1.86)
          gap = Math.min(gap, along - 2.4);
        if (
          entering &&
          // Once a nose has crossed the merge line, stopping in the
          // circulating lane can block both drivers indefinitely. Continue
          // checking the leader, but finish the committed manoeuvre.
          (!a.lane || d > 4.5) &&
          d < 26 &&
          approachingEntry(
            net,
            a.next,
            b,
            "edge" in b ? (b.edge as number) : playerEdge,
          )
        ) {
          gap = Math.min(
            gap,
            d - (net.way(a.next)[0] === ringWay ? 3.7 : 1.55),
          );
        }
        if (
          !r[9] &&
          !entering &&
          d < 14 &&
          (kind === "give_way" || options.length > 1) &&
          distance(b, net.node(net.to(i))) < 7 &&
          distance(b, a) > 4
        )
          gap = Math.min(gap, d);
      }
      target = Math.min(target, Math.sqrt(Math.max(0, 5 * (gap - 3.1))));
      a.braking = target < a.v - 0.04 || (target < 0.2 && gap < 3.3);
      a.v += clamp(target - a.v, -5 * dt, 1.9 * dt);
      const length = a.lane?.edges[a.lane.index].length ?? net.len(i);
      a.t += (a.v * dt) / length;
      if (a.t >= 1) {
        if (!options.length) {
          a.v = 0;
          a.t = 1;
          continue;
        }
        const overrun = (a.t - 1) * length;
        if (a.lane && ++a.lane.index === a.lane.edges.length)
          a.lane = undefined;
        a.edge = a.next;
        a.next = 0;
        a.t = Math.min(
          0.99,
          overrun / (a.lane?.edges[a.lane.index].length ?? net.len(a.edge)),
        );
        a.wait = 0;
        a.done = false;
      }
      const next =
        a.lane?.edges[a.lane.index].position(a.t) ??
        approachLane(net, a.edge, a.t);
      const k = clamp(dt * 10, 0, 1);
      a.x += (next.x - a.x) * k;
      a.z += (next.z - a.z) * k;
      a.yaw += angle(next.yaw - a.yaw) * k;
    }
  }
}
export function pedestrian(t: number, id: number) {
  if (id % 4 !== 0) return null;
  const u = (t + id * 13) % 31;
  return u < 10 ? u / 10 : null;
}
export function walker(net: Network, i: number, t: number) {
  const u = passage(net, i, t);
  if (u === null) return;
  const platform = net.devices.nodes.get(net.to(i));
  const a = platform ?? net.point(i, 1),
    k =
      (u - 0.5) * ((platform ? platform.halfWidth * 2 : width(net.way(i))) + 3);
  return (
    onStripes(a, net.way(i)[0], u) ?? {
      x: a.x - Math.sin(a.yaw) * k,
      z: a.z + Math.cos(a.yaw) * k,
      yaw: a.yaw + Math.PI / 2,
    }
  );
}
