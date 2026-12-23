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
export const retreats = [
  { start: 90.5, edge: serviceStraight, name: "Retirada hacia el norte" },
  { start: 85.5, edge: -serviceStraight, name: "Retirada hacia el sur" },
];
export function meetingDriver(
  net: Network,
  start: { edge: number; t: number },
) {
  const match = [...meetings, ...retreats].find(
    (m) =>
      m.edge === start.edge &&
      Math.abs(m.start - (m.edge > 0 ? 1 - start.t : start.t) * terraceEnd) <
        0.05,
  );
  if (!match) return;
  const edge = -start.edge,
    t = retreats.includes(match) ? 70 / terraceEnd : 0.28;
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
  retreat?: { ready: number; parked: boolean };
};
type Driver = Pose & {
  edge: number;
  t: number;
  v: number;
  indicator: number;
  reversing?: boolean;
  pullIn?: PullIn;
};
const direction = (a: Driver) => -Math.sign(a.edge);
const station = (a: Driver) => (a.edge > 0 ? 1 - a.t : a.t) * terraceEnd;
const entrance = 18.5,
  exit = 19,
  waitQ = 0.63;
const spaces = [65.5, 110.5];
const backLength = 14.5;

// Steer the rear axle with a smooth change of lateral position. The
// slope is 60 t² (1-t)³, tapering early so the outside front corner
// clears the kerb. Project the half-wheelbase along the resulting heading.
// Both curvature and heading are continuous at the halt and on re-entry.
export function pullInPose(a: Driver, base: number) {
  if (!a.pullIn) return;
  const dir = direction(a),
    s = station(a);
  const x = (s - a.pullIn.stop) * dir;
  const back = !!a.pullIn.retreat;
  if (back ? x > backLength : x < -entrance || x > exit) return;
  const into = !back && x <= 0;
  const length = back ? backLength : into ? entrance : exit;
  const t = Math.max(0, Math.min(1, into ? 1 + x / length : x / length));
  const w = 1 - t;
  // Reverse in and drive out on the same curve. A shorter quintic
  // would sweep the front over the opposite kerb. Bias the steering
  // towards the bay, ending with zero curvature on the straight.
  const f = back
    ? w ** 3 * (1 + 3 * t - 10 * t ** 3 + 16 * t ** 4)
    : w ** 4 * (1 + 4 * t + 10 * t * t);
  const slope = back
    ? w * w * t * (-12 - 30 * t + 124 * t * t - 112 * t ** 3)
    : (into ? 1 : -1) * 60 * t * t * w ** 3;
  const span = waitQ - terraceCentre;
  const theta = Math.atan((span * slope) / length);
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
  others: readonly Pose[] = [],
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
  // Only change direction after a complete stop on the straight.
  // A forward plan may still be pending before its turn-in point.
  if (
    here &&
    facing < -0.91 &&
    ahead > 4 &&
    ahead < 8 &&
    Math.abs(q - terraceCentre) < 0.95 &&
    a.v === 0 &&
    Math.abs(player.v ?? 0) < 0.25 &&
    (!a.pullIn || (!a.pullIn.retreat && (a.pullIn.stop - s) * dir > entrance))
  ) {
    const stop = s - dir * backLength;
    if (spaces.some((c) => (stop - c) * dir >= -10 && (stop - c) * dir <= 6))
      a.pullIn = { stop, depart: 0, retreat: { ready: 0, parked: false } };
  }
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
  const back = state.retreat;
  const scale = Math.abs(Math.cos(a.yaw - terraceAxis.yaw));
  if (back && !back.parked) {
    if (
      left <= -backLength + 0.001 &&
      a.v === 0 &&
      (ahead > 10.5 || !here || facing > -0.8)
    ) {
      // The player has yielded before reverse motion started.
      a.pullIn = undefined;
      a.reversing = false;
      a.indicator = 0;
      return;
    }
    if (left >= -0.015 && a.v === 0) {
      back.parked = true;
      a.reversing = false;
    } else {
      // Reserve the entire swept strip, including both overhangs.
      // Reject a new incursion even after motion has begun. Never
      // restart until the strip has been clear for another second.
      const obstructs = (p: Pose) => {
        if (p === a) return false;
        const pos = frame(p, terraceAxis);
        const d = (pos.u - s) * dir;
        return pos.q > -5 && pos.q < 3.8 && d <= 3.4 && d > left - 6.5;
      };
      if (obstructs(player) || others.some(obstructs)) back.ready = 0;
      else back.ready += dt;
      a.reversing = back.ready >= 0.5 || a.v < 0;
      a.indicator = dir;
      return {
        speed: 0,
        gap: 0,
        scale,
        reverse: back.ready >= 1.5 ? Math.max(0, -left) : 0,
      };
    }
  }
  if (left < -(back ? backLength : exit)) {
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
    speed: back
      ? wet
        ? 2.1
        : 2.4
      : Math.sqrt(through ** 2 + 3.4 * Math.max(0, left - entrance - 1)),
    gap: state.depart >= 1 ? Infinity : back ? 0 : 3.1 + left,
    // At constant rear axle speed the graph station advances by the
    // longitudinal component of travel, not the entire arc length.
    scale,
  };
}
