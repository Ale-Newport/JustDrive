import { clamp, type Point, type Network } from "./network.ts";

type Model = Pick<Network, "groundHeight" | "residentHeight">;
const diameter = 2 * 6371000;
const degrees = 180 / Math.PI;
// USNO mean angular semidiameter, in degrees. Geometric sun, no refraction.
export const radius = 16 / 60;
export function disc(clearance: number) {
  const u = clamp(clearance / radius, -1, 1);
  return (Math.acos(-u) + u * Math.sqrt(1 - u * u)) / Math.PI;
}
export function ridge(
  net: Model,
  p: Point,
  eye: number,
  dx: number,
  dz: number,
  start: number,
  end: number,
  detail = false,
) {
  // The horizon over open water is the tangent from the observer to the sea.
  let distance = Math.sqrt(Math.max(0, eye) * diameter);
  let slope = (-2 * distance) / diameter;
  for (
    let d = start;
    d < end;
    d += detail ? Math.min(20, Math.max(4, d * 0.002)) : Math.max(30, d * 0.006)
  ) {
    const x = p.x + dx * d,
      z = p.z + dz * d;
    if (x < 0 || z < 0 || x > 56000 || z > 56000) break;
    // Near slopes use only the guaranteed interior of streamed MDT tiles.
    const h = d < 1600 ? net.groundHeight(x, z) : net.residentHeight(x, z);
    const m = (h - eye) / d - d / diameter;
    if (m > slope) {
      slope = m;
      distance = d;
    }
  }
  return { slope, distance };
}
export function solarHorizon(
  net: Model,
  p: Point,
  eye: number,
  sun: Point & { altitude: number },
) {
  const length = Math.hypot(sun.x, sun.z) || 1;
  const { slope, distance } = ridge(
    net,
    p,
    eye,
    sun.x / length,
    sun.z / length,
    20,
    80000,
    true,
  );
  const angle = Math.atan(slope) * degrees;
  return { angle, distance, visible: disc(sun.altitude - angle) };
}
// The maximum terrain angle includes the tangent to the open sea. Below
// that lower bound even the top of the disc is hidden. In the night view
// only a diagnostic reading of the crest needs to walk the entire raster.
export function viewHorizon(
  net: Model,
  p: Point,
  eye: number,
  sun: Point & { altitude: number },
) {
  const tangent =
    Math.atan((-2 * Math.sqrt(Math.max(0, eye) * diameter)) / diameter) *
    degrees;
  if (sun.altitude - tangent > -radius) return solarHorizon(net, p, eye, sun);
  // A car moves between the draw and a later diagnostic inspection.
  const origin = { x: p.x, z: p.z };
  const light = { x: sun.x, z: sun.z, altitude: sun.altitude };
  let crest: ReturnType<typeof solarHorizon> | undefined;
  const sample = () => (crest ??= solarHorizon(net, origin, eye, light));
  return {
    visible: 0,
    get angle() {
      return sample().angle;
    },
    get distance() {
      return sample().distance;
    },
  };
}
