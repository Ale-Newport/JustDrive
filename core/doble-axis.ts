import survey from "./diego-norte.json";
import { diegoPoint, diegoAxis } from "./diego.ts";
import { frame, at } from "./light-frame.ts";
import type { Point } from "./network.ts";
// Rotate around the road crossing. Keep the chainage of the school and
// the miniroundabout to within a metre without shearing either zebra.
export const dobleAxis = at(-257.47, -4.46, {
  ...diegoPoint(257.47, 4.46),
  yaw: diegoAxis.yaw + survey.milliradians / 1000,
});
export const doblePoint = (u: number, q: number) => at(u, q, dobleAxis);
export const dobleFrame = (p: Point) => frame(p, dobleAxis);
