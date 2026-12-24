import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import {
  cocoteroBars,
  cocoteroCentre as centre,
  cocoteroWalks,
} from "./cocotero.ts";
import { mimosaAxis } from "./mimosa-grid.ts";
import { join } from "./mimosa-line.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { turnPace } from "./gardenia.ts";

type Row = [number, number, number];
const knot = ([e, s, deg]: Row): Pose => ({
  x: centre.x + e,
  z: centre.z + s,
  yaw: (deg * Math.PI) / 180,
});
const exit = 33840,
  link = 79997;
const bosch = [63206, 63207, 63208, 63209, 63210, 63211, 63212];
export const cocoteroEntry = 159656;
// Cars reach these links with a guide. Do not create them halfway.
export const cocoteroInner = [cocoteroEntry, exit, link, -link, bosch[0]];

// The three turns keep a 4.95 m car inside the kerbs and off the stripes.
// Knots hold metres east and south of the island node and the heading.
const plans = {
  // Hortensia to Cocotero, through the bar on the left.
  left: {
    edges: [159656, exit],
    knots: [
      [-5.08, 1.99, -76.95],
      [-4.96, -1.68, -99.99],
      [-7.6, -6.5, -136.58],
    ],
    handles: [
      [0.315, 0.429],
      [0.228, 0.437],
      [0.321, 0.376],
      [0.22, 0.235],
    ],
    signal: -1,
  },
  // Hortensia to the western lane of Gomez Bosch.
  right: {
    edges: [159656, link, bosch[4], bosch[5], bosch[6]],
    knots: [
      [-2.73, 6.65, -3.67],
      [2.29, 8, 34.57],
      [5.05, 11.69, 72.79],
      [5.35, 16.9, 90],
    ],
    handles: [
      [0.37, 0.263],
      [0.257, 0.425],
      [0.336, 0.31],
      [0.476, 0.385],
      [0.33, 0.33],
    ],
    signal: 1,
  },
  // Gomez Bosch to Cocotero, along the north side of the island.
  turn: {
    edges: [...bosch.slice(0, 4), -link, exit],
    knots: [
      [16.2, -34, 115],
      [12.31, -22.69, 97.24],
      [10.29, -12.48, 110.07],
      [4.54, -5.61, 147.21],
      [-1.84, -3.86, 183.86],
      [-7.4, -6.35, -136.58],
    ],
    handles: [
      [0.394, 0.284],
      [0.318, 0.218],
      [0.396, 0.355],
      [0.307, 0.369],
      [0.399, 0.355],
      [0.22, 0.454],
      [0.259, 0.289],
    ],
    signal: 1,
  },
} as const;
type Turn = keyof typeof plans;
const north = (p: { z: number }) => p.z - centre.z;

function build(net: Network, kind: Turn) {
  const { edges: ids, knots, handles, signal } = plans[kind];
  const last = ids.at(-1)!;
  const line = [
    net.point(ids[0], 0, true),
    ...knots.map((k) => knot(k as unknown as Row)),
    kind === "right" ? net.point(last, 1, true) : net.point(33841, 0, true),
  ];
  const curve = path(
    line.slice(1).map((q, i) => {
      const p = line[i],
        d = distance(p, q),
        [a, b] = handles[i];
      return join(p, q, a * d, b * d);
    }),
    (s, q) => at(s, q, mimosaAxis),
  );
  const length = curve.lengthMetres;
  const position = (s: number): Pose => {
    const v = curve(s),
      lo = curve(s - 0.72),
      hi = curve(s + 0.72);
    return { ...v, yaw: Math.atan2(hi.z - lo.z, hi.x - lo.x) };
  };
  const station = (test: (p: Pose) => boolean) => {
    let s = 0;
    while (s < length && !test(curve(s))) s += 0.02;
    return s;
  };
  // Half a metre short of the bar for the longest traffic model.
  const bar = kind === "turn" ? undefined : cocoteroBars[+(kind === "right")];
  const hold = bar
    ? station((p) => frame(p, bar).u > -bar.width / 2 - 0.5 - 2.475)
    : Infinity;
  const cuts =
    kind === "left"
      ? [0, hold + 0.8]
      : kind === "right"
        ? [
            0,
            hold + 0.8,
            hold + 1.6,
            hold + 2.4,
            station((p) => north(p) > 16.9),
          ]
        : [0, ...[-36.6, -22.1, -8.4].map((s) => station((p) => north(p) > s))];
  if (kind === "turn") cuts.push(cuts[3] + 4, cuts[3] + 8);
  cuts.push(length);
  return {
    edges: ids.map((edge, j) => {
      const s = cuts[j],
        metres = cuts[j + 1] - s;
      return {
        edge: edge as number,
        length: metres,
        next: ids[j + 1] as number,
        position: (t: number) => position(s + clamp(t, 0, 1) * metres),
      };
    }),
    starts: cuts,
    hold,
    signal: signal as number,
    length,
    position,
    pace: turnPace(position, length),
  };
}
const known = new WeakMap<Network, Record<Turn, ReturnType<typeof build>>>();
const guides = (net: Network) => {
  let row = known.get(net);
  if (!row) {
    row = {
      left: build(net, "left"),
      right: build(net, "right"),
      turn: build(net, "turn"),
    };
    known.set(net, row);
  }
  return row;
};
export function cocoteroRoute(net: Network, kind: Turn) {
  const { edges, ...cocotero } = guides(net)[kind];
  return { edges, index: 0, cocotero: { kind, ...cocotero } };
}
// Keep to the lane with the straight arrow.
function through(net: Network) {
  return {
    edges: bosch.map((edge, j) => ({
      edge,
      length: net.len(edge),
      next: bosch[j + 1],
      position: (t: number) => net.point(edge, clamp(t, 0, 1), true),
    })),
    index: 0,
    ahead: true,
  };
}
type Guide = ReturnType<typeof cocoteroRoute>;
export function onCocotero(lane?: Lane): lane is Guide {
  return !!lane && "cocotero" in lane;
}
export const cocoteroTravel = (l: Guide, t: number) =>
  l.cocotero.starts[l.index] + l.edges[l.index].length * t;
export function chooseCocotero(
  net: Network,
  i: number,
  next: number,
  random: () => number,
) {
  if (i === cocoteroEntry)
    return cocoteroRoute(net, next === link ? "right" : "left");
  // The share of cars that turn is an estimate.
  if (i === bosch[0])
    return random() < 0.35 ? cocoteroRoute(net, "turn") : through(net);
}

type Actor = Pose & {
  v?: number;
  lane?: Lane;
  t?: number;
  edge?: number;
  bus?: number;
};
const exitAxis = cocoteroWalks[0].axis;
// The two exits of Hortensia part here, measured along either path.
const split = 7.5;
// Cars that stay in the eastern lane and those that leave the right-hand
// bar meet in the single lane after the crossing.
export function boschMerge(a: Actor, vehicles: Actor[]) {
  const s = north(a);
  let gap = Infinity;
  for (const v of vehicles) {
    if (!onCocotero(v.lane) || v.lane.cocotero.kind !== "right") continue;
    if (cocoteroTravel(v.lane, v.t!) < v.lane.cocotero.hold + 0.2) continue;
    const d = north(v) - s;
    // Wait at the crossing while the other car starts alongside.
    if (d > -1) gap = Math.min(gap, Math.max(d - 2.6, 9.6 - s + 3.1));
  }
  return gap;
}
export const boschStraight = (a: Actor) =>
  !onCocotero(a.lane) && a.edge! >= bosch[2] && a.edge! <= bosch[6];

export function cocoteroGap(
  net: Network,
  l: Guide,
  t: number,
  self: Pose,
  vehicles: Actor[],
) {
  const g = l.cocotero,
    s = cocoteroTravel(l, t),
    room = g.hold - s;
  let gap = Infinity;
  for (const v of vehicles) {
    if (v.lane === l) continue;
    if (Math.abs(v.x - centre.x) > 60 || Math.abs(v.z - centre.z) > 70)
      continue;
    const speed = Math.max(0, v.v ?? 0);
    if (onCocotero(v.lane)) {
      const h = v.lane.cocotero,
        other = cocoteroTravel(v.lane, v.t!);
      if (h.kind === g.kind) {
        if (other > s) gap = Math.min(gap, other - s - 3.85);
        continue;
      }
      if (h.kind !== "turn" && g.kind !== "turn") {
        // Same approach. The leader leaves the shared part at the split.
        if (other > s && other < split) gap = Math.min(gap, other - s - 3.85);
        continue;
      }
      if (h.kind === "right" || g.kind === "right") continue;
      // Both paths end at the same point of Cocotero.
      const mine = g.length - s,
        theirs = h.length - other;
      const committed = g.kind === "turn" ? other > h.hold + 0.2 : room < -0.2;
      if (committed) {
        if (theirs < mine && theirs < 13)
          gap = Math.min(gap, mine - theirs - 3.85);
      } else if (g.kind === "left" && theirs < 11 + speed * 6.2)
        gap = Math.min(gap, room + 3.1);
      continue;
    }
    if (g.kind === "right" && room < -0.2) {
      const d = north(v) - north(self);
      if (v.edge && boschStraight(v) && d > 0 && north(v) > 13)
        gap = Math.min(gap, d - 2.6);
      continue;
    }
    if (g.kind === "turn" || room < -0.2) continue;
    // Both bars give way to every driver on the street beyond them.
    const e = v.x - centre.x,
      z = north(v);
    const long = v.bus === undefined ? 0 : 4;
    if (g.kind === "right") {
      const lane = e > 2.2 && e < 9.9 + Math.max(0, -z) * 0.36;
      const south = Math.cos(angle(v.yaw - Math.PI / 2)) > 0.5;
      const inside = z > 4 - long && z < 14.5 + long && e > 2.9;
      if (lane && (inside || (south && z <= 4 && z > -2 - long - speed * 6.2)))
        gap = Math.min(gap, room + 3.1);
      continue;
    }
    // Traffic without a guide that stays on Gomez Bosch does not matter
    // here. A person driving might still turn until the last moment.
    if (v.lane || (v.edge && boschStraight(v))) continue;
    const { u, q } = frame(v, exitAxis);
    const leaving = u > -9 && u < 7 + long && Math.abs(q) < 2.6;
    const channel = e > -7.5 && e < 5.4 && z > -7 && z < -2.1;
    const course = guides(net).turn;
    let coming = false;
    if (speed > 0.35 && z < -3 && e > 0)
      for (let k = Math.max(0, course.length - 17 - speed * 6.2); ; k += 1.5) {
        if (k > course.length - 11 || coming) break;
        const p = course.position(k);
        coming = distance(p, v) < 1.6 && Math.cos(angle(v.yaw - p.yaw)) > 0.6;
      }
    if (leaving || channel || coming) gap = Math.min(gap, room + 3.1);
  }
  return gap;
}
