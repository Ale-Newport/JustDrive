import { Bus, busBody, busPaths } from "./transit.ts";
import { angle, clamp, type Network } from "./network.ts";
import { approach, venues } from "./venues.ts";
import { albahaca, schoolRows } from "./saramago.ts";
import { bodyCenter } from "./contact.ts";
import { local } from "./parking.ts";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";

export function busSite(net: Network) {
  const site = approach(net, venues[7].name);
  const south = busPaths(net).find((p) => p.stops.some((s) => s.ref === 670));
  const north = busPaths(net).find((p) => p.stops.some((s) => s.ref === 663));
  if (!site || !north || !south) return;
  return { edge: site.edge, t: site.t, north, south };
}
type Site = NonNullable<ReturnType<typeof busSite>>;
export type BusAttempt = {
  gap: number;
  hold: number;
  wait: number;
  stop?: number;
  clear: boolean;
  margin: number;
  finalHold: number;
  done: boolean;
  error?: string;
};
export class BusLesson {
  attempt: BusAttempt = {
    gap: 0,
    hold: 0,
    wait: 0,
    clear: false,
    margin: 0,
    finalHold: 0,
    done: false,
  };
  lead: Bus;
  opposite: Bus;
  private tail: number;
  constructor(site: Site, c: Vehicle) {
    const stop = site.south.stops.find((s) => s.ref === 670)!.station;
    this.lead = new Bus(site.south, stop - 35, 5.2);
    this.opposite = new Bus(
      site.north,
      site.north.stops.find((s) => s.ref === 663)!.station - 17,
      3.8,
    );
    this.tail = local(site.south.at(stop), albahaca).along + busBody.length / 2;
    this.position(c);
  }
  // In practice keep the stop open while the learner approaches. Once
  // the doors close, the normal gap acceptance logic controls the merge.
  waitForDriver() {
    const a = this.attempt,
      bus = this.lead.actor;
    if (!a.error && a.stop === undefined && bus.platform === 670)
      bus.dwell = Math.min(bus.dwell, 4.6);
  }
  private position(c: Vehicle) {
    const spec = cars[c.index];
    const { along, right } = local(bodyCenter(c, spec), albahaca);
    const yaw = angle(c.yaw - albahaca.yaw - Math.PI);
    const front =
      along -
      0.5 *
        (Math.abs(Math.cos(yaw)) * spec.length +
          Math.abs(Math.sin(yaw)) * spec.width);
    this.attempt.gap = front - this.tail;
    // A diagonal bumper can overhang two stripes with different ends.
    // Clip the front edge to each stripe before measuring along the road.
    const row = schoolRows[0],
      cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    let margin = Infinity;
    if (cos > 0.9) {
      const u = along - (cos * spec.length) / 2,
        q = right - (sin * spec.length) / 2;
      for (const stripe of row.stripes) {
        const lo = Math.max(
          -spec.width / 2,
          (q - stripe.q - stripe.width / 2) / cos,
        );
        const hi = Math.min(
          spec.width / 2,
          (q - stripe.q + stripe.width / 2) / cos,
        );
        if (lo <= hi)
          margin = Math.min(margin, u + sin * (sin > 0 ? lo : hi) - stripe.hi);
      }
    }
    this.attempt.margin = Number.isFinite(margin) ? margin : front - row.hi;
    return { right, yaw };
  }
  check(c: Vehicle, contact: boolean) {
    const a = this.attempt,
      b = this.lead.actor;
    if (a.done || a.error) return;
    const { right, yaw } = this.position(c);
    if (contact) a.error = "Contacto durante el ejercicio";
    else if (Math.abs(yaw) > 0.39 || right > -0.59 || right < -2.95)
      a.error = "Fuera del carril de aproximación";
    else if (c.v < -0.65) a.error = "Retroceso durante la maniobra";
    if (a.error) return;
    const stopped = Math.abs(c.v) < 0.055;
    if (a.stop === undefined) {
      if (a.gap < 2) a.error = "Sin espera detrás de la guagua";
      else if (a.gap <= 10 && stopped && b.platform === 670) {
        a.hold += step;
        if (a.hold >= 1) a.stop = a.gap;
      } else a.hold = 0;
    } else if (!a.clear) {
      a.wait += step;
      if (a.stop - a.gap > 0.42) a.error = "Avance antes de la incorporación";
      else a.clear = local(b, albahaca).along + busBody.length / 2 < 1;
    } else if (a.margin < 0.5) a.error = "Faltó detenerse antes del paso";
    else if (a.margin < 5 && stopped) {
      a.finalHold += step;
      if (a.finalHold >= 1) a.done = true;
    } else a.finalHold = 0;
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return "Incorporación facilitada · Paso despejado";
    if (a.clear)
      return a.finalHold > 0
        ? "Mantén el freno · 1 s"
        : "Detente antes del paso · " + a.margin.toFixed(1) + " m";
    if (a.stop !== undefined)
      return this.lead.actor.indicator === -1
        ? "Espera · La guagua sale de la parada"
        : "Mantén la posición · Observa el intermitente";
    if (a.hold) return "Mantén el freno detrás de la guagua";
    return (
      (a.gap < 18 ? "Frena con suavidad" : "Deja salir a la guagua 35") +
      " · " +
      a.gap.toFixed(1) +
      " m hasta la zona de salida"
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt;
    const d = a.clear ? a.margin - 3.7 : a.gap - 7;
    const target =
      t < 0.75 || a.done || a.error || (!a.clear && a.stop !== undefined)
        ? 0
        : Math.min(a.clear ? 3.7 : 5.7, Math.sqrt(Math.max(0, 3.9 * d)));
    const demand = clamp((target - c.v) * 1.95, -2.36, 2.4);
    const gas = target ? clamp(0.19 + 0.22 * demand, 0, 0.79) : 0;
    const brake = target
      ? clamp((-demand - 0.82) / 9.6, 0, 0.34)
      : c.v > 0.42
        ? 0.17
        : 0.44;
    u.gas += clamp(gas - u.gas, -step * 3, step * 1.35);
    u.brake += clamp(brake - u.brake, -step * 3, step * 1.24);
    u.hand = t < 0.75;
    u.steer = clamp(
      (local(c, albahaca).right + 1.67) * 0.14 -
        angle(c.yaw - albahaca.yaw - Math.PI) * 1.65,
      -0.18,
      0.18,
    );
  }
}
