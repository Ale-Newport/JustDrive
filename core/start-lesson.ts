import { central, frame } from "./light-frame.ts";
import { bodyCenter } from "./contact.ts";
import { digitalClutch } from "./clutch.ts";
import { ignition } from "./starter.ts";
import { angle, clamp } from "./network.ts";
import { cars, step, shift, type Input, type Vehicle } from "./vehicle.ts";

export const success = "Arranque y salida completados";
export class StartLesson {
  attempt = {
    seconds: 0,
    minVolts: 0,
    joules: 0,
    peakAmps: 0,
    idle: 0,
    distance: 0,
    done: false,
    error: "",
  };
  private origin: number;
  private started = false;
  private ready = false;
  private first = false;
  constructor(c: Vehicle) {
    this.origin = frame(c).u;
    shift(c, 1, 1);
    ignition(c, cars[c.index], 1);
    c.starter.volts = 12.68;
  }
  private preparation(c: Vehicle, u: Input) {
    if (u.brake < 0.3 || u.clutch < 0.87)
      return "Mantén el freno y pisa a fondo el embrague";
    if (c.gear) return "Selecciona punto muerto";
    if (!u.hand) return "Mantén el freno de mano";
    return "";
  }
  key(c: Vehicle, u: Input) {
    const a = this.attempt;
    if (!a.done && !a.error) {
      a.error = this.started
        ? "Has vuelto a pulsar el contacto"
        : this.preparation(c, u);
      if (a.error) return;
      this.started = true;
    }
    return ignition(c, cars[c.index], u.clutch);
  }
  check(c: Vehicle, u: Input, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const s = cars[c.index],
      p = frame(bodyCenter(c, s)),
      delta = angle(c.yaw - central.yaw);
    const half =
      0.5 *
      (s.width * Math.abs(Math.cos(delta)) +
        s.length * Math.abs(Math.sin(delta)));
    a.distance = frame(c).u - this.origin;
    const starter = c.starter;
    if (this.started) {
      a.peakAmps = Math.max(a.peakAmps, starter.amps);
      a.joules = starter.joules;
      a.seconds = starter.elapsed;
      a.minVolts = starter.minVolts;
    }
    if (contact) a.error = "Hubo un contacto";
    else if (Math.abs(p.q - 1.56) + half > 1.63)
      a.error = "La carrocería salió del carril";
    else if (a.distance < -0.25) a.error = "El coche retrocedió";
    else if (u.gas > 0.06) a.error = "Repite sin acelerar";
    else if (c.gear < 0 || c.gear > 1)
      a.error = "Usa solo primera y punto muerto";
    else if (!this.first && !u.hand)
      a.error = "Espera a tener primera antes de soltar el freno de mano";
    else if (!this.started) return;
    else if (starter.fault) a.error = starter.fault;
    else if (!c.on && !starter.active) a.error = "Se ha parado el motor";
    else if (!this.ready) {
      a.error = this.preparation(c, u);
      if (!a.error && c.on && c.rpm >= 790 && c.rpm <= 920) a.idle += step;
      else a.idle = 0;
      if (a.idle >= 0.6) this.ready = true;
    } else if (!this.first) {
      if (u.brake < 0.3 || u.clutch < 0.87)
        a.error = "Mantén ambos pedales hasta engranar primera";
      else if (c.gear === 1) this.first = true;
    } else if (c.gear !== 1) a.error = "Conserva primera durante la salida";
    else if (
      a.distance >= 4 &&
      !u.hand &&
      u.clutch < 0.08 &&
      c.clutch.watts < 12
    )
      a.done = true;
  }
  prompt(c: Vehicle, u: Input, key = "I") {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return success;
    if (!this.started)
      return (
        this.preparation(c, u) || "Pulsa " + key + " una vez para arrancar"
      );
    if (c.starter.active) return "Arrancando · mantén ambos pedales";
    if (!this.ready) return "Espera al ralentí · mantén ambos pedales";
    if (!this.first) return "Engrana primera con ambos pedales pisados";
    if (u.hand) return "Pulsa y suelta el freno de mano";
    if (u.brake > 0.1) return "Suelta el freno de servicio";
    if (u.clutch > 0.08) return "Suelta el embrague con suavidad";
    return (
      "Sin acelerar · faltan " + Math.max(0, 4 - a.distance).toFixed(1) + " m"
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const stop = this.attempt.done;
    u.hand = t < 6.45;
    u.brake += clamp(
      ((t > 0.55 && t < 7) || stop ? 0.46 : 0) - u.brake,
      -4.8 * step,
      4.8 * step,
    );
    u.clutch = digitalClutch(
      u.clutch,
      (t > 1.12 && t < 7.55) || stop,
      c.gear,
      c.v,
      0,
      step,
    );
    if (t > 2 && t < 3 && c.gear) shift(c, 0, u.clutch);
    if (t > 3.32 && !this.started) this.key(c, u);
    if (t > 5.47 && !this.first) shift(c, 1, u.clutch);
  }
}
export type StartAttempt = StartLesson["attempt"];
