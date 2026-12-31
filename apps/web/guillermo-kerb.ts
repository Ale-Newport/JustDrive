import type { Pair } from "../../core/pilar.ts";
import { bendRim, eastWalk } from "../../core/guillermo-parking.ts";

// A shared corner is the intersection of both lines parallel to the
// kerb, at unit offset. Multiplying it by the width of the bevel or cap
// keeps both edges continuous, including across sector boundaries.
function inward(rim: Pair[]) {
  const end = rim.length - 1,
    closed = rim[0] === rim[end];
  const directions = rim.slice(1).map(([x, z], i) => {
    const dx = x - rim[i][0],
      dz = z - rim[i][1],
      length = Math.hypot(dx, dz);
    return [dz / length, -dx / length];
  });
  return rim.map((_, i): Pair => {
    const [x, z] = directions[i - 1] ?? directions[closed ? end - 1 : 0];
    const [u, v] = directions[i] ?? directions[closed ? 0 : end - 1];
    const dot = 1 + x * u + z * v;
    return [(x + u) / dot, (z + v) / dot];
  });
}

// Stop the infill inside the stone so it cannot cover the bevel. Leave
// overlap where the sidewalk is triangulated on an independent grid.
export const overlapStart = 0.066;
export const curbCourses = [eastWalk, bendRim].map((rim) => {
  const offsets = inward(rim);
  const fill = rim.map(([x, z], i): Pair => [
    x + overlapStart * offsets[i][0],
    z + overlapStart * offsets[i][1],
  ]);
  return { rim, offsets, fill };
});
export const capWidth = 0.184;
export const bevelWidth = 0.022;
export const bevelDrop = 0.016;
