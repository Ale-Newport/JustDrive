import {
  alferez,
  acrossAlferez,
  northAxis,
  westAxis,
  stopLine,
  stopHalf,
  alferezPavement,
} from "./alferez.ts";
import { at, frame } from "./light-frame.ts";
import { angle, clamp, distance, type Network, type Point } from "./network.ts";
import { bodyCenter } from "./contact.ts";
import { offset } from "./parking.ts";
import { path } from "./ring-lanes.ts";
import { Bus, busBody, busPaths } from "./transit.ts";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";
import { approach, venues } from "./venues.ts";

export function junctionSite(net: Network) {
  const pos = approach(net, venues[14].name);
  const route = busPaths(net).find((p) => p.stops[0].ref === 595);
  if (
    !route ||
    !pos ||
    net.segment(pos.edge).yaw < 1.6 ||
    net.segment(pos.edge).yaw > 1.8
  )
    return;
  const edge = net
    .choices(pos.edge)
    .find((i) => net.controls.get(net.to(i))?.[1] === alferez.stripes[0].node);
  if (!edge) return;
  return { edge: pos.edge, t: pos.t };
}
// Signed distance from the leading corner to the oblique STOP line.
export function stopGap(c: Vehicle) {
  const s = cars[c.index],
    p = bodyCenter(c, s),
    h = c.yaw - stopLine.yaw;
  return (
    -frame(p, stopLine).u -
    stopHalf -
    (s.length * Math.abs(Math.cos(h)) + s.width * Math.abs(Math.sin(h))) / 2
  );
}
const pair = (p: Point): [number, number] => [p.x, p.z];
const n = (u: number, q: number) => pair(at(u, q, northAxis)),
  w = (u: number) => pair(at(u, 1.56, westAxis));
const route = path(
  [
    [n(-50, 2.95), n(-39, 2.69), n(-23, 2.05), n(-11, 1.65)],
    [n(-11, 1.65), n(-4, 1.43), w(3.35), w(11)],
    [w(11), w(19), w(36), w(46)],
  ],
  (x, z) => ({ x, z }),
);

export class JunctionLesson {
  attempt = {
    entered: false,
    done: false,
    error: "",
    waiting: 0,
    held: 0,
    signalled: false,
    aligned: 0,
    margin: undefined as number | undefined,
    entrySpeed: undefined as number | undefined,
  };
  lead: Bus;
  private progress = 0;
  private elapsed = 0;
  private started = false;
  private walk = 0;
  constructor(private net: Network) {
    const route = busPaths(net).find((p) => p.stops[0].ref === 595)!;
    this.lead = new Bus(route, route.stops[0].station);
    const a = this.lead.actor;
    a.dwell = 4;
    a.doors = a.kneel = 1;
    a.platform = 595;
    a.braking = true;
  }
  get person() {
    const p = acrossAlferez(alferez.stripes[0].node, northAxis, this.walk)!;
    return {
      ...p,
      walking: this.walk > 0 && this.walk < 1,
      progress: this.walk,
    };
  }
  get clear() {
    const a = this.lead.actor;
    return this.walk >= 1 && frame(a, westAxis).u > busBody.length / 2 + 11;
  }
  move(c: Vehicle) {
    this.started ||= frame(c, northAxis).u > -36;
    if (!this.started) return;
    this.elapsed += step;
    this.walk = Math.min(1, this.elapsed / 15.75);
    this.lead.tick(step, this.net, c, 0, [], [], () => false);
  }
  check(c: Vehicle, turn: number, contact: boolean) {
    const m = this.attempt;
    if (m.done || m.error) return;
    const a = frame(c, northAxis),
      e = frame(c, westAxis),
      gap = stopGap(c);
    if (contact) {
      m.error = "Contacto durante el giro";
      return;
    }
    if (!m.entered) {
      if (a.u < -53 || a.q < 0.4 || a.q > 5.8) {
        m.error = "Fuera del acceso de Alférez";
        return;
      }
      if (gap >= 0) {
        if (gap <= 3.5 && Math.abs(c.v) < 0.1) {
          m.held += step;
          m.waiting += step;
          if (m.held >= 1 - 1e-8) m.margin = gap;
        } else m.held = 0;
        return;
      }
      if (m.margin === undefined)
        m.error = "Cruzaste la línea sin completar la parada";
      else if (this.walk < 1) m.error = "Paso de peatones ocupado";
      else if (!this.clear) m.error = "La guagua aún no ha pasado";
      else if (turn !== 1) m.error = "Faltó indicar a la derecha";
      else if (c.v <= 0 || c.v > 5.56)
        m.error = "Entrada fuera del ritmo del ejercicio";
      else {
        m.entered = m.signalled = true;
        m.entrySpeed = c.v * 3.6;
      }
      return;
    }
    if (
      !alferezPavement(alferez.ways[0], c) ||
      e.q < 0.36 ||
      a.u > 30 ||
      e.u < -10 ||
      e.u > 43
    ) {
      m.error = "Desvío del carril hacia Hoya";
      return;
    }
    if (e.u < 10 && turn !== 1) {
      m.error = "Intermitente cancelado antes del giro";
      return;
    }
    if (e.u > 11 && (e.q > 2.91 || e.q < 0.53)) {
      m.error = "Fuera del carril de La Feria";
      return;
    }
    if (
      e.u > 17 &&
      Math.abs(angle(c.yaw - westAxis.yaw)) < 0.2 &&
      c.v >= 6 / 3.6 &&
      c.v <= 24 / 3.6 &&
      turn === 0
    ) {
      m.aligned += step;
      if (m.aligned >= 1 - 1e-8) m.done = true;
    } else m.aligned = 0;
  }
  prompt(c: Vehicle) {
    const m = this.attempt;
    if (m.error) return m.error + " · Repite la práctica";
    if (m.done) return "Giro completado · Avenida de La Feria";
    if (m.entered)
      return frame(c, westAxis).u < 11
        ? "Gira a la derecha · Dirección Hoya"
        : "Cancela el intermitente · Mantén de 6 a 24 km/h";
    if (m.margin === undefined)
      return stopGap(c) > 7
        ? "Reduce · STOP antes del paso"
        : "Detente un segundo antes de la línea";
    if (!this.clear)
      return this.walk < 1
        ? "Cede el paso al peatón y a la guagua 35"
        : "Espera a que pase la guagua 35";
    return "Comprueba ambos lados · Indica a la derecha";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const s = cars[c.index],
      rear = offset(c, -s.staticFront * s.base, 0);
    while (
      this.progress < route.lengthMetres &&
      distance(rear, route(this.progress + 0.08)) <
        distance(rear, route(this.progress))
    )
      this.progress += 0.08;
    const aim = route(this.progress + 3.82);
    const error = angle(Math.atan2(aim.z - rear.z, aim.x - rear.x) - c.yaw);
    const steer =
      (Math.atan2(2 * s.base * Math.sin(error), distance(rear, aim)) *
        (1 + 0.012 * c.v * c.v)) /
      s.steer;
    u.steer += clamp(clamp(steer, -1, 1) - u.steer, -step * 2.9, step * 2.9);
    const e = frame(c, westAxis);
    const leave = this.clear && this.attempt.margin !== undefined;
    const speed =
      t < 0.65 || this.attempt.done || this.attempt.error
        ? 0
        : leave
          ? e.u < 12
            ? 3.57
            : 4.97
          : Math.min(6.88, Math.sqrt(Math.max(0, 3.8 * (stopGap(c) - 1.96))));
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
    return this.attempt.margin !== undefined && e.u < 12 ? 1 : 0;
  }
}
export type JunctionAttempt = JunctionLesson["attempt"];
