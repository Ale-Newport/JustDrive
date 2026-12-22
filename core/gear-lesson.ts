import { homeSite, southCentre } from "./home.ts";
import { angle, clamp, type Network } from "./network.ts";
import { frame } from "./light-frame.ts";
import { clutchSite } from "./clutch-lesson.ts";
import { digitalClutch } from "./clutch.ts";
import { bodyCenter } from "./contact.ts";
import { cars, shift, step, type Input, type Vehicle } from "./vehicle.ts";

export function gearSite(net: Network) {
  const site = clutchSite(net);
  if (site && (1 - site.t) * net.len(site.edge) > 154) return site;
}
export const success = "Subida y reducción completadas";
export type GearAttempt = {
  distance: number;
  first: number;
  up: number;
  cruise: number;
  down: number;
  final: number;
  maxSpeed: number;
  joules: number;
  seconds: number;
  done: boolean;
  error: string;
};
export class GearLesson {
  attempt: GearAttempt = {
    distance: 0,
    first: 0,
    up: 0,
    cruise: 0,
    down: 0,
    final: 0,
    maxSpeed: 0,
    joules: 0,
    seconds: 0,
    done: false,
    error: "",
  };
  private previous = 0;
  private elapsed = 0;
  private changing = 0;
  private origin?: number;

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
    const x = frame(c).u;
    this.origin ??= x;
    const d = x - this.origin,
      v = c.v * 3.6;
    const dx = clamp(d - a.distance, 0, 0.1);
    a.distance = Math.max(a.distance, d);
    a.maxSpeed = Math.max(a.maxSpeed, v);
    a.joules = c.shaft.joules;
    a.seconds = c.shaft.seconds;
    const engaged =
      u.clutch < 0.08 &&
      c.clutch.watts < 12 &&
      !c.shaft.active &&
      c.changeTime === 0;
    if (contact) a.error = "Hubo un contacto";
    else if (!c.on) a.error = "Motor parado · suelta el embrague con suavidad";
    else if (d < -0.4) a.error = "El coche retrocedió";
    else if (d > 140) a.error = "Agotaste el tramo de 140 m";
    else if (Math.abs(p.q - southCentre) + half > 1.63)
      a.error = "La carrocería salió del carril";
    else if (v > 36) a.error = "Superaste los 36 km/h del ejercicio";
    else if (c.gear < 0 || c.gear > 2) a.error = "Usa solo primera y segunda";
    else if (this.previous !== c.gear && c.gear) {
      if (u.clutch < 0.7) a.error = "Cambia con el embrague pisado";
      else if (c.gear === 2 && !a.up) {
        if (a.first < 3)
          a.error = "Completa 3 m en primera con el embrague suelto";
        else if (v < 18 || v > 31)
          a.error = "Sube a segunda entre 18 y 31 km/h";
        else a.up = v;
      } else if (c.gear === 1 && a.up && !a.down) {
        if (a.cruise < 4) a.error = "Faltaron 4 m en segunda a 23 km/h o más";
        else if (v < 10 || v > 20)
          a.error = "Reduce a primera entre 10 y 20 km/h";
        else a.down = v;
      } else if (c.gear === 2 && a.down) a.error = "Acaba en primera";
    }
    this.previous = c.gear;
    if (!engaged || a.error) return;
    if (c.gear === 1 && !a.up) a.first += dx;
    if (c.gear === 2 && a.up && v >= 23) a.cruise += dx;
    if (c.gear === 1 && a.down) {
      a.final += dx;
      if (a.final >= 3) a.done = true;
    }
  }
  prompt(c: Vehicle, u: Input) {
    const a = this.attempt,
      v = c.v * 3.6;
    if (a.error) return a.error;
    if (a.done) return success;
    if (!c.gear)
      return u.clutch < 0.8
        ? "Pisa el embrague a fondo"
        : (!a.up && a.first >= 3 && v >= 18) ||
            (a.up && !a.down && (a.cruise < 4 || v > 20))
          ? "Engrana segunda"
          : "Engrana primera";
    if (c.shaft.active) return "Sincronizando · mantén el embrague";
    if (a.down)
      return u.clutch > 0.08
        ? "Suelta el embrague en primera"
        : "Avanza 3 m en primera";
    if (!a.up) {
      if (v >= 18 && a.first >= 3)
        return u.clutch < 0.8
          ? "Suelta el gas y pisa el embrague"
          : "Engrana segunda";
      if (u.clutch > 0.08) return "Suelta el embrague en primera";
      return "Acelera en primera hasta 20 km/h";
    }
    if (a.cruise < 4) {
      if (u.clutch > 0.08) return "Suelta el embrague en segunda";
      return v < 23
        ? "Acelera en segunda hasta 25 km/h"
        : "Mantén 23–31 km/h en segunda";
    }
    if (v > 20) return "Suelta el gas · frena suavemente hasta 17 km/h";
    if (v < 10) return "Recupera 15 km/h en segunda";
    return u.clutch < 0.8
      ? "Pisa el embrague para reducir"
      : "Reduce a primera";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt,
      v = c.v * 3.6;
    let gas = 0,
      brake = 0,
      press = false;
    if (a.done || a.error) {
      press = v < 10;
      brake = 0.23;
    } else if (!a.up && t < 5.55) {
      press = t > 0.6 && t < 2.1;
      if (!c.gear && t > 1.3) shift(c, 1, u.clutch);
    } else {
      this.elapsed += step;
      if (!this.changing && !a.down) {
        if (!a.up) {
          if (v >= 23 && a.first >= 3) this.changing = 2;
          else gas = 0.56;
        } else if (a.cruise < 4) gas = 0.54;
        else {
          if (v > 18) brake = 0.13;
          else this.changing = 1;
        }
      }
      if (this.changing) {
        press = true;
        if (u.clutch > 0.96 && u.gas < 0.05 && u.brake < 0.02) {
          shift(c, this.changing, u.clutch);
          this.changing = 0;
          this.elapsed = 0;
        }
      } else if (a.up && this.elapsed < 0.38) {
        press = true;
        gas = a.down ? 0.28 : 0;
      } else if (a.down) gas = 0.18;
      else if (a.up && u.clutch > 0.24) gas = 0.08;
    }
    u.clutch = digitalClutch(u.clutch, press, c.gear, c.v, u.gas, step);
    u.gas += clamp(gas - u.gas, -3.1 * step, 3.1 * step);
    u.brake += clamp(brake - u.brake, -4.8 * step, 4.8 * step);
  }
}
