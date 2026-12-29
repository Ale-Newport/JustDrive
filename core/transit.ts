import { mimosaLine } from "./mimosa-line.ts";
import { mimosaWalk, mimosaAxis, mimosaStops } from "./mimosa.ts";
import { ojedaRoute, ojedaConflict } from "./ojeda-lanes.ts";
import { ojeda, ojedaWalk } from "./ojeda.ts";
import { juanSignal, juanWay } from "./juan-carlos.ts";
import { gregorioWalk } from "./gregorio.ts";
import { gregorioRoute, gregorioConflict } from "./gregorio-lanes.ts";
import { riderSize } from "./cycling.ts";
import { boulevards } from "./mall.ts";
import { archQueue } from "./archivero-queue.ts";
import { archWalk, archAxis, highWalks } from "./archivero.ts";
import { profesorRing } from "./profesor-ring.ts";
import { profesorRoute, profesorConflict } from "./profesor-lanes.ts";
import { albahacaWalk } from "./albahaca-norte.ts";
import {
  main as dobleMain,
  paso76,
  stop76,
  giroLane,
  dobleFrame,
} from "./diego-norte.ts";
import { feriaLane } from "./feria-lanes.ts";
import { feriaRing } from "./feria.ts";
import { avenues, avenueEdge, avenuePose, crossingAt } from "./avenue.ts";
import { at, frame, signalPlan } from "./lights.ts";
import { approachingEntry } from "./ring-lanes.ts";
import plan from "./transit.json";
import { miniNode } from "./mini.ts";
import { diegoFrame, diegoWay } from "./diego.ts";
import {
  paradaNode,
  paradaLane,
  paradaStart,
  paradaEnd,
  paradaStop,
} from "./parada.ts";

export const line24 = plan.routes.length + avenues.length;
const street24 = { destination: "Puerto", stops: [stop76, paradaStop] };
const avenueRoute = (index: number) =>
  index >= plan.routes.length && index < line24;
import {
  angle,
  clamp,
  distance,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";
import {
  hullContact,
  overlapsLevel,
  trafficModel,
  bodyCenter,
} from "./contact.ts";
import { local, offset } from "./parking.ts";
import { cars } from "./vehicle.ts";
import { restingRide, trafficLimits, trafficRide } from "./traffic-ride.ts";
import type { Chassis } from "./traffic.ts";
import {
  schoolCrossing,
  schoolSetback,
  albahaca,
  halfLane,
  curb,
  laneCentre,
} from "./saramago.ts";

import { busBody } from "./bus-body.ts";
import { coachPlane, coachLoads } from "./coach-contact.ts";
export { busBody };
export type Coach = Pose & {
  edge: number;
  v: number;
  indicator: number;
  braking: boolean;
  bus: number;
  doors: number;
  kneel: number;
  travel: number;
  steer: number;
  roll: number;
  pitch: number;
  chassis?: Chassis;
  lifts?: number[];
  loadRatios?: number[];
  platform?: number;
  dwell: number;
};
type Sample = Point & { edge: number; station: number };
type Body = Pose & { slot?: number; edge?: number; v?: number; index?: number };
type PathStop = (typeof plan.routes)[number]["stops"][number] & {
  station: number;
};
const ease = (t: number) => {
  const a = clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
const tangent = (a: Point, b: Point) => Math.atan2(b.z - a.z, b.x - a.x);

// Resolve a contiguous, legal part of each ordered bus relation, without
// relying on the importer's edge numbering or filling gaps with a detour.
export function trace(net: Network, route: (typeof plan.routes)[number]) {
  const ids = route.ways;
  const start = route.stops[0],
    goal = route.stops.at(-1)!;
  const first = [...net.near(start.x, start.z, 300)].filter(
    (i) => net.way(i)[0] === ids[0],
  );
  // Choose only a complete directed traversal. Both ends of the first
  // way in Mimosa are physical starts, but only one reaches Nardo.
  const ends = new Set(first.map((i) => net.to(i)));
  const origins = new Set(first.map((i) => net.from(i)));
  const candidates = first.flatMap((i) => [
    ...(!ends.has(net.from(i)) ? [i] : []),
    ...(!net.way(i)[4] && !origins.has(net.to(i)) ? [-i] : []),
  ]);
  const complete: number[][] = [];
  for (const initial of candidates) {
    let edge = initial,
      index = 0;
    const path: number[] = [];
    for (let n = 0; n < 128; n++) {
      if (path.includes(edge)) break;
      path.push(edge);
      const options = net.choices(edge);
      const next =
        options.find((j) => net.way(j)[0] === ids[index + 1]) ??
        options.find((j) => net.way(j)[0] === ids[index]);
      if (!next) {
        if (
          index === ids.length - 1 &&
          distance(net.point(edge, 1), goal) <= 180
        )
          complete.push(path);
        break;
      }
      if (net.way(next)[0] !== ids[index]) index++;
      edge = next;
    }
  }
  return complete.length === 1 ? complete[0] : undefined;
}

// Resample the lane at sub-metre spacing. Smooth its corners before
// computing arc length so speed and steering use the same path.
export class BusPath {
  readonly samples: Sample[] = [];
  readonly junctions = new Map<number, number>();
  readonly entries: {
    edge: number;
    station: number;
    merge?: number;
    archivero?: boolean;
  }[] = [];
  readonly crossings: { edge: number; station: number }[] = [];
  readonly stops: PathStop[] = [];
  readonly nardo?: { hold: number; clear: number };
  readonly ojeda?: BusPath["gregorio"];
  readonly gregorio?: {
    merge: number;
    inlet: number;
    start: number;
    indication: number;
    exit: number;
    edge: number;
  };
  readonly curves: { station: number; speed: number }[] = [];
  length = 0;
  get terminus() {
    return this.length - (avenueRoute(this.direction) ? 43 : 28);
  }
  constructor(
    net: Network,
    public direction: number,
    readonly edges: number[],
  ) {
    const track = avenues[direction - plan.routes.length];
    const route =
      direction === line24
        ? street24
        : (track?.route ?? plan.routes[direction]);
    const joins: number[] = [];
    const controls: number[] = [];
    const first = edges.findIndex((i) => feriaRing.has(net.way(i)[0]));
    const leaving = edges.findIndex((i, k) => k > first && !net.way(i)[9]);
    const round =
      first > 0 && leaving > first
        ? feriaLane(net, edges.slice(first - 1, leaving + 1), true)
        : undefined;
    // Both directions of line 35 cross the ring. Preserve the directed
    // OSM edges and use the measured flares instead of the straight chord
    // from a shared node to the outside lane.
    const arrival = edges.findIndex((i) => i === 30841 || i === 20885);
    const profesor =
      arrival < 0
        ? undefined
        : edges[arrival] === 30841
          ? profesorRoute(net, 30841, 20887)
          : profesorRoute(net, 20885, -30841);
    if (profesor?.edges.some(({ edge }, j) => edges[arrival + j] !== edge))
      throw new Error("Revisar el recorrido de la 35 por Profesor Reina");
    const ring =
      direction >= plan.routes.length
        ? undefined
        : direction === 0
          ? gregorioRoute(net, 20890, 100010)
          : gregorioRoute(net, 19391, 20882);
    const start = ring ? edges.indexOf(ring.gregorio) : -1;
    if (
      ring &&
      (start < 1 || ring.edges.some(({ edge }, j) => edges[start + j] !== edge))
    )
      throw new Error("Revisar el recorrido de la 35 por Gregorio Toledo");
    const north = !ring
      ? undefined
      : direction === 0
        ? ojedaRoute(net, 100016, -159650)
        : ojedaRoute(net, 159649, 19385);
    const garden = north ? mimosaLine(net, direction === 1) : undefined;
    const cursor = north ? edges.indexOf(north.ojeda) : -1;
    if (
      north &&
      (cursor < 1 ||
        north.edges.some(({ edge }, j) => edges[cursor + j] !== edge))
    )
      throw new Error(
        "Revisar el recorrido de la 35 por Domingo Rodríguez Ojeda",
      );
    for (const [k, edge] of edges.entries()) {
      const gregorio = ring?.edges[k - start];
      const curve =
        garden?.find((s) => s.edge === edge) ??
        north?.edges[k - cursor] ??
        gregorio ??
        profesor?.edges[k - arrival] ??
        round?.edges[k - first + 1];
      const count = Math.ceil((curve?.length ?? net.len(edge)) / 0.42);
      for (let j = 0; j < count; j++) {
        const origin =
          curve?.position(j / count) ?? net.point(edge, j / count, !track);
        const p = track
          ? avenuePose(track, frame(origin, track.site).u, true)
          : origin;
        // Use the outer strip beside 606. The kerb tapers into the side
        // street downstream. Allow for the box filter and both overhangs.
        if (edge === 20883 || edge === 20884 || edge === 20889) {
          const { u, q } = frame(p, archAxis);
          const out = edge === 20889;
          const weight = out
            ? ease((-u - 10) / 17) * ease((u + 65) / 21)
            : ease((u + 81) / 20) * ease((-u - 30) / 18);
          Object.assign(p, offset(p, 0, weight * (out ? q + 25.09 : 4.59 - q)));
        }
        // Draw the doors closer to the platform for the last metres.
        const dock = juanWay(net.way(edge)[0]);
        if (ring && dock) {
          const { u } = frame(p, dock.pole);
          Object.assign(
            p,
            offset(p, 0, 0.215 * ease((u + 26) / 16) * ease((18 - u) / 15)),
          );
        }
        if (direction === line24) {
          const { u } = diegoFrame(origin);
          const north = dobleFrame(origin);
          if (north.u >= 357) Object.assign(p, giroLane(north.u, -1, true));
          if (u >= paradaStart && u <= paradaEnd)
            Object.assign(p, paradaLane(u, -1, true));
        }
        if (net.way(edge)[0] === 44886592 || net.way(edge)[0] === 1248256105) {
          const { along } = local(p, albahaca),
            sign = direction === 0 ? 1 : -1;
          const main = halfLane + sign * laneCentre;
          // The 663 platform lies near the zebra. Leave the entire rear
          // overhang beyond the stripes before opening the doors.
          const center = direction === 0 ? 10 : 14.8;
          const bay = curb + sign * laneCentre - busBody.width / 2 - 0.335;
          const q =
            (main - 1.56) * ease((along + 13) / 12) * ease((155 - along) / 15) +
            (bay - main) * ease((25 - Math.abs(along - center)) / 18);
          Object.assign(p, offset(p, 0, q));
        }
        // The extra smoothing for a long wheelbase cuts the two corners
        // next to Albahaca. Start the turn nearer the lane divider and
        // leave space for the corners of the body past each kerb.
        if (profesor?.edges[k - arrival]) {
          const x = p.x - profesorRing.x,
            z = p.z - profesorRing.z;
          if (profesor.profesor === 30841) {
            const w =
              ease((z - 8) / 10) *
              ease((36 - z) / 10) *
              ease((x - 3) / 6) *
              ease((24 - x) / 6);
            p.x -= w * 1.48;
            p.z -= w * 0.74;
          } else {
            const w =
              ease((z - 14) / 9) * ease((39 - z) / 9) * ease((x + 15) / 9);
            p.x += w * 0.55;
            p.z -= w * 0.63;
          }
        }
        // Leave extra space for the front and rear overhang as the bus
        // turns right across the two flares. Blend back to the outside lane.
        if (ring && gregorio) {
          const s = ring.starts[k - start] + (gregorio.length * j) / count;
          const weight = (centre: number) =>
            ease((14 - Math.abs(s - centre)) / 11) *
            ease(s / 8) *
            ease((ring.end - s) / 8);
          Object.assign(
            p,
            offset(
              p,
              0,
              -0.5 * weight(ring.bar + 1) - 0.58 * weight(ring.end - 10),
            ),
          );
        }
        // Allow both overhangs to pass the returns at Nardo and at
        // the south exit, with a continuous fade to the ordinary lane.
        if (north && direction === 1 && north.edges[k - cursor]) {
          const s =
            north.starts[k - cursor] +
            (north.edges[k - cursor].length * j) / count;
          const weight = (centre: number) =>
            ease((13 - Math.abs(s - centre)) / 10) *
            ease(s / 7) *
            ease((north.end - s) / 8);
          Object.assign(
            p,
            offset(
              p,
              0,
              -0.36 * weight(north.bar - 3) - 0.32 * weight(north.leave + 7),
            ),
          );
        }
        this.samples.push({ x: p.x, z: p.z, edge, station: 0 });
      }
      joins.push(this.samples.length - 1);
      if (net.controls.get(net.to(edge))?.[2] === "crossing")
        controls.push(this.samples.length - 1);
    }
    for (const radius of [13, 10, 8]) {
      const src = this.samples.map(({ x, z }) => ({ x, z }));
      this.samples.forEach((v, i) => {
        // Preserve the parallel section between the two transitions into the lay-by.
        const r = Math.min(
          i,
          src.length - 1 - i,
          // The swept paths through Ojeda already filter the tangent
          // changes in metres. Avoid rounding off the flares twice.
          north &&
            (north.edges.some((e) => e.edge === v.edge) ||
              garden?.some((e) => e.edge === v.edge))
            ? Math.min(3, radius)
            : direction === line24 && v.edge === edges[edges.length - 7]
              ? Math.ceil(radius * 0.59)
              : radius,
        );
        let x = 0,
          z = 0;
        for (let j = i - r; j <= i + r; j++) {
          x += src[j].x;
          z += src[j].z;
        }
        v.x = x / (2 * r + 1);
        v.z = z / (2 * r + 1);
      });
    }
    this.samples.forEach((p, i) => {
      if (i) this.length += distance(p, this.samples[i - 1]);
      p.station = this.length;
    });
    for (const i of joins) {
      const from = this.samples[i].edge,
        to = this.samples[i + 1]?.edge;
      this.junctions.set(net.to(from), this.samples[i].station);
      if (to && !net.way(from)[9] && net.way(to)[9])
        this.entries.push({
          edge: to,
          station: this.samples[i].station,
          archivero:
            profesor?.profesor === 20885 &&
            profesor.edges.some((e) => e.edge === to),
          merge: profesor?.edges.some((e) => e.edge === to)
            ? profesor.merge
            : undefined,
        });
    }
    for (const i of controls) {
      const { edge, station } = this.samples[i];
      this.crossings.push({ edge, station });
    }
    if (ring) {
      const inlet = edges[start - 1];
      const exit = ring.edges.at(-1)!.edge;
      const startStation = this.crossings.find(
        (c) => c.edge === inlet,
      )!.station;
      const endStation = this.crossings.find((c) => c.edge === exit)!.station;
      this.gregorio = {
        start: startStation,
        indication:
          startStation +
          (ring.leave * (endStation - startStation)) / ring.end -
          13,
        merge: ring.merge,
        inlet,
        exit: endStation,
        edge: ring.edges.find((e) => net.way(e.edge)[9])!.edge,
      };
    }
    if (north) {
      // The rectangular sweeps overlap from the Nardo bend to the first
      // crossing. Wait on straight, full-width pavement at either end.
      const turn = this.crossings.find(
        (c) => c.edge === (direction ? -56859 : 56858),
      )!.station;
      this.nardo = {
        // Wait on the approach to Violeta so neither overhang blocks
        // the swept turn into Hortensia while the other coach clears.
        hold: direction
          ? turn - 13
          : this.junctions.get(net.to(30851))! - 13.35,
        clear: turn + (direction ? 52 : 12),
      };
      const inlet = direction ? 159649 : 100016;
      const outlet = direction ? 19385 : -159650;
      const start = this.crossings.find((c) => c.edge === inlet)!.station;
      const exit = this.crossings.find((c) => c.edge === outlet)!.station;
      const leave = this.samples[joins[cursor - 1] + 1].station + north.leave;
      this.ojeda = {
        start,
        exit,
        inlet,
        merge: north.merge,
        indication: leave - 13,
        edge: north.edges.find((e) => net.way(e.edge)[9])!.edge,
      };
    }
    for (const stop of route.stops) {
      const nearest = this.samples.reduce((a, b) =>
        distance(a, stop) < distance(b, stop) ? a : b,
      );
      if (distance(nearest, stop) > 9) return;
      // Centre both doors on the level length of the bay.
      let station =
        nearest.station -
        (stop.ref === 74 ? 1.12 : stop.ref === 76 ? 0.48 : 4.1);
      if (stop.ref === 663 || stop.ref === 670) {
        const along = stop.ref === 663 ? 10 : 14.8;
        station =
          nearest.station +
          (along - local(nearest, albahaca).along) * (direction === 0 ? 1 : -1);
      }
      const pad = mimosaStops.find((p) => p.ref === stop.ref);
      if (pad)
        station =
          nearest.station -
          4.1 +
          (pad.u - frame(nearest, mimosaAxis).u) * (direction === 0 ? 1 : -1);
      this.stops.push({ ...stop, station });
    }
    for (const i of joins) {
      const { station } = this.samples[i];
      for (
        let d = Math.max(3, station - 8);
        d <= Math.min(this.length - 3, station + 8);
        d += 2
      ) {
        const k = Math.abs(angle(this.at(d + 2).yaw - this.at(d - 2).yaw)) / 4;
        if (k > 0.02)
          this.curves.push({ station: d, speed: Math.sqrt(1.42 / k) });
      }
    }
  }
  point(station: number) {
    const samples = this.samples;
    let a = 0,
      b = samples.length - 1;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (samples[mid].station < station) a = mid;
      else b = mid;
    }
    const p = samples[a],
      q = samples[b],
      t = clamp(
        (station - p.station) / Math.max(1e-6, q.station - p.station),
        0,
        1,
      );
    return {
      x: p.x + (q.x - p.x) * t,
      z: p.z + (q.z - p.z) * t,
      edge: t < 0.5 ? p.edge : q.edge,
    };
  }
  at(d: number) {
    return {
      ...this.point(d),
      yaw: tangent(
        this.point(d - busBody.base / 2),
        this.point(d + busBody.base / 2),
      ),
    };
  }
}
const paths = new WeakMap<Network, BusPath[]>();
export function busPaths(net: Network) {
  const hit = paths.get(net);
  if (hit) return hit;
  const result: BusPath[] = [];
  plan.routes.forEach((r, dir) => {
    const edges = trace(net, r);
    if (!edges) return;
    const path = new BusPath(net, dir, edges);
    if (
      path.stops.length === r.stops.length &&
      path.stops.every(
        (stop, i) =>
          stop.station > 10 &&
          stop.station < path.length - 8 &&
          (!i || stop.station > path.stops[i - 1].station + 70),
      )
    )
      result.push(path);
  });
  paths.set(net, result);
  return result;
}
const extensions = new WeakMap<Network, BusPath[]>();
export function avenuePaths(net: Network) {
  const found = extensions.get(net);
  if (found) return found;
  const result: BusPath[] = [];
  for (const [index, a] of avenues.entries()) {
    const sorted = [...net.near(a.site.x, a.site.z, 250)]
      .filter((i) => avenueEdge(net.way(i)[0], net.segment(i).a) === a)
      .sort(
        (i, j) =>
          frame(net.segment(i).a, a.site).u - frame(net.segment(j).a, a.site).u,
      );
    if (
      sorted.length !== a.axis.length - 1 ||
      !sorted.every((i, j) => {
        const [x, z] = a.axis[j];
        return (
          distance(net.segment(i).a, at(x, z, a.site)) < 0.1 &&
          (!j || net.choices(sorted[j - 1]).includes(i))
        );
      })
    )
      continue;
    const run = new BusPath(net, plan.routes.length + index, sorted);
    if (run.stops.length === 1) result.push(run);
  }
  extensions.set(net, result);
  return result;
}
// Resolve the southbound portion of OSM relation 7908208 on the imported
// street itself. Reject a changed connection rather than crossing a gap.
const local24 = new WeakMap<Network, BusPath[]>();
export function paradaPaths(net: Network) {
  const hit = local24.get(net);
  if (hit) return hit;
  const paths: BusPath[] = [];
  local24.set(net, paths);
  const first = [...net.near(paradaStop.x, paradaStop.z, 100)].find(
    (i) =>
      net.way(i)[0] === diegoWay &&
      net.controls.get(net.from(i))?.[1] === paradaNode,
  );
  if (!first) return paths;
  const edges = [-first];
  while (edges.length < 8) {
    const next = net
      .choices(edges.at(-1)!)
      .filter((i) => i < 0 && net.way(i)[0] === diegoWay);
    if (next.length !== 1) return paths;
    edges.push(next[0]);
  }
  // Include the approach to the upstream crossing. Leave enough distance
  // to come to rest even if pedestrians are already on the carriageway.
  for (let j = 0; j < 8; j++) {
    const p = net.node(net.from(edges[0]));
    const upstream = [...net.near(p.x, p.z, 85)].filter(
      (i) =>
        net.way(i)[0] === diegoWay &&
        net.to(-i) === net.from(edges[0]) &&
        net.choices(-i).includes(edges[0]),
    );
    if (
      upstream.length !== 1 ||
      (j === 0 && net.controls.get(net.from(-upstream[0]))?.[1] !== miniNode) ||
      (j === 3 &&
        net.controls.get(net.from(-upstream[0]))?.[1] !== dobleMain.node) ||
      (j === 6 && net.controls.get(net.from(-upstream[0]))?.[1] !== paso76.node)
    )
      return paths;
    edges.unshift(-upstream[0]);
  }
  const run = new BusPath(net, line24, edges);
  if (
    run.stops.length === 2 &&
    run.stops[0].station > 25 &&
    run.stops[1].station > run.stops[0].station + 280 &&
    run.terminus > 315
  )
    paths.push(run);
  return paths;
}
export function lineDisplay(direction: number) {
  // Negative IDs distinguish independent test coaches in the same scene.
  if (direction < 0) return { line: "", destination: "En pruebas" };
  if (direction === line24)
    return { line: "24", destination: street24.destination };
  const service = plan.routes[direction];
  return {
    line: service ? "35" : "26",
    destination: (service ?? avenues[direction - plan.routes.length].route)
      .destination,
  };
}
// Use the approach side of the measured line, including its width.
// The bus may be coming off a short curve with its centre off the axis.
const mallLines = new Map(
  boulevards.flatMap((r) => r.crossings.map((w) => [w.node, w.bar] as const)),
);
function mallReserve(node: number | undefined, site: Pose) {
  const line = mallLines.get(node ?? 0);
  if (!line) return 3.85;
  const project = ([x, z]: number[]) => -frame({ x, z }, site).u;
  return Math.max(project(line.a), project(line.b)) + line.width * 0.5 + 0.42;
}
// Keep 43 cm on either side of the rider in the sweep.
const cycleEnvelope = { ...riderSize, width: riderSize.width + 0.86 };
// Reserve the space the entire bus will need beyond a crossing. Sweep
// the curved guide, not the tangent at the control node. The same test
// covers the first exit before entering the short arc from Archivero.
function queueAcross(
  path: BusPath,
  station: number,
  a: Coach,
  player: Body,
  actors: Body[],
  other: Coach[],
) {
  const mid = path.at(station + 8);
  const blocks = (p: Body & { bus?: number }) => {
    if (p === a || (p.v ?? 0) > 2.2 || distance(p, mid) > 17) return false;
    const size =
      p.bus !== undefined
        ? busBody
        : cars[p.index ?? trafficModel(p.slot ?? 0)];
    const origin = p === player ? bodyCenter(p, cars[p.index ?? 0]) : p;
    const { along } = local(origin, mid);
    if (along < -10 || Math.cos(origin.yaw - mid.yaw) < 0.36) return false;
    for (const d of [3, 6.5, 10.5])
      if (hullContact(path.at(station + d), busBody, origin, size)) return true;
    return false;
  };
  return blocks(player) || actors.some(blocks) || other.some(blocks);
}
const duration = 9;
export class Bus {
  actor: Coach;
  next: number;
  accel = 0;
  private ride = restingRide();
  private crossingHold?: number;
  constructor(
    public path: BusPath,
    start = 8,
    speed = 0,
  ) {
    this.next = path.stops.filter((s) => s.station < start).length;
    this.actor = {
      ...path.at(start),
      bus: path.direction,
      travel: start,
      v: speed,
      doors: 0,
      kneel: 0,
      indicator: 0,
      braking: false,
      steer: 0,
      roll: 0,
      pitch: 0,
      dwell: 0,
    };
  }
  tick(
    dt: number,
    net: Network,
    player: Body,
    playerEdge: number,
    actors: Body[],
    other: Coach[],
    walk: (edge: number) => boolean,
    wet = false,
    riders: Body[] = [],
    nardoBusy = false,
  ) {
    const a = this.actor,
      path = this.path,
      stop = path.stops[this.next];
    const to = stop ? stop.station - a.travel : Infinity;
    const before = { x: a.x, z: a.z, yaw: a.yaw, v: a.v };
    const plane = coachPlane(net, a);
    const limits = trafficLimits(
      busBody,
      plane,
      wet,
      this.ride.lateral,
      false,
      a.loadRatios,
    );
    const last = path.stops[this.next - 1];
    const leaving =
      !avenueRoute(path.direction) && last && a.travel - last.station < 18;
    const roadLimit = net.way(a.edge)[7] || 30;
    let limit = Math.min(9.3, roadLimit / 3.6);
    if (path.direction === line24) {
      const { u } = diegoFrame(a);
      if (u >= 112)
        limit = Math.min(
          limit,
          Math.sqrt(4.35 ** 2 + 2.6 * Math.max(0, u - 144)),
        );
    }
    for (const curve of path.curves) {
      const d = curve.station - a.travel;
      if (d > -3 && d < 44)
        limit = Math.min(
          limit,
          Math.sqrt(curve.speed ** 2 + 2.6 * Math.max(d - 2, 0)),
        );
    }
    const bend = angle(path.at(a.travel + 13).yaw - a.yaw);
    a.indicator = avenueRoute(path.direction)
      ? to < 25
        ? 1
        : 0
      : leaving
        ? -1
        : to < 29
          ? a.dwell > duration - 1.6
            ? -1
            : 1
          : Math.abs(bend) > 0.42
            ? Math.sign(bend)
            : 0;
    const ring =
      path.ojeda &&
      a.travel > path.ojeda.start - 70 &&
      a.travel < path.ojeda.exit + 5
        ? path.ojeda
        : path.gregorio;
    if (ring && a.travel >= ring.start - 6 && a.travel < ring.exit + 2)
      a.indicator = Number(a.travel >= ring.indication);
    if (to < 65)
      limit = Math.min(
        limit,
        Math.sqrt(4.35 ** 2 + 2.6 * Math.max(to - 24, 0)),
      );
    if (leaving) limit = Math.min(limit, 4.35);
    let remaining = Math.min(to, path.terminus - a.travel);
    if (nardoBusy && path.nardo && a.travel <= path.nardo.hold)
      remaining = Math.min(remaining, path.nardo.hold - a.travel);
    // A 10 m bus needs to clear the merge with its tail. Check the
    // circulating lane early, until the nose commits to the entry.
    for (const entry of path.entries) {
      const d = entry.station - a.travel;
      if (d < 6.4 || d > 52) continue;
      limit = Math.min(limit, Math.sqrt(4.35 ** 2 + 2.6 * Math.max(d - 10, 0)));
      // The node can be behind a circulating car already entering the
      // swept area of the bus. Reserve the arc up to the physical merge.
      if (entry.edge === path.gregorio?.edge || entry.edge === path.ojeda?.edge)
        continue;
      if (entry.merge !== undefined) {
        const merge = entry.merge;
        const line = d - (entry.archivero ? 9.53 : 10.25);
        // A vehicle can enter the prediction horizon on the far side of
        // the roundabout *after* our last feasible stop. Braking instantly
        // there would strand the bus's nose in the outside lane. Commit
        // to the entry, keeping the swept-body check below active.
        const committed =
          a.v > 0.1 && line < (a.v * a.v) / (2 * Math.min(4.75, limits.brake));
        const blocked = (p: Pose & { v?: number }) =>
          p !== a && !committed && profesorConflict(merge, p, wet, true);
        if (blocked(player) || actors.some(blocked) || other.some(blocked))
          // On Archivero the short pocket fits the 35 only when
          // its rear corner clears the last stripe at the yield line.
          remaining = Math.min(remaining, line);
      } else if (
        approachingEntry(net, entry.edge, player, playerEdge, 7) ||
        actors.some((p) =>
          approachingEntry(net, entry.edge, p, p.edge ?? 0, 7),
        ) ||
        other.some(
          (o) => o !== a && approachingEntry(net, entry.edge, o, o.edge, 10),
        )
      ) {
        remaining = Math.min(remaining, d - 9.2);
      }
    }
    for (const crossing of path.crossings) {
      const d = crossing.station - a.travel;
      if (d <= busBody.length / 2 + 2.2 || d >= 60) continue;
      const node = net.controls.get(net.to(crossing.edge))?.[1];
      const arch = archWalk(node);
      const avenue = juanSignal(node);
      const mimosa = mimosaWalk(node);
      const road =
        arch ??
        (mimosa
          ? { setback: mimosa.setbacks[+(crossing.edge < 0)] }
          : undefined) ??
        ojedaWalk(node) ??
        gregorioWalk(node) ??
        avenue;
      const inlet = ring?.inlet === crossing.edge;
      const conflict = (p: Body) =>
        p !== a &&
        ring &&
        (ring === path.ojeda
          ? ojedaConflict(ring.merge, p, wet, true)
          : gregorioConflict(ring.merge, p, wet));
      const queue =
        road &&
        d > busBody.length / 2 + road.setback &&
        (arch && !highWalks.includes(arch)
          ? archQueue(arch, a, busBody.length, player, actors, other)
          : queueAcross(path, crossing.station, a, player, actors, other) ||
            (inlet &&
              (conflict(player) ||
                actors.some(conflict) ||
                other.some(conflict) ||
                (ring.exit - crossing.station < 65 &&
                  queueAcross(path, ring.exit, a, player, actors, other)))));
      const request = walk(crossing.edge);
      if (road) {
        // A request made after the last feasible braking point must
        // leave time for the bus to clear. The walker still checks the
        // approach before stepping down. Latch an accepted stop until
        // release so a change of friction cannot cancel it mid-brake.
        if (!queue && !request) {
          if (this.crossingHold === node) this.crossingHold = undefined;
        } else if (this.crossingHold !== node) {
          const room = d - busBody.length / 2 - road.setback - 0.35;
          if (
            room <
            0.22 +
              0.26 * a.v +
              (a.v * a.v) / (2 * Math.max(0.1, Math.min(4.5, limits.brake)))
          )
            continue;
          this.crossingHold = node;
        }
      }
      if (queue || request) {
        const lights = signalPlan(node);
        // The new bar lies closer to the OSM node than the other school crossings.
        // Keep the hold until the refuge is reached, even inside 9.7 metres.
        if (
          (schoolCrossing(node) || crossingAt(node)) &&
          node !== dobleMain.node &&
          node !== paso76.node &&
          !road &&
          node !== albahacaWalk.node &&
          d < 9.7
        )
          continue;
        const reserve = avenue
          ? avenue.setback + 0.46
          : lights
            ? -lights.stop + 0.43
            : schoolCrossing(node)
              ? schoolSetback(node!, crossing.edge) + 0.35
              : crossingAt(node)
                ? 4.85
                : mallLines.has(node ?? 0)
                  ? mallReserve(node, path.at(crossing.station))
                  : 3.85;
        remaining = Math.min(remaining, d - busBody.length / 2 - reserve);
      }
    }
    // Sweep the bus envelope along the future curve. A car that is alongside
    // the platform must be allowed to pass before we rejoin the driving lane.
    let hardStop = remaining;
    const scan = Math.min(48, Math.max(15, 9 + a.v * 1.1 + (a.v * a.v) / 5));
    const check = (p: Body, index: number, isBus = false, bike = false) => {
      if (
        p === a ||
        distance(p, a) > scan + 12 ||
        !overlapsLevel(net, a, a.edge, p, p.edge ?? (bike ? 0 : playerEdge))
      )
        return;
      const size = bike ? cycleEnvelope : isBus ? busBody : cars[index];
      const centre = p === player ? bodyCenter(p, cars[index]) : p;
      const { along, right } = local(centre, a);
      // A bicycle passing the rear doors can reach the front of the
      // coach before it completes a pull-out. Keep the rear blind spot
      // in the check until both ends of the bike have passed the nose.
      if (
        bike &&
        leaving &&
        a.v < 0.01 &&
        ((p.v ?? 0) > 0.12 || along > 0) &&
        Math.cos(p.yaw - a.yaw) > 0.76 &&
        Math.abs(right) < 3.54 &&
        along < busBody.length / 2 + riderSize.length / 2 + 0.92 &&
        along + 2.6 * (p.v ?? 0) > -busBody.length / 2 - riderSize.length / 2
      )
        remaining = hardStop = 0;
      if (along < -size.length / 2 && Math.abs(right) < 2.7) return;
      if (
        !bike &&
        leaving &&
        Math.abs(right) < 4.4 &&
        right < 0 &&
        Math.abs(Math.sin(p.yaw - a.yaw)) < 0.32 &&
        Math.cos(p.yaw - a.yaw) > 0 &&
        along < 6 &&
        along + 1.8 * (p.v ?? 0) > -6 &&
        Math.abs(right) > 2.0
      )
        remaining = hardStop = 0;
      if (along < 0) return;
      // Oncoming traffic in the other lane must not be mistaken for a
      // queue, especially on the tighter arcs at either end of the street.
      // Project both corners. A car turning across La Feria may have
      // its centre in the far lane and its tail still in the bus path.
      const relative = p.yaw - a.yaw;
      const halfAcross =
        (size.width * Math.abs(Math.cos(relative)) +
          size.length * Math.abs(Math.sin(relative))) *
        0.5;
      if (
        Math.cos(relative) < -0.55 &&
        Math.abs(right) > halfAcross + busBody.width / 2 + 0.12
      )
        return;
      for (let d = 0; d < scan && d < remaining + 2.8; d += 0.7) {
        const here = path.at(a.travel + d);
        if (hullContact(here, busBody, centre, size)) {
          // The last 70 cm interval can otherwise consume the entire
          // stopping margin in a single frame, even behind a stationary
          // queue. Refine the time of first overlap along the actual bend.
          let lo = Math.max(0, d - 0.7),
            hi = d;
          for (let j = 0; j < 9 && hi > lo; j++) {
            const mid = (lo + hi) / 2;
            if (hullContact(path.at(a.travel + mid), busBody, centre, size))
              hi = mid;
            else lo = mid;
          }
          remaining = Math.min(remaining, lo - 2.1);
          break;
        }
      }
    };
    check(player, player.index ?? 0);
    actors.forEach((p, i) => check(p, trafficModel(p.slot ?? i)));
    other.forEach((p) => check(p, 0, true));
    riders.forEach((p) => check(p, 0, false, true));
    if (stop && to <= 0.0001 && a.v < 1.8 * dt * dt) {
      a.travel = stop.station;
      a.dwell += dt;
      a.v = 0;
      a.braking = true;
      this.accel = 0;
      a.platform = stop.ref;
      a.doors =
        ease((a.dwell - 0.6) / 1.05) * ease((duration - 1.65 - a.dwell) / 1.05);
      a.kneel = ease(a.dwell / 0.85) * ease((duration - 0.8 - a.dwell) / 0.85);
      if (a.dwell >= duration) {
        this.next++;
        a.dwell = 0;
        a.platform = undefined;
      }
    } else {
      // Allow more approach distance on wet paint and descents. The
      // reserve is available for a sudden queue or pedestrian request.
      const plan = Math.min(wet ? 1.29 : 1.55, limits.plan);
      const brake = Math.min(4.75, limits.brake);
      // For a planned stop, taper deceleration in the last 42 cm.
      // With distance x remaining, v proportional to x^(2/3) gives a
      // constant rate of brake release. Its integral joins the constant
      // deceleration branch at x=L with the same acceleration.
      const planned =
        remaining === to || remaining === path.terminus - a.travel;
      const distance = planned
        ? Math.max(0.75 * remaining, remaining - 0.42 / 4)
        : remaining;
      const target = Math.min(
        limit,
        Math.sqrt(2 * plan * Math.max(0, distance)),
      );
      const braking = planned
        ? a.v > 0 &&
          ((remaining < 0.42 && this.accel < 0) ||
            2 * plan * (distance - 0.24 * a.v) <= a.v * a.v)
        : a.v > 0 && 2 * plan * (distance - 0.12) <= a.v * a.v;
      const wanted = braking
        ? -Math.min(brake, (a.v * a.v) / (2 * Math.max(1e-8, distance)))
        : clamp((target - a.v) * 3.1, -brake, Math.min(1.22, limits.power));
      const hard = remaining < (a.v * a.v) / 4.7 + (planned ? 0 : 0.6);
      this.accel += clamp(
        wanted - this.accel,
        -(hard ? 15 : 3.2) * dt,
        2.6 * dt,
      );
      if (
        (!planned || hard) &&
        remaining > 0 &&
        a.v > 0 &&
        a.v * a.v > (2 * plan + 0.4) * remaining
      )
        this.accel = Math.min(this.accel, wanted);
      this.accel = clamp(this.accel, -brake, limits.power);
      const v = Math.max(0, a.v + this.accel * dt);
      // A moving queue's 2.1 m following gap is a target, not a wall.
      // Let the brakes finish the stop inside that margin, retaining
      // 70 cm before contact and every stricter line or platform limit.
      const available = Math.min(hardStop, remaining + 1.4);
      const advance = Math.max(0, Math.min(available, (a.v + v) * 0.5 * dt));
      a.travel += advance;
      a.v = advance >= available ? 0 : v;
      a.braking = this.accel < -0.15 || a.v < 0.1;
    }
    Object.assign(a, path.at(a.travel));
    const pose = trafficRide(
      busBody,
      plane,
      this.ride,
      before,
      a,
      dt,
      a.chassis,
    );
    a.chassis = pose.chassis;
    a.loadRatios = coachLoads(plane, (a.v - before.v) / dt, this.ride.lateral);
    a.lifts = plane.patches?.map((p) => p.rise ?? 0);
    if (before.v + a.v > 0) {
      // Read a chord ahead of and behind the axle to filter the joins
      // in the guide. Rate-limit the rack, keeping its lock at a halt.
      const span = Math.max(1, a.v * 0.2);
      const yaw = angle(
        path.at(a.travel + span).yaw - path.at(a.travel - span).yaw,
      );
      const lock = Math.atan((busBody.base * yaw) / (2 * span));
      a.steer += clamp(lock - a.steer, -0.9 * dt, 0.9 * dt);
    }
    // Bank and grade are already applied at the wheels by the bus
    // model. Kneeling adds its own displacement only while stopped.
    a.roll = this.ride.roll;
    a.pitch = this.ride.pitch;
  }
}

// Stream one vehicle per direction around the nearest stop. Timings are
// independent of real timetables. Never recycle a vehicle beside the driver.
export class Service {
  runs: Bus[] = [];
  private nardoOwner?: Bus;
  private nextSpawn = new Array<number>(line24 + 1).fill(0);
  private time = 0;
  constructor(private net: Network) {}
  get actors() {
    return this.runs.map((r) => r.actor);
  }
  occupied(node: number, bus: Coach) {
    const run = this.runs.find((r) => r.actor === bus);
    const station = run?.path.junctions.get(node);
    if (station === undefined) return false;
    const gap = station - bus.travel;
    return (
      gap > -busBody.length / 2 - 2.5 &&
      gap < busBody.length / 2 + 3.1 * bus.v + 3
    );
  }
  populate(player: Pose, cars: Pose[]) {
    this.runs = this.runs.filter((run) => {
      const a = run.actor,
        end = a.travel > run.path.terminus - 0.01;
      if (distance(player, a) < (end ? 150 : 420)) return true;
      this.nextSpawn[a.bus] = this.time + (end ? 17 : 5);
      return false;
    });
    const paths: BusPath[] = [];
    if (Math.abs(player.x - 45935) < 480 && Math.abs(player.z - 10560) < 765)
      paths.push(...busPaths(this.net));
    if (distance(player, avenues[0].site) < 335)
      paths.push(...avenuePaths(this.net));
    const north24 = dobleFrame(player).u >= 301;
    if (distance(player, north24 ? stop76 : paradaStop) < 244) {
      const { u, q } = diegoFrame(player);
      if (
        Math.abs(q) < 32 &&
        (this.time === 0
          ? u >= 40 && u < 414
          : u < 0 || (u > 240 && u < 274) || (u > 301 && u < 340))
      )
        paths.push(...paradaPaths(this.net));
    }
    for (const path of paths) {
      if (
        this.nextSpawn[path.direction] > this.time ||
        this.runs.some((run) => run.path === path)
      )
        continue;
      const near =
        path.direction === line24
          ? path.stops[north24 ? 0 : 1]
          : path.stops.reduce((a, b) =>
              distance(a, player) < distance(b, player) ? a : b,
            );
      // In the long gap between Juan Carlos I and Mimosa, approach
      // Ojeda from outside the ring, behind a player in the same lane.
      const arriving =
        path.ojeda && distance(player, ojeda) < 110 ? path.ojeda : undefined;
      if (
        !arriving &&
        distance(near, player) > (path.direction === line24 ? 244 : 224)
      )
        continue;
      const lead =
        near.ref === 670
          ? 46
          : near.ref === 663
            ? 17
            : avenueRoute(path.direction) && near === path.stops[1]
              ? 46
              : 30;
      const first = this.time === 0;
      const starts = arriving
        ? first
          ? [35, 56, 75, 129, 161]
          : [173, 208, 239]
        : path.direction === line24
          ? north24
            ? [near.station - 12, near.station, 0]
            : first && diegoFrame(player).u >= 180
              ? [
                  near.station - (path.crossings[1].station - 55.6),
                  near.station - (path.crossings[1].station - 36.6),
                  108,
                ]
              : first && diegoFrame(player).u > 118
                ? [108, 40, 8, 0]
                : [40, 8, 0]
          : first
            ? [lead, 8, 0, 85, 155]
            : [175, 225, 270];
      for (const ahead of starts) {
        const start = Math.max(
          avenueRoute(path.direction)
            ? 43
            : path.direction === line24
              ? north24
                ? 1
                : 12
              : 8,
          (arriving?.start ?? near.station) - ahead,
        );
        // A streamed-in bus must have room to give way before the
        // zebra. Never insert it into the circulating lane or its exits.
        if (
          (path.nardo && start > path.nardo.hold && start < path.nardo.clear) ||
          [path.gregorio, path.ojeda].some(
            (r) => r && start > r.start - 32 && start < r.exit + 15,
          )
        )
          continue;
        const p = path.at(start);
        if (
          distance(player, p) < (first ? 14 : 125) ||
          cars.some(
            (q) => distance(q, p) < (avenueRoute(path.direction) ? 9 : 20),
          ) ||
          this.runs.some((r) => distance(r.actor, p) < 12)
        )
          continue;
        this.runs.push(
          new Bus(path, start, ahead === 0 ? 0 : ahead <= 20 ? 3.7 : 6),
        );
        break;
      }
    }
  }
  tick(
    dt: number,
    time: number,
    player: Body,
    playerEdge: number,
    cars: Body[],
    walk: (edge: number) => boolean,
    wet = false,
    riders: Body[] = [],
  ) {
    this.time = time;
    // Only the two coaches share this reservation. Cars, queues and
    // pedestrians retain their independent swept-body and crossing checks.
    let nearest = Infinity;
    if (
      this.nardoOwner &&
      (!this.runs.includes(this.nardoOwner) ||
        this.nardoOwner.actor.travel >= this.nardoOwner.path.nardo!.clear)
    )
      this.nardoOwner = undefined;
    if (!this.runs.length) return;
    if (!this.nardoOwner) {
      for (const run of this.runs) {
        const zone = run.path.nardo;
        if (!zone || run.actor.travel >= zone.clear) continue;
        const d = zone.hold - run.actor.travel;
        if (d <= 38 && d < nearest) {
          this.nardoOwner = run;
          nearest = d;
        }
      }
    }
    const actors = this.actors;
    for (const run of this.runs)
      run.tick(
        dt,
        this.net,
        player,
        playerEdge,
        cars,
        actors,
        walk,
        wet,
        riders,
        !!this.nardoOwner && run !== this.nardoOwner,
      );
  }
}
