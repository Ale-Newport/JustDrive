import {
  nardoRims,
  nardoOutline,
  nardoHeight,
  nardoTrim,
  nardoPaint,
  hortensiaWalk,
} from "./nardo.ts";
import {
  acaciaAxis,
  acaciaRims,
  acaciaOutline,
  acaciaHeight,
  acaciaTrim,
  acaciaPaint,
  acaciaWalks,
  entranceStation,
  nearAcacia,
} from "./acacia.ts";
import {
  cocoteroOutline,
  cocoteroPaint,
  cocoteroRims,
  cocoteroHeight,
  cocoteroTrim,
  cocoteroWalks,
  nearCocotero,
} from "./cocotero.ts";
import { mimosaAxis, mimosaCentre, local, relative } from "./mimosa-grid.ts";
import {
  violetaWalk,
  violetaHeight,
  violetaPaint,
  violetaTrim,
  violetaOutline,
  violetaRims,
} from "./violeta.ts";
export { mimosaAxis, mimosaCentre };
import type { Network, Point, Pose } from "./network.ts";
import type { Patch } from "./surface.ts";
import type { Mark } from "./markings.ts";
import { indexPaint } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import { at, frame } from "./light-frame.ts";
import { ease, blend, groundProfile, interpolate } from "./profile.ts";
import { albahacaSlab, rampSupport } from "./albahaca-norte.ts";
import survey from "./mimosa.json";

type Pair = [number, number];
export const nearMimosa = (p: Point) =>
  (p.x > 45677 && p.x < 45900 && Math.abs(p.z - 9960) < 95) ||
  nearAcacia(p) ||
  nearCocotero(p);
const position = (s: number, q: number) => at(s, q, mimosaAxis);
export const mimosaLaneCentre = (sign: number) => (sign > 0 ? 2.8 : -0.97);

// The dividing stripe and the edge of the parking bays depart from
// the graph axis. Use the same lane for the player, map and traffic.
// Transition back to the imported offsets outside the two platforms.
export function mimosaLane(i: number, t: number, p: Pose) {
  const links = [0, 43.7, 73.65, 92.59, 106.32, 197.2];
  const j = Math.abs(i) - 56859;
  if (j < 0 || j + 1 >= links.length) return p;
  const u = blend(links[j], links[j + 1], i > 0 ? t : 1 - t);
  // The outgoing kerb narrows at u=138. Finish moving inwards before
  // the seam at 154. The opposite approach still has a parking bay.
  const length = i > 0 ? 29 : 36;
  const x = u < 73.65 ? u / 29 : ((i > 0 ? 162 : 184) - u) / length;
  if (x <= 0) return p;
  const b = Math.min(1, x),
    w = b * b * (3 - 2 * b);
  const point = frame(p, mimosaAxis);
  const centre = mimosaLaneCentre(i);
  const across =
    (centre - point.q) * 6 * b * (1 - b) * (u < 73.65 ? 1 / 29 : -1 / length);
  const slope = Math.tan(p.yaw - mimosaAxis.yaw) * (1 - w) + across;
  const pos = position(blend(point.u, u, w), blend(point.q, centre, w));
  return {
    ...pos,
    yaw: mimosaAxis.yaw + (i < 0 ? Math.PI : 0) + Math.atan(slope),
  };
}
export const mimosaPoint = (x: number, z: number) => ({
  x: x + mimosaCentre.x,
  z: z + mimosaCentre.z,
});
const points = [0, 73.65, 106.32];
const halves = [4.81, 4.78, 4.79];
export const mimosaWalks = survey.flights[0].map(
  ({ node, u, mid, stripes, bars }, i) => {
    const axis = position(u, mid);
    const marks: Mark[] = stripes.map(([q, width, a, b]) => ({
      a: relative(a, q),
      b: relative(b, q),
      width,
    }));
    // One line in deep shade at Nardo is present in both earlier flights.
    const rows = i ? bars : [...bars, survey.flights[1][0].bars[1]];
    const stops: Mark[] = rows.map(([s, width, a, b]) => ({
      a: relative(s, a),
      b: relative(s, b),
      width,
    }));
    const setbacks = rows.map(([s, width]) => Math.abs(s - u) + width / 2);
    return {
      node,
      u: 0,
      axis,
      half: halves[i],
      marks,
      stops,
      setback: setbacks[0],
      setbacks,
    };
  },
);
export const districtWalks = [
  ...mimosaWalks,
  violetaWalk,
  hortensiaWalk,
  ...acaciaWalks,
  ...cocoteroWalks,
];
export const mimosaWalk = (node?: number) =>
  districtWalks.find((w) => w.node === node);
const zebra = indexPaint(districtWalks.flatMap((w) => w.marks));
export function mimosaLevel(p: Point, id: number) {
  const w = mimosaWalk(id);
  if (!w) return;
  const { u, q } = frame(p, w.axis),
    d = Math.abs(q) - w.half;
  if (d >= 0) return albahacaSlab(u, d);
  return zebra(...local(p)) || d > -0.065 ? 0.018 : 0.002;
}
export function mimosaSlab(x: number, z: number, d: number) {
  const p = mimosaPoint(x, z);
  // A vehicle entrance can start on the ramp of the next crossing.
  let h = albahacaSlab(entranceStation(p)?.d ?? 5, d);
  for (const w of districtWalks) {
    const { u, q } = frame(p, w.axis);
    if (Math.abs(u) <= 3.13 && Math.abs(Math.abs(q) - w.half) < 0.06)
      h = Math.min(h, albahacaSlab(u, d));
  }
  return h;
}
const profile = groundProfile<Network>(-20, 155, (s) => position(s, 0));
export function mimosaHeight(net: Network, x: number, z: number, base: number) {
  const { u, q } = frame({ x, z }, mimosaAxis);
  // At Gardenia there is no kerb across the two mouths. A short
  // crossfall blend here used to make a dip right under the turning
  // wheels. Extend the transition along each access while retaining the
  // original surface beyond the returns and at both zebra crossings.
  const side = Math.abs(q);
  if (nearAcacia({ x, z })) base = acaciaHeight(net, { x, z }, base);
  if (nearCocotero({ x, z })) return cocoteroHeight(net, { x, z }, base);
  if (q < -16) base = violetaHeight(net, { x, z }, base);
  if (q < -19 && u < 22) return nardoHeight(net, u, q, base);
  if (side >= 18) return base;
  const centre = q < 0 ? 93.65 + 0.027 * q : 92.47 - 0.146 * q;
  const mouth = ease(Math.abs(u - centre), 10, 4);
  const local = ease(side, 9, 5.1);
  const reach = blend(local, ease(side, 18, 3.8), mouth);
  const w = ease(u, -18, 1) * ease(u, 154, 132) * reach;
  if (!w) return base;
  const drop = Math.max(0, side - 4);
  const crown = side - (mouth * drop * drop) / (drop + 2);
  return blend(
    base,
    interpolate(profile(net), u) - 0.017 * (Math.hypot(crown, 0.8) - 0.8),
    w,
  );
}

// Rejoin each graph edge by its own normal. The two sides of the
// junction on Gardenia have different widths and headings.
const seams = [
  [56890, 10, 6.24, 45797.9, 9888.5, 18.9, 13],
  [56945, 7, 3.12, 45825.3, 9890.9, -8.5, 10.6],
  [229030, 25, 6.24, 45816.8, 9901.5, 39.4, 26.8],
  [56957, -7, 6.24, 45752.1, 9988.8, -33.4, -25.3],
  [202572, -3, 6.24, 45744.6, 9979.2, 6.6, 6.9],
  [56863, 48, 6.24, 45739.4, 9994.8, -58.1, 69.9],
];
const replaced = new Set([56858, 56859, 56860, 56861, 56862, 56958, 202573]);
export function mimosaTrim(edge: number, l: number) {
  if (replaced.has(edge)) return { start: 0, end: 0 };
  const nardo = nardoTrim(edge, l);
  if (nardo) return nardo;
  const slope = acaciaTrim(edge, l) ?? cocoteroTrim(edge, l);
  if (slope) return slope;
  const cut = violetaTrim(edge, l);
  if (cut && edge !== 56957) return cut;
  const row = seams.find((s) => s[0] === edge);
  if (row && (edge === 56890 || edge === 56945))
    return { start: 0, end: row[1] };
  if (row)
    return row[1] < 0
      ? { start: cut?.start ?? 0, end: l + row[1] }
      : { start: row[1], end: l };
}
function end(i: number, side: number): Pair {
  const [, cut, width, x, z, dx, dz] = seams[i];
  const { u, q } = frame(
    at(cut, side * width * 0.5, { x, z, yaw: Math.atan2(dz, dx) }),
    mimosaAxis,
  );
  return [u, q];
}
const edge = (i: number, side: number) =>
  [-4.5, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 4.5].map(
    (s): Pair => [points[i] + s, survey.flights[0][i].mid + side * halves[i]],
  );
const banks: Pair[][] = [
  [end(0, -1), [-17.52, 3.1], [-18.15, 1.79], [-19.4, 0.15], end(1, 1)],
  [
    end(1, -1),
    [-20.21, -4.32],
    [-19.22, -5.27],
    [-18.67, -6.32],
    [-19.06, -8.29],
    [-19.58, -13.21],
    end(2, -1),
  ],
  [
    end(2, 1),
    [-12.34, -10.38],
    [-11.59, -8.73],
    [-10.29, -6.67],
    [-8.37, -5.57],
    ...edge(0, -1),
    [29, -5.05],
    [52, -4.89],
    ...edge(1, -1),
    [85.73, -4.79],
    [87.64, -5.32],
    [88.98, -6.67],
    [89.83, -8.52],
    end(3, 1),
  ],
  [
    end(3, -1),
    [96.76, -8.04],
    [97.46, -6.2],
    [98.79, -5.01],
    [100.16, -4.57],
    ...edge(2, -1),
    [128.6, -4.636],
    [138, -4.22],
    end(5, -1),
  ],
  [
    end(5, 1),
    [138, 5.24],
    [128, 5.26],
    ...edge(2, 1).reverse(),
    [99.2, 4.978],
    [96.7, 5.48],
    [94.7, 7.05],
    end(4, 1),
  ],
  [
    end(4, -1),
    [86.32, 6.04],
    [84.97, 5.18],
    [83.19, 4.77],
    ...edge(1, 1).reverse(),
    [49, 4.65],
    [25, 4.47],
    ...edge(0, 1).reverse(),
    [-6.98, 4.32],
    [-8.37, 4.58],
    [-9.75, 5.74],
    [-10.4, 7.54],
    end(0, 1),
  ],
];
export const mimosaRims = banks.map((line) => [
  relative(...line[0]),
  ...line.slice(1).flatMap(([s, q], i) => {
    const [a, b] = line[i],
      n = Math.ceil(Math.hypot(s - a, q - b));
    return Array.from({ length: n }, (_, j) =>
      relative(blend(a, s, (j + 1) / n), blend(b, q, (j + 1) / n)),
    );
  }),
]);
export const mimosaOutline = mimosaRims.flat();
export function mimosaPavement(p: Point) {
  if (!nearMimosa(p)) return false;
  const [x, z] = local(p);
  return (
    inDeck(x, z, mimosaOutline) ||
    inDeck(x, z, violetaOutline) ||
    inDeck(x, z, nardoOutline) ||
    (nearAcacia(p) && inDeck(x, z, acaciaOutline)) ||
    (nearCocotero(p) && inDeck(x, z, cocoteroOutline))
  );
}
function inDeck(x: number, z: number, outline: Pair[]) {
  let inside = false;
  let [u, v] = outline.at(-1)!;
  for (const [a, b] of outline) {
    if (v > z !== b > z && x < u + ((a - u) * (z - v)) / (b - v))
      inside = !inside;
    u = a;
    v = b;
  }
  return inside;
}
export const mimosaWalls = [
  ...mimosaRims,
  ...violetaRims,
  ...nardoRims,
  ...acaciaRims,
  ...cocoteroRims,
]
  .flatMap((row) =>
    row.slice(1).map(([x, z], i) => {
      const [u, v] = row[i],
        length = Math.hypot(x - u, z - v),
        tx = (x - u) / length,
        tz = (z - v) / length;
      return {
        ...mimosaPoint(u, v),
        length,
        tx,
        tz,
        nx: -tz,
        nz: tx,
        height: mimosaSlab((u + x) / 2, (v + z) / 2, 0),
      };
    }),
  )
  .filter((w) => w.height >= 0.072);
export const mimosaPaint: Mark[] = mimosaWalks.flatMap((w) => [
  ...w.marks,
  ...w.stops,
]);
const line = (u: number, q: number, s: number, v: number, width = 0.134) =>
  mimosaPaint.push({ a: relative(u, q), b: relative(s, v), width });
// The centre stripe drifts across the graph alignment. Local setbacks
// interrupt the parking edge at the two stops and the side streets.
const divider = (s: number) => 0.5 + 0.0061 * s;
for (const [a, b] of [
  [4.7, 69.12],
  [78.2, 102.2],
  [111.2, 138],
]) {
  line(a, divider(a), b, divider(b));
  if (a === 4.7) line(a, divider(a) - 3.4, b, divider(b) - 3.4);
}
line(-10.49, 0.18, -4.35, 0.18);
line(-10.49, -4.75, -10.49, 0.18, 0.34);
const ink = coverage([
  ...mimosaPaint,
  ...violetaPaint,
  ...nardoPaint,
  ...acaciaPaint,
  ...cocoteroPaint,
]);
export function mimosaContact(
  p: Point,
  yaw: number,
  patch: Patch,
  tread = 0.196,
  steer = 0,
  scale = 1,
) {
  for (const w of districtWalks) {
    if (Math.abs(p.x - w.axis.x) > 10 || Math.abs(p.z - w.axis.z) > 10)
      continue;
    const { u, q } = frame(p, w.axis);
    rampSupport(u, q, w.half, yaw - w.axis.yaw, patch, tread, steer, scale);
  }
  const entrance = entranceStation(p);
  if (entrance)
    rampSupport(
      entrance.d,
      entrance.q,
      entrance.half,
      yaw - acaciaAxis.yaw,
      patch,
      tread,
      steer,
      scale,
    );
  const [x, z] = local(p),
    share = ink(x, z, yaw + steer, tread, 0, scale);
  if (!share) return;
  patch.paintShare = Math.max(patch.paintShare ?? 0, share);
  patch.height = (patch.rise ?? 0) + 0.001 * patch.paintShare;
  if (patch.paintShare >= 0.5) patch.material = "paint";
}

// Keep the waiting area behind the kerb, and the forward overhang
// upstream of the zebra by Gardenia. Pole offsets are local estimates.
export const mimosaStops = [
  { ref: 454, u: 67.1, q: 3.17, pole: position(67.1, 5.5) },
  {
    ref: 506,
    u: 115.53,
    q: -3.04,
    pole: { ...position(115.53, -5.03), yaw: mimosaAxis.yaw + Math.PI },
  },
];
