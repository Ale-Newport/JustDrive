import { angle, clamp, distance, type Pose, type Network } from "./network.ts";
import { cars, step, type Vehicle, type Input } from "./vehicle.ts";
import { bodyCenter } from "./contact.ts";
import { type Walker } from "./crossing.ts";
import { walkLeg } from "./walker-motion.ts";
import { rest, type Rest } from "./rest-walk.ts";
import {
  arenaCrossings,
  courtPoint,
  atCourt,
  coordinates,
  crossingU,
  cycleAxis,
  cycleLine,
  pathWidth,
  matias,
  zebra,
} from "./matias.ts";

export type Rider = Pose & {
  // Progress of the turn at the end of the track.
  turn?: number;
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

// An observer can only see one of the two outer crossings at a time.
// The pedestrian waits on the footway for approaching vehicles to stop
// or pass. All times and walking speeds are simulation parameters.
export class OuterWalks {
  person?: Walker;
  resting?: Rest;
  node?: number;
  private site?: (typeof arenaCrossings)[number];
  private entered?: number;
  private ready = 0;
  private direction = 1;
  private along = 0;
  private right = 0;
  private yaw = 0;
  private origin = { x: 0, z: 0 };
  private station(p: Pose) {
    const dx = p.x - this.origin.x,
      dz = p.z - this.origin.z;
    return dx * Math.cos(this.yaw) + dz * Math.sin(this.yaw);
  }
  private committed(p: Moving, half = 4.5) {
    const dist = distance(p, this.origin);
    if (dist > 100) return false;
    const q =
      (p.z - this.origin.z) * Math.cos(this.yaw) -
      (p.x - this.origin.x) * Math.sin(this.yaw);
    if (q < -5.3 || q > this.right + 1.4) return false;
    const d = -this.station(p),
      speed = (p.v ?? 0) * Math.cos(p.yaw - this.yaw);
    return (
      Math.abs(d) < half ||
      (d * speed > 0 &&
        Math.abs(d) < half + 0.65 * Math.abs(speed) + (speed * speed) / 6)
    );
  }
  gap(p: Moving) {
    if (!this.node || distance(p, this.origin) > 78) return Infinity;
    const cos = Math.cos(p.yaw - this.yaw);
    const d = -Math.sign(cos) * this.station(p);
    if (d <= 0 || Math.abs(cos) < 0.6) return Infinity;
    if (!this.person?.walking && this.committed(p)) return Infinity;
    // Traffic adds a standing distance of 3.1 m to its target gap.
    return d - 3.54;
  }
  riderGap(r: Rider) {
    if (!this.node || !this.site?.bike) return Infinity;
    const d = (this.along - r.u) * r.dir;
    if (d <= 0 || (!this.person?.walking && d < 3.6 + (r.v * r.v) / 5.9))
      return Infinity;
    return d - 4.58;
  }
  update(
    t: number,
    player: Moving,
    agents: Moving[],
    buses: Moving[],
    riders: Rider[],
    enabled: boolean,
  ) {
    this.resting = undefined;
    if (!enabled || (this.site && distance(player, this.origin) > 168)) {
      this.site = this.person = this.node = this.entered = undefined;
      if (!enabled) return;
    }
    if (!this.site) {
      const { u, q } = coordinates(player);
      if (Math.abs(q) > 125 || (u > 136 && u < 424)) return;
      const s = arenaCrossings[u < 136 ? 0 : 2];
      const origin = courtPoint(s, (s.lo + s.hi) * 0.5, 0);
      if (distance(origin, player) > 133) return;
      this.site = s;
      this.origin = origin;
      this.yaw = matias.yaw + s.turn;
      this.along = coordinates(courtPoint(s, (s.lo + s.hi) * 0.5, 5.7)).u;
      this.right = s.bike ? 9.42 : 4.24;
      this.direction = s.bike ? -1 : 1;
      this.ready = t + 2.35;
    }
    if (t < this.ready) {
      const q = this.direction > 0 ? -4.22 : this.right,
        { lo, hi } = this.site;
      this.resting = rest(
        {
          ...courtPoint(this.site, (lo + hi) * 0.5, q),
          yaw: this.yaw + (this.direction * Math.PI) / 2,
        },
        this.ready - 23,
        this.ready,
      );
      return;
    }
    const s = this.site;
    const duration = (this.right + 4.22) / 1.31;
    if (this.entered !== undefined && t >= this.entered + duration + 1.1) {
      this.entered = this.person = this.node = undefined;
      this.ready = t + 23;
      this.direction *= -1;
      return;
    }
    const progress =
      this.entered === undefined
        ? 0
        : clamp((t - this.entered) / duration, 0, 1);
    const q =
      -4.22 +
      (this.right + 4.22) * (this.direction > 0 ? progress : 1 - progress);
    this.person = {
      ...courtPoint(s, (s.lo + s.hi) * 0.5, q),
      yaw: this.yaw + (this.direction * Math.PI) / 2,
      distanceWalked: (this.right + 4.22) * progress,
      walking: this.entered !== undefined && progress < 1,
      progress,
    };
    walkLeg(this.person, this.right + 4.22, 1.31);
    this.node = progress < 1 ? s.node : undefined;
    if (this.entered !== undefined || t < this.ready + 0.95) return;
    if (
      this.committed(player) ||
      agents.some((p) => this.committed(p)) ||
      buses.some((p) => this.committed(p, 9))
    )
      return;
    if (
      s.bike &&
      riders.some((r) => {
        const d = (this.along - r.u) * r.dir;
        return (
          Math.abs(d) < 3.15 ||
          (d > 0 && d < 3.65 + r.v * 0.55 + (r.v * r.v) / 4.2)
        );
      })
    )
      return;
    this.entered = t;
  }
}

// Both ends of the track. The rider turns the bicycle at walking pace and
// returns along the other lane.
const ends = [38, 572],
  turnTime = 3.2;
function turnRound(r: Rider, dt: number) {
  if (r.turn === undefined) {
    if (r.dir > 0 ? r.u < ends[1] : r.u > ends[0]) return false;
    r.turn = 0;
  }
  r.turn += dt / turnTime;
  // 96 decisions span 3.2 s. Rounding just below 1 must not add
  // a decision parked on the opposite lane.
  if (r.turn > 1 - 1e-10) r.turn = 1;
  const a = cycleLine(r.u, r.dir),
    b = cycleLine(r.u, -r.dir),
    half = distance(a, b) / 2,
    // The lane for the way back is always on the left.
    k = Math.PI * r.turn;
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2;
  Object.assign(r, {
    x:
      x +
      ((a.x - b.x) / 2) * Math.cos(k) +
      half * Math.cos(a.yaw) * Math.sin(k),
    z:
      z +
      ((a.z - b.z) / 2) * Math.cos(k) +
      half * Math.sin(a.yaw) * Math.sin(k),
    yaw: a.yaw - k,
    v: (Math.PI * half) / turnTime,
  });
  r.travel += r.v * dt;
  r.lean = 0;
  if (r.turn === 1) {
    r.turn = undefined;
    r.dir = -r.dir;
  }
  return true;
}

// Use the measured cycle path between decisions too. A freewheel must
// not start propelling the rider during a braking or turning manoeuvre.
const pedalling = new WeakSet<Rider>();
export function riderStep(r: Rider, tick: number): Rider {
  const dt = (tick % 4) / 120;
  if (!dt || r.v === 0) return r;
  const next = { ...r };
  if (turnRound(next, dt)) return next;
  const ds = r.v * dt;
  next.u += ds * Math.cos(r.yaw - matias.yaw);
  Object.assign(next, cycleLine(next.u, next.dir));
  next.travel += ds;
  if (pedalling.has(r)) next.crank += ds * 1.44;
  return next;
}

// One pedestrian demand shared by both directions of the road and track.
// Track traffic stays local. The riders go up and down the same track.
export class CycleTraffic {
  outer = new OuterWalks();
  riders: Rider[] = [];
  person?: Walker;
  resting?: Rest;
  lesson?: RainLesson;
  private active = false;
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
    buses: Moving[] = [],
  ) {
    this.resting = undefined;
    this.outer.update(
      t,
      player,
      agents,
      buses,
      this.riders,
      density > 0 && !this.lesson,
    );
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
      this.riders = this.lesson
        ? [spawn(0, 279, 1), spawn(1, 386, -1)]
        : [
            spawn(0, 105, 1),
            spawn(1, 403, -1),
            spawn(2, 281, 1),
            spawn(3, 485, -1),
            spawn(4, 190, -1),
            spawn(5, 356, 1),
            spawn(6, 520, 1),
          ].slice(0, 1 + 2 * density);
      if (!this.lesson)
        this.riders = this.riders.filter((r) => distance(player, r) > 4);
    }
    const a = this.lesson?.attempt;
    if (t < this.next || this.finished)
      this.resting = rest(
        {
          ...atCourt(crossingU, this.side > 0 ? 9.35 : -4.04),
          yaw: matias.yaw - (this.side * Math.PI) / 2,
        },
        this.next - 18,
        this.finished ? Infinity : this.next,
      );
    if (!this.finished && t >= this.next) {
      const progress =
        this.entered === undefined ? 0 : clamp((t - this.entered) / 10.8, 0, 1);
      const start = this.side > 0 ? 9.35 : -4.04,
        side = start - this.side * 13.39 * progress;
      this.person = {
        ...atCourt(crossingU, side),
        yaw: matias.yaw - (this.side * Math.PI) / 2,
        distanceWalked: 13.39 * progress,
        walking: this.entered !== undefined && progress < 1,
        progress,
      };
      walkLeg(this.person, 13.39, 13.39 / 10.8);
      if (progress === 1) {
        if (a) a.clear = true;
        if (t - this.entered! > 12.2) {
          this.person = undefined;
          this.entered = undefined;
          this.side *= -1;
          this.next = t + 18;
          this.finished = !!a;
        }
      } else if (
        // Finishing a trip clears entered. Never reuse that instant as
        // the departure of the return trip, before its wait has begun.
        this.entered === undefined &&
        (!a || a.stop !== undefined || a.error)
      ) {
        const committed = (p: Moving, half = 4.35) => {
          if (distance(p, crossingPoint) > 85) return false;
          const { u, q } = coordinates(p),
            d = crossingU - u;
          if (q < -5.9 || q > 10.9) return false;
          const v = (p.v ?? 0) * Math.cos(p.yaw - matias.yaw);
          return (
            Math.abs(d) < half ||
            (d * v > 0 && Math.abs(d) < half + Math.abs(v) * 0.65 + (v * v) / 6)
          );
        };
        if (
          ((a?.stop !== undefined && !a.error) || !committed(player)) &&
          !agents.some((p) => committed(p)) &&
          !buses.some((p) => committed(p, 9)) &&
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
      if (turnRound(r, dt)) continue;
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
      gap = Math.min(gap, this.outer.riderGap(r));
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
      // Brake before the tight turnaround instead of going from
      // cruising speed to walking pace in a single simulation step.
      const toEnd = dir > 0 ? ends[1] - r.u : r.u - ends[0];
      const turnSpeed = (Math.PI * pathWidth * 0.25) / turnTime;
      const target = Math.min(
        Math.sqrt(turnSpeed ** 2 + 3.4 * Math.max(0, toEnd - 0.09)),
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
      if (r.v >= previous - 0.04 * dt) {
        r.crank += ds * 1.44;
        pedalling.add(r);
      } else pedalling.delete(r);
      r.lean += clamp(
        Math.atan2(r.v * r.v * curvature, 9.81) - r.lean,
        -dt * 0.62,
        dt * 0.62,
      );
    }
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
