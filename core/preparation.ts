import { slot } from "./forecourt.ts";
import { clamp } from "./network.ts";
import { offset } from "./parking.ts";
import { bayGaps } from "./reverse-bay.ts";
import { ignition } from "./starter.ts";
import { cars, shift, step, vehicle, type Input } from "./vehicle.ts";
import type { Glass } from "./mirrors.ts";

export const success = "Preparación y salida completadas";
export const views = [
  "Espejo izquierdo",
  "Retrovisor central",
  "Espejo derecho",
  "Lado izquierdo",
  "Lado derecho",
];
export const shortcuts = ["4", "5", "6", "1", "3"];
export const dwell = 0.4;
type Controls = Record<
  "up" | "brake" | "hand" | "belt" | "start" | "camera",
  string
>;
type ViewState = {
  driver: boolean;
  mirror?: Glass;
  look: number;
  tilt: number;
};

export class Preparation {
  readonly car = vehicle(
    0,
    offset(slot, (cars[0].staticFront - 0.5) * cars[0].base, 0),
  );
  attempt = {
    seconds: [0, 0, 0, 0, 0],
    distance: 0,
    minSide: Infinity,
    peak: 0,
    stopped: 0,
    done: false,
    error: "",
  };
  private started = false;
  private running = 0;
  private driveSelected = false;
  private forward = 0;
  private released = false;
  private sight = -1;
  private held = 0;
  private wait = 0;
  constructor() {
    shift(this.car, 0, 0);
    this.car.park = true;
    ignition(this.car, cars[0], 0);
  }
  get moving() {
    return this.released;
  }
  get pending() {
    return this.attempt.seconds.findIndex((s) => s < dwell);
  }
  get ready() {
    return this.running >= 0.45;
  }
  private get secured() {
    return this.attempt.stopped >= 0.5;
  }
  get looking() {
    return this.sight;
  }
  key(u: Input, belt: boolean) {
    const c = this.car,
      a = this.attempt;
    if (!a.done && !a.error) {
      if (this.started) a.error = "Has vuelto a pulsar el contacto";
      else if (!belt) a.error = "Abrocha el cinturón antes de arrancar";
      else if (this.pending !== 3)
        a.error = "Revisa los tres espejos antes de arrancar";
      else if (!c.park || !u.hand || c.pressure < 0.3)
        a.error = "Arranca en P con ambos frenos";
      if (a.error) return;
      this.started = true;
    }
    return ignition(c, cars[0], 0);
  }
  check(u: Input, belt: boolean, view: ViewState, contact: boolean) {
    const a = this.attempt,
      c = this.car;
    if (a.done || a.error) return;
    const gaps = bayGaps(c);
    a.distance = gaps.remaining;
    a.peak = Math.max(a.peak, Math.abs(c.v) * 3.6);
    a.minSide = Math.min(a.minSide, gaps.side);
    if (contact) a.error = "Hubo un contacto";
    else if (gaps.side < 0) a.error = "Has invadido otra plaza";
    else if (a.distance < -0.12) a.error = "El coche retrocedió";
    else if (a.distance > 2.65) a.error = "Detente antes de cruzar el pasillo";
    else if (u.gas > 0.025) a.error = "Deja que el coche avance al ralentí";
    else if (this.started && !belt) a.error = "Mantén el cinturón abrochado";
    else if (this.started && !c.on && !c.starter.active)
      a.error = "Se ha parado el motor";
    else if (
      !this.released &&
      this.started &&
      (c.pressure < 0.26 || u.brake < 0.26)
    )
      a.error = "Mantén pisado el freno hasta completar la observación";
    else if (
      !this.released &&
      !u.hand &&
      (!this.driveSelected || this.pending !== -1 || this.forward < 0.22)
    )
      a.error =
        "Espera a completar la observación para liberar el freno de mano";
    else if (!this.driveSelected && !c.park && (!this.ready || c.gear !== 1))
      a.error = "Espera al ralentí en P antes de seleccionar D";
    else if (this.driveSelected && c.park && !this.secured)
      a.error = "Inmoviliza el coche con ambos frenos antes de seleccionar P";
    else if (this.driveSelected && !c.park && c.gear !== 1)
      a.error = "Mantén D hasta la parada";
    if (a.error) return;
    if (c.on && c.rpm > 780 && c.rpm < 945) this.running += step;
    if (c.gear === 1) this.driveSelected = true;
    // Only the rendered view counts. Allow any order within a group.
    // Brief key taps, camera transitions and exterior views do not add up.
    let target = -1;
    if (belt && view.driver && !this.released) {
      if (!this.started && view.mirror !== undefined) target = view.mirror + 1;
      else if (
        this.driveSelected &&
        view.mirror === undefined &&
        Math.abs(view.tilt) < 0.38 &&
        Math.abs(view.look) > 0.74
      )
        target = view.look < 0 ? 3 : 4;
    }
    if (this.sight !== target) this.held = 0;
    this.sight = target;
    if (target >= 0) {
      this.held += step;
      a.seconds[target] = Math.max(a.seconds[target], this.held);
    }
    if (
      view.driver &&
      view.mirror === undefined &&
      this.pending < 0 &&
      Math.abs(view.look) < 0.13 &&
      Math.abs(view.tilt) < 0.18
    )
      this.forward += step;
    else this.forward = 0;
    if (!u.hand) this.released = true;
    if (this.released) {
      if (
        a.distance >= 1.65 &&
        Math.abs(c.v) < 0.012 &&
        u.hand &&
        c.pressure > 0.26 &&
        u.brake > 0.26
      ) {
        a.stopped += step;
        if (c.park && this.secured) a.done = true;
      } else if (!c.park) a.stopped = 0;
    }
  }
  prompt(u: Input, belt: boolean, driver: boolean, k: Controls) {
    const a = this.attempt,
      p = this.pending;
    if (a.error) return a.error;
    if (a.done) return success;
    if (!driver && !this.released) return "Vuelve a la cabina · " + k.camera;
    if (!belt) return "Abrocha el cinturón · " + k.belt;
    const observe = () => views[p] + " · Mantén " + shortcuts[p];
    if (p >= 0 && p < 3) return observe();
    if (!this.started)
      return this.car.pressure < 0.3
        ? "Pisa el freno y mantenlo · " + k.brake
        : "Pulsa " + k.start + " una vez · Mantén el freno";
    if (!this.ready) return "Espera al ralentí con ambos frenos";
    if (!this.driveSelected)
      return "Selecciona D · " + k.up + " · Mantén el freno";
    if (p >= 0) return observe() + " sin soltar el freno";
    if (!this.released)
      return this.forward < 0.22
        ? "Vuelve a mirar al frente"
        : "Pulsa y suelta " + k.hand + " con el freno pisado";
    if (a.distance < 1.65) return "Suelta el freno · Avanza al ralentí";
    if (Math.abs(this.car.v) >= 0.012 || u.brake < 0.26)
      return "Frena ahora · " + k.brake;
    if (!this.secured)
      return "Mantén ambos frenos · " + k.brake + " y " + k.hand;
    return "Sin soltar los frenos, selecciona P";
  }
  // The demonstration issues the same selector, ignition and pedal
  // commands as the driver. Its camera waits for each rendered view.
  demo(u: Input, t: number) {
    const belt = t > 0.86,
      p = this.pending,
      c = this.car,
      a = this.attempt;
    const scan = belt && p >= 0 && (p < 3 || this.driveSelected);
    const stop = a.distance > 1.99;
    if (
      (p === 3 && !this.started) ||
      (this.ready && !this.driveSelected) ||
      (this.forward >= 0.22 && !this.released) ||
      this.secured
    )
      this.wait += step;
    else this.wait = 0;
    const brakes = (p >= 3 || p < 0) && (!this.released || stop);
    u.brake += clamp(Number(brakes) - u.brake, -4.8 * step, 4.8 * step);
    if (this.wait > 0.91) {
      if (!this.started) this.key(u, belt);
      else if (!this.driveSelected) shift(c, 1, 0);
      else if (this.secured && !c.park) {
        shift(c, 0, 0);
        c.park = true;
      }
      this.wait = 0;
      if (p < 0 && !this.released) u.hand = false;
    } else u.hand = !this.released || (stop && Math.abs(c.v) < 0.01);
    return {
      belt,
      mirror: scan && p < 3 ? ((p - 1) as Glass) : undefined,
      look: scan && p >= 3 ? (p === 3 ? -0.98 : 0.98) : 0,
    };
  }
}
export type PreparationAttempt = Preparation["attempt"];
