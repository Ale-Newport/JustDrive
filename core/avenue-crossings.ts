import { avenues, crossSection } from "./avenue.ts";
import { at, frame } from "./light-frame.ts";
import type { Walker } from "./crossing.ts";
import type { Pose } from "./network.ts";

type Body = Pose & { v?: number; bus?: number };
const approaches = avenues.map((a) =>
  a.crossings.map((c) => {
    const u = (c.lo + c.hi) * 0.5;
    const lane = crossSection(a, u);
    return {
      a,
      u,
      node: c.node,
      outer: at(u, lane.right + 0.77, a.site),
      inner: at(u, lane.left - 0.8, a.site),
    };
  }),
);
const pairs = approaches[0].map((w, i) => [w, approaches[1][2 - i]]);
const speed = 1.28;
type Trip = { start: number; leg: number; reverse: boolean; depart?: number };

// A person first crosses one carriageway, walks along the connecting
// footway, then independently requests the other crossing from the refuge.
export class AvenueCrossings {
  walkers: Walker[] = [];
  requested = new Set<number>();
  private trips: Trip[] = [];
  tick(time: number, player: Body, cars: Body[], buses: Body[]) {
    this.walkers = [];
    this.requested.clear();
    if (Math.abs(player.x - 45512) > 218 || Math.abs(player.z - 11270) > 335) {
      this.trips = [];
      return;
    }
    for (const [j, pair] of pairs.entries()) {
      const trip = (this.trips[j] ??= {
        start: time + j * 9,
        leg: 0,
        reverse: j === 1,
      });
      if (time < trip.start) continue;
      const [from, to] = trip.reverse ? [pair[1], pair[0]] : pair;
      const path = [from.outer, from.inner, to.inner, to.outer];
      const first = path[trip.leg],
        last = path[trip.leg + 1];
      const dx = last.x - first.x,
        dz = last.z - first.z;
      const crossing = trip.leg === 0 ? from : trip.leg === 2 ? to : undefined;
      if (crossing) {
        const { a, u, node } = crossing;
        const { left, right } = crossSection(a, u);
        const unsafe = (p: Body) => {
          const local = frame(p, a.site),
            d = u - local.u;
          if (local.q < left - 0.7 || local.q > right + 0.7 || Math.abs(d) > 95)
            return false;
          const v = (p.v ?? 0) * Math.cos(p.yaw - a.site.yaw);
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
        this.requested.add(node);
        if (
          trip.depart === undefined &&
          time >= trip.start + 0.88 &&
          !unsafe(player) &&
          !cars.some(unsafe) &&
          !buses.some(unsafe)
        )
          trip.depart = time;
      } else trip.depart ??= time;
      const progress =
        trip.depart === undefined
          ? 0
          : Math.min(1, ((time - trip.depart) * speed) / Math.hypot(dx, dz));
      this.walkers.push({
        x: first.x + dx * progress,
        z: first.z + dz * progress,
        yaw: Math.atan2(dz, dx),
        walking: trip.depart !== undefined,
        progress,
      });
      if (progress >= 1) {
        trip.depart = undefined;
        trip.start = time;
        if (++trip.leg === 3) {
          trip.leg = 0;
          trip.reverse = !trip.reverse;
          trip.start = time + 22 + j * 4;
        }
      }
    }
  }
}
