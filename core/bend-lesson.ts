import {
  axis,
  border,
  curvature,
  lane,
  north,
  south,
  scale,
} from "./tamaraceite.ts";
import { bodyCenter, hullDistance, trafficModel } from "./contact.ts";
import { type Network, type Point } from "./network.ts";
import { offset } from "./parking.ts";
import { control, pedals } from "./road-driver.ts";
import {
  advance,
  vehicle,
  step,
  cars,
  type Input,
  type Vehicle,
} from "./vehicle.ts";
import { windAt } from "./wind.ts";

export const bendsSuccess = "Dos curvas completadas";
export type BendAttempt = {
  direction: number;
  done: boolean;
  error: string;
  maximum: number;
  entries: number[];
  clearance?: number;
  margin?: number;
  lateral: number;
};
const from = 11472,
  to = 11757;
export function bendsSite(net: Network, dir = 1) {
  return net.bends.at(dir > 0 ? from : to, dir);
}
// Find the two sustained increases in curvature of the reconstructed axis.
// Ignore the OSM transitions at the ends. Pad both entries by a car length.
function corner(a: number, b: number) {
  const samples = [];
  for (let z = a; z <= b; z += 0.5)
    if (Math.abs(curvature(z)) > 0.007) samples.push(z);
  const first = samples[0],
    last = samples[samples.length - 1];
  const peak = samples.reduce((v, z) =>
    Math.abs(curvature(v)) > Math.abs(curvature(z)) ? v : z,
  );
  return {
    start: first - 4,
    end: last + 4,
    peak,
    radius: 1 / Math.abs(curvature(peak)),
  };
}
export const corners = [corner(11545, 11605), corner(11621, 11688)];
function advice(z: number, dir: number) {
  const k = corners.findIndex((b) => z >= b.start && z <= b.end);
  const next = (dir === 1 ? corners : [corners[1], corners[0]]).find((b) =>
    dir === 1 ? b.end >= z : b.start <= z,
  );
  return {
    k,
    next,
    d: next ? (dir === 1 ? next.start - z : z - next.end) : Infinity,
  };
}
function target(z: number, dir: number) {
  const { d } = advice(z, dir);
  return d < 16 ? 5.83 : d < 28 ? 5.83 + (d - 16) * 0.136 : 7.46;
}

// Measure along the right lane, including the shoulder offsets and the
// changing tangent between the two curves. Called at display rate only.
export function remaining(z: number, end: number, dir: number) {
  const steps = Math.ceil(Math.abs(end - z) / 2);
  let total = 0,
    p = lane(z, dir);
  for (let i = 1; i <= steps; i++) {
    const q = lane(z + ((end - z) * i) / steps, dir);
    total += Math.hypot(p.x - q.x, p.z - q.z);
    p = q;
  }
  return total;
}
export class BendLesson {
  readonly attempt: BendAttempt;
  readonly actors;
  readonly other: Vehicle;
  private u = pedals();
  private timer = 0;
  private elapsed = 0;
  private last: Point;
  private started = false;
  private gap = Infinity;
  private error = 0;
  private side: number;
  constructor(
    private net: Network,
    readonly dir = 1,
  ) {
    this.side = -dir;
    this.attempt = {
      direction: dir,
      done: false,
      error: "",
      maximum: 0,
      entries: [],
      lateral: 0,
    };
    this.last = lane(dir === 1 ? from : to, dir);
    const z = dir === 1 ? to + 22 : from - 16;
    this.other = vehicle(trafficModel(0), lane(z, this.side));
    this.other.gear = 1;
    this.actors = [
      {
        ...net.bends.at(z, this.side)!,
        ...bodyCenter(this.other, cars[this.other.index]),
        v: 0,
        next: 0,
        indicator: 0,
        braking: false,
        wait: 0,
        target: 1,
        done: false,
        wheel: 0,
        chassis: { pitch: 0, roll: 0, rise: 0, rotation: [0, 0, 0, 0] },
      },
    ];
  }
  move(c: Vehicle, wet = false, water = 0, wind = 0, seed = 0) {
    this.timer += step;
    const r = this.other,
      s = cars[r.index],
      u = this.u,
      a = this.actors[0];
    if (!a) return;
    // Let the pupil prepare the vehicle without losing the meeting.
    if (!this.started && c.v < 0.72) return;
    this.started = true;
    const goal = target(r.z, this.side);
    control(r, u, goal, (z) => lane(z, this.side));
    const plane = this.net.contactPlane(r, a.edge, s);
    const air =
      this.net.shelter?.wind(wind, seed, this.timer, r, a.edge) ??
      windAt(wind, seed, this.timer, r);
    advance(r, u, plane, wet, true, false, air, water);
    const pos = this.net.bends.at(r.z, this.side);
    if (!pos || r.z < north + 5 || r.z > south - 5) {
      this.actors.pop();
      return;
    }
    Object.assign(a, pos, bodyCenter(r, s), {
      v: r.v,
      wheel: r.wheel,
      braking: u.brake > 0.047,
      chassis: {
        pitch: Math.atan(plane.grade + r.bodyPitch) - r.pitch,
        roll: Math.atan(plane.bank + r.bodyRoll) + r.roll,
        rise: r.bodyRise,
        rotation: r.tyres.map((k) => k.angle),
      },
    });
  }
  check(c: Vehicle, contact = false) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const s = cars[c.index],
      p = bodyCenter(c, s),
      v = c.v * 3.6;
    const { k } = advice(c.z, this.dir);
    a.maximum = Math.max(a.maximum, v);
    a.lateral = Math.max(a.lateral, Math.abs(c.ay));
    if (contact) a.error = "Repite sin tocar las barreras ni el turismo";
    else if (Math.hypot(c.x - this.last.x, c.z - this.last.z) > 0.38)
      a.error = "Recorre las dos curvas sin saltos";
    else if (v < -0.96) a.error = "Evita retroceder en la calzada";
    else if (v > 30) a.error = "Reduce antes de superar los 30 km/h";
    else if (k !== -1 && v > 25)
      a.error = "Entra a 25 km/h o menos y mantén esa velocidad en la curva";
    if (a.error) return;
    this.last = { x: c.x, z: c.z };
    const x = lane(c.z, this.dir).x;
    this.error = ((x - c.x) * this.dir) / scale(c.z);
    for (const u of [-s.length / 2, s.length / 2])
      for (const w of [-s.width / 2, s.width / 2]) {
        const q = offset(p, u, w),
          n = scale(q.z);
        const inner = (this.dir * (axis(q.z) - q.x)) / n - 0.062;
        const outer = (this.dir * (q.x - border(q.z, -this.dir))) / n - 0.069;
        a.margin = Math.min(a.margin ?? Infinity, inner, outer);
        if (inner < 0 || outer < 0) {
          a.error =
            inner < 0
              ? "Evita pisar el eje de la calzada"
              : "Mantén la carrocería dentro del borde derecho";
          return;
        }
      }
    if (k !== -1 && a.entries.length === (this.dir === 1 ? k : 1 - k))
      a.entries.push(v);
    const other = this.actors[0];
    this.gap = other
      ? hullDistance(p, s, other, cars[this.other.index])
      : Infinity;
    if (this.gap < 8) a.clearance = Math.min(a.clearance ?? Infinity, this.gap);
    if (this.dir === 1 ? c.z >= to : c.z <= from) {
      if (a.entries.length === 2 && a.clearance !== undefined) a.done = true;
      else a.error = "Repite el recorrido y el encuentro con el turismo";
    }
  }
  prompt(c: Vehicle) {
    const a = this.attempt;
    if (a.done) return bendsSuccess;
    if (a.error) return a.error;
    const { k, next, d } = advice(c.z, this.dir);
    const turn = next === corners[0] ? this.dir : -this.dir;
    const name = turn > 0 ? "Izquierda" : "Derecha";
    const tip =
      k >= 0
        ? name + " · Máx. 25"
        : next
          ? (c.v * 3.6 > 24 && d < 27 ? "Reduce" : "Máx. 30") +
            " · " +
            name.toLowerCase() +
            " a 25 en " +
            Math.ceil(
              remaining(c.z, this.dir > 0 ? next.start : next.end, this.dir),
            ) +
            " m"
          : "Salida · Máx. 30";
    return (
      tip +
      " · " +
      (Math.abs(this.error) < 0.19
        ? "Centrado"
        : (this.error > 0 ? "Derecha " : "Izquierda ") +
          Math.round(Math.abs(this.error) * 100) +
          " cm") +
      (this.gap < 30 ? " · Turismo de frente" : "")
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt;
    control(
      c,
      u,
      target(c.z, this.dir),
      (z) => lane(z, this.dir),
      t < 0.77 || !!a.error || a.done,
    );
    if (a.done || a.error) this.elapsed += step;
    return this.elapsed > 1.92;
  }
}
