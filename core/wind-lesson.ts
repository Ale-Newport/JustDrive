import { homeSite, southCentre } from "./home.ts";
import { angle, clamp, distance, type Network, type Point } from "./network.ts";
import { at, frame, central } from "./light-frame.ts";
import { bodyCenter } from "./contact.ts";
import { offset } from "./parking.ts";
import { cars, step, type Vehicle, type Input } from "./vehicle.ts";
import { relativeAir } from "./wind.ts";

const launch = 59,
  run = 110,
  lane = 3.12;

export function windSite(net: Network) {
  const n = net.nearest(at(launch, 0), 4);
  if (!n.edge || net.way(n.edge)[0] !== central.way || n.d > 1) return;
  const edge = Math.abs(n.edge),
    t = n.edge < 0 ? 1 - n.t : n.t;
  const end = frame(net.point(edge, 1));
  if (
    end.u < launch + run + 35 ||
    Math.abs(end.q) > 1 ||
    Math.abs(angle(net.segment(edge).yaw - central.yaw)) > 0.018
  )
    return;
  return { edge, t };
}

export type WindAttempt = {
  peak: number;
  speed: number;
  progress: number;
  stable: number;
  deviation: number;
  done: boolean;
  error: string;
};
export const success = "Dirección con viento completada";
export class WindLesson {
  attempt: WindAttempt = {
    peak: 0,
    speed: 0,
    progress: 0,
    stable: 0,
    deviation: 0,
    done: false,
    error: "",
  };
  private side = 0;
  check(c: Vehicle, wind: Point, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const s = cars[c.index],
      p = frame(bodyCenter(c, s), homeSite),
      delta = angle(c.yaw - homeSite.yaw);
    const half =
      0.5 *
      (s.width * Math.abs(Math.cos(delta)) +
        s.length * Math.abs(Math.sin(delta)));
    const progress = clamp(frame(c).u - launch, 0, run);
    const speed = 3.6 * c.v;
    this.side = p.q - southCentre;
    const cross = Math.abs(relativeAir(c, wind).across + c.side);
    a.peak = Math.max(a.peak, 3.6 * cross);
    a.speed = Math.max(a.speed, speed);
    a.deviation = Math.max(a.deviation, Math.abs(this.side));
    if (speed >= 18 && speed <= 30)
      a.stable += Math.max(0, progress - a.progress);
    a.progress = Math.max(a.progress, progress);
    if (contact) a.error = "Hubo un contacto";
    else if (Math.abs(this.side) + half > lane / 2 + 0.065)
      a.error = "La carrocería salió del carril";
    else if (speed > 30.1) a.error = "Superaste los 30 km/h";
    else if (speed < -2) a.error = "Avanza en el sentido del ejercicio";
    else if (progress >= run) {
      if (a.stable < 70)
        a.error = "Faltó mantener entre 18 y 30 km/h durante 70 m";
      else if (a.peak < 15) a.error = "Repite con viento lateral";
      else a.done = true;
    }
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return success;
    const hint =
      a.progress < 3
        ? "Avanza hasta 22 km/h"
        : this.side > 0.23
          ? "Corrige suavemente a la izquierda"
          : this.side < -0.23
            ? "Corrige suavemente a la derecha"
            : "Mantén el centro";
    return (
      hint +
      " · " +
      Math.ceil(run - a.progress) +
      " m · " +
      Math.min(70, Math.floor(a.stable)) +
      "/70 m entre 18 y 30 km/h"
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const s = cars[c.index],
      rear = offset(c, -s.base * s.staticFront, 0);
    const target = at(frame(rear, homeSite).u + 4.4, southCentre, homeSite);
    const err = angle(Math.atan2(target.z - rear.z, target.x - rear.x) - c.yaw);
    const steer =
      (Math.atan2(2 * s.base * Math.sin(err), distance(target, rear)) *
        (1 + 0.012 * c.v * c.v)) /
      s.steer;
    u.steer += clamp(clamp(steer, -1, 1) - u.steer, -step * 2.6, step * 2.6);
    const stop = t < 0.86 || this.attempt.done || !!this.attempt.error;
    const accel = clamp((6.3 - c.v) * 2.1, -3.3, 2.4);
    u.gas += clamp(
      (stop ? 0 : clamp(0.115 + 0.23 * accel, 0, 0.7)) - u.gas,
      -step * 3,
      step * 1.35,
    );
    u.brake += clamp(
      (stop ? 0.34 : clamp((-accel - 0.44) / 9.6, 0, 0.45)) - u.brake,
      -step * 2.7,
      step * 1.9,
    );
    u.hand = false;
  }
}
