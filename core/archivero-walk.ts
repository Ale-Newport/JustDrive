import type { Pose } from "./network.ts";
import type { Walker } from "./crossing.ts";
import { rest, type Rest } from "./rest-walk.ts";
import { at, frame } from "./light-frame.ts";
import {
  archAxis,
  archIn,
  archOut,
  archLevel,
  archMedian,
} from "./archivero.ts";
import { walkMotion, type WalkTrip } from "./walk-motion.ts";

type Body = Pose & { v?: number; bus?: number };
type Trip = WalkTrip & { start: number; direction: number; leg: number };
const pace = 1.31,
  landing = 0.86;
// The painted areas do not touch. Release one carriageway before
// walking across the median, then look again at the opposite traffic.
export class ArchPromenade {
  private trip?: Trip;
  resting?: Rest;
  constructor(private pair = [archIn, archOut]) {}
  tick(
    time: number,
    player: Body,
    cars: Body[],
    buses: Body[],
    requested: Set<number>,
    occupied: Set<number>,
  ): Walker | undefined {
    this.resting = undefined;
    const here = frame(player, archAxis);
    const [incoming, outgoing] = this.pair,
      archU = incoming.station;
    if (Math.hypot(here.u - archU, here.q - archMedian) > 79) {
      this.trip = undefined;
      return;
    }
    const trip = (this.trip ??= {
      start: time + 3.4,
      direction: here.q > archMedian ? -1 : 1,
      leg: 0,
    });
    const { leg, direction } = trip;
    const a = direction > 0 ? outgoing : incoming,
      b = direction > 0 ? incoming : outgoing;
    const road = leg === 0 ? a : b;
    const points = [
      a.mid - direction * (a.half + landing),
      a.mid + direction * (a.half + landing),
      b.mid - direction * (b.half + landing),
      b.mid + direction * (b.half + landing),
    ];
    const origin = at(archU, points[leg], archAxis);
    origin.yaw += (direction * Math.PI) / 2;
    if (!leg && time < trip.start) {
      this.resting = rest(
        { ...origin, elevation: archLevel(origin) },
        trip.start - 14,
        trip.start,
      );
      return;
    }
    const length = Math.abs(points[leg + 1] - points[leg]);
    const asphalt = leg !== 1;
    if (asphalt && time >= trip.start) requested.add(road.node);
    const unsafe = (p: Body) => {
      const { u, q } = frame(p, road.axis);
      const bus = p.bus !== undefined;
      if (Math.abs(q) > road.half + (bus ? 1.5 : 1.04)) return false;
      const v = (p.v ?? 0) * Math.cos(archAxis.yaw - p.yaw);
      const margin = bus ? 7.46 : 4.7;
      return (
        Math.abs(u) < margin ||
        (v * u < 0 && Math.abs(u) < margin + 0.77 * Math.abs(v) + (v * v) / 5)
      );
    };
    if (
      trip.depart === undefined &&
      time >= trip.start + (asphalt ? 1 : 0) &&
      (!asphalt ||
        (!unsafe(player) && !cars.some(unsafe) && !buses.some(unsafe)))
    )
      trip.depart = time;
    if (asphalt && trip.depart !== undefined) occupied.add(road.node);
    const motion = walkMotion(
      trip,
      time,
      origin,
      length,
      pace,
      player,
      cars,
      buses,
    );
    const distance = Math.min(length, motion?.distance ?? 0);
    const p = at(distance, 0, origin);
    const node = road.node;
    if (distance >= length)
      this.trip =
        leg === 2
          ? { start: time + 14, direction: -direction, leg: 0 }
          : { start: time, direction, leg: leg + 1 };
    return {
      ...p,
      walking: !!motion && motion.velocity > 0,
      elevation: archLevel(p),
      progress: distance / length,
      distanceWalked: distance,
      crossingNode: asphalt ? node : undefined,
      leg: {
        length,
        distance,
        turn: 0,
        footway: asphalt ? undefined : node,
        pace: motion && motion.velocity / pace,
        stance: motion?.stance,
        check: motion?.check,
        gaze: motion?.gaze,
      },
    };
  }
}
