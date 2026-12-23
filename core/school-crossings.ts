import { riseRow, riseAxis, halfRise } from "./pirez-rise.ts";
import { pirez, branchHalf, pirezRow } from "./pirez.ts";
import type { Walker } from "./crossing.ts";
import type { Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { albahaca, curb, laneCentre, schoolRows } from "./saramago.ts";

type Body = Pose & { v?: number; bus?: number };
type Trip = { start: number; direction: number; depart?: number };
const rows = [...schoolRows, pirezRow, riseRow];

export class SchoolCrossings {
  walkers: Walker[] = [];
  requested = new Set<number>();
  riseOccupied = false;
  private trips: (Trip | undefined)[] = [];
  tick(time: number, player: Body, cars: Body[], buses: Body[]) {
    this.walkers = [];
    this.requested.clear();
    this.riseOccupied = false;
    for (const [j, row] of rows.entries()) {
      const branch = row === pirezRow;
      const upper = row === riseRow;
      const axis = upper ? riseAxis : branch ? pirez : albahaca;
      const span = (upper ? halfRise : branch ? branchHalf : curb) + 0.82,
        centre = upper || branch ? 0 : laneCentre;
      const here = frame(player, axis);
      if (Math.hypot(here.u - row.u, here.q) > 195) {
        this.trips[j] = undefined;
        continue;
      }
      const trip = (this.trips[j] ??= {
        start: time + (upper ? 4 : branch ? 5 : 3 + j * 8),
        direction: j ? -1 : 1,
      });
      if (time < trip.start) continue;
      this.requested.add(row.node);
      // Both lanes share the same zebra. A bus leaving either platform or a
      // vehicle committed to the bend into Hoya can still be in the crossing.
      const unsafe = (p: Body) => {
        const { u, q } = frame(p, axis);
        const d = row.u - u;
        if (Math.abs(q - centre) > span + 0.6 || Math.abs(d) > 96) return false;
        const v = (p.v ?? 0) * Math.cos(p.yaw - axis.yaw);
        const bus = p.bus !== undefined;
        const margin = bus ? 7.3 : 4.7;
        return (
          Math.abs(d) < margin ||
          (d * v > 0 &&
            ((Math.abs(v) > 0.22 && Math.abs(d) < (bus ? 12 : 9)) ||
              Math.abs(d) < margin + 0.72 * Math.abs(v) + (v * v) / 6))
        );
      };
      if (
        trip.depart === undefined &&
        time >= trip.start + 1 &&
        !unsafe(player) &&
        !cars.some(unsafe) &&
        !buses.some(unsafe)
      )
        trip.depart = time;
      if (upper && trip.depart !== undefined) this.riseOccupied = true;
      const progress =
        trip.depart === undefined
          ? 0
          : Math.min(1, ((time - trip.depart) * 1.31) / (2 * span));
      this.walkers.push({
        ...at(row.u, centre + trip.direction * span * (2 * progress - 1), axis),
        yaw: axis.yaw + (trip.direction * Math.PI) / 2,
        walking: trip.depart !== undefined,
        progress,
      });
      if (progress === 1)
        this.trips[j] = {
          start: time + 22 + 6 * j,
          direction: -trip.direction,
        };
    }
  }
}
