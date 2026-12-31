import { hortensiaPose } from "./nardo.ts";
import { acaciaPose, acaciaWay, hortensiaWay } from "./acacia.ts";
import { boschWay, cocoteroPose, cocoteroWay } from "./cocotero.ts";
import {
  nearMimosa,
  mimosaContact,
  mimosaHeight,
  mimosaLane,
} from "./mimosa.ts";
import {
  ojedaContact,
  nearOjeda,
  ojedaLanePoint,
  ojedaHeight,
  ojedaWays,
} from "./ojeda.ts";
import {
  juanSurface,
  juanWay,
  juanLane,
  juanSupport,
  juanHeight,
} from "./juan-carlos.ts";
import {
  gregorioContact,
  nearGregorio,
  gregorioHeight,
  gregorioLanePoint,
  gregorioWays,
} from "./gregorio.ts";
import { profesorHeight } from "./profesor-grade.ts";
import {
  profesorWays,
  profesorMouth,
  profesorLanePoint,
  nearProfesor,
  profesorContact,
} from "./profesor-road.ts";
import { inAisle, plazaMatch, plazaPose } from "./barranco-lanes.ts";
import { estatePose } from "./mercedes.ts";
import { reinaMatch, reinaPose } from "./reina-lanes.ts";
import { pilarPose } from "./pilar-lanes.ts";
import { accessSurface } from "./guillermo.ts";
import { nearPilar, pilarContact, pilarHeight, pilarWay } from "./pilar.ts";

import { penichetLane } from "./penichet.ts";
import {
  dobleHeight,
  dobleFrame,
  giroLane,
  dobleContact,
  nearDoble,
  dobleWay,
} from "./diego-norte.ts";
import {
  diazGrade,
  diazLanes,
  diazUpper,
  diazArea,
  diazPaint,
} from "./diaz.ts";
import { Tamaraceite, onPaint, paintArea, verge } from "./tamaraceite.ts";
import { Ramp, rampPaint, rampArea, shelter } from "./ramal.ts";
import {
  flickArea,
  flickPaint,
  flickRamp,
  nearHarald,
  haraldWays,
} from "./harald.ts";
import {
  upperWay,
  roundWays,
  roundPose,
  circlePaint,
  circleArea,
} from "./escaleritas.ts";
import {
  GC23,
  exposure,
  gcPaint,
  southbound,
  firstZ,
  lastZ,
  rightX,
} from "./gc23.ts";
import {
  serviceWays,
  nearPad,
  padPavement,
  padPaint,
  padArea,
} from "./forecourt.ts";
import { Portals, Shelter, shelterTiles } from "./shelter.ts";
import {
  farinosPaint,
  farinosArea,
  farinosRing,
  circlePosition,
  localFarinos,
} from "./farinos.ts";
import {
  droppedLip,
  signalRamp,
  signalAccess,
  drainContact,
  parkAccess,
  homeArea,
  homePaint,
  homeLane,
  southLane,
} from "./home.ts";
import { axisMarked } from "./hoya-axis.ts";
import { nearLanding } from "./hoya-landing.ts";
import {
  upperLane,
  upperIndex,
  upperRamp,
  upperPaint,
  upperArea,
} from "./alferez-sur.ts";
import {
  alferez,
  nearAlferez,
  alferezPaint,
  alferezArea,
  alferezContact,
} from "./alferez.ts";
import { nearFeria, feriaPaint, feriaRamp, feriaArea } from "./feria.ts";
import {
  boulevard,
  boulevardWay,
  commercialLane,
  mallPaint,
  mallArea,
  mallContact,
} from "./mall.ts";
import {
  avenue,
  avenueMark,
  avenues,
  onValeriano,
  avenuePose,
  avenueArea,
  avenueContact,
} from "./avenue.ts";
import { frame as lightFrame } from "./light-frame.ts";
import { footprintScale } from "./paint-area.ts";
import { nearbySignal, signalArea, marked as signalPaint } from "./lights.ts";
import {
  fondosWay,
  section as fondosSection,
  fondosArea,
  stadiumLip,
  marked as fondosPaint,
  rightLane,
} from "./fondos.ts";
import { arenaWay, arenaPaint, arenaArea, arenaRamp } from "./matias.ts";
import patios from "./patios.json";
import {
  schoolPaint,
  schoolContact,
  schoolWay,
  schoolArea,
} from "./saramago.ts";
import { indexDevices, devicePatch } from "./calming.ts";
import { inJunction, localPaint } from "./lazaro.ts";
import { nearNorth, northPose } from "./norte-frame.ts";
import { terraceMatch } from "./terrace-traffic.ts";
import { terracePose, terraceHeight, terraceWay } from "./alferez-terrace.ts";
import { hillHeight } from "./graderio.ts";
import {
  diegoContact,
  diegoFrame,
  diegoHeight,
  diegoLane,
  diegoSection,
  diegoWay,
} from "./diego.ts";
import {
  paradaSection,
  paradaEnd,
  paradaLane,
  paradaContact,
  paradaHeight,
} from "./parada.ts";
import { miniWay, nearMini, miniHeight, miniContact } from "./mini.ts";
import { miniPose } from "./mini-lanes.ts";
import { sackWay, sackLane, sackHeight, coverContact } from "./fondo-saco.ts";
import { radialLane, radialWay } from "./radiales.ts";
import { ringHeight, ringLane, ringWays } from "./valeriano.ts";
import { paseoHeight } from "./paseo.ts";
import { forkMatch, forkHeight, forkPose, nearFork } from "./pirez-fork.ts";
import { nearPalm, palmWay, palmPose } from "./palm-crossing.ts";
import { risePose, riseHeight } from "./pirez-rise.ts";
import { courtPose, lotHeight } from "./pirez-court.ts";
import { aulagaPoint, sideLane } from "./aulaga.ts";
import { roadMaterial, patchAt, north, south, type Patch } from "./surface.ts";
import { Relief } from "./relief.ts";
import { Palmas } from "./palmas.ts";
import { Formation } from "./formation.ts";
import { bridge } from "./grades.ts";
import { survey } from "./paint.ts";
import { Towns } from "./towns.ts";
import { profiles } from "./profiles.ts";
import { Alignment } from "./alignment.ts";
import { Levels } from "./levels.ts";
import { gunzipSync, strFromU8 } from "fflate";
export type Point = { x: number; z: number };
export type Pose = Point & { yaw: number };
export type RoadPlane = {
  grade: number;
  bank: number;
  twist: number;
  patches?: Patch[];
  mappedDrains?: boolean;
};
export type Way = [
  id: number,
  name: string,
  ref: string,
  type: number,
  oneway: number,
  lanes: number,
  widthDm: number,
  speed: number,
  structure: number,
  roundabout: number,
  town: number,
  end: number,
  detail: Record<string, string>,
  access: string,
  edited: string,
];
export type Control = [
  node: number,
  id: number,
  kind: string,
  sign: string,
  dir: string,
  date: string,
  crossing: string,
];
export type Place = [string, number, number, string];
type Dataset = {
  roads: Way[];
  controls: Control[];
  places: Place[];
  turns: [number, number, number, string][];
};
export type Manifest = {
  stamp: string;
  stats: Record<string, number>;
  municipalities: Record<string, Record<string, number>>;
  types: string[];
  files: Record<string, string>;
};
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const nameOf = (r: Way) =>
  r[1] ||
  r[2] ||
  (r[0] === 158806400 || r[0] === 763979019
    ? "GC-23 · Ramal sur"
    : serviceWays.has(r[0])
      ? r[0] === 824199614
        ? "Siete Palmas · Aparcamiento"
        : "Siete Palmas · Estación de servicio"
      : r[0] === 429074833
        ? "Plaza Barranco La Ballena"
        : r[0] === 158895487
          ? "Diego Betancor Suárez · Aparcamiento"
          : r[0] === sackWay
            ? "Hoya del Enamorado · Vía de servicio"
            : r[9]
              ? "Glorieta"
              : "Vía sin nombre");
// Only the mapped single shared approach, preserving the raw centreline
// for graph and edition matching. Both directions use the same path.
export const sharedWay = patios.lugo.way;
// Metres between two drivers who meet at the nose of a central reservation.
const noseGap = 2.7;
const recentSize = 1 << 15;
export const lanes = (r: Way) =>
  r[0] === sharedWay
    ? 1
    : clamp(r[5] || (r[4] ? (r[3] <= 1 ? 2 : 1) : r[3] === 8 ? 1 : 2), 1, 8);
export const width = (r: Way) =>
  r[0] === sharedWay
    ? patios.lugo.width
    : clamp(
        r[6] / 10 || lanes(r) * (r[3] < 4 ? 3.5 : r[3] === 8 ? 3.9 : 3.12),
        2.6,
        32,
      );
// Private roads and those for buses only. They are here because some street
// has no other way in, and nobody else is sent through them.
export const restricted = (r: Way) =>
  r[13] === "private" || r[13] === "no" || r[13] === "bus";
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export async function fetchWorld(key: string, request = fetch) {
  const url =
    (/^(palmas|relief|fleet|towns|roads|aerial)\//.test(key)
      ? "./"
      : "./world/") + key.replace(".gz", ".bin");
  for (let n = 0; ; n++) {
    let response: Response | undefined;
    try {
      response = await request(url, {
        cache: n
          ? "reload"
          : key.endsWith("manifest.json")
            ? "no-cache"
            : "default",
      });
      if (response.ok) return await response.arrayBuffer();
    } catch (error) {
      if (n >= 3) throw error;
    }
    if (
      n >= 3 ||
      (response &&
        !response.ok &&
        response.status < 500 &&
        response.status !== 429 &&
        response.status !== 408)
    )
      throw Error(key + " · " + response?.status);
    await new Promise((resolve) => setTimeout(resolve, 450 * 2 ** n));
  }
}
export async function read(
  key: string,
  meta: Pick<Manifest, "files">,
  folder = "",
) {
  const data = await fetchWorld(folder + key);
  if (crypto.subtle) {
    const hash = await crypto.subtle.digest("SHA-256", data);
    if (
      Array.from(new Uint8Array(hash), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join("") !== meta.files[key]
    )
      throw Error("Datos dañados · " + key);
  }
  return gunzipSync(new Uint8Array(data));
}
export async function load() {
  const meta: Manifest = JSON.parse(
    new TextDecoder().decode(await fetchWorld("manifest.json")),
  );
  const [p, e, n] = await Promise.all(
    ["positions.gz", "edges.gz", "network.gz"].map((k) => read(k, meta)),
  );
  return new Network(
    meta,
    JSON.parse(strFromU8(n)),
    new Int32Array(p.buffer),
    new Uint32Array(e.buffer),
  );
}
type Follow = { d: number; height: number };
export type Joint = Point & {
  end: 0 | 1;
  c: number;
  s: number;
  half: number;
  height: number;
  grade: number;
};
export class Network {
  readonly gc23: GC23;
  readonly diaz: ReturnType<typeof diazLanes>;
  readonly ramp: Ramp;
  readonly bends: Tamaraceite;
  meta: Manifest;
  data: Dataset;
  pos: Int32Array;
  edges: Uint32Array;
  towns: string[];
  grid = new Map<number, number[]>();
  controls = new Map<number, Control>();
  // Nodes that the photographs moved, by their place on the map.
  shifted = new Map<string, number>();
  // Widths of the map that did not fit beside the other carriageway, by row.
  wide = new Map<number, number>();
  turns = new Map<number, Dataset["turns"]>();
  next: Int32Array;
  head: Int32Array;
  // All physical arms, including the ones a driver cannot enter.
  private readonly degrees: Uint32Array;
  private readonly approachOffsets: Uint32Array;
  private readonly approachEdges: Int32Array;
  lengths: Float32Array;
  heights?: Uint16Array;
  palmas?: Palmas;
  relief?: Relief;
  // Buildings of the other towns.
  blocks?: Towns;
  private ovalGrade?: ReturnType<typeof diazGrade>;
  private formation?: Formation;
  // Trenches and embankments next to bridges and tunnels.
  levels?: Levels;
  layerVersion = "";
  // Smooth heights of every road.
  alignment?: Alignment;
  decks = new Map<number, [number, number]>();
  // Where a street goes on along a bridge or a tunnel, by the edge that
  // reaches it. The front wheels are already there before the car is.
  joints = new Map<number, Joint[]>();
  // Mouths of tunnels right below another street, by the edge that reaches
  // them. Its last metres keep the height of the tunnel.
  sills = new Map<number, Point & { height: number }>();
  readonly portals: Portals;
  shelter?: Shelter;
  async loadShelter() {
    if (this.shelter) return;
    const tiles = await Promise.all(
      shelterTiles
        .filter((key) => this.meta.files["tiles/" + key + ".gz"])
        .map(
          async (key) =>
            JSON.parse(
              new TextDecoder().decode(
                await read("tiles/" + key + ".gz", this.meta),
              ),
            ) as number[][],
        ),
    );
    this.shelter = new Shelter(this, tiles);
  }
  async loadSurface() {
    if (this.heights && this.palmas) return;
    const district = JSON.parse(
      new TextDecoder().decode(await fetchWorld("palmas/manifest.json")),
    );
    const [main, dem, layers, city, index, towns, roads] = await Promise.all([
      read("height.gz", this.meta),
      read("mdt.bin", district, "palmas/"),
      read("detail.bin", district, "palmas/"),
      read("city.bin", district, "palmas/"),
      fetchWorld("relief/manifest.json"),
      fetchWorld("towns/manifest.json"),
      fetchWorld("roads/alignment.gz"),
    ] as const);
    this.alignment = new Alignment(this, gunzipSync(new Uint8Array(roads)));
    this.relief = new Relief(JSON.parse(new TextDecoder().decode(index)));
    this.heights = new Uint16Array(main.buffer);
    this.palmas = new Palmas(dem, layers, city);
    this.blocks = new Towns(
      JSON.parse(new TextDecoder().decode(towns)),
      this.palmas.city,
    );
    this.layerVersion = district.version + "/" + this.relief.index.version;
    this.profileStructures();
  }
  async prepareTerrain(p: Point) {
    if (await this.relief?.prepare(p)) this.profileStructures();
  }
  profileStructures() {
    if (!this.formation && this.palmas) this.formation = new Formation(this);
    if (!this.levels && this.palmas) this.levels = new Levels(this);
    if (this.diaz.size && this.palmas) this.ovalGrade = diazGrade(this);
    this.decks.clear();
    this.sills.clear();
    this.joints.clear();
    profiles(this);
    for (const i of this.levels?.spans ?? []) {
      const [from, to] = [this.from(i), this.to(i)].map((v) => {
        for (const j of this.levels!.around(v)) {
          const deck = this.decks.get(Math.abs(j));
          if (deck && this.way(j)[8]) return deck[j > 0 ? 0 : 1];
        }
        const { x, z } = this.node(v);
        return this.surfaceHeight(x, z);
      });
      this.decks.set(i, [from, to]);
    }
    if (this.alignment)
      for (let i = 1; i <= this.edges.length / 3; i++) {
        if (!this.alignment.lifted(i) && !this.decks.has(i)) continue;
        const own = this.alignment.strand(i);
        if (!own || own.hand) continue;
        if (own.deck)
          this.decks.set(i, [
            this.alignment.node(this.from(i)),
            this.alignment.node(this.to(i)),
          ]);
        else this.decks.delete(i);
      }
    this.gc23.prepare(this);
    this.ramp.prepare(this);
    this.bends.prepare(this);
  }
  roadHeight(p: Point, i: number) {
    const section = this.gc23.byEdge.get(Math.abs(i));
    if (section) return this.gc23.height(section, p.z);
    if (this.bends.accessRoad(Math.abs(i)))
      return this.bends.access.height(this, p);
    if (this.bends.byEdge.has(Math.abs(i)))
      return this.bends.height(this, p.x, p.z);
    if (this.ramp.byEdge.has(Math.abs(i))) return this.ramp.height(p.x, p.z);
    if (this.ramp.approach(Math.abs(i)))
      return this.ramp.adjacent(p, this.height(p.x, p.z), Math.abs(i));
    if (this.ramp.north.has(Math.abs(i)))
      return this.ramp.northHeight(p, this.height(p.x, p.z));
    const road = this.alignment?.road(p.x, p.z, Math.abs(i));
    if (road !== undefined) return accessSurface(this, p.x, p.z, road);
    const deck = this.decks.get(Math.abs(i));
    if (!deck) {
      const beyond = this.beyond(p, Math.abs(i));
      if (beyond !== undefined) return beyond;
      const h = this.height(p.x, p.z),
        sill = this.sills.get(Math.abs(i));
      if (!sill) return h;
      const d = distance(p, sill);
      return d < 6 ? Math.min(h, sill.height + 0.1 * d) : h;
    }
    const t = this.project(p, Math.abs(i)).t;
    return t === 1 ? deck[1] : deck[0] + (deck[1] - deck[0]) * t;
  }
  private beyond(p: Point, i: number) {
    const list = this.joints.get(i);
    if (!list) return undefined;
    const { t } = this.project(p, i);
    for (const o of list) {
      if (t !== o.end) continue;
      const u = (p.x - o.x) * o.c + (p.z - o.z) * o.s,
        q = (p.z - o.z) * o.c - (p.x - o.x) * o.s;
      if (u > 0 && u < 16 && Math.abs(q) < o.half)
        return o.height + o.grade * u;
    }
    return undefined;
  }
  readonly devices: ReturnType<typeof indexDevices>;
  liftAt(p: Point, edge: number) {
    const list = this.devices.edges.get(Math.abs(edge));
    return list
      ? devicePatch(list, p, 0, { material: "asphalt", height: 0 }).height
      : 0;
  }
  contactPlane(
    p: Pose & {
      tyres?: readonly { steer: number; load?: number; loadRatio?: number }[];
    },
    i: number,
    s: {
      base: number;
      track: number;
      staticFront: number;
      laden?: { balance?: { offset: number } };
      tread?: number;
      mass?: number;
    },
  ): RoadPlane {
    const c = Math.cos(p.yaw),
      d = Math.sin(p.yaw);
    const way = i ? this.way(i) : undefined;
    const material = roadMaterial(way?.[12].surface);
    const park =
      (way?.[0] === 32196776 || way?.[0] === parkAccess) &&
      Math.abs(p.z - 11510) < 9 &&
      (distance(this.node(this.from(Math.abs(i))), south) < 0.3 ||
        distance(this.node(this.to(Math.abs(i))), south) < 0.3);
    const school =
      way &&
      (way[0] === terraceWay
        ? true
        : way[0] === palmWay
          ? nearPalm(p) || nearFork(p) || nearNorth(p)
          : schoolWay(way[0]) &&
            ((p.z >= 10539 && p.z <= 10814 && p.x < 46056) || nearFork(p)));
    const fondos =
      way?.[0] === fondosWay &&
      fondosSection(way[0], this.node(this.from(Math.abs(i))).z);
    const arena = way?.[0] === arenaWay && p.z > 11152 && p.z < 11740;
    const flick = way && nearHarald(p) && haraldWays.includes(way[0]);
    const hillside =
      way &&
      way[0] === 158805039 &&
      upperIndex(way[0], this.node(this.from(Math.abs(i))).z) >= 0;
    const junction = way && nearAlferez(way[0], p);
    const circle = way && nearFeria(way[0], p);
    const roundabout = way && inJunction(way[0], p, 43);
    const raised = this.devices.edges.get(Math.abs(i));
    const station = nearPad(p);
    const rotunda = localFarinos(p);
    // A front tyre can reach the stop line more than a metre before the centre.
    const shopping = way && boulevard(way[0], p, 8);
    const felo =
      way &&
      (avenue(way[0]) ?? (onValeriano(way[0], p) ? avenues[0] : undefined));
    const lights =
      way && nearbySignal(way[0] === signalAccess ? 32196776 : way[0], p);
    const hoya =
      (way?.[0] === 32196776 || way?.[0] === signalAccess) &&
      p.z > 10965 &&
      p.z < 11511;
    const motorway = this.gc23.byEdge.get(Math.abs(i));
    const bends = this.bends.byEdge.has(Math.abs(i));
    const ramp = this.ramp.byEdge.has(Math.abs(i));
    const upper = way && upperWay(way[0]);
    const landing = way?.[0] === 40890551 ? nearLanding(this, p) : undefined;
    const oval = way && this.diaz.size && diazUpper(way[0], p);
    const service = way?.[0] === sackWay;
    const juan = way && juanSurface(way[0], p);
    const mimosa = way && nearMimosa(p);
    const ojeda = way && nearOjeda(p);
    const gregorio = way && nearGregorio(p);
    const profesor =
      way &&
      nearProfesor(p) &&
      (profesorWays.has(way[0]) || profesorMouth(way[0]));
    const pilar = way && pilarWay(way[0]) && nearPilar(p);
    const doble = way && dobleWay(way[0]) && nearDoble(p);
    const mini = way && miniWay(way[0]) && nearMini(p);
    const parada = way?.[0] === diegoWay && p.z < 10648 && p.z > 10564;
    const diego = way?.[0] === diegoWay && Math.abs(p.z - 10683) < 59;
    const mouth = !!way && this.portals.has(i);
    const patches: Patch[] | undefined =
      landing ||
      juan ||
      mimosa ||
      ojeda ||
      gregorio ||
      profesor ||
      pilar ||
      doble ||
      mini ||
      parada ||
      diego ||
      service ||
      mouth ||
      (way && way[8] < 0) ||
      upper ||
      oval ||
      bends ||
      motorway ||
      ramp ||
      station ||
      shopping ||
      rotunda ||
      felo ||
      hoya ||
      lights ||
      fondos ||
      arena ||
      school ||
      raised ||
      circle ||
      junction ||
      flick ||
      hillside ||
      roundabout ||
      park ||
      material !== "asphalt"
        ? []
        : undefined;
    const seeded = p.tyres?.some((w) => w.load && w.load > 0);
    const wheel = (u: number, v: number) => {
      const point = { x: p.x + c * u - d * v, z: p.z + d * u + c * v };
      if (patches) {
        const concrete = station && padPavement(point);
        const j = patches.length;
        const nominal =
          seeded && s.mass
            ? (s.mass * 9.81 * (j < 2 ? s.staticFront : 1 - s.staticFront)) / 2
            : undefined;
        const wheelState = p.tyres?.[j];
        const scale =
          wheelState?.loadRatio === undefined
            ? footprintScale(wheelState?.load, nominal)
            : footprintScale(wheelState.loadRatio, 1);
        const patch: Patch =
          (upper && circlePaint(point)) ||
          (oval && diazPaint(point)) ||
          (motorway && gcPaint(motorway, point)) ||
          (bends && onPaint(point.x, point.z)) ||
          (ramp && rampPaint(point.x, point.z)) ||
          (station && padPaint(point)) ||
          (rotunda && farinosPaint(point)) ||
          (shopping && mallPaint(shopping, point)) ||
          (felo && avenueMark(felo, point)) ||
          (lights && signalPaint(lights, point)) ||
          (hoya && (axisMarked(point) || homePaint(point))) ||
          (fondos && fondosPaint(point, this.twoLaneCourse)) ||
          (arena && arenaPaint(point)) ||
          (school && schoolPaint(point)) ||
          (circle && feriaPaint(point)) ||
          (junction && alferezPaint(point)) ||
          (hillside && upperPaint(point)) ||
          (flick && flickPaint(point)) ||
          (roundabout && localPaint(point))
            ? { material: "paint", height: 0.001 }
            : patchAt(concrete ? "concrete" : material, point, park);
        if (
          s.tread &&
          upper &&
          material === "asphalt" &&
          (patch.material === "asphalt" || patch.material === "paint")
        ) {
          const share = circleArea(
            point,
            p.yaw + (p.tyres?.[j]?.steer ?? 0),
            s.tread,
            scale,
          );
          if (share > 0) {
            patch.paintShare = share;
            patch.height = 0.001 * share;
          }
        } else if (s.tread && concrete) {
          const yaw = p.yaw + (p.tyres?.[patches.length]?.steer ?? 0);
          const fraction = padArea(point, yaw, s.tread, scale);
          if (fraction > 0) {
            patch.paintShare = fraction;
            patch.paintBase = "concrete";
            patch.height =
              patchAt("concrete", point, false).height + 0.001 * fraction;
          }
        } else if (
          s.tread &&
          (fondos ||
            hoya ||
            park ||
            shopping ||
            school ||
            felo ||
            rotunda ||
            ramp ||
            bends ||
            lights ||
            oval ||
            junction ||
            circle ||
            arena ||
            flick ||
            hillside) &&
          material === "asphalt" &&
          (patch.material === "asphalt" || patch.material === "paint")
        ) {
          const yaw = p.yaw + (p.tyres?.[patches.length]?.steer ?? 0);
          const share = school
            ? Math.min(
                1,
                schoolArea(point, yaw, s.tread, scale) +
                  (junction ? alferezArea(point, yaw, s.tread, scale) : 0),
              )
            : felo
              ? avenueArea(felo, point, yaw, s.tread, scale)
              : rotunda && (!shopping || !boulevard(shopping.way, point, -5.7))
                ? farinosArea(point, yaw, s.tread, scale)
                : circle || junction
                  ? Math.min(
                      1,
                      (circle ? feriaArea(point, yaw, s.tread, scale) : 0) +
                        (junction
                          ? alferezArea(point, yaw, s.tread, scale)
                          : 0) +
                        (hoya ? homeArea(point, yaw, s.tread, scale) : 0),
                    )
                  : arena
                    ? arenaArea(point, yaw, s.tread, scale)
                    : oval
                      ? diazArea(point, yaw, s.tread, scale)
                      : flick || hillside
                        ? Math.min(
                            1,
                            (flick
                              ? flickArea(point, yaw, s.tread, scale)
                              : 0) +
                              (hillside
                                ? upperArea(point, yaw, s.tread, scale)
                                : 0),
                          )
                        : bends
                          ? paintArea(point.x, point.z, yaw, s.tread, 0, scale)
                          : ramp
                            ? rampArea(point.x, point.z, yaw, s.tread, 0, scale)
                            : shopping
                              ? mallArea(shopping, point, yaw, s.tread, scale)
                              : fondos
                                ? fondosArea(
                                    point,
                                    yaw,
                                    s.tread,
                                    this.twoLaneCourse,
                                    scale,
                                  )
                                : lights && !hoya
                                  ? signalArea(
                                      lights,
                                      point,
                                      yaw,
                                      s.tread,
                                      scale,
                                    )
                                  : homeArea(point, yaw, s.tread, scale);
          // The Hoya index unites both sets of markings at the shared boundary.
          if (share > 0) {
            patch.paintShare = share;
            patch.height = 0.001 * share;
          }
        }
        if (bends)
          verge(
            point,
            p.yaw + (p.tyres?.[patches.length]?.steer ?? 0),
            s.tread ?? 0.2,
            patch,
            scale,
          );
        const steer = p.tyres?.[patches.length]?.steer;
        if (landing)
          landing.support(
            point,
            p.yaw,
            s.tread ?? 0.2,
            steer ?? 0,
            scale,
            patch,
          );
        if (circle) feriaRamp(point, p.yaw, patch, s.tread, steer, scale);
        if (junction)
          alferezContact(point, p.yaw, patch, s.tread, steer, scale);
        if (felo)
          avenueContact(felo, point, p.yaw, patch, s.tread, steer, scale);
        if (shopping)
          mallContact(shopping, point, p.yaw, patch, s.tread, steer, scale);
        if (school) schoolContact(point, p.yaw, patch, s.tread, steer, scale);
        if (doble) dobleContact(point, p.yaw, patch, s.tread, steer, scale);
        if (juan) juanSupport(juan, point, p.yaw, patch, s.tread, steer, scale);
        if (mimosa) mimosaContact(point, p.yaw, patch, s.tread, steer, scale);
        if (ojeda) ojedaContact(point, p.yaw, patch, s.tread, steer, scale);
        if (gregorio)
          gregorioContact(point, p.yaw, patch, s.tread, steer, scale);
        if (profesor)
          profesorContact(point, p.yaw, patch, s.tread, steer, scale);
        if (pilar) pilarContact(point, p.yaw, patch, s.tread, steer, scale);
        if (mini) miniContact(point, p.yaw, patch, s.tread, steer, scale);
        if (parada) paradaContact(point, p.yaw, patch, s.tread, steer, scale);
        if (diego) diegoContact(point, p.yaw, patch, s.tread, steer, scale);
        if (service) coverContact(point, p.yaw, patch, s.tread, steer, scale);
        if (arena) arenaRamp(point, p.yaw, patch, s.tread, steer, scale);
        if (hillside) upperRamp(point, p.yaw, patch, s.tread, steer, scale);
        if (flick) flickRamp(point, p.yaw, patch, s.tread, steer, scale);
        if (hoya || park)
          drainContact(point, p.yaw, patch, s.tread, steer, scale);
        if (hoya && Math.abs(point.z - 11273) < 9)
          signalRamp(point, p.yaw, patch, s.tread, steer, scale);
        if (park) droppedLip(point, p.yaw, patch, s.tread, steer, scale);
        if (fondos && !this.twoLaneCourse)
          stadiumLip(point, p.yaw, patch, s.tread, steer, scale);
        if (ramp) patch.rain = shelter(point.x, point.z);
        else if (motorway) patch.rain = exposure(motorway, point.z);
        else if (mouth) patch.rain = this.portals.road(point, i);
        else if (way && way[8] < 0) patch.rain = 0;
        patches.push(
          raised
            ? devicePatch(raised, point, p.yaw, patch, s.tread, steer, scale)
            : patch,
        );
      }
      return this.roadHeight(point, i);
    };
    const front = (1 - s.staticFront) * s.base,
      rear = -s.staticFront * s.base,
      half = s.track * 0.5,
      side = s.laden?.balance?.offset ?? 0;
    const fl = wheel(front, -half - side),
      fr = wheel(front, half - side),
      rl = wheel(rear, -half - side),
      rr = wheel(rear, half - side);
    // Bank is positive when the right wheel is higher. The remaining
    // diagonal displacement cannot be represented by a rigid plane.
    return {
      grade: clamp((fl + fr - rl - rr) / (2 * s.base), -0.32, 0.32),
      bank: clamp((fr + rr - fl - rl) / (2 * s.track), -0.1, 0.1),
      twist: clamp((fl - fr - rl + rr) * 0.25, -0.045, 0.045),
      patches,
      mappedDrains: !!(hoya || park || shopping),
    };
  }
  grade(p: Pose, i: number) {
    const dx = Math.cos(p.yaw) * 1.7,
      dz = Math.sin(p.yaw) * 1.7;
    return clamp(
      (this.roadHeight({ x: p.x + dx, z: p.z + dz }, i) -
        this.roadHeight({ x: p.x - dx, z: p.z - dz }, i)) /
        3.4,
      -0.32,
      0.32,
    );
  }
  readonly twoLaneCourse = false;
  // Share the loaded graph and terrain without changing any future session.
  withPassingCourse(): Network {
    return Object.create(this, { twoLaneCourse: { value: true } });
  }
  constructor(meta: Manifest, data: Dataset, p: Int32Array, e: Uint32Array) {
    this.meta = meta;
    this.data = data;
    this.towns = Object.keys(meta.municipalities);
    for (const c of data.controls) this.controls.set(c[0], c);
    [p, e] = survey(this, p, e);
    this.pos = p;
    this.edges = e;
    this.head = new Int32Array(p.length / 2);
    this.degrees = new Uint32Array(this.head.length);
    const ends = (this.approachOffsets = new Uint32Array(this.head.length + 1));
    this.next = new Int32Array((e.length / 3) * 2 + 2);
    this.lengths = new Float32Array(e.length / 3 + 1);
    bridge(this);
    for (const t of data.turns)
      this.turns.set(t[1], [...(this.turns.get(t[1]) || []), t]);
    for (let i = 1; i <= e.length / 3; i++) {
      const a = this.from(i),
        b = this.to(i),
        A = this.node(a),
        B = this.node(b);
      this.lengths[i] = distance(A, B);
      this.next[2 * i] = this.head[a];
      this.head[a] = i;
      this.degrees[a]++;
      this.degrees[b]++;
      ends[b]++;
      if (!this.way(i)[4]) {
        ends[a]++;
        this.next[2 * i + 1] = this.head[b];
        this.head[b] = -i;
      }
      for (
        let x = Math.floor(Math.min(A.x, B.x) / 160);
        x <= Math.max(A.x, B.x) / 160;
        x++
      )
        for (
          let z = Math.floor(Math.min(A.z, B.z) / 160);
          z <= Math.max(A.z, B.z) / 160;
          z++
        ) {
          const k = x * 512 + z;
          let list = this.grid.get(k);
          if (!list) {
            list = [];
            this.grid.set(k, list);
          }
          list.push(i);
        }
    }
    // Build the reverse adjacency once, while loading the surveyed network.
    // Walking backwards turns the cumulative ends into start offsets in place
    // and preserves the original edge order, even for a two-way self-loop.
    for (let n = 1; n < ends.length; n++) ends[n] += ends[n - 1];
    this.approachEdges = new Int32Array(ends[this.head.length]);
    for (let i = e.length / 3; i >= 1; i--) {
      if (!this.way(i)[4]) this.approachEdges[--ends[this.from(i)]] = -i;
      this.approachEdges[--ends[this.to(i)]] = i;
    }
    this.diaz = diazLanes(this);
    this.gc23 = new GC23(this);
    this.ramp = new Ramp(this);
    this.bends = new Tamaraceite(this);
    this.devices = indexDevices(this);
    this.portals = new Portals(this);
  }
  armCount(node: number) {
    return this.degrees[node] ?? 0;
  }
  // Borrowed view of legal approaches. Include one-way arrivals.
  arrivals(node: number): Readonly<Int32Array> {
    const start = this.approachOffsets[node] ?? 0;
    return this.approachEdges.subarray(
      start,
      this.approachOffsets[node + 1] ?? start,
    );
  }
  node(n: number) {
    return { x: this.pos[n * 2] / 10, z: this.pos[n * 2 + 1] / 10 };
  }
  from(i: number) {
    return this.edges[(Math.abs(i) - 1) * 3 + Number(i < 0)];
  }
  to(i: number) {
    return this.from(-i);
  }
  way(i: number) {
    return this.data.roads[this.edges[(Math.abs(i) - 1) * 3 + 2]];
  }
  len(i: number) {
    return this.lengths[Math.abs(i)];
  }
  segment(i: number) {
    const a = this.node(this.from(i)),
      b = this.node(this.to(i));
    return { a, b, yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  }
  // Where the two carriageways of a street become one the map takes both to the
  // middle of it. Metres between them along the last links, so that each driver
  // keeps to the right side there.
  private sides?: Map<number, number[]>;
  // Metres between the axes of the two halves of a street that are about to
  // join, at this distance along one of them.
  halves(i: number, s: number) {
    const list = this.noses().get(i);
    if (!list) return undefined;
    const n = list.length - 1,
      u = clamp(s / this.len(i), 0, 1) * n,
      k = Math.min(n - 1, Math.floor(u));
    return list[k] + (list[k + 1] - list[k]) * (u - k);
  }
  private noses() {
    if (this.sides) return this.sides;
    const res = (this.sides = new Map<number, number[]>());
    // Use the surveyed reverse graph. The outgoing table intentionally
    // includes the other carriageway even where a U-turn is forbidden.
    const {
      approachOffsets: offset,
      approachEdges: incoming,
      head,
      next,
      pos,
      edges,
    } = this;
    const count = edges.length / 3;
    const single = new Uint8Array(count + 1);
    for (let i = 1; i <= count; i++) {
      const way = this.way(i);
      if (way[4] && !way[9] && lanes(way) < 4 && this.lengths[i] > 0.1)
        single[i] = 1;
    }
    const continuation = (edge: number, back: boolean) => {
      let found = 0;
      if (back) {
        const node = this.from(edge);
        for (let k = offset[node]; k < offset[node + 1]; k++) {
          const i = incoming[k];
          if (i <= 0 || !single[i]) continue;
          if (found) return 0;
          found = i;
        }
      } else {
        for (
          let j = head[this.to(edge)];
          j;
          j = next[2 * Math.abs(j) + Number(j < 0)]
        ) {
          if (j < 0 || !single[j]) continue;
          if (found) return 0;
          found = j;
        }
      }
      return found;
    };
    // Stop at the first fork, as well as at the 60 m and 12-link limits.
    const chain = (i: number, back: boolean) => {
      const list = [i];
      for (let s = this.len(i); s < 60 && list.length < 12;) {
        i = continuation(i, back);
        if (!i || list.includes(i)) break;
        list.push(i);
        s += this.len(i);
      }
      return list;
    };
    // Sample the straight map axes, not the offset lane poses that
    // themselves need this table. Compute each vector once per junction.
    const span = (i: number) => {
      const a = this.node(this.from(i)),
        b = this.node(this.to(i));
      const dx = b.x - a.x,
        dz = b.z - a.z;
      return { i, x: a.x, z: a.z, dx, dz, length2: dx * dx + dz * dz };
    };
    type Span = ReturnType<typeof span>;
    const separate = (own: Span[], other: Span[]) => {
      for (const edge of own) {
        const { i } = edge;
        if (res.has(i)) continue;
        const n = Math.ceil(this.len(i) / 5);
        const values = new Array<number>(n + 1);
        for (let k = 0; k <= n; k++) {
          const u = k / n;
          const px = edge.x + edge.dx * u,
            pz = edge.z + edge.dz * u;
          let nearest = Infinity;
          for (const { x, z, dx, dz, length2 } of other) {
            const t = clamp(((px - x) * dx + (pz - z) * dz) / length2, 0, 1);
            nearest = Math.min(
              nearest,
              Math.hypot(px - (x + dx * t), pz - (z + dz * t)),
            );
          }
          values[k] = nearest;
        }
        res.set(i, values);
      }
    };
    // The first junction wins for short links reached from both ends.
    // Visit nodes at their first eligible arrival and retain arrival order.
    const seen = new Uint8Array(head.length);
    for (let first = 1; first <= count; first++) {
      if (!single[first]) continue;
      const v = this.to(first);
      if (seen[v]) continue;
      seen[v] = 1;
      const x = pos[2 * v],
        z = pos[2 * v + 1];
      if (x > 443000 && x < 469000 && z > 95600 && z < 124200) continue;
      for (let k = offset[v]; k < offset[v + 1]; k++) {
        const i = incoming[k];
        if (i <= 0 || !single[i]) continue;
        const from = this.from(i);
        const dx = x - pos[2 * from],
          dz = z - pos[2 * from + 1];
        for (let j = head[v]; j; j = next[2 * Math.abs(j) + Number(j < 0)]) {
          if (j < 0 || !single[j]) continue;
          const to = this.to(j);
          // Straight or acute joins cannot face the opposite carriageway.
          if (dx * (pos[2 * to] - x) + dz * (pos[2 * to + 1] - z) >= 0)
            continue;
          const open = angle(
            this.segment(j).yaw - this.segment(i).yaw - Math.PI,
          );
          if (open <= 0 || open > 0.6) continue;
          const mine = chain(i, true).map(span),
            yours = chain(j, false).map(span);
          separate(mine, yours);
          separate(yours, mine);
        }
      }
    }
    return res;
  }
  point(i: number, t = 0.5, lane = false, through = false): Pose {
    return this.positionOn(this.segment(i), i, t, lane, through);
  }
  // Timetable cars usually stay on one link for hundreds of frames. Reuse
  // its axis, but still evaluate the surveyed lane at the exact current t.
  laneSampler(i: number, axis = this.segment(i)) {
    return (t: number, out: Pose) => {
      const pose = this.positionOn(axis, i, t, true, false, out);
      if (pose !== out) {
        out.x = pose.x;
        out.z = pose.z;
        out.yaw = pose.yaw;
      }
    };
  }
  private positionOn(
    { a, b, yaw }: ReturnType<Network["segment"]>,
    i: number,
    t: number,
    lane: boolean,
    through: boolean,
    out?: Pose,
  ): Pose {
    const r = this.way(i);
    if (
      lane &&
      r[0] === diegoWay &&
      Math.abs(i) >= 56599 &&
      Math.abs(i) <= 56601
    )
      return giroLane(
        dobleFrame({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }).u,
        Math.sign(i),
      );
    if (
      lane &&
      r[0] === diegoWay &&
      Math.abs(i) >= 56602 &&
      Math.abs(i) <= 56606
    )
      return penichetLane(
        dobleFrame({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }).u,
        Math.sign(i),
      );
    if (lane && pilarWay(r[0])) {
      const p =
        plazaPose(i, t) ??
        estatePose(i, t) ??
        reinaPose(i, t) ??
        pilarPose(i, t);
      if (p) return p;
    }
    if (lane && miniWay(r[0])) {
      const p = miniPose(this, i, t);
      if (p) return p;
    }
    if (lane && paradaSection(r[0], i > 0 ? a.z : b.z)) {
      const u = diegoFrame({
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
      }).u;
      if (u <= paradaEnd) return paradaLane(u, Math.sign(i));
    }
    if (lane && diegoSection(r[0], i > 0 ? a.z : b.z))
      return diegoLane(
        diegoFrame({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }).u,
        Math.sign(i),
      );
    if (lane && r[0] === sackWay && this.len(i) > 70)
      return sackLane((i > 0 ? 1 - t : t) * this.len(i), Math.sign(i));
    if (lane && (r[0] === 158895468 || r[0] === 158805039)) {
      const fork = northPose(i, t) ?? forkPose(i, t);
      if (fork) return fork;
    }
    if (lane && Math.abs(i) === 30839 && r[0] === 44886592) {
      // Join the surveyed Aulaga guide to the tangent at the crossing.
      // Independently offsetting these links leaves a 38 cm step.
      const forward = i > 0;
      const p = this.point(forward ? 30838 : -30840, 1, true),
        q = this.point(forward ? 30840 : -30838, 0, true);
      const h = distance(p, q);
      const axis = (a: number, b: number, m: number, n: number) => {
        const d = b - a;
        return [
          a +
            t *
              (h * m +
                t * (3 * d - h * (2 * m + n) + t * (h * (m + n) - 2 * d))),
          h * m +
            2 * t * (3 * d - h * (2 * m + n)) +
            3 * t * t * (h * (m + n) - 2 * d),
        ];
      };
      const [x, dx] = axis(p.x, q.x, Math.cos(p.yaw), Math.cos(q.yaw));
      const [z, dz] = axis(p.z, q.z, Math.sin(p.yaw), Math.sin(q.yaw));
      return { x, z, yaw: Math.atan2(dz, dx) };
    }
    if (lane && r[0] === 44886592) {
      const z = i > 0 ? a.z : b.z;
      if (Math.abs(z - 10645.6) < 0.1 || Math.abs(z - 10611.9) < 0.1)
        return aulagaPoint(a, b, t, Math.sign(i));
    }
    if (lane && r[0] === terraceWay) {
      const road = terracePose(i > 0 ? a.z : b.z, t, Math.sign(i));
      if (road) return road;
    }
    if (lane && r[0] === 158895468) {
      const start = i > 0 ? a : b;
      const curve =
        courtPose(start, t, Math.sign(i)) ?? risePose(start, t, Math.sign(i));
      if (curve) return curve;
    }
    const oval = lane && this.diaz?.get(i);
    if (oval) return oval.position(t);
    if (lane && r[0] === 158805039) {
      const palm = palmPose(i > 0 ? a.z : b.z, t, Math.sign(i));
      if (palm) return palm;
      const section = upperIndex(r[0], i > 0 ? a.z : b.z);
      if (section >= 0) return upperLane(section, t, Math.sign(i));
    }
    const juan = lane && i > 0 && juanWay(r[0]);
    if (juan) {
      const pose = juanLane(juan, {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        yaw,
      });
      if (pose) return pose;
    }
    if (lane && i > 0 && ojedaWays.has(r[0])) return ojedaLanePoint(a, b, t);
    if (lane && i > 0 && gregorioWays.has(r[0]))
      return gregorioLanePoint(a, b, t);
    if (lane && i > 0 && profesorWays.has(r[0]))
      return profesorLanePoint(a, b, t);
    if (lane && i > 0 && ringWays.has(r[0])) return ringLane(a, b, t);
    if (lane && i > 0 && radialWay(r[0])) {
      const fitted = radialLane(r[0], {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        yaw,
      });
      if (fitted) return fitted;
    }
    if (lane && i > 0 && roundWays.has(r[0])) return roundPose(a, b, t);
    if (lane && i > 0 && farinosRing.has(r[0])) return circlePosition(a, b, t);
    const mall =
      lane &&
      i > 0 &&
      boulevardWay(r[0]) &&
      boulevard(r[0], { x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5 });
    if (mall)
      return commercialLane(
        mall,
        lightFrame({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, mall)
          .u,
      );
    const track = lane && i > 0 && avenue(r[0]);
    if (track) {
      const { u } = lightFrame(
        { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t },
        track.site,
      );
      if (u >= track.fromU - 0.01 && u <= track.toU + 0.01)
        return avenuePose(track, u);
    }
    if (lane && i > 0 && fondosSection(r[0], a.z)) {
      const point = rightLane({
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        yaw,
      });
      if (point) return point;
    }
    if (
      lane &&
      r[0] === 32196776 &&
      distance(a, i < 0 ? south : north) < 0.3 &&
      distance(b, i < 0 ? north : south) < 0.3
    ) {
      const dir = Math.sign(i);
      const u = this.len(i) * (i < 0 ? 1 - t : t),
        path = i < 0 ? homeLane : southLane,
        shift = path(u);
      return {
        x: a.x + (b.x - a.x) * t - Math.sin(yaw) * shift,
        z: a.z + (b.z - a.z) * t + Math.cos(yaw) * shift,
        yaw: yaw + Math.atan(dir * (path(u + 0.05) - path(u - 0.05)) * 10),
      };
    }
    if (lane && this.bends?.accessRoad(Math.abs(i)))
      return this.bends.access.pose(i, t);
    const bend = lane && this.bends?.byEdge.get(Math.abs(i));
    if (bend) return this.bends.pose(this, bend, i, t);
    const ramp = lane && i > 0 && this.ramp?.byEdge.get(i);
    if (ramp) return this.ramp.position(this, ramp, t, through);
    const section = lane && i > 0 && this.gc23?.byEdge.get(i);
    if (section) {
      const z = a.z + (b.z - a.z) * t;
      return {
        x: rightX(section, z),
        z,
        yaw: Math.atan2(
          b.z - a.z,
          (rightX(section, z + 0.5) - rightX(section, z - 0.5)) * (b.z - a.z),
        ),
      };
    }
    const west =
      r[0] === 159554256 &&
      (Math.abs((i > 0 ? a.x : b.x) - 45936.8) < 0.1 ||
        Math.abs((i > 0 ? a.x : b.x) - 45920.2) < 0.1);
    if (lane && west) return sideLane(a, b, yaw, t, Math.sign(i));
    const off = lane
      ? r[0] === sharedWay
        ? Math.sign(i) * patios.lugo.offset
        : (width(r) * (1 - (through && lanes(r) >= 4 ? 3 : 1) / lanes(r))) / 2
      : 0;
    const nose = lane && r[4] && off < 1.2 && this.noses().get(i);
    if (nose) {
      const n = nose.length - 1,
        k = clamp(Math.floor(t * n), 0, n - 1),
        slope = nose[k + 1] - nose[k],
        shift = (noseGap - nose[k] - slope * (t * n - k)) / 2;
      if (shift > off)
        return {
          x: a.x + (b.x - a.x) * t - Math.sin(yaw) * shift,
          z: a.z + (b.z - a.z) * t + Math.cos(yaw) * shift,
          yaw: yaw - Math.atan(((slope / 2) * n) / this.len(i)),
        };
    }
    const p = out ?? { x: 0, z: 0, yaw };
    p.x = a.x + (b.x - a.x) * t - Math.sin(yaw) * off;
    p.z = a.z + (b.z - a.z) * t + Math.cos(yaw) * off;
    p.yaw = yaw;
    if (lane && (r[0] === hortensiaWay || r[0] === acaciaWay))
      return acaciaPose(
        i === 159651 || i === 159652 ? hortensiaPose(p, i) : p,
        i,
      );
    if (lane && (r[0] === boschWay || r[0] === cocoteroWay))
      return cocoteroPose(p, i);
    return lane && r[0] === 159437280 ? mimosaLane(i, t, p) : p;
  }
  near(x: number, z: number, r: number) {
    const ids = new Set<number>();
    for (let a = Math.floor((x - r) / 160); a <= (x + r) / 160; a++)
      for (let b = Math.floor((z - r) / 160); b <= (z + r) / 160; b++)
        for (const i of this.grid.get(a * 512 + b) || []) ids.add(i);
    return ids;
  }
  project(p: Point, i: number) {
    const { a, b } = this.segment(i);
    const t = clamp(
      ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) /
        ((b.x - a.x) ** 2 + (b.z - a.z) ** 2),
      0,
      1,
    );
    return {
      t,
      d: distance(p, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }),
    };
  }
  nearest(p: Point & { yaw?: number }, r = 200, spawn = false, prev = 0) {
    let best = Infinity,
      edge = 0,
      t = 0,
      d = Infinity;
    if (
      !spawn &&
      prev &&
      (this.ramp.byEdge.has(Math.abs(prev)) ||
        this.gc23.byEdge.has(Math.abs(prev)))
    ) {
      const tracked = this.ramp.tracking(p, prev, r);
      if (tracked) return tracked;
    }
    const level = spawn ? undefined : this.gc23.tracking(p, prev);
    const last = prev && !spawn ? this.follow(p, prev) : undefined;
    for (const i of this.near(p.x, p.z, r)) {
      if (level !== undefined) {
        const s = this.gc23.byEdge.get(i);
        if (
          !s
            ? level !== 0
            : level !== (southbound(s) ? 1 : -1) ||
              p.z < firstZ(s) ||
              p.z > lastZ(s)
        )
          continue;
      }
      let h = this.project(p, i);
      // The usable turning circle at the end of the lot is north of
      // the OSM centreline. Track the physical aisle even at short radii.
      const lot =
        !spawn && inAisle(i) && p.yaw !== undefined && h.d < 14
          ? plazaMatch(this, p, i, h.t)
          : undefined;
      if (lot) h = { t: lot.t, d: lot.d };
      if (h.d > r) continue;
      const w = this.way(i);
      if (
        spawn &&
        (w[9] ||
          this.len(i) < 10 ||
          w[8] ||
          Object.keys(w[12]).some((k) => k.includes("conditional")))
      )
        continue;
      // Near a T junction the centre of a driveway can be closer than the
      // lane centre. Heading matters only while tracking an existing drive.
      const misalignment =
        prev && p.yaw !== undefined && !spawn
          ? Math.sin(p.yaw - this.segment(i).yaw) ** 2
          : 0;
      // Near the end of the island the service road joins Hoya at a
      // shallow angle. Keep a tracked through lane until the paths split.
      const joiningSchool =
        w[0] === 158895484 &&
        p.z < 10825 &&
        prev &&
        !spawn &&
        schoolWay(this.way(prev)[0]) &&
        this.way(prev)[0] !== w[0];
      const match =
        lot ??
        (!spawn && h.d < 7
          ? nearFork(p) || nearNorth(p)
            ? (forkMatch(p, i, prev) ?? terraceMatch(this, p, i, prev, h.t))
            : p.x > 46050 && p.x < 46216 && p.z > 10037 && p.z < 10305
              ? (plazaMatch(this, p, i, h.t) ?? reinaMatch(this, p, i, h.t))
              : undefined
          : undefined);
      // The northbound track on Diego lies more than 3 m from the
      // graph axis at the east parking aisle. Keep the perpendicular
      // aisle from stealing a through car. A turn still aligns with it.
      const aisle =
        (w[0] === 1304250006 || i === 56718 || i === 56712) &&
        prev &&
        this.way(prev)[0] === diegoWay;
      // Alférez leaves Diego on a diagonal and Pacuco joins just
      // before it. Project the driven lane as well as the old centreline
      // while following Diego. Turning away releases the through lane.
      const following =
        prev &&
        Math.abs(prev) >= 56601 &&
        Math.abs(prev) <= 56607 &&
        !spawn &&
        p.yaw !== undefined &&
        h.d < 6 &&
        i >= 56602 &&
        i <= 56606 &&
        w[0] === diegoWay &&
        misalignment < 0.18;
      let laneError = Infinity;
      if (following) {
        const ahead = Math.cos(p.yaw! - this.segment(i).yaw) > 0;
        laneError = distance(
          p,
          this.point(ahead ? i : -i, ahead ? h.t : 1 - h.t, true),
        );
      }
      const score =
        (match?.score ??
          Math.min(h.d, laneError) + (aisle ? 4.6 : 2.85) * misalignment) +
        (joiningSchool ? 2.45 : 0) +
        (spawn ? Math.max(0, 20 - this.len(i)) + (w[3] === 8 ? 6 : 0) : 0);
      if (score >= best) continue;
      const total = last ? score + this.leap(p, prev, last, i) : score;
      if (total < best) {
        best = total;
        edge = i;
        d = h.d;
        t = spawn
          ? clamp(h.t, 5 / this.len(i), 1 - 5 / this.len(i))
          : (match?.t ?? h.t);
      }
    }
    return { edge, t, d };
  }
  // A drive only changes level along a street. Another one that passes above
  // or below is not the way ahead, however close it is on the plan. Both
  // heights are taken on the axis of each street.
  private leap(p: Point, prev: number, last: Follow, i: number) {
    const from = Math.abs(prev);
    if (from === i) return 0;
    const old = this.way(prev),
      w = this.way(i),
      ground = !old[8] && !w[8];
    if (ground && last.d > width(old) / 2 + 2) return 0;
    const joined = this.joined(from, i);
    if (ground && joined) return 0;
    // At a fork the same street goes on, unless the car clearly leaves it.
    if (joined) return this.same(from, i) || !this.goesOn(from, i) ? 0 : 1;
    const step = Math.abs(this.follow(p, i).height - last.height);
    if (step > 1.2) return last.d > width(old) / 2 + 1 ? 5 : 25;
    return old[8] === w[8] ? 0 : 5;
  }
  // Close to the end of a street that goes on along a bridge or a tunnel, or
  // the other way round. The next edge cannot wait there.
  changesLevel(p: Point, i: number) {
    const e = Math.abs(i),
      s = this.way(e)[8],
      { a, b } = this.segment(e);
    return [a, b].some(
      (end, k) =>
        distance(p, end) < 6 &&
        this.levels
          ?.around(k ? this.to(e) : this.from(e))
          .some((j) => this.way(j)[8] !== s),
    );
  }
  // Roadway of the tunnel that a point behind the car is still in, once the
  // car itself has left it. Some tunnels are drawn in very short pieces.
  tunnelBehind(p: Point, i: number) {
    let edges = [Math.abs(i)];
    const seen = new Set(edges);
    for (let k = 0; k < 3; k++) {
      const next: number[] = [];
      for (const e of edges)
        for (const v of [this.from(e), this.to(e)])
          for (const j of this.levels?.around(v) ?? []) {
            const n = Math.abs(j);
            if (seen.has(n)) continue;
            seen.add(n);
            next.push(n);
            const r = this.way(n);
            if (r[8] >= 0) continue;
            const { t, d } = this.project(p, n);
            if (t > 0 && t < 1 && d < width(r) / 2)
              return this.roadHeight(p, n);
          }
      edges = next;
    }
    return undefined;
  }
  private same(i: number, j: number) {
    const a = this.way(i),
      b = this.way(j);
    return a[0] === b[0] || (!!a[1] && a[1] === b[1]);
  }
  private goesOn(i: number, j: number) {
    const ends = [this.from(j), this.to(j)];
    return [this.from(i), this.to(i)].some(
      (v) =>
        ends.includes(v) &&
        this.levels?.around(v).some((k) => {
          const e = Math.abs(k);
          return e !== i && e !== j && this.same(i, e);
        }),
    );
  }
  private follow(p: Point, prev: number): Follow {
    const { t, d } = this.project(p, prev);
    return { d, height: this.roadHeight(this.point(prev, t), prev) };
  }
  // Consecutive edges, or with a very short one between them.
  private joined(i: number, j: number) {
    const ends = [this.from(j), this.to(j)];
    for (const v of [this.from(i), this.to(i)]) {
      if (ends.includes(v)) return true;
      for (const k of this.levels?.around(v) ?? [])
        if (this.len(k) < 4 && ends.includes(this.to(k))) return true;
    }
    return false;
  }
  approachHeight = (x: number, z: number, h = this.groundHeight(x, z)) =>
    lotHeight(this, x, z, this.formation?.height(x, z, h) ?? h);
  // The triangles of a mesh ask for each corner several times in a row, so the
  // last answers are kept until the terrain or the streets change.
  height(x: number, z: number): number {
    const { levels } = this,
      revision = this.relief?.revision ?? 0;
    if (!levels) return this.surfaceHeight(x, z);
    if (this.recentOf !== levels || this.recentRevision !== revision) {
      this.recent ??= new Float64Array(3 * recentSize);
      this.recent.fill(NaN);
      this.recentOf = levels;
      this.recentRevision = revision;
    }
    const list = this.recent!,
      k =
        3 *
        ((Math.imul((x * 64) | 0, 73856093) ^
          Math.imul((z * 64) | 0, 19349663)) &
          (recentSize - 1));
    if (list[k] === x && list[k + 1] === z) return list[k + 2];
    let h = this.alignment && levels.surface(x, z);
    if (h === undefined) {
      h = this.surfaceHeight(x, z);
      if (this.alignment || levels.touches(x, z)) h += levels.at(x, z, h);
    }
    if (this.alignment) h = accessSurface(this, x, z, h);
    list[k] = x;
    list[k + 1] = z;
    return (list[k + 2] = h);
  }
  private recent?: Float64Array;
  private recentOf?: Levels;
  private recentRevision = -1;
  // The ground before the corrections of the streets.
  surfaceHeight(x: number, z: number) {
    let h = this.roadSurface(x, z);
    if (
      this.palmas &&
      this.heights &&
      x > 46221 &&
      x < 46267 &&
      z > 10566 &&
      z < 10647
    )
      h = paradaHeight(this, x, z, h);
    if (
      this.palmas &&
      this.heights &&
      x > 46217 &&
      x < 46289 &&
      z > 10512 &&
      z < 10596
    )
      h = miniHeight(this, x, z, h);
    if (this.palmas && this.heights && nearDoble({ x, z }))
      h = dobleHeight(this, x, z, h);
    if (this.palmas && this.heights && nearPilar({ x, z }))
      h = pilarHeight(this, x, z, h);
    if (
      this.palmas &&
      this.heights &&
      x > 45725 &&
      x < 46008 &&
      z > 10260 &&
      z < 10565
    )
      h = profesorHeight(this, x, z, h);
    if (
      this.palmas &&
      this.heights &&
      x > 45740 &&
      x < 45930 &&
      z > 10042 &&
      z < 10254
    )
      h = juanHeight(this, x, z, h);
    if (this.palmas && this.heights && nearGregorio({ x, z }))
      h = gregorioHeight(this, x, z, h);
    if (this.palmas && this.heights && nearOjeda({ x, z }))
      h = ojedaHeight(this, x, z, h);
    if (this.palmas && this.heights && nearMimosa({ x, z }))
      h = mimosaHeight(this, x, z, h);
    if (
      this.palmas &&
      this.heights &&
      x >= 46133 &&
      x <= 46227 &&
      z >= 10688 &&
      z <= 10722
    )
      h = sackHeight(this, x, z, h);
    if (
      this.palmas &&
      this.heights &&
      x > 46208 &&
      x < 46254 &&
      z > 10637 &&
      z < 10740
    )
      return diegoHeight(this, x, z, h);
    if (
      this.palmas &&
      this.heights &&
      x > 45396 &&
      x < 45620 &&
      z > 10970 &&
      z < 11556
    ) {
      const level = paseoHeight(this, x, z, h, this.roadSurface);
      return z > 11412
        ? ringHeight(this, x, z, level, this.roadSurface)
        : level;
    }
    return this.palmas &&
      this.heights &&
      x > 46031 &&
      x < 46075 &&
      z > 10785 &&
      z < 10906
      ? forkHeight(this, x, z, h, this.roadSurface)
      : h;
  }
  private roadSurface(x: number, z: number) {
    const h = this.groundHeight(x, z);
    const base = this.approachHeight(x, z, h);
    const decks =
      x > 46024 && x < 46072 && z > 10712 && z < 10849
        ? riseHeight(this, x, z, base, this.approachHeight)
        : base;
    let surface = decks;
    // Independent centreline crossfalls pull in opposite directions on
    // the skew junction. Keep the MDT across the intersection, blending
    // into the transverse road profiles once the entries separate.
    if (Math.abs(x - alferez.x) < 45 && Math.abs(z - alferez.z) < 45) {
      const d = Math.hypot(x - alferez.x, z - alferez.z);
      if (d < 45) {
        const t = Math.max(0, (d - 22) / 23);
        surface = h + (surface - h) * t * t * (3 - 2 * t);
      }
    }
    if (x > 46032 && x < 46111 && z > 10608 && z < 10898)
      surface = terraceHeight(this, x, z, surface);
    if (x > 46087 && x < 46147 && z > 10681 && z < 10714)
      surface = hillHeight(this, x, z, surface);
    return this.ovalGrade &&
      Math.abs(x - 46405) < 50 &&
      Math.abs(z - 11667) < 65
      ? this.ovalGrade(x, z, surface)
      : surface;
  }
  groundHeight(x: number, z: number) {
    if (!this.heights) return 0;
    const local = this.relief?.height(x, z);
    if (local !== undefined) return this.palmas?.height(x, z, local) ?? local;
    return this.residentHeight(x, z);
  }
  // The resident raster is independent of the currently streamed sectors.
  residentHeight(x: number, z: number) {
    if (!this.heights) return 0;
    const X = clamp(x / 25, 0, 2239.999),
      Z = clamp(z / 25, 0, 2239.999),
      col = Math.floor(X),
      row = Math.floor(Z),
      j = row * 2241 + col,
      u = X - col,
      v = Z - row,
      H = this.heights;
    const coarse =
      ((H[j] * (1 - u) + H[j + 1] * u) * (1 - v) +
        (H[j + 2241] * (1 - u) + H[j + 2242] * u) * v) /
      10;
    return this.palmas?.height(x, z, coarse) ?? coarse;
  }
  choices(i: number) {
    const v = this.to(i),
      res: number[] = [],
      way = this.way(i)[0],
      turns = this.turns.get(v);
    for (
      let j = this.head[v];
      j;
      j = this.next[Math.abs(j) * 2 + Number(j < 0)]
    ) {
      const w = this.way(j);
      if (j === -i || Object.keys(w[12]).some((k) => k.includes("conditional")))
        continue;
      if (
        turns?.some(
          ([a, , b, t]) =>
            a === way &&
            (t.startsWith("only_")
              ? b !== w[0]
              : b === w[0] && !(a === b && t === "no_u_turn")),
        )
      )
        continue;
      res.push(j);
    }
    return res;
  }
  practice(start: number, seed: number, metres: number, difficulty = 1) {
    const rand = rng(seed),
      path = [start],
      seen = new Set(path);
    for (let m = 0; m < metres && path.length < 6000;) {
      const i = path.at(-1)!,
        a = this.segment(i).yaw;
      const ranked = this.choices(i).map((j) => ({
        j,
        cost:
          rand() * difficulty +
          Number(seen.has(j)) * 5 +
          Math.abs(angle(this.segment(j).yaw - a)) * 0.42 +
          Number(this.way(j)[3] === 8) * 2 +
          Number(restricted(this.way(j))) * 8,
      }));
      if (!ranked.length) break;
      const j = ranked.sort((a, b) => a.cost - b.cost)[0].j;
      m += this.len(j);
      path.push(j);
      seen.add(j);
    }
    return path;
  }
  route(start: number, goal: number) {
    const target = this.node(this.from(goal)),
      queue = new Heap(),
      cost = new Map([[start, 0]]),
      prior = new Map<number, number>();
    queue.push(start, 0);
    while (queue.nodes.length) {
      const i = queue.pop();
      if (Math.abs(i) === Math.abs(goal)) {
        const path = [i];
        while (prior.has(path.at(-1)!)) path.push(prior.get(path.at(-1)!)!);
        return path.reverse();
      }
      for (const j of this.choices(i)) {
        const turn = Math.abs(angle(this.segment(j).yaw - this.segment(i).yaw));
        // Prefer a forward loop over a near reversal at the same vertex.
        const costTurn = turn > 2.2 ? 80 + 3600 * (turn - 2.2) : 0;
        const c =
          cost.get(i)! +
          this.len(j) *
            (restricted(this.way(j)) ? 12 : this.way(j)[3] === 8 ? 1.8 : 1) +
          costTurn;
        if (c >= (cost.get(j) ?? Infinity)) continue;
        cost.set(j, c);
        prior.set(j, i);
        queue.push(j, c + distance(this.node(this.to(j)), target));
      }
    }
    return [];
  }
}
class Heap {
  nodes: { i: number; f: number }[] = [];
  push(i: number, f: number) {
    let k = this.nodes.length;
    while (k && this.nodes[(k - 1) >> 1].f > f) {
      this.nodes[k] = this.nodes[(k - 1) >> 1];
      k = (k - 1) >> 1;
    }
    this.nodes[k] = { i, f };
  }
  pop() {
    const a = this.nodes,
      i = a[0].i,
      last = a.pop()!;
    if (a.length) {
      let k = 0;
      while (2 * k + 1 < a.length) {
        let j = 2 * k + 1;
        if (a[j + 1]?.f < a[j].f) j++;
        if (a[j].f >= last.f) break;
        a[k] = a[j];
        k = j;
      }
      a[k] = last;
    }
    return i;
  }
}
