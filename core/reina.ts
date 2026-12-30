import { parkingWalk } from "./guillermo-parking.ts";
import { guillermoWalk, guillermoSetback } from "./guillermo.ts";
import { mimosaWalk } from "./mimosa.ts";
import { ojedaWalk } from "./ojeda.ts";
import { gregorioWalk } from "./gregorio.ts";
import { archWalk } from "./archivero.ts";
import { albahacaWalk, albahacaSetback } from "./albahaca-norte.ts";
import { hillWalk, hillLanding, hillSetback } from "./reina-talud.ts";
import {
  straightLanding,
  straightWalk,
  straightSetback,
} from "./reina-recta.ts";
import {
  estateWays,
  mercedesLand,
  mercedesWalks,
  mercedesPoint,
} from "./mercedes.ts";
import {
  aisleWay,
  bendWay,
  outerBend,
  innerBend,
  lotEdge,
  courtEdge,
  plazaLanding,
} from "./barranco.ts";
import {
  barryLanding,
  barrySetback,
  barryStop,
  barryPole,
  barryWalks,
  barryWays,
  barrySouth,
  barryCourt,
} from "./barry.ts";
import { southLanding, southWalk, southSetback } from "./reina-sur.ts";
import survey from "./profesor-reina.json";
import type { Pair } from "./pilar.ts";
import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import { ease, blend } from "./profile.ts";
import { terrainGrid } from "./terrain-grid.ts";
import type { Network } from "./network.ts";

const ma = survey.flights[0];
export const reinaWay = (id: number) =>
  id === 1300774483 ||
  id === 1300774485 ||
  id === 1300774486 ||
  id === 40014592 ||
  estateWays.includes(id) ||
  id === aisleWay ||
  id === bendWay ||
  barryWays.includes(id);
export const reinaControl = {
  slip: survey.slip,
  merge: survey.merge,
  give: survey.give,
};
export const reinaNode = (id?: number) =>
  id === guillermoWalk.node ||
  !!parkingWalk(id) ||
  id === survey.north ||
  id === survey.south ||
  id === southWalk.node ||
  id === straightWalk.node ||
  id === hillWalk.node ||
  id === albahacaWalk.node ||
  !!mimosaWalk(id) ||
  !!ojedaWalk(id) ||
  !!gregorioWalk(id) ||
  !!archWalk(id) ||
  mercedesWalks.some((w) => w.node === id) ||
  id === barryWalks[0].node ||
  id === barryWalks[1].node;
const pos = (x: number, z: number, yaw = 0) => ({
  x: 46365.48 + x,
  z: 10128.6 + z,
  yaw,
});
const north = ma.pilar,
  south = ma.reina!;
const avg = (p: number[]) => (p[0] + p[1]) * 0.5;
export const gardenWalk = {
  node: survey.north,
  u: avg(north.extent),
  axis: pos(-227.88, -8.72),
  half: 6.16,
};
export const reinaWalk = {
  node: survey.south,
  u: avg(south.extent),
  axis: pos(-223.18, 30.1, survey.angle),
  half: 6.11,
};
const sn = Math.sin(survey.angle),
  cs = Math.cos(survey.angle);
export const diagonal = (s: number, q: number): Pair => [
  -223.18 + cs * s - sn * q,
  30.1 + sn * s + cs * q,
];
export const reinaStation = (x: number, z: number) =>
  cs * (x + 223.18) + sn * (z - 30.1);
export function reinaLand(x: number, z: number) {
  if (z > 264 && x < -377) return hillLanding(x, z);
  if (z > 219 && x < -335) return straightLanding(x, z);
  if (z > 145 && x < -294) return mercedesLand(x, z);
  if (z > 116 && x < -254) return southLanding(x, z);
  if (z < -38 && x < -238) return barryLanding(x, z);
  if (x < -239) return plazaLanding(x, z);
  if (x > -217 || x < -237) return Infinity;
  if (z > 18 && z < 41) return Math.abs(reinaStation(x, z) - reinaWalk.u);
  if (z < 0 && z > -18) return Math.abs(x + 227.88 - gardenWalk.u);
  return Infinity;
}
export function reinaSlab(d: number, depth: number) {
  const ramp = (1 - ease(d, 2.1, 2.97)) * (1 - ease(depth, 0, 1.67));
  return blend(0.134 + 0.018 * Math.min(depth, 1), 0.019 + 0.077 * depth, ramp);
}
export function reinaSetback(node: number, edge: number) {
  if (node === guillermoWalk.node) return guillermoSetback(edge);
  const parking = parkingWalk(node);
  if (parking) return -parking.axis.bar[2];
  const mimosa = mimosaWalk(node);
  if (mimosa) return mimosa.setbacks[+(edge < 0)];
  const ojeda = ojedaWalk(node);
  if (ojeda) return edge < 0 ? 4.1 : ojeda.setback;
  const gregorio = gregorioWalk(node);
  if (gregorio) return gregorio.setback;
  const arch = archWalk(node);
  if (arch) return arch.setback;
  if (node === albahacaWalk.node) return albahacaSetback(edge);
  if (node === hillWalk.node) return hillSetback(edge);
  if (node === straightWalk.node) return straightSetback(edge);
  if (node === southWalk.node) return southSetback(edge);
  if (mercedesWalks.some((w) => w.node === node))
    return node === 4281948291 ? 4.12 : 3.82;
  const offset = barrySetback(node, edge);
  if (offset !== undefined) return offset;
  if (node === survey.north) {
    const centre = survey.points["480987686"][0];
    return edge > 0 ? centre - ma.west[0] : ma.east[1] - centre;
  }
  // No unambiguous approach bar on the skew crossing. Reserve the
  // bright edge plus a setback outside the observed 4.15 m marking.
  return 1.28 + (edge > 0 ? -south.extent[0] : south.extent[1]);
}
export const reinaPoles = new Map([
  [barryStop, barryPole],
  [12055575429, pos(...mercedesPoint(637, 1026))],
  [4281947784, pos(...mercedesPoint(428, 1214))],
  [4281948292, pos(...mercedesPoint(463, 980))],
  [survey.slip, pos(-204.86, 8.48)],
  [survey.give, pos(-182.84, -2.16)],
  [survey.merge, pos(-168.82, -0.91)],
]);
export const reinaSouth: Pair[] = [
  [-166.56276, -2.89],
  [-167.81, -2.82],
  [-170.27, -1.59],
  [-178.53, 2.83],
  [-187.66, 9.21],
  [-198.92, 16.96],
  [-202.41, 19.5],
  diagonal(21, 3.54),
  diagonal(16, 4.59),
  diagonal(10.27, 5.98),
  diagonal(6, 6.12),
  diagonal(-7.3, 6.12),
  diagonal(-12.4, 5.83),
  diagonal(-17, 4.58),
  [-240.95466, 47.02116],
  ...outerBend,
];
export const reinaCorner: Pair[] = [
  ...innerBend,
  diagonal(-18, -5.27),
  diagonal(-12, -5.94),
  diagonal(-4, -6.12),
  diagonal(5, -6.12),
  diagonal(12, -5.94),
  [-207.38, 11.67],
  [-205.92, 10.38],
  [-204.57, 8.72],
  [-203.47, 6.86],
  [-203.04, 4.64],
  [-203.16, 2.76],
  [-203.62, 1.31],
  [-204.61, -0.16],
  [-205.92, -1.24],
  [-207.7, -2.07],
  [-210.56, -2.58],
  [-218.16, -2.64],
  [-224, -2.63],
  [-231.69, -2.53],
  [-235.4, -3.71],
  [-237.46, -5.11],
  [-239.74346, -6.09114],
  ...lotEdge,
  ...barrySouth,
];
export const reinaNorth: Pair[] = [
  ...barryCourt,
  ...courtEdge,
  [-239.21654, -14.67],
  [-236.64, -13.6],
  [-233.84, -14.53],
  [-231.67, -14.78],
  [-221.07, -14.91],
  [-213.18, -14.96],
  [-191.52, -14.97],
  [-177.02, -15.08],
  [-172.51, -14.99],
  [-169.43, -14.95],
  [-166.59724, -14.87],
];
// Paint around the wedge is flush. Only the raised inside has collision.
export const reinaIsland: Pair[] = [
  [-199.32, -2.49],
  [-198.11, -0.44],
  [-197.62, 1.48],
  [-197.38, 4.76],
  [-196.95, 5.31],
  [-196.4, 5.18],
  [-187.49, -1.18],
  [-187.08, -1.78],
  [-187.15, -2.4],
  [-187.81, -2.67],
  [-198.86, -2.68],
  [-199.32, -2.49],
];
export const reinaPaint: Mark[] = [];
const stroke = (a: Pair, b: Pair, width = 0.147) =>
  reinaPaint.push({ a, b, width });
function line(x: number, z: number, X: number, Z: number, w = 0.147) {
  stroke([x, z], [X, Z], w);
}
for (const data of [north, south]) {
  const point = (u: number, q: number): Pair =>
    data === north ? [-227.88 + u, -8.72 + q] : diagonal(u, q);
  for (const [q, w, ends] of data.bands as [
    number,
    number,
    number[] | null,
  ][]) {
    const [x, y] = ends ?? data.extent;
    stroke(point(x, q), point(y, q), w);
  }
}
for (const [bar, z, Z] of [
  [ma.west, -8.49, -2.94],
  [ma.east, -12.64, -8.81],
] as const)
  line(avg(bar), z, avg(bar), Z, bar[1] - bar[0]);
line(-239.39, -9.21, -230.36, -8.63);
line(-224.58, -8.7, -173.03, -9.24);
line(-172.04, -9.27, -170.41, -9.29);
line(-169.32, -9.31, -167.6, -9.33);
const yieldBar = avg(ma.priority!);
for (let i = 0; i < 3; i++)
  line(yieldBar, -8.89 + i * 1.14, yieldBar, -8.11 + i * 1.14, 0.42);
line(-182.72, -7.42, -179.24, -7.98, 0.239);
line(-179.24, -7.98, -179.24, -6.78, 0.239);
line(-179.24, -6.78, -182.72, -7.42, 0.239);
line(-203.11, -5.57, -177.03, -5.78);
line(-203.11, -5.57, -199.57, -1.44, 0.199);
line(-197.51, 8.34, -177.03, -5.78, 0.193);
for (let j = 0; j < 15; j++) {
  const x = -201.93 + j * 1.67;
  const h = Math.min(
    2.84,
    Math.max(0.7, (x + 203) * 0.8),
    Math.max(0.73, (-177.05 - x) * 0.98),
  );
  line(
    x,
    -5.59 - 0.007 * (x + 202),
    x - 0.54 * h,
    -5.59 - 0.007 * (x + 202) + h,
    0.39,
  );
}
for (let j = 0; j < 7; j++) {
  const x = -196.37 + j * 1.83;
  const v = 7.51 - 0.69 * (x + 196.37);
  line(x, v, x + 1.18, v - 2.67, 0.33);
}
export const slipBar = avg(ma.stop!);
line(
  -203.35,
  slipBar + 0.39,
  -197.76,
  slipBar - 0.43,
  ma.stop![1] - ma.stop![0],
);
line(-202.73, -1.58, -201.35, 2.41, 0.2);
line(-201.14, 2.62, -202.11, 1.32, 0.236);
line(-201.14, 2.62, -201.05, 0.95, 0.236);
line(-202.37, 15.81, -171.3, -5.25, 0.182);
line(-171.3, -5.25, -165.83, -4.26, 0.27);
for (const [s, t] of [
  [-22, -12],
  [-12, south.extent[0] - 0.12],
  [south.extent[1] + 0.12, 13],
  [13, 25.25],
]) {
  stroke(diagonal(s, 0), diagonal(t, 0), 0.161);
}
for (const t of [-15.69, -10.85, -5.92, 14.74, 19.47]) {
  const sg = t < 0 ? 1 : -1;
  stroke(diagonal(t, sg * 3.85), diagonal(t, sg * 5.96), 0.241);
}
for (const t of [5.06, 5.91, 6.72])
  stroke(
    diagonal(18.9, -4.09 + (t - 5.06)),
    diagonal(19.93, -3.84 + (t - 5.06)),
    0.137,
  );
for (const s of [-182.18, -202.68]) {
  const Q = s < -195 ? 2.45 : 2.08;
  line(
    s - 1.54,
    (-s - 202.4) * 0.69 + 15.79 + Q + 1.11,
    s + 1.68,
    (-s - 202.4) * 0.69 + 15.79 + Q - 1.13,
    0.221,
  );
  const z = (-s - 202.4) * 0.69 + 15.79 + Q - 1.17;
  line(s + 0.16, z + 0.62, s + 1.69, z, 0.26);
  line(s + 0.71, z + 1.31, s + 1.69, z, 0.26);
}
for (let j = 0; j < 9; j++) {
  const x = -214.42 + j * 5.01;
  line(x, -14.86, x, -12.87);
  line(x - 0.4, -12.87, x + 0.36, -12.87);
}
line(-225.78, -12.83, -174.18, -12.96, 0.122);
for (const x of [-222.11, -209.28, -187.64]) {
  line(x - 1.06, -14.78, x + 0.95, -14.78);
  line(x - 0.92, -14.74, x - 0.92, -13.7);
  line(x - 0.31, -14.72, x - 0.31, -13.72);
  line(x + 0.31, -14.72, x + 0.31, -13.72);
  line(x + 0.96, -14.72, x + 0.96, -13.72);
}
export const reinaCars: Parked[] = [];
for (const [x, z, yaw, index] of [
  [-211.78, -13.78, Math.PI, 0],
  [-206.69, -13.81, Math.PI, 4],
  [-201.82, -13.88, Math.PI, 2],
  [-191.83, -13.8, Math.PI, 7],
  [-186.88, -13.86, Math.PI, 0],
  [-181.81, -13.92, Math.PI, 4],
  [-215.48, -3.77, -0.018, 3],
]) {
  reinaCars.push({ ...pos(x, z, yaw), index });
}
for (const [s, q, i] of [
  [-12.31, 4.36, 2],
  [-7.46, 4.79, 4],
  [12.31, -4.77, 3],
  [6.36, -4.89, 0],
]) {
  reinaCars.push({
    ...pos(...diagonal(s, q), survey.angle + (q < 0 ? Math.PI : 0)),
    index: i,
  });
}
const grid = terrainGrid(
  (x, z) => {
    const t = reinaStation(x, z);
    const [X, Z] = diagonal(t, 0);
    const w = ease(z, -3, 13) * ease(Math.abs(x - X), 18, 6);
    const north = ease(z, 6, -5) * ease(Math.abs(z + 9), 17, 6);
    return pos(
      blend(x, blend(X, x, 0.55), w),
      blend(blend(z, -9 + (z + 9) * 0.54, north), blend(Z, z, 0.55), w),
    );
  },
  -265,
  -45,
  25,
  24,
);
export function reinaHeight(net: Network, u: number, q: number, base: number) {
  if (u <= -253 || u >= -157 || q <= -28 || q >= 58) return base;
  const w =
    ease(u, -253, -237) *
    ease(u, -157, -170) *
    ease(q, -28, -14) *
    ease(q, 58, 43);
  return blend(base, grid(net, u, q), w);
}
