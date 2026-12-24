import { acaciaRoute } from "./acacia-lanes.ts";
import {
  boschMerge,
  boschStraight,
  chooseCocotero,
  cocoteroEntry,
  cocoteroGap,
  cocoteroInner,
  cocoteroTravel,
  onCocotero,
} from "./cocotero-lanes.ts";
import {
  violetaRoute,
  onVioleta,
  violetaGap,
  guidedEntries,
} from "./violeta-lanes.ts";
import {
  chooseGarden,
  gardenTravel,
  gardenGap,
  onGarden,
  gardenEntries,
} from "./gardenia.ts";
import { ojeda } from "./ojeda.ts";
import {
  chooseOjeda,
  ojedaEntries,
  onOjeda,
  ojedaGap,
  ojedaTravel,
} from "./ojeda-lanes.ts";
import { at } from "./light-frame.ts";
import { juanBar, juanSignal, juanWalk, juanLevel } from "./juan-carlos.ts";
import { archTurn } from "./archivero-turn.ts";
import { gregorio, manzanillaWalk } from "./gregorio.ts";
import {
  chooseGregorio,
  gregorioEntries,
  onGregorio,
  gregorioGap,
  gregorioTravel,
} from "./gregorio-lanes.ts";
import { archQueue } from "./archivero-queue.ts";
import { archWalk, archAxis } from "./archivero.ts";
import { profesorRadius } from "./profesor-road.ts";
import {
  chooseProfesor,
  onProfesor,
  profesorGap,
  profesorTravel,
  profesorEntries,
} from "./profesor-lanes.ts";
import { profesorRing } from "./profesor-ring.ts";
import {
  parkingChoice,
  parkingLane,
  parkingGap,
  penichetConflict,
} from "./diego-lanes.ts";
import { penichetRow } from "./penichet.ts";
import { dobleNode, paso76 } from "./diego-norte.ts";
import {
  oppositeAtSplit,
  terraceEntry,
  terraceExit,
  terraceTurn,
  terraceGap,
  chooseTerrace,
} from "./terrace-traffic.ts";
import { terraceWay } from "./alferez-terrace.ts";
import {
  serviceStraight,
  planMeeting,
  pullInPose,
  type PullIn,
} from "./terrace-meeting.ts";
import { forkSite, forkArm, forkStop, stopWidth } from "./pirez-fork.ts";
import { frame } from "./light-frame.ts";
import {
  pilarEntry,
  pilarLane,
  pilarSignal,
  pilarAccess,
  donanteConflict,
  inPilar,
  PilarPriority,
  onPilar,
} from "./pilar-lanes.ts";
import { miniNode } from "./mini.ts";
import { miniLane, inMini, MiniPriority, miniEntry } from "./mini-lanes.ts";
import { paradaNode } from "./parada.ts";
import {
  onRada,
  radaLane,
  radaReserve,
  radaIndicator,
  radaDriverGap,
} from "./rada-lanes.ts";
import {
  reinaGap,
  reinaApproach,
  reinaReserve,
  reinaStop,
  reinaLane,
  onReina,
} from "./reina-lanes.ts";
import {
  estateLane,
  onEstate,
  nearEstateTurn,
  estateReserve,
} from "./mercedes-lanes.ts";
import { onPlaza, plazaLane, plazaReserve } from "./barranco-lanes.ts";
import { barryStop } from "./barry.ts";
import {
  barryEntry,
  barryLane,
  barryReserve,
  onBarry,
  inBarry,
} from "./barry-lanes.ts";
import { gardenWalk, reinaNode } from "./reina.ts";
import { westNode } from "./pilar-west.ts";
import { diegoNode } from "./diego.ts";
import { northNode, northStopGap, northSurvey } from "./norte-frame.ts";
import { palmNode } from "./palm-crossing.ts";
import { riseNode } from "./pirez-rise.ts";
import { courtGuide } from "./court-speed.ts";
import { aulagaNode } from "./aulaga.ts";
import {
  pirezLane,
  PirezPriority,
  isPirez,
  aulagaLane,
  changeJunction,
  laneProgress,
} from "./pirez-lanes.ts";
import { pirez, pirezNode } from "./pirez.ts";
import { DiazMerges } from "./diaz-traffic.ts";
import { harald, flickWalk, flickPerson, flickSetback } from "./harald.ts";
import { haraldLane, HaraldPriority, flickRoute } from "./harald-lanes.ts";
import {
  upperRoad,
  acrossUpper,
  upperBarOffset,
  upperPhase,
} from "./alferez-sur.ts";
import { exitGap, exitPace } from "./valeriano-queue.ts";
import { driverYield, valerianoLink, valerianoGap } from "./valeriano-lanes.ts";
import {
  valeriano,
  ringWays,
  laneRadius,
  radius as ringRadius,
} from "./valeriano.ts";
import {
  type Orbit,
  independent,
  planOrbit,
  steerOrbit,
  orbitAdvance,
  orbitPose,
} from "./valeriano-orbit.ts";
import { farinosGap, farinosLink } from "./farinos-lanes.ts";
import { farinos, farinosRing, farinosWalk, acrossFarinos } from "./farinos.ts";
import {
  alferezArm,
  alferezLane,
  FeriaPriority,
  mergeGap,
  oppositeSlip,
} from "./alferez-lanes.ts";
import { alferez, alferezZebras, acrossAlferez } from "./alferez.ts";
import { chooseFeria } from "./feria-lanes.ts";
import {
  feriaArm,
  acrossFeria,
  feriaRing,
  feria,
  feriaZebras,
} from "./feria.ts";
import { crossingAt } from "./avenue.ts";
import { AvenueCrossings, refugeNodes } from "./avenue-crossings.ts";
import {
  signalPlan,
  lightTime,
  progress,
  traverse,
  stopEdge,
} from "./lights.ts";
import { passPose, planPass, type Pass } from "./passing.ts";
import {
  frame as streetFrame,
  station as streetStation,
  entrance,
  bar,
  fondosWay,
  changeSite,
  length as streetLength,
} from "./fondos.ts";
import { CycleTraffic } from "./cycling.ts";
import { arenaCrossings, arenaWay } from "./matias.ts";
import { Service, type Coach, busBody } from "./transit.ts";
import { SchoolCrossings } from "./school-crossings.ts";
import {
  schoolCrossing,
  schoolSetback,
  albahaca,
  halfLane,
  laneCentre,
  busBays,
} from "./saramago.ts";
import { local, offset } from "./parking.ts";
import { passageSpeed } from "./calming.ts";
import { approachingEntry, ringLane, type Lane } from "./ring-lanes.ts";
import { ringWay, inJunction } from "./lazaro.ts";
import { approachLane, onStripes } from "./roundabout.ts";
import { ParkCrossing } from "./crossing.ts";
import { hoyaAxis } from "./parking.ts";
import { overlapsLevel, trafficModel } from "./contact.ts";
import { cars } from "./vehicle.ts";
import {
  restingRide,
  trafficLimits,
  trafficRide,
  type Ride,
} from "./traffic-ride.ts";
import {
  Network,
  sharedWay,
  type Pose,
  type Control,
  distance,
  angle,
  clamp,
  rng,
  width,
} from "./network.ts";
function stage(time: number, yaw: number) {
  return (time + (Math.abs(Math.sin(yaw)) > 0.707 ? 29 : 0)) % 58;
}
export const phase = (time: number, yaw: number) => {
  const n = stage(time, yaw);
  return n < 24 ? "green" : n < 27 ? "amber" : "red";
};
export type Chassis = {
  pitch: number;
  roll: number;
  rise: number;
  rotation: number[];
};
export type Participant =
  | Coach
  | (Pose & {
      bus?: undefined;
      slot?: number;
      wheel?: number;
      chassis?: Chassis;
      edge?: number;
      braking?: boolean;
      reversing?: boolean;
      indicator?: number;
      v?: number;
    });
type Agent = Participant & {
  slot?: number;
  ride?: Ride;
  orbit?: Orbit;
  lane?: Lane;
  passing?: Pass;
  edge: number;
  through?: boolean;
  clearingRise?: boolean;
  fromTerrace?: number;
  pullIn?: PullIn;
  next: number;
  indicator: number;
  braking: boolean;
  t: number;
  v: number;
  wait: number;
  target: number;
  done: boolean;
};
// Leave time to restart on the climb, and room beyond the merge for
// the whole car. Player edge IDs can change near the lane boundary.
export function forkConflict(b: Pose & { v?: number }) {
  const { u, q } = frame(b, forkSite);
  return (
    u >= -Math.max(14, 6 + Math.max(0, b.v ?? 0) * 5.5) &&
    u <= 11 &&
    q > 0.3 &&
    q < 4.96 &&
    Math.cos(b.yaw - forkSite.yaw) > 0.76
  );
}
// These crossings reserve room for the entire bonnet even behind a queue.
function reserveNose(id?: number) {
  return (
    dobleNode(id) ||
    id === miniNode ||
    id === paradaNode ||
    id === diegoNode ||
    id === northNode ||
    id === westNode ||
    reinaNode(id)
  );
}
// Both directions may have a link shorter than the braking distance.
function anticipateWalk(id?: number) {
  return id === riseNode || id === palmNode || reserveNose(id);
}
function plannedCar(p: Pose): p is Agent {
  return "lane" in p && "t" in p;
}
export function applies(net: Network, i: number) {
  const c = net.controls.get(net.to(i));
  if ((c?.[4] === "forward" && i < 0) || (c?.[4] === "backward" && i > 0))
    return;
  return c;
}
function circleLink(net: Network, i: number) {
  return farinosLink(net, i) ?? valerianoLink(net, i);
}
export function controlled(c: Control | undefined) {
  return (
    c?.[2] === "traffic_signals" ||
    (c?.[2] === "crossing" && c[6] === "traffic_signals")
  );
}
function signalAxis(net: Network, i: number) {
  const node = net.to(i);
  const walk = farinosWalk(net.controls.get(node)?.[1]);
  if (walk) return walk.yaw;
  // One reference orientation per pedestrian crossing, even on a bend.
  const ref =
    (net.controls.get(node)?.[2] === "crossing" && net.head[node]) || i;
  return net.segment(ref).yaw;
}
export function signalPhase(net: Network, i: number, time: number) {
  const s = signalPlan(net.controls.get(net.to(i))?.[1]);
  return s ? lightTime(s, time).color : phase(time, signalAxis(net, i));
}
export function pedestrianPhase(net: Network, i: number, time: number) {
  const s = signalPlan(net.controls.get(net.to(i))?.[1]);
  const { t, green } = s
    ? lightTime(s, time)
    : { t: stage(time, signalAxis(net, i)) - 27, green: 31 };
  if (t < 1.5 || t >= green - 2) return "red";
  return t < green - 6 ? "green" : "flash";
}
function passage(net: Network, i: number, time: number) {
  const id = net.to(i);
  const node = net.controls.get(id)?.[1];
  if (node && arenaCrossings.some((s) => s.node === node)) return null;
  if (
    net.controls.get(id)?.[1] === upperRoad.node ||
    flickWalk(net.controls.get(id)?.[1])
  ) {
    return upperPhase(id, time).progress;
  }
  if (
    schoolCrossing(node) ||
    crossingAt(net.controls.get(id)?.[1]) ||
    refugeNodes.has(net.controls.get(id)?.[1] ?? 0)
  )
    return null;
  const crossing = alferezZebras.get(net.controls.get(id)?.[1] ?? 0);
  if (crossing) {
    const t = (time + (crossing.node % 27)) % 41;
    const duration = (crossing.count + 2.25) / 1.35;
    return t < duration ? t / duration : null;
  }
  if (!controlled(net.controls.get(id))) return pedestrian(time, id);
  const s = signalPlan(net.controls.get(id)?.[1]);
  if (s) return progress(s, time);
  const t = stage(time, signalAxis(net, i));
  const juan = juanSignal(node);
  const duration = Math.min(
    21,
    (juan ? juanWalk(juan).span : width(net.way(i)) + 3) / 1.35,
  );
  const walk = farinosWalk(net.controls.get(id)?.[1]);
  if (walk) {
    const dt = t - 30,
      span = (walk.count + 2.4) / 1.35;
    return dt >= 0 && dt < span ? dt / span : null;
  }
  const start = 29 + (id % 4);
  return t >= start && t < start + duration ? (t - start) / duration : null;
}
export { approachingEntry } from "./ring-lanes.ts";
export class Traffic {
  agents: Agent[] = [];
  service: Service;
  get participants(): Participant[] {
    return this.service.runs.length
      ? [...this.agents, ...this.service.actors]
      : this.agents;
  }
  crossing?: ParkCrossing;
  stadium?: ParkCrossing;
  cycles = new CycleTraffic();
  avenue = new AvenueCrossings();
  school = new SchoolCrossings();
  commercial: AvenueCrossings;
  random: () => number;
  net: Network;
  density: number;
  private pilarPriority = new PilarPriority();
  private miniPriority = new MiniPriority();
  private pirezPriority = new PirezPriority();
  private aulagaPriority = new PirezPriority(aulagaNode);
  private priority: FeriaPriority;
  private ovalMerges: DiazMerges;
  private harald = new HaraldPriority();
  private straight?: number;
  wet: boolean;
  constructor(net: Network, density: number, seed: number, wet = false) {
    this.ovalMerges = new DiazMerges(net);
    this.wet = wet;
    this.net = net;
    this.service = new Service(net);
    this.priority = new FeriaPriority(net);
    if (net.twoLaneCourse) this.straight = changeSite(net)?.edge;
    else if (changeSite(net))
      this.stadium = new ParkCrossing(
        streetStation(entrance, 0),
        0,
        entrance - bar + 0.34,
      );
    this.commercial = new AvenueCrossings("mall", density >= 3);
    this.density = density;
    this.random = rng(seed);
    const axis = hoyaAxis(net);
    if (axis) this.crossing = new ParkCrossing(axis.origin);
  }
  populate(p: Pose) {
    const net = this.net;
    this.agents = this.agents.filter((a) => distance(a, p) < 240);
    if (this.density) this.service.populate(p, this.agents);
    if (this.agents.length >= this.density * 5) return;
    const occupied = new Set(this.agents.map((a, i) => a.slot ?? i));
    let slot = 0;
    const edges = [...net.near(p.x, p.z, 150)].filter(
      (i) =>
        net.len(i) > 14 &&
        (net.way(i)[3] !== 8 || i === 56713) &&
        net.way(i)[0] !== sharedWay,
    );
    const attempts = distance(p, harald) < 190 ? 64 : 40;
    for (
      let n = 0;
      n < attempts && this.agents.length < this.density * 5 && edges.length;
      n++
    ) {
      let i = edges[Math.floor(this.random() * edges.length)];
      if (!net.way(i)[4] && this.random() < 0.5) i = -i;
      const t = 0.2 + 0.6 * this.random();
      // A new car rolls at 2 m/s. Leave the same 3.1 m resting distance
      // used by the queue solver, plus v² / (2a) at its 2.5 m/s² approach.
      const light = signalPlan(applies(net, i)?.[1]);
      if (
        (light || juanBar(i)) &&
        (1 - t) * net.len(i) < stopEdge(light, i) + 3.1 + 4 / 5
      )
        continue;
      if (
        (schoolCrossing(applies(net, i)?.[1]) ||
          crossingAt(applies(net, i)?.[1]) ||
          refugeNodes.has(applies(net, i)?.[1] ?? 0) ||
          applies(net, i)?.[1] === upperRoad.node ||
          flickWalk(applies(net, i)?.[1])) &&
        (1 - t) * net.len(i) < 10
      )
        continue;
      // Near a junction shared with a bus, allow for the swept front
      // corner and the stopping distance before creating a moving car.
      if (
        (1 - t) * net.len(i) < 10 &&
        net.choices(i).length > 1 &&
        this.service.runs.some((r) => r.path.junctions.has(net.to(i)))
      )
        continue;
      // Create turning cars before their decision point, never halfway
      // between the guide's tangents on the short sides of Gardenia.
      if (
        Math.abs(i) === 56958 ||
        Math.abs(i) === 202573 ||
        i === -202572 ||
        i === 159651 ||
        (guidedEntries.includes(i) && (1 - t) * net.len(i) < 15) ||
        cocoteroInner.includes(i) ||
        (gardenEntries.includes(i) && (1 - t) * net.len(i) < 10)
      )
        continue;
      const pos = approachLane(net, i, t);
      // A short exit can begin right on a zebra. Even when the next
      // control is far away, do not insert a car over someone crossing.
      if (
        this.school.walkers.some(
          (w) => (w.walking || w.progress > 0) && distance(w, pos) < 9,
        ) ||
        this.commercial.walkers.some(
          (w) => (w.walking || w.progress > 0) && distance(w, pos) < 9,
        ) ||
        this.avenue.walkers.some((w) => w.walking && distance(w, pos) < 9)
      )
        continue;
      if (
        Math.abs(i) === 56663 ||
        ((i === 56417 || i === 56418) && distance(pos, forkSite) < 16)
      )
        continue;
      if (
        net.diaz.has(i) ||
        distance(pos, farinos) < 52 ||
        distance(pos, valeriano) < 39 ||
        distance(pos, ojeda) < 62 ||
        distance(pos, gregorio) < 60 ||
        distance(pos, profesorRing) < 49 ||
        distance(pos, feria) < 36 ||
        distance(pos, alferez) < 29 ||
        distance(pos, harald) < 30 ||
        distance(pos, pirez) < 24 ||
        inBarry(i) ||
        i === -224674 ||
        i === 188759 ||
        (i === 25534 && net.len(i) * (1 - t) < 14) ||
        (i === -25535 && net.len(i) * (1 - t) < 7) ||
        inPilar(pos) ||
        inMini(pos) ||
        distance(pos, aulagaNode) < 24 ||
        inJunction(net.way(i)[0], pos, 36) ||
        distance(p, pos) < (this.agents.length ? 45 : 24) ||
        distance(p, pos) > 176 ||
        (this.stadium && distance(pos, this.stadium.at) < 16) ||
        (this.crossing && distance(pos, this.crossing.at) < 15) ||
        (this.cycles.person && distance(pos, this.cycles.person) < 18) ||
        (this.cycles.outer.person &&
          distance(pos, this.cycles.outer.person) < 18) ||
        this.service.runs.some((r) => distance(r.actor, pos) < 28) ||
        this.agents.some((a) => distance(pos, a) < 14)
      )
        continue;
      // Keep geometry, lights, clearance and proximity probes attached
      // to the same vehicle for its lifetime. Only recycle vacated slots.
      while (occupied.has(slot)) slot++;
      this.agents.push({
        ...pos,
        slot: slot++,
        edge: i,
        next: 0,
        indicator: 0,
        braking: false,
        t,
        v: 2,
        wait: 0,
        target: 0.68 + 0.26 * this.random(),
        done: false,
      });
    }
  }
  tick(dt: number, time: number, player: Pose, playerEdge = 0) {
    const net = this.net;
    this.cycles.tick(
      net,
      dt,
      time,
      player,
      this.agents,
      this.density,
      this.service.actors,
    );
    if (this.density) this.stadium?.tick(time, player, this.agents);
    if (this.density || this.crossing?.attempt)
      this.crossing?.tick(time, player, this.agents);
    if (this.density)
      this.avenue.tick(time, player, this.agents, this.service.actors);
    if (this.density) {
      this.school.tick(time, player, this.agents, this.service.actors);
      this.commercial.tick(
        time,
        player,
        this.agents,
        this.service.actors,
        (yaw) => {
          // Leave enough of the pedestrian green for the 12 m crossing.
          const n = stage(time, yaw);
          return n >= 29 && n <= 42;
        },
        this.cycles.riders,
      );
    }
    const requested = (node?: number) =>
      !!node &&
      (this.school.requested.has(node) ||
        this.avenue.requested.has(node) ||
        this.commercial.requested.has(node));
    this.service.tick(
      dt,
      time,
      player,
      playerEdge,
      this.agents,
      (edge) =>
        (this.cycles.outer.node !== undefined &&
          applies(net, edge)?.[1] === this.cycles.outer.node) ||
        requested(applies(net, edge)?.[1]) ||
        passage(net, edge, time) !== null ||
        (controlled(applies(net, edge)) &&
          (juanBar(edge)
            ? signalPhase(net, edge, time) !== "green"
            : signalPhase(net, edge, time) === "red")),
      this.wet,
      this.cycles.riders,
    );
    const buses = this.service.actors;
    this.harald.update(this.agents, dt, player);
    for (const a of this.agents) changeJunction(net, a);
    this.pilarPriority.update(this.agents, player, buses);
    this.miniPriority.update(this.agents, player, buses);
    this.pirezPriority.update(this.agents, player, buses);
    this.aulagaPriority.update(this.agents, player, buses);
    for (const a of this.agents) {
      const i = a.edge,
        r = net.way(i),
        link = circleLink(net, i),
        oval = net.diaz.get(i),
        mouth = this.ovalMerges.approach(i),
        control = applies(net, i),
        options = net.choices(i).filter(
          (j) =>
            // Keep ambient drivers on Alférez instead of crossing the
            // painted island to enter the side street.
            parkingChoice(i, j) &&
            !(i === -228913 && j === 188731) &&
            !(i === 188738 && j !== 224671) &&
            !(i === -56418 && j === -56663) &&
            // The stop line and the arrow take up the whole mouth of
            // Acacia, although the map has it open in both directions.
            !(i === 159654 && j === -56949) &&
            // Turning into Cocotero starts from the other lane, with a guide.
            !(i === 63209 && j === -79997) &&
            net.way(j)[0] !== sharedWay &&
            // The two flares share the eastern crossing node. A U-turn here
            // cuts across the hatched nose and the approaching traffic.
            !(r[0] === 38062339 && net.way(j)[0] === 824199619),
        );
      let orbitSignal = 0;
      const circulating = link && ringWays.has(r[0]);
      if (circulating) {
        const o = (a.orbit ??= planOrbit(net, i, this.random()));
        if (o) {
          const s = o.base + a.t * link.length;
          orbitSignal = steerOrbit(a, o, s, [player, ...this.agents, ...buses]);
          const leave =
            o.phase === "outside" &&
            Math.abs(o.base + link.length - o.station) < 0.001;
          a.next = leave
            ? o.exit
            : (options.find((j) => ringWays.has(net.way(j)[0])) ?? 0);
        }
      }
      if (a.lane) a.next = a.lane.edges[a.lane.index].next ?? 0;
      // The southeast corner of the island cannot carry a hairpin.
      // Southwest traffic from the west turns off upstream on 224653.
      if (i === 224659 || i === 224670) a.next = 224660;

      if (!a.next && options.length) {
        // A near reversal from a through lane into a parallel access
        // road would require a multi-point manoeuvre.
        const yaw = net.segment(i).yaw;
        const direct =
          options.length > 1
            ? options.filter(
                (j) => Math.abs(angle(net.segment(j).yaw - yaw)) < 2.45,
              )
            : options;
        const choices = direct.length ? direct : options;
        a.next = choices[Math.floor(this.random() * choices.length)];
        if (terraceEntry(i)) chooseTerrace(net, a, this.agents, playerEdge);
      }
      // The short throat on Diego and the long parking aisle are shared
      // by both directions. Pick the through route before starting a turn
      // into a queue coming out of the aisle.
      if (
        i === 56608 &&
        !a.lane &&
        a.next === -188712 &&
        (this.agents.some((b) => b.edge >= 188708 && b.edge <= 188712) ||
          (playerEdge >= 188708 && playerEdge <= 188712))
      )
        a.next = 56609;
      const turn = a.next
        ? angle(net.segment(a.next).yaw - net.segment(i).yaw)
        : 0;
      const entering = !!(a.next && !r[9] && net.way(a.next)[9]);
      if (entering && !a.lane && net.way(a.next)[0] === ringWay)
        a.lane = ringLane(net, i, a.next, this.random);
      else if (entering && !a.lane && feriaRing.has(net.way(a.next)[0]))
        a.lane = chooseFeria(net, i, a.next, this.random);
      if (
        !a.lane &&
        a.next &&
        alferez.ways.includes(r[0]) &&
        alferezArm(net, i) >= 0
      ) {
        const lane = alferezLane(net, i, a.next);
        if (lane) {
          a.t = Math.min(0.99, (a.t * net.len(i)) / lane.edges[0].length);
          a.lane = lane;
        }
      }
      if (!a.lane && a.next) {
        const lane =
          violetaRoute(net, i, a.next) ??
          acaciaRoute(net, i, a.next) ??
          chooseCocotero(net, i, a.next, this.random) ??
          chooseGarden(net, i, a.next, this.random) ??
          archTurn(net, i, a.next) ??
          chooseOjeda(net, i, this.random) ??
          chooseGregorio(net, i, this.random) ??
          chooseProfesor(net, i, this.random) ??
          estateLane(net, i, a.next) ??
          barryLane(net, i, a.next, this.random) ??
          plazaLane(i, a.next) ??
          parkingLane(i, a.next) ??
          reinaLane(i) ??
          radaLane(net, i, a.next, this.random) ??
          pilarAccess(i, a.next) ??
          pilarLane(i, a.next, this.random) ??
          miniLane(i, a.next) ??
          haraldLane(net, i, a.next) ??
          pirezLane(net, i, a.next) ??
          aulagaLane(net, i, a.next);
        if (lane) {
          a.t =
            onPlaza(lane) || onReina(lane)
              ? a.t
              : isPirez(lane)
                ? laneProgress(a, lane, net)
                : Math.min(0.99, (a.t * net.len(i)) / lane.edges[0].length);
          a.lane = lane;
        }
      }
      const curve = courtGuide(net, i);
      const d = curve
        ? curve.length - curve.travel(a.t)
        : (a.lane?.edges[a.lane.index].length ??
            link?.length ??
            oval?.length ??
            net.len(i)) *
          (1 - a.t);
      a.indicator = onRada(a.lane)
        ? radaIndicator(a, a.lane)
        : onPilar(a.lane)
          ? pilarSignal(a, a.lane)
          : a.orbit
            ? orbitSignal
            : r[9]
              ? Number(
                  !!a.next && !net.way(a.next)[9] && d < Math.max(14, a.v * 3),
                )
              : !entering &&
                  d < Math.max(14, a.v * 3) &&
                  Math.abs(turn) > 0.43 &&
                  options.length > 1
                ? Math.sign(turn)
                : 0;
      if (
        (i === 56637 && d < 19) ||
        i === 56638 ||
        i === 56639 ||
        i === 56669 ||
        i === 56670 ||
        (i === 56608 && a.next === -188712) ||
        (i === -56604 && a.next === 188647 && d < 18)
      )
        a.indicator = 1;
      if (onBarry(a.lane)) {
        const turn = a.lane.barry;
        a.indicator =
          turn === "EW" || turn === "WS"
            ? 1
            : turn === "SW" || turn === "WE"
              ? -1
              : 0;
      }
      if (onPlaza(a.lane))
        a.indicator = Number(i === 228912 || i === 188731 || i === 188738);
      if (onReina(a.lane))
        a.indicator =
          a.lane.reina === "WS" || i === 224670 || (i === 224669 && d < 14)
            ? 1
            : i === -224670
              ? -1
              : 0;
      if (i === 224673 && a.next === 224653) a.indicator = 1;
      if (i === -224660 && a.next === -224670 && d < 16) a.indicator = -1;
      let target =
        Math.min(23, (r[7] || (r[3] <= 2 ? 70 : 30)) / 3.6) * a.target;
      if (
        net.devices.edges.has(Math.abs(i)) ||
        net.devices.edges.has(Math.abs(a.next))
      )
        target = Math.min(target, passageSpeed(net, i, a.next, d));
      // Decelerate on the axis before the zebra, while the car at the
      // yield line may still be hidden by the flare.
      if (
        control &&
        feriaZebras.has(control[1]) &&
        a.next &&
        net.choices(a.next).some((j) => feriaRing.has(net.way(j)[0]))
      )
        target = Math.min(
          target,
          Math.sqrt(4.35 ** 2 + 4 * Math.max(0, d - 3.5)),
        );
      if (
        a.next &&
        distance(a, harald) < 55 &&
        distance(net.node(net.to(a.next)), harald) < 0.1
      ) {
        // Enter the bend at a speed that allows stopping behind the bar
        // or a waiting car on the short branch.
        target = Math.min(
          target,
          Math.sqrt(4.35 ** 2 + 4 * Math.max(0, d - 3)),
        );
      }
      if (
        (i === 224673 && a.next === 224653) ||
        barryEntry(a.next) ||
        miniEntry(a.next) ||
        pilarEntry(a.next) ||
        a.next === 224666 ||
        a.next === 56631
      )
        target = Math.min(
          target,
          Math.sqrt(2.15 ** 2 + 4 * Math.max(0, d - 1)),
        );
      // The bend to either STOP of the island starts on the crossing.
      if (a.next === cocoteroEntry)
        target = Math.min(
          target,
          Math.sqrt(4.5 ** 2 + 3.1 * Math.max(0, d - 1)),
        );
      if (
        gardenEntries.includes(a.next) ||
        ojedaEntries.includes(a.next) ||
        gregorioEntries.includes(a.next) ||
        profesorEntries.includes(a.next)
      )
        target = Math.min(
          target,
          Math.sqrt(4.1 ** 2 + 3.1 * Math.max(0, d - 3)),
        );
      if (onGregorio(a.lane) || onOjeda(a.lane)) {
        const travel = onOjeda(a.lane)
          ? ojedaTravel(a.lane, a.t)
          : gregorioTravel(a.lane, a.t);
        const metres = a.lane.bar - travel;
        const bend = metres > -14 || travel > a.lane.leave - 8;
        const speed = bend ? (this.wet ? 3.5 : 3.95) : this.wet ? 4.7 : 5.35;
        target = Math.min(
          target,
          Math.sqrt(
            speed ** 2 +
              3.1 * Math.max(0, metres - 13, travel - a.lane.leave - 24),
          ),
        );
        if (travel >= a.lane.leave - 13 && travel < a.lane.leave + 22)
          a.indicator = 1;
      }
      if (onProfesor(a.lane)) {
        const travel = profesorTravel(a.lane, a.t);
        const tail = a.lane.end - travel;
        if (tail < 36) a.indicator = 1;
        target = Math.min(target, this.wet ? 3.5 : 3.85);
      }
      if (curve) target = Math.min(target, curve.limit(a.t, this.wet));
      if (oval) target = Math.min(target, r[9] ? 5.1 : 3.65);
      const nextLink =
        !link && a.next && d < 45 ? circleLink(net, a.next) : undefined;
      const roundLink = link && valerianoLink(net, i);
      const approach =
        !link && nextLink?.entry && valerianoLink(net, a.next)
          ? { ...a, edge: a.next, t: -d / nextLink.length }
          : undefined;
      if (link)
        target = Math.min(
          target,
          link.limit ?? (ringWays.has(r[0]) ? 5.5 : 4.1),
        );
      else if (a.next && (net.diaz.has(a.next) || nextLink))
        target = Math.min(
          target,
          Math.sqrt((nextLink?.limit ?? 4.1) ** 2 + 4 * Math.max(0, d - 3.5)),
        );
      if (options.length > 1 || r[9] || entering)
        target = Math.min(target, 5.5);
      if (a.orbit && link) {
        const remaining = a.orbit.station - a.orbit.base - a.t * link.length;
        // Approach the tangent at the branch's own curvature limit.
        target = Math.min(
          target,
          this.wet ? 4.7 : 5.5,
          Math.sqrt(
            a.orbit.limit ** 2 +
              (this.wet ? 2.8 : 3.8) * Math.max(0, remaining - 1.6),
          ),
        );
      }
      const lateral = r[0] === terraceWay;
      if (lateral)
        target = Math.min(target, Math.abs(i) === serviceStraight ? 6.6 : 3.85);
      if (terraceEntry(i) && a.next && net.way(a.next)[0] === terraceWay)
        target = Math.min(
          target,
          Math.sqrt(3.85 ** 2 + 4 * Math.max(0, d - 8)),
        );
      if (a.lane) {
        if (
          !onRada(a.lane) &&
          !onGarden(a.lane) &&
          !onVioleta(a.lane) &&
          !onCocotero(a.lane) &&
          !("ahead" in a.lane) &&
          (flickRoute(a.lane) ||
            !alferez.ways.includes(r[0]) ||
            distance(alferez, a) < 25 ||
            feriaRing.has(net.way(a.lane.edges[1].edge)[0]))
        )
          target = Math.min(target, 4.35);
        if (onVioleta(a.lane)) {
          const g = a.lane.violeta,
            s = a.t * g.length;
          target = Math.min(target, g.pace(s, this.wet));
          a.indicator = s > g.hold - 14 && d > 1.3 ? g.signal : 0;
        }
        if (onCocotero(a.lane)) {
          const { cocotero: g } = a.lane;
          const s = cocoteroTravel(a.lane, a.t);
          target = Math.min(target, g.pace(s, this.wet));
          const from = g.kind === "turn" ? g.length - 38 : 0;
          a.indicator = s > from && s < g.length - 5 ? g.signal : 0;
        }
        if (onGarden(a.lane)) {
          const { garden: g } = a.lane;
          const s = gardenTravel(a.lane, a.t);
          target = Math.min(target, g.pace(s, this.wet));
          a.indicator = s > g.yieldAt - 13 && s < g.split + 6 ? g.signal : 0;
        }
        if (onEstate(a.lane)) {
          const g = a.lane;
          const s = g.index ? g.length - d : g.edges[0].length - d;
          a.indicator =
            s > g.entry - Math.max(9, a.v * 2) && s < g.exit + 1.6
              ? g.direction
              : 0;
          if (s < g.exit)
            target = Math.min(
              target,
              Math.sqrt(
                (this.wet ? 1.55 : 1.9) * g.radius +
                  3.1 * Math.max(0, g.entry - s - 1),
              ),
            );
        }
        if (onRada(a.lane)) {
          const l = a.lane;
          const to =
            l.stop - l.station[l.index] - a.t * l.edges[l.index].length;
          if (to > -12)
            target = Math.min(
              target,
              Math.sqrt(
                (this.wet ? 2.75 : 3.24) ** 2 + 3.1 * Math.max(0, to - 4),
              ),
            );
        }
        const segment = a.lane.edges[a.lane.index];
        const radius =
          1.6 /
          Math.max(
            0.01,
            Math.abs(
              angle(segment.position(a.t + 1.6 / segment.length).yaw - a.yaw),
            ),
          );
        target = Math.min(target, Math.sqrt(Math.max(4.5, 2.4 * radius)));
      }
      if (i === -224660 && a.next === -224670)
        target = Math.min(target, Math.sqrt(10 + 3.1 * Math.max(0, d - 3)));
      const reserve =
        (onVioleta(a.lane)
          ? violetaGap(a.lane, a.t, [...this.agents, player, ...buses])
          : undefined) ??
        (onCocotero(a.lane)
          ? cocoteroGap(net, a.lane, a.t, a, [...this.agents, player, ...buses])
          : boschStraight(a)
            ? boschMerge(a, this.agents)
            : undefined) ??
        (onGarden(a.lane)
          ? gardenGap(a.lane, a.t, [...this.agents, player, ...buses])
          : undefined) ??
        (nearEstateTurn(i)
          ? estateReserve(net, a, [...this.agents, player, ...buses], d)
          : undefined) ??
        (onBarry(a.lane) || i === -57015 || i === -57014 || i === -57013
          ? barryReserve(
              a,
              a.lane,
              [...this.agents, player, ...buses],
              dt,
              this.school.requested,
            )
          : undefined) ??
        (onPlaza(a.lane)
          ? plazaReserve(
              a,
              a.lane,
              [...this.agents, player, ...buses],
              this.school.requested,
              this.school.reinaOccupied,
              dt,
            )
          : undefined) ??
        (reinaApproach(i)
          ? reinaReserve(a, [...this.agents, player, ...buses], d, dt)
          : undefined) ??
        (i === 56716 || i === -224699
          ? parkingGap(i, a, [...this.agents, player, ...buses])
          : undefined) ??
        (onRada(a.lane) || i === 224660 || i === -224661
          ? radaReserve(
              a,
              [...this.agents, player, ...buses],
              this.school.requested.has(westNode),
              dt,
            )
          : undefined) ??
        this.pilarPriority.gap(a) ??
        this.miniPriority.gap(a) ??
        this.pirezPriority.gap(a) ??
        this.aulagaPriority.gap(a) ??
        this.harald.gap(a) ??
        this.priority.gap(a, time, dt, this.agents, player, buses, (k) => {
          const node = alferez.stripes[k].node;
          const u = (time + (node % 27)) % 41;
          return u < 17.3 || u > 36;
        });
      let gap = Math.min(
        mergeGap(a, this.agents),
        lateral || terraceEntry(i)
          ? terraceGap(net, a, this.agents, player, playerEdge)
          : Infinity,
        reserve ?? (options.length ? Infinity : d),
      );
      if (reserve !== undefined && distance(alferez, a) < 25)
        target = Math.min(target, 4.35);
      const straight = r[0] === fondosWay && i === this.straight;
      if (straight) {
        const stop = planPass(a, [player, ...this.agents], dt);
        if (stop !== undefined) gap = Math.min(gap, stop);
      }
      const stadium =
        r[0] === fondosWay && this.stadium ? streetFrame(a).u : undefined;
      if (stadium !== undefined && this.stadium?.requested)
        gap = Math.min(gap, this.stadium.gap(a));
      if (this.cycles.requested) gap = Math.min(gap, this.cycles.gap(a));
      if (r[0] === arenaWay) gap = Math.min(gap, this.cycles.outer.gap(a));
      if (this.crossing?.requested) {
        gap = Math.min(gap, this.crossing.gap(a));
        if (
          d < 19 &&
          a.next &&
          Math.abs(turn) > 0.85 &&
          distance(net.node(net.to(i)), this.crossing.at) < 6
        )
          gap = Math.min(gap, d - 1);
      }
      const spec =
        a.slot !== undefined ? cars[trafficModel(a.slot)] : undefined;
      const meeting =
        spec && Math.abs(i) === serviceStraight
          ? planMeeting(a, player, playerEdge, this.wet, dt, this.agents)
          : undefined;
      if (meeting) {
        gap = Math.min(gap, meeting.gap);
        target = Math.min(target, meeting.speed);
      }
      // The waiting pedestrian is visible before stepping off the kerb.
      // Let an approach clear only if its rear can pass the entire crossing
      // before the first step. Otherwise stop before the surveyed bar.
      const upperGap = (edge: number, remaining: number) => {
        const phase = upperPhase(net.to(edge), time);
        const approachingBend =
          !!a.next &&
          edge === i &&
          distance(net.node(net.to(a.next)), harald) < 0.1;
        const overhang = (spec?.length ?? 4.6) * 0.5;
        if (
          phase.progress === null &&
          (!phase.waiting ||
            remaining + overhang + 3 <
              (approachingBend ? Math.min(a.v, 4.35) : a.v) *
                (phase.until - 0.2))
        )
          return Infinity;
        // The queue solver already subtracts 3.1 metres.
        const walk = flickWalk(applies(net, edge)?.[1]);
        const bar = walk ? flickSetback(walk.node, edge) : upperBarOffset(edge);
        return remaining - bar - overhang - 0.85 + 3.1;
      };
      let hillsideNode = control?.[1],
        riseEdge = i;
      let riseDistance = anticipateWalk(hillsideNode) ? d : Infinity;
      // Short approach segments can be much shorter than the stopping distance.
      // Anticipate the next stop before passing its upstream junction.
      if (a.next && d < 70) {
        const ahead = applies(net, a.next),
          distance =
            d +
            ((onVioleta(a.lane)
              ? net.len(a.next) - a.lane.violeta.exit
              : (onGarden(a.lane) || onCocotero(a.lane)) &&
                  a.lane.edges[a.lane.index + 1]?.edge === a.next
                ? a.lane.edges[a.lane.index + 1].length
                : a.lane?.index === 0 && a.lane.edges[1]?.edge === a.next
                  ? a.lane.edges[1].length
                  : undefined) ??
              net.diaz.get(a.next)?.length ??
              circleLink(net, a.next)?.length ??
              (curve ? courtGuide(net, a.next)?.length : undefined) ??
              net.len(a.next));
        const crossing = ahead?.[2] === "crossing";
        const phase = controlled(ahead)
          ? signalPhase(net, a.next, time)
          : undefined;
        if (ahead && anticipateWalk(ahead[1])) {
          // Consecutive controlled edges need not imply nearby zebras.
          // The far end of 20889 is 181 m away. Do not lose the request
          // or queue on the crossing at the entrance to that street.
          if (riseDistance === Infinity || distance < 72) {
            riseDistance = distance;
            hillsideNode = ahead[1];
            riseEdge = a.next;
          }
        } else if (
          (a.next >= 228913 && a.next <= 228915) ||
          a.next === 224671
        ) {
          // No turn is possible between the parking entrance and the
          // garden. The last two links only give 11.22 m of notice,
          // shorter than the braking distance on the wet bend.
          riseDistance = distance + net.len(224672);
          if (a.next !== 224671) {
            riseDistance += net.len(224671);
            for (let e = a.next + 1; e <= 228915; e++)
              riseDistance += net.len(e);
          }
          hillsideNode = gardenWalk.node;
          riseEdge = 224672;
        } else if (ahead?.[1] === upperRoad.node || flickWalk(ahead?.[1]))
          gap = Math.min(gap, upperGap(a.next, distance));
        else if (
          (ahead?.[2] === "stop" && i !== 56716 && ahead[1] !== barryStop) ||
          phase === "red" ||
          (phase === "amber" && distance > 4.8 + (a.v * a.v) / 8) ||
          (crossing &&
            ((requested(ahead?.[1]) &&
              (!schoolCrossing(ahead?.[1]) || distance > 5.4)) ||
              passage(net, a.next, time) !== null))
        )
          // A very short STOP approach must still be entered for the dwell
          // timer on that edge to run. Limit entry to a walking pace.
          gap = Math.min(
            gap,
            ahead?.[2] === "stop"
              ? Math.max(
                  3.3 + d,
                  distance - (ahead[1] === northSurvey.stop ? 2.45 : 0.83),
                )
              : distance -
                  (crossing
                    ? refugeNodes.has(ahead?.[1] ?? 0)
                      ? 4
                      : schoolCrossing(ahead?.[1])
                        ? schoolSetback(ahead![1], a.next)
                        : crossingAt(ahead?.[1])
                          ? 4.65
                          : stopEdge(signalPlan(ahead?.[1]), a.next)
                    : 0.83),
          );
        if (Math.abs(turn) > 0.45)
          target = Math.min(
            target,
            Math.sqrt(
              Math.max(8, 14 / Math.abs(turn)) + 4 * Math.max(0, d - 3),
            ),
          );
      }
      const kind = control?.[2],
        signal = controlled(control);
      const light = signal ? signalPhase(net, i, time) : undefined;
      const refuge = refugeNodes.has(control?.[1] ?? 0);
      // The target centre stops 7.75 m before an avenue crossing. A car
      // settling under braking can pass 7.5 m while still in front of the
      // stripes. Keep its yield until the walker clears the carriageway.
      const schoolWalk = kind === "crossing" && schoolCrossing(control?.[1]);
      const avenueWalk = kind === "crossing" && crossingAt(control?.[1]);
      if (control?.[1] === upperRoad.node || flickWalk(control?.[1]))
        gap = Math.min(gap, upperGap(i, d));
      else if (
        (light === "red" && (!refuge || d > 5.4)) ||
        (light === "amber" && d > 4.8 + (a.v * a.v) / 8) ||
        (kind === "stop" &&
          !a.done &&
          control?.[1] !== northSurvey.stop &&
          control?.[1] !== barryStop &&
          !onRada(a.lane) &&
          !reinaStop(i) &&
          i !== 56717) ||
        (kind === "crossing" &&
          !anticipateWalk(control?.[1]) &&
          ((requested(control?.[1]) &&
            d > (refuge || avenueWalk || schoolWalk ? 5.4 : 7.5)) ||
            passage(net, i, time) !== null))
      ) {
        gap = Math.min(
          gap,
          d -
            (kind === "crossing"
              ? refuge
                ? 4
                : schoolWalk
                  ? schoolSetback(control![1], i)
                  : avenueWalk
                    ? 4.65
                    : stopEdge(signalPlan(control?.[1]), i)
              : 0.83),
        );
        if (kind === "stop" && d < 5.2 && a.v < 0.4) {
          a.wait += dt;
          if (a.wait > 1.5) a.done = true;
        }
      }
      for (const bus of buses) {
        if (distance(bus, a) > 60 || !overlapsLevel(net, a, i, bus, bus.edge))
          continue;
        // A stopped bus on the approach can look like a leader in the
        // tangent of the circulating car. Its nose is still behind the
        // yield line, so the outside lane must continue to clear.
        if (
          onProfesor(a.lane) &&
          (bus.edge === 20886 || bus.edge === 30841) &&
          profesorRadius(a) < 25.5 &&
          profesorRadius(bus) > 29.6 &&
          bus.v < 0.25
        )
          continue;
        // The bus from Albahaca sweeps across the west entry. Keep the
        // yield line occupied through its entire northern approach, even
        // when slowing down before it enters the circulating edge.
        if (
          entering &&
          feriaArm(r[0])?.i === 2 &&
          feriaArm(net.way(bus.edge)[0])?.i === 3 &&
          distance(bus, feria) < 46 &&
          local(feria, bus).along > 0 &&
          d > 4.5
        )
          gap = Math.min(gap, d - 4.1);
        // A bus pulling out of 606 crosses the return from Albahaca.
        // Hold the approach before its swept rear corner reaches the
        // taper. Once committed, let the turning car clear the junction.
        if (
          (i === -57046 || i === -57045) &&
          (bus.edge === 20883 || bus.edge === 20884)
        ) {
          const { u } = frame(bus, archAxis);
          const room = frame(a, archAxis).q - 10.5;
          if (u > -56 && u < -26 && bus.platform === undefined && room > -1.6)
            gap = Math.min(gap, 3.1 + room);
        }
        const { along, right } = local(bus, a);
        // Keep following distance along the arc even before the front
        // vehicle is directly in the follower's field of view.
        if (r[9] && net.way(bus.edge)[9] && distance(a, bus) < 24) {
          let cursor = i,
            ahead = -a.t * net.len(i);
          for (let k = 0; k < 14 && ahead < 32; k++) {
            if (cursor === bus.edge) {
              ahead += net.project(bus, cursor).t * net.len(cursor);
              if (ahead > 0)
                gap = Math.min(gap, ahead - busBody.length / 2 - 2.2);
              break;
            }
            ahead += net.len(cursor);
            cursor = net.choices(cursor).find((j) => net.way(j)[9]) ?? 0;
            if (!cursor || cursor === i) break;
          }
        }
        const h = bus.yaw - a.yaw,
          c = Math.cos(h),
          s = Math.abs(Math.sin(h));
        const slot = 0.5 * (busBody.width * Math.abs(c) + busBody.length * s);
        const span = 0.5 * (busBody.length * Math.abs(c) + busBody.width * s);
        // Leave the bay exit free once the bus signals. Existing traffic
        // beside the rear doors continues so the driver can find a gap.
        if (
          along > span + 1.6 &&
          (Math.abs(right) < slot + 1.05 ||
            (bus.indicator === -1 && c > 0.88 && right > 0 && right < 4.35)) &&
          !(c < -0.64 && Math.abs(local(a, bus).right) > 2.35)
        )
          gap = Math.min(gap, along - span - 1);
        // The last approach can be just eight metres long. Reserve
        // space before its upstream crossing to brake at a normal rate.
        let leg = i,
          reach = d;
        for (let j = 0; j < 5 && reach < 44; j++) {
          const choices = net.choices(leg);
          const outgoing =
            j === 0 ? a.next : choices.length === 1 ? choices[0] : 0;
          const joins = outgoing && !net.way(leg)[9] && net.way(outgoing)[9];
          const across =
            choices.length > 1 &&
            Math.abs(Math.sin(net.segment(leg).yaw - bus.yaw)) > 0.49;
          if (
            reserve === undefined &&
            reach > 3.1 &&
            (joins ||
              across ||
              (j === 0 && choices.length > 1 && Math.abs(turn) > 0.46)) &&
            this.service.occupied(net.to(leg), bus)
          ) {
            gap = Math.min(gap, reach - (joins ? 5.3 : 3.85));
            break;
          }
          if (!outgoing || net.way(outgoing)[9]) break;
          leg = outgoing;
          reach += net.len(leg);
        }
        if (onGregorio(a.lane))
          gap = Math.min(
            gap,
            gregorioGap(a.lane, a, bus, spec?.length ?? 4.6, this.wet),
          );
        else if (onOjeda(a.lane))
          gap = Math.min(
            gap,
            ojedaGap(a.lane, a, bus, spec?.length ?? 4.6, this.wet),
          );
        else if (onProfesor(a.lane))
          gap = Math.min(
            gap,
            profesorGap(a.lane, a, bus, spec?.length ?? 4.6, this.wet),
          );
        else if (
          entering &&
          d < 30 &&
          approachingEntry(net, a.next, bus, bus.edge, 7)
        )
          gap = Math.min(gap, d - 3.85);
      }
      for (const b of [player, ...this.agents]) {
        if (
          b === a ||
          !overlapsLevel(
            net,
            a,
            i,
            b,
            "edge" in b ? (b.edge as number) : playerEdge,
          )
        )
          continue;
        if (onGregorio(a.lane))
          gap = Math.min(
            gap,
            gregorioGap(a.lane, a, b, spec?.length ?? 4.6, this.wet),
          );
        if (onOjeda(a.lane))
          gap = Math.min(
            gap,
            ojedaGap(a.lane, a, b, spec?.length ?? 4.6, this.wet),
          );
        if (onProfesor(a.lane))
          gap = Math.min(
            gap,
            profesorGap(a.lane, a, b, spec?.length ?? 4.6, this.wet),
          );
        if (roundLink && !roundLink.entry)
          gap = Math.min(gap, exitGap(net, a, b, this.wet));
        if (
          circulating &&
          (b === player
            ? ringRadius(b) > 20.4 && ringRadius(b) < 30.5
            : "edge" in b && ringWays.has(net.way(b.edge as number)[0]))
        ) {
          if (independent(a, b)) continue;
          // Use arc length on the tighter of the two paths. A tangent
          // can point across a parallel lane even with metres of clearance.
          const delta = angle(
            Math.atan2(a.z - valeriano.z, a.x - valeriano.x) -
              Math.atan2(b.z - valeriano.z, b.x - valeriano.x),
          );
          const lead =
            delta * Math.min(laneRadius, ringRadius(a), ringRadius(b));
          if (lead > 0 && lead < 35) gap = Math.min(gap, lead - 3.5);
        }
        if (mouth)
          gap = Math.min(
            gap,
            this.ovalMerges.gap(
              a,
              mouth,
              b,
              "edge" in b ? Number(b.edge) : playerEdge,
            ),
          );
        const dx = b.x - a.x,
          dz = b.z - a.z,
          along = dx * Math.cos(a.yaw) + dz * Math.sin(a.yaw),
          across = dz * Math.cos(a.yaw) - dx * Math.sin(a.yaw);
        // The stadium crossing is mid-edge. Keep its exit clear if a
        // standing queue would trap the following car across the stripes.
        if (
          stadium !== undefined &&
          stadium < bar - 0.25 &&
          Math.abs(across) < 2.4 &&
          along > 0 &&
          stadium + along > bar &&
          stadium + along < entrance + 10.7 &&
          Math.cos(a.yaw - b.yaw) > 0.6 &&
          ("v" in b ? Number(b.v) : 0) < 2.6
        )
          gap = Math.min(gap, bar - 0.34 - stadium);
        if ((refuge || avenueWalk) && b !== player)
          target = Math.min(target, exitPace(net, i, d, b as Agent));
        // Leave the entire pedestrian crossing free if there is less
        // than one vehicle plus a safe following gap on its far side.
        if (
          (anticipateWalk(control?.[1]) ||
            control?.[1] === pirezNode ||
            farinosWalk(control?.[1]) ||
            avenueWalk ||
            refuge ||
            control?.[1] === upperRoad.node ||
            flickWalk(control?.[1])) &&
          d > 4 &&
          along > d - 1 &&
          along < d + 11.5 &&
          Math.abs(across) < 3.05 &&
          Math.cos(a.yaw - b.yaw) > 0.42
        )
          gap = Math.min(
            gap,
            control && reserveNose(control[1])
              ? d -
                  schoolSetback(control[1], i) -
                  (spec?.length ?? 4.6) * 0.5 -
                  0.93 +
                  3.1
              : d - 3.1,
          );
        // Measure the spacing through a bend along the island, where
        // the bumper ahead is already outside the straight lane cone.
        if (
          r[9] &&
          feriaRing.has(r[0]) &&
          plannedCar(b) &&
          feriaRing.has(net.way(b.edge)[0])
        ) {
          const delta = angle(
            Math.atan2(a.z - feria.z, a.x - feria.x) -
              Math.atan2(b.z - feria.z, b.x - feria.x),
          );
          if (delta > 0 && delta < 1.46)
            gap = Math.min(gap, 9.78 * delta - 2.95);
        }
        if (
          (link || approach || farinosRing.has(r[0])) &&
          "edge" in b &&
          "t" in b &&
          "v" in b
        )
          gap = Math.min(
            gap,
            (roundLink || approach ? valerianoGap : farinosGap)(
              net,
              approach ?? a,
              b as Agent,
              along,
              across,
            ),
          );
        if (b === player && (roundLink?.entry || approach)) {
          const entry = approach ? nextLink : roundLink;
          if (entry)
            gap = Math.min(
              gap,
              driverYield(
                entry,
                approach?.t ?? a.t,
                player,
                "v" in player ? Number(player.v) : 0,
                this.wet,
              ),
            );
        }
        if (plannedCar(b) && oppositeSlip(a, b.edge)) continue;
        // A leader curving into the holding pocket leaves the straight
        // cone before the rear clears the queue. Keep its arc-length gap.
        if (
          plannedCar(b) &&
          isPirez(a.lane) &&
          isPirez(b.lane) &&
          !a.lane.index &&
          !b.lane.index &&
          a.lane.site === aulagaNode &&
          a.lane.edges[0].edge === b.lane.edges[0].edge
        ) {
          const lead =
            b.t * b.lane.edges[0].length - a.t * a.lane.edges[0].length;
          if (lead > 0) gap = Math.min(gap, lead - 3.12);
        }
        if (plannedCar(b) && this.pilarPriority.passesQueue(a, b)) continue;
        if (
          onReina(a.lane) &&
          along > 0 &&
          along < 14 &&
          Math.abs(across) < 3
        ) {
          const clearance = reinaGap(a, a.lane, b);
          if (clearance !== undefined) {
            gap = Math.min(gap, clearance);
            continue;
          }
        }
        if (
          b === player &&
          onRada(a.lane) &&
          Math.abs(across) < 8 &&
          along > 0 &&
          along < 13
        ) {
          const clearance = radaDriverGap(a, a.lane, player);
          if (clearance !== undefined) {
            gap = Math.min(gap, clearance);
            continue;
          }
        }
        // The first tangent of the Manzanilla exit points into the queue
        // on its opposite kerb. Only the two guided paths have a verified
        // clearance. Keep the physical test against the player.
        if (
          i === 228273 &&
          onGregorio(a.lane) &&
          plannedCar(b) &&
          b.edge === -228273 &&
          onGregorio(b.lane) &&
          Math.cos(a.yaw - b.yaw) < -0.65
        )
          continue;
        // The turning driver's tangent swings across the opposite queue
        // before it lines up with the northbound lane on Pablo Rada.
        if (
          onRada(a.lane) &&
          a.lane.rada[1] === "N" &&
          plannedCar(b) &&
          b.edge === 160790 &&
          onRada(b.lane) &&
          !b.done
        )
          continue;

        // The gap along each path already covers the island turns.
        if (
          plannedCar(b) &&
          onCocotero(a.lane) &&
          onCocotero(b.lane) &&
          a.lane.cocotero.kind !== b.lane.cocotero.kind
        )
          continue;
        // At the STOP a bending lane briefly points at the opposite queue.
        // The reservation already keeps their swept paths separated.
        if (
          plannedCar(b) &&
          ((onVioleta(a.lane) && onVioleta(b.lane)) ||
            (onGarden(a.lane) && onGarden(b.lane)) ||
            (onPilar(a.lane) && onPilar(b.lane)) ||
            (flickRoute(a.lane) && flickRoute(b.lane)) ||
            (isPirez(a.lane) && isPirez(b.lane))) &&
          a.lane.edges[0].edge !== b.lane.edges[0].edge &&
          Math.cos(a.yaw - b.yaw) < -0.65
        )
          continue;
        // Maintain bumper clearance even when the leader is a van
        // or is yawed across the lane. The player pose is at the CG.
        let allowance = 2.4;
        if (spec && along > 0 && Math.abs(across) < 3) {
          const leader =
            "slot" in b && typeof b.slot === "number"
              ? cars[trafficModel(b.slot)]
              : "index" in b && typeof b.index === "number"
                ? cars[b.index]
                : undefined;
          if (leader) {
            const delta = b.yaw - a.yaw;
            const rear =
              Math.abs(Math.cos(delta)) * leader.length * 0.5 +
              Math.abs(Math.sin(delta)) * leader.width * 0.5;
            const offset =
              b === player
                ? (0.5 - leader.staticFront) * leader.base * Math.cos(delta)
                : 0;
            allowance = Math.max(
              allowance,
              0.5 * spec.length + rear - offset - 1.08,
            );
          }
        }
        // Reserve reaction distance on the steep descent when the lead
        // vehicle is joining the queue at the unsignalled crossing.
        if (
          ((Math.abs(i) >= 56602 && Math.abs(i) <= 56609) ||
            (i >= 224665 && i <= 224668) ||
            (i >= -76364 && i <= -76361) ||
            i === 56669 ||
            i === 56668 ||
            i === -57015 ||
            i === -57014 ||
            i === 89703 ||
            i === 56631) &&
          along > 0 &&
          Math.abs(across) < 1.86 &&
          Math.cos(a.yaw - b.yaw) > 0.75
        ) {
          const closing = Math.max(0, a.v - ("v" in b ? Number(b.v) : 0));
          allowance +=
            closing *
            (i >= 224665 && i <= 224668
              ? this.wet
                ? 1.24
                : 1.04
              : this.wet
                ? 0.86
                : 0.55);
        }
        if (straight) {
          // Project spacing onto the road even when a car is steering
          // across the dividing stripe. The car still occupies its old lane.
          const us = streetFrame(a),
            them = streetFrame(b);
          if (them.u > us.u && Math.abs(them.q - us.q) < 2.16)
            gap = Math.min(gap, them.u - us.u - allowance);
        } else if (along > 0 && Math.abs(across) < 1.86)
          gap = Math.min(gap, along - allowance);
        if (
          b === player &&
          Math.abs(i) === serviceStraight &&
          (!playerEdge || Math.abs(playerEdge) === serviceStraight) &&
          !meeting &&
          along > 0 &&
          Math.abs(across) < 1.86 &&
          Math.cos(a.yaw - player.yaw) < -0.91 &&
          "v" in player
        ) {
          // Reserve travel for the driver still approaching head-on,
          // even if we will already be stationary when they brake.
          const closing = Math.max(0, Number(player.v) || 0);
          gap = Math.min(
            gap,
            along -
              allowance -
              Math.min(13, 1.8 * closing + 0.15 * closing ** 2),
          );
        }
        // A vehicle can already be committed to the preceding arm while
        // its centre still belongs to the entry edge. Include its approach
        // when reserving this merge. Never make two waiting cars yield
        // to each other on opposite sides of the island.
        if (
          entering &&
          d > 4.5 &&
          d < 26 &&
          feriaRing.has(net.way(a.next)[0]) &&
          plannedCar(b) &&
          b.lane
        ) {
          const { edges, index } = b.lane;
          const approach = edges[0];
          // A slow car can stop on the first metres of its exit with its
          // rear still sweeping across this entry. Keep the angular test
          // active until the rear axle has cleared the split.
          const leaving =
            index === edges.length - 1 && b.t * edges[index].length < 4.5;
          const joining =
            index === 0 &&
            approach.next !== a.next &&
            approach.length * (1 - b.t) <= 4.5;
          const ring = leaving
            ? edges[index - 1].edge
            : joining
              ? approach.next
              : 0;
          if (ring && approachingEntry(net, a.next, b, ring))
            gap = Math.min(gap, d - 3.7);
        }
        if (
          entering &&
          // Once a nose has crossed the merge line, stopping in the
          // circulating lane can block both drivers indefinitely. Continue
          // checking the leader, but finish the committed manoeuvre.
          !mouth &&
          !onProfesor(a.lane) &&
          !onOjeda(a.lane) &&
          !onGregorio(a.lane) &&
          (!link || b === player) &&
          (!a.lane || d > (feriaRing.has(net.way(a.next)[0]) ? 2.7 : 4.5)) &&
          d < 26 &&
          approachingEntry(
            net,
            a.next,
            b,
            "edge" in b ? (b.edge as number) : playerEdge,
          )
        ) {
          gap = Math.min(gap, d - (a.lane ? 3.7 : 1.55));
        }
        if (
          reserve === undefined &&
          !r[9] &&
          !entering &&
          d < 14 &&
          (kind === "give_way" || options.length > 1) &&
          // Southbound vehicles have priority over a left turn into
          // the retail access on the other side of the centre line.
          !(
            i === -56592 &&
            a.next === -56591 &&
            "edge" in b &&
            b.edge === 56591
          ) &&
          !(i === 56417 && "edge" in b && b.edge === 56663) &&
          // The northbound through lane bypasses the right turn to the
          // retail access. A left turn from this lane still yields.
          !(
            i === 56591 &&
            a.next === 56592 &&
            "edge" in b &&
            b.edge === -56592
          ) &&
          !("edge" in b && oppositeAtSplit(i, Number(b.edge))) &&
          distance(b, net.node(net.to(i))) < 7 &&
          distance(b, a) > 4
        )
          gap = Math.min(gap, d);
      }
      // A lane pose is at the axle midpoint. Sample the footprint there
      // while keeping the true static load distribution for adhesion.
      const support =
        spec && dt > 0
          ? net.contactPlane(a, i, {
              base: spec.base,
              track: spec.track,
              tread: spec.tread,
              staticFront: 0.5,
            })
          : undefined;
      const limit =
        support && spec
          ? trafficLimits(
              spec,
              support,
              this.wet,
              a.ride?.lateral ?? 0,
              meeting?.reverse !== undefined,
            )
          : { brake: 5, plan: 2.5, power: 1.9 };
      if (
        i === 56638 &&
        a.done &&
        d > 2.95 &&
        penichetConflict(a, [...this.agents, player, ...buses])
      )
        gap = Math.min(gap, d - 0.83);
      if (i === 188711 && d > 1.85) {
        const yielding = [...this.agents, player, ...buses].some((b) => {
          if (b === a) return false;
          const x = b.x - 46365.48,
            z = b.z - 10128.6;
          return (
            z > 14 &&
            z < 26 + Math.max(12, 4 * ("v" in b ? Number(b.v) || 0 : 0)) &&
            x > -3.1 - (z - 19) * 0.29 &&
            x < 4 &&
            Math.sin(b.yaw) < -0.4
          );
        });
        if (yielding) gap = Math.min(gap, d + 0.35);
      }
      // Keep the entire front overhang behind the swept path on Guillermo.
      // Once committed, finish the turn instead of stopping across that lane
      // when another distant car starts to leave the roundabout.
      if (i === 56631 && d > 0.18 + (a.v * a.v) / (1.6 * limit.brake)) {
        const yielding = [...this.agents, player, ...buses].some((b) => {
          if (b === a) return false;
          const x = b.x - 46365.48,
            z = b.z - 10128.6;
          // A right turn from Diego is still on the tight part of its
          // arc when we need to brake. Its tangent misses the avenue.
          if (
            plannedCar(b) &&
            onPilar(b.lane) &&
            b.lane.pilar[1] === "E" &&
            x > 0 &&
            z < 10
          )
            return true;
          return (
            x < 38 &&
            x > 29 - Math.max(24, 5.1 * ("v" in b ? Number(b.v) || 0 : 0)) &&
            Math.abs(z - 0.72 * x + 4.6) < 3.54 &&
            Math.cos(b.yaw) > 0.45
          );
        });
        if (yielding) gap = Math.min(gap, d + 2);
      }
      if (
        i === 56669 &&
        a.done &&
        d > 3 &&
        donanteConflict(a, [...this.agents, player, ...buses])
      )
        gap = Math.min(gap, d - 0.83);
      if (control?.[1] === northSurvey.stop && !a.done) {
        const clearance = northStopGap(
          a,
          spec?.length ?? 4.6,
          spec?.width ?? 1.85,
        );
        if (a.v < 0.06 && clearance <= 1.26) {
          a.wait += dt;
          if (a.wait >= 1.5) a.done = true;
        }
        // The turning lane crosses the bar at an oblique angle. Convert
        // normal clearance into travel before applying the braking law.
        if (!a.done) gap = Math.min(gap, 3.1 + (clearance - 0.66) / 0.55);
      }
      // The stop bar lies on a link shorter than the bonnet clearance.
      // Complete the dwell with the centre still on the previous edge.
      if (i === 56716 && !a.done) {
        const clearance = d + 2.78 - 1.7 - (spec?.length ?? 4.6) * 0.5;
        if (clearance < 1.24 && a.v < 0.07) {
          a.wait += dt;
          if (a.wait >= 1.5) a.done = true;
        }
        if (!a.done) gap = Math.min(gap, clearance - 0.82 + 3.1);
      }
      if (onVioleta(a.lane) && a.lane.violeta.acacia && !a.done) {
        const room = a.lane.violeta.hold - a.t * a.lane.violeta.length;
        if (room < 0.6 && a.v < 0.07) {
          a.wait += dt;
          if (a.wait >= 1.5) a.done = true;
        }
        if (!a.done) gap = Math.min(gap, room + 3.1);
      }
      if (onCocotero(a.lane) && !a.lane.index && !a.done) {
        const room = a.lane.cocotero.hold - a.t * a.lane.edges[0].length;
        if (room < 0.6 && a.v < 0.07) {
          a.wait += dt;
          if (a.wait >= 1.5) a.done = true;
        }
        if (!a.done) gap = Math.min(gap, room + 3.1);
      }
      if (i === 56663 && !a.done) {
        const clearance =
          forkStop -
          stopWidth / 2 -
          frame(a, forkArm).u -
          (spec?.length ?? 4.6) * 0.5;
        if (a.v < 0.06 && clearance <= 1.36) {
          a.wait += dt;
          if (
            a.wait >= 1.45 &&
            !this.agents.some((b) => a !== b && forkConflict(b)) &&
            !forkConflict(player)
          )
            a.done = true;
        }
        if (!a.done) gap = Math.min(gap, clearance - 0.82 + 3.1);
      }
      // Manzanilla has no graph node at its crossing and shares one
      // physical zebra in both directions. Stop relative to its own axis.
      if (Math.abs(i) === 228273) {
        const { u } = frame(a, manzanillaWalk.axis);
        const metres = Math.sign(i) * u;
        if (metres > 0 && metres < 72) {
          hillsideNode = manzanillaWalk.node;
          riseDistance = metres;
          riseEdge = i;
        }
      }
      if (hillsideNode !== undefined && riseDistance < 72) {
        // Anticipate both approaches, including the short link just before
        // the zebra. Measure the margin at the front bumper. A late arrival
        // may clear only while the walker is still waiting on the pavement.
        const bar = schoolSetback(hillsideNode, riseEdge);
        const remaining = riseDistance - bar - (spec?.length ?? 4.6) * 0.5;
        target = Math.min(
          target,
          Math.sqrt(
            (this.wet ? 5 : 6.25) ** 2 +
              2 * Math.max(0.9, limit.plan) * Math.max(0, remaining - 2),
          ),
        );
        const road = archWalk(hillsideNode);
        if (
          road &&
          remaining > 0 &&
          archQueue(road, a, spec?.length ?? 4.6, player, this.agents, buses)
        )
          gap = Math.min(gap, remaining - 0.93 + 3.1);
        if (requested(hillsideNode)) {
          if (a.clearingRise === undefined)
            a.clearingRise =
              remaining <
              0.28 + a.v * dt + (a.v * a.v) / (2 * Math.max(0.1, limit.brake));
          if (
            !a.clearingRise ||
            (reinaNode(hillsideNode)
              ? this.school.reinaOccupied.has(hillsideNode)
              : hillsideNode === westNode
                ? this.school.westOccupied
                : hillsideNode === riseNode
                  ? this.school.riseOccupied
                  : dobleNode(hillsideNode)
                    ? hillsideNode === paso76.node
                      ? this.school.giroOccupied
                      : hillsideNode === penichetRow.node
                        ? this.school.penichetOccupied
                        : this.school.dobleOccupied === hillsideNode
                    : hillsideNode === miniNode
                      ? this.school.miniOccupied
                      : hillsideNode === paradaNode
                        ? this.school.paradaOccupied
                        : hillsideNode === diegoNode
                          ? this.school.diegoOccupied
                          : hillsideNode === northNode
                            ? this.school.northOccupied
                            : this.school.palmOccupied)
          )
            gap = Math.min(gap, remaining - 0.93 + 3.1);
        } else a.clearingRise = undefined;
      } else a.clearingRise = undefined;
      const previous = support
        ? { x: a.x, z: a.z, yaw: a.yaw, v: a.v }
        : undefined;
      if (Number.isFinite(gap))
        target = Math.min(
          target,
          Math.sqrt(Math.max(0, 2 * limit.plan * (gap - 3.1))),
        );
      if (meeting?.reverse !== undefined) {
        // The conventional following gap applies to the car's nose.
        // While backing use the reserved distance behind the car.
        const remaining = meeting.reverse;
        const speed = Math.min(
          this.wet ? 1.24 : 1.45,
          Math.sqrt(2 * Math.min(limit.plan, 1.08) * remaining),
        );
        a.braking = speed < -a.v - 0.02 || !remaining;
        a.v += clamp(
          -speed - a.v,
          -Math.min(0.94, limit.power) * dt,
          limit.brake * dt,
        );
      } else {
        a.braking = target < a.v - 0.04 || (target < 0.2 && gap < 3.3);
        a.v += clamp(target - a.v, -limit.brake * dt, limit.power * dt);
      }
      const length =
        a.lane?.edges[a.lane.index].length ??
        link?.length ??
        oval?.length ??
        net.len(i);
      a.t = curve
        ? curve.fraction(curve.travel(a.t) + a.v * dt)
        : a.t +
          (a.orbit
            ? orbitAdvance(a.orbit, a.orbit.base + a.t * length, a.v * dt)
            : a.v * dt * (meeting?.scale ?? 1)) /
            length;
      if (a.t >= 1) {
        if (!options.length) {
          a.v = 0;
          a.t = 1;
          a.braking = true;
        } else {
          const overrun =
            (a.t - 1) * (curve?.length ?? length) +
            (onVioleta(a.lane) ? a.lane.violeta.exit : 0);
          if (a.lane && ++a.lane.index === a.lane.edges.length)
            a.lane = undefined;
          a.passing = undefined;
          const path = net.ramp.byEdge.get(i);
          a.through =
            (net.ramp.byEdge.get(a.next)?.branch === "four" ||
              (net.way(a.next)[2] === "GC-23" && net.way(a.next)[5] === 4)) &&
            (a.through || path?.branch === "through");
          a.fromTerrace = terraceExit(i) ? i : undefined;
          a.edge = a.next;
          if (a.orbit) {
            if (a.edge === a.orbit.exit) a.orbit = undefined;
            else a.orbit.base += length;
          }
          a.next = 0;
          const enter = courtGuide(net, a.edge);
          a.t = Math.min(
            0.99,
            enter
              ? enter.fraction(overrun)
              : overrun /
                  (a.lane?.edges[a.lane.index].length ??
                    net.diaz.get(a.edge)?.length ??
                    circleLink(net, a.edge)?.length ??
                    net.len(a.edge)),
          );
          a.wait = 0;
          a.done = false;
        }
      }
      const ring = a.orbit && valerianoLink(net, a.edge);
      const next =
        a.orbit && ring
          ? orbitPose(a.orbit, ring.position(a.t), a.t * ring.length)
          : a.through
            ? net.point(a.edge, a.t, true, true)
            : a.passing
              ? passPose(a.passing, a.t * streetLength)
              : ((meeting && spec ? pullInPose(a, spec.base) : undefined) ??
                a.lane?.edges[a.lane.index].position(a.t) ??
                circleLink(net, a.edge)?.position(a.t) ??
                (terraceEntry(a.edge) ||
                net.way(a.edge)[0] === terraceWay ||
                a.fromTerrace
                  ? terraceTurn(net, a)
                  : undefined) ??
                approachLane(net, a.edge, a.t));
      if (busBays(net.way(a.edge), net.segment(Math.abs(a.edge)).a.z)) {
        const d = local(next, albahaca).along;
        Object.assign(
          next,
          offset(
            next,
            0,
            clamp(Math.min(d / 8, (140 - d) / 8), 0, 1) *
              (halfLane + Math.sign(a.edge) * laneCentre - 1.56),
          ),
        );
      }
      const k = clamp(dt * 10, 0, 1);
      a.x += (next.x - a.x) * k;
      a.z += (next.z - a.z) * k;
      a.yaw += angle(next.yaw - a.yaw) * k;
      if (previous && support && spec && a.bus === undefined) {
        const pose = trafficRide(
          spec,
          support,
          (a.ride ??= restingRide()),
          previous,
          a,
          dt,
          a.chassis,
        );
        a.chassis = pose.chassis;
        if (distance(previous, a) > 0.0001 || a.wheel === undefined)
          a.wheel = pose.wheel;
      }
    }
  }
}
export function pedestrian(t: number, id: number) {
  if (id % 4 !== 0) return null;
  const u = (t + id * 13) % 31;
  return u < 10 ? u / 10 : null;
}
export function walker(net: Network, i: number, t: number) {
  const u = passage(net, i, t);
  if (u === null) return;
  if (net.controls.get(net.to(i))?.[1] === upperRoad.node)
    return acrossUpper(u);
  const walk = flickWalk(net.controls.get(net.to(i))?.[1]);
  if (walk) return flickPerson(walk, net.to(i), t);
  const s = signalPlan(net.controls.get(net.to(i))?.[1]);
  if (s) return traverse(s, u);
  const juan = juanSignal(net.controls.get(net.to(i))?.[1]);
  if (juan) {
    const { mid, span } = juanWalk(juan);
    const p = at(juan.mid, mid + (u - 0.5) * span, juan.axis);
    return {
      ...p,
      yaw: juan.axis.yaw + Math.PI / 2,
      distanceWalked: u * span,
      crossingNode: juan.node,
      elevation: juanLevel(p, juan.node)!,
    };
  }
  const platform = net.devices.nodes.get(net.to(i));
  const a = platform ?? net.point(i, 1),
    span = (platform ? platform.halfWidth * 2 : width(net.way(i))) + 3,
    k = (u - 0.5) * span;
  return (
    acrossFarinos(net.controls.get(net.to(i))?.[1], u) ??
    acrossAlferez(net.controls.get(net.to(i))?.[1], a, u) ??
    acrossFeria(net.controls.get(net.to(i))?.[1], a, u) ??
    onStripes(a, net.way(i)[0], u) ?? {
      x: a.x - Math.sin(a.yaw) * k,
      distanceWalked: u * span,
      z: a.z + Math.cos(a.yaw) * k,
      yaw: a.yaw + Math.PI / 2,
    }
  );
}
