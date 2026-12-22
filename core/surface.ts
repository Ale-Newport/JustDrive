import plan from "./parque.json";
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
  // Fraction of rain exposure at a wheel (one in the open).
  rain?: number;
  rise?: number;
  grade?: number;
  bank?: number;
};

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
export const stopBar = 204.32;
const marks = plan.crossing;
export const paint = [
  [stopBar, 204.74, 0.07, 3.15],
  [212.72, 213.12, -3.15, -0.07],
];
for (let q = marks.visible[0]; q < 5; q += marks.pitch)
  paint.push([marks.from, marks.to, q - 0.255, q + 0.255]);

// Keep the renderer and the tyre samples aligned in either driving direction.
export function patchAt(material: Material, p: Point, park: boolean): Patch {
  const { x, z } = p;
  if (park) {
    const u = (x - north.x) * cos + (z - north.z) * sin;
    if (u >= stopBar && u <= 213.12) {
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
