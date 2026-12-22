import { angle, clamp, type Network } from "./network.ts";
import { local } from "./parking.ts";
import { bodyCenter } from "./contact.ts";
import { approach } from "./venues.ts";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";

export function brakingSite(net: Network) {
  const site = approach(net, "Paso elevado de Manuel de Falla");
  if (!site) return;
  const table = net.devices.nodes.get(net.to(site.edge));
  if (table?.id !== 370353877 || table.kind !== "table") return;
  return { ...site, table };
}
export type BrakingAttempt = {
  kmh: number;
  margin: number;
  duration: number;
  decel: number;
  crossing: number;
  compression: number;
  stop?: number;
  error?: string;
  done: boolean;
};
type Site = NonNullable<ReturnType<typeof brakingSite>>;

// The exercise uses a stop before the raised crossing as a target. This is
// independent of traffic regulations and never introduces a scored event.
export class BrakingLesson {
  attempt: BrakingAttempt = {
    kmh: 0,
    margin: 0,
    duration: 0,
    decel: 0,
    crossing: 0,
    compression: 0,
    done: false,
  };
  private speeds = new Float64Array(Math.round(0.5 / step));
  private sample = 0;
  private braked = false;
  constructor(
    private site: Site,
    c: Vehicle,
  ) {
    this.position(c);
  }
  private position(c: Vehicle) {
    const s = cars[c.index],
      d = this.site.table;
    const { along, right } = local(bodyCenter(c, s), d);
    const yaw = angle(c.yaw - d.yaw);
    const extent =
      0.5 *
      (s.length * Math.abs(Math.cos(yaw)) + s.width * Math.abs(Math.sin(yaw)));
    this.attempt.margin = -along - extent - d.half;
    return { right, yaw, clear: along - extent > d.half + 0.5 };
  }
  check(c: Vehicle, u: Input, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const { right, yaw, clear } = this.position(c);
    const v = Math.max(0, c.v);
    if (contact) a.error = "Contacto durante el ejercicio";
    else if (c.v < -0.7) a.error = "Retroceso al frenar";
    else if (Math.abs(yaw) > 0.37 || right < 0.6 || right > 2.65)
      a.error = "Fuera del carril de aproximación";
    if (a.error) return;
    if (a.stop === undefined) {
      a.kmh = Math.max(a.kmh, v * 3.6);
      if (v > 1 && u.brake > 0.03) this.braked = true;
      const previous = this.speeds[this.sample];
      this.speeds[this.sample] = v;
      this.sample = (this.sample + 1) % this.speeds.length;
      a.decel = Math.max(a.decel, (previous - v) / 0.5);
      if (a.margin < 0.5) a.error = "Sin parada antes de la rampa";
      else if (a.margin <= 5.5 && Math.abs(c.v) < 0.03) {
        a.duration += step;
        if (a.duration >= 1) {
          a.stop = a.margin;
          if (a.kmh < 14) a.error = "No se alcanzaron 14 km/h";
          else if (a.kmh > 25) a.error = "Aproximación por encima de 25 km/h";
          else if (!this.braked)
            a.error = "Faltó utilizar el freno de servicio";
          else if (a.decel > 4.5) a.error = "Frenada brusca en el ejercicio";
        }
      } else a.duration = 0;
    } else {
      if (a.margin < 0) a.crossing = Math.max(a.crossing, 3.6 * v);
      if (a.crossing > 17) a.error = "Más de 17 km/h sobre el paso";
      for (const w of c.tyres)
        a.compression = Math.max(a.compression, w.roadRise - w.sprung);
      if (clear && !a.error) a.done = true;
    }
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done)
      return (
        "Frenada completada · " + a.crossing.toFixed(1) + " km/h sobre el paso"
      );
    if (a.stop !== undefined)
      return a.margin > 0
        ? "Comprueba el paso y avanza · Hasta 17 km/h"
        : "Cruza suavemente · Hasta 17 km/h";
    if (a.duration > 0) return "Mantén el freno · 1 s";
    const text =
      a.margin > 13 && a.kmh < 14
        ? "Acelera hasta 18 km/h"
        : a.margin > 13
          ? "Suelta el acelerador"
          : "Frena con suavidad";
    return text + " · " + a.margin.toFixed(1) + " m hasta la rampa";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt;
    const target =
      a.done || a.error || t < 0.65
        ? 0
        : a.stop !== undefined
          ? 3.6
          : Math.min(5.35, Math.sqrt(Math.max(0, 3.9 * (a.margin - 4.2))));
    const demand = clamp((target - c.v) * 1.95, -2.36, 2.4);
    const gas = target ? clamp(0.19 + 0.22 * demand, 0, 0.79) : 0;
    const brake = target
      ? clamp((-demand - 0.82) / 9.6, 0, 0.34)
      : c.v > 0.42
        ? 0.17
        : 0.44;
    u.gas += clamp(gas - u.gas, -step * 3, step * 1.35);
    u.brake += clamp(brake - u.brake, -step * 3, step * 1.24);
    u.hand = (t < 1.6 || (a.stop !== undefined && c.v < 0.1)) && u.gas < 0.44;
    const d = this.site.table;
    const { right } = local(c, d);
    u.steer = clamp(
      (1.56 - right) * 0.13 - angle(c.yaw - d.yaw) * 1.65,
      -0.18,
      0.18,
    );
  }
}
