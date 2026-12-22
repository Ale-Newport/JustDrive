import edge from "./park-edge.json";
import { at, frame } from "./light-frame.ts";
import { coverage } from "./paint-area.ts";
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
export const eastBand = edge.curb - edge.paint;
export const rowCentre = (edge.curb + edge.paint) * 0.5;
export const homeLength = Math.hypot(north.x - south.x, north.z - south.z);
// Retain the graph anchors. Blend the northbound path and pavement back
// to the adjoining intersections. The park side is hidden under trees.
function ramp(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}
export function eastLip(u: number) {
  return 5.33 + (edge.curb - 5.33) * ramp(Math.min(u, homeLength - u) / 9);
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
const [start, , offset] = axis.south;
const join = frame(at(start, offset), homeSite);
homeLines.push({ a: [70.2, -0.4], b: [join.u, join.q], width: 0.146 });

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
  if (p.z < 11311 || p.z > 11505) return false;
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
const covered = coverage([...homeLines, ...avenueLines, ...crossingLines]);
export function homeArea(p: Point, yaw: number, tread: number) {
  const { u, q } = frame(p, homeSite);
  return covered(u, q, yaw - homeSite.yaw, tread);
}
