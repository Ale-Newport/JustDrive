import { bodyCenter, hullDistance, trafficModel } from "./contact.ts";
import { northCentre, rowCentre } from "./home.ts";
import { angle, clamp, type Network } from "./network.ts";
import {
  hoyaBay,
  hoyaStation,
  local,
  offset,
  parkingPosition,
  type Bay,
} from "./parking.ts";
import {
  advance,
  cars,
  shift,
  step,
  vehicle,
  type Vehicle,
  type Input,
} from "./vehicle.ts";

const start = -1.32,
  target = northCentre - rowCentre;
export function mergeSite(net: Network) {
  const bay = hoyaBay(net);
  if (bay)
    return { edge: bay.edge, t: 1 - (hoyaStation - start) / net.len(bay.edge) };
}
function parked(bay: Bay, n: number, index: number) {
  const s = cars[index];
  return vehicle(
    index,
    offset(bay.center, n + (s.staticFront - 0.5) * s.base, 0),
  );
}

// Two drivers use the same controls. Switch lock by projecting the rear axle
// through the steering reversal and the second arc. No position corrections.
class PullAway {
  phase = 0;
  input: Input = { gas: 0, brake: 1, hand: true, steer: 0, clutch: 0 };
  run(
    c: Vehicle,
    bay: Bay,
    go: boolean,
    stop: boolean,
    cruise: number,
    u = this.input,
  ) {
    const s = cars[c.index],
      p = parkingPosition(c, bay);
    const x = p.right - target - s.base * 0.5 * Math.sin(p.yaw);
    const v = Math.max(0, c.v);
    const radius = s.base / Math.tan(s.steer / (1 + 0.012 * v * v));
    const reversal = (s.steer * 2) / 1.65;
    if (!this.phase && go) this.phase = 1;
    // Leave space for the front overhang along the centre line before converging on the lane centre.
    if (
      this.phase === 1 &&
      x -
        radius * (1 - Math.cos(p.yaw)) +
        v * Math.sin(p.yaw) * (reversal + 0.09) <=
        0.65
    )
      this.phase = 2;
    if (this.phase === 2 && p.yaw > (-v * (reversal * 0.25 + 0.068)) / radius)
      this.phase = 3;
    const steer =
      this.phase === 1
        ? -1
        : this.phase === 2
          ? 1
          : this.phase === 3
            ? clamp(-0.48 * x - 1.94 * p.yaw, -1, 1)
            : 0;
    const hold = !this.phase || stop;
    const error = (this.phase === 3 ? cruise : 1.28) - v;
    const gas = hold
      ? 0
      : clamp((s.auto ? 0.018 : 0.126) + 0.26 * error, 0, 0.62);
    const brake = hold ? 0.46 : clamp(-error * 0.48, 0, 0.45);
    u.steer += clamp(steer - u.steer, -step * 3.8, step * 3.8);
    u.gas += clamp(gas - u.gas, -step * 3.1, step * 3.1);
    u.brake += clamp(brake - u.brake, -step * 4.8, step * 4.8);
    u.hand = hold && v < 0.04;
  }
}
export type MergeAttempt = {
  entered: boolean;
  done: boolean;
  error: string;
  settled: number;
  maxSpeed: number;
  minimum?: number;
  gap?: number;
  lead?: number;
};
export class MergeLesson {
  readonly attempt: MergeAttempt = {
    entered: false,
    done: false,
    error: "",
    settled: 0,
    maxSpeed: 0,
  };
  readonly actors;
  readonly other;
  readonly player;
  readonly driver = new PullAway();
  readonly leadDriver = new PullAway();
  private indicating = 0;
  gap = -Infinity;
  ready = false;
  constructor(
    readonly net: Network,
    readonly bay: Bay,
  ) {
    this.player = parked(bay, start, 0);
    this.other = parked(bay, -13.1, trafficModel(0));
    shift(this.other, 1, 1, true);
    const p = bodyCenter(this.other, cars[this.other.index]);
    this.actors = [
      {
        ...p,
        edge: bay.edge,
        t: 1 - (hoyaStation + 13.1) / net.len(bay.edge),
        next: 0,
        indicator: -1,
        v: 0,
        braking: true,
        wait: 0,
        target: 1,
        done: false,
        wheel: 0,
        chassis: { pitch: 0, roll: 0, rise: 0, rotation: [0, 0, 0, 0] },
      },
    ];
  }
  move(t: number, wet = false, water = 0) {
    const c = this.other,
      s = cars[c.index],
      actor = this.actors[0];
    const d = local(actor, this.bay.center).along;
    const u = this.leadDriver.input;
    this.leadDriver.run(
      c,
      this.bay,
      t > 1.24,
      d > 29 || !!this.attempt.error,
      5.75,
    );
    const plane = this.net.contactPlane(c, this.bay.edge, s);
    advance(c, u, plane, wet, true, false, undefined, water);
    Object.assign(actor, bodyCenter(c, s), {
      v: c.v,
      wheel: c.wheel,
      chassis: {
        pitch: Math.atan(plane.grade + c.bodyPitch) - c.pitch,
        roll: Math.atan(plane.bank + c.bodyRoll) + c.roll,
        rise: c.bodyRise,
        rotation: c.tyres.map((t) => t.angle),
      },
      braking: u.brake > 0.09,
      indicator: this.leadDriver.phase === 3 ? 0 : -1,
    });
    actor.t =
      1 -
      (hoyaStation - local(actor, this.bay.center).along) /
        this.net.len(actor.edge);
  }
  clearance(c: Vehicle) {
    const parked = this.bay.parked[0],
      s = cars[c.index];
    return hullDistance(bodyCenter(c, s), s, parked, cars[parked.index]);
  }
  check(c: Vehicle, turn: number, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const p = parkingPosition(c, this.bay);
    const actor = this.actors[0],
      s = cars[this.other.index];
    const theta = angle(actor.yaw - this.bay.center.yaw);
    const tail =
      local(actor, this.bay.center).along -
      0.5 *
        (Math.abs(Math.cos(theta)) * s.length +
          Math.abs(Math.sin(theta)) * s.width);
    this.gap = tail - (this.bay.length * 0.5 - p.ahead);
    this.ready = this.gap >= 9 + Math.max(0, c.v - actor.v) * 2;
    this.indicating = turn === -1 ? this.indicating + step : 0;
    a.maxSpeed = Math.max(a.maxSpeed, 3.6 * Math.abs(c.v));
    a.minimum = Math.min(a.minimum ?? Infinity, this.clearance(c));
    const clear = p.curb >= this.bay.width;
    if (contact) a.error = "Contacto durante la salida";
    else if (
      p.along < start - 0.18 ||
      p.along > 23 ||
      p.lane < -2 * (rowCentre - this.bay.width * 0.5 - northCentre) ||
      Math.abs(p.yaw) > 1.04 ||
      p.curb < -0.05
    )
      a.error = "Fuera de la zona de práctica";
    else if (a.maxSpeed > 12) a.error = "Exceso de velocidad en la maniobra";
    else if (!a.entered && (c.dist > 0.1 || p.lane <= 0)) {
      a.lead = this.indicating;
      a.gap = this.gap;
      if (!this.ready) a.error = "Faltó esperar al turismo o dejar distancia";
      else if (this.indicating < 0.8)
        a.error = "Faltó anticipar el intermitente izquierdo";
      else a.entered = true;
    }
    if (a.entered && !a.error) {
      if (!this.ready) a.error = "Distancia insuficiente al turismo";
      else if (!clear && turn !== -1)
        a.error = "Intermitente cancelado antes de despejar la plaza";
      else if (
        clear &&
        Math.abs(p.right - target) < 0.35 &&
        Math.abs(p.yaw) < 0.09 &&
        p.along > 6 &&
        c.v > 0.72
      ) {
        a.settled += step;
        if (a.settled >= 1 && turn === 0) a.done = true;
      } else a.settled = 0;
    }
  }
  drive(c: Vehicle, u: Input, t: number) {
    const a = this.attempt;
    this.driver.run(
      c,
      this.bay,
      this.ready && this.indicating > 1.5,
      a.done || !!a.error,
      2.38,
      u,
    );
    return t > 1 && a.settled < 1.17 && !a.error ? -1 : 0;
  }
  prompt() {
    const a = this.attempt;
    if (a.error) return a.error + " · Repite la práctica";
    if (a.done) return "Incorporación completada";
    if (!this.indicating && !a.entered)
      return "Observa y señaliza a la izquierda";
    if (this.gap < 0) return "Espejo izquierdo · Deja pasar al turismo";
    if (!this.ready) return "Espera a que se aleje al menos 9 m";
    if (!a.entered)
      return this.indicating < 0.8
        ? "Mantén el intermitente"
        : "Comprueba el ángulo muerto y sal despacio";
    if (a.settled >= 1) return "Cancela el intermitente";
    return a.settled
      ? "Mantén el carril"
      : "Vigila el frontal y endereza · Máximo 12 km/h";
  }
}
