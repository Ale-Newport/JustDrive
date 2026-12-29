import { westLine, eastLine } from "./donante.ts";
import { path, type Lane } from "./ring-lanes.ts";
import type { Pose, Point } from "./network.ts";
import { pilarPoint, pilarLocal, yieldBars, type Pair } from "./pilar.ts";

type Arm = "S" | "W" | "E";
type Turn = "SW" | "SE" | "WE" | "WS" | "EW" | "ES";
type Parts = Pair[][];
const inbound: Record<Arm, number[]> = {
  S: [56609],
  W: [224667, 224668],
  E: [-76363, -76362, -76361],
};
const starts: Record<number, Turn[]> = {
  56609: ["SW", "SE"],
  224667: ["WE", "WS"],
  [-76363]: ["EW", "ES"],
};
export const pilarEntry = (e: number) => !!starts[e];
export const pilarTurns = Object.values(starts).flat();
const south: Pair = [-1.42, 19.86],
  back: Pair = [-5.31, 18.96];
const west: Pair = [-19.64, -6.8],
  returnWest: Pair = [-19.09, -11.08];
const east: Pair = [31.25, 13.947],
  returnEast: Pair = [29.397, 16.458];
const arms: Record<Arm, Parts> = {
  S: [[south, [-0.54, 16.52], [0.79, 13.34], [1.68, 10.36]]],
  W: [[west, [-15.46, -5.84], [-12.52, -3.45], [-9.51, -0.82]]],
  E: [[east, [23.83, 8.48], [17.71, 3.54], [9.78, -1.79]]],
};
const outbound: Record<Arm, Parts> = {
  S: [[[-5.74, 10.5], [-5.63, 13.73], [-4.69, 16.42], back]],
  W: [[[-8.3, -8.07], [-11.47, -9.41], [-15.69, -10.65], returnWest]],
  E: [[[10.9, 3.98], [16.36, 6.42], [22.24, 11.2], returnEast]],
};
// Keep both the short right turns and longer left turns off the painted
// disc. Common control directions on the adjoining arcs avoid a yaw step.
const middle: Record<Turn, Parts> = {
  SW: [
    [
      [1.68, 10.36],
      [2.65, 7.11],
      [5.53, 4.52],
      [5.53, 0.61],
    ],
    [
      [5.53, 0.61],
      [5.53, -2.36],
      [3.3, -4.88],
      [0.26, -5.45],
    ],
    [
      [0.26, -5.45],
      [-3.04, -6.07],
      [-5.22, -6.77],
      [-8.3, -8.07],
    ],
  ],
  SE: [
    [
      [1.68, 10.36],
      [3.22, 5.19],
      [5.82, 1.71],
      [10.9, 3.98],
    ],
  ],
  WE: [
    [
      [-9.51, -0.82],
      [-6.85, 1.5],
      [-5.36, 3.99],
      [-2.32, 5.26],
    ],
    [
      [-2.32, 5.26],
      [1.27, 6.76],
      [6.58, 2.05],
      [10.9, 3.98],
    ],
  ],
  WS: [
    [
      [-9.51, -0.82],
      [-6.55, 1.76],
      [-5.9, 5.76],
      [-5.74, 10.5],
    ],
  ],
  EW: [
    [
      [9.78, -1.79],
      [2.81, -6.47],
      [-1.52, -5.2],
      [-8.3, -8.07],
    ],
  ],
  ES: [
    [
      [9.78, -1.79],
      [6.05, -4.3],
      [2.8, -5.6],
      [-0.37, -5.52],
    ],
    [
      [-0.37, -5.52],
      [-3.58, -5.44],
      [-5.8, -2.89],
      [-5.81, 0.08],
    ],
    [
      [-5.81, 0.08],
      [-5.82, 4.57],
      [-5.89, 6.1],
      [-5.74, 10.5],
    ],
  ],
};

export type PilarRoute = Lane & {
  pilar: Turn;
  hold: number;
  release: number;
  length: number;
  position: (s: number) => Pose;
  offsets: number[];
};
const routes = new Map<Turn, PilarRoute>();
export function pilarRoute(turn: Turn): PilarRoute {
  const cached = routes.get(turn);
  if (cached) return { ...cached };
  const from = turn[0] as Arm,
    to = turn[1] as Arm;
  const curve = path(
    [...arms[from], ...middle[turn], ...outbound[to]],
    pilarPoint,
  );
  const length = curve.lengthMetres;
  const position = (s: number) => {
    const v = Math.min(length, Math.max(0, s));
    const a = curve(v - 0.11),
      b = curve(v + 0.11);
    return { ...curve(s), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  const origin = inbound[from],
    dest = inbound[to].map((e) => -e).reverse();
  const edges = [...origin, ...dest];
  const [a, b] = yieldBars[["S", "W", "E"].indexOf(from)];
  const bar = pilarPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  let hold = 0,
    best = Infinity;
  for (let s = 0; s < length * 0.79; s += 0.04) {
    const p = curve(s),
      d = Math.hypot(p.x - bar.x, p.z - bar.z);
    if (d < best) {
      best = d;
      hold = s;
    }
  }
  const lead: Record<Arm, number[]> = { S: [], W: [8.62], E: [22.46, 27.15] };
  const tail: Record<Arm, number[]> = { S: [], W: [8.1], E: [26.9, 22.58] };
  const before = lead[from],
    after = tail[to].map((s) => length - s);
  const split = Math.max(
    hold + 2.7,
    ((before.at(-1) ?? 0) + (after[0] ?? length)) / 2,
  );
  const offsets = [0, ...before, split, ...after, length];
  const plan = {
    pilar: turn,
    index: 0,
    position,
    hold,
    length,
    release: length - (to === "S" ? 8 : to === "E" ? 23 : 9),
    offsets,
    edges: edges.map((edge, j) => {
      const begin = offsets[j],
        len = offsets[j + 1] - begin;
      return {
        edge,
        next: edges[j + 1],
        length: len,
        position: (t: number) => position(begin + t * len),
      };
    }),
  };
  routes.set(turn, plan);
  return { ...plan };
}
export function pilarLane(edge: number, next: number, random: () => number) {
  if (edge === 56609) return pilarRoute(next === 76361 ? "SE" : "SW");
  const opts = starts[edge];
  if (opts) return pilarRoute(opts[Number(random() >= 0.5)]);
}
// The last two graph nodes before each long aisle are degree two.
// Round them about their bisectors without moving the routing nodes.
// The steering envelope is an estimate, not a survey of wheel tracks.
const bendRadius = 5.6;

function elbow(a: Pair, p: Pair, b: Pair, radius = bendRadius) {
  const turnIn = Math.atan2(p[1] - a[1], p[0] - a[0]);
  const turnOut = Math.atan2(b[1] - p[1], b[0] - p[0]);
  const d = turnOut - turnIn;
  const half = Math.atan2(Math.sin(d), Math.cos(d)) / 2;
  const cut = radius * Math.abs(Math.tan(half));
  const handle = (4 / 3) * radius * Math.abs(Math.tan(half / 4));
  const along = ([x, z]: Pair, yaw: number, metres: number): Pair => [
    x + Math.cos(yaw) * metres,
    z + Math.sin(yaw) * metres,
  ];
  const start = along(p, turnIn, -cut),
    end = along(p, turnOut, cut);
  const mid = turnIn + half;
  const split = along(
    p,
    mid + Math.PI / 2,
    Math.sign(half) * radius * (1 / Math.cos(half) - 1),
  );
  return {
    entry: [
      start,
      along(start, turnIn, handle),
      along(split, mid, -handle),
      split,
    ],
    exit: [split, along(split, mid, handle), along(end, turnOut, -handle), end],
  };
}
function straight(a: Pair, b: Pair): Pair[] {
  const at = (t: number): Pair => [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]),
  ];
  return [a, at(1 / 3), at(2 / 3), b];
}
function aisleGuide(a: Pair, b: Pair, c: Pair, d: Pair) {
  const first = elbow(a, b, c),
    last = elbow(b, c, d);
  const reverse = [...last.exit].reverse();
  return {
    before: [straight(a, first.entry[0]), first.entry],
    link: [first.exit, straight(first.exit[3], last.entry[0]), last.entry],
    start: last.exit,
    reverse,
    raw: [straight(d, last.exit[3]), reverse],
  };
}
const diegoAisle = aisleGuide(...westLine);
const guillermoAisle = aisleGuide(...eastLine);

// Distance to the paired bends from either direction. Keep the lower
// speed until the rear axle clears the tangent point. d is measured in
// the direction of travel, also on the guide back from Diego.
export function aislePace(i: number, d: number, travel: number, wet: boolean) {
  const edge = Math.abs(i);
  const short = edge === 56628 || edge === 188708;
  const long = edge === 56630 || edge === 188710;
  const lead = short ? (i > 0 ? d : travel) : long ? (i > 0 ? travel : d) : 0;
  const clear = Math.max(0, lead - (short ? 2.5 : 5.7));
  const cruise = (wet ? 18 : 20) / 3.6;
  return Math.min(
    cruise,
    Math.sqrt(bendRadius * (wet ? 1.05 : 1.4) + 3.1 * clear),
  );
}

// The right turn from the west aisle finishes on the shared initial
// straight of both south entries, before their common yield marking.
export const aisleJoin = 4.8;
const access = new Map<number, Lane>();
// An arriving car at the one-way STOP turns north. The second throat
// serves the parking aisle. AI uses the near-side turns to avoid cutting
// through the centre line while a driver can choose either legal branch.
export function pilarAccess(i: number, next: number) {
  const known = access.get(i);
  if (i === 56608 && next !== -188712) return;
  if (known) return { ...known };
  let curve: Parts, edges: number[], cuts: number[];
  if (i === 56631) {
    // Continue the tangent arc begun in the aisle. A 5.23 m radius
    // eases the 164-degree turn before merging into the near lane.
    curve = [
      [
        [31.951, 27.744],
        [31.932, 25.763],
        [33.033, 23.941],
        [34.796, 23.038],
      ],
      [
        [34.796, 23.038],
        [36.558, 22.135],
        [38.679, 22.304],
        [40.275, 23.476],
      ],
      [
        [40.275, 23.476],
        [44.81, 26.8],
        [47.62, 29.81],
        [52.02, 33.04],
      ],
      [
        [52.02, 33.04],
        [69.05, 45.55],
        [82.2, 55.2],
        [105.7, 72.46],
      ],
    ];
    edges = [56631, 56632, 76364];
    cuts = [0, 5.98, 11.6];
  } else if (i === 56669) {
    curve = [
      [
        [4.52, 45.7],
        [3.23, 44.02],
        [1.68, 43.57],
        [-1.11, 41.73],
      ],
      [
        [-1.11, 41.73],
        [-5.43, 38.88],
        [-6.03, 37.41],
        [-4.71, 32.72],
      ],
      [[-4.71, 32.72], [-3.63, 28.87], [-2.63, 24.52], south],
    ];
    edges = [56669, 56670, 56608];
    cuts = [0, 9.1, 14.01];
  } else if (i === 56608) {
    curve = [
      [
        [-6.17, 38.26],
        [-4.84, 33.85],
        [-4.47, 30.47],
        [-3.03, 26.83],
      ],
      [
        [-3.03, 26.83],
        [-1.45, 22.86],
        [0.17, 20.87],
        [4.29, 20.77],
      ],
      [
        [4.29, 20.77],
        [7.95, 20.68],
        [11.77, 20.06],
        [13.52, 22.34],
      ],
      [[13.52, 22.34], [30.18, 44.06], [48.9, 68.05], diegoAisle.reverse[0]],
      diegoAisle.reverse,
    ];
    edges = [56608, -188712, -188711, -188710];
    cuts = [0, 17.6, 21.32, 27.82];
  } else if (i === 188711) {
    curve = [
      [
        [13.05, 22.3064],
        [12.24, 21.8268],
        [11.315, 21.55],
        [10.23, 21.55],
      ],
      [
        [10.23, 21.55],
        [8.36, 21.55],
        [6.61, 21.8444],
        [4.6852, 21.8444],
      ],
      [
        [4.6852, 21.8444],
        [3.0861, 21.8444],
        [1.5859, 21.0703],
        [0.6592, 19.7671],
      ],
      [
        [0.6592, 19.7671],
        [-0.2675, 18.4638],
        [-0.506, 16.7926],
        [0.0192, 15.2821],
      ],
    ];
    edges = [188711, 188712];
    cuts = [0, 8.51];
  } else return;
  const motion = path(curve, pilarPoint);
  cuts.push(motion.lengthMetres);
  const lane = {
    index: 0,
    edges: edges.map((edge, j) => {
      const length = cuts[j + 1] - cuts[j];
      return {
        edge,
        next: edges[j + 1] ?? (i === 56669 || i === 188711 ? 56609 : 0),
        length,
        position: (t: number) => motion(cuts[j] + length * t),
      };
    }),
  };
  access.set(i, lane);
  return { ...lane };
}
type Arrival = Pose & { v?: number };
export function donanteConflict(a: Arrival, others: Arrival[]) {
  for (const b of others) {
    if (b === a) continue;
    const [x, z] = pilarLocal(b);
    if (z < 31 || z > 38 + Math.max(14, 6 + 4.3 * (b.v ?? 0))) continue;
    const q = x + 8.05 + (z - 38) * 0.282;
    if (q > -0.26 && q < 3.86 && Math.sin(b.yaw) < -0.68) return true;
  }
  return false;
}

// Join the previous surveyed crossing to the inbound and outbound guides.
const approach: Record<number, Parts> = {
  56607: [
    [
      [-13.85, 61.61],
      [-11.16, 53.01],
      [-8.54, 45.21],
      [-6.17, 38.26],
    ],
  ],
  188708: diegoAisle.before,
  188709: diegoAisle.link,
  [-188710]: diegoAisle.raw,
  188710: [
    diegoAisle.start,
    straight(diegoAisle.start[3], [15.18, 24.28]),
    [
      [15.18, 24.28],
      [14.555, 23.4685],
      [13.86, 22.786],
      [13.05, 22.3064],
    ],
  ],
  56628: guillermoAisle.before,
  56629: guillermoAisle.link,
  [-56630]: guillermoAisle.raw,
  56630: [
    guillermoAisle.start,
    [guillermoAisle.start[3], [55.19, 58.41], [47.68, 48.81], [42.41, 42.01]],
    [
      [42.41, 42.01],
      [38.64, 37.14],
      [35.65, 34.28],
      [33.033, 30.877],
    ],
    [
      [33.033, 30.877],
      [32.342, 29.978],
      [31.963, 28.878],
      [31.951, 27.744],
    ],
  ],

  56608: [[[-6.17, 38.26], [-4.48, 33.29], [-3.41, 27.39], south]],
  [-56608]: [[back, [-6.97, 25.79], [-8, 30.77], [-9.68, 37.4]]],
  [-56607]: [
    [
      [-9.68, 37.4],
      [-11.77, 45.64],
      [-14.16, 52.26],
      [-16.909, 60.991],
    ],
  ],
  224666: [[[-24.765, -8.34], [-22.8, -8.32], [-21.08, -7.13], west]],
  [-224666]: [
    [returnWest, [-20.86, -11.31], [-22.95, -11.45], [-24.765, -11.46]],
  ],
};
const shoulders = new Map<number, ReturnType<typeof path>>();
const defaults: Record<number, Turn> = {
  56609: "SW",
  [-56609]: "ES",
  224667: "WE",
  224668: "WE",
  [-224668]: "SW",
  [-224667]: "SW",
  [-76363]: "ES",
  [-76362]: "ES",
  [-76361]: "ES",
  76361: "WE",
  76362: "WE",
  76363: "WE",
};
export function pilarPose(edge: number, t: number): Pose | undefined {
  if (edge === 188711 || edge === 188712)
    return pilarAccess(188711, 188712)!.edges[edge === 188711 ? 0 : 1].position(
      t,
    );
  if (edge === 56631 || edge === 56632)
    return pilarAccess(56631, 56632)!.edges[edge === 56631 ? 0 : 1].position(t);
  if (edge === 56669 || edge === 56670)
    return pilarAccess(56669, 56670)!.edges[edge === 56669 ? 0 : 1].position(t);
  if (
    edge === -188709 ||
    edge === -188708 ||
    edge === -56629 ||
    edge === -56628
  ) {
    const p = pilarPose(-edge, 1 - t)!;
    return { ...p, yaw: Math.atan2(-Math.sin(p.yaw), -Math.cos(p.yaw)) };
  }
  const parts = approach[edge];
  if (parts) {
    let lane = shoulders.get(edge);
    if (!lane) shoulders.set(edge, (lane = path(parts, pilarPoint)));
    return lane(t * lane.lengthMetres);
  }
  const route = defaults[edge];
  if (route)
    return pilarRoute(route)
      .edges.find((a) => a.edge === edge)!
      .position(t);
}

export const inPilar = (p: Point) =>
  Math.hypot(p.x - 46365.48, p.z - 10128.6) < 35;
type Driver = Pose & { lane?: Lane; t: number };
export const onPilar = (l?: Lane): l is PilarRoute => !!l && "pilar" in l;
const station = (a: Driver, l: PilarRoute) =>
  l.offsets[l.index] + a.t * l.edges[l.index].length;
const range = (p: Point) => Math.hypot(...pilarLocal(p));
export function pilarSignal(a: Driver, l: PilarRoute) {
  const s = station(a, l),
    direct = ["SE", "WS", "EW"].includes(l.pilar);
  // Approach with the right indicator only for the first exit.
  const lead = direct ? l.hold - 10 : l.release - 8;
  return Number(s > lead && s < l.release + 2.6);
}
// Test the destination lane before granting entry. On the tight SE arc
// a waiting car is initially beside the tangent, outside normal following
// sight. Leave one car length beyond the end of the conflict zone.
function exitOccupied(
  lane: PilarRoute,
  a: Driver,
  player: Pose,
  agents: Pose[],
  buses: Pose[],
) {
  const exit = lane.position(lane.release + 3.7);
  const c = Math.cos(exit.yaw),
    s = Math.sin(exit.yaw);
  const blocks = (other: Pose) => {
    if (
      other === a ||
      Math.abs(other.x - exit.x) > 6 ||
      Math.abs(other.z - exit.z) > 6 ||
      Math.cos(other.yaw - exit.yaw) < 0.52
    )
      return false;
    const dx = other.x - exit.x,
      dz = other.z - exit.z;
    return Math.abs(dx * c + dz * s) < 5.4 && Math.abs(dz * c - dx * s) < 2.06;
  };
  return blocks(player) || agents.some(blocks) || buses.some(blocks);
}

// One short conflict zone shared by three approaches. Hold relative to
// the measured yield markings even on multi-edge legs.
export class PilarPriority {
  private owner?: Driver;
  update(agents: Driver[], player: Pose, buses: Pose[]) {
    const owner = this.owner;
    if (
      owner &&
      agents.includes(owner) &&
      onPilar(owner.lane) &&
      station(owner, owner.lane) < owner.lane.release + 2.55
    )
      return;
    this.owner = undefined;
    if (range(player) < 9.55 || buses.some((b) => range(b) < 18)) return;
    let nearest = 7;
    for (const a of agents) {
      const lane = a.lane;
      if (!onPilar(lane)) continue;
      const gap = lane.hold - station(a, lane);
      if (
        gap > -1 &&
        gap < nearest &&
        !exitOccupied(lane, a, player, agents, buses)
      ) {
        this.owner = a;
        nearest = gap;
      }
    }
  }
  // The tangent of the south-to-east arc briefly points at the eastern
  // queue. Its first car is held on the far side of the painted separator.
  // Limit this exception to the holder and the incoming guided lane.
  passesQueue(a: Driver, b: Driver) {
    return (
      this.owner === a &&
      onPilar(a.lane) &&
      onPilar(b.lane) &&
      a.lane.pilar === "SE" &&
      a.lane.edges[a.lane.index].edge === 76362 &&
      b.lane.pilar[0] === "E" &&
      station(b, b.lane) <= b.lane.hold - 3
    );
  }

  gap(a: Driver) {
    const l = a.lane;
    if (!onPilar(l)) return;
    const d = l.hold - station(a, l);
    return this.owner === a || d < -1 ? Infinity : d - 3.54 + 3.1;
  }
}
