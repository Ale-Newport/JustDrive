import { northRow, northCentre, northHalf, northSite } from "./norte-frame.ts";
import { northSlab } from "./alferez-norte.ts";
import { riseRow, riseAxis, halfRise, riseSlab } from "./pirez-rise.ts";
import {
  palmRow,
  palmAxis,
  palmHalf,
  palmSlab,
  nearPalm,
} from "./palm-crossing.ts";
import { linkWalker, transferTime } from "./palm-steps.ts";
import { pirez, branchHalf, pirezRow } from "./pirez.ts";
import type { Walker } from "./crossing.ts";
import type { Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { albahaca, curb, laneCentre, schoolRows } from "./saramago.ts";

type Body = Pose & { v?: number; bus?: number };
type Trip = {
  start: number;
  direction: number;
  depart?: number;
  high?: boolean;
  stairs?: number;
};
const rows = [...schoolRows, pirezRow, riseRow, northRow];

export class SchoolCrossings {
  walkers: Walker[] = [];
  requested = new Set<number>();
  riseOccupied = false;
  palmOccupied = false;
  northOccupied = false;
  private trips: (Trip | undefined)[] = [];
  tick(time: number, player: Body, cars: Body[], buses: Body[]) {
    this.walkers = [];
    this.requested.clear();
    this.riseOccupied = this.palmOccupied = this.northOccupied = false;
    for (const [j, initial] of rows.entries()) {
      const branch = initial === pirezRow;
      const linked = initial === riseRow;
      const north = initial === northRow;
      const here = frame(
        player,
        north ? northSite : linked ? riseAxis : branch ? pirez : albahaca,
      );
      if (Math.hypot(here.u - initial.u, here.q) > (north ? 85 : 195)) {
        this.trips[j] = undefined;
        continue;
      }
      const fromEast = linked && nearPalm(player);
      const trip = (this.trips[j] ??= {
        start: time + (linked || north ? 4 : branch ? 5 : 3 + j * 8),
        direction: fromEast || !j ? 1 : -1,
        high: fromEast,
      });
      // One walker follows both zebra crossings. Neither carriageway
      // is claimed during the transfer between the two landings.
      if (trip.stairs !== undefined && time < trip.start) {
        this.walkers.push(linkWalker(time - trip.stairs, !!trip.high));
        continue;
      }
      const high = trip.high === true;
      const row = high ? palmRow : initial;
      const axis = north
        ? northSite
        : high
          ? palmAxis
          : linked
            ? riseAxis
            : branch
              ? pirez
              : albahaca;
      const span =
        (north
          ? northHalf
          : high
            ? palmHalf
            : linked
              ? halfRise
              : branch
                ? branchHalf
                : curb) + 0.82;
      const centre = north ? northCentre : linked || branch ? 0 : laneCentre;
      if (time < trip.start && !linked) continue;
      if (time >= trip.start) this.requested.add(row.node);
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
      if (north && trip.depart !== undefined) this.northOccupied = true;
      if (linked && trip.depart !== undefined) {
        if (high) this.palmOccupied = true;
        else this.riseOccupied = true;
      }
      const progress =
        trip.depart === undefined
          ? 0
          : Math.min(1, ((time - trip.depart) * 1.31) / (2 * span));
      const q = centre + trip.direction * span * (2 * progress - 1);
      const person: Walker = {
        ...at(row.u, q, axis),
        yaw: axis.yaw + (trip.direction * Math.PI) / 2,
        walking: trip.depart !== undefined,
        progress,
      };
      if (linked) {
        person.route = "palmeras";
        person.distanceWalked = 2 * span * progress;
        const d = Math.abs(q) - (high ? palmHalf : halfRise);
        if (d > 0) person.elevation = (high ? palmSlab : riseSlab)(row.u, d);
      }
      if (north) {
        const d = Math.abs(q - centre) - northHalf;
        if (d > 0) person.elevation = northSlab(row.u, d);
      }
      this.walkers.push(person);
      if (progress === 1) {
        if (linked && high === (trip.direction === 1))
          this.trips[j] = {
            high: !high,
            direction: trip.direction,
            stairs: time,
            start: time + transferTime,
          };
        else
          this.trips[j] = {
            high,
            start: time + (linked ? 18 : 22 + 6 * j),
            direction: -trip.direction,
          };
      }
    }
  }
}
