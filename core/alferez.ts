import { mouthSeam, feriaDashes, mouthAxis } from "./mouth-frame.ts";
import survey from "./alferez-walk.json";
import { coverage } from "./paint-area.ts";
import { support, grateContact, type Patch } from "./surface.ts";
import plan from "./alferez.json";
import { approaches, radial, mixPoint } from "./feria.ts";
import { frame, at } from "./light-frame.ts";
import { forty, indexPaint, type Mark } from "./markings.ts";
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
const joinN = mouthSeam;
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
    [663, 246],
    [670, 223],
  ],
  at(0, joinN.west, joinN),
);
const ne = bend(
  at(0, -joinN.east, joinN),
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
    distanceWalked: t * (s.count + 2.25),
    yaw: s.yaw + (sign * Math.PI) / 2,
  };
}
function flare(p: Point) {
  let distance = Infinity;
  for (const s of crossings) {
    const { u, q } = frame(p, s);
    distance = Math.min(
      distance,
      Math.max(Math.abs(q) - s.count / 2 - 2, Math.abs(u) - s.length / 2),
    );
  }
  return distance;
}
const length = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
export const alferezWalk = outlines.map((path) => {
  const ps = path.flatMap((p, i) => {
    if (!i) return [p];
    const a = path[i - 1],
      n = Math.ceil(length(a, p) / 0.94);
    const cuts = Array.from({ length: n }, (_, j) => (j + 1) / n);
    for (const s of crossings) {
      const start = frame(a, s),
        end = frame(p, s);
      for (const sign of [-1, 1]) {
        for (const extra of [0, 0.5, 1]) {
          const t =
            (sign * (s.length / 2 + extra) - start.u) / (end.u - start.u);
          if (
            t > 0 &&
            t < 1 &&
            Math.abs(start.q + (end.q - start.q) * t) < s.count / 2 + 3 &&
            cuts.every((x) => Math.abs(x - t) * length(a, p) > 0.025) &&
            length(a, p) * t > 0.025
          )
            cuts.push(t);
        }
      }
    }
    return cuts.sort((x, y) => x - y).map((t) => mixPoint(a, p, t));
  });
  let station = 0;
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
    station += length(a, p);
    const gap = flare(p);
    return {
      ...p,
      station,
      gap,
      h: 0.024 + 0.123 * Math.min(1, Math.max(0, gap)),
      width,
      nx:
        path === nw && i === ps.length - 1
          ? -Math.sin(joinN.yaw)
          : path === ne && i === 0
            ? Math.sin(joinN.yaw)
            : (b.z - a.z) / l,
      nz:
        path === nw && i === ps.length - 1
          ? Math.cos(joinN.yaw)
          : path === ne && i === 0
            ? -Math.cos(joinN.yaw)
            : (a.x - b.x) / l,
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
// Reduce the run at a kerb, preserving the measured width. This matters
// where the western corner cuts diagonally through the first five stripes.
function clipped(p: Point, q: Point, width: number) {
  const l = length(p, q),
    x = ((p.z - q.z) / l) * (width / 2 + 0.012),
    z = ((q.x - p.x) / l) * (width / 2 + 0.012);
  const inside = (t: number) => {
    const at = mixPoint(p, q, t);
    return (
      alferezPavement(north, { x: at.x + x, z: at.z + z }) &&
      alferezPavement(north, { x: at.x - x, z: at.z - z })
    );
  };
  let start = 0,
    end = 1;
  while (start < end && !inside(start)) start += 0.025 / l;
  while (end > start && !inside(end)) end -= 0.025 / l;
  if ((end - start) * l > 0.12)
    line(mixPoint(p, q, start), mixPoint(p, q, end), width);
}
for (const [i, s] of crossings.entries()) {
  for (const { start, end, q, width } of survey.walks[i].stripes)
    clipped(at(start, q, s), at(end, q, s), width);
}
const stop = survey.walks[0].bars[0];
export const stopLine = {
  ...at(stop.b, 0, crossings[0]),
  yaw: crossings[0].yaw + Math.PI - Math.atan(stop.m),
};
export const stopHalf = stop.width / 2;
for (const [i, s] of crossings.entries()) {
  for (const { m, b, left, right, width } of survey.walks[i].bars)
    clipped(at(b + m * left, left, s), at(b + m * right, right, s), width);
}
const stripe = (a: Pair, b: Pair, w = 0.14) => line(pixel(a), pixel(b), w);
const post = at(stop.b + stop.m * stop.right, stop.right, crossings[0]);
const midNorth = at(7.5, 0.32, joinN);
line(post, midNorth, 0.14);
line(midNorth, at(0, joinN.line, joinN), 0.14);
for (const [u, q, v, r] of feriaDashes)
  line(at(u, q, mouthAxis), at(v, r, mouthAxis), 0.148);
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
for (const [i, [start, end, q, r]] of survey.axes.entries()) {
  const s = [westAxis, eastAxis, eastAxis, southAxis][i];
  line(at(start, q, s), at(end, r, s), 0.133);
}
for (const [site, origin, step, count] of [
  [westAxis, 1, 2.7, 5],
  [eastAxis, 0.36, 2.39, 3],
] as const) {
  for (let j = 0; j < count; j++) {
    const u = origin + j * step;
    const point = (x: number) =>
      at(x, site === westAxis ? -0.94 + 0.067 * x : 0.96 - 0.01 * x, site);
    line(point(u), point(u + 1.04), 0.137);
  }
}
for (const row of survey.rows) {
  for (let i = 2; i <= 61; i++) {
    const u = row.phase + i * row.pitch;
    line(at(u - 0.52, row.q, southAxis), at(u + 0.52, row.q, southAxis), 0.115);
  }
}
for (const [s, bands] of [
  [southAxis, survey.bands],
  [eastAxis, survey.east],
] as const)
  for (const [u, q, r, width] of bands)
    clipped(at(u, q, s), at(u, r, s), width);

// Two opposing groups of three painted triangles. There is no tagged
// vertical deflection here. Keep this relief out of the suspension model.
for (const side of [-1, 1]) {
  const root = side > 0 ? 31.84 : 31.95;
  const y = side > 0 ? 1.42 : -1.8;
  for (let j = -1; j <= 1; j++) {
    const q = y + 0.7 * j;
    for (let k = 0; k < 19; k++) {
      const u = root - side * k * 0.114;
      line(
        at(u, q, southAxis),
        at(u - 0.114 * side, q, southAxis),
        0.669 * (1 - (k + 0.5) / 19),
      );
    }
  }
}
// Straight arrow south of the lower stop bar.
line(at(5.62, 1.44, southAxis), at(9.54, 1.44, southAxis), 0.25);
for (const side of [-1, 1])
  line(at(8.9, 1.44 + side * 0.4, southAxis), at(10.21, 1.44, southAxis), 0.17);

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
  at(-14.31, 2.14, northAxis),
  ["20 00 02 22 24 04", "00 20 10 14", "00 20 24 04 00", "04 00 20 22 02"],
  0.235,
  0.373,
);
for (const [i, [u, q, rx, ry]] of [
  ...survey.ovals,
  ...survey.rings,
].entries()) {
  const site = i === 0 ? westAxis : i === 1 ? eastAxis : southAxis;
  const p = at(u, q, site);
  if (q < 0) p.yaw += Math.PI;
  forty((x, y, X, Y, w = 0.113) => {
    const point = (x: number, y: number) =>
      at((-y * rx) / 1.04, (x * ry) / 0.71, p);
    line(point(x, y), point(X, Y), w);
  });
}
const painted = indexPaint(alferezMarks);
export function alferezPaint(p: Point) {
  return painted(p.x - plan.x, p.z - plan.z);
}

const covered = coverage(alferezMarks);
export function alferezArea(p: Point, yaw: number, tread: number, scale = 1) {
  return covered(p.x - plan.x, p.z - plan.z, yaw, tread, 0, scale);
}

type Walk = (typeof alferezWalk)[number];
export const alferezGrates: Mark[] = [];
const ramps = alferezWalk.flatMap((ps) =>
  ps
    .slice(1)
    .map((b, i) => {
      const a = ps[i],
        l = b.station - a.station,
        tx = (b.x - a.x) / l,
        tz = (b.z - a.z) / l;
      // Keep the decorative drain pattern of the original walk on both sides.
      // Do not put an inlet on a painted stroke, curb return or lowered lip.
      if ((i + 1) % 25 === 9 && l > 0.63 && a.gap > 2 && b.gap > 2) {
        const pt = (t: number): Pair => [
          a.x - plan.x + tx * l * t - tz * 0.21,
          a.z - plan.z + tz * l * t + tx * 0.21,
        ];
        if (
          [0.15, 0.5, 0.85].every((t) => {
            const [x, z] = pt(t);
            return (
              alferezPavement(west, { x: plan.x + x, z: plan.z + z }) &&
              !covered(x, z, Math.atan2(tz, tx), 0.38)
            );
          })
        )
          alferezGrates.push({ a: pt(0.14), b: pt(0.86), width: 0.34 });
      }
      return { ps, i, a, b, l, tx, tz };
    })
    .filter(({ a, b }) => Math.min(a.gap, b.gap) < 2.1),
);
const metal = coverage(alferezGrates);

function section(ps: Walk, j: number, station: number) {
  while (j > 0 && station < ps[j].station) j--;
  while (j < ps.length - 2 && station > ps[j + 1].station) j++;
  const a = ps[j],
    b = ps[j + 1],
    f = (station - a.station) / (b.station - a.station);
  return {
    h: a.h + f * (b.h - a.h),
    width: a.width + f * (b.width - a.width),
    gap: a.gap + f * (b.gap - a.gap),
  };
}
const smooth = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
export function alferezContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  grateContact(
    metal,
    p.x - plan.x,
    p.z - plan.z,
    yaw,
    patch,
    tread,
    steer,
    scale,
  );
  let nearest: (typeof ramps)[number] | undefined;
  let station = 0,
    low = Infinity,
    best = 8 * 8,
    depth = 0;
  for (const seg of ramps) {
    const { a, tx, tz, l } = seg,
      dx = p.x - a.x,
      dz = p.z - a.z;
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue;
    const t = Math.max(0, Math.min(l, dx * tx + dz * tz));
    const squared = (dx - t * tx) ** 2 + (dz - t * tz) ** 2;
    if (a.gap <= 0.001 && seg.b.gap <= 0.001) low = Math.min(low, squared);
    if (squared >= best) continue;
    best = squared;
    nearest = seg;
    station = a.station + t;
    depth = Math.sign(dx * tz - dz * tx) * Math.sqrt(squared);
  }
  if (!nearest || depth < -0.22) return;
  // The walks run clockwise, with road on the right. Interpolate the
  // same longitudinal profile as the mesh, including the oblique corner.
  const { ps, i, tx, tz } = nearest;
  const { width, gap } = section(ps, i, station);
  if (depth > width + 3) return;
  // Normals converge inside the north-east return. The nearest kerb
  // segment can change sides under a rear wheel, but the full-height
  // pavement continues behind both ramps. Fade from the whole lowered
  // edge there, rather than from the station of one nearest panel.
  const blend = smooth((depth - 0.45) / 1.5);
  const reach = smooth((width + 3 - Math.sqrt(low)) / 3);
  const envelope = (g: number) =>
    (1 - blend) * smooth((1.8 - g) / 0.8) + blend * reach;
  if (!envelope(gap)) return;
  const rise = (x: number, y: number) => {
    const { width: w, h, gap: g } = section(ps, i, x),
      d = -y;
    const slab = h - 0.012 * smooth((d - 0.06) / 0.34);
    // Round the changes in grade over the tyre's approach to each break.
    const positive = (v: number) =>
      v < -0.2 ? 0 : v > 0.2 ? v : (v + 0.2) ** 2 / 0.8;
    const run = (positive(d - 0.831) - positive(d - w)) / (w - 0.831);
    const top = slab + (0.138 - slab) * run;
    return (
      top * smooth((d + 0.2) / 0.4) * envelope(g) * smooth((w + 3 - d) / 3)
    );
  };
  support(
    station,
    -depth,
    yaw - Math.atan2(tz, tx),
    patch,
    tread,
    steer,
    scale,
    () => 0,
    rise,
    envelope(gap) * smooth((width + 0.1 - depth) / 0.2),
    -1,
  );
}
