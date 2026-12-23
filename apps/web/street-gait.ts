import type { Walker } from "../../core/crossing.ts";
import { indexPaint } from "../../core/markings.ts";
import type { Point } from "../../core/network.ts";
import { plazaWalks, plazaMarks } from "../../core/barranco.ts";
import {
  gardenWalk,
  reinaWalk,
  reinaSlab,
  reinaPaint,
} from "../../core/reina.ts";
import { at, frame } from "../../core/light-frame.ts";

// Local metres. A complete cycle has two advances of 64 cm. The
// overlapping support intervals leave 6.4 cm of double support.
export const cycleLength = 1.28;
const reach = 0.352;
const half = cycleLength / 2;
const landings = [gardenWalk, reinaWalk, ...plazaWalks];
const stripes = indexPaint([...reinaPaint, ...plazaMarks]);
// The renderer raises the marking mesh by 16 mm to keep it clear of
// the underlying triangles. This offset never changes tyre physics.
export function crossingLevel(point: Point, crossing: typeof gardenWalk) {
  const depth = Math.abs(frame(point, crossing.axis).q) - crossing.half;
  if (depth > 0) return reinaSlab(0, depth);
  return depth > -0.065 || stripes(point.x - 46365.48, point.z - 10128.6)
    ? 0.018
    : 0.002;
}
export type Support = (forward: number, lateral: number) => number;
export function crossingGround(
  p: Walker,
  height: (x: number, z: number) => number,
  origin: number,
): Support | undefined {
  const crossing = landings.find((w) => w.node === p.crossingNode);
  if (!crossing) return;
  return (forward, lateral) => {
    const point = at(forward, lateral, p);
    return height(point.x, point.z) + crossingLevel(point, crossing) - origin;
  };
}

// A stance is attached to a world station, even if the render pool was
// recycled or simulation time advanced by several ticks. The swing foot
// leaves and reaches the ground with zero world velocity.
export function shoe(
  distance: number,
  side: number,
  walking: boolean,
  width: number,
  height: number,
  ground?: Support,
) {
  const offset = side > 0 ? half : 0;
  const last =
    Math.floor((distance - offset + reach) / cycleLength) * cycleLength +
    offset;
  const release = Math.max(0, last + reach);
  const land = last + cycleLength - reach;
  const t = walking
    ? Math.max(0, Math.min(1, (distance - release) / (land - release)))
    : 0;
  const ease = t * t * (3 - 2 * t);
  const travel = walking
    ? Math.max(0, last) * (1 - ease) + (last + cycleLength) * ease - distance
    : 0;
  const wave = Math.sin(Math.PI * t) ** 2;
  const pitch = wave * (-0.13 - 0.34 * Math.cos(Math.PI * t));
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  // Rotate both components of the ankle-to-sole offset about local X.
  const soleZ = -travel - 0.046 * cos - 0.072 * sin;
  // Interpolate the two fixed supports during swing. Sampling under
  // a moving foot would make it bob as it passes above every stripe.
  let surface = 0;
  if (ground) {
    const lateral = side * 0.092 * width;
    if (t > 0 && t < 1) {
      const start = ground(Math.max(0, last) - distance + 0.046, lateral);
      const end = ground(last + cycleLength - distance + 0.046, lateral);
      surface = (start + (end - start) * ease) / height;
    } else surface = ground(-soleZ, lateral) / height;
  }
  const clearance = wave * (0.069 + 0.026 * Math.cos(Math.PI * t));
  // Distance from the centre of an inclined ellipsoid to the road.
  const soleY = surface + clearance + Math.hypot(0.023 * cos, 0.15 * sin);
  return {
    pitch,
    soleZ,
    soleY,
    surface,
    ankleY: soleY + 0.072 * cos - 0.046 * sin,
    ankleZ: -travel,
    upperY: soleY + 0.052 * cos,
    upperZ: soleZ + 0.052 * sin,
  };
}

export const legLength = 0.85;
export function streetGait(
  distance: number,
  walking: boolean,
  width: number,
  height: number,
  ground?: Support,
) {
  const left = shoe(distance, -1, walking, width, height, ground);
  const right = shoe(distance, 1, walking, width, height, ground);
  const wave = walking ? Math.sin((2 * Math.PI * distance) / cycleLength) : 0;
  const free = 0.94 + (left.surface + right.surface) / 2 - 0.059 * wave * wave;
  // Limit pelvis travel before solving either knee. Leave a small bend
  // with both feet in contact to avoid hyperextension at heel strike.
  const limit = (s: typeof left) =>
    s.ankleY + Math.sqrt((legLength - 0.002) ** 2 - s.ankleZ ** 2);
  return { left, right, hip: Math.min(free, limit(left), limit(right)) };
}
