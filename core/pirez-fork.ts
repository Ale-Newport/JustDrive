import {
  mouthAxis,
  mouthRoot,
  mouthNose,
  mouthWestStart,
  mouthCuts,
  islandWest,
  centreOffset,
} from "./mouth-frame.ts";
import survey from "./pirez-fork.json";
import { at, frame } from "./light-frame.ts";
import { albahaca, curbSegments, type Rim } from "./pirez.ts";
import { riseEnd, riseLane, riseRims } from "./pirez-rise.ts";
import { palmEnd, palmRims, palmLane } from "./palm-crossing.ts";
import { ease, interpolate, blend } from "./profile.ts";
import type { Mark } from "./markings.ts";
import type { Parked } from "./parking.ts";
import type { Point, Pose } from "./network.ts";

export { survey as forkSurvey };
export const forkSite = mouthAxis,
  forkArm = { ...survey.branch, yaw: Math.atan2(35.3, 13.6) };
const [ma, old, prior] = survey.flights;
export const forkLength = Math.hypot(33.8, 3.9);
export const spurLength = Math.hypot(35.3, 13.6);
export const forkStart = palmEnd - forkLength,
  forkEnd = 34;
export const forkPoint = (u: number, q: number) => at(u, q, forkSite);
const forkFrame = (p: Point) => frame(p, forkSite);
export const spurPoint = (t: number, q: number) => at(t, q, forkArm);
const south = { ...forkSite, yaw: Math.atan2(41.5, -4.8) };
const southDrift = Math.tan(south.yaw - forkSite.yaw);
type UV = [number, number];
const xy = (p: Point): UV => {
  const { u, q } = frame(p, albahaca);
  return [u, q];
};
export function nearFork(p: Point) {
  return p.z > 10806 && p.z < 10896 && p.x > 46035 && p.x < 46069;
}

// Surveyed edge samples are jagged at the pixel scale. Smooth separately
// from the parking strip so that neither gutter wanders into a wheel path.
const edgeSample = (u: number) => {
  const samples = old.east.filter(
    ([z, q]) => q !== null && Math.abs(z! - u) <= 2,
  );
  return samples.reduce((x, k) => x + k[1]!, 0) / samples.length;
};
const eastern = [
  [forkStart, -4.81, 0],
  ...[-18, -9, 0, 9, 18, 24].map((u) => [u, edgeSample(u), 0.02]),
  [forkEnd, -3.12 + southDrift * forkEnd, southDrift],
];
const western = [
  [-17.89, 12.89, -0.39],
  [-14, 11.67, -0.39],
  [-8, 9.33, -0.37],
  [-2, 7.44, -0.23],
  [2, 6.78, -0.056],
  [25, 5.91, -0.038],
  [mouthNose, mouthWestStart, -0.038],
];
export const eastEdge = (s: number) =>
  s >= mouthRoot ? islandWest(s) : interpolate(eastern, s);
export const westEdge = (s: number) => interpolate(western, s);
const main = [
  [
    [forkStart, -2.83, 0],
    [-13, -2.91, 0.014],
    [0, -2.55, 0.037],
    [15, -1.96, 0.028],
    [forkEnd, -1.56 + southDrift * forkEnd, southDrift],
  ],
  [
    [forkStart, 2.83, 0],
    [-12, 2.91, -0.009],
    [0, 2.76, -0.019],
    [14, 2.36, -0.033],
    [24, 2.06, -0.035],
    [forkEnd, 1.56 + southDrift * forkEnd, southDrift],
  ],
];
function pose(u: number, q: number, slope: number, dir: number) {
  const p = forkPoint(u, q);
  p.yaw += Math.atan(slope) + (dir < 0 ? Math.PI : 0);
  return p;
}
const southLength = Math.hypot(41.5, -4.8);
// Meet the next lane at its own heading, including the small shift
// of the offset point where the two road axes change direction.
const southJoin = [-1, 1].map((dir) => {
  const begin = forkPoint(forkEnd, 1.56 * dir + southDrift * forkEnd);
  const end = at(0, 1.56 * dir, {
    x: 46050.3,
    z: 10873.1,
    yaw: Math.atan2(25.1, -2.5),
  });
  return {
    x: [
      [forkEnd, begin.x, Math.cos(south.yaw)],
      [southLength, end.x, Math.cos(end.yaw)],
    ],
    z: [
      [forkEnd, begin.z, Math.sin(south.yaw)],
      [southLength, end.z, Math.sin(end.yaw)],
    ],
  };
});
export function forkLane(u: number, dir: number): Pose {
  if (u < forkStart) return palmLane(u + forkLength, dir);
  if (u >= forkEnd) {
    const { x, z } = southJoin[dir < 0 ? 0 : 1];
    const slope = (a: number[][]) =>
      interpolate(a, u + 0.0001) - interpolate(a, u - 0.0001);
    return {
      x: interpolate(x, u),
      z: interpolate(z, u),
      yaw: Math.atan2(slope(z), slope(x)) + (dir < 0 ? Math.PI : 0),
    };
  }
  const knots = main[dir < 0 ? 0 : 1];
  const q = (x: number) => interpolate(knots, x);
  return pose(u, q(u), (q(u + 0.0001) - q(u - 0.0001)) / 0.0002, dir);
}

const spurCurves = [-1, 1].map((dir) => {
  const start = forkFrame(spurPoint(riseEnd, dir * 1.56));
  const delta = forkArm.yaw - forkSite.yaw;
  const end = main[dir < 0 ? 0 : 1][2];
  // The map node lies in the centre of the painted strip. The physical
  // paths join at the appropriate lane instead of passing over the node.
  const u = [
    [riseEnd, start.u, Math.cos(delta)],
    [spurLength, 0, 1],
  ];
  const q = [
    [start.u, start.q, Math.tan(delta)],
    dir > 0 ? [-10.3, 8.05, -0.52] : [-10.3, 3.32, -0.64],
    [0, end[1], end[2]],
  ];

  return { u, q };
});
export function spurLane(t: number, dir: number): Pose {
  if (t <= riseEnd) return riseLane(96.3 + t, dir);
  if (t >= spurLength) return forkLane(t - spurLength, dir);
  const curve = spurCurves[dir < 0 ? 0 : 1],
    u = interpolate(curve.u, t);
  const q = (x: number) => interpolate(curve.q, x);
  return pose(u, q(u), (q(u + 0.0001) - q(u - 0.0001)) / 0.0002, dir);
}
export function forkPose(edge: number, t: number) {
  const d = Math.sign(edge),
    s = d > 0 ? t : 1 - t;
  switch (Math.abs(edge)) {
    case 56417:
      return forkLane((s - 1) * forkLength, d);
    case 56418:
      return forkLane(s * Math.hypot(41.5, 4.8), d);
    case 56663:
      return spurLane(s * spurLength, d);
  }
}
export function forkPavement(way: number, p: Point) {
  if ((way !== 158895468 && way !== 158805039) || !nearFork(p)) return false;
  const { u, q } = forkFrame(p);
  if (
    u < forkStart ||
    u > mouthNose ||
    q < eastEdge(u) - 0.12 ||
    q > westEdge(u) + 0.12
  )
    return false;
  if (u >= tip || q <= 4.75) return true;
  if (frame(p, forkArm).u < riseEnd) return false;
  // The garden is above the road surface and has its own kerbs.
  let inside = false;
  for (let i = 0, j = forkIsland.length - 1; i < forkIsland.length; j = i++) {
    const a = forkIsland[j],
      b = forkIsland[i];
    if (
      a.z > p.z !== b.z > p.z &&
      p.x < a.x + ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z)
    )
      inside = !inside;
  }
  return !inside;
}

// Slabs meet the oblique cut on the Germán Pirez arm and the square
// cut on Alférez exactly. The last two sections share the same vertex.
const tip = -17.46,
  nose = 5.61;
function rim(u: number, q: number, side: number, depth: number): Rim {
  return {
    station: u,
    depth,
    height: 0.144,
    branch: false,
    dark: false,
    edge: xy(forkPoint(u, q)),
    back: xy(forkPoint(u, q + side * depth)),
  };
}
const points = (a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => blend(a, b, (i + 1) / n));
const join = [...points(tip, mouthRoot, 85), ...mouthCuts.slice(1)];
const lower = riseRims[1].at(-1)!,
  upper = palmRims[0].at(-1)!;
const lo = forkFrame(at(...lower.edge, albahaca));
export const forkDepth = (u: number) =>
  2.1 + 0.31 * ease(u, -21, -14) * ease(u, 24, 12);
const eastRim = (u: number) => rim(u, eastEdge(u), -1, forkDepth(u));
const westRim = (u: number) =>
  rim(u, westEdge(u), 1, 2.1 - 0.48 * ease(u, -18, -12) * ease(u, 20, 6));
const east = [upper, ...points(forkStart, tip, 13).map(eastRim)];
const west = [lower, ...points(lo.u, tip, 9).map(westRim)];
const capA = palmRims[1].at(-1)!,
  capB = riseRims[0].at(-1)!;
function hook(a: Rim, sign: number, n: number) {
  const begin = forkFrame(at(...a.edge, albahaca));
  const dx = nose - begin.q,
    dz = tip - begin.u;
  return [
    a,
    ...points(0, 1, n).map((t) => {
      const q = begin.q + dx * t,
        u = begin.u + dz * (t + 0.44 * t * t * (1 - t));
      const k = ease(t, 0, 0.92),
        depth = blend(a.depth, 0.86, k);
      const inward = sign * depth * (1 - k);
      return {
        ...rim(u, q, sign, depth),
        station: u,
        back: xy(forkPoint(u - k * depth, q + inward)),
      };
    }),
  ];
}
const lipA = hook(capA, 1, 13),
  lipB = hook(capB, -1, 9);
const full = [join.map(eastRim), join.map(westRim)];
export const forkGrid = [
  [east, lipA],
  [lipB, west],
  [
    [east.at(-1)!, ...full[0]],
    [west.at(-1)!, ...full[1]],
  ],
];
export const forkRims = [
  [...east, ...full[0].filter((r) => r.station <= mouthRoot + 0.00001)],
  [...west, ...full[1]],
  lipA,
  lipB,
];
export const forkSegments = curbSegments(forkRims);
const forkIsland = [...lipA, ...lipB.slice(0, -1).reverse()].map((r) =>
  at(...r.edge, albahaca),
);
export const forkCars: Parked[] = [6.65, 20.56].map((s, i) => ({
  ...pose(s, westEdge(s) - 1.05, -0.038, 1),
  index: i ? 3 : 1,
}));

export const forkMarks: Mark[] = [],
  forkGrates: Mark[] = [];
function line(a: Point, b: Point, width = 0.15, marks = forkMarks) {
  marks.push({ a: xy(a), b: xy(b), width });
}
function mainLine(u: number, q: number, v: number, r: number, width = 0.15) {
  line(forkPoint(u, q), forkPoint(v, r), width);
}
const separator = (x: number, dir: number) =>
  dir > 0 ? 1.31 - 0.032 * (x + 22) : -1.43 + 0.036 * (x + 22);
for (const d of [-1, 1]) {
  const border = (t: number) => separator(t, d);
  mainLine(forkStart, border(forkStart), 11.35, border(11.35), 0.184);
  mainLine(11.35, border(11.35), 25.37, 0.237, 0.166);
}
mainLine(25.37, 0.237, 33.96, centreOffset(33.96), 0.145);
for (const [i, p] of ma.hatch.entries()) {
  const [u, m, w] = p.fit ?? old.hatch[i].fit!;
  const lo = Math.max(separator(u, -1), (forkStart + 0.19 - u) / m);
  const hi = separator(u, 1);
  mainLine(u + m * lo, lo, u + m * hi, hi, w);
}
// The tip beyond the last diagonal is solid in 2018 and 2021.
for (let j = 0; j < 5; j++) {
  const u = 11.36 + j * 2.35,
    v = u + 2.35;
  mainLine(
    u,
    (separator(11.35, 1) + separator(11.35, -1)) * 0.5 + 0.027 * j,
    v,
    0.03 * (j + 1),
    0.681 - 0.105 * j,
  );
}
for (const [i, dash] of ma.parking.entries()) {
  const [s, w] = dash ?? old.parking[i] ?? prior.parking[i]!;
  const a = s - w / 2,
    b = s + w / 2;
  mainLine(a, 4.78 - 0.04 * a, b, 4.78 - 0.04 * b, 0.156);
}
const bar = (old.stop as (number[] | null)[]).filter(
  (r): r is number[] => r !== null,
);
export const forkStop = bar.reduce((a, b) => a + b[0], 0) / bar.length;
export const stopWidth = bar.reduce((a, b) => a + b[1], 0) / bar.length;
line(spurPoint(forkStop, 1.17), spurPoint(forkStop, 3.92), stopWidth);
line(spurPoint(16.02, 0.58), spurPoint(25.56, 1.15), 0.133);
export const forkLetters = [
  "20 00 02 22 24 04",
  "00 20 10 14",
  "00 20 24 04 00",
  "04 00 20 22 02",
];
for (const [i, letter] of forkLetters.entries()) {
  const path = letter
    .split(" ")
    .map((p) =>
      spurPoint(
        old.lettering[0] + (2 - Number(p[1])) * 0.31,
        2.55 + (Number(p[0]) - 1 + (i - 1.5) * 3.1) * 0.201,
      ),
    );
  for (let k = 1; k < path.length; k++) line(path[k - 1], path[k], 0.124);
}
// The shaft at station 3 and the full-width section at station 5
// give each arrow its own centre, cant and width. The left spur and
// the taper between sampled sections are drawn with short strokes.
function arrow(origin: Pose, samples: typeof old.spur_arrow, dir: number) {
  const centre = (i: number) => {
    const [u, a, b] = samples[i]!;
    return { u, q: (a + b) / 2, width: b - a };
  };
  const shaft = centre(3),
    head = centre(5),
    end = centre(8);
  const slope = (end.q - shaft.q) / (end.u - shaft.u);
  const base = at(shaft.u, shaft.q, origin);
  base.yaw += Math.atan(slope) + (dir < 0 ? Math.PI : 0);
  const start = (samples[0]![0] - shaft.u) * dir - 0.18;
  const notch = (samples[1]![0] - shaft.u) * dir;
  const shoulder = (head.u - shaft.u) * dir - 0.14;
  const tip = (end.u - shaft.u) * dir + 0.36;
  const width = head.width / 2;
  const l = (u: number, q: number, v: number, r: number, w: number) =>
    line(at(u, q, base), at(v, r, base), w);
  l(start, 0, shoulder, 0, shaft.width);
  for (const d of [-1, 1]) {
    l(shoulder, d * width * 0.7, tip, 0, 0.165);
    l(shoulder, -0.02, shoulder, d * width * 0.9, 0.16);
    l(shoulder, 0.072 * d, tip - 0.59, 0.015 * d, 0.22);
  }
  const branch = samples[1]!;
  const left = dir > 0 ? branch[1] : branch[2];
  const offset = (left - shaft.q) * dir - notch * slope + 0.16;
  l(notch - 0.57, 0, notch + 0.27, offset, 0.32);
  l(notch + 0.22, -0.06, notch - 0.23, offset, 0.29);
  l(notch - 0.57, offset * 0.74, notch + 0.86, offset * 0.82, 0.36);
}
arrow(forkArm, old.spur_arrow, 1);
arrow(forkSite, old.main_arrow, -1);
for (const x of [-14, -1, 16, 24]) {
  for (const sign of [-1, 1]) {
    const edge = sign < 0 ? eastEdge : westEdge;
    const g = (t: number) => forkPoint(t, edge(t) - sign * 0.235);
    line(g(x - 0.39), g(x + 0.39), 0.34, forkGrates);
  }
}

// Preserve the main longitudinal formation at the fork. The first
// surface was pulled toward both the steep bank and the service lane.
// Sample outside this correction so lookup never recurses into itself.
const formations = new WeakMap<object, ReturnType<typeof sections>>();
function sections(key: object, ground: (x: number, z: number) => number) {
  const strip = (q: number) => {
    const values = Array.from({ length: 56 }, (_, i) => {
      const a = forkPoint(2 * i - 48, q);
      return ground.call(key, a.x, a.z);
    });
    const samples = values
      .slice(2, -2)
      .map(
        (_, i) =>
          (values[i] +
            4 * values[i + 1] +
            6 * values[i + 2] +
            4 * values[i + 3] +
            values[i + 4]) /
          16,
      );
    const line =
      q === 0
        ? samples.map(
            (v, i) =>
              (2 * v + (samples[i - 1] ?? v) + (samples[i + 1] ?? v)) / 4,
          )
        : samples;
    return line
      .slice(1, -1)
      .map((v, i) => [2 * i - 42, v, (line[i + 2] - line[i]) / 4]);
  };
  return {
    centre: strip(0),
    parking: strip(-6),
    branch: strip(8.15),
    inner: strip(7.15),
    outer: strip(9.15),
  };
}
export function forkHeight(
  key: object,
  x: number,
  z: number,
  h: number,
  ground: (x: number, z: number) => number,
) {
  const { u, q } = forkFrame({ x, z });
  if (u <= -42 || u >= 52.95 || q < -16.3 || q > 13) return h;
  const merge = ease(u, -26, -16);
  const shoulder = blend(5.08, 6.6, merge);
  const w =
    (1 - ease(q, 4.27, 5.72) * ease(u, -25, -33)) *
    ease(q, shoulder + 3.1, shoulder) *
    blend(ease(-q, 7.23, 4.78), ease(-q, 16.23, 13.38), ease(u, 18, 30)) *
    ease(u, -42, -32) *
    ease(u, 52.95, 37);
  if (!w) return h;
  let p = formations.get(key);
  if (!p) {
    p = sections(key, ground);
    formations.set(key, p);
  }
  const top = interpolate(p.centre, u);
  // Start turning the crossfall before the road meets the bare DTM.
  // Limit peak diagonal loading at the bottom of the parking bays.
  const base =
    top - (0.013 + 0.011 * ease(u, 39, 47) * ease(Math.abs(q), 5, 2.4)) * q;
  // Run the two crossfalls into one another before the steep eastern
  // gutter of La Feria. Match both the height and slope at the ends.
  if (u > 33 && q < 0) {
    const strip = p.parking;
    const target = interpolate(
      [
        [33, interpolate(p.centre, 33) + 0.078, 0.098],
        [53, interpolate(strip, 53), 0.099],
      ],
      u,
    );
    const shape = base + (target - top - 0.078) * (-q / 6);
    return blend(
      blend(h, base, w),
      shape,
      ease(-q, 2.08, 5.63) *
        ease(-q, 11, 7) *
        ease(u, 36, 44) *
        ease(u, 52.95, 48),
    );
  }
  const impact = ease(u, -3, -12);
  if (q <= 3.56 || !impact) return blend(h, base, w);
  const low = interpolate(p.branch, u);
  const grade = (interpolate(p.outer, u) - interpolate(p.inner, u)) / 2;
  const level = interpolate(
    [
      [3.56, top - 0.013 * 3.56, -0.013],
      [8.15, low, grade],
    ],
    q,
  );
  return blend(h, blend(base, level, impact), w);
}

// A centreline-only search would relabel the southbound through lane as
// Germán Pirez every time the two axes come within five metres. Compare
// distances to the two driven curves. Keep the centreline offset for the HUD.
export function forkMatch(
  p: Point & { yaw?: number },
  edge: number,
  previous: number,
) {
  const e = Math.abs(edge);
  if (e !== 56417 && e !== 56418 && e !== 56663) return;
  const s = forkFrame(p).u;
  let best = Infinity,
    position = 0;
  for (const dir of [-1, 1]) {
    let t = 0,
      site: Pose;
    if (e === 56663) {
      const u = spurCurves[dir < 0 ? 0 : 1].u;
      t = Math.max(0, Math.min(spurLength, frame(p, forkArm).u));
      if (s >= u[0][1]) {
        for (let j = 0; j < 3; j++)
          t = Math.min(
            spurLength,
            Math.max(riseEnd, t + s - interpolate(u, t)),
          );
      }
      site = spurLane(t, dir);
      t /= spurLength;
    } else {
      const end = e === 56417 ? 0 : Math.hypot(41.5, 4.8);
      const start = e === 56417 ? -forkLength : 0;
      const u = Math.max(start, Math.min(end, s));
      t = (u - start) / (end - start);
      site = forkLane(u, dir);
    }
    const turn = p.yaw === undefined ? 0 : Math.sin(p.yaw - site.yaw) ** 2;
    const d = Math.hypot(site.x - p.x, site.z - p.z) + 1.4 * turn;
    if (d < best) {
      best = d;
      position = t;
    }
  }
  // Where both movements have already coalesced, follow the previous
  // approach to the common node and switch at the outgoing link.
  const hold =
    Math.abs(previous) === e &&
    ((position > 0 && position < 1) || best < 0.015);
  // At the shared tangent, the two approaches can be millimetres
  // apart. A through driver remains on the avenue on the way down.
  const through =
    Math.abs(previous) === 56418 && e === 56417 && s <= 0 && s > -1.6;
  return { score: best - (hold ? 0.16 : through ? 0.05 : 0), t: position };
}
