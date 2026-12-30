import { patchHalfLength } from "./paint-area.ts";
import type { WheelWake } from "./wheel-wake.ts";
import type { Material, Patch } from "./surface.ts";

// Optional training scenario in millimetres. Scattered shallow depressions
// stay in map coordinates, independent of the current render origin.
export function filmSetting(value: number) {
  return Number.isFinite(value) ? Math.min(3, Math.max(0, value)) : 0;
}
export function pond(x: number, z: number) {
  const u = x - 45831.3,
    v = z - 11304.9;
  const wave =
    Math.sin(0.91 * u + 0.21 * v) * Math.sin(0.36 * v - 0.31 * u) +
    0.36 * Math.sin(1.69 * u - 0.73 * v);
  const a = Math.min(1, Math.max(0, (wave + 0.64) / 1.44));
  return a * a * (3 - 2 * a);
}
// Integrate depression depth and displaced water at the same four
// coordinates. Multiplying two separate averages would mix water from
// the untouched side of a puddle with the track left on the other side.
function footprint(
  x: number,
  z: number,
  yaw: number,
  tread: number,
  scale: number,
  sample: typeof remainingDepth,
  wake?: WheelWake,
  height?: number,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    v = tread / (2 * Math.sqrt(3)),
    u = patchHalfLength(v, scale),
    ax = u * c,
    az = u * s,
    bx = -v * s,
    bz = v * c;
  return (
    0.25 *
    (sample(x + ax + bx, z + az + bz, wake, height) +
      sample(x - ax + bx, z - az + bz, wake, height) +
      sample(x + ax - bx, z + az - bz, wake, height) +
      sample(x - ax - bx, z - az - bz, wake, height))
  );
}

function remainingDepth(
  x: number,
  z: number,
  wake?: WheelWake,
  height?: number,
) {
  const level = 0.51 + 0.49 * pond(x, z);
  return wake ? level * (1 - wake.sample(x, z, height)) : level;
}

export function footprintPond(
  x: number,
  z: number,
  yaw: number,
  tread: number,
  scale = 1,
) {
  return footprint(x, z, yaw, tread, scale, pond);
}

const runoff = 6;
const retention: Record<Material, number> = {
  asphalt: 1,
  paint: 1,
  concrete: 0.93,
  paving: 0.64,
  cobbles: 0.52,
  track: 0.44,
  gravel: 0.27,
  dirt: 0.6,
  mud: 0.79,
};
export const pondShader = `
  vec2 rel=gcStone-vec2(31.3,504.9);
  float wave=sin(.91*rel.x+.21*rel.y)*sin(.36*rel.y-.31*rel.x)+.36*sin(1.69*rel.x-.73*rel.y);
  float basin=smoothstep(-.64,.8,wave);
  float holdGC=gcPaving.x<.5 || gcPaving.x>19.5 ? 1. :
    gcPaving.x<1.5 ? ${retention.concrete} :
    gcPaving.x<2.5 ? ${retention.paving} : ${retention.cobbles};
  float depth=gcFilm*holdGC*(.51+.49*basin)/(1.+${runoff.toFixed(1)}*gradeGC);
`;
export function filmDepth(
  mm: number,
  rain: number,
  material: Material,
  grade: number,
  bank: number,
  x: number,
  z: number,
  gravelShare?: number,
  pavingShare?: number,
) {
  return retained(
    mm,
    rain,
    material,
    grade,
    bank,
    remainingDepth(x, z),
    gravelShare,
    pavingShare,
  );
}

function retained(
  mm: number,
  rain: number,
  material: Material,
  grade: number,
  bank: number,
  fraction: number,
  gravelShare?: number,
  pavingShare?: number,
) {
  const slope = Math.hypot(grade, bank);
  return (
    (filmSetting(mm) *
      Math.max(0, Math.min(1, rain)) *
      (pavingShare !== undefined
        ? 1 - pavingShare * (1 - retention.paving)
        : gravelShare === undefined
          ? retention[material]
          : 1 - gravelShare * (1 - retention.gravel)) *
      fraction) /
    (1 + runoff * slope)
  );
}

// The physical tyre and traffic spray must sample the same patch.
export function wheelFilm(
  mm: number,
  patch: Patch | undefined,
  grade: number,
  bank: number,
  x: number,
  z: number,
  yaw: number,
  tread: number,
  scale = 1,
  wake?: WheelWake,
  height?: number,
) {
  const level = retained(
    mm,
    patch?.rain ?? 1,
    patch?.material ?? "asphalt",
    grade + (patch?.grade ?? 0),
    bank + (patch?.bank ?? 0),
    footprint(
      x,
      z,
      yaw,
      tread,
      scale,
      remainingDepth,
      wake?.size ? wake : undefined,
      height,
    ),
    patch?.gravelShare,
    patch?.pavingShare,
  );
  return level * (1 - 0.65 * (patch?.drainShare ?? 0));
}

// Lift and drag are independent of wheel spin. Use translational speed,
// including lateral motion at the hub, even when ABS locks a wheel.
// The fraction supported by water is bounded. Empirical tuning here does
// not predict a hydroplaning speed or a measured tyre characteristic.
export function waterContact(
  load: number,
  nominal: number,
  width: number,
  v2: number,
  depth: number,
) {
  if (load <= 0 || v2 <= 0 || depth <= 0) return { lift: 0, drag: 0 };
  const pressure = 500 * v2;
  const flooding = depth / (depth + 1.85);
  const area = (nominal / 222000) * Math.sqrt(load / nominal);
  const support = pressure * area * 0.56 * flooding * (width / 0.205);
  const lift = 0.75 * load * (1 - Math.exp(-support / (0.75 * load)));
  const drag = Math.min(0.09 * load, pressure * width * depth * 0.00039);
  return { lift, drag };
}
