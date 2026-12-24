import type { Network } from "./network.ts";
import type { Mark } from "./markings.ts";
import { at, frame } from "./light-frame.ts";
import { mimosaAxis, relative, local } from "./mimosa-grid.ts";
import { blend, ease, groundProfile, interpolate } from "./profile.ts";
import { hortensiaSeam } from "./acacia.ts";
import survey from "./hortensia.json";

type Pair = [number, number];
const [u, q, angle] = survey.site;
const cross = { ...at(u, q, mimosaAxis), yaw: mimosaAxis.yaw + angle };
const centre = at(-0.32, -0.35, cross);
const axis = { ...centre, yaw: cross.yaw - Math.PI };
const along = (s: number, t: number) => local(at(s, t, cross));
const [recent, previous] = survey.flights;
// 2018 and 2021 resolve the entire six-stripe pattern. In the newest
// image the building casts a shadow and one edge merges with the kerb.
const marks: Mark[] = previous.stripes.map(([, t, width, a, b]) => ({
  a: along(a, t),
  b: along(b, t),
  width,
}));
const [s, width, a, b] = recent.bar!;
export const nardoPaint: Mark[] = [
  ...marks,
  { a: along(s, a), b: along(s, b), width },
];
// Crossing 4278485246 ends the short one-way link. The observed bar
// sits on that same approach. Keep the setback relative to the OSM node.
const node = { x: 45866.1, z: 9920.1 };
const setback = s + width / 2 - frame(node, cross).u;
export const hortensiaWalk = {
  node: survey.node,
  axis,
  half: 3.09,
  u: 0,
  marks,
  stops: nardoPaint.slice(-1),
  setback,
  setbacks: [setback, setback],
};
// Lateral contrast spreads beyond the pigment in the 10 cm imagery.
// Use the measured centres and lengths with an estimated line width.
const axisNardo = { x: 45856.2, z: 9928.3, yaw: Math.atan2(18.9, 27.3) };
for (const [a, b, t] of recent.divider)
  nardoPaint.push({
    a: local(at(a, t, axisNardo)),
    b: local(at(b, t, axisNardo)),
    width: 0.135,
  });
export function nardoTrim(i: number, length: number) {
  if (i === 30851) return { start: 20, end: 20 };
  if (i === 229030) return { start: 25, end: 25 };
  if (i === 159648 || i === 159651) return { start: 0, end: 0 };
  if (i === 159649) return { start: length - 16, end: length - 16 };
}
// Use the normals shared with the Violeta, Mimosa and Ojeda decks.
// The outer arm of Hortensia meets the deck that goes down to Acacia, at
// the full width between its kerbs.
const cuts = [
  [20, 1.56, 45817.7, 9975.1, 38.5, -46.8],
  [-16, 3.12, 45903.3, 9961, 19.8, 13.8],
  [19, 1.56, 45866.1, 9920.1, 73, -75.7],
  [25, 3.12, 45816.8, 9901.5, 39.4, 26.8],
];
function end(i: number, side: number): Pair {
  const [d, r, x, z, dx, dz] = cuts[i];
  const across =
    i === 2 ? (side < 0 ? hortensiaSeam.left : hortensiaSeam.right) : side * r;
  const { u, q } = frame(
    at(d, across, { x, z, yaw: Math.atan2(dz, dx) }),
    mimosaAxis,
  );
  return [u, q];
}
const bank = (side: number) =>
  [-5, -3.12, -2.77, -2.42, -2.1, -1, 0, 1, 2.1, 2.42, 2.77, 3.12, 5].map(
    (s): Pair => {
      const { u, q } = frame(
        at(s, side * hortensiaWalk.half, axis),
        mimosaAxis,
      );
      return [u, q];
    },
  );
// The return radii and pavement widths are estimates constrained by
// the footprints, the crossing and the sweep of line 35.
const lines: Pair[][] = [
  [
    end(0, 1),
    [13, -51.52],
    [-8.75, -51.91],
    [-11.46, -52.73],
    [-13.53, -54.78],
    [-14.64, -57.5],
    [-15.72, -64],
    [-17.01, -74],
    [-17.81, -83],
    end(1, 1),
  ],
  [
    end(1, -1),
    [-24.09, -83],
    [-23.62, -74],
    [-23.08, -65],
    [-23.13, -59.2],
    [-23.67, -57.76],
    [-25, -56.48],
    ...bank(1),
    end(2, 1),
  ],
  [
    end(2, -1),
    ...bank(-1).reverse(),
    [-25.12, -49.17],
    [-23.12, -47.87],
    [-21.81, -46.39],
    [-21.33, -44.12],
    [-20.74, -37.4],
    end(3, -1),
  ],
  [
    end(3, 1),
    [-14.36, -37.6],
    [-14.43, -42.25],
    [-14, -44.46],
    [-12.56, -46.42],
    [-10.31, -47.57],
    [-7.4, -47.84],
    [12, -47.5],
    end(0, -1),
  ],
];
// Walk each kerb with the carriageway on the left. The deck extrudes
// its paving along the right normal, irrespective of polygon winding.
export const nardoRims = lines.map((row) => {
  const line = row.slice().reverse();
  return [
    relative(...line[0]),
    ...line.slice(1).flatMap(([s, t], i) => {
      const [a, b] = line[i],
        n = Math.ceil(Math.hypot(s - a, t - b) / 0.74);
      return Array.from({ length: n }, (_, j) =>
        relative(blend(a, s, (j + 1) / n), blend(b, t, (j + 1) / n)),
      );
    }),
  ];
});
export const nardoOutline = nardoRims.slice().reverse().flat();

// The bus runs along Nardo. Take its longitudinal grade through the
// junction, easing both side-road crowns to zero before the swept turn.
const nardo = (q: number) => -18.62 + 0.074 * (q + 49.92);
const street = (u: number) =>
  -49.91 +
  0.0126 * (u + 18.62) -
  2.94 * ease(u, -15, -33) +
  0.09 * Math.min(0, u + 33);
const main = groundProfile<Network>(-80, -20, (q) =>
  at(nardo(q), q, mimosaAxis),
);
const side = groundProfile<Network>(-55, 25, (u) =>
  at(u, street(u), mimosaAxis),
);
export function nardoHeight(net: Network, u: number, q: number, base: number) {
  if (u < -55 || u > 22 || q < -79 || q > -19) return base;
  const offset = u - nardo(q),
    across = q - street(u),
    x = Math.abs(offset),
    y = Math.abs(across);
  const a = ease(x, 9, 4) * ease(q, -79, -66) * ease(q, -19, -34);
  const b = ease(y, 8.5, 4.1) * ease(u, -55, -43) * ease(u, 22, 11);
  if (!a && !b) return base;
  const crown = (d: number) => (Math.hypot(d, 0.83) - 0.83) * 0.015;
  const straight = interpolate(main(net), q) - crown(offset) * ease(y, 4, 11);
  const turn = interpolate(side(net), u) - crown(across) * ease(x, 4, 12);
  // A direct crossfade between two absolute heights produces a steep
  // lip on the descent from Violeta. Join the centreline elevations
  // with prescribed slopes instead. Keep the crossfall independent.
  const path = side(net);
  let link = turn;
  const span = 26,
    start = -18.62,
    finish = start + span;
  if (u >= start && u < finish) {
    const t = (u - start) / span,
      h = 1 - t;
    const derivative =
      interpolate(path, finish + 0.5) - interpolate(path, finish - 0.5);
    const surface =
      blend(straight, interpolate(path, finish), t * t * (3 - 2 * t)) -
      span * h * t * t * derivative;
    link = surface - crown(across) * ease(x, 4, 12);
  }
  const along = u >= start ? 1 : ease(u, start, start - 17);
  const surface = blend(
    straight,
    link,
    blend(along, ease(x, 9, 17), ease(y, 3.8, 16)),
  );
  return blend(base, surface, Math.max(a, b));
}

// Round the 6.4 degree change of bearing right at the crossing. Use
// distance on the original links so the graph station remains stable.
const first = Math.atan2(-8.2, 9.9),
  last = Math.atan2(-75.7, 73);
const u1 = Math.cos(first),
  v1 = Math.sin(first),
  u2 = Math.cos(last),
  v2 = Math.sin(last);
export function hortensiaPose(
  p: { x: number; z: number; yaw: number },
  i: number,
) {
  const s = (p.x - node.x) * Math.cos(p.yaw) + (p.z - node.z) * Math.sin(p.yaw);
  const d = 2;
  if (i === 159651 ? s <= -d : s >= d) return p;
  const t = (s + d) / (2 * d),
    h = 1 - t;
  return {
    x: node.x + d * (t * t * u2 - h * h * u1),
    z: node.z + d * (t * t * v2 - h * h * v1),
    yaw: Math.atan2(h * v1 + t * v2, h * u1 + t * u2),
  };
}
