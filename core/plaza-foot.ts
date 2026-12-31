import { plazaPoint, plazaWalks } from "./barranco.ts";
import survey from "./reina-oeste.json";
import { at } from "./light-frame.ts";
import type { Walker } from "./crossing.ts";
import type { Pose } from "./network.ts";
import { walkLeg } from "./walker-motion.ts";
import { walkMotion, type WalkTrip } from "./walk-motion.ts";

// The outer ends of the two short zebras face the post box and the
// strip between the planted bed and the bend. Stop before the box,
// and keep the second itinerary outside the raised garden boundary.
export const plazaPaths = plazaWalks.map((w, i) => {
  const landing = at(0, w.half + 0.82, w.axis);
  const end =
    i === 0
      ? plazaPoint(survey.post[0], survey.post[1])
      : plazaPoint(-239.27, -2.36);
  const dx = end.x - landing.x,
    dz = end.z - landing.z;
  const length = Math.hypot(dx, dz) - (i === 0 ? 0.94 : 0);
  const outward = { ...landing, yaw: Math.atan2(dz, dx) };
  const back = { ...at(length, 0, outward), yaw: outward.yaw + Math.PI };
  const angle = w.axis.yaw + Math.PI / 2 - outward.yaw;
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  return { outward, back, length, turn, node: w.node };
});

export type PlazaPath = (typeof plazaPaths)[number];
type Trip = {
  start: number;
  direction: number;
  out?: WalkTrip;
  back?: WalkTrip;
};
type Body = Pose & { v?: number; bus?: number };
const speed = 1.24;
export function plazaApproach(
  path: PlazaPath,
  trip: Trip,
  time: number,
  player: Body,
  cars: Body[],
  buses: Body[],
): Walker | undefined {
  const { length } = path;
  const depart = trip.start - length / speed;
  const leaving = !!trip.out;
  if (!leaving && (trip.direction !== -1 || time < depart)) return;
  const pose = leaving ? path.outward : path.back;
  const motion = walkMotion(
    leaving ? trip.out! : (trip.back ??= { depart }),
    time,
    pose,
    length,
    speed,
    player,
    cars,
    buses,
  )!;
  if (motion.distance >= length) {
    if (leaving) trip.out = undefined;
    return;
  }
  return walkLeg(
    {
      ...at(motion.distance, 0, pose),
      walking: motion.velocity > 0,
      progress: motion.distance / length,
      distanceWalked: motion.distance,
      leg: {
        length,
        distance: motion.distance,
        turn: leaving ? 0 : path.turn,
        footway: path.node,
        pace: motion.velocity / speed,
        gaze: motion.gaze,
        stance: motion.stance,
        check: motion.check,
      },
    },
    length,
    speed,
    motion,
  );
}
