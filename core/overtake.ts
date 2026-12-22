import {
  frame,
  lane,
  station,
  easing,
  west,
  east,
  cz,
  origin,
  length,
} from "./fondos.ts";
import {
  bodyCenter,
  trafficModel,
  hullDistance,
  type Extent,
} from "./contact.ts";
import { angle, distance, type Network, type Pose } from "./network.ts";
import { cars, vehicle, step, type Vehicle, type Input } from "./vehicle.ts";
import { control, pedals, runTrafficCar, trafficBody } from "./road-driver.ts";

// A fictional closed training course. The public street has angled
// parking and a zebra here. Never use this target path on its normal mesh.
export const overtakeSuccess = "Adelantamiento completado";
export type OvertakeAttempt = {
  error: string;
  done: boolean;
  settled: number;
  maximum: number;
  lateral: number;
  exitGap?: number;
  returnGap?: number;
  left?: number;
  right?: number;
  clearance?: number;
  differential?: number;
};
type Phase =
  "follow" | "out" | "left" | "alongside" | "ahead" | "in" | "settle";
const start = 14;
export function courseLine(t: number, pass: boolean) {
  const k = pass ? easing((t - 47) / 44) - easing((t - 183) / 44) : 0;
  return station(t, lane(t, 1) - (k * (west + east)) / 2);
}
// Invert z on the varying lateral target used by the steering controller.
function goal(z: number, pass: boolean) {
  let t = (z - origin.z) / cz;
  for (let j = 0; j < 4; j++) t += (z - courseLine(t, pass).z) / cz;
  return courseLine(t, pass);
}
export function envelope(p: Pose, spec: Extent) {
  const { u, q } = frame(p);
  const yaw = angle(p.yaw - station(u, 0).yaw);
  const sin = Math.abs(Math.sin(yaw)),
    cos = Math.abs(Math.cos(yaw));
  const du = (cos * spec.length + sin * spec.width) * 0.5;
  const dq = (sin * spec.length + cos * spec.width) * 0.5;
  return { u, q, yaw, front: u + du, back: u - du, lo: q - dq, hi: q + dq };
}

export class OvertakeLesson {
  readonly attempt: OvertakeAttempt = {
    error: "",
    done: false,
    settled: 0,
    maximum: 0,
    lateral: 0,
  };
  readonly actors;
  readonly other = vehicle(trafficModel(0), courseLine(72, false));
  private u = pedals();
  private time = 0;
  private started = false;
  private elapsed = 0;
  private last = courseLine(start, false);
  private signal = 0;
  private turn = 0;
  private clear = false;
  private front = 0;
  private rear = 0;
  private offset = 0;
  private cancelled = false;
  phase: Phase = "follow";
  constructor(
    private net: Network,
    edge: number,
  ) {
    if (!net.twoLaneCourse)
      throw Error("El adelantamiento requiere el circuito cerrado");
    this.other.gear = 1;
    this.actors = [trafficBody(this.other, { edge, t: 72 / length })];
  }
  move(c: Vehicle, wet = false, water = 0, wind = 0, seed = 0) {
    this.time += step;
    const r = this.other,
      a = this.actors[0];
    if (!a || (!this.started && c.v < 0.72)) return;
    this.started = true;
    const p = envelope(bodyCenter(c, cars[c.index]), cars[c.index]);
    const b = envelope(a, cars[r.index]);
    // The lead car slows, then resumes. If the pupil cuts in, brake for
    // the actual rear corner, even after the lesson has logged a fault.
    const gap = p.back - b.front,
      closing = r.v - c.v;
    const hazard =
      p.hi > b.lo - 0.12 &&
      p.front > b.front &&
      gap < 4 + 1.6 * r.v + Math.max(0, closing) * 1.24;
    const target =
      3.92 - 1.42 * easing((b.u - 90) / 9) + 1.2 * easing((b.u - 125) / 14);
    control(r, this.u, target, (z) => goal(z, false), hazard || b.u > 252);
    runTrafficCar(this.net, r, this.u, a, this.time, wet, water, wind, seed);
    a.t = frame(r).u / length;
  }
  check(c: Vehicle, turn: number, contact = false) {
    const a = this.attempt;
    if (a.error || a.done) return;
    const s = cars[c.index],
      centre = bodyCenter(c, s),
      p = envelope(centre, s);
    const actor = this.actors[0],
      spec = cars[this.other.index],
      b = envelope(actor, spec);
    const v = c.v * 3.6;
    a.maximum = Math.max(a.maximum, v);
    a.lateral = Math.max(a.lateral, Math.abs(c.ay));
    this.front = b.back - p.front;
    this.rear = p.back - b.front;
    const before = this.front >= Math.max(9, 1.45 * c.v);
    this.clear = this.rear >= Math.max(14, 2.2 * actor.v);
    this.signal =
      turn === this.turn && Math.abs(turn) === 1 ? this.signal + step : 0;
    this.turn = turn;
    this.offset =
      p.q -
      lane(p.u, this.phase === "settle" || this.phase === "follow" ? 1 : -1);
    const left = p.hi <= -0.075,
      right = p.lo >= 0.075;
    if (contact) a.error = "Contacto durante el adelantamiento";
    else if (distance(this.last, c) > 0.38)
      a.error = "Recorre el circuito sin saltos";
    else if (v > 35) a.error = "Reduce antes de superar los 35 km/h";
    else if (v < -0.96) a.error = "Evita retroceder en el circuito";
    else if (
      p.lo < -west ||
      p.hi > east ||
      Math.abs(p.yaw) > 0.58 ||
      p.back < 1
    )
      a.error = "Mantén el coche dentro de los dos carriles";
    else if (p.front > 265 || (b.front > 245 && this.phase === "follow"))
      a.error = "Sin espacio para terminar · Repite con más margen";
    this.last = { x: c.x, z: c.z, yaw: c.yaw };
    if (a.error) return;
    const gap = hullDistance(centre, s, actor, spec);
    if (gap < 8) a.clearance = Math.min(a.clearance ?? Infinity, gap);
    if (gap < 0.82) {
      a.error = "Deja más separación lateral con el turismo";
      return;
    }
    if (this.phase === "follow" && !right) {
      a.left = this.signal;
      a.exitGap = this.front;
      if (turn !== -1 || this.signal < 0.8)
        a.error = "Faltó anticipar el intermitente izquierdo";
      else if (!before)
        a.error = "Inicia el cambio con más distancia por delante";
      else this.phase = "out";
    }
    if (this.phase === "out") {
      if (left) this.phase = "left";
      else if (turn !== -1)
        a.error = "Mantén el intermitente izquierdo hasta despejar la línea";
      else if (!before)
        a.error = "Te acercaste demasiado antes de cambiar de carril";
    }
    if (a.error) return;
    if (
      this.phase === "left" ||
      this.phase === "alongside" ||
      this.phase === "ahead"
    ) {
      if (turn === 0) this.cancelled = true;
      if (this.phase === "left" && this.front <= 0) {
        this.phase = "alongside";
        a.differential = (c.v - actor.v) * 3.6;
        if (!this.cancelled || turn !== 0)
          a.error = "Cancela el intermitente antes de pasar al turismo";
      }
      if (this.phase === "alongside" && this.rear > 0) this.phase = "ahead";
      if (!left && !a.error) {
        a.right = this.signal;
        a.returnGap = this.rear;
        if (this.phase !== "ahead" || !this.clear)
          a.error = "Espera a dejar 14 m libres antes de volver";
        else if (turn !== 1 || this.signal < 0.8)
          a.error = "Faltó anticipar el intermitente derecho";
        else this.phase = "in";
      }
    }
    if (a.error) return;
    if (this.phase === "in") {
      if (!this.clear) a.error = "Mantén la distancia al regresar";
      else if (right) this.phase = "settle";
      else if (turn !== 1)
        a.error = "Mantén el intermitente derecho hasta despejar la línea";
    }
    if (this.phase === "settle") {
      if (!right || !this.clear)
        a.error = "Conserva el carril derecho y la separación";
      else if (
        Math.abs(p.q - east * 0.5) < 0.44 &&
        Math.abs(p.yaw) < 0.06 &&
        turn === 0 &&
        c.v > 1
      ) {
        a.settled += step;
        if (a.settled >= 1.2) a.done = true;
      } else a.settled = 0;
    }
  }
  prompt(c: Vehicle) {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return overtakeSuccess;
    const signal = (sign: number) =>
      this.turn !== sign
        ? "Señaliza a la " + (sign < 0 ? "izquierda" : "derecha")
        : this.signal < 0.8
          ? "Comprueba el ángulo muerto"
          : sign < 0
            ? "Pasa a la izquierda"
            : "Vuelve a la derecha";
    const center =
      Math.abs(this.offset) < 0.2
        ? "Centrado"
        : (this.offset > 0 ? "Derecha " : "Izquierda ") +
          Math.round(Math.abs(this.offset) * 100) +
          " cm";
    switch (this.phase) {
      case "follow":
        return (
          (frame(c).u < 25
            ? "Acelera hasta 28 km/h"
            : "Espejo izquierdo · " + signal(-1)) + " · Máx. 35"
        );
      case "out":
        return "Despeja la línea · Mantén la señal izquierda";
      case "left":
        return this.turn
          ? "Cancela la señal izquierda"
          : "Mantén la izquierda · " + center;
      case "alongside":
        return "En paralelo · " + center;
      case "ahead":
        return (
          (this.clear
            ? "Espejo derecho · " + signal(1)
            : "Sigue por la izquierda") +
          " · " +
          Math.floor(this.rear) +
          " m libres"
        );
      case "in":
        return "Despeja la línea · Mantén la señal derecha";
      case "settle":
        return this.turn
          ? "Cancela la señal derecha"
          : "Estabiliza el coche · " + center;
    }
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt,
      d = frame(c).u;
    const stopped = !!a.error || a.done;
    if (stopped) this.elapsed += step;
    control(c, u, 7.66, (z) => goal(z, true), t < 0.77 || stopped);
    const turn = stopped
      ? 0
      : d > 29 && d < 90
        ? -1
        : d > 169 && d < 229
          ? 1
          : 0;
    return { turn, end: this.elapsed > 2 };
  }
}
