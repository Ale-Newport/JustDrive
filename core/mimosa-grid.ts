import { at } from "./light-frame.ts";
import type { Point } from "./network.ts";
import survey from "./mimosa.json";
const [x, z, bearing] = survey.axis;
export const mimosaAxis = { x, z, yaw: (bearing * Math.PI) / 180 };
export const mimosaCentre = { x: 45770, z: 9960, radius: 0 };
export const local = (p: Point): [number, number] => [
  p.x - mimosaCentre.x,
  p.z - mimosaCentre.z,
];
export const relative = (s: number, q: number) => local(at(s, q, mimosaAxis));
