import { bodyCenter, hullDistance, trafficModel } from "./contact.ts";
import { firstZ, lastZ, southbound } from "./gc23.ts";
import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { offset } from "./parking.ts";
import { inner, outer, portal, motorwayPose, nose, end } from "./ramal.ts";
import {
  advance,
  cars,
  step,
  vehicle,
  type Vehicle,
  type Input,
} from "./vehicle.ts";

export const success = "Enlace completado";
export type MotorwayAttempt = {
  done: boolean;
  error: string;
  speed: number;
  entry?: number;
  gap?: number;
  seconds?: number;
  side?: number;
};
export function motorwaySite(net: Network) {
  return net.ramp.at(11731);
}

const pedals = (): Input => ({
  gas: 0,
  brake: 0,
  hand: false,
  clutch: 0,
  steer: 0,
});
function control(
  c: Vehicle,
  u: Input,
  target: number,
  position: (z: number) => Pose,
  stop = false,
) {
  const spec = cars[c.index];
  const rear = offset(c, -spec.staticFront * spec.base, 0);
  const z = rear.z + clamp(0.81 * c.v, 5, 16) * Math.sin(c.yaw);
  const goal = position(z);
  const err = angle(Math.atan2(goal.z - rear.z, goal.x - rear.x) - c.yaw);
  const delta = Math.atan2(2 * spec.base * Math.sin(err), distance(goal, rear));
  const steering = (delta * (1 + 0.012 * c.v * c.v)) / spec.steer;
  u.steer += clamp(clamp(steering, -1, 1) - u.steer, -step * 2.7, step * 2.7);
  const accel = clamp((target - c.v) * 1.26, -3.05, 2.38);
  u.gas += clamp(
    (stop ? 0 : clamp(0.17 + 0.235 * accel, 0, 0.78)) - u.gas,
    -step * 2.6,
    step * 1.78,
  );
  u.brake += clamp(
    (stop ? 0.49 : clamp((-accel - 0.51) / 9.3, 0, 0.47)) - u.brake,
    -step * 3,
    step * 2.1,
  );
  u.hand = false;
}

export class MotorwayLesson {
  readonly attempt: MotorwayAttempt = { error: "", done: false, speed: 0 };
  readonly actors;
  readonly vehicles;
  private readonly gallery;
  private readonly inputs = [pedals(), pedals()];
  private gap = Infinity;
  private side = Infinity;
  private delta = 0;
  private elapsed = 0;
  private previous = 11731;
  private finish = 12136;

  constructor(private net: Network) {
    this.gallery = [...net.gc23.byEdge]
      .filter(([, s]) => southbound(s))
      .sort(([, a], [, b]) => firstZ(a) - firstZ(b));
    this.vehicles = [11780, 11606].map((z, j) => {
      const c = vehicle(trafficModel(j), this.at(z, j === 1));
      const spec = cars[c.index];
      c.v = j ? 21.35 : 14;
      c.gear = j ? 4 : 3;
      for (const tyre of c.tyres) tyre.omega = c.v / spec.wheel;
      c.rpm = c.tyres[0].omega * spec.ratios[c.gear] * spec.final * 9.5493;
      return c;
    });
    this.actors = this.vehicles.map((c, j) => ({
      ...this.at(c.z, j === 1),
      ...bodyCenter(c, cars[c.index]),
      v: c.v,
      next: 0,
      indicator: 0,
      braking: false,
      wait: 0,
      target: 1,
      done: false,
      wheel: 0,
      chassis: { pitch: 0, roll: 0, rise: 0, rotation: [0, 0, 0, 0] },
    }));
  }
  private at(z: number, through: boolean) {
    if (through && z < portal) {
      const [edge, s] = this.gallery.find(([, s]) => z <= lastZ(s))!;
      const t = clamp((z - firstZ(s)) / (lastZ(s) - firstZ(s)), 0, 1);
      return { ...this.net.point(edge, t, true), edge, t };
    }
    const section = this.net.ramp.at(Math.min(end, z), through)!;
    return { ...motorwayPose(z, through), ...section };
  }
  move(wet = false, water = 0) {
    for (let j = 0; j < this.actors.length; j++) {
      const c = this.vehicles[j],
        u = this.inputs[j],
        a = this.actors[j];
      const spec = cars[c.index],
        through = j === 1;
      // Vehicles leave the exercise in reverse slot order, preserving the
      // correspondence between trafficModel, the collision box and the mesh.
      if (c.z > end - 6) {
        if (j === this.actors.length - 1) this.actors.pop();
        continue;
      }
      const target = through ? 21.84 : c.z < 11994 ? 16.55 : 14.94;
      control(c, u, target, (z) => this.at(z, through));
      const plane = this.net.contactPlane(c, a.edge, spec);
      advance(c, u, plane, wet, true, false, undefined, water);
      const { t, edge } = this.at(c.z, through);
      Object.assign(a, bodyCenter(c, spec), {
        v: c.v,
        t,
        edge,
        wheel: c.wheel,
        braking: u.brake > 0.047,
        chassis: {
          pitch: Math.atan(plane.grade + c.bodyPitch) - c.pitch,
          roll: Math.atan(plane.bank + c.bodyRoll) + c.roll,
          rise: c.bodyRise,
          rotation: c.tyres.map((t) => t.angle),
        },
      });
    }
  }
  check(c: Vehicle, contact = false) {
    const a = this.attempt;
    if (a.error || a.done) return;
    const s = cars[c.index],
      p = bodyCenter(c, s);
    const [lead, passing] = this.actors;
    this.gap = lead
      ? hullDistance(p, s, lead, cars[trafficModel(0)])
      : Infinity;
    this.side = passing
      ? hullDistance(p, s, passing, cars[trafficModel(1)])
      : Infinity;
    const goal = motorwayPose(c.z);
    this.delta = (c.x - goal.x) * Math.sin(goal.yaw);
    a.speed = Math.max(a.speed, c.v * 3.6);
    if (contact) a.error = "Repite sin tocar las barreras ni otros vehículos";
    else if (c.v < -0.3) a.error = "Evita retroceder en el ramal";
    else if (c.v * 3.6 > (c.z < 11806.7 ? 60 : 80))
      a.error = "Reduce antes de superar el límite del ejercicio";
    else if (Math.abs(this.previous - c.z) > 0.5)
      a.error = "Recorre el enlace completo";
    if (a.error) return;
    this.previous = c.z;
    for (const u of [-s.length / 2, s.length / 2]) {
      for (const v of [-s.width / 2, s.width / 2]) {
        const q = offset(p, u, v);
        if (q.x < outer(q.z) + 0.1 || q.x > inner(q.z) - 0.1) {
          a.error =
            q.x > inner(q.z) - 0.1 && q.z < nose
              ? "Respeta el cebreado y el borde izquierdo"
              : "Mantén la carrocería dentro del carril derecho";
          return;
        }
      }
    }
    if (Number.isFinite(this.side))
      a.side = Math.min(a.side ?? Infinity, this.side);
    if (Number.isFinite(this.gap)) {
      a.gap = Math.min(a.gap ?? Infinity, this.gap);
      if (c.v > 1) a.seconds = Math.min(a.seconds ?? Infinity, this.gap / c.v);
      if (this.gap < c.v * 2 || this.gap < 4)
        a.error = "Deja dos segundos o más al coche de delante";
    }
    if (c.z >= nose && a.entry === undefined) {
      a.entry = c.v * 3.6;
      if (a.entry < 50)
        a.error = "Alcanza 50 km/h antes del final del cebreado";
    }
    if (c.z > this.finish && a.entry !== undefined && !a.error) a.done = true;
  }
  prompt(c: Vehicle) {
    const a = this.attempt;
    if (a.error) return a.error;
    if (a.done) return success;
    const side =
      Math.abs(this.delta) < 0.19
        ? "Centrado"
        : (this.delta > 0 ? "Derecha " : "Izquierda ") +
          Math.round(Math.abs(this.delta) * 100) +
          " cm";
    const gap = Number.isFinite(this.gap)
      ? Math.floor(this.gap) +
        " m" +
        (c.v > 2
          ? " · " +
            (Math.floor((10 * this.gap) / c.v) / 10)
              .toFixed(1)
              .replace(".", ",") +
            " s"
          : "")
      : "Despejado";
    const tip =
      this.gap < c.v * 3
        ? "Aumenta la distancia"
        : this.side < 9
          ? "Turismo a la izquierda"
          : c.z < 11806.7
            ? "Ramal · Máx. 60"
            : c.z < nose
              ? "50–80 km/h en " + Math.ceil(nose - c.z) + " m"
              : c.z < 12000
                ? "Continúa por la derecha"
                : "Sigue la curva · " + Math.ceil(this.finish - c.z) + " m";
    return tip + " · " + side + " · " + gap;
  }
  drive(c: Vehicle, u: Input, t: number) {
    const target = Math.min(c.z < 11807 ? 15.7 : 20.9, this.gap / 3.18);
    control(
      c,
      u,
      target,
      (z) => motorwayPose(z),
      t < 0.84 || !!this.attempt.error,
    );
    if (this.attempt.done || this.attempt.error) this.elapsed += step;
    return this.elapsed > 1.43;
  }
}
