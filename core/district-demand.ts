import type { Point } from "./network.ts";

// Scenario estimates, not measured origin/destination counts. Choose a
// departure timetable once, so time-lapse and pausing cannot spawn cars.
export type District = "mall" | "park" | "hoya" | "guillermo";
export function activity(zone: District, hour: number) {
  if (hour < 6 || hour >= 23) return 0;
  if (zone === "mall")
    return hour >= 16 && hour < 21 ? 3 : hour >= 10 && hour < 22 ? 2 : 1;
  if (zone === "park")
    return (hour >= 17 && hour < 21) || (hour >= 10 && hour < 13)
      ? 3
      : hour >= 8 && hour < 22
        ? 2
        : 1;
  return (hour >= 7 && hour < 9.5) ||
    (hour >= 13 && hour < 15.5) ||
    (hour >= 17 && hour < 19.5)
    ? 3
    : hour < 21
      ? 2
      : 1;
}
// Use the midpoint of the actual walk, never the player's location.
// Keep the surrounding pavements at their normal spacing.
export function footfall(p: Point, hour: number) {
  const zone: District | undefined =
    Math.hypot(p.x - 45249, p.z - 12045) < 240
      ? "mall"
      : Math.hypot(p.x - 45513, p.z - 11270) < 215
        ? "park"
        : Math.hypot(p.x - 45811, p.z - 11409) < 173
          ? "hoya"
          : Math.hypot(p.x - 46482, p.z - 10207) < 135
            ? "guillermo"
            : undefined;
  return zone ? activity(zone, hour) : 0;
}
// Additional departures on existing closed itineraries, in both
// directions. The signed leg also guards against a changed route file.
const corridors: readonly [District, number, number[]][] = [
  ["hoya", 20021, [1190, 4785, 506]],
  ["hoya", -20021, [4441, 6725]],
  ["mall", 19417, [1741, 1993, 4025]],
  ["mall", 19422, [229, 397, 4991]],
  ["park", 211669, [1621, 4189, 4832]],
  ["park", 56557, [220, 1092, 1587]],
  ["guillermo", -76365, [52, 7731, 8719]],
  ["guillermo", 76365, [7993, 9496, 3732]],
  // Both carriageway directions between the two crossings by the vacant lot.
  // Keep the new slots last to preserve every existing driver's timetable.
  ["hoya", 26556, [5481, 7919, 4832]],
  ["hoya", -26556, [2671, 4912, 9019]],
];
export type Departure = {
  slot: number;
  route: number;
  edge: number;
  eta: number;
};
export function departures(
  count: number,
  part: number,
  hour: number | undefined,
  seed: number,
) {
  const result = new Map<number, Departure>();
  if (hour === undefined || !Number.isFinite(hour) || part <= 0) return result;
  for (const [j, [zone, edge, ids]] of corridors.entries()) {
    const bands = activity(zone, hour);
    // One extra pair in quieter periods. At the busiest time, space the
    // next arrivals well upstream of the junction. Density zero stays empty.
    const n = Math.round(bands * part);
    for (let k = 0; k < n; k++) {
      const slot = count + j * 3 + k;
      const mix = Math.imul(seed + slot * 127, 0x9e3779b1) >>> 0;
      const route = ids[((seed >>> 0) + k) % ids.length];
      if (route >= count) continue;
      result.set(slot, {
        slot,
        route,
        edge,
        eta: k * 17 + (j % 2 ? 4 : -3) + (mix / 4294967296 - 0.5) * 8,
      });
    }
  }
  return result;
}
