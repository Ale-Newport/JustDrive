import { bodyCenter } from "./contact.ts";
import {
  armFrame,
  approaches,
  feria,
  radial,
  kerb,
  type Approach,
} from "./feria.ts";
import { feriaCurve } from "./feria-lanes.ts";
import { angle, clamp, distance } from "./network.ts";
import { offset } from "./parking.ts";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";

const [exit, entry, west, north] = approaches;
const route = feriaCurve(entry, exit);
const priority = feriaCurve(west, north);
// Use the foremost corner of the actual body rather than the centre of mass.
export function frontAt(c: Vehicle, arm: Approach) {
  const s = cars[c.index],
    p = bodyCenter(c, s),
    { u, q } = armFrame(arm, p);
  const extent =
    (s.length * Math.abs(Math.cos(c.yaw - arm.yaw)) +
      s.width * Math.abs(Math.sin(c.yaw - arm.yaw))) /
    2;
  return { u, q, extent };
}
const target = (s: number) => {
  if (s >= 0) return route(s);
  return {
    ...radial(entry, entry.origin - s, entry.axis - 1.56),
    yaw: entry.yaw + Math.PI,
  };
};
export class YieldLesson {
  attempt = {
    entered: false,
    done: false,
    error: "",
    waiting: 0,
    signalled: false,
    held: 0,
    entrySpeed: undefined as number | undefined,
    stop: undefined as number | undefined,
  };
  private progress = -25;
  private started = false;
  private travel = 0;
  actor = {
    ...priority(0),
    edge: 0,
    next: 0,
    t: 0,
    indicator: 0,
    braking: false,
    v: 0,
    wait: 0,
    target: 1,
    done: false,
  };
  get clear() {
    // When the rear has passed the mouth, the priority car continues
    // towards the north arm while the student takes the first exit.
    return this.travel > west.origin + 6.6;
  }
  move(c: Vehicle) {
    this.started ||= armFrame(entry, c).u < 41;
    if (!this.started) return;
    const a = this.actor;
    const left = Math.max(0, priority.lengthMetres - this.travel);
    a.v = Math.min(4.35, a.v + step * 2.35, Math.sqrt(left * 3.4), left / step);
    this.travel += a.v * step;
    Object.assign(a, priority(this.travel), {
      indicator: left < 26 && left > 8 ? 1 : 0,
      braking: left < 6,
    });
  }
  check(c: Vehicle, turn: number, contact: boolean) {
    const m = this.attempt;
    if (m.done || m.error) return;
    const s = frontAt(c, entry),
      e = frontAt(c, exit);
    const gap = s.u - s.extent - entry.inner;
    if (contact) {
      m.error = "Contacto durante la cesión";
      return;
    }
    if (!m.entered) {
      if (s.u > 62 || s.q > 0 || s.q < kerb(entry, s.u, -1) - 0.2) {
        m.error = "Fuera del acceso de Hoya";
        return;
      }
      if (!this.clear && gap >= 0 && gap < 7 && Math.abs(c.v) < 0.1)
        m.waiting += step;
      if (gap > 0) return;
      if (!this.clear) m.error = "Entrada antes de que pasara el turismo";
      else if (s.q > entry.low || c.v <= 0)
        m.error = "Entrada fuera del carril indicado";
      else {
        m.entered = true;
        m.entrySpeed = 3.6 * c.v;
      }
      return;
    }
    if (distance(c, feria) < 7.1 || e.q < 1 || s.u > 18 || e.u < 1) {
      m.error = "Desvío de la primera salida";
      return;
    }
    if (e.u <= 14) m.signalled = turn === 1;
    if (e.u < 15) return;
    if (!m.signalled) {
      m.error = "Faltó indicar la salida hacia La Feria";
      return;
    }
    const remaining = exit.station - 1.91 - e.u - e.extent;
    if (remaining < 0.5) {
      m.error = "Sin margen antes del paso de La Feria";
      return;
    }
    if (e.q <= exit.axis + 0.5 || e.q > kerb(exit, e.u, 1) - 0.25) {
      m.error = "Fuera del carril de salida";
      return;
    }
    if (
      remaining <= 5 &&
      Math.abs(c.v) < 0.1 &&
      Math.abs(angle(c.yaw - exit.yaw)) < 0.4
    ) {
      m.held += step;
      if (m.held >= 1 - 1e-8) {
        m.stop = remaining;
        m.done = true;
      }
    } else m.held = 0;
  }
  prompt(c: Vehicle) {
    const m = this.attempt;
    if (m.error) return m.error + " · Repite la práctica";
    if (m.done) return "Cesión completada · Cancela el intermitente";
    if (m.entered) {
      if (armFrame(exit, c).u >= 14)
        return "Detente antes del paso · Deja de 0,5 a 5 m";
      return m.signalled
        ? "Primera salida · Avenida de La Feria"
        : "Indica a la derecha · Primera salida";
    }
    if (this.clear)
      return "Comprueba la izquierda · Indica y toma la primera salida";
    return armFrame(entry, c).u > 34
      ? "Reduce · Atención al paso de Hoya"
      : "Cede el paso al turismo de la izquierda";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const s = cars[c.index],
      rear = offset(c, -s.staticFront * s.base, 0);
    while (
      this.progress < route.lengthMetres &&
      distance(rear, target(this.progress + 0.08)) <
        distance(rear, target(this.progress))
    )
      this.progress += 0.08;
    const aim = target(this.progress + 3.45);
    const error = angle(Math.atan2(aim.z - rear.z, aim.x - rear.x) - c.yaw);
    const steer =
      (Math.atan2(2 * s.base * Math.sin(error), distance(rear, aim)) *
        (1 + 0.012 * c.v * c.v)) /
      s.steer;
    u.steer += clamp(clamp(steer, -1, 1) - u.steer, -step * 2.9, step * 2.9);
    const e = frontAt(c, exit),
      a = frontAt(c, entry);
    const gap = this.clear
      ? exit.station - 1.91 - e.u - e.extent - 3.25
      : a.u - a.extent - entry.inner - 2.85;
    const speed =
      t < 0.65 || this.attempt.done || this.attempt.error
        ? 0
        : Math.min(this.clear ? 3.45 : 6.5, Math.sqrt(3.75 * Math.max(0, gap)));
    const accel = clamp((speed - c.v) * 1.95, -3, 2.4);
    u.gas += clamp(
      (speed ? clamp(0.17 + 0.22 * accel, 0, 0.81) : 0) - u.gas,
      -step * 3,
      step * 1.65,
    );
    u.brake += clamp(
      (!speed ? 0.44 : clamp((-accel - 0.65) / 9.6, 0, 0.52)) - u.brake,
      -step * 3,
      step * 2.25,
    );
    u.hand = false;
    return this.clear && !this.attempt.done ? 1 : 0;
  }
}
export type YieldAttempt = YieldLesson["attempt"];
