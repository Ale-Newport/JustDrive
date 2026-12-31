import { mimosaWalk, districtWalks, mimosaLevel } from "./mimosa.ts";
import { ojedaWalks, ojedaWalk, ojedaLevel } from "./ojeda.ts";
import { gregorioWalks, gregorioWalk, gregorioLevel } from "./gregorio.ts";
import { pairedCrossings } from "./paired-crossing.ts";
import { albahacaWalk, albahacaLevel } from "./albahaca-norte.ts";
import { hillWalk } from "./reina-talud.ts";
import { straightWalk } from "./reina-recta.ts";
import { mercedesWalks } from "./mercedes.ts";
import {
  penichetRow,
  penichetAxis,
  penichetMid,
  penichetHalf,
  penichetSlab,
} from "./penichet.ts";
import {
  doblePoint,
  paso76,
  dobleFrame,
  dobleAxis,
  slab,
  sign,
  lip,
  midQ,
  aisle,
  main,
} from "./diego-norte.ts";
import {
  diegoAxis,
  diegoCentre,
  diegoHalf,
  diegoRow,
  diegoSlab,
} from "./diego.ts";
import { barryWalks } from "./barry.ts";
import { plazaPaths, plazaApproach } from "./plaza-foot.ts";
import { plazaWalks } from "./barranco.ts";
import { rampLevel } from "./pilar.ts";
import { southWalk } from "./reina-sur.ts";
import { gardenWalk, reinaWalk } from "./reina.ts";
import { guillermoWalk } from "./guillermo.ts";
import { westAxis, westWalk } from "./pilar-west.ts";
import { miniRow, miniEast, miniWest } from "./mini.ts";
import { paradaRow, paradaHalf, paradaMid } from "./parada.ts";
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
import { walkLeg, walkPath } from "./walker-motion.ts";
import { walkMotion, type WalkTrip } from "./walk-motion.ts";
import type { Walker } from "./crossing.ts";
import { rest, type Rest } from "./rest-walk.ts";
import type { Pose } from "./network.ts";
import { at, frame } from "./light-frame.ts";
import { albahaca, curb, laneCentre, schoolRows } from "./saramago.ts";

type Body = Pose & { v?: number; bus?: number };
type Trip = WalkTrip & {
  start: number;
  direction: number;
  high?: boolean;
  stairs?: number;
  out?: WalkTrip;
  back?: WalkTrip;
};
// Each frame is shared by the activation radius, yielding tests and
// walk animation. The linked route switches to the second site at the stair.
const rows = [
  ...schoolRows.map((row, j) => ({
    row,
    axis: albahaca,
    half: curb,
    centre: laneCentre,
    delay: 3 + j * 8,
    range: 195,
  })),
  {
    row: pirezRow,
    axis: pirez,
    half: branchHalf,
    centre: 0,
    delay: 5,
    range: 195,
  },
  {
    row: riseRow,
    axis: riseAxis,
    half: halfRise,
    centre: 0,
    delay: 4,
    range: 195,
  },
  {
    row: northRow,
    axis: northSite,
    half: northHalf,
    centre: northCentre,
    delay: 4,
    range: 85,
  },
  {
    row: diegoRow,
    axis: diegoAxis,
    half: diegoHalf,
    centre: diegoCentre,
    delay: 4,
    range: 85,
  },
  {
    row: paradaRow,
    axis: diegoAxis,
    half: paradaHalf,
    centre: paradaMid,
    delay: 4,
    range: 70,
  },
  {
    row: miniRow,
    axis: diegoAxis,
    half: (miniEast + miniWest) / 2,
    centre: (miniEast - miniWest) / 2,
    delay: 5,
    range: 65,
  },
  {
    row: paso76,
    axis: dobleAxis,
    half: (lip(paso76.u, 3) - lip(paso76.u, 0)) / 2,
    centre: (lip(paso76.u, 3) + lip(paso76.u, 0)) / 2,
    delay: 4,
    range: 81,
  },
  {
    row: penichetRow,
    axis: penichetAxis,
    centre: penichetMid,
    half: penichetHalf,
    delay: 4,
    range: 62,
  },
  {
    row: westWalk,
    axis: westAxis,
    centre: westWalk.q,
    half: westWalk.half,
    range: 105,
    delay: 3,
  },
  ...[gardenWalk, reinaWalk, ...plazaWalks, ...barryWalks].map((row, i) => ({
    row,
    axis: row.axis,
    centre: 0,
    half: row.half,
    range: 74,
    delay: i >= 4 ? 4 + 5 * (i - 4) : 3 + 5 * i,
  })),
  {
    row: guillermoWalk,
    axis: guillermoWalk.axis,
    centre: 0,
    half: guillermoWalk.half,
    range: 74,
    delay: 4,
  },
  {
    row: southWalk,
    axis: southWalk.axis,
    centre: 0,
    half: southWalk.half,
    range: 74,
    delay: 3,
  },
  ...mercedesWalks.map((row, i) => ({
    row,
    axis: row.axis,
    centre: 0,
    half: row.half,
    range: 68,
    delay: 4 + i * 4,
  })),
  {
    row: straightWalk,
    axis: straightWalk.axis,
    centre: 0,
    half: straightWalk.half,
    range: 66,
    delay: 3,
  },
  {
    row: hillWalk,
    axis: hillWalk.axis,
    centre: 0,
    half: hillWalk.half,
    range: 74,
    delay: 3,
  },
  {
    row: albahacaWalk,
    axis: albahacaWalk.axis,
    centre: 0,
    half: albahacaWalk.half,
    range: 68,
    delay: 5,
  },
  ...districtWalks.map((row, j) => ({
    row,
    axis: row.axis,
    centre: 0,
    half: row.half,
    range: 58,
    delay: [3, 7, 5, 6, 4, 5, 8, 6, 4][j],
  })),
  ...ojedaWalks.map((row, j) => ({
    row,
    axis: row.axis,
    centre: 0,
    half: row.half,
    range: 65,
    delay: [3, 9, 6, 4, 10, 5][j],
  })),
  ...gregorioWalks.map((row, j) => ({
    row,
    axis: row.axis,
    centre: 0,
    half: row.half,
    range: 68,
    delay: [3, 10, 7, 4, 4, 11, 6][j],
  })),
];

export class SchoolCrossings {
  walkers: Walker[] = [];
  // People between two crossings, on the pavement.
  resting: Rest[] = [];
  requested = new Set<number>();
  westOccupied = false;
  reinaOccupied = new Set<number>();
  riseOccupied = false;
  palmOccupied = false;
  northOccupied = false;
  diegoOccupied = false;
  miniOccupied = false;
  paradaOccupied = false;
  dobleOccupied?: number;
  giroOccupied = false;
  penichetOccupied = false;
  private trip?: { start: number; dir: number; leg: number; depart?: number };
  private refuge(time: number, player: Body, cars: Body[], buses: Body[]) {
    this.dobleOccupied = undefined;
    const here = dobleFrame(player);
    if (Math.hypot(here.u - 256.5, here.q) > 88) {
      this.trip = undefined;
      return;
    }
    const trip = (this.trip ??= {
      start: time + 3,
      dir: here.q < -6 ? 1 : -1,
      leg: 0,
    });
    const { dir, leg } = trip;
    const row = (dir === 1) === (leg === 0) ? aisle : main;
    const mid = midQ(row.u);
    const outside = row === aisle ? lip(row.u, 0) - 0.81 : lip(row.u, 3) + 0.81;
    const start = leg ? mid : outside,
      end = leg ? outside : mid;
    if (!leg && time < trip.start) {
      const j = row === aisle ? 0 : 3;
      this.resting.push(
        rest(
          {
            ...doblePoint(row.u, outside),
            yaw: dobleAxis.yaw + (dir * Math.PI) / 2,
            style: 40,
            elevation: slab(row.u, 0.81, j),
          },
          trip.start - 13,
          trip.start,
        ),
      );
      return;
    }
    const span = Math.abs(end - start);
    if (time >= trip.start) this.requested.add(row.node);
    // Each half has its own queue. A car already committed to the zebra
    // must clear it before the walker is allowed to leave the kerb.
    const unsafe = (p: Body) => {
      const { u, q } = dobleFrame(p);
      if (q < Math.min(start, end) - 0.32 || q > Math.max(start, end) + 0.32)
        return false;
      const v = (p.v ?? 0) * Math.cos(p.yaw - dobleAxis.yaw);
      const d = row.u - u;
      const margin =
        (p.bus !== undefined ? 6.85 : 2.99) + (row.hi - row.lo) / 2;
      return (
        Math.abs(d) < margin ||
        (v * d > 0 && Math.abs(d) < margin + 0.76 * Math.abs(v) + (v * v) / 6)
      );
    };
    if (
      trip.depart === undefined &&
      time >= trip.start + 0.95 &&
      !unsafe(player) &&
      !cars.some(unsafe) &&
      !buses.some(unsafe)
    )
      trip.depart = time;
    const walking = trip.depart !== undefined;
    if (walking) this.dobleOccupied = row.node;
    const t =
      trip.depart === undefined
        ? 0
        : Math.min(1, ((time - trip.depart) * 1.31) / span);
    const pose = (t: number): Walker => {
      const q = start + t * (end - start);
      // Move diagonally across the narrow refuge to join the offset stripes.
      const k = Math.max(0, Math.min(1, (q - mid + 0.81) / 1.62));
      const u = aisle.u + (main.u - aisle.u) * k;
      const j = q < mid ? (q < lip(u, 0) ? 0 : 1) : q > lip(u, 3) ? 3 : 2;
      const depth = sign(j) * (q - lip(u, j));
      return {
        ...doblePoint(u, q),
        yaw:
          dobleAxis.yaw +
          (dir * Math.PI) / 2 +
          (k > 0 && k < 1 ? Math.atan((aisle.u - main.u) / 1.62) : 0),
        walking,
        progress: (leg + t) / 2,
        // Replace the length projected on q by the diagonal across the refuge.
        style: 40,
        distanceWalked:
          Math.abs(q - start) +
          Math.abs(k - (leg ? 0.5 : dir > 0 ? 0 : 1)) *
            (Math.hypot(1.62, main.u - aisle.u) - 1.62),
        elevation: depth > 0 ? slab(u, depth, j) : 0,
      };
    };
    this.walkers.push(
      walkPath(pose(t), (dt) => pose(Math.min(1, t + (dt * 1.31) / span))),
    );
    if (t === 1)
      this.trip = leg
        ? { start: time + 13, dir: -dir, leg: 0 }
        : { start: time + 0.55, dir, leg: 1 };
  }
  private paired = pairedCrossings();
  private trips: (Trip | undefined)[] = [];
  tick(time: number, player: Body, cars: Body[], buses: Body[]) {
    this.walkers = [];
    this.resting = [];
    this.requested.clear();
    this.reinaOccupied.clear();
    this.refuge(time, player, cars, buses);
    for (const [i, crossing] of this.paired.entries()) {
      const walker = crossing.tick(
        time,
        player,
        cars,
        buses,
        this.requested,
        this.reinaOccupied,
      );
      const style = 41 + i;
      if (walker) {
        walker.style = style;
        this.walkers.push(walker);
      }
      const { resting } = crossing;
      if (resting) {
        resting.end.style = style;
        this.resting.push(resting);
      }
    }
    this.westOccupied =
      this.penichetOccupied =
      this.giroOccupied =
      this.riseOccupied =
      this.palmOccupied =
      this.northOccupied =
      this.miniOccupied =
      this.paradaOccupied =
      this.diegoOccupied =
        false;
    for (const [j, site] of rows.entries()) {
      const { row: initial, centre } = site;
      const linked = initial === riseRow;
      const north = initial === northRow,
        diego = initial === diegoRow,
        parada = initial === paradaRow;
      const here = frame(player, site.axis);
      if (Math.hypot(here.u - initial.u, here.q) > site.range) {
        this.trips[j] = undefined;
        continue;
      }
      const fromEast = linked && nearPalm(player);
      const trip = (this.trips[j] ??= {
        start: time + site.delay,
        direction: fromEast || !j ? 1 : -1,
        high: fromEast,
      });
      // One walker follows both zebra crossings. Neither carriageway
      // is claimed during the transfer between the two landings.
      if (trip.stairs !== undefined && time < trip.start) {
        const elapsed = time - trip.stairs,
          up = !!trip.high;
        this.walkers.push(
          walkPath(linkWalker(elapsed, up), (dt) =>
            linkWalker(Math.min(transferTime, elapsed + dt), up),
          ),
        );
        continue;
      }
      const high = trip.high === true;
      const row = high ? palmRow : initial;
      const axis = high ? palmAxis : site.axis;
      // Along Mimosa the narrow pavement has less than one metre
      // between the crossing and the walls on the eastern side.
      const span =
        (high ? palmHalf : site.half) +
        (mimosaWalk(initial.node) ? 0.43 : 0.82);
      const path = plazaPaths.find((p) => p.node === initial.node);
      if (path && trip.direction === -1) {
        const person = plazaApproach(path, trip, time, player, cars, buses);
        if (person) {
          person.style = 50 + j;
          this.walkers.push(person);
          // No reservation on the pavement, including a delayed approach.
          if (time >= trip.start) trip.start = time;
          continue;
        }
      }
      if (time < trip.start && !linked) {
        // The routes to the square end there, out of the pavement.
        const away = path && trip.direction === -1,
          yaw = axis.yaw + (trip.direction * Math.PI) / 2;
        const start = away
          ? at(path.length, 0, path.outward)
          : { ...at(row.u, centre - trip.direction * span, axis), yaw };
        if (away) start.yaw = path.outward.yaw + Math.PI;
        this.resting.push(
          rest(
            { ...start, style: 50 + j, crossingNode: initial.node },
            trip.start - 22 - 6 * j,
            away ? trip.start - path.length / 1.24 : trip.start,
          ),
        );
        continue;
      }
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
      if (initial === penichetRow && trip.depart !== undefined)
        this.penichetOccupied = true;
      if (initial === paso76 && trip.depart !== undefined)
        this.giroOccupied = true;
      if (initial === miniRow && trip.depart !== undefined)
        this.miniOccupied = true;
      if (parada && trip.depart !== undefined) this.paradaOccupied = true;
      if (diego && trip.depart !== undefined) this.diegoOccupied = true;
      if (north && trip.depart !== undefined) this.northOccupied = true;
      if (linked && trip.depart !== undefined) {
        if (high) this.palmOccupied = true;
        else this.riseOccupied = true;
      }
      const detailed =
        initial === guillermoWalk ||
        initial === westWalk ||
        initial === gardenWalk ||
        initial === reinaWalk ||
        initial === southWalk ||
        initial === straightWalk ||
        initial === hillWalk ||
        !!mimosaWalk(initial.node) ||
        !!ojedaWalk(initial.node) ||
        !!gregorioWalk(initial.node) ||
        initial === albahacaWalk ||
        mercedesWalks.some((w) => w === initial) ||
        plazaWalks.some((w) => w === initial) ||
        barryWalks.some((w) => w === initial);
      const yaw = axis.yaw + (trip.direction * Math.PI) / 2;
      const motion = detailed
        ? walkMotion(
            trip,
            time,
            { ...at(row.u, centre - trip.direction * span, axis), yaw },
            2 * span,
            1.31,
            player,
            cars,
            buses,
          )
        : undefined;
      const progress =
        trip.depart === undefined
          ? 0
          : Math.min(
              1,
              (motion?.distance ?? (time - trip.depart) * 1.31) / (2 * span),
            );
      const q = centre + trip.direction * span * (2 * progress - 1);
      const person: Walker = {
        ...at(row.u, q, axis),
        yaw,
        walking: trip.depart !== undefined && motion?.velocity !== 0,
        distanceWalked: 2 * span * progress,
        progress,
        style: 50 + j,
      };
      if (linked) person.route = "palmeras";
      if (detailed) {
        if (initial === westWalk) this.westOccupied = trip.depart !== undefined;
        else if (trip.depart !== undefined)
          this.reinaOccupied.add(initial.node);
        person.crossingNode = initial.node;
        person.leg = {
          length: 2 * span,
          distance: progress * 2 * span,
          turn: path && trip.direction === 1 ? -path.turn : 0,
          pace: motion && motion.velocity / 1.31,
          check: motion?.check,
          stance: motion?.stance,
          gaze: motion?.gaze,
        };
      }
      const level = (p: Pose, lateral = frame(p, axis).q) => {
        if (linked) {
          const d = Math.abs(lateral) - (high ? palmHalf : halfRise);
          if (d > 0) return (high ? palmSlab : riseSlab)(row.u, d);
        }
        if (detailed)
          return initial === albahacaWalk
            ? albahacaLevel(p)
            : (mimosaLevel(p, initial.node) ??
                ojedaLevel(p, initial.node) ??
                gregorioLevel(p, initial.node) ??
                rampLevel(initial.node, p));
        const d = Math.abs(lateral - centre) - site.half;
        if (d <= 0) return;
        if (initial === penichetRow) return penichetSlab(row.u, d);
        if (initial === paso76) return slab(row.u, d, lateral < centre ? 0 : 3);
        if (north || diego || parada || initial === miniRow)
          return north ? northSlab(row.u, d) : diegoSlab(0, d);
      };
      const height = level(person, q);
      if (height !== undefined) person.elevation = height;
      this.walkers.push(walkLeg(person, 2 * span, 1.31, motion, level));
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
            out: path && trip.direction === 1 ? { depart: time } : undefined,
            direction: -trip.direction,
          };
      }
    }
  }
}
