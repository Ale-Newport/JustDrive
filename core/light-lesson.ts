import {
  central,
  frame,
  at,
  lightTime,
  progress,
  stopEdge,
  crossingLimits,
  type Site,
} from "./lights.ts";
import { bodyCenter } from "./contact.ts";
import { offset } from "./parking.ts";
import { angle, clamp, distance, type Network } from "./network.ts";
import { cars, step, type Vehicle, type Input } from "./vehicle.ts";

export const signalOffset = 39.4;
export type LightAttempt = {
  night?: { dippedSeconds: number; engaged: boolean };
  waiting: number;
  speed: number;
  stop?: number;
  observed: boolean;
  passed: boolean;
  done: boolean;
  error: string;
};
// Signed distance from the leading corner of the body to the near edge of
// the measured bar. The rear overhang must also clear the last dots.
export function lightPosition(c: Vehicle, site: Site = central, dir = 1) {
  const s = cars[c.index],
    p = frame(bodyCenter(c, s), site);
  const heading = angle(c.yaw - site.yaw - (dir < 0 ? Math.PI : 0));
  const cos = Math.abs(Math.cos(heading)),
    sin = Math.abs(Math.sin(heading));
  const half = (cos * s.length + sin * s.width) * 0.5;
  const span = (cos * s.width + sin * s.length) * 0.5;
  return {
    ...p,
    heading,
    span,
    gap: -stopEdge(site, dir) - p.u * Math.sign(dir) - half,
    rear: p.u - half,
  };
}

export class SignalLesson {
  attempt: LightAttempt = {
    waiting: 0,
    speed: 0,
    observed: false,
    passed: false,
    done: false,
    error: "",
  };
  private wait = 0;
  private gap = 0;
  private oncoming = 47;
  private released = false;
  actors;
  private dir: 1 | -1;
  constructor(
    private net: Network,
    night = false,
  ) {
    this.dir = night ? -1 : 1;
    if (night) this.attempt.night = { dippedSeconds: 0, engaged: false };
    const n = net.nearest(at(this.dir * this.oncoming, 0), 4);
    this.actors = [
      {
        ...this.other(),
        edge: -this.dir * n.edge,
        t: this.dir === 1 ? 1 - n.t : n.t,
        next: 0,
        indicator: 0,
        braking: false,
        v: 5.9,
        wait: 0,
        target: 1,
        done: false,
      },
    ];
  }
  private other() {
    return {
      ...at(this.dir * this.oncoming, -this.dir * 1.56),
      yaw: central.yaw - (this.dir === 1 ? Math.PI : 0),
    };
  }
  move(t: number) {
    const a = this.actors[0];
    if (!a) return;
    this.released ||=
      t > 7 && lightTime(central, t + signalOffset).color === "green";
    const target = this.released
      ? 7.4
      : Math.min(5.9, Math.sqrt(Math.max(0, 4.2 * (this.oncoming - 9))));
    a.braking = target < a.v - 0.001 || target < 0.1;
    a.v += clamp(target - a.v, -2.8 * step, 1.9 * step);
    this.oncoming -= a.v * step;
    const n = this.net.nearest(
      at(this.dir * this.oncoming, 0),
      4,
      false,
      a.edge,
    );
    if (
      !n.edge ||
      this.net.way(n.edge)[0] !== central.way ||
      this.oncoming < -125
    ) {
      this.actors.length = 0;
      return;
    }
    a.edge = -this.dir * n.edge;
    a.t = this.dir === 1 ? 1 - n.t : n.t;
    Object.assign(a, this.other());
  }
  check(
    c: Vehicle,
    t: number,
    contact: boolean,
    lights = false,
    high = false,
    fog = false,
  ) {
    const a = this.attempt;
    if (a.error || a.done) return;
    const p = lightPosition(c, central, this.dir),
      clock = t + signalOffset,
      { color } = lightTime(central, clock);
    this.gap = p.gap;
    a.speed = Math.max(a.speed, Math.abs(c.v) * 3.6);
    const night = a.night;
    if (night) {
      night.engaged ||= Math.abs(c.v) > 0.13;
      if (lights && !high && !fog) night.dippedSeconds += step;
    }
    if (contact) a.error = "Contacto durante el ejercicio";
    else if (night?.engaged && high) a.error = "Largas ante tráfico de frente";
    else if (night?.engaged && fog)
      a.error = "Usa solo el alumbrado de cruce en esta práctica";
    else if (night?.engaged && !lights)
      a.error = "Circulación sin luces de cruce";
    else if (
      this.dir * p.u < (night ? -66 : -62) ||
      this.dir * p.q - p.span < -0.1 ||
      this.dir * p.q + p.span > 3.32 ||
      Math.abs(p.heading) > 0.54
    )
      a.error = "Mantén el carril derecho";
    else if (a.speed > 30) a.error = "Superaste los 30 km/h del ejercicio";
    else if (!a.passed && p.gap < 0) {
      if (color !== "green") a.error = "Rebasaste la línea sin luz verde";
      else if (!a.observed) a.error = "Faltó detenerse ante el rojo";
      else a.passed = true;
    } else if (!a.passed && color === "red") {
      if (p.gap >= 0.45 && p.gap <= 5 && Math.abs(c.v) < 0.075) {
        this.wait += step;
        a.waiting = Math.max(this.wait, a.waiting);
        a.stop = p.gap;
        if (this.wait >= 1.5) a.observed = true;
      } else {
        if (a.observed && (Math.abs(c.v) > 0.26 || p.gap < 0.45 || p.gap > 5))
          a.error = "Reanudaste la marcha antes del verde";
        this.wait = 0;
      }
    } else if (
      a.passed &&
      (this.dir === 1
        ? p.rear > crossingLimits[1]
        : 2 * p.u - p.rear < crossingLimits[0])
    )
      a.done = true;
  }
  prompt(t: number, dipped = false, held = false, key = "L") {
    const a = this.attempt;
    if (a.error) return a.error + " · Repite la práctica";
    if (a.done)
      return a.night ? "Conducción nocturna completada" : "Semáforo completado";
    if (a.night && !dipped) return "Enciende solo las luces de cruce · " + key;
    if (a.night && held)
      return "Comprueba el entorno y suelta el freno de mano";
    const clock = t + signalOffset,
      { color } = lightTime(central, clock);
    if (a.passed) return "Despeja el paso de peatones";
    if (color === "green")
      return a.observed
        ? "Verde · Comprueba el paso y avanza"
        : t < 4
          ? "Arranca y mantén unos 24 km/h"
          : "Espera el siguiente rojo";
    if (color === "amber") return "Ámbar · Prepara la frenada";
    if (this.gap < 0.45) return "Demasiado cerca de la línea";
    if (this.wait > 0)
      return progress(central, clock) !== null
        ? "Espera al peatón"
        : "Mantén el freno hasta el verde";
    return (
      "Rojo · Detente antes de la línea · " +
      this.gap.toFixed(1).replace(".", ",") +
      " m"
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt,
      s = cars[c.index];
    const rear = offset(c, -s.base * s.staticFront, 0);
    const aim = at(frame(rear).u + this.dir * 4.5, this.dir * 1.56);
    const err = angle(Math.atan2(aim.z - rear.z, aim.x - rear.x) - c.yaw);
    const steer =
      (Math.atan2(2 * s.base * Math.sin(err), distance(aim, rear)) *
        (1 + 0.012 * c.v * c.v)) /
      s.steer;
    u.steer += clamp(clamp(steer, -1, 1) - u.steer, -step * 2.6, step * 2.6);
    const gap = lightPosition(c, central, this.dir).gap;
    const proceed =
      a.passed ||
      (a.observed && lightTime(central, t + signalOffset).color === "green");
    const target = proceed
      ? 5.3
      : Math.min(6.65, Math.sqrt(Math.max(0, 3.55 * (gap - 2.3))));
    const stop =
      t < 1.12 ||
      a.done ||
      !!a.error ||
      (!proceed && (this.wait > 0 || gap < 2.35));
    const accel = clamp((target - c.v) * 2.1, -3.3, 2.4);
    u.gas += clamp(
      (stop ? 0 : clamp(0.115 + 0.23 * accel, 0, 0.7)) - u.gas,
      -step * 3,
      step * 1.35,
    );
    u.brake += clamp(
      (stop ? 0.41 : clamp((-accel - 0.44) / 9.6, 0, 0.45)) - u.brake,
      -step * 2.7,
      step * 1.9,
    );
    u.hand = false;
  }
}
