import { angle, clamp, distance, type Network } from "./network.ts";
import { forecourt, slot } from "./forecourt.ts";
import { bodyCenter } from "./contact.ts";
import { local, offset } from "./parking.ts";
import { cars, shift, step, type Input, type Vehicle } from "./vehicle.ts";

const travel = 5.75;
export const success = "Marcha atrás completada";
export function reversePose() {
  const s = cars[0];
  return offset(slot, travel + (s.staticFront - 0.5) * s.base, 0);
}
export function reverseSite(net: Network) {
  const ref = offset(slot, 5.8, 0);
  const p = net.nearest(ref, 14, true);
  if (
    !p.edge ||
    net.way(p.edge)[0] !== 824199614 ||
    p.d > 0.4 ||
    distance(net.point(p.edge, p.t), ref) > 0.4
  )
    return;
  return { edge: p.edge, t: p.t };
}
export function bayGaps(c: Vehicle) {
  const s = cars[c.index],
    p = local(bodyCenter(c, s), slot);
  const yaw = angle(c.yaw - slot.yaw),
    cos = Math.abs(Math.cos(yaw)),
    sin = Math.abs(Math.sin(yaw));
  const bodyLength = s.length * cos + s.width * sin;
  const bodyWidth = s.width * cos + s.length * sin;
  // Station marks are centred on the grid. Leave both side stripes
  // and the rear stripe clear, including the corners on a yawed car.
  const side = (forecourt.pitch - bodyWidth - 0.115) * 0.5 - Math.abs(p.right);
  const front = (forecourt.depth - bodyLength) * 0.5 - p.along;
  const rear = (forecourt.depth - bodyLength - 0.115) * 0.5 + p.along;
  return {
    remaining: p.along,
    yaw,
    side,
    front,
    rear,
    inside: Math.min(side, front, rear) >= 0,
  };
}
export class ReverseBayLesson {
  attempt = {
    remaining: travel,
    yaw: 0,
    side: 0,
    front: 0,
    rear: 0,
    inside: false,
    reverse: 0,
    held: 0,
    maxSpeed: 0,
    done: false,
    error: "",
  };
  private engaged = false;
  private braking = false;
  private stopped = 0;
  check(c: Vehicle, u: Input, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    Object.assign(a, bayGaps(c));
    const speed = Math.hypot(c.v, c.side);
    a.maxSpeed = Math.max(a.maxSpeed, speed * 3.6);
    if (c.gear === -1) {
      if (!this.engaged && u.brake < 0.15)
        a.error = "Pisa el freno antes de seleccionar R";
      this.engaged = true;
      a.reverse += Math.max(0, -c.v) * step;
    }
    if (
      a.inside &&
      speed < 0.028 &&
      Math.abs(c.spin) < 0.02 &&
      (u.hand || c.park)
    )
      a.held += step;
    else a.held = 0;
    if (contact) a.error = "Hubo un contacto";
    else if (!c.on) a.error = "Motor parado";
    else if (u.gas > 0.05) a.error = "Repite sin acelerar";
    else if (a.maxSpeed > 10) a.error = "Superaste los 10 km/h";
    else if (a.remaining > travel + 0.5)
      a.error = "Avanzaste en sentido contrario";
    else if (a.rear < 0) a.error = "Rebasaste la línea de fondo";
    else if (a.side < 0 && a.remaining < forecourt.depth - 0.15)
      a.error = "Pisaste una línea lateral";
    else if (this.engaged && !c.park && c.gear !== -1)
      a.error = "Mantén R hasta detenerte y asegurar el coche";
    else if (!a.error && a.held >= 1 - 1e-8 && a.reverse > 5) a.done = true;
  }
  prompt(c: Vehicle, u: Input) {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return success;
    if (!this.engaged) return "Pisa el freno y selecciona R";
    const v = Math.abs(c.v);
    if (a.inside && v < 0.028)
      return a.held
        ? "Mantén el coche inmóvil"
        : "Selecciona P o mantén el freno de mano";
    if (u.hand) return "Pulsa y suelta el freno de mano";
    if (a.remaining < (v * v) / 12 + 0.37 * v + 0.06)
      return "Frena hasta detenerte";
    if (a.remaining > 5 && v < 0.03 && u.brake > 0.1)
      return "Suelta el freno poco a poco";
    return (
      "Retrocede sin acelerar · " +
      a.remaining.toFixed(1).replace(".", ",") +
      " m al centro"
    );
  }
  drive(c: Vehicle, u: Input, t: number) {
    const v = Math.max(0, -c.v);
    if (t > 1.15 && !this.engaged) shift(c, -1, 0);
    if (this.attempt.remaining < v * 0.15 + (v * v) / 12 + 0.05)
      this.braking = true;
    const target =
      t < 2.6 || this.braking ? 1 : clamp((v - 1.08) * 0.52, 0, 0.4);
    u.brake += clamp(target - u.brake, -4.8 * step, 4.8 * step);
    if (this.braking && Math.abs(c.v) < 0.025) this.stopped += step;
    u.hand = t < 1.88 || this.stopped > 0.88;
  }
}
export type BayAttempt = ReverseBayLesson["attempt"];
