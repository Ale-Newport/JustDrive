import { bodyCenter, trafficModel } from "./contact.ts";
import { rightX, firstZ, lastZ, southbound, strip } from "./gc23.ts";
import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { offset } from "./parking.ts";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";

export const success = "Paso inferior completado";
export type TunnelAttempt = {
  done: boolean;
  error: string;
  lit: number;
  speed: number;
  entered: boolean;
  minimum?: number;
  seconds?: number;
  lightsAt?: number;
};

export function tunnelSite(net: Network) {
  const n = net.nearest({ x: 46416.81, z: 11128 }, 3, true);
  if (net.gc23.byEdge.get(n.edge)?.way !== 158895466) return;
  return { edge: n.edge, t: n.t };
}

function span(p: Pose, index: number) {
  const spec = cars[index],
    center = bodyCenter(p, spec);
  const c = Math.abs(Math.cos(p.yaw)),
    s = Math.abs(Math.sin(p.yaw));
  const half = (c * spec.width + s * spec.length) * 0.5;
  return { front: center.z + half, rear: center.z - half };
}
export function sufficientGap(gap: number, speed: number) {
  return gap >= 100 || gap >= 4 * Math.max(0, speed);
}

export class TunnelLesson {
  attempt: TunnelAttempt = {
    done: false,
    error: "",
    lit: 0,
    speed: 0,
    entered: false,
  };
  actors;
  private road;
  private entry;
  private exit;
  private gap = 0;
  private toGo = 0;
  private lit = false;
  private last = 0;
  private offset = 0;
  constructor(private net: Network) {
    this.road = [...net.gc23.byEdge]
      .filter(([, s]) => southbound(s))
      .sort(([, a], [, b]) => firstZ(a) - firstZ(b));
    const s = this.road[1][1];
    this.entry = firstZ(s);
    this.exit = lastZ(s);
    this.last = this.entry;
    this.actors = [
      {
        ...this.at(11181),
        next: 0,
        indicator: 0,
        braking: false,
        v: 8.6,
        wait: 0,
        target: 1,
        done: false,
      },
    ];
  }
  private at(z: number) {
    const [edge, s] =
      this.road.find(([, s]) => z <= lastZ(s)) ?? this.road.at(-1)!;
    const t = clamp((z - firstZ(s)) / (lastZ(s) - firstZ(s)), 0, 1);
    return { ...this.net.point(edge, t, true), edge, t };
  }
  move() {
    const a = this.actors[0];
    if (!a) return;
    const target = a.z < 11308 ? 10.3 : a.z < 11404 ? 8.35 : 11.2;
    a.braking = a.v > target;
    a.v += clamp(target - a.v, -step * 1.35, step);
    const z = a.z + Math.sin(a.yaw) * a.v * step;
    if (z > 11795) this.actors.length = 0;
    else Object.assign(a, this.at(z));
  }
  check(c: Vehicle, dipped: boolean, contact = false) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const { front, rear } = span(c, c.index);
    const lead = this.actors[0];
    this.gap = lead ? span(lead, trafficModel(0)).rear - front : Infinity;
    this.toGo = this.entry - front;
    if (dipped && !this.lit) a.lightsAt = this.toGo;
    this.lit = dipped;
    a.speed = Math.max(a.speed, c.v * 3.6);
    this.offset = c.x - this.at(c.z).x;
    const spec = cars[c.index],
      p = bodyCenter(c, spec);
    if (contact) a.error = "Repite sin tocar las barreras ni otros vehículos";
    else if (c.v < -0.3) a.error = "Evita retroceder";
    else if (a.speed > 65) a.error = "Repite por debajo de 65 km/h";
    else {
      for (const u of [-spec.length / 2, spec.length / 2])
        for (const v of [-spec.width / 2, spec.width / 2]) {
          const corner = offset(p, u, v);
          const s = this.road.find(([, s]) => corner.z <= lastZ(s))?.[1];
          if (
            !s ||
            Math.abs(corner.x - rightX(s, corner.z)) >
              strip(s, corner.z).lane / 2
          ) {
            a.error = "Mantén el coche en el carril derecho";
            return;
          }
        }
      if (front >= this.entry && rear <= this.exit) {
        a.entered = true;
        const progress = Math.min(this.exit, front);
        if (!dipped || a.lightsAt === undefined || a.lightsAt < 0)
          a.error = "Usa las luces de cruce desde antes de entrar hasta salir";
        else if (!sufficientGap(this.gap, c.v))
          a.error = "Deja al menos 4 s o 100 m al vehículo anterior";
        else {
          a.lit += Math.max(0, progress - this.last);
          this.last = Math.max(progress, this.last);
        }
        if (Number.isFinite(this.gap)) {
          a.minimum = Math.min(a.minimum ?? Infinity, this.gap);
          if (c.v > 1)
            a.seconds = Math.min(a.seconds ?? Infinity, this.gap / c.v);
        }
      }
      if (
        rear > this.exit + 24 &&
        a.entered &&
        !a.error &&
        a.lit >= this.exit - this.entry - 0.1
      )
        a.done = true;
    }
  }
  prompt(c: Vehicle, key: string) {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return success;
    if (!this.lit && !a.entered)
      return (
        "Enciende las luces de cruce · " +
        key +
        " · " +
        Math.ceil(this.toGo) +
        " m"
      );
    const direction =
      Math.abs(this.offset) > 0.27
        ? this.offset > 0
          ? "Derecha"
          : "Izquierda"
        : "Centrado";
    const gap =
      this.gap < 200
        ? Math.floor(this.gap) +
          " m" +
          (c.v > 1
            ? " · " +
              (Math.floor((10 * this.gap) / c.v) / 10)
                .toFixed(1)
                .replace(".", ",") +
              " s"
            : "")
        : "Vía despejada";
    const action =
      this.gap < 100 && this.gap < c.v * 5
        ? "Aumenta la separación"
        : !a.entered
          ? "Entrada en " + Math.ceil(this.toGo) + " m"
          : c.z < this.exit
            ? "Mantén las luces"
            : "Continúa recto";
    return action + " · " + direction + " · " + gap;
  }
  drive(c: Vehicle, u: Input, t: number) {
    const spec = cars[c.index];
    const rear = offset(c, -spec.staticFront * spec.base, 0);
    const goal = this.at(rear.z + clamp(c.v * 0.88, 5, 13));
    const err = angle(Math.atan2(goal.z - rear.z, goal.x - rear.x) - c.yaw);
    const steering =
      (Math.atan2(2 * spec.base * Math.sin(err), distance(goal, rear)) *
        (1 + 0.012 * c.v * c.v)) /
      spec.steer;
    u.steer += clamp(clamp(steering, -1, 1) - u.steer, -step * 2.7, step * 2.7);
    const target = clamp(this.gap / 5.45, 0, 12.85);
    const accel = clamp((target - c.v) * 1.3, -3.3, 2.4);
    const stop = t < 1.12 || !!this.attempt.error;
    u.gas += clamp(
      (stop ? 0 : clamp(0.06 + 0.22 * accel, 0, 0.68)) - u.gas,
      -step * 3,
      step * 1.8,
    );
    u.brake += clamp(
      (stop ? 0.44 : clamp((-accel - 0.26) / 9.6, 0, 0.47)) - u.brake,
      -step * 2.7,
      step * 2.2,
    );
    u.hand = false;
  }
}
