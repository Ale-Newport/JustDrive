import { frame, lane, station, easing, west, east } from "./fondos.ts";
import { bodyCenter, trafficModel } from "./contact.ts";
import { offset } from "./parking.ts";
import { angle, clamp, distance } from "./network.ts";
import { cars, step, type Vehicle, type Input } from "./vehicle.ts";

function actor(edge: number, at: number, stop: boolean) {
  return {
    ...station(at, lane(at, stop ? 1 : -1)),
    edge,
    t: 0,
    next: 0,
    indicator: stop ? 2 : 0,
    braking: stop,
    v: 0,
    wait: 0,
    target: 1,
    done: false,
  };
}
export type ChangeAttempt = {
  entered: boolean;
  settled: number;
  done: boolean;
  error: string;
  gap?: number;
  lead?: number;
  speed?: number;
};
export class ChangeLesson {
  attempt: ChangeAttempt = {
    entered: false,
    settled: 0,
    done: false,
    error: "",
  };
  actors;
  private started = false;
  private position = -26;
  private indicating = 0;
  private startU?: number;
  private ready = false;
  private seen = false;
  constructor(edge: number) {
    this.actors = [actor(edge, this.position, false), actor(edge, 188, true)];
  }
  move(c: Vehicle) {
    const a = this.actors[0];
    this.started ||= frame(c).u > 15.5;
    if (!this.started) return;
    a.v = Math.min(
      10.65,
      Math.max(0, Math.sqrt(Math.max(0, 6 * (311 - this.position)))),
    );
    a.braking = a.v < 10.64;
    this.position += a.v * step;
    Object.assign(a, station(this.position, lane(this.position, -1)));
  }
  check(c: Vehicle, turn: number, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const s = cars[c.index],
      p = frame(bodyCenter(c, s));
    const heading = angle(c.yaw - station(p.u, 0).yaw);
    const cos = Math.abs(Math.cos(heading)),
      sin = Math.abs(Math.sin(heading));
    const span = (cos * s.width + sin * s.length) * 0.5;
    const nose = p.u + (cos * s.length + sin * s.width) * 0.5;
    const other = this.actors[0];
    const gap = this.position - cars[trafficModel(0)].length * 0.5 - nose;
    this.seen ||= gap > 0;
    this.ready = gap >= 12 + Math.max(0, c.v - other.v) * 2;
    this.indicating = turn === -1 ? this.indicating + step : 0;
    if (contact) a.error = "Contacto durante el cambio";
    else if (
      p.u < 1 ||
      nose > 180 ||
      p.q + span > east + 0.12 ||
      p.q - span < -west - 0.12 ||
      Math.abs(heading) > 0.72
    )
      a.error = "Fuera de la zona de práctica";
    else if (!a.entered && p.q - span < 0) {
      a.gap = gap;
      a.speed = c.v * 3.6;
      a.lead = this.indicating;
      if (!this.ready) a.error = "Carril ocupado o separación insuficiente";
      else if (this.indicating < 0.8)
        a.error = "Faltó anticipar el intermitente izquierdo";
      else a.entered = true;
    }
    if (a.entered && !a.error) {
      const complete = p.q + span <= 0;
      if (!this.ready) a.error = "Separación insuficiente durante el cambio";
      else if (!complete && turn !== -1)
        a.error = "Intermitente cancelado antes de terminar el cambio";
      else if (
        complete &&
        Math.abs(p.q + west * 0.5) < 0.48 &&
        Math.abs(heading) < 0.075 &&
        c.v > 1
      ) {
        a.settled += step;
        if (a.settled >= 1 && turn === 0) a.done = true;
      } else a.settled = 0;
    }
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error + " · Repite la práctica";
    if (a.done) return "Cambio de carril completado";
    if (!this.started) return "Arranca y mantén unos 24 km/h";
    if (!this.seen)
      return "Observa el espejo izquierdo · Deja pasar al turismo";
    if (!this.ready) return "Espera a que haya espacio por la izquierda";
    if (!a.entered) {
      if (!this.indicating)
        return "Señaliza a la izquierda · Comprueba el ángulo muerto";
      if (this.indicating < 0.8) return "Comprueba el ángulo muerto";
      return "Cambia al carril izquierdo con suavidad";
    }
    if (a.settled >= 1) return "Cancela el intermitente";
    return "Endereza y mantén el carril izquierdo";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt,
      s = cars[c.index];
    const rear = offset(c, -s.base * s.staticFront, 0);
    const d = frame(rear).u;
    if (this.ready && this.indicating > 1.3) this.startU ??= d;
    const k =
      this.startU === undefined ? 0 : easing((d + 4.4 - this.startU) / 32);
    const aim = station(d + 4.4, east * 0.5 - k * (west + east) * 0.5);
    const err = angle(Math.atan2(aim.z - rear.z, aim.x - rear.x) - c.yaw);
    const steer =
      (Math.atan2(2 * s.base * Math.sin(err), distance(aim, rear)) *
        (1 + 0.012 * c.v * c.v)) /
      s.steer;
    u.steer += clamp(clamp(steer, -1, 1) - u.steer, -step * 2.6, step * 2.6);
    const stop = t < 1.12 || a.done || !!a.error;
    const accel = clamp((6.65 - c.v) * 1.8, -2.5, 2.4);
    u.gas += clamp(
      (stop ? 0 : clamp(0.12 + 0.23 * accel, 0, 0.7)) - u.gas,
      -step * 3,
      step * 1.35,
    );
    u.brake += clamp(
      (stop ? 0.41 : clamp((-accel - 0.44) / 9.6, 0, 0.45)) - u.brake,
      -step * 2.7,
      step * 1.9,
    );
    u.hand = t < 1.12;
    return this.ready && a.settled < 1.35 && !stop ? -1 : 0;
  }
}
