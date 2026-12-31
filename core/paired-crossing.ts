import type { Pose } from "./network.ts";
import type { Walker } from "./crossing.ts";
import { rest, type Rest } from "./rest-walk.ts";
import { at, frame } from "./light-frame.ts";
import {
  archAxis,
  archWalks,
  highWalks,
  archLevel,
  archMedian,
} from "./archivero.ts";
import { parkingLevel, parkingWalks } from "./guillermo-parking.ts";
import { walkLeg } from "./walker-motion.ts";
import { walkMotion, type WalkTrip } from "./walk-motion.ts";

type Body = Pose & { v?: number; bus?: number };
type Trip = WalkTrip & { start: number; direction: number; leg: number };
type Road = { node: number; axis: Pose; half: number };
const pace = 1.31;

// Each road's axis goes through the centre of its own painted area.
// The link between the two landings may be oblique to both roads.
function route(roads: Road[], landing: number) {
  const points = roads.flatMap(({ axis, half }) => {
    const d = half + landing;
    return [at(0, d, axis), at(0, -d, axis)];
  });
  const direction = (from: Pose, to: Pose) =>
    Math.atan2(to.z - from.z, to.x - from.x);
  const legs = (points: Pose[], first: Road, second: Road) =>
    points.slice(0, 3).map((p, i) => {
      const end = points[i + 1];
      const yaw = direction(p, end);
      const delta = i < 2 ? direction(end, points[i + 2]) - yaw : 0;
      return {
        road: i === 0 ? first : second,
        origin: { ...p, yaw },
        length: Math.hypot(end.x - p.x, end.z - p.z),
        turn: Math.atan2(Math.sin(delta), Math.cos(delta)),
      };
    });
  return {
    across: legs(points, roads[0], roads[1]),
    back: legs([...points].reverse(), roads[1], roads[0]),
  };
}

const arch = [archWalks, highWalks].map((roads) => ({
  ...route(roads, 0.86),
  centre: at(roads[0].station, archMedian, archAxis),
  level: archLevel,
  range: 79,
  delay: 3.4,
}));
const aisles = parkingWalks.map(({ node, u, centre, axis, half }) => ({
  node,
  half,
  axis: at(u, centre, axis),
}));
const parking = {
  ...route(aisles, 0.82),
  level: parkingLevel,
  centre: {
    x: (aisles[0].axis.x + aisles[1].axis.x) / 2,
    z: (aisles[0].axis.z + aisles[1].axis.z) / 2,
    yaw: aisles[0].axis.yaw,
  },
  range: 48,
  delay: 4,
};
export function pairedCrossings() {
  return [...arch, parking].map((site) => new PairedCrossing(site));
}

// Release one carriageway before crossing the median. On the other
// side look again at the approaching traffic before starting to walk.
class PairedCrossing {
  private trip?: Trip;
  resting?: Rest;
  constructor(
    private site: ReturnType<typeof route> & {
      centre: Pose;
      range: number;
      delay: number;
      level: (p: Pose) => number;
    },
  ) {}
  tick(
    time: number,
    player: Body,
    cars: Body[],
    buses: Body[],
    requested: Set<number>,
    occupied: Set<number>,
  ): Walker | undefined {
    this.resting = undefined;
    const { centre, range, level, delay, across, back } = this.site;
    const here = frame(player, centre);
    if (Math.hypot(here.u, here.q) > range) {
      this.trip = undefined;
      return;
    }
    const trip = (this.trip ??= {
      start: time + delay,
      direction: here.q > 0 ? -1 : 1,
      leg: 0,
    });
    const { leg, direction } = trip;
    const { road, origin, length, turn } = (direction > 0 ? back : across)[leg];
    if (!leg && time < trip.start) {
      this.resting = rest(
        { ...origin, elevation: level(origin) },
        trip.start - 14,
        trip.start,
      );
      return;
    }
    const asphalt = leg !== 1;
    if (asphalt && time >= trip.start) requested.add(road.node);
    const unsafe = (p: Body) => {
      const { u, q } = frame(p, road.axis);
      const bus = p.bus !== undefined;
      if (Math.abs(q) > road.half + (bus ? 1.5 : 1.04)) return false;
      const v = (p.v ?? 0) * Math.cos(road.axis.yaw - p.yaw);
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
    return walkLeg(
      {
        ...p,
        walking: !!motion && motion.velocity > 0,
        elevation: level(p),
        progress: distance / length,
        distanceWalked: distance,
        crossingNode: asphalt ? node : undefined,
        leg: {
          length,
          distance,
          turn,
          footway: asphalt ? undefined : node,
          pace: motion && motion.velocity / pace,
          stance: motion?.stance,
          check: motion?.check,
          gaze: motion?.gaze,
        },
      },
      length,
      pace,
      motion,
      level,
    );
  }
}
