import { reinaNode, reinaSetback } from "./reina.ts";
import { westNode, westSetback } from "./pilar-west.ts";
import { dobleNode, dobleSetback } from "./diego-norte.ts";
import { miniNode, miniSetback } from "./mini.ts";
import { paradaNode, paradaSetback } from "./parada.ts";
import { diegoNode, diegoSetback } from "./diego.ts";
import { northMarks, northGrates, northRamp } from "./alferez-norte.ts";
import { nearNorth, northNode, northSetback } from "./norte-frame.ts";
import { mouthMarks, mouthGrates } from "./alferez-mouth.ts";
import { forkMarks, forkGrates, nearFork } from "./pirez-fork.ts";
import {
  drivewayContact,
  terraceGrates,
  terraceMarks,
} from "./alferez-terrace.ts";
import {
  palmMarks,
  palmGrates,
  palmNode,
  palmSetback,
  palmRamp,
  nearPalm,
} from "./palm-crossing.ts";
import {
  aulagaMarks,
  aulagaGrates,
  aulagaShoulder,
  aulagaWay,
} from "./aulaga.ts";
import {
  albahaca,
  pirezMarks,
  pirezGrates,
  pirezRamp,
  pirezSetback,
  pirezWay,
  pirezNode,
} from "./pirez.ts";
import {
  riseNode,
  riseGrates,
  riseMarks,
  riseRamp,
  riseSetback,
} from "./pirez-rise.ts";
import { courtMarks, courtGrates } from "./pirez-court.ts";
import plan from "./transit.json";
import walk from "./school-walk.json";
import type { Point, Way } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { indexPaint, type Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { grateContact, support, type Patch } from "./surface.ts";
export { walk as schoolSurvey };
const [[x, z], [endX, endZ]] = plan.axis;
export { albahaca };
export const corridor = (r: Way, z: number) =>
  r[0] === 44886592 && z > 10660 && z < 10810;
export const busBays = (r: Way, z: number) => corridor(r, z) && z > 10790;
export const schoolCrossing = (id?: number) =>
  id === westNode ||
  reinaNode(id) ||
  dobleNode(id) ||
  id === miniNode ||
  id === paradaNode ||
  id === diegoNode ||
  id === northNode ||
  id === palmNode ||
  id === riseNode ||
  id === pirezNode ||
  id === 569077103 ||
  id === 4278326020;
export const schoolWay = (way: number) =>
  way === pirezWay ||
  way === aulagaWay ||
  way === 44886592 ||
  way === 1248256105 ||
  way === 158895484;
export const laneCentre = plan.lines[1];
export const halfLane = (plan.lines[2] - laneCentre) / 2;
export const curb = 6.05;
export const schoolRows = walk.crossings.map(({ node, stripes }, i) => {
  const lo = Math.min(...stripes.map((s) => s.lo)),
    hi = Math.max(...stripes.map((s) => s.hi));
  return {
    node,
    lo,
    hi,
    u: (lo + hi) / 2,
    stripes,
    station: i ? Math.hypot(endX - x, endZ - z) : 0,
  };
});
export function schoolSetback(node: number, edge: number) {
  if (reinaNode(node)) return reinaSetback(node, edge);
  if (node === westNode) return westSetback(edge);
  if (dobleNode(node)) return dobleSetback(node, edge);
  if (node === miniNode) return miniSetback(edge);
  if (node === paradaNode) return paradaSetback(edge);
  if (node === diegoNode) return diegoSetback(edge);
  if (node === northNode) return northSetback(edge);
  if (node === palmNode) return palmSetback(edge);
  if (node === riseNode) return riseSetback(edge);
  if (node === pirezNode) return pirezSetback(edge);
  const index = node === schoolRows[0].node ? 0 : 1;
  const bar = walk.bars[2 * index + (edge > 0 ? 0 : 1)];
  return Math.abs(schoolRows[index].station - bar.u) + bar.width / 2;
}

export const schoolMarks: Mark[] = [];
function line(u: number, q: number, v: number, r: number, width: number) {
  schoolMarks.push({ a: [u, q], b: [v, r], width });
}
for (const row of schoolRows)
  for (const s of row.stripes) line(s.lo, s.q, s.hi, s.q, s.width);
const [west, centre, east] = walk.separators;
for (const { u, side, width, full } of [...walk.bars, ...walk.bands]) {
  const start = centre + side * (full ? 0 : 0.19);
  line(u, start, u, centre + side * (full ? 5.84 : 3.71), width);
}
for (const [i, group] of walk.sides.entries()) {
  const q = i ? east : west;
  for (const { u, length } of group.dashes)
    line(u - length / 2, q, u + length / 2, q, 0.121);
}
line(walk.bars[1].u, centre, walk.bars[2].u, centre, 0.144);
line(11.9, 6.04, 13.4, 5.91, 0.132);
line(13.4, 5.91, 17.33, east, 0.132);
line(13.7, -5.43, 17.1, -4.8, 0.136);
line(17.1, -4.8, 21.69, west, 0.136);
line(144.7, west, 148.38, -4.39, 0.13);

export const schoolGrates: Mark[] = [];
for (const side of [-1, 1]) {
  const q = laneCentre + side * (curb - 0.216);
  for (let u = side === 1 ? 6.24 : 14.25; u < 132; u += 24)
    schoolGrates.push({ a: [u - 0.39, q], b: [u + 0.39, q], width: 0.34 });
}
schoolMarks.push(
  ...pirezMarks,
  ...aulagaMarks,
  ...courtMarks,
  ...riseMarks,
  ...palmMarks,
  ...terraceMarks,
  ...northMarks,
  ...mouthMarks,
  ...forkMarks,
);
schoolGrates.push(
  ...pirezGrates,
  ...aulagaGrates,
  ...courtGrates,
  ...riseGrates,
  ...palmGrates,
  ...terraceGrates,
  ...northGrates,
  ...mouthGrates,
  ...forkGrates,
);
export function schoolLocal(m: Mark): Mark {
  const point = ([u, q]: number[]): [number, number] => {
    const p = at(u, q, albahaca);
    return [p.x - x, p.z - z];
  };
  return { a: point(m.a), b: point(m.b), width: m.width };
}
export const schoolStrokes = schoolMarks.map(schoolLocal);
export const schoolDrains = schoolGrates.map(schoolLocal);
const ink = indexPaint(schoolMarks),
  area = coverage(schoolMarks),
  metal = coverage(schoolGrates);
export function schoolPaint(p: Point) {
  const { u, q } = frame(p, albahaca);
  return ink(u, q);
}
export function schoolArea(p: Point, yaw: number, tread: number, scale = 1) {
  const { u, q } = frame(p, albahaca);
  return area(u, q, yaw - albahaca.yaw, tread, 0, scale);
}
export const schoolClear = (u: number) =>
  Math.min(...schoolRows.map((s) => Math.max(s.lo - u, u - s.hi)));
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const schoolLip = (u: number) =>
  0.022 + 0.122 * clamp(schoolClear(u) / 1.07);
export function schoolSlab(u: number, d: number) {
  const curb = schoolLip(u);
  const low = curb - 0.008 * clamp((d - 0.18) / 0.06);
  return low + (0.144 - low) * clamp((d - 0.84) / 1.7);
}
export function schoolContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p, albahaca),
    k = q - laneCentre,
    d = Math.abs(k) - curb;
  const heading = yaw - albahaca.yaw;
  drivewayContact(p, yaw, patch, tread, steer, scale);
  if (nearPalm(p) || nearFork(p) || nearNorth(p)) {
    grateContact(metal, u, q, heading, patch, tread, steer, scale);
    if (nearNorth(p)) northRamp(p, yaw, patch, tread, steer, scale);
    palmRamp(p, yaw, patch, tread, steer, scale);
    return;
  }
  if (u > 148 || q > 30) {
    grateContact(metal, u, q, heading, patch, tread, steer, scale);
    if (p.x > 46028 && p.z > 10780)
      riseRamp(p, yaw, patch, tread, steer, scale);
    else if (u > 177)
      aulagaShoulder(p, u, q, heading + steer, patch, tread, scale);
    else pirezRamp(u, q, heading, patch, tread, steer, scale);
    return;
  }
  if (d < -0.56 || d > 4.9) return;
  if (d < 0.05) grateContact(metal, u, q, heading, patch, tread, steer, scale);
  if (d < -0.44 || schoolClear(u) >= 3.34) return;
  const side = Math.sign(k);
  const fade = (x: number, depth: number) =>
    smooth((3.1 - schoolClear(x)) / 2.03) * smooth((4.9 - depth) / 2.3);
  const rise = (x: number, y: number) => {
    const depth = side * (y - laneCentre) - curb;
    return schoolSlab(x, depth) * smooth((depth + 0.2) / 0.4) * fade(x, depth);
  };
  support(
    u,
    q,
    heading,
    patch,
    tread,
    steer,
    scale,
    () => curb + side * laneCentre,
    rise,
    fade(u, d),
    side,
  );
}
