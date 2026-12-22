import crossing from "./hoya-crossing.json";
import type { Patch } from "./surface.ts";
import edge from "./park-edge.json";
import west from "./park-west.json";
import { central, signalLines } from "./lights.ts";
import { at, frame } from "./light-frame.ts";
import { coverage, pavingArea } from "./paint-area.ts";
import { axisPaint, stripeHalf } from "./hoya-axis.ts";
import { north, south, paint } from "./surface.ts";
import { indexPaint, type Mark } from "./markings.ts";
import type { Point } from "./network.ts";
import survey from "./homes.json";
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
  const rise = (x: number, y: number) => {
    const d = y * side - lip(x);
    const blend = ramp((d + 0.23) / 0.33);
    const ends = Math.max(0, crossing.fromU - x, x - crossing.toU);
    // Linear one-metre flares on the pavement, fading the local model
    // out beyond them. The high kerb is handled by the sidewall solver.
    return (
      blend *
      (lowLip + Math.min(1, ends) * 0.119) *
      (1 - ramp((ends - 1) / 0.6)) *
      (1 - ramp((d - 4.1) / 0.55))
    );
  };
  const height = rise(u, q);
  if (!height) return;
  const du = (rise(u + 0.08, q) - rise(u - 0.08, q)) / 0.16;
  const dq = (rise(u, q + 0.08) - rise(u, q - 0.08)) / 0.16;
  const c = Math.cos(yaw - homeSite.yaw),
    s = Math.sin(yaw - homeSite.yaw);
  patch.rise = height;
  patch.height += height;
  patch.grade = du * c + dq * s;
  patch.bank = dq * c - du * s;
  const m = (side * (lip(u + 0.08) - lip(u - 0.08))) / 0.16;
  const share = pavingArea(
    (Math.abs(q) - lip(u)) / Math.hypot(1, m),
    yaw + steer - homeSite.yaw - Math.atan(m),
    tread,
    scale,
  );
  if (share > 0) patch.pavingShare = share;
  if (Math.abs(q) > lip(u)) patch.material = "paving";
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
  function oval(
    middle: number,
    w: number,
    h: number,
    n: number,
    width: number,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        d = (2 * Math.PI * (i + 1)) / n;
      stroke(
        middle + w * Math.cos(a),
        h * Math.sin(a),
        middle + w * Math.cos(d),
        h * Math.sin(d),
        width,
      );
    }
  }
  oval(0, 0.71, 1.04, 40, 0.125);
  oval(0.235, 0.147, 0.46, 22, 0.097);
  stroke(-0.153, -0.47, -0.44, 0.165);
  stroke(-0.463, 0.16, -0.058, 0.16);
  stroke(-0.145, -0.467, -0.145, 0.477);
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
const crossingLines: Mark[] = paint.map(([u, v, l, r]) => ({
  a: [u, (l + r) / 2],
  b: [v, (l + r) / 2],
  width: r - l,
}));
const asLocal = ([u, q]: number[]): Mark["a"] => {
  const p = frame(at(u, q), homeSite);
  return [p.u, p.q];
};
const signalPaint = signalLines(central).map(({ a, b, width }) => ({
  a: asLocal(a),
  b: asLocal(b),
  width,
}));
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
