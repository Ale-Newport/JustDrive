import {
  aisleWay,
  aisleHeight,
  aisleMarks,
  aisleCars,
  aisleTrim,
  parkEdge,
  entryEdge,
  entryIsland,
  outerEdge,
  ridgeEdge,
  innerEdge,
  frontage,
  donanteSide,
  donanteFar,
} from "./donante.ts";
import { hillWalk, hillMarks } from "./reina-talud.ts";
import { straightMarks, straightWalk } from "./reina-recta.ts";
import {
  mercedesPoint,
  mercedesSouth,
  mercedesWest,
  mercedesGarden,
  mercedesMarks,
  mercedesWalks,
  mercedesTrim,
} from "./mercedes.ts";
import { southWalk } from "./reina-sur.ts";
import { plazaHeight, plazaMarks, stopIsland, plazaWalks } from "./barranco.ts";
import { barryMarks, barryNorth, barryWalks } from "./barry.ts";
import survey from "./pilar.json";
import {
  reinaWay,
  gardenWalk,
  reinaWalk,
  reinaSouth,
  reinaNorth,
  reinaCorner,
  reinaIsland,
  reinaPaint,
  reinaHeight,
  reinaSlab,
  reinaLand,
  slipBar,
} from "./reina.ts";
import {
  radaWay,
  radaBar,
  radaDivider,
  radaEast,
  radaWest,
  radaPaint,
} from "./pablo-rada.ts";
import { at, frame } from "./light-frame.ts";
import {
  accessJoin,
  guillermoLand,
  guillermoWalk,
  paseoHeight,
  paseoMarks,
} from "./guillermo.ts";
import {
  bayCars,
  bayKerbs,
  bayKerbWidth,
  bayLip,
  bayPaint,
  eastPaint,
  bendPaint,
  eastWalk,
  bendRim,
  eastCars,
  bendCars,
  parkingStrokes,
  parkingRamps,
  parkingTrim,
} from "./guillermo-parking.ts";
import { westPaint, westSlab, westWalk, westAxis } from "./pilar-west.ts";
import { coverage } from "./paint-area.ts";
import { blend, ease } from "./profile.ts";
import { terrainGrid } from "./terrain-grid.ts";
import type { Mark } from "./markings.ts";
import type { Network, Point } from "./network.ts";
import { support, type Patch } from "./surface.ts";
import type { Parked } from "./parking.ts";

export type Pair = [number, number];
// Meters east and south in the current flight's frame. The PBF node
// determines routing. Only the paint position comes from the fitted ring.
export const pilarPoint = (x: number, z: number) => ({
  x: 46365.48 + x,
  z: 10128.6 + z,
  yaw: 0,
});
export const pilarLocal = (p: Point): Pair => [p.x - 46365.48, p.z - 10128.6];
export const pilarCentre = survey.flights[0],
  donanteStop = survey.stop;
export const pilarWay = (id: number) =>
  id === 1300728397 ||
  id === aisleWay ||
  id === radaWay ||
  reinaWay(id) ||
  survey.ways.includes(id);
export const nearPilar = (p: Point) =>
  (p.x > 46312 && p.x < 46525 && p.z > 10081 && p.z < 10269) ||
  (p.x > 46485 && p.x < 46520 && p.z >= 10269 && p.z < 10280) ||
  (p.x > 46196 && p.x <= 46312 && Math.abs(p.z - 10078) < 60) ||
  (p.x > 46046 && p.x < 46209 && p.z > 10036 && p.z < 10312) ||
  (p.x > 45921 && p.x < 46129 && p.z > 10253 && p.z < 10472);
export function pilarTrim(i: number, l: number) {
  const estate = mercedesTrim(i, l) ?? parkingTrim(i, l);
  if (estate) return estate;
  if (
    (i >= 56607 && i <= 56609) ||
    (i >= 224653 && i <= 224673) ||
    (i >= 25535 && i <= 25543) ||
    (i >= 228908 && i <= 228915) ||
    (i >= 89703 && i <= 89706) ||
    i === 57013 ||
    i === 57014 ||
    (i >= 188731 && i <= 188738) ||
    i === 76361 ||
    i === 76362 ||
    i === 188712
  )
    return { start: 0, end: 0 };
  if (i === 57015) return { start: 24, end: l };
  if (i === 160790) return { start: 0, end: 9 };
  if (i === 160791) return { start: 0, end: 0 };
  if (i === 56669 || i === 56670) return { start: 0, end: 0 };
  return aisleTrim(i, l);
}
// At the open ends meet the exact direction and width of the
// unmodified street. The two southern corners coincide with Penichet.
export const banks: Pair[][] = [
  [
    [-18.355, 60.363],
    [-16.65, 56],
    [-14.66, 49],
    [-12.6, 41],
    [-10.6, 33],
    [-8.23, 23],
    [-7.26, 18],
    [-7.01, 15],
    [-7.05, 11.3],
    [-7.36, 8.45],
    [-7.96, 6.12],
    [-9.05, 3.54],
    [-10.74, 1.26],
    [-12.6, -0.3],
    [-15, -1.69],
    [-17.85, -2.61],
    [-21.2, -3.04],
    [-24.7, -3.22],
    [-27.8, -3.22],
    [-31, -3.4],
    [-54.84, -3.22],
    [-55.73, -3.31],
    [-56.67, -3.69],
    [-57.46, -3.79],
    [-66.73, -3.77],
    [-72.69, -3.55],
    [-89.87, -3.35],
    [-96.12, -3.23],
    [-102.3, -3.23],
    [-110.1, -3.11],
    [-115.34, -3.08],
    [-139.13, -2.91],
    [-150.49, -2.78],
    [-157.62, -2.29],
    [-160.85, -2.17],
    [-163.57, -2.29],
    [-166.56276, -2.89],
  ],
  [
    // The head of the hatched zone is paint. The kerb sweeps north
    // around the corner onto Pablo Rada, clear of the westbound lane.
    ...radaEast,
    [-109.59, -23.5],
    [-109.49, -21.5],
    [-109.12, -19.5],
    [-108.78, -18.5],
    [-108.13, -17.5],
    [-107.48, -16.7],
    [-106.68, -15.99],
    [-105.36, -15.58],
    [-102.13, -15.29],
    [-100.12, -15.35],
    [-83.76, -15.39],
    [-56.67, -15.43],
    [-34.33, -15.62],
    [-31.5, -15.58],
    [-23.8, -15.52],
    [-22.4, -15.32],
    [-22.33, -13.28],
    [-18.8, -13.06],
    [-14.2, -12.68],
    [-9.6, -11.89],
    [-5.7, -10.98],
    [-1.9, -9.84],
    [2.5, -8.22],
    [7.1, -6.05],
    [10.67, -4.05],
    [15.4, -0.79],
    [19.9, 2.52],
    [23, 4.87],
    ...parkEdge,
  ],
  [
    ...ridgeEdge,
    [19.64, 12.12],
    [16.36, 10.05],
    [13.93, 8.69],
    [11.3, 7.63],
    [9.2, 7.26],
    [7.98, 7.33],
    [6.68, 7.74],
    [5.49, 8.56],
    [4.66, 9.78],
    [4.31, 11.31],
    [4.61, 12.4],
    [5.38, 13.25],
    [7.4, 15.92],
    ...innerEdge,
  ],
  [
    ...frontage,
    [2.41, 26.26],
    [1.29, 25.89],
    [0.39, 26.21],
    [-0.15, 27.18],
    [-0.65, 29.03],
    [-1.46, 32.27],
    [-1.36, 32.92],
    [-0.77, 33.14],
    [-0.18, 32.91],
    [3.46, 30.22],
    ...donanteSide,
  ],
  [
    ...donanteFar,
    [0.16, 47.51],
    [-2.8, 46.69],
    [-4.31, 46.88],
    [-5.46, 48.49],
    [-6.67, 52.07],
    [-7.54, 56.02],
    [-10.6, 59.18],
    [-12.404, 62.237],
  ],
  radaWest,
  radaDivider,
  reinaSouth,
  reinaCorner,
  reinaNorth,
  reinaIsland,
  stopIsland,
  barryNorth,
  mercedesSouth,
  mercedesWest,
  mercedesGarden,
  outerEdge,
  entryEdge,
  entryIsland,
  ...parkingRamps.map((r) => r.rim),
];
export const pilarBoundary: Pair[] = [
  ...banks[0],
  ...reinaSouth,
  ...mercedesSouth,
  ...mercedesWest,
  ...mercedesGarden,
  ...mercedesWest.slice(-1),
  ...reinaCorner,
  ...barryNorth,
  ...reinaNorth,
  ...reinaIsland,
  ...reinaNorth.slice(-1),
  ...stopIsland,
  ...reinaNorth.slice(-1),
  ...radaWest.slice(0, 15),
  // A doubled bridge has zero area under even-odd filling. The
  // separate kerb loops never build a wall across either entrance.
  ...radaDivider,
  ...radaWest.slice(14),
  ...banks[1],
  ...entryEdge,
  accessJoin(-1.95),
  // Follow the north margin of the two remaining parking links.
  [112.46, 82.48],
  [111.92, 82.16],
  ...outerEdge,
  ...banks.slice(2, 5).flat(),
];
export const pilarRims = banks.map((line) => {
  const section: Pair[] = [line[0]];
  for (let j = 1; j < line.length; j++) {
    const [x, z] = line[j - 1],
      [u, v] = line[j];
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.42);
    for (let k = 1; k <= n; k++)
      section.push([blend(x, u, k / n), blend(z, v, k / n)]);
  }
  return section;
});
// Both the mesh and the collision rims sample the same dropped kerb.
export function parkingRim(index: number) {
  return parkingRamps.find((r) => r.rim === banks[index]);
}
export function parkingStation(
  ramp: (typeof parkingRamps)[number],
  x: number,
  z: number,
) {
  return frame(pilarPoint(x, z), ramp.centre).u;
}
export function pilarLanding(x: number, z: number) {
  if (x > 87 && z > 49) return guillermoLand(x, z);
  if (x < -165) return reinaLand(x, z);
  return Math.abs(x - westWalk.u);
}
export function pilarSlab(
  x: number,
  z: number,
  depth: number,
  ramp?: (typeof parkingRamps)[number],
) {
  if (ramp) return ramp.slab(parkingStation(ramp, x, z), depth);
  return x < -165 || (x > 87 && z > 49)
    ? reinaSlab(pilarLanding(x, z), depth)
    : westSlab(x, depth);
}
export const pilarKerbs = [
  ...pilarRims,
  ...bayKerbs,
  eastWalk,
  bendRim,
].flatMap((line, i) =>
  line.slice(1).map(([X, Z], j) => {
    const [x, z] = line[j],
      length = Math.hypot(X - x, Z - z),
      tx = (X - x) / length,
      tz = (Z - z) / length;
    return {
      ...pilarPoint(x, z),
      tx,
      tz,
      nx: -tz,
      nz: tx,
      length,
      backLimit:
        i >= pilarRims.length && i < pilarRims.length + bayKerbs.length
          ? bayKerbWidth / 2
          : undefined,
      height:
        i >= pilarRims.length
          ? bayLip
          : pilarSlab((x + X) / 2, (z + Z) / 2, 0, parkingRim(i)),
    };
  }),
);
// The crossing centres are surveyed separately from the edges. Project
// each local kerb line into the crossing frame instead of assuming that
// the two pavement edges are symmetric about the graph node.
const oldCrossing = { ...westWalk, axis: at(0, westWalk.q, westAxis) };
export const pilarWalks = [
  gardenWalk,
  reinaWalk,
  ...plazaWalks,
  ...barryWalks,
  oldCrossing,
  southWalk,
  ...mercedesWalks,
  straightWalk,
  hillWalk,
  guillermoWalk,
];
const streetRamps = pilarWalks.flatMap((walk) =>
  [-1, 1].map((side) => {
    const centre = at(walk.u, 0, walk.axis);
    const edge = pilarKerbs
      .flatMap((k) => {
        if (Math.abs(k.x - centre.x) > 10 || Math.abs(k.z - centre.z) > 10)
          return [];
        const { u, q } = frame(k, centre);
        return Math.abs(u) < 3.54 && Math.abs(side * q - walk.half) < 0.14
          ? [{ u, width: side * q }]
          : [];
      })
      .sort((a, b) => a.u - b.u);
    function lip(u: number) {
      const j = edge.findIndex((e) => e.u >= u);
      if (j < 0) return edge[edge.length - 1].width;
      if (!j) return edge[0].width;
      const a = edge[j - 1],
        b = edge[j];
      return blend(a.width, b.width, (u - a.u) / (b.u - a.u));
    }
    const slab = (u: number, d: number) =>
      walk === oldCrossing
        ? westSlab(walk.u + u, d)
        : reinaSlab(Math.abs(u), d);
    // Clip the two short crossings to the opposite kerb. At the tip of
    // the triangular island it is much nearer than at the centre.
    const rear =
      walk.node >= 0
        ? []
        : pilarKerbs.flatMap((k) => {
            if (Math.abs(k.x - centre.x) > 9 || Math.abs(k.z - centre.z) > 9)
              return [];
            const a = frame(k, centre),
              b = frame(
                { x: k.x + k.tx * k.length, z: k.z + k.tz * k.length },
                centre,
              );
            return Math.max(a.q * side, b.q * side) > walk.half + 0.14 &&
              Math.abs(a.u) < 3.7 &&
              Math.abs(a.u - b.u) > 0.00001
              ? [{ a, b }]
              : [];
          });
    function depth(u: number) {
      let end = 3.8;
      for (const { a, b } of rear) {
        if ((u - a.u) * (u - b.u) > 0) continue;
        const d =
          (a.q + ((u - a.u) * (b.q - a.q)) / (b.u - a.u)) * side - lip(u);
        if (d > 0.14) end = Math.min(end, d);
      }
      return end;
    }
    const island = walk.node < 0 && side < 0;
    const apron = walk === plazaWalks[0] && side > 0;
    const fade = (u: number, d: number) => {
      const end = depth(u);
      return (
        ease(Math.abs(u), 3.18, 2.1) * ease(d, end, Math.min(end * 0.7, 1.67))
      );
    };
    const rise = (u: number, q: number) => {
      const d = q * side - lip(u);
      // Meet the 129 mm platform and the 132 mm outer apron at the
      // rear of their ramps. Smooth both joins under the rolling tyre.
      const level = slab(u, Math.max(0, d));
      const height = island
        ? blend(level, 0.129, ease(d, 1.1, 1.42))
        : apron
          ? blend(level, 0.132, ease(d, 1.14, 1.46))
          : level;
      return height * ease(d, -0.185, 0.185) * fade(u, d);
    };
    return { walk, side, centre, lip, slab, rise, fade };
  }),
);
export const pilarRamps = [...streetRamps, ...parkingRamps];
// Keep the full set of kerbs for drawing and surveying. Only the raised
// sections produce a rigid impact. The tyre solver handles the ramps.
export const pilarWalls = pilarKerbs.filter((k) => k.height >= 0.072);
export function rampLevel(node: number, p: Point) {
  const r = pilarRamps.find(
    (r) => r.walk.node === node && frame(p, r.centre).q * r.side >= 0,
  );
  if (!r) return;
  const { u, q } = frame(p, r.centre);
  const d = q * r.side - r.lip(u);
  if (d >= 0) return r.slab(u, d);
  if (d > -0.065) return 0.018;
}
function rampContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  for (const r of pilarRamps) {
    if (Math.abs(r.centre.x - p.x) > 11 || Math.abs(r.centre.z - p.z) > 11)
      continue;
    const { u, q } = frame(p, r.centre);
    if (Math.abs(u) >= 3.42 || q * r.side < r.walk.half - 0.78) continue;
    const d = q * r.side - r.lip(u);
    if (d <= -0.425 || d >= 4.04) continue;
    support(
      u,
      q,
      yaw - r.centre.yaw,
      patch,
      tread,
      steer,
      scale,
      r.lip,
      r.rise,
      r.fade(u, d),
      r.side,
    );
    return;
  }
}
// The DEM also sees the steep land immediately south of the west arm.
// Narrow the transverse sampling window around the painted centreline.
const grid = terrainGrid(
  (x, z) => {
    const mid = -9.92 + 0.011 * Math.max(0, Math.min(19, x + 26)) ** 2;
    const amount =
      ease(x, -103, -81) * ease(x, -4, -15) * ease(Math.abs(z - mid), 21, 8);
    return pilarPoint(
      x,
      blend(z, mid + (0.18 + 0.14 * ease(x, -36, -25)) * (z - mid), amount),
    );
  },
  -120,
  -40,
  37,
  26,
);
// The north approach crosses the 5 m DEM cells obliquely. Use one
// continuous surface for both routes across the T, retaining the slope
// along the street but reducing the effect of the hillside and the court.
const radaGrid = terrainGrid(
  (x, z) => {
    const mid = -112.51 + 0.0467 * (z + 14.2);
    const amount = ease(z, -11, -29) * ease(Math.abs(x - mid), 19, 6);
    const q = -9.66 - 0.007 * (x + 102);
    return pilarPoint(
      blend(x, mid + 0.34 * (x - mid), amount),
      blend(
        z,
        q + 0.34 * (z - q),
        ease(x, -105, -131) * ease(Math.abs(z - q), 17, 6),
      ),
    );
  },
  -180,
  -135,
  20,
  32,
);

export function pilarHeight(net: Network, x: number, z: number, base: number) {
  const [u, south] = pilarLocal({ x, z });
  // The west aisle traverses the slope towards Diego. Taper the DEM
  // window across the shared apron, including the end of the turn.
  const apron =
    ease(u, -11, 2) * ease(u, 24, 12) * ease(Math.abs(south - 21.7), 19, 5);
  const q = blend(south, 21.7, 0.28 * apron);
  let prior = plazaHeight(net, u, q, reinaHeight(net, u, q, base));
  if (u > -110 && u < 40 && q > -25 && q < 70) {
    const weight =
      ease(u, -110, -98) *
      ease(u, 40, 22) *
      ease(q, -23.2, -15) *
      ease(q, 4 + 66 * ease(u, -52, -32), -1 + 57 * ease(u, -52, -32));
    prior = blend(base, grid(net, u, q), weight);
  }
  if (u > -34 && q > -45 && q < 140) {
    const road = aisleHeight(net, u, q, prior);
    return u > 72 && q > 40 ? paseoHeight(net, u, q, road) : road;
  }
  if (u <= -169 || u >= -100.5 || q <= -110 || q >= 4) return prior;
  const west =
    ease(u, -169, -155) *
    ease(u, -100.5, -109) *
    ease(q, -110, -95) *
    ease(q, 4, -4);
  return blend(prior, radaGrid(net, u, q), west);
}

export const pilarMarks: (Mark & { yellow?: boolean })[] = [
  ...aisleMarks,
  ...paseoMarks,
  ...parkingStrokes,
  ...bayPaint,
  ...eastPaint,
  ...bendPaint,
  ...westPaint,
  ...radaPaint,
  ...reinaPaint,
  ...plazaMarks,
  ...barryMarks,
  ...mercedesMarks,
  ...straightMarks,
  ...hillMarks,
];
function line(a: Pair, b: Pair, width = 0.154) {
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-4)
    pilarMarks.push({ a, b, width });
}
function chain(points: Pair[], w?: number) {
  for (let j = 1; j < points.length; j++) line(points[j - 1], points[j], w);
}
function dial(angle: number, r: number): Pair {
  return [
    pilarCentre.x + Math.cos(angle) * r,
    pilarCentre.z + Math.sin(angle) * r,
  ];
}
function circle(r: number, width: number, n: number) {
  chain(
    Array.from({ length: n + 1 }, (_, j) => dial((j * Math.PI * 2) / n, r)),
    width,
  );
}
circle(pilarCentre.radius, pilarCentre.width, 96);
circle(0.685, 0.205, 32);
for (const [deg, span] of pilarCentre.rays) {
  const theta = (deg * Math.PI) / 180;
  // Width measured at the middle of the radial sample. Widen towards
  // the rim as seen in the latest flight.
  for (let j = 0; j < 10; j++) {
    const r = 0.73 + j * 0.26;
    line(
      dial(theta, r),
      dial(theta, r + 0.262),
      2 * Math.sin((span * Math.PI) / 360) * (r + 0.13),
    );
  }
}
const { south, west, east } = survey.lines;
chain(south.map(([z, x]) => [x, z] as Pair).filter((p) => p[1] <= 60));
line([-14.582, 60], [-15.38, 61.3]);
chain([[-28.45, -9.95], ...west.slice(0, 6).map(([x, z]): Pair => [x, z])]);
chain(east.map(([x, z]): Pair => [x, z]));
// Separators, local hatching, and triangular road markings. The southern
// yield line is partly covered in MA and uses the historic alignment.
export const yieldBars: [Pair, Pair][] = [
  [
    [0.35, 9.81],
    [3.9, 10.91],
  ],
  [
    [-10.7, 0.43],
    [-8.95, -1.68],
  ],
  [
    [8.86, -0.51],
    [10.7, -3.16],
  ],
];
for (const [a, b] of yieldBars) {
  const at = (t: number): Pair => [blend(a[0], b[0], t), blend(a[1], b[1], t)];
  for (let j = 0; j < 3; j++) line(at(j / 3), at((j + 0.62) / 3), 0.4);
}
for (const [tip, a, b] of [
  [
    [0.83, 14.3],
    [1.35, 11.27],
    [2.34, 11.59],
  ],
  [
    [-13.59, -4.16],
    [-10.51, -2.61],
    [-11.15, -1.77],
  ],
  [
    [14.07, 0.75],
    [11.39, -1.16],
    [11.95, -1.98],
  ],
] as Pair[][])
  chain([tip, a, b, tip], 0.226);
chain([
  [-2.792, 18],
  [-2.55, 14.05],
  [-2.54, 8.21],
  [0.28, 9.12],
  [-1.72, 17.35],
  [-4.25, 24],
]);
for (let j = 0; j < 3; j++)
  line([-2.47, 9.93 + j * 1.9], [-0.72 - j * 0.34, 8.77 + j * 2.15], 0.382);
chain(
  [
    [-2.59, 14.11],
    [-1.03, 14.38],
    [-2.74, 17.81],
    [-2.59, 14.11],
  ],
  0.43,
);
chain([
  [-18, -8.695],
  [-14.04, -8.09],
  [-6.12, -5.57],
  [-7.94, -2.82],
  [-14.59, -7.16],
  [-18, -8.695],
]);
for (let i = 0; i < 4; i++)
  line(
    [-14 + i * 1.98, -7.82 + i * 0.6],
    [-12.76 + i * 1.79, -6.06 + i * 0.92],
    0.396,
  );
chain([
  [14, 3.37],
  [8.2, 2.05],
  [8.46, -0.08],
  [14, 3.37],
]);
line([8.76, 0.49], [9.94, 2.29], 0.39);
line([10.79, 1.59], [12.15, 2.95], 0.4);
chain([
  [-24.82, -3.15],
  [-24.78, -5.62],
  [-19.64, -5.59],
  [-16.81, -4.91],
  [-14.13, -3.64],
]);
for (let j = 0; j < 5; j++)
  line(
    [-24.56 + 1.57 * j, -3.3 - 0.1 * j],
    [-23 + 1.46 * j, -5.55 + 0.04 * j * j],
    0.42,
  );
chain(
  [
    [-1.93, 34.02],
    [-4.51, 44.86],
    [-4.9, 46.56],
  ],
  0.306,
);
function marking(x: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return (u: number, q: number): Pair => [x + c * u - s * q, z + s * u + c * q];
}
// Shared cycling pictograms facing away from the roundabout.
for (const [x, z, a] of [
  [-82.64, -8.04, 0],
  [-14.56, -10.56, Math.PI + 0.24],
  [16.41, 7.31, 0.61],
  [-5.21, 17.89, 1.82],
]) {
  const p = marking(x, z, a);
  for (const d of [2.4, 3.38])
    chain([p(d - 0.54, -1.25), p(d, 0), p(d - 0.54, 1.25)], 0.215);
  for (const v of [-0.77, 0.77])
    chain(
      Array.from({ length: 15 }, (_, j) =>
        p(
          v + 0.403 * Math.cos((j * Math.PI) / 7),
          0.4 * Math.sin((j * Math.PI) / 7),
        ),
      ),
      0.114,
    );
  chain(
    [
      p(-0.77, 0),
      p(-0.43, -0.44),
      p(-0.04, 0.02),
      p(-0.77, 0),
      p(-0.37, 0.46),
      p(0.32, 0.44),
      p(0.77, 0),
      p(0.27, -0.55),
    ],
    0.117,
  );
  line(p(-0.52, -0.53), p(0.42, -0.33), 0.13);
}
for (const [x, z, yaw] of [
  [-86.8, -8.03, 0],
  [-9.85, -9.63, 0.213],
  [13.16, 5.48, 0.426],
]) {
  const p = marking(x, z, yaw);
  chain(
    Array.from({ length: 41 }, (_, j) =>
      p(
        1.71 * Math.cos((j * Math.PI) / 20),
        1.01 * Math.sin((j * Math.PI) / 20),
      ),
    ),
    0.205,
  );
}
// The white bar follows the eastern kerb alignment on Donante Altruista.
// Letter shapes are an interpretation of the worn marking.
const stops = [
  marking(0.91, 41.97, -2.208),
  marking(-114.58, radaBar - 2.67, 1.52),
  marking(-135.62, -19.16, 1.54),
  marking(-200.56, slipBar - 3.13, 1.53),
  marking(...mercedesPoint(663, 974), -0.06),
  marking(...mercedesPoint(494, 1193), 1.08),
];
const lettering: Pair[][] = [
  [
    [0.38, -0.29],
    [0.51, -0.14],
    [0.51, 0.19],
    [0.32, 0.29],
    [0.08, 0.22],
    [-0.06, -0.18],
    [-0.2, -0.26],
    [-0.42, -0.22],
    [-0.5, -0.05],
    [-0.49, 0.18],
    [-0.38, 0.29],
  ],
  [
    [0.5, -0.32],
    [0.5, 0.32],
  ],
  [
    [0.5, 0],
    [-0.5, 0],
  ],
  [
    [-0.31, -0.27],
    [0.33, -0.27],
    [0.5, -0.11],
    [0.5, 0.11],
    [0.33, 0.27],
    [-0.31, 0.27],
    [-0.5, 0.12],
    [-0.5, -0.12],
    [-0.31, -0.27],
  ],
  [
    [-0.5, -0.27],
    [0.5, -0.27],
    [0.5, 0.08],
    [0.4, 0.28],
    [0.1, 0.28],
    [0, 0.13],
    [0, -0.27],
  ],
];
for (const stop of stops)
  for (const [j, glyph] of lettering.entries()) {
    const index = j < 2 ? j : j - 1;
    chain(
      glyph.map(([x, z]) =>
        stop(x * 1.41, (j === 0 ? -z : z) + (index - 1.5) * 0.69),
      ),
      0.138,
    );
  }
// Lane arrows south of the aisle.
for (const [x, z, yaw] of [
  [-7.85, 29.42, 1.841],
  [-2.8, 29.95, -1.301],
]) {
  const p = marking(x, z, yaw);
  line(p(-2, 0), p(1, 0), 0.21);
  for (let j = 0; j < 8; j++)
    line(p(0.47 + 0.193 * j, 0), p(0.667 + 0.193 * j, 0), 0.82 - 0.097 * j);
}

const ink = coverage(pilarMarks);
export function pilarContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.196,
  steer = 0,
  scale = 1,
) {
  const [u, v] = pilarLocal(p);
  const share = ink(u, v, yaw + steer, tread, 0, scale);
  if (share) {
    patch.paintShare = Math.max(patch.paintShare ?? 0, share);
    patch.height = 0.001 * patch.paintShare;
    if (patch.paintShare >= 0.5) patch.material = "paint";
  }
  rampContact(p, yaw, patch, tread, steer, scale);
}

export const pilarCars: Parked[] = [...aisleCars, ...bayCars];
for (const [x, z, a, index] of [
  [-88.86, -14.09, Math.PI, 0],
  [-78.81, -14.12, Math.PI, 3],
  [-48.92, -14.21, Math.PI, 0],
  [-37.24, -4.46, 0, 2],
  [-31, -14.33, 0.02, 0],
  [-7.99, 51.58, 1.85, 0],
  [13.12, 14.4, 2.49, 0],
  [23.43, 27.56, 2.49, 2],
  [9.09, 26.8, -2.21, 3],
  [6.92, 28.46, -2.21, 0],
  [19.04, 21.92, 2.49, 8],
]) {
  pilarCars.push({ ...pilarPoint(x, z), yaw: a, index });
}
pilarCars.push(...eastCars, ...bendCars);
