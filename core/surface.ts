import { patchHalfLength, pavingArea, type coverage } from "./paint-area.ts";
import crossing from "./hoya-crossing.json";
import type { Point } from "./network.ts";

// Simulation parameters. OSM identifies a material, not measured adhesion.
// Peak friction, coasting deceleration (m/s²), relief amplitude (m).
export const surfaces = {
  asphalt: { dry: 0.97, wet: 0.61, coast: 0.116, height: 0 },
  concrete: { dry: 0.92, wet: 0.58, coast: 0.126, height: 0.002 },
  paving: { dry: 0.82, wet: 0.49, coast: 0.195, height: 0.005 },
  cobbles: { dry: 0.75, wet: 0.43, coast: 0.25, height: 0.011 },
  track: { dry: 0.72, wet: 0.51, coast: 0.28, height: 0.009 },
  gravel: { dry: 0.63, wet: 0.47, coast: 0.395, height: 0.014 },
  dirt: { dry: 0.64, wet: 0.37, coast: 0.36, height: 0.017 },
  mud: { dry: 0.44, wet: 0.29, coast: 0.62, height: 0.021 },
  paint: { dry: 0.86, wet: 0.44, coast: 0.116, height: 0 },
} as const;
export type Material = keyof typeof surfaces;
export type Patch = {
  material: Material;
  height: number;
  paintShare?: number;
  gravelShare?: number;
  pavingShare?: number;
  drainShare?: number;
  paintBase?: "concrete" | "asphalt";
  // Fraction of rain exposure at a wheel (one in the open).
  rain?: number;
  rise?: number;
  grade?: number;
  bank?: number;
};

// Area-weighted peak adhesion. The full tyre solver further accounts for
// load, slip, roughness and hydrodynamic lift.
export function patchGrip(
  patch: Patch | undefined,
  wet: boolean,
  rough = false,
) {
  const material = surfaces[patch?.material ?? "asphalt"];
  const rain = wet ? (patch?.rain ?? 1) : 0;
  const drain = patch?.drainShare;
  if (drain !== undefined) {
    const road = surfaces.asphalt;
    const dry = road.dry + drain * (0.77 - road.dry);
    const damp = road.wet + drain * (0.36 - road.wet);
    return (dry + rain * (damp - dry)) * (rough ? 0.54 : 1);
  }
  const gravel = patch?.gravelShare;
  if (gravel !== undefined) {
    const road = surfaces.asphalt,
      loose = surfaces.gravel;
    const dry = road.dry + gravel * (loose.dry - road.dry),
      damp = road.wet + gravel * (loose.wet - road.wet);
    return (dry + rain * (damp - dry)) * (rough ? 0.54 : 1);
  }
  const paving = patch?.pavingShare;
  if (paving !== undefined) {
    const road = surfaces.asphalt,
      tile = surfaces.paving,
      line = surfaces.paint;
    const paint = Math.min(1 - paving, patch?.paintShare ?? 0);
    const mix = (k: "dry" | "wet") =>
      road[k] + paving * (tile[k] - road[k]) + paint * (line[k] - road[k]);
    const dry = mix("dry");
    return (dry + rain * (mix("wet") - dry)) * (rough ? 0.54 : 1);
  }
  const fraction = patch?.paintShare;
  if (fraction !== undefined) {
    const road = surfaces[patch?.paintBase ?? "asphalt"],
      line = surfaces.paint;
    const dry = road.dry + fraction * (line.dry - road.dry);
    const damp = road.wet + fraction * (line.wet - road.wet);
    return (dry + rain * (damp - dry)) * (rough ? 0.54 : 1);
  }
  const grip =
    rain === 1
      ? material.wet
      : material.dry + (material.wet - material.dry) * rain;
  return grip * (rough ? 0.54 : 1);
}

export function roadMaterial(tag?: string): Material {
  switch (tag) {
    case "concrete":
    case "concrete:plates":
    case "concrete:lanes":
      return "concrete";
    case "paving_stones":
    case "cobblestone:flattened":
      return "paving";
    case "sett":
    case "cobblestone":
    case "unhewn_cobblestone":
      return "cobbles";
    case "compacted":
    case "fine_gravel":
      return "track";
    case "pebblestone":
    case "gravel":
      return "gravel";
    case "dirt":
    case "ground":
    case "unpaved":
      return "dirt";
    case "mud":
      return "mud";
    default:
      return "asphalt";
  }
}

export const north = { x: 45831.3, z: 11304.9 },
  south = { x: 45790.7, z: 11514 };
const length = Math.hypot(south.x - north.x, south.z - north.z);
const cos = (south.x - north.x) / length,
  sin = (south.z - north.z) / length;
export const stopBar = crossing.bars[0][0];
export const farBar = crossing.bars[1][1];
export const paint = [...crossing.bars, ...crossing.stripes];

// Keep the renderer and the tyre samples aligned in either driving direction.
export function patchAt(material: Material, p: Point, park: boolean): Patch {
  const { x, z } = p;
  if (park) {
    const u = (x - north.x) * cos + (z - north.z) * sin;
    if (u >= stopBar && u <= farBar) {
      const q = -(x - north.x) * sin + (z - north.z) * cos;
      if (paint.some(([a, b, l, r]) => u >= a && u <= b && q >= l && q <= r))
        return { material: "paint", height: 0.001 };
    }
  }
  // World-fixed texture scaled to the suspension band. The two axles
  // encounter the same undulations, even in reverse or after a restart.
  const scale = surfaces[material].height;
  const height =
    scale === 0
      ? 0
      : scale *
        (0.52 * Math.sin(x * 2.7 + z * 2.1) +
          0.31 * Math.sin(z * 5.7 - x * 4.3) +
          0.17 * Math.sin(x * 9.3 + z * 7.7));
  return { material, height };
}

// Compute elevation, both slopes and the contact area at a dropped kerb.
export function support(
  u: number,
  q: number,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
  lip: (x: number) => number,
  rise: (x: number, y: number) => number,
  paved: number,
  side = Math.sign(q),
) {
  // Integrate in tyre coordinates, including when only the leading edge
  // has reached the ramp. Simpson weights also integrate each boundary.
  // The difference between opposite edge means is the derivative of the
  // area integral, even when the centre crosses a kink in the pavement.
  const half = tread / 2,
    reach = patchHalfLength(half, scale);
  if (!(half > 0 && reach > 0)) return;
  const angle = heading + steer,
    c = Math.cos(angle),
    s = Math.sin(angle),
    a = reach * c,
    b = reach * s,
    d = half * s,
    e = half * c;
  const fl = rise(u + a + d, q + b - e),
    f = rise(u + a, q + b),
    fr = rise(u + a - d, q + b + e),
    l = rise(u + d, q - e),
    middle = rise(u, q),
    r = rise(u - d, q + e),
    bl = rise(u - a + d, q - b - e),
    back = rise(u - a, q - b),
    br = rise(u - a - d, q - b + e);
  const ahead = fl + 4 * f + fr,
    behind = bl + 4 * back + br;
  let height = (ahead + behind + 4 * (l + 4 * middle + r)) / 36;
  if (!height) return;
  let along = (ahead - behind) / (12 * reach),
    across = (fr + 4 * r + br - (fl + 4 * l + bl)) / (12 * half);
  // A steep change of slope at a garage sill can fall between the three
  // stations. Refine both axes only there and reuse the original samples.
  if (
    Math.max(Math.abs(f + back - 2 * middle), Math.abs(l + r - 2 * middle)) >
    0.004
  ) {
    const sample = (x: number, y: number) =>
      rise(u + x * a - y * d, q + x * b + y * e);
    const frontEdge = ahead - 2 * f + 4 * (sample(1, -0.5) + sample(1, 0.5));
    const rearEdge =
      behind - 2 * back + 4 * (sample(-1, -0.5) + sample(-1, 0.5));
    const centre = l + 2 * middle + r + 4 * (sample(0, -0.5) + sample(0, 0.5));
    const left = sample(-0.5, -1) + sample(0.5, -1);
    const right = sample(-0.5, 1) + sample(0.5, 1);
    const strips =
      left +
      right +
      2 * (sample(-0.5, 0) + sample(0.5, 0)) +
      4 *
        (sample(-0.5, -0.5) +
          sample(-0.5, 0.5) +
          sample(0.5, -0.5) +
          sample(0.5, 0.5));
    height = (frontEdge + rearEdge + 2 * centre + 4 * strips) / 144;
    along = (frontEdge - rearEdge) / (24 * reach);
    across =
      (fr + br - fl - bl + 2 * (r - l) + 4 * (right - left)) / (24 * half);
  }
  const cs = Math.cos(steer),
    sn = Math.sin(steer);
  patch.rise = (patch.rise ?? 0) + height;
  patch.height += height;
  patch.grade = (patch.grade ?? 0) + along * cs - across * sn;
  patch.bank = (patch.bank ?? 0) + across * cs + along * sn;
  const m = (side * (lip(u + 0.08) - lip(u - 0.08))) / 0.16;
  const share =
    paved *
    pavingArea(
      (side * q - lip(u)) / Math.hypot(1, m),
      heading + steer - Math.atan(m),
      tread,
      scale,
    );
  if (share > 0) patch.pavingShare = share;
  if (paved >= 0.5 && side * q > lip(u)) patch.material = "paving";
}

export function grateContact(
  metal: ReturnType<typeof coverage>,
  u: number,
  q: number,
  heading: number,
  patch: Patch,
  tread: number,
  steer: number,
  scale: number,
) {
  const area = (x: number, z: number) =>
    metal(x, z, heading + steer, tread, 0, scale);
  const share = area(u, q);
  if (!share) return;
  // Shallow recess under the whole contact patch. The footprint smooths
  // the edge and changes length when the suspension transfers load.
  const depth = 0.008;
  const du = ((area(u - 0.06, q) - area(u + 0.06, q)) * depth) / 0.12;
  const dq = ((area(u, q - 0.06) - area(u, q + 0.06)) * depth) / 0.12;
  const c = Math.cos(heading),
    s = Math.sin(heading);
  patch.drainShare = share;
  patch.rise = (patch.rise ?? 0) - depth * share;
  patch.height -= depth * share;
  patch.grade = (patch.grade ?? 0) + du * c + dq * s;
  patch.bank = (patch.bank ?? 0) + dq * c - du * s;
}
