import { southLane } from "./home.ts";
import { bodyCenter } from "./contact.ts";
import {
  crossingAttempt,
  practiceCrossing,
  crossingPrompt,
  demonstrateCrossing,
  ParkCrossing,
} from "./crossing.ts";
import { SignalLesson } from "./light-lesson.ts";
import { central, signalSite } from "./lights.ts";
import { clamp, distance, type Network, type Pose } from "./network.ts";
import { hoyaAxis, local, offset } from "./parking.ts";
import { control } from "./road-driver.ts";
import { cars, step, type Vehicle, type Input } from "./vehicle.ts";

export const rehearsalSuccess = "Recorrido completado · Dos paradas";
export function rehearsalSite(net: Network) {
  const start = signalSite(net);
  const axis = hoyaAxis(net);
  if (start && axis) return { ...start, origin: axis.origin };
}

export class Rehearsal {
  readonly signal;
  readonly crossing;
  readonly attempt;
  private clock = 0;
  private approach?: number;
  private end?: number;
  private previous: Pose;
  private high = -Infinity;
  constructor(
    net: Network,
    private site: NonNullable<ReturnType<typeof rehearsalSite>>,
  ) {
    this.signal = new SignalLesson(net);
    this.crossing = new ParkCrossing(site.origin);
    this.previous = net.point(site.edge, site.t, true);
    const zebra = crossingAttempt();
    this.crossing.attempt = zebra;
    this.attempt = {
      signal: this.signal.attempt,
      zebra,
      done: false,
      error: "",
      maximum: 0,
      lateral: 0,
      rollback: 0,
      time: 0,
    };
  }
  // Two locally surveyed frames meet at the north end of the park. Blend
  // positions at the same northing, preserving the tangent at either end.
  private lane = (z: number) => {
    const point = (o: Pose, q: number) =>
      offset(o, (z - o.z - q * Math.cos(o.yaw)) / Math.sin(o.yaw), q);
    const a = point(central, 1.56),
      b = point(
        this.site.origin,
        southLane(
          Math.max(
            18,
            (z - this.site.origin.z) / Math.sin(this.site.origin.yaw),
          ),
        ),
      );
    const f = clamp((local(b, this.site.origin).along + 22) / 45, 0, 1);
    const k = f * f * (3 - 2 * f);
    return { x: a.x + (b.x - a.x) * k, z, yaw: a.yaw + (b.yaw - a.yaw) * k };
  };
  // The driver can take time to settle in. Keep both the visible lights
  // and approaching car at the starting phase until the latch is released.
  move(c: Vehicle, held = false) {
    if (held) return;
    this.clock += step;
    this.signal.move(this.clock);
    if (this.signal.attempt.done && local(c, this.site.origin).along >= 139)
      this.approach ??= this.clock;
    if (this.approach !== undefined)
      this.crossing.tick(this.clock - this.approach, c, this.signal.actors);
  }
  get elapsed() {
    return this.clock;
  }
  drive(c: Vehicle, u: Input) {
    const a = this.attempt;
    if (a.error || a.done) {
      control(c, u, 0, this.lane, true);
      this.end ??= this.clock;
      return this.clock - this.end > 3.7;
    }
    if (!a.signal.done) this.signal.drive(c, u, this.clock);
    else if (this.approach === undefined) control(c, u, 7.44, this.lane);
    else demonstrateCrossing(c, u, this.clock, a.zebra, this.crossing.at);
    return false;
  }
  check(c: Vehicle, contact = false) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const jump = distance(c, this.previous);
    this.previous = { x: c.x, z: c.z, yaw: c.yaw };
    if (!this.clock && !contact && jump < 0.01) return;
    a.time = this.clock;
    a.maximum = Math.max(a.maximum, Math.hypot(c.v, c.side) * 3.6);
    a.lateral = Math.max(a.lateral, Math.abs(c.ay));
    const { along } = local(c, this.site.origin);
    this.high = Math.max(this.high, along);
    a.rollback = Math.max(a.rollback, this.high - along);
    if (contact) a.error = "Contacto durante el recorrido";
    else if (jump > 0.3) a.error = "Completa el recorrido sin saltos";
    else if (a.maximum > 30) a.error = "Reduce antes de superar los 30 km/h";
    else if (a.rollback > 0.5) a.error = "Retroceso superior a medio metro";
    else if (!a.signal.done) {
      this.signal.check(c, this.clock, false);
      a.error = a.signal.error;
    } else {
      const s = cars[c.index],
        m = bodyCenter(c, s);
      // A teaching envelope only. Do not score against extrapolated markings.
      for (const d of [-0.5, 0.5])
        for (const q of [-0.5, 0.5]) {
          const corner = offset(m, d * s.length, q * s.width);
          if (Math.abs(local(corner, this.lane(corner.z)).right) > 1.65) {
            a.error = "Mantén el carril derecho";
            return;
          }
        }
      if (this.approach === undefined) return;
      practiceCrossing(a.zebra, c, this.crossing.at);
      if (a.zebra.missed)
        a.error = "Rebasaste la línea antes de que terminara el cruce";
      else if (
        !a.zebra.clear &&
        a.zebra.stop !== undefined &&
        Math.hypot(c.v, c.side) > 0.26
      )
        a.error = "Mantén el coche detenido hasta que termine el cruce";
      else a.done = a.zebra.done;
    }
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error + " · Repite la práctica";
    if (a.done) return rehearsalSuccess;
    if (!a.signal.done) return "1/2 · " + this.signal.prompt(this.clock);
    if (this.approach === undefined)
      return "Sigue recto junto al parque · Máx. 30 km/h";
    return "2/2 · " + crossingPrompt(a.zebra);
  }
  instruction() {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return "Recorrido completado";
    if (this.approach !== undefined) return "Observa el paso de peatones";
    if (a.signal.done) return "Continúa de frente junto al parque";
    return "Sigue recto hasta el semáforo";
  }
}
