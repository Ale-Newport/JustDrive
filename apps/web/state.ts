import type { StartAttempt } from "../../core/start-lesson.ts";
import type { GearAttempt } from "../../core/gear-lesson.ts";
import type { ClutchAttempt } from "../../core/clutch-lesson.ts";
import type { JunctionAttempt } from "../../core/junction-lesson.ts";
import type { YieldAttempt } from "../../core/yield-lesson.ts";
import type { WindAttempt } from "../../core/wind-lesson.ts";
import type { LightAttempt } from "../../core/light-lesson.ts";
import type { ChangeAttempt } from "../../core/change.ts";
import type { Rider, RainAttempt } from "../../core/cycling.ts";
import type { BusAttempt } from "../../core/bus-lesson.ts";
import type { BrakingAttempt } from "../../core/braking.ts";
import type { RingAttempt } from "../../core/roundabout.ts";
import type { CrossingAttempt, Walker } from "../../core/crossing.ts";
import type { Participant } from "../../core/traffic.ts";
import type { ParkingAttempt } from "../../core/parking.ts";
import type { Input } from "../../core/vehicle.ts";
import type { Bindings } from "../../core/hardware.ts";
import { type Vehicle } from "../../core/vehicle.ts";
import { loadId } from "../../core/payload.ts";
import { type Grade, type EventKind } from "../../core/exam.ts";
import { type Pose } from "../../core/network.ts";
export const weather = ["Despejado", "Nublado", "Lluvia", "Niebla", "Calima"];
export const density = ["Sin tráfico", "Bajo", "Medio", "Alto"];
export const modes = [
  "Conducción libre",
  "Ruta personalizada",
  "Academia",
  "Práctica de examen",
  "Modo instructor",
  "Aprender",
];
export const actions = {
  gas: "KeyW",
  brake: "KeyS",
  left: "KeyA",
  right: "KeyD",
  clutch: "ShiftLeft",
  up: "KeyE",
  down: "KeyQ",
  hand: "Space",
  start: "KeyI",
  camera: "KeyC",
  reverse: "KeyR",
  belt: "KeyB",
  lights: "KeyL",
  leftTurn: "KeyZ",
  rightTurn: "KeyX",
  hazard: "KeyH",
  horn: "KeyF",
  wiper: "KeyV",
  high: "KeyU",
  fog: "KeyG",
};
export const labels = [
  "Acelerar",
  "Frenar",
  "Izquierda",
  "Derecha",
  "Embrague",
  "Subir marcha / D",
  "Bajar marcha",
  "Freno de mano",
  "Contacto",
  "Cámara",
  "Marcha atrás",
  "Cinturón",
  "Luces",
  "Intermitente izq.",
  "Intermitente der.",
  "Emergencia",
  "Bocina",
  "Limpiaparabrisas",
  "Luces largas",
  "Antiniebla",
];
const defaults = {
  profile: "Conductor",
  profiles: ["Conductor"],
  car: 0,
  loadout: 0,
  hour: 12,
  solarDate: "",
  solarRate: 1,
  minute: 0,
  weather: 0,
  water: 0,
  fogRange: 75,
  wind: 0,
  density: 2,
  // Percentages of cars and people. The density is their nearest step.
  vehicles: 60,
  walkers: 60,
  seed: 42,
  minutes: 25,
  difficulty: 1,
  mode: 0,
  lesson: 0,
  assist: false,
  hillAssist: false,
  voice: true,
  sound: true,
  parkingAid: true,
  examCabin: true,
  // Show the faults during the exam, and end it with the first serious one.
  examLive: false,
  examStop: false,
  // How much the teacher explains, and the zone chosen for the lesson.
  detail: 1,
  zone: "",
  // Level of each profile: from zero, learning, or with a licence.
  about: {} as Record<string, number>,
  headMotion: true,
  steadyCamera: false,
  mouse: false,
  light: false,
  fov: 66,
  seat: 0,
  quality: 1,
  adaptiveResolution: true,
  scale: 100,
  keys: { ...actions },
  bindings: {} as Bindings,
  steeringDegrees: 900,
  // Outer mirrors over the picture: none, the right one, or both.
  mirrorHud: 1,
  mirrorL: 11,
  mirrorR: 11,
  mirrorCenter: 0,
  mirrorPitch: -4,
  mirrorPitchR: -4,
  mirrorPitchCenter: -1,
  seatBack: 0,
  dead: 0.08,
  invert: false,
  steer: 0,
  throttle: 7,
  brake: 6,
  clutch: 4,
  favorites: [] as { edge: number; t: number }[],
  last: null as { edge: number; t: number } | null,
  edited: [] as {
    id: number;
    note: string;
    source: string;
    date: string;
    status: string;
  }[],
};
export type Settings = typeof defaults & { courseTraffic?: boolean };
const stored = JSON.parse(localStorage.getItem("jd-options") || "{}");
const amount = [0, 30, 60, 100][stored.density as number] ?? 60;
export const settings: Settings = {
  ...defaults,
  vehicles: amount,
  walkers: amount,
  ...stored,
  loadout: loadId(stored.loadout),
  mirrorPitchR:
    stored.mirrorPitchR ?? stored.mirrorPitch ?? defaults.mirrorPitchR,
};
export function save() {
  localStorage.setItem("jd-options", JSON.stringify(settings));
}
export type Frame = {
  signalOffset?: number;
  districtHour?: number;
  landingDelay?: import("../../core/landing-watch.ts").LandingDelay;
  landingSteps?: import("../../core/landing-watch.ts").LandingSteps;
  crowdLevel?: number;
  time: number;
  car: Vehicle;
  actors: Participant[];
  walker?: Walker;
  junctionWalker?: Walker;
  riders?: Rider[];
  arenaWalker?: Walker;
  avenueWalkers?: Walker[];
  controls?: {
    input: Input;
    edge: number;
    turn: number;
    lights: boolean;
    high: boolean;
    fog: boolean;
    wiper: boolean;
    belt: boolean;
  };
};
export type Incident = {
  time: number;
  kind: EventKind;
  grade: Grade;
  edge: number;
  note: string;
  frames: Frame[];
};
export type Report = {
  wheel?: { seconds: number; angle: number; torque: number };
  fitting?: import("../../core/fitting.ts").FitResult;
  rain?: RainAttempt;
  bends?: import("../../core/bend-lesson.ts").BendAttempt;
  motorway?: import("../../core/motorway.ts").MotorwayAttempt;
  tunnel?: import("../../core/tunnel-lesson.ts").TunnelAttempt;
  merge?: import("../../core/merge.ts").MergeAttempt;
  switches?: import("../../core/controls-lesson.ts").ControlsAttempt;
  preparation?: import("../../core/preparation.ts").PreparationAttempt;
  reverseBay?: import("../../core/reverse-bay.ts").BayAttempt;
  gears?: GearAttempt;
  startup?: StartAttempt;
  bite?: ClutchAttempt;
  steering?: WindAttempt;
  parking?: ParkingAttempt;
  transit?: BusAttempt;
  braking?: BrakingAttempt;
  ring?: RingAttempt;
  yield?: YieldAttempt;
  junction?: JunctionAttempt;
  change?: ChangeAttempt;
  rehearsal?: import("../../core/rehearsal.ts").Rehearsal["attempt"];
  overtake?: import("../../core/overtake.ts").OvertakeAttempt;
  signals?: LightAttempt;
  crossing?: CrossingAttempt;
  hill?: { grade: number; progress: number; rollback: number; done: boolean };
  time: number;
  id: number;
  config: Settings;
  start: { edge: number; t: number };
  route: number[];
  exam?: { over: boolean; missed: number; check: string };
  lesson?: { zone: string; met: [string, number][] };
  events: Incident[];
  distance: number;
  vmax: number;
  electrics?: { peak: number; wh: number; charge: number };
  water?: { depth: number; share: number; drag: number };
  brakes: number;
  hillHolds?: { uses: number; steps: number };
  shifts: number;
  accels: number;
  track: Pose[];
  street: string;
  version: string;
};
export async function history(value?: Report): Promise<Report[]> {
  return new Promise((ok, fail) => {
    const req = indexedDB.open("JustDrive", 1);
    req.onerror = () => fail(req.error);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("history", { keyPath: "id" });
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("history", value ? "readwrite" : "readonly"),
        store = tx.objectStore("history");
      if (value) store.put(value);
      const all = store.getAll();
      tx.oncomplete = () => {
        db.close();
        ok(
          (all.result as Report[])
            .filter((r) => r.config.profile === settings.profile)
            .reverse(),
        );
      };
      tx.onabort = () => fail(tx.error);
    };
  });
}
export const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const esc = (text: unknown) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const clock = (secs: number) =>
  [Math.floor(secs / 60), Math.floor(secs % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
let timer = 0;
export function toast(message: string) {
  $("toast").hidden = false;
  $("toast").textContent = message;
  clearTimeout(timer);
  timer = window.setTimeout(() => ($("toast").hidden = true), 3300);
}
