import { ahead, pathAhead, type Cue } from "./ahead.ts";
import type { EventKind } from "./exam.ts";
import {
  angle,
  distance,
  nameOf,
  rng,
  width,
  type Network,
  type Point,
} from "./network.ts";
import { applies } from "./traffic.ts";
import type { Fault, Sample } from "./watch.ts";

export type Phase = "checks" | "alone" | "guided" | "stop" | "over";
export const phases: Record<Phase, string> = {
  checks: "Comprobaciones previas",
  alone: "Conducción autónoma",
  guided: "Conducción dirigida",
  stop: "Parada",
  over: "Prueba terminada",
};
export type Control = "lights" | "high" | "horn" | "wiper" | "hazard" | "fog";
export type Check = {
  ask: string;
  // Either a control to operate or three answers, with the right one first.
  control?: Control;
  answers?: [string, string, string];
};
// The examiner asks for one of the checks of the first section, at random.
export const checks: Check[] = [
  { ask: "Encienda las luces de cruce, por favor.", control: "lights" },
  { ask: "Encienda las luces largas, por favor.", control: "high" },
  { ask: "Haga sonar la señal acústica un momento.", control: "horn" },
  { ask: "Accione el limpiaparabrisas.", control: "wiper" },
  { ask: "Conecte las luces de emergencia.", control: "hazard" },
  { ask: "Encienda la luz antiniebla.", control: "fog" },
  {
    ask: "¿Cómo se comprueba la presión de los neumáticos?",
    answers: [
      "En frío, con un manómetro y los valores del fabricante",
      "En caliente, después de un viaje largo",
      "Solo mirando si la rueda parece baja",
    ],
  },
  {
    ask: "¿Cuál es la profundidad mínima legal del dibujo de los neumáticos?",
    answers: ["1,6 milímetros", "0,8 milímetros", "3,5 milímetros"],
  },
  {
    ask: "¿Cómo se comprueba el nivel de aceite?",
    answers: [
      "Con el coche en llano y el motor parado, entre el mínimo y el máximo",
      "Con el motor en marcha y acelerado",
      "Abriendo el depósito del refrigerante",
    ],
  },
  {
    ask: "¿Qué hay que hacer antes de abrir el depósito del refrigerante?",
    answers: [
      "Esperar a que el motor se enfríe",
      "Acelerar para que circule",
      "Vaciar el lavaparabrisas",
    ],
  },
  {
    ask: "Si el coche se queda inmovilizado en la calzada, ¿con qué lo señaliza?",
    answers: [
      "Con la baliza V-16 y las luces de emergencia",
      "Solo con las luces de posición",
      "Con el claxon a intervalos",
    ],
  },
  {
    ask: "¿Dónde conviene llevar el chaleco reflectante?",
    answers: [
      "En el habitáculo, a mano para ponérselo antes de bajar",
      "En el maletero, debajo del equipaje",
      "En casa, si el viaje es corto",
    ],
  },
];
const ordinals = [
  "",
  "primera",
  "segunda",
  "tercera",
  "cuarta",
  "quinta",
  "sexta",
];
const clean = (net: Network, i: number) => {
  const name = nameOf(net.way(i));
  return /sin nombre/i.test(name) ? "" : name;
};
// The words of the examiner for a place of the route, or nothing.
export function order(net: Network, cue: Cue, next: number) {
  const name = clean(net, next);
  if (cue.kind === "turn")
    return "gire a la " + (cue.side === 1 ? "derecha" : "izquierda");
  if (cue.kind === "ring")
    return cue.value && ordinals[cue.value]
      ? "en la glorieta, tome la " + ordinals[cue.value] + " salida"
      : "en la glorieta, siga las indicaciones";
  if (cue.kind === "exit")
    return "tome la salida" + (name ? " hacia " + name : "");
  if (cue.kind === "merge")
    return "incorpórese a la " + (name || "vía principal");
}
const upper = (text: string) => text[0].toUpperCase() + text.slice(1);

// What a route has to offer for an exam: as many different cases as possible.
export function variety(net: Network, route: readonly number[]) {
  const seen = {
    stop: 0,
    yield: 0,
    lights: 0,
    zebra: 0,
    ring: 0,
    turn: 0,
    fast: 0,
    road: 0,
    repeat: 0,
  };
  const used = new Set<number>();
  for (const [k, i] of route.entries()) {
    const c = applies(net, i)?.[2],
      r = net.way(i),
      j = route[k + 1];
    if (c === "stop") seen.stop++;
    else if (c === "give_way") seen.yield++;
    else if (c === "traffic_signals") seen.lights++;
    else if (c === "crossing") seen.zebra++;
    if (r[3] <= 1) seen.fast += net.len(i);
    else if (r[3] <= 4 && r[7] > 50) seen.road += net.len(i);
    if (used.has(Math.abs(i))) seen.repeat += net.len(i);
    used.add(Math.abs(i));
    if (!j) break;
    if (!r[9] && net.way(j)[9]) seen.ring++;
    if (
      !r[9] &&
      !net.way(j)[9] &&
      net.choices(i).length > 1 &&
      Math.abs(angle(net.segment(j).yaw - net.segment(i).yaw)) > 0.5
    )
      seen.turn++;
  }
  const some = (n: number, enough: number) => Math.min(1, n / enough);
  return (
    some(seen.stop, 3) +
    some(seen.yield, 3) +
    some(seen.lights, 4) +
    some(seen.zebra, 8) +
    1.5 * some(seen.ring, 3) +
    some(seen.turn, 8) +
    1.5 * some(seen.fast, 2500) +
    some(seen.road, 1500) -
    2 * some(seen.repeat, 6000)
  );
}
export function examRoute(
  net: Network,
  start: number,
  seed: number,
  metres: number,
  difficulty: number,
) {
  let best: number[] = [],
    score = -Infinity;
  for (let n = 0; n < 24; n++) {
    const route = net.practice(start, seed + n * 7919, metres, difficulty),
      length = route.reduce((s, i) => s + net.len(i), 0),
      value = variety(net, route) - 6 * Math.max(0, 1 - length / metres);
    if (value > score) {
      score = value;
      best = route;
    }
  }
  return best;
}

export type Line = { text: string; voice: boolean };
export class Examiner {
  phase: Phase = "checks";
  readonly check: Check;
  // The three answers in the order of the screen.
  readonly answers: string[] = [];
  text = "";
  goal?: { x: number; z: number; name: string; edge: number };
  missed = 0;
  // The driver has left the route. Whoever plans a new one empties it.
  lost = false;
  // Since when the car has been still at the end.
  private still?: number;
  private spoken = new Map<string, number>();
  private asked?: number;
  private answered = false;
  private began = 0;
  private signalled = -99;
  private place?: { fault?: EventKind; far: boolean };
  private lines: Line[] = [];
  private net: Network;
  private seconds: number;
  private lastTurn = -99;
  constructor(
    net: Network,
    seconds: number,
    seed: number,
    route: readonly number[],
  ) {
    this.net = net;
    this.seconds = seconds;
    const random = rng(seed + 17);
    this.check = checks[Math.floor(random() * checks.length)];
    if (this.check.answers)
      this.answers = [...this.check.answers].sort(() => random() - 0.5);
    this.aim(route);
  }
  // The place where the driver has to go on their own, near a third of the way.
  // A route may come back to where it began: the place has to be far enough to
  // need finding, or the farthest one there is.
  private aim(route: readonly number[]) {
    const net = this.net,
      reach = Math.min(600, this.seconds * 0.38) * 8;
    if (!route.length) return;
    const from = net.node(net.from(route[0]));
    let s = 0,
      far = 300;
    for (const i of route) {
      s += net.len(i);
      if (s < reach || net.way(i)[9] || net.way(i)[3] < 2) continue;
      const p = net.node(net.to(i)),
        d = distance(from, p);
      if (d <= far) continue;
      const name = this.placeName(p) || clean(net, i);
      if (!name) continue;
      this.goal = { ...p, edge: i, name };
      far = d;
      if (d >= 700) return;
    }
  }
  private placeName(p: Point) {
    let name = "",
      best = 700;
    for (const [n, x, z, kind] of this.net.data.places) {
      if (
        !["town", "village", "suburb", "neighbourhood", "hamlet"].includes(kind)
      )
        continue;
      const d = distance(p, { x: x / 10, z: z / 10 });
      if (d < best) {
        best = d;
        name = n;
      }
    }
    return name;
  }
  private tell(text: string, t: number, key = text, pause = 9999) {
    if (t - (this.spoken.get(key) ?? -99999) < pause) return;
    this.spoken.set(key, t);
    this.text = text;
    this.lines.push({ text, voice: true });
  }
  private to(phase: Phase, t: number) {
    this.phase = phase;
    this.began = t;
  }
  // The student operates a control or chooses one of the answers.
  operate(control: Control) {
    if (this.phase === "checks" && this.check.control === control)
      this.answered = true;
  }
  answer(n: number): boolean | undefined {
    if (this.phase !== "checks" || !this.check.answers || this.answered) return;
    this.answered = true;
    this.wrong = this.answers[n] !== this.check.answers[0];
    return !this.wrong;
  }
  private wrong = false;
  // Metres and heading to the place of the autonomous drive.
  bearing(s: Sample) {
    if (!this.goal) return;
    return {
      metres: distance(this.goal, s.car),
      turn: angle(
        Math.atan2(this.goal.z - s.car.z, this.goal.x - s.car.x) - s.car.yaw,
      ),
    };
  }
  tick(
    s: Sample,
    route: readonly number[],
    index: number,
    engine: boolean,
  ): { lines: Line[]; faults: Fault[] } {
    const faults: Fault[] = [],
      net = this.net;
    this.lines = [];
    if (s.turn === 1) this.signalled = s.t;
    if (this.phase === "checks") {
      if (this.asked === undefined) {
        this.asked = s.t;
        this.tell(
          "Buenos días. Póngase el cinturón y ajuste asiento y espejos. Antes de salir, una comprobación. " +
            this.check.ask,
          s.t,
        );
      }
      const late = s.t - this.asked > 45 || s.v > 2;
      if (this.answered || late) {
        if (late || this.wrong)
          faults.push({ kind: "checks", note: this.check.ask });
        this.text = "";
        this.to(this.goal ? "alone" : "guided", s.t);
        this.tell(
          (late || this.wrong ? "De acuerdo. " : "Correcto. ") +
            (this.goal
              ? "Cuando esté listo, inicie la marcha. Conduzca de forma autónoma hacia " +
                this.goal.name +
                ". Elija usted el camino y siga la señalización."
              : "Cuando esté listo, inicie la marcha."),
          s.t,
        );
      }
      return { lines: this.lines, faults };
    }
    if (this.phase === "alone") {
      const b = this.bearing(s);
      if (
        !b ||
        b.metres < 90 ||
        s.t - this.began > Math.min(600, this.seconds * 0.42)
      ) {
        this.to("guided", s.t);
        this.lost = true;
        this.tell(
          "Bien. A partir de ahora le indicaré yo el recorrido. Si no digo nada, siga de frente.",
          s.t,
        );
      }
    } else if (this.phase === "guided") this.guide(s, route, index, faults);
    if (this.phase !== "stop" && this.phase !== "over" && s.t > this.seconds) {
      this.to("stop", s.t);
      this.tell(
        "Cuando pueda, detenga el vehículo a la derecha, en un lugar adecuado, y ponga el freno de mano.",
        s.t,
      );
    }
    if (this.phase === "stop") this.finish(s, engine, faults, net);
    return { lines: this.lines, faults };
  }
  private guide(
    s: Sample,
    route: readonly number[],
    index: number,
    faults: Fault[],
  ) {
    const net = this.net;
    if (this.lost) return;
    const on = route.slice(index, index + 30).includes(s.edge);
    if (!on) {
      if (route.length) {
        // Only what the examiner had announced counts as not listening.
        if (s.t - this.lastTurn < 25) {
          this.missed++;
          this.tell(
            "No ha seguido mi indicación. Continúe, le doy otro recorrido.",
            s.t,
            "missed",
            10,
          );
          if (this.missed >= 3) faults.push({ kind: "orders", note: "" });
        }
      }
      this.lost = true;
      return;
    }
    const { path, guided } = pathAhead(net, s.edge, route, index, 420);
    if (!guided) return;
    const cue = ahead(net, path, s.at, 420).find((c) =>
      ["turn", "ring", "exit", "merge"].includes(c.kind),
    );
    if (!cue) return;
    const next = path[path.indexOf(cue.edge) + 1],
      text = next && order(net, cue, next);
    if (!text) return;
    const early = Math.max(110, s.v * 11),
      late = Math.max(38, s.v * 4.2);
    if (cue.d < late) {
      this.lastTurn = s.t;
      this.tell(upper(text) + ".", s.t, cue.node + "b", 60);
    } else if (cue.d < early) {
      this.lastTurn = s.t;
      this.tell(
        cue.kind === "turn"
          ? "En la próxima intersección, " + text + "."
          : cue.kind === "exit"
            ? "Prepárese: " + text + "."
            : upper(text) + ".",
        s.t,
        cue.node + "a",
        60,
      );
    }
  }
  private finish(s: Sample, engine: boolean, faults: Fault[], net: Network) {
    const waited = s.t - this.began;
    if (Math.abs(s.v) > 0.15) {
      this.still = undefined;
      this.place = undefined;
      if (waited > 240) this.over(s.t);
      return;
    }
    this.still ??= s.t;
    // Waiting for a light or in a queue is not the stop that was asked for.
    const queue = s.others.some((o) => {
      const d = distance(o, s.car);
      return d < 12 && Math.abs(angle(o.yaw - s.car.yaw)) < 0.5;
    });
    const held = s.t - this.still;
    if (!s.hand && engine && (s.signal || queue || held < 9)) return;
    if (!this.place) {
      const r = net.way(s.edge),
        l = net.len(s.edge),
        axis = net.point(s.edge, s.at),
        q =
          (s.car.z - axis.z) * Math.cos(axis.yaw) -
          (s.car.x - axis.x) * Math.sin(axis.yaw);
      // To the middle of the junctions and crossings at both ends.
      const near = [
        [l * (1 - s.at), s.edge],
        [l * s.at, -s.edge],
      ].some(
        ([d, i]) =>
          d < 7 &&
          (net.controls.has(net.to(i)) ||
            (net.choices(i).length > 1 && r[3] !== 8)),
      );
      const forbidden = near || r[8] < 0 || r[3] <= 1 || !!r[9];
      this.place = {
        fault: forbidden ? (queue ? "parkPlaceBlock" : "parkPlace") : undefined,
        far: q < width(r) / 2 - 3.4,
      };
      if (this.place.fault) faults.push({ kind: this.place.fault, note: "" });
      else if (this.place.far) faults.push({ kind: "parkFar", note: "" });
      if (s.t - this.signalled > 14)
        faults.push({ kind: "parkSignal", note: "" });
    }
    if (!s.hand && held < 16) return;
    if (!s.hand) faults.push({ kind: "parkBrake", note: "" });
    this.over(s.t);
  }
  private over(t: number) {
    this.to("over", t);
    this.tell("Pare el motor. La prueba ha terminado.", t);
  }
}
