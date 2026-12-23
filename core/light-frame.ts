import { axis as street, incoming } from "./central-walk.json";
import data from "./signals.json";
import walks from "./avenue-walk.json";
import type { Point, Pose } from "./network.ts";

export const { plan } = data;
// Retain the identity of each signal site for the timing and road indices.
export const sites = data.sites.map((s, i) => {
  if (i !== 1 && i !== 2) return s;
  const survey = walks[i - 1];
  return { ...s, stop: survey.bars[survey.stop].u };
});
export const [central, feloWest, feloEast, escaleritasWest, escaleritasEast] =
  sites;
export type Site = (typeof sites)[number];
// Project each imported road segment into the frame of the traffic light.
export function centralAxis(u: number) {
  if (u < street[0][0]) return street[0][1] + (u - street[0][0]) * incoming;
  let i = 1;
  while (i < street.length - 1 && street[i][0] < u) i++;
  const [a, q] = street[i - 1],
    [b, r] = street[i];
  return q + ((u - a) * (r - q)) / (b - a);
}
export function centralLip(u: number, side: number) {
  return 5.33 + side * centralAxis(u);
}
export function frame(p: Point, s: Pose = central) {
  const c = Math.cos(s.yaw),
    d = Math.sin(s.yaw),
    x = p.x - s.x,
    z = p.z - s.z;
  return { u: c * x + d * z, q: c * z - d * x };
}
export function at(u: number, q: number, s: Pose = central) {
  const c = Math.cos(s.yaw),
    d = Math.sin(s.yaw);
  return { x: s.x + c * u - d * q, z: s.z + d * u + c * q, yaw: s.yaw };
}
