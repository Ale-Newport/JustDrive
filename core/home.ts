import crossing from "./hoya-crossing.json";
import type { Patch } from "./surface.ts";
import edge from "./park-edge.json";
import west from "./park-west.json";
import { central, signalLines } from "./lights.ts";
import { at, frame, centralLip } from "./light-frame.ts";
import { coverage, pavingArea } from "./paint-area.ts";
import { axisPaint, stripeHalf } from "./hoya-axis.ts";
import { north, south, paint } from "./surface.ts";
import { forty, indexPaint, type Mark } from "./markings.ts";
import type { Point } from "./network.ts";
import survey from "./homes.json";
import { axis as street } from "./central-walk.json";
import axis from "./hoya-axis.json";

export const homeSite = {
  ...north,
  yaw: Math.atan2(south.z - north.z, south.x - north.x),
};
export const parkLine = west.shift;
export const parkRow = (west.curb + west.shift) / 2;
export const southCentre = (west.shift - 0.4) / 2;
// Leave the entire lowered pavement and its flares in the separately
// reconstructed crossing frame.
export const parkEnd = crossing.fromU - 1.6;
// Finish the return to the approach tangent before the driver brakes
// to walking pace at the stop line.
export const approachEnd = crossing.bars[0][0] - 10;
export const eastBand = edge.curb - edge.paint;
export const rowCentre = (edge.curb + edge.paint) * 0.5;
export const homeLength = Math.hypot(north.x - south.x, north.z - south.z);
// Retain the graph anchors. Blend the northbound path and pavement back
// to the adjoining intersections. The two sides have different tapers.
function ramp(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}
export function eastLip(u: number) {
  return 5.33 + (edge.curb - 5.33) * ramp(Math.min(u, homeLength - u) / 9);
}
export function westLip(u: number) {
  return 5.33 + (west.curb - 5.33) * ramp(Math.min(u, parkEnd - u) / 9);
}
export function southLane(u: number) {
  return 1.56 + (southCentre - 1.56) * ramp(Math.min(u, approachEnd - u) / 18);
}
// The front gutter and dropped kerbs on the two sides of the park
// crossing. These elevations match sidewalk(), not a terrain survey.
// Smooth across the contact length rather than imposing a step in hub
// displacement. Do not extrapolate the device down the rest of the road.
export const lowLip = 0.02;
export const parkAccess = 756936039;
export const driveHalfWidth = 2.4;
export const signalAccess = 1234386218;
export const signalEnd = street[5][0];
export const signalEntries = [street[1][0], street[4][0], street[0][0]];
export const signalStart = street[0][0];
export const signalLow = -1.3,
  signalHigh = 3.6;
const flares = (u: number) => Math.max(0, signalLow - u, u - signalHigh);
export function signalKerb(u: number, side: number) {
  if (
    side < 0 &&
    signalEntries.some((at) => Math.abs(u - at) <= driveHalfWidth)
  )
    return 0;
  return lowLip + Math.min(1, flares(u)) * (0.144 - lowLip);
}
// Heights, flares and widths are modelled. The domed tiles end at the
// foot of the incline. The back edge remains level with the adjoining walk.
export function signalLevel(u: number, d: number, high: number) {
  const x = Math.min(1, flares(u));
  const climb = Math.max(0, Math.min(1, (d - 1.09) / 3));
  return lowLip + (high - lowLip) * (x + (1 - x) * climb);
}
export function signalRamp(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p);
  if (flares(u) >= 1.6 || Math.abs(q) < 4.8 || Math.abs(q) > 10.6) return;
  const side = Math.sign(q);
  const lip = (x: number) => centralLip(x, side);
  const rise = (x: number, y: number) => {
    const d = y * side - lip(x);
    const h = signalLevel(
      x,
      d,
      d < 0.29
        ? 0.144 - 0.018 * Math.max(0, (d - 0.18) / 0.11)
        : 0.126 - 0.004 * Math.min(1, (d - 0.29) / 4.56),
    );
    // Splice the short ramp into the surrounding terrain outside its
    // flares. The vertical kerb contact handles the high part of the lip.
    return (
      h *
      ramp((d + 0.23) / 0.33) *
      (1 - ramp((flares(x) - 1) / 0.6)) *
      (1 - ramp((d - 4.1) / 0.65))
    );
  };
  support(u, q, yaw - central.yaw, patch, tread, steer, scale, lip, rise, 1);
}
const serviceEntry = homeLength - driveHalfWidth;
export function droppedLip(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p, homeSite);
  if (
    u < crossing.fromU - 1.6 ||
    u > crossing.toU + 1.6 ||
    Math.abs(q) < 4.87 ||
    Math.abs(q) > 10.36
  )
    return;
  const side = Math.sign(q);
  const lip = (x: number) => (side < 0 ? eastLip(x) : westLip(x));
  const walk = (x: number) =>
    side > 0 ? 1 : ramp((serviceEntry + 0.1 - x) / 0.2);
  const rise = (x: number, y: number) => {
    const d = y * side - lip(x);
    const blend = ramp((d + 0.23) / 0.33);
    const ends = Math.max(0, crossing.fromU - x, x - crossing.toU);
    // Linear one-metre flares on the pavement, fading the local model
    // out beyond them. The high kerb is handled by the sidewall solver.
    return (
      walk(x) *
      blend *
      (lowLip + Math.min(1, ends) * (0.144 - lowLip)) *
      (1 - ramp((ends - 1) / 0.6)) *
      (1 - ramp((d - 4.1) / 0.55))
    );
  };
  support(
    u,
    q,
    yaw - homeSite.yaw,
    patch,
    tread,
    steer,
    scale,
    lip,
    rise,
    walk(u),
  );
}
function support(
  u: number,
  q: number,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
  lip: (x: number) => number,
  rise: (x: number, y: number) => number,
  paved: number,
) {
  const side = Math.sign(q);
  const height = rise(u, q);
  if (!height) return;
  const du = (rise(u + 0.08, q) - rise(u - 0.08, q)) / 0.16;
  const dq = (rise(u, q + 0.08) - rise(u, q - 0.08)) / 0.16;
  const c = Math.cos(heading),
    s = Math.sin(heading);
  patch.rise = height;
  patch.height += height;
  patch.grade = du * c + dq * s;
  patch.bank = dq * c - du * s;
  const m = (side * (lip(u + 0.08) - lip(u - 0.08))) / 0.16;
  const share =
    paved *
    pavingArea(
      (Math.abs(q) - lip(u)) / Math.hypot(1, m),
      heading + steer - Math.atan(m),
      tread,
      scale,
    );
  if (share > 0) patch.pavingShare = share;
  if (paved >= 0.5 && Math.abs(q) > lip(u)) patch.material = "paving";
}
export const northCentre = (edge.paint + 0.4) * 0.5;
export function homeLane(u: number) {
  return 1.56 + (northCentre - 1.56) * ramp(Math.min(u, homeLength - u) / 18);
}
export const homeLines: Mark[] = survey.marks.map(([u, end, q]) => ({
  a: [u, q],
  b: [end, q],
  width: 0.117,
}));
for (const { start, end } of west.marks) {
  homeLines.push({ a: [start, parkLine], b: [end, parkLine], width: 0.117 });
}
const [start, , offset] = axis.south;
const join = frame(at(start, offset), homeSite);
// Close both joints in the same frame used by the tyre contacts. The
// north limit is the end of the stripe at the central traffic lights.
const endBar = frame(at(25.5, 0), homeSite);
let previous: Mark["a"] = [endBar.u, endBar.q];
for (const [u, q] of [...axis.park.stations, [70.2, -0.4], [join.u, join.q]]) {
  homeLines.push({ a: previous, b: [u, q], width: 0.146 });
  previous = [u, q];
}
for (const [u, left, right, width] of axis.park.bands) {
  homeLines.push({ a: [u, left], b: [u, right], width });
}

// The two faded ovals are visible in 2021. Reconstruct the numerals
// from the speed tag on this way, without adding regulatory events.
for (const [u, q] of survey.ovals) {
  const stroke = (
    x: number,
    y: number,
    X: number,
    Y: number,
    width = 0.088,
  ) => {
    homeLines.push({ a: [u + y, q - x], b: [u + Y, q - X], width });
  };
  forty(stroke);
}
const marked = indexPaint(homeLines);
export function homePaint(p: Point) {
  if (p.z < 11290 || p.z > 11505) return false;
  const { u, q } = frame(p, homeSite);
  return marked(u, q);
}

// Express the three surveys in the same frame so a tyre may cross the join.
const avenueLines: Mark[] = axisPaint.map(([u, v, q]) => {
  const a = frame(at(u, q), homeSite),
    b = frame(at(v, q), homeSite);
  return { a: [a.u, a.q], b: [b.u, b.q], width: 2 * stripeHalf };
});
export const crossingLines: Mark[] = paint.map(([u, v, l, r]) => ({
  a: [u, (l + r) / 2],
  b: [v, (l + r) / 2],
  width: r - l,
}));
// The last axis stroke continues the centre line on the park side.
// Its northern dashes are grouped with the central crossing below.
export const homeStrokes = [
  ...homeLines,
  avenueLines.at(-1)!,
  ...crossingLines,
];
export const asLocal = ([u, q]: number[]): Mark["a"] => {
  const p = frame(at(u, q), homeSite);
  return [p.u, p.q];
};
const signalPaint = signalLines(central).map(({ a, b, width, blue }) => ({
  a: asLocal(a),
  b: asLocal(b),
  width,
  blue,
}));
export const centralStrokes = [
  ...avenueLines.slice(0, -1),
  ...signalPaint.filter((m) => !m.blue),
];
export const centralBlue = signalPaint.filter((m) => m.blue);
const covered = coverage([
  ...homeLines,
  ...avenueLines,
  ...crossingLines,
  ...signalPaint,
]);
export function homeArea(p: Point, yaw: number, tread: number, scale = 1) {
  const { u, q } = frame(p, homeSite);
  return covered(u, q, yaw - homeSite.yaw, tread, 0, scale);
}

// Procedural locations retained from the old sidewalk mesh. Both channels
// of the road mask and the wheel contacts use the same metre frame.
export const homeDrains: Mark[] = [];
for (let u = 12; u + 0.64 < homeLength; u += 24) {
  for (const s of [-1, 1]) {
    const q = s * ((s < 0 ? eastLip : westLip)(u + 0.32) - 0.22);
    homeDrains.push({ a: [u, q], b: [u + 0.64, q], width: 0.34 });
  }
}
export const centralDrains: Mark[] = [];
// Retain the old 12 + 24 n pattern along the north approach except
// under the blue bay and at driveway openings. These positions are modelled.
for (let i = 0; i < street.length - 1; i++) {
  const start = street[i][0],
    end = street[i + 1][0];
  for (let u = start + 12; u + 0.64 < end; u += 24) {
    if (u < -155 || signalEntries.some((at) => Math.abs(at - u) < 3.1))
      continue;
    for (const side of [-1, 1]) {
      if (side > 0 && u > -18 && u < -3) continue;
      const pt = (x: number) =>
        asLocal([x, side * (centralLip(x, side) - 0.22)]);
      centralDrains.push({ a: pt(u), b: pt(u + 0.64), width: 0.34 });
    }
  }
}
const metal = coverage([...homeDrains, ...centralDrains]);
export function drainContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.2,
  steer = 0,
  scale = 1,
) {
  const { u, q } = frame(p, homeSite);
  if (
    Math.abs(q) < 4.2 ||
    Math.abs(q) > 6.24 ||
    u < -189 ||
    u > 205 ||
    (u >= 0 && Math.abs((u % 24) - 12.32) > 0.65)
  )
    return;
  const heading = yaw - homeSite.yaw;
  const area = (x: number, z: number) =>
    metal(x, z, heading + steer, tread, 0, scale);
  const share = area(u, q);
  if (!share) return;
  // Shallow recess under the whole contact patch. The footprint smooths
  // the edge and changes length when the suspension transfers load.
  const depth = 0.008;
  const du = ((area(u - 0.06, q) - area(u + 0.06, q)) * depth) / 0.12;
  const dq = ((area(u, q - 0.06) - area(u, q + 0.06)) * depth) / 0.12;
  const c = Math.cos(heading),
    s = Math.sin(heading);
  patch.drainShare = share;
  patch.rise = (patch.rise ?? 0) - depth * share;
  patch.height -= depth * share;
  patch.grade = (patch.grade ?? 0) + du * c + dq * s;
  patch.bank = (patch.bank ?? 0) + dq * c - du * s;
}

export function homeKerb(u: number, side: number) {
  // The eastern walk terminates at the service entrance beyond the crossing.
  if (side < 0 && u >= serviceEntry) return 0;
  const flare = Math.max(0, crossing.fromU - u, u - crossing.toU);
  return lowLip + Math.min(1, flare) * (0.144 - lowLip);
}
