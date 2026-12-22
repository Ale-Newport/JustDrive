import { angle, clamp, distance, type Pose, type Network } from "./network.ts";
import { cars, step, type Vehicle, type Input } from "./vehicle.ts";
import { bodyCenter } from "./contact.ts";
import { type Walker } from "./crossing.ts";
import {
  atCourt,
  coordinates,
  crossingU,
  cycleAxis,
  cycleLine,
  matias,
  zebra,
} from "./matias.ts";

export type Rider = Pose & {
  u: number;
  dir: number;
  id: number;
  v: number;
  travel: number;
  crank: number;
  lean: number;
};
type Moving = Pose & { v?: number };
export const riderSize = { length: 1.82, width: 0.65 };
const crossingPoint = atCourt(crossingU, 0);
function spawn(id: number, u: number, dir: number): Rider {
  return {
    ...cycleLine(u, dir),
    u,
    id,
    dir,
    v: dir > 0 ? 4.7 : 4,
    travel: 0,
    crank: id * 1.13,
    lean: 0,
  };
}

// One pedestrian demand shared by both directions of the road and track.
// Track traffic stays local. A rider leaving the coverage is retired.
export class CycleTraffic {
  riders: Rider[] = [];
  person?: Walker;
  lesson?: RainLesson;
  private active = false;
  private extra = 0;
  private serial = 0;
  private next = 0;
  private entered?: number;
  private side = 1;
  private finished = false;
  get requested() {
    return !!this.person && this.person.progress < 1;
  }
  gap(p: Pose) {
    if (!this.requested || distance(p, crossingPoint) > 90) return Infinity;
    const { u, q } = coordinates(p);
    const dir = Math.cos(p.yaw - matias.yaw);
    const remaining = (crossingU - u) * Math.sign(dir);
    return Math.abs(dir) > 0.86 && Math.abs(q) < 4.8 && remaining > 4.5
      ? remaining - 4.9
      : Infinity;
  }
  tick(
    net: Network,
    dt: number,
    t: number,
    player: Moving,
    agents: Moving[],
    density: number,
  ) {
    const { u, q } = coordinates(player);
    if (!this.lesson && (!density || u < -78 || u > 665 || Math.abs(q) > 220)) {
      if (this.active) {
        this.riders = [];
        this.person = undefined;
        this.entered = undefined;
        this.active = false;
      }
      return;
    }
    if (!this.active) {
      this.active = true;
      this.next = t + 1.4;
      this.extra = t + 14;
      this.riders = this.lesson
        ? [spawn(0, 279, 1), spawn(1, 386, -1)]
        : [
            spawn(0, 105, 1),
            spawn(1, 403, -1),
            spawn(2, 281, 1),
            spawn(3, 485, -1),
          ].slice(0, 1 + density);
      if (!this.lesson)
        this.riders = this.riders.filter((r) => distance(player, r) > 4);
      this.serial = 4;
    }
    if (!this.lesson && t >= this.extra) {
      const dir = this.serial % 2 ? -1 : 1,
        head = spawn(this.serial++, dir > 0 ? 47 : 539, dir);
      if (
        distance(head, player) > 18 &&
        this.riders.every((r) => r.dir !== dir || Math.abs(r.u - head.u) > 14)
      )
        this.riders.push(head);
      this.extra = t + 34 / density;
    }
    const a = this.lesson?.attempt;
    if (!this.finished && t >= this.next) {
      const progress =
        this.entered === undefined ? 0 : clamp((t - this.entered) / 10.8, 0, 1);
      const start = this.side > 0 ? 9.35 : -4.04,
        side = start - this.side * 13.39 * progress;
      this.person = {
        ...atCourt(crossingU, side),
        yaw: matias.yaw - (this.side * Math.PI) / 2,
        walking: this.entered !== undefined && progress < 1,
        progress,
      };
      if (progress === 1) {
        if (a) a.clear = true;
        if (t - this.entered! > 12.2) {
          this.person = undefined;
          this.entered = undefined;
          this.side *= -1;
          this.next = t + 18;
          this.finished = !!a;
        }
      }
      if (
        this.entered === undefined &&
        (!a || a.stop !== undefined || a.error)
      ) {
        const committed = (p: Moving) => {
          if (distance(p, crossingPoint) > 85) return false;
          const { u, q } = coordinates(p),
            d = crossingU - u;
          if (q < -5.9 || q > 10.9) return false;
          const v = (p.v ?? 0) * Math.cos(p.yaw - matias.yaw);
          return (
            Math.abs(d) < 4.35 ||
            (d * v > 0 && Math.abs(d) < 4.35 + Math.abs(v) * 0.65 + (v * v) / 6)
          );
        };
        if (
          ((a?.stop !== undefined && !a.error) || !committed(player)) &&
          !agents.some(committed) &&
          this.riders.every(
            (r) =>
              Math.abs(r.u - crossingU) > 3.4 &&
              ((crossingU - r.u) * r.dir < 0 ||
                Math.abs(r.u - crossingU) > 4 + r.v * 0.6 + (r.v * r.v) / 4.2),
          )
        )
          this.entered = t;
      }
    }
    for (const r of this.riders) {
      const dir = r.dir;
      const ahead = cycleLine(r.u + dir, dir),
        behind = cycleLine(r.u - dir, dir);
      const slope =
        (net.height(ahead.x, ahead.z) - net.height(behind.x, behind.z)) * 0.5;
      const curvature = angle(ahead.yaw - behind.yaw) * 0.5;
      const toStep = (crossingU - r.u) * dir;
      let gap =
        this.requested && toStep > 4.1 + (r.v * r.v) / 5.9
          ? toStep - 4.8
          : Infinity;
      for (const other of this.riders) {
        const d = (other.u - r.u) * dir;
        if (other.dir === dir && d > 0) gap = Math.min(gap, d - 3.1);
      }
      const aheadCar = (u - r.u) * dir;
      if (
        aheadCar > 0 &&
        aheadCar < 30 &&
        Math.abs(q - cycleAxis(u) - dir * 0.525) < 1.9
      )
        gap = Math.min(gap, aheadCar - 4.8);
      const target = Math.min(
        clamp(4.35 + (r.id % 3) * 0.22 - 7.5 * slope, 2.4, 5.7),
        Math.sqrt(1.7 / Math.max(0.001, Math.abs(curvature))),
        Math.sqrt(Math.max(0, 3.8 * gap)),
      );
      const previous = r.v;
      r.v += clamp(target - r.v, -dt * 3.1, dt * 1.14);
      const ds = (r.v + previous) * 0.5 * dt;
      r.u += ds * Math.cos(r.yaw - matias.yaw);
      Object.assign(r, cycleLine(r.u, dir));
      r.travel += ds;
      if (r.v >= previous - 0.04 * dt) r.crank += ds * 1.44;
      r.lean += clamp(
        Math.atan2(r.v * r.v * curvature, 9.81) - r.lean,
        -dt * 0.62,
        dt * 0.62,
      );
    }
    this.riders = this.riders.filter((r) => r.u > 46 && r.u < 540);
  }
}

export type RainAttempt = {
  margin: number;
  speed: number;
  waiting: number;
  held: number;
  clear: boolean;
  done: boolean;
  ready: boolean;
  error?: string;
  stop?: number;
};
export class RainLesson {
  readonly attempt: RainAttempt = {
    margin: 67,
    speed: 0,
    waiting: 0,
    held: 0,
    clear: false,
    done: false,
    ready: false,
  };
  check(c: Vehicle, lights: boolean, wiper: boolean, hit: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const s = cars[c.index],
      { u, q } = coordinates(bodyCenter(c, s)),
      yaw = angle(c.yaw - matias.yaw);
    const half =
      (Math.abs(Math.cos(yaw)) * s.length + Math.abs(Math.sin(yaw)) * s.width) *
      0.5;
    a.ready = lights && wiper;
    a.speed = Math.max(a.speed, Math.abs(c.v) * 3.6);
    a.margin = zebra.lo - u - half;
    if (hit) a.error = "Contacto durante el ejercicio";
    else if (!a.ready && c.dist > 0.65)
      a.error = "Faltan luces o limpiaparabrisas";
    else if (q < 0.1 || q > 3.1 || Math.abs(yaw) > 0.42)
      a.error = "Fuera del carril de aproximación";
    else if (!a.clear) {
      if (a.margin < 0) a.error = "Paso ocupado antes de tiempo";
      if (a.margin >= 0 && a.margin <= 7 && Math.hypot(c.v, c.side) < 0.06) {
        a.held += step;
        if (a.held >= 0.75 - 1e-8) {
          a.stop ??= a.margin;
          a.waiting += step;
        }
      } else {
        a.held = 0;
        if (
          a.stop !== undefined &&
          (Math.abs(c.v) > 0.4 || Math.abs(a.stop - a.margin) > 0.12)
        )
          a.error = "Reanudaste la marcha antes de que terminara el cruce";
      }
    } else if (a.stop !== undefined && u - half > zebra.hi + 1) a.done = true;
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error + " · Vuelve a intentarlo";
    if (a.done) return "Paso del Arena completado";
    if (!a.ready)
      return "Antes de arrancar · Luces de cruce y limpiaparabrisas";
    if (a.clear) return "Paso libre · Comprueba los dos lados y avanza";
    if (a.stop !== undefined) return "Mantén el freno · Espera al peatón";
    return (
      (a.margin > 24
        ? "Observa el carril bici y el paso"
        : a.margin > 7
          ? "Frena con suavidad"
          : "Detente antes de las franjas") +
      " · " +
      Math.ceil(a.margin) +
      " m"
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt;
    const { q } = coordinates(c);
    const v =
      t < 2.1 || a.done || a.error
        ? 0
        : a.clear
          ? 4.9
          : Math.min(7.5, Math.sqrt(Math.max(0, 3.2 * (a.margin - 3.95))));
    const demand = clamp((v - c.v) * 1.75, -2.5, 2.1);
    const gas = v > 0 ? clamp(0.15 + demand * 0.22, 0, 0.72) : 0;
    const brake = v === 0 ? 0.45 : clamp((-0.52 - demand) / 9.6, 0, 0.35);
    u.gas += clamp(gas - u.gas, -3 * step, 1.3 * step);
    u.brake += clamp(brake - u.brake, -2.6 * step, 1.9 * step);
    u.steer = clamp(
      0.15 * (1.56 - q) - 1.75 * angle(c.yaw - matias.yaw),
      -0.15,
      0.15,
    );
    u.hand = t < 2.1;
  }
}
