import { homeSite, southCentre } from "./home.ts";
import { angle, clamp, type Network } from "./network.ts";
import { at, central, frame } from "./light-frame.ts";
import { digitalClutch } from "./clutch.ts";
import { cars, shift, step, type Input, type Vehicle } from "./vehicle.ts";
import { bodyCenter } from "./contact.ts";

const launch = 82;
export function clutchSite(net: Network) {
  const n = net.nearest(at(launch, 0), 4);
  if (!n.edge || n.d > 1 || net.way(n.edge)[0] !== central.way) return;
  const edge = Math.abs(n.edge),
    t = n.edge < 0 ? 1 - n.t : n.t;
  if (
    (1 - t) * net.len(edge) < 18 ||
    Math.abs(angle(net.segment(edge).yaw - central.yaw)) > 0.018
  )
    return;
  return { edge, t };
}
export const success = "Salida al ralentí completada";
export type ClutchAttempt = {
  distance: number;
  engaged: number;
  slipTime: number;
  joules: number;
  maxSpeed: number;
  peak: number;
  minRPM: number;
  done: boolean;
  error: string;
};
export class ClutchLesson {
  attempt: ClutchAttempt = {
    distance: 0,
    engaged: 0,
    slipTime: 0,
    joules: 0,
    maxSpeed: 0,
    peak: 0,
    minRPM: 850,
    done: false,
    error: "",
  };
  private held = 0;
  private pressed = false;
  private braking = false;
  private stopped = 0;
  check(c: Vehicle, u: Input, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const s = cars[c.index],
      p = frame(bodyCenter(c, s), homeSite),
      delta = angle(c.yaw - homeSite.yaw);
    const half =
      0.5 *
      (s.width * Math.abs(Math.cos(delta)) +
        s.length * Math.abs(Math.sin(delta)));
    const d = frame(c).u - launch;
    if (u.clutch > 0.87) this.pressed = true;
    const slipping = c.clutch.watts > 12;
    if (slipping) a.slipTime += step;
    if (c.gear === 1 && u.clutch < 0.08 && !slipping)
      a.engaged += clamp(d - a.distance, 0, 0.1);
    a.distance = Math.max(a.distance, d);
    a.joules = c.clutch.joules;
    a.minRPM = Math.min(a.minRPM, c.rpm);
    a.maxSpeed = Math.max(a.maxSpeed, c.v * 3.6);
    a.peak = Math.max(a.peak, Math.max(0, c.ax));
    if (d >= 6 && u.clutch > 0.78) this.braking = true;
    if (this.braking && Math.abs(c.v) < 0.03 && u.brake > 0.15 && !c.gear)
      this.held += step;
    else this.held = 0;
    if (contact) a.error = "Hubo un contacto";
    else if (!c.on) a.error = "Motor parado · suelta el embrague más despacio";
    else if (u.gas > 0.05) a.error = "Repite sin acelerar";
    else if (c.gear < 0 || c.gear > 1)
      a.error = "Usa solo primera y punto muerto";
    else if (d < -0.4) a.error = "El coche retrocedió";
    else if (d > 11) a.error = "Superaste los 11 m";
    else if (Math.abs(p.q - southCentre) + half > 1.63)
      a.error = "La carrocería salió del carril";
    else if (this.held > 0.6) {
      if (!this.pressed || a.slipTime < 0.1 || a.engaged < 3 || d < 6)
        a.error = "Faltó avanzar 3 m con el embrague suelto";
      else a.done = true;
    }
  }
  prompt(c: Vehicle, u: Input) {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return success;
    if (a.distance >= 6) {
      if (Math.abs(c.v) >= 0.03 || u.brake < 0.15 || !this.braking)
        return "Pisa embrague y freno · " + a.distance.toFixed(1) + " m";
      return c.gear
        ? "Pon punto muerto sin soltar el freno"
        : "Mantén el freno";
    }
    if (!c.gear)
      return u.clutch > 0.87 ? "Engrana primera" : "Pisa el embrague a fondo";
    if (c.clutch.watts > 12)
      return "Punto de fricción · sigue soltando sin acelerar";
    if (u.clutch > 0.08) return "Suelta el embrague con suavidad";
    return "Sin acelerar · " + (6 - a.distance).toFixed(1) + " m hasta frenar";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const stop = this.attempt.distance >= 6.3;
    u.clutch = digitalClutch(
      u.clutch,
      (t > 0.85 && t < 3.35) || stop,
      c.gear,
      c.v,
      0,
      step,
    );
    if (!c.gear && !stop && t > 2.1) shift(c, 1, u.clutch);
    u.brake = stop ? Math.min(0.38, u.brake + step * 1.35) : 0;
    if (stop && Math.abs(c.v) < 0.025 && u.clutch > 0.9) {
      this.stopped += step;
      if (this.stopped > 0.85) shift(c, 0, u.clutch);
    }
  }
}
