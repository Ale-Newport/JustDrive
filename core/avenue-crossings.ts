import { walkSegment } from "./walker-motion.ts";
import { radialArms, radialFoot, radialNodes } from "./radiales.ts";
import { avenueFoot } from "./paseo.ts";
import { PromenadeWalkers } from "./paseo-walk.ts";
import { boulevards } from "./mall.ts";
import { avenues, crossSection } from "./avenue.ts";
import { at, frame } from "./light-frame.ts";
import { walkMotion, type WalkTrip } from "./walk-motion.ts";
import type { Walker } from "./crossing.ts";
import { rest, type Rest } from "./rest-walk.ts";
import type { Pose } from "./network.ts";

type Body = Pose & { v?: number; bus?: number };
const approaches = avenues.map((a) =>
  [...a.crossings, ...a.ends].map((c) => {
    const u = (c.lo + c.hi) * 0.5;
    const lane = crossSection(a, u);
    return {
      site: a.site as Pose,
      u,
      left: lane.left,
      right: lane.right,
      signalled: false,
      node: c.node,
      outer: at(u, lane.right + 0.77, a.site),
      inner: at(u, lane.left - 0.8, a.site),
    };
  }),
);
const pairs = approaches[0].map((w, i) => [
  w,
  approaches[1][i < 3 ? 2 - i : 7 - i],
]);
const radialStart = pairs.length;
for (const a of radialArms) {
  pairs.push(
    a.legs.map((l) => {
      const site = { ...a.site, yaw: a.site.yaw + (l.sign < 0 ? Math.PI : 0) };
      const u = l.sign * l.u;
      return {
        site,
        u,
        left: l.inner,
        right: l.outerEdge,
        signalled: false,
        node: l.node,
        outer: at(u, l.outerEdge + 0.76, site),
        inner: at(u, l.inner - 0.53, site),
      };
    }),
  );
}
// The paired crossings face the central roundabout and the two
// outer ends of the shopping street. Keep each walking axis independent.
const felo = [true, false].flatMap((inner) =>
  boulevards.map((road, j) => {
    const c = road.crossings[(j === 0 || j === 3) === inner ? 1 : 0];
    const site = { ...c, yaw: c.yaw + (j % 2 === 0 ? Math.PI : 0) };
    // Walk to the actual edge on each side, even where the crossing
    // extends off the former symmetrical ten-metre section.
    const { q } = frame(site, road);
    const cosine = Math.cos(site.yaw - road.yaw);
    const right = (c.right - q) / cosine,
      left = (-c.left - q) / cosine;
    return {
      node: c.node,
      site,
      u: 0,
      left,
      right,
      signalled: inner && j >= 2,
      outer: at(0, right + 1, site),
      inner: at(0, left - 1, site),
    };
  }),
);
const commercial = [
  [felo[0], felo[1]],
  [felo[2], felo[3]],
  [felo[4], felo[5]],
  [felo[6], felo[7]],
];
export const refugeNodes = new Set([
  ...felo.map((c) => c.node),
  ...radialNodes,
]);
// Offset both ends along each kerb. The far carriageway has the
// opposite heading, so swap the sign there, including on the way back.
// Preserve the same endpoints while walking across the refuge.
const abreast = [-0.53, 0.53].flatMap((side) =>
  commercial.map((pair) =>
    pair.map((c, k) => {
      const u = k ? -side : side;
      return {
        ...c,
        u,
        outer: at(u, c.right + 1, c.site),
        inner: at(u, c.left - 1, c.site),
      };
    }),
  ),
);
const speed = 1.28;
type Trip = WalkTrip & {
  start: number;
  leg: number;
  reverse: boolean;
  travelled: number;
};

// A person first crosses one carriageway, walks along the connecting
// footway, then independently requests the other crossing from the refuge.
export class AvenueCrossings {
  walkers: Walker[] = [];
  resting: Rest[] = [];
  requested = new Set<number>();
  private promenade?: PromenadeWalkers;
  promenadeCount?: number;
  private trips: (Trip | undefined)[] = [];
  constructor(
    private area: "north" | "mall" = "north",
    private paired = false,
  ) {}
  tick(
    time: number,
    player: Body,
    cars: Body[],
    buses: Body[],
    canStart?: (yaw: number) => boolean,
    riders?: Body[],
  ) {
    this.walkers = [];
    this.resting = [];
    this.requested.clear();
    const mall = this.area === "mall";
    if (
      mall
        ? Math.hypot(player.x - 45249, player.z - 12045) > 440
        : Math.abs(player.x - 45512) > 218 || Math.abs(player.z - 11270) > 335
    ) {
      this.trips = [];
      this.promenade = undefined;
      return;
    }
    const streets = mall ? (this.paired ? abreast : commercial) : pairs;
    for (const [id, pair] of streets.entries()) {
      const j = mall ? id % commercial.length : id;
      const companion = mall && id !== j;
      if (
        (mall || j >= 3) &&
        Math.hypot(player.x - pair[0].outer.x, player.z - pair[0].outer.z) >
          (mall ? 165 : 142)
      ) {
        this.trips[id] = undefined;
        continue;
      }
      const trip = (this.trips[id] ??= {
        start:
          time +
          (j >= radialStart
            ? 1 + (j - radialStart) * 3
            : !mall && j >= 3
              ? 0
              : j * 9 + (companion ? 0.18 : 0)),
        leg: 0,
        travelled: 0,
        reverse: (mall || j < 3) && j % 2 === 1,
      });
      const [from, to] = trip.reverse ? [pair[1], pair[0]] : pair;
      if (time < trip.start) {
        const { x, z } = from.outer,
          { inner } = from;
        this.resting.push(
          rest(
            {
              x,
              z,
              yaw: Math.atan2(inner.z - z, inner.x - x),
              style: mall ? 3 + id : j,
              elevation: mall
                ? undefined
                : j >= radialStart
                  ? radialFoot(radialArms[j - radialStart], from.outer)
                  : avenueFoot(from.outer),
            },
            trip.start - 22 - j * 4,
            trip.start,
          ),
        );
        continue;
      }
      const path = [from.outer, from.inner, to.inner, to.outer];
      const first = path[trip.leg],
        last = path[trip.leg + 1];
      const dx = last.x - first.x,
        dz = last.z - first.z;
      const crossing = trip.leg === 0 ? from : trip.leg === 2 ? to : undefined;
      if (crossing) {
        const { site, u, node, left, right, signalled } = crossing;
        const open = !signalled || !!canStart?.(site.yaw);
        const unsafe = (p: Body) => {
          const local = frame(p, site),
            d = u - local.u;
          if (local.q < left - 0.7 || local.q > right + 0.7 || Math.abs(d) > 95)
            return false;
          const v = (p.v ?? 0) * Math.cos(p.yaw - site.yaw);
          const margin = p.bus === undefined ? 4.7 : 7.3;
          return (
            // Slow traffic already committed beyond the stopping point
            // can still accelerate. Wait for it to clear or come to rest.
            (v > 0.22 && d > 0 && d < (p.bus === undefined ? 8.8 : 11)) ||
            Math.abs(d) < margin ||
            (v * d > 0 &&
              Math.abs(d) < margin + 0.72 * Math.abs(v) + (v * v) / 6)
          );
        };
        if (open || trip.depart !== undefined) this.requested.add(node);
        if (
          open &&
          trip.depart === undefined &&
          time >= trip.start + 0.88 &&
          !unsafe(player) &&
          !cars.some(unsafe) &&
          !buses.some(unsafe) &&
          !riders?.some(unsafe)
        )
          trip.depart = time;
      } else trip.depart ??= time;
      const length = Math.hypot(dx, dz),
        yaw = Math.atan2(dz, dx);
      const motion = mall
        ? walkMotion(
            trip,
            time,
            { ...first, yaw },
            length,
            speed,
            player,
            cars,
            buses,
            riders,
          )
        : undefined;
      const progress =
        trip.depart === undefined
          ? 0
          : Math.min(
              1,
              (motion?.distance ?? (time - trip.depart) * speed) / length,
            );
      const person: Walker = {
        x: first.x + dx * progress,
        z: first.z + dz * progress,
        yaw,
        walking: trip.depart !== undefined && motion?.velocity !== 0,
        distanceWalked: trip.travelled + progress * length,
        progress,
      };
      if (mall) {
        const next = path[trip.leg + 2];
        // Keep the reservation, heading and accumulated world distance.
        // Only the rendered body leads the turn across the refuge.
        const turn = next
          ? Math.atan2(next.z - last.z, next.x - last.x) - person.yaw
          : 0;
        person.leg = {
          length,
          distance: progress * length,
          turn: Math.atan2(Math.sin(turn), Math.cos(turn)),
          boulevard: 2 * (j % 2),
          pace: motion && motion.velocity / speed,
          check: motion?.check,
          stance: motion?.stance,
          gaze: motion?.gaze,
        };
        person.style = 3 + id;
      }
      const level = mall
        ? undefined
        : j >= radialStart
          ? (p: Pose) => radialFoot(radialArms[j - radialStart], p)
          : avenueFoot;
      if (level) {
        person.style = j;
        person.crossingNode = crossing?.node;
        person.elevation = level(person);
      }
      // A yielding walker can have a requested stop partway across
      // the leg. Do not extrapolate into that gap or past a refuge.
      const limit = Math.min(length, motion?.target ?? length);
      this.walkers.push(
        walkSegment(
          person,
          motion?.velocity ?? speed,
          limit - progress * length,
          length,
          undefined,
          level,
        ),
      );
      if (progress >= 1) {
        trip.travelled += length;
        trip.motion = undefined;
        trip.depart = undefined;
        trip.start = time;
        if (++trip.leg === 3) {
          trip.leg = 0;
          trip.reverse = !trip.reverse;
          trip.start = time + 22 + j * 4;
        }
      }
    }
    if (!mall) {
      const count = this.promenadeCount ?? 11;
      if (this.promenade?.count !== count)
        this.promenade = new PromenadeWalkers(
          count,
          this.promenadeCount !== undefined,
        );
      if (count) this.walkers.push(...this.promenade.tick(time, this.walkers));
    }
  }
}
