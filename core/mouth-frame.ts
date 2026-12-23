import axis from "./pirez-fork.json";
import { at, frame } from "./light-frame.ts";
import survey from "./alferez-mouth.json";
import { blend, ease, interpolate } from "./profile.ts";

export { survey as mouthSurvey };
// Section shared with the northern arm of Avenida de La Feria, 6.38 m
// into edge 56419. The axis of the white line is offset from the OSM way.
export const exitCut = 6.38;
export const mouthSeam = {
  ...at(exitCut, 0, { x: 46050.3, z: 10873.1, yaw: Math.atan2(25.1, -2.5) }),
  west: 5.15,
  east: 5.69,
  line: 0.236,
};
const [old, prior, ma] = survey.flights;
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const sides = old.island.map((p, i) =>
  p!.map((x, j) => 0.5 * (x + prior.island[i]![j])),
);
export const mouthNose = mean(
  [old, prior].map((f) => Math.max(...f.toe.map((p) => p[1]))),
);
// The physical divider tapers between the two kerbs, finishing in a
// half ellipse. The asphalt grids reach precisely the same vertex.
const left = sides.at(-1)![1],
  right = sides.at(-1)![2];
export const noseQ = (left + right) * 0.5;
export const mouthRoot = 17.58;
function flank(i: number) {
  const slope = (sides[16][i] - sides[2][i]) / 7;
  const curve = [
    ...sides
      .filter((_, k) => k % 4 === 0)
      .map(([u]) => {
        const value = mean(
          sides
            .filter((p) => Math.abs(p[0] - u) <= 0.5)
            .map((p) => p[i] - slope * (p[0] - u)),
        );
        return [u, value, slope];
      }),
    [26.5, sides.at(-1)![i], 0],
  ];
  const start = i === 1 ? -7.63 : -4.029;
  return (s: number) => {
    if (s >= 26.5)
      return (
        noseQ +
        (sides.at(-1)![i] - noseQ) *
          Math.sqrt(Math.max(0, 1 - ((s - 26.5) / (mouthNose - 26.5)) ** 2))
      );
    return blend(start, interpolate(curve, s), ease(s, mouthRoot, 19.65));
  };
}
export const islandEast = flank(1),
  islandWest = flank(2);
export const mouthCuts = [
  ...Array.from(
    { length: 44 },
    (_, j) => mouthRoot + ((26.5 - mouthRoot) * j) / 43,
  ),
  ...Array.from(
    { length: 14 },
    (_, j) => 26.5 + (mouthNose - 26.5) * Math.sin(((j + 1) * Math.PI) / 28),
  ),
];
export const mouthWestStart = 5.81;
export const centreOffset = (s: number) => {
  const samples = old.centre.filter(([t]) => Math.abs(t - s) < 1.55);
  return samples.length ? mean(samples.map((p) => p[1])) : 0;
};

// Only interior cells with green cover on two independent flights.
export const mouthBeds = survey.garden.cells.filter(
  ([, q, ...reads]) =>
    q <= -10 && q >= -12 && reads.filter((x) => x >= 0.25).length >= 2,
);
export const mouthAxis = { ...axis.site, yaw: Math.atan2(33.8, -3.9) };
export const mouthDashes: number[][] = [],
  feriaDashes: number[][] = [];
const offsets = survey.curve.map(([u, q], i, a) => {
  const lo = a[Math.max(0, i - 1)],
    hi = a[Math.min(i + 1, a.length - 1)];
  return [u, q, (hi[1] - lo[1]) / (hi[0] - lo[0])];
});
for (const k of ["east", "west"] as const) {
  for (const [j, s] of old[k].entries()) {
    const m = s ?? prior[k][j] ?? ma[k][j];
    const t = m?.[0] ?? (j < 9 ? 20.2 + 1.93 * j : 37.53 + 1.99 * (j - 9));
    const w = Math.min(1.2, m?.[1] ?? 0.968);
    const a = t - w / 2,
      b = t + w / 2;
    const line = (u: number) =>
      k === "west" ? 4.78 - 0.038 * u : interpolate(offsets, u);
    // Clip paint against the exact oblique joint. Each shader uses its
    // own local coordinates, even when a dash straddles the boundary.
    const q = line(a),
      r = line(b);
    const x = frame(at(a, q, mouthAxis), mouthSeam).u,
      y = frame(at(b, r, mouthAxis), mouthSeam).u;
    if (y <= 0) mouthDashes.push([a, q, b, r]);
    else if (x >= 0) feriaDashes.push([a, q, b, r]);
    else {
      const t = -x / (y - x),
        v = blend(a, b, t),
        m = blend(q, r, t);
      mouthDashes.push([a, q, v, m]);
      feriaDashes.push([v, m, b, r]);
    }
  }
}
