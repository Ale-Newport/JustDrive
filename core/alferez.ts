import plan from "./alferez.json";
import { approaches, radial, mixPoint } from "./feria.ts";
import { frame, at } from "./light-frame.ts";
import { indexPaint, type Mark } from "./markings.ts";
import type { Point, Pose } from "./network.ts";

export const alferez = plan;
const [west, east, north] = plan.ways;
export const northAxis = { ...plan, yaw: 1.71096 };
export const westAxis = { ...plan, yaw: 2.577127 };
export const eastAxis = { ...plan, yaw: -0.41615136 };
export const southAxis = { x: 46040.9, z: 10946.5, yaw: 1.79402451 };
const a = approaches[0];
const joinW = { ...radial(a, a.end, a.axis), yaw: a.yaw };
const joinS = at(135, 0, southAxis);
const joinN = at(6, 0, { x: 46050.3, z: 10873.1, yaw: 1.6700705 });
const joinE = at(-6, 0, { x: 46150.9, z: 10859.6, yaw: -0.4388593 });
export function nearAlferez(id: number, p: Point) {
  return (
    (id === west || id === east || id === north) &&
    p.x > 45936 &&
    p.x < 46153 &&
    p.z > 10850 &&
    p.z < 11089
  );
}
export function alferezClip(id: number, p: Point) {
  if (!nearAlferez(id, p)) return false;
  if (id === west) return frame(p, joinW).u > -0.01;
  if (id === east) return frame(p, joinE).u < 0.01;
  return frame(p, joinN).u > -0.01 && frame(p, joinS).u < 0.01;
}
type Pair = [number, number];
// Hand-traced guide points on the MA grid. Continuous clockwise outline,
// so the inward normal points to the right of each directed chord.
// Preserve exact connections to the neighbouring 3 m road panels.
const pixel = ([i, j]: Pair): Point => ({
  x: 45910 + i * 0.2,
  z: 10840 + j * 0.2,
});
function bend(start: Point, points: Pair[], end: Point) {
  let ps = [start, ...points.map(pixel), end];
  for (let k = 0; k < 2; k++) {
    const out = [start];
    for (let i = 1; i < ps.length; i++)
      out.push(
        mixPoint(ps[i - 1], ps[i], 0.25),
        mixPoint(ps[i - 1], ps[i], 0.75),
      );
    ps = [...out, end];
  }
  return ps;
}
const tail = (side: number, d: number) => at(d, side * 5.45, southAxis);
const nw = bend(
  at(0, -3.12, joinW),
  [
    [193, 534],
    [244, 549],
    [282, 549],
    [316, 537],
    [352, 518],
    [494, 432],
    [595, 367],
    [615, 344],
    [626, 324],
    [642, 301],
    [653, 281],
    [660, 260],
    [660, 231],
  ],
  at(0, 3.12, joinN),
);
const ne = bend(
  at(0, -3.12, joinN),
  [
    [724, 217],
    [719, 251],
    [720, 267],
    [730, 279],
    [749, 281],
    [806, 253],
    [879, 220],
    [993, 170],
    [1119, 112],
  ],
  at(0, -3.12, joinE),
);
const se = [
  ...bend(
    at(0, 3.12, joinE),
    [
      [1151, 141],
      [998, 211],
      [903, 255],
      [803, 299],
      [750, 322],
      [710, 342],
      [703, 353],
      [700, 367],
      [701, 399],
      [692, 455],
      [677, 540],
    ],
    tail(-1, 5),
  ),
  tail(-1, 125),
  at(0, -3.12, joinS),
];
const sw = [
  at(0, 3.12, joinS),
  tail(1, 125),
  tail(1, 5),
  ...bend(
    tail(1, 3),
    [
      [625, 529],
      [635, 508],
      [640, 488],
      [636, 452],
      [620, 431],
      [592, 420],
      [571, 425],
      [493, 473],
      [363, 553],
      [321, 575],
      [276, 588],
      [239, 586],
      [199, 574],
    ],
    at(0, 3.12, joinW),
  ),
];
export const outlines = [nw, ne, se, sw];
export const outline = outlines.flat();
const crossings = plan.stripes;
export const alferezZebras = new Map(
  crossings.filter((s) => s.node).map((s) => [s.node, s]),
);
export function acrossAlferez(node: number | undefined, p: Pose, t: number) {
  const s = node && alferezZebras.get(node);
  if (!s) return;
  const sign = Math.cos(p.yaw - s.yaw) > 0 ? 1 : -1;
  return {
    ...at(0, (t - 0.5) * (s.count + 2.25) * sign, s),
    yaw: s.yaw + (sign * Math.PI) / 2,
  };
}
function height(p: Point) {
  let distance = Infinity;
  for (const s of crossings) {
    const { u, q } = frame(p, s);
    if (Math.abs(q) < s.count / 2 + 2)
      distance = Math.min(distance, Math.abs(u) - s.length / 2);
  }
  return 0.024 + 0.123 * Math.min(1, Math.max(0, distance));
}
const length = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
export const alferezWalk = outlines.map((path) => {
  const ps = path.flatMap((p, i) => {
    if (!i) return [p];
    const a = path[i - 1],
      n = Math.ceil(length(a, p) / 0.94);
    return Array.from({ length: n }, (_, j) => mixPoint(a, p, (j + 1) / n));
  });
  return ps.map((p, i) => {
    const a = ps[Math.max(0, i - 1)],
      b = ps[Math.min(ps.length - 1, i + 1)],
      l = length(a, b);
    const { u, q } = frame(p, southAxis);
    const width =
      q < 0
        ? 2.54 +
          Math.min(1, Math.max(0, Math.min((u - 4) / 13, (134 - u) / 12))) * 3.1
        : 2.54;
    return {
      ...p,
      h: height(p),
      width,
      nx: (b.z - a.z) / l,
      nz: (a.x - b.x) / l,
    };
  });
});
export const alferezSegments = alferezWalk.flatMap((ps) =>
  ps
    .slice(1)
    .map((b, j) => {
      const p = ps[j],
        l = length(p, b),
        tx = (b.x - p.x) / l,
        tz = (b.z - p.z) / l;
      return {
        x: p.x,
        z: p.z,
        nx: -tz,
        nz: tx,
        tx,
        tz,
        length: l,
        height: (p.h + b.h) / 2,
      };
    })
    .filter((p) => p.height > 0.072),
);
export function alferezPavement(id: number, p: Point) {
  if (!nearAlferez(id, p)) return false;
  let inside = false;
  for (let j = 0; j < outline.length; j++) {
    const a = outline[j],
      b = outline[(j + 1) % outline.length];
    if (
      a.z > p.z !== b.z > p.z &&
      p.x < a.x + ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z)
    )
      inside = !inside;
  }
  return inside;
}

export const alferezMarks: Mark[] = [];
function line(p: Point, q: Point, width = 0.14) {
  alferezMarks.push({
    a: [p.x - plan.x, p.z - plan.z],
    b: [q.x - plan.x, q.z - plan.z],
    width,
  });
}
for (const s of crossings) {
  for (let j = 0; j < s.count; j++) {
    const q = j - (s.count - 1) / 2;
    // Taper the ends to the curved western pavement of the skew crossing.
    let begin = -s.length / 2,
      end = s.length / 2;
    const inside = (u: number) =>
      [-0.25, 0.25].every((d) => alferezPavement(north, at(u, q + d, s)));
    while (begin < end && !inside(begin)) begin += 0.051;
    while (end > begin && !inside(end)) end -= 0.051;
    if (end > begin + 0.15) line(at(begin, q, s), at(end, q, s), 0.49);
  }
}
export const stopLine = { x: 46044.8, z: 10895.16, yaw: 1.2229 };
const stripe = (a: Pair, b: Pair, w = 0.14) => line(pixel(a), pixel(b), w);
stripe([655, 284], [691, 271], 0.38);
stripe([691, 271], [697, 224]);
stripe([697, 224], [699, 198]);
stripe([628, 330], [687, 306], 0.23);
stripe([649, 293], [689, 279], 0.16);

stripe([683, 464], [695, 399]);
stripe([654, 436], [663, 376], 0.19);
stripe([663, 376], [622, 401], 0.19);
stripe([622, 401], [654, 436], 0.19);
for (let i = 0; i < 5; i++) {
  const a = i / 5,
    b = a + 0.145;
  line(
    mixPoint(pixel([622, 401]), pixel([663, 376]), b),
    mixPoint(pixel([654, 436]), pixel([663, 376]), a),
    0.37,
  );
}
for (const [i, j] of [
  [636, 435],
  [641, 442],
  [649, 441],
])
  stripe([i, j], [i + 3, j - 2], 0.32);
stripe([635, 419], [640, 434], 0.17);
stripe([635, 419], [645, 431], 0.17);
stripe([640, 434], [645, 431], 0.23);
stripe([654, 436], [643, 519]);
stripe([689, 416], [672, 528]);
for (let j = 422; j < 518; j += 10) {
  const i = 694 - (j - 422) * 0.16;
  stripe([i - 6, j - 5], [i, j + 3], 0.38);
}
stripe([635, 514], [654, 517], 0.38);
stripe([649, 556], [675, 561], 0.38);
stripe([568, 423], [385, 535]);
stripe([430, 506], [349, 555]);
for (const [site, lo, hi] of [
  [westAxis, 2, 24],
  [eastAxis, 1, 39],
  [eastAxis, 50, 94],
] as const)
  for (let u = lo; u < hi; u += 5.2)
    line(at(u, 0, site), at(u + 1.93, 0, site), 0.13);
for (const side of [-1, 1]) {
  for (let u = 6; u < 126; u += 2.4)
    line(
      at(u, side * 3.23, southAxis),
      at(u + 1.08, side * 3.23, southAxis),
      0.115,
    );
  for (let u = 5; u < 122; u += 30)
    line(at(u, 3.23 * side, southAxis), at(u, 5.25 * side, southAxis), 0.17);
}
line(at(3, 0, southAxis), at(125, 0, southAxis), 0.127);
const text = (pose: Pose, glyphs: string[], scale: number, stretch: number) => {
  glyphs.forEach((g, i) => {
    const path = g.split(" ").map((p) => {
      const x = Number(p[0]),
        y = Number(p[1]);
      return at(
        (2 - y) * stretch,
        (x - 1 + (i - (glyphs.length - 1) / 2) * 3.1) * scale,
        pose,
      );
    });
    for (let n = 1; n < path.length; n++)
      line(path[n - 1], path[n], scale * 0.55);
  });
};
// Stencil outlines are original. No new graph control is inferred from paint.
text(
  at(-14.35, 2.02, northAxis),
  ["20 00 02 22 24 04", "00 20 10 14", "00 20 24 04 00", "04 00 20 22 02"],
  0.216,
  0.384,
);
for (const [p, sg] of [
  [at(21.3, -1.7, westAxis), -1],
  [at(10, -1.67, eastAxis), -1],
  [at(19.2, 1.66, southAxis), 1],
  [at(48, -1.65, southAxis), -1],
  [at(80, 1.66, southAxis), 1],
  [at(109, -1.65, southAxis), -1],
] as const) {
  const pose = { ...p, yaw: p.yaw + (sg < 0 ? Math.PI : 0) };
  const rim = (a: number) => at(1.31 * Math.cos(a), 0.83 * Math.sin(a), pose);
  for (let j = 0; j < 28; j++)
    line(rim((j * Math.PI) / 14), rim(((j + 1) * Math.PI) / 14), 0.116);
  text(pose, ["00 03 23 20 24", "00 20 24 04 00"], 0.21, 0.364);
}
const painted = indexPaint(alferezMarks);
export function alferezPaint(p: Point) {
  return painted(p.x - plan.x, p.z - plan.z);
}
