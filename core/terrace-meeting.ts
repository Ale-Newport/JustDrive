import type { Network, Pose } from "./network.ts";
import { frame } from "./light-frame.ts";
import {
  terraceAxis,
  terraceCentre,
  terraceEnd,
  terracePoint,
} from "./alferez-terrace.ts";

export const serviceStraight = 188667;
// Coordinates in the service street frame. The graph points north.
export const meetings = [
  { start: 102, edge: serviceStraight, name: "Encuentro hacia el norte" },
  { start: 74, edge: -serviceStraight, name: "Encuentro hacia el sur" },
];
export function meetingDriver(
  net: Network,
  start: { edge: number; t: number },
) {
  const match = meetings.find(
    (m) =>
      m.edge === start.edge &&
      Math.abs(m.start - (m.edge > 0 ? 1 - start.t : start.t) * terraceEnd) <
        0.05,
  );
  if (!match) return;
  const edge = -start.edge,
    t = 0.28;
  return {
    ...net.point(edge, t, true),
    edge,
    t,
    next: 0,
    v: 3.1,
    slot: 0,
    target: 0.81,
    braking: false,
    indicator: 0,
    wait: 0,
    done: false,
  };
}

export type PullIn = {
  stop: number;
  depart: number;
};
type Driver = Pose & {
  edge: number;
  t: number;
  v: number;
  indicator: number;
  pullIn?: PullIn;
};
const direction = (a: Driver) => -Math.sign(a.edge);
const station = (a: Driver) => (a.edge > 0 ? 1 - a.t : a.t) * terraceEnd;
const entrance = 18.5,
  exit = 19,
  waitQ = 0.63;
const spaces = [65.5, 110.5];

// Steer the rear axle with a smooth change of lateral position. The
// slope is 60 t² (1-t)³, tapering early so the outside front corner
// clears the kerb. Project the half-wheelbase along the resulting heading.
// Both curvature and heading are continuous at the halt and on re-entry.
export function pullInPose(a: Driver, base: number) {
  if (!a.pullIn) return;
  const dir = direction(a),
    s = station(a);
  const x = (s - a.pullIn.stop) * dir;
  if (x < -entrance || x > exit) return;
  const into = x <= 0;
  const length = into ? entrance : exit;
  const t = Math.max(0, Math.min(1, into ? 1 + x / length : x / length));
  const w = 1 - t;
  const f = w ** 4 * (1 + 4 * t + 10 * t * t);
  const span = waitQ - terraceCentre;
  const theta = Math.atan(
    ((into ? 1 : -1) * span * 60 * t * t * w ** 3) / length,
  );
  const p = terracePoint(
    s + (dir * (Math.cos(theta) - 1) * base) / 2,
    terraceCentre + span * (into ? 1 - f : f) + (Math.sin(theta) * base) / 2,
  );
  p.yaw += (dir === 1 ? 0 : Math.PI) + dir * theta;
  return p;
}

export function planMeeting(
  a: Driver,
  player: Pose & { v?: number },
  playerEdge: number,
  wet: boolean,
  dt: number,
) {
  const dir = direction(a);
  const s = station(a);
  const { u, q } = frame(player, terraceAxis);
  const here =
    (!playerEdge || Math.abs(playerEdge) === serviceStraight) &&
    q > -3.18 &&
    q < 1.95;
  const facing = dir * Math.cos(player.yaw - terraceAxis.yaw);
  const ahead = dir * (u - s);
  if (!a.pullIn) {
    if (!here || ahead < entrance + 6 || ahead > 94 || facing > -0.8) return;
    // The parking row has two clear lengths between bumpers. Commit
    // only before the very start of the arc, never shift from rest.
    for (const centre of spaces) {
      const stop = centre + dir * 3;
      const reach = (stop - s) * dir;
      if (reach >= entrance && reach <= 37 && reach + 6 < ahead) {
        a.pullIn = { stop, depart: 0 };
        break;
      }
    }
  }
  if (!a.pullIn) return;
  const state = a.pullIn;
  const left = (state.stop - s) * dir;
  if (left < -exit) {
    a.pullIn = undefined;
    return;
  }
  // The passing car must clear our rear before any part of the body
  // swings back out. Do not release on a timer while it is alongside.
  const held = left < 0.08 && a.v < 0.07;
  if (state.depart < 1) {
    const clear =
      ahead < -7.5 ||
      q < -5.2 ||
      q > 4 ||
      u < 0 ||
      u > terraceEnd ||
      (ahead > 23 && facing * (player.v ?? 0) > 1.5);
    if (held && clear) state.depart += dt;
    else state.depart = 0;
  }
  a.indicator = state.depart > 0 ? -dir : held || left > entrance + 9 ? 0 : dir;
  const through = wet ? 2.95 : 3.35;
  return {
    speed: Math.sqrt(through ** 2 + 3.4 * Math.max(0, left - entrance - 1)),
    gap: state.depart >= 1 ? Infinity : 3.1 + left,
    // At constant rear axle speed the graph station advances by the
    // longitudinal component of travel, not the entire arc length.
    scale: Math.abs(Math.cos(a.yaw - terraceAxis.yaw)),
  };
}
