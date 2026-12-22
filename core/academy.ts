import { distance, clamp, type Network, type Point } from "./network.ts";
import { applies, controlled } from "./traffic.ts";
import { cars, shift, type Vehicle, type Input } from "./vehicle.ts";

export type LessonSite = { edge: number; t: number; grade?: number };
export const requiresSite = (i: number) =>
  [10, 11, 12, 13, 14, 15, 17, 18, 19, 20].includes(i);

// Prefer a compatible approach near the chosen district. A lane centre and
// grade are estimates. Candidates are never marked as verified exam locations.
export function nearbySite(
  net: Network,
  origin: Point,
  lesson: number,
): LessonSite | undefined {
  if (!requiresSite(lesson)) return;
  if (lesson === 17 && !net.heights)
    throw Error("Falta el relieve para calcular la pendiente");
  const limit = lesson === 17 ? 1700 : 5500;
  let best = Infinity,
    site: LessonSite | undefined;
  for (const id of net.near(origin.x, origin.z, limit)) {
    const way = net.way(id),
      length = net.len(id);
    if (
      length < 22 ||
      way[9] ||
      way[8] ||
      Object.keys(way[12]).some((k) => k.includes("conditional"))
    )
      continue;
    if (lesson === 17 && (length < 40 || way[3] < 4 || way[3] > 7)) continue;
    if (lesson === 15 && way[3] !== 8) continue;
    if (lesson === 14 && (!way[4] || way[5] < 2)) continue;
    if (lesson === 18 && way[3] !== 3) continue;
    if (lesson === 19 && way[3] !== 0) continue;
    const projected = net.project(origin, id);
    if (projected.d > Math.min(best, limit)) continue;
    for (const edge of way[4] ? [id] : [id, -id]) {
      const control = applies(net, edge);
      if (lesson === 11 && !controlled(control)) continue;
      if (lesson === 12 && control?.[2] !== "give_way") continue;
      if (lesson === 10 && net.choices(edge).length < 2) continue;
      if (lesson === 13 && !net.choices(edge).some((i) => net.way(i)[9]))
        continue;
      if (lesson === 20 && !net.choices(edge).some((i) => net.way(i)[8] < 0))
        continue;
      const approach = clamp(1 - 37 / length, 6 / length, 1 - 12 / length);
      for (
        let offset = lesson === 17 ? 9 : length * approach;
        offset <= length - 12 + 0.0001;
        offset += lesson === 17 ? 5 : length
      ) {
        if (lesson === 17 && offset + 20 > length) break;
        const t = offset / length,
          p = net.point(edge, t, true);
        const d = distance(p, origin);
        if (d > limit || d >= best) continue;
        if (lesson === 17) {
          const grades = [0, 5, 10, 15].map(
            (m) =>
              net.contactPlane(
                net.point(edge, t + m / length, true),
                edge,
                cars[1],
              ).grade,
          );
          if (grades.some((g) => g < 0.045 || g > 0.105)) continue;
          if (Math.abs(net.contactPlane(p, edge, cars[1]).bank) > 0.035)
            continue;
          site = { edge, t, grade: grades[0] };
        } else site = { edge, t };
        best = d;
      }
    }
  }
  return site;
}

// Manual compact on the selected approach. Reduce throttle before the ten
// metre marker so the stopping phase fits in the same straight.
export function demonstrateHill(
  c: Vehicle,
  u: Input,
  t: number,
  progress: number,
) {
  const stopping = progress >= 10;
  u.hand = t < 2.75 || (stopping && Math.abs(c.v) < 0.02);
  u.brake = stopping ? 0.63 : 0;
  u.gas = stopping
    ? 0
    : progress > 8
      ? 0.12
      : clamp((t - 1.81) * 1.6, 0, c.v > 3.1 ? 0.35 : 0.64);
  u.clutch = stopping
    ? 1
    : clamp((t - 0.3) * 2.5, 0, 1) * clamp(1 - (t - 2.27) * 0.73, 0, 1);
  if (t > 1.18 && !c.gear) shift(c, 1, u.clutch);
  return t < 1.18
    ? "Pisa el embrague"
    : t < 1.81
      ? "Engrana primera"
      : t < 2.75
        ? "Da gas y busca el punto de fricción"
        : t < 3.7
          ? "Suelta el freno de mano"
          : "Avanza hasta los 10 m";
}
