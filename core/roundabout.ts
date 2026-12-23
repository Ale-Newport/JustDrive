import { feria } from "./feria.ts";
import { path } from "./ring-lanes.ts";
import {
  yieldLine,
  centre,
  divider,
  island,
  uv,
  ringWay,
  inJunction,
} from "./lazaro.ts";
import { bodyCenter, resolveContact, type Contact } from "./contact.ts";
import plan from "./lazaro.json";
import { angle, clamp, distance, type Network, type Pose } from "./network.ts";
import { offset, local, wheelExtent } from "./parking.ts";
import { cars, step, type Input, type Vehicle } from "./vehicle.ts";

// Count junctions with a legal non-circulating continuation from entry.
// The entry node itself isn't a passed exit.
export function itineraryExit(net: Network, route: number[], start: number) {
  let n = 0;
  for (let i = start; i < route.length - 1 && net.way(route[i])[9]; i++) {
    if (net.choices(route[i]).some((j) => !net.way(j)[9])) n++;
    if (!net.way(route[i + 1])[9])
      return { number: n, road: net.way(route[i + 1]) };
  }
}
export function ringSite(net: Network) {
  const p = net.nearest(uv(0, -53), 6, true);
  if (!p.edge || net.way(p.edge)[0] !== 756782663) return;
  const entry = net.choices(p.edge).find((j) => net.way(j)[0] === 756782663);
  if (entry && net.choices(entry).some((j) => net.way(j)[0] === ringWay))
    return { edge: p.edge, t: p.t };
}

// Model the raised kerb at the tyre, allowing bumper overhang.
// The contact normal varies continuously around the circle.
export function constrainIsland(c: Vehicle) {
  return circularCurb(c, centre, island) ?? circularCurb(c, feria, feria.kerb);
}
function circularCurb(
  c: Vehicle,
  centre: { x: number; z: number },
  island: number,
) {
  if (distance(c, centre) > island + 4) return;
  const spec = cars[c.index];
  let deepest: Contact | undefined;
  for (let i = 0; i < 4; i++) {
    const p = offset(
      c,
      ((i < 2 ? 1 : 0) - spec.staticFront) * spec.base,
      ((i % 2 ? 1 : -1) * spec.track) / 2,
    );
    const r = distance(p, centre);
    if (r < 1e-6) continue;
    const nx = (p.x - centre.x) / r,
      nz = (p.z - centre.z) / r;
    const penetration =
      island -
      r +
      wheelExtent(
        spec,
        c.yaw + c.tyres[i].steer - Math.atan2(nz, nx) + Math.PI / 2,
      );
    if (penetration > (deepest?.depth ?? 0))
      deepest = {
        nx,
        nz,
        depth: penetration,
        lever: (p.x - c.x) * nz - (p.z - c.z) * nx,
      };
  }
  if (deepest) return resolveContact(c, deepest, { ...centre, yaw: 0 });
}

const reference = path([
  [
    [1.63, -56],
    [1.3, -43],
    [0.56, -32],
    [4.2, -20],
  ],
  [
    [4.2, -20],
    [5.3, -16.3],
    [5, -11.6],
    [7.2, -9.45],
  ],
  [
    [7.2, -9.45],
    [10.5, -6.9],
    [11.9, -4],
    [11.9, 0],
  ],
  [
    [11.9, 0],
    [11.9, 4],
    [10.5, 6.9],
    [7.2, 9.45],
  ],
  [
    [7.2, 9.45],
    [4.5, 11.55],
    [4.25, 15.1],
    [3.3, 20],
  ],
  [
    [3.3, 20],
    [1.65, 28],
    [1.95, 39],
    [1.85, 52],
  ],
]);
const passing = path([
  [
    [-46, -3.1],
    [-29, -4.2],
    [-17, -3.5],
    [-10, -6.9],
  ],
  [
    [-10, -6.9],
    [-6.6, -9.5],
    [-5.5, -11.9],
    [0, -11.9],
  ],
  [
    [0, -11.9],
    [5, -11.9],
    [6.3, -9.8],
    [13, -9.3],
  ],
  [
    [13, -9.3],
    [25, -9],
    [75, -12],
    [148, -16],
  ],
]);

export function ringAttempt() {
  return {
    entered: false,
    passed: false,
    signalled: false,
    exterior: true,
    done: false,
    error: "",
    waiting: 0,
  };
}
export type RingAttempt = ReturnType<typeof ringAttempt>;

export class RingLesson {
  attempt = ringAttempt();
  private previousTurn = 0;
  private progress = 0;
  private travel = 0;
  private started = false;
  actor = {
    ...passing(0),
    edge: 0,
    next: 0,
    t: 0,
    indicator: 0,
    braking: false,
    v: 0,
    wait: 0,
    target: 1,
    done: false,
  };
  get clear() {
    return local(this.actor, centre).right > 11.8;
  }
  move(c: Vehicle) {
    const { along } = local(c, centre);
    this.started ||= along > -45;
    const a = this.actor;
    if (!this.started) return;
    a.v = Math.min(5.3, a.v + step * 2.7, Math.max(0, 177 - this.travel));
    this.travel += a.v * step;
    const p = passing(this.travel);
    const { right } = local(p, centre);
    Object.assign(a, p, {
      indicator: right > -3 && right < 19 ? 1 : 0,
      braking: this.travel > 172,
    });
  }
  check(c: Vehicle, turn: number, contact: boolean) {
    const a = this.attempt;
    if (a.done || a.error) return;
    const spec = cars[c.index],
      p = bodyCenter(c, spec);
    const { along: v, right: u } = local(p, centre);
    const r = distance(p, centre),
      heading = angle(c.yaw - centre.yaw);
    // Signed distance to the oblique dashed line, using the foremost
    // corner along its normal, even if the driver is already turning.
    const d =
      (v - yieldLine.v) * Math.cos(yieldLine.angle) -
      (u - yieldLine.u) * Math.sin(yieldLine.angle);
    const nose =
      d +
      0.5 *
        (Math.abs(Math.cos(heading + yieldLine.angle)) * spec.length +
          Math.abs(Math.sin(heading + yieldLine.angle)) * spec.width);
    const indicate = turn === 1 && this.previousTurn !== 1;
    this.previousTurn = turn;
    if (contact) a.error = "Contacto durante la maniobra";
    else if (!a.entered) {
      if (v < -70 || u > 11 || u < -1.5) a.error = "Fuera del acceso de Hoya";
      if (!this.clear) {
        if (nose > 0) a.error = "Entrada antes de que pasara el vehículo";
        if (nose > -8 && Math.abs(c.v) < 0.1) a.waiting += step;
      } else if (d > 0) {
        if (u < 3 || u > 10) a.error = "Entrada fuera del carril indicado";
        else a.entered = true;
      }
    } else {
      if (r < divider) a.exterior = false;
      if (u > 15.5 || u < -2 || v < -17 || (!a.passed && v > 4))
        a.error = "Desvío de la segunda salida";
      if (u > 8 && v > -4 && v < 4) a.passed = true;
      if (a.passed && v < 11) {
        if (indicate) a.signalled = true;
        if (turn !== 1) a.signalled = false;
      }
      if (a.passed && v > 21) {
        if (u < 0.5 || u > 5.6 || Math.abs(heading) > 0.52)
          a.error = "Salida fuera del carril indicado";
        else if (!a.exterior) a.error = "No se mantuvo el carril exterior";
        else if (!a.signalled) a.error = "Faltó indicar la segunda salida";
        else if (!a.error) a.done = true;
      }
    }
  }
  prompt(c: Vehicle) {
    const a = this.attempt;
    if (a.error) return a.error + " · Repite la práctica";
    if (a.done) return "Segunda salida completada · Cancela el intermitente";
    if (a.passed)
      return a.signalled
        ? "Sal por la derecha · Atención al paso"
        : "Indica a la derecha · Segunda salida";
    if (a.entered) return "Mantén el exterior · Deja atrás la primera salida";
    if (this.clear) return "Comprueba la izquierda y entra por el exterior";
    return local(c, centre).along < -32
      ? "Reduce · Toma la segunda salida"
      : "Cede el paso al vehículo de la izquierda";
  }
  drive(c: Vehicle, u: Input, t: number) {
    const s = cars[c.index],
      rear = offset(c, -s.staticFront * s.base, 0);
    while (
      this.progress < 105 &&
      distance(rear, reference(this.progress + 0.1)) <
        distance(rear, reference(this.progress))
    )
      this.progress += 0.1;
    const aim = reference(this.progress + 3.45);
    const error = angle(Math.atan2(aim.z - rear.z, aim.x - rear.x) - c.yaw);
    const steer =
      (Math.atan2(2 * s.base * Math.sin(error), distance(rear, aim)) *
        (1 + 0.012 * c.v * c.v)) /
      s.steer;
    u.steer += clamp(clamp(steer, -1, 1) - u.steer, -step * 2.6, step * 2.6);
    const { along: v } = local(c, centre);
    const target =
      t < 0.6 || this.attempt.done || this.attempt.error
        ? 0
        : !this.clear
          ? Math.min(7.5, Math.sqrt(Math.max(0, 3.8 * (-v - 18.35))))
          : v < 14
            ? 3.7
            : 5;
    const accel = clamp((target - c.v) * 1.8, -2.5, 2.4);
    u.gas += clamp(
      (target > 0 ? clamp(0.17 + 0.21 * accel, 0, 0.76) : 0) - u.gas,
      -step * 3,
      step * 1.35,
    );
    u.brake += clamp(
      (target === 0 ? 0.41 : clamp((-accel - 0.76) / 9.6, 0, 0.45)) - u.brake,
      -step * 2.7,
      step * 1.9,
    );
    u.hand = (t < 1.6 || (this.clear && c.v < 0.1)) && u.gas < 0.46;
    return this.attempt.passed && !this.attempt.done ? 1 : 0;
  }
}

// Reconcile the six zebra crossings with the width of the local model.
// Keep the original node and timing so both directions share the same walker.
export function onStripes(p: Pose, id: number, t: number) {
  if (!inJunction(id, p)) return;
  const { along: v, right: u } = local(p, centre);
  const side =
    Math.abs(u) > Math.abs(v) ? (u > 0 ? "W" : "E") : v > 0 ? "S" : "N";
  const lateral = side === "W" || side === "E";
  const stripe = plan.crossings.find(
    (c) => c.side === side && (!lateral || v < 0 === c.first < 0),
  );
  if (!stripe) return;
  const rot = lateral ? centre.yaw : centre.yaw + Math.PI / 2;
  const dir = Math.cos(p.yaw + Math.PI / 2 - rot) > 0 ? 1 : -1;
  const station =
    (stripe.first + stripe.last) / 2 +
    (t - 0.5) * dir * (stripe.last - stripe.first + 3.1);
  return {
    ...(lateral ? uv(stripe.station, station) : uv(station, stripe.station)),
    yaw: rot + (dir < 0 ? Math.PI : 0),
    distanceWalked: t * (stripe.last - stripe.first + 3.1),
  };
}

export function approachLane(net: Network, i: number, t: number) {
  const p = net.point(i, t, true),
    id = net.way(i)[0];
  if (!inJunction(id, p, 37)) return p;
  const { along: v, right: u } = local(p, centre);
  if (id === ringWay) {
    const a = Math.atan2(u, -v);
    return {
      ...uv(11.9 * Math.sin(a), -11.9 * Math.cos(a)),
      yaw: centre.yaw + Math.PI / 2 - a,
    };
  }
  if (id !== 756782663 && id !== 40890551) return p;
  const f = clamp((32 - Math.abs(v)) / 20, 0, 1);
  const side = Math.sign(Math.cos(p.yaw - centre.yaw));
  return {
    ...uv(u + side * f * f * (3 - 2 * f) * (v < 0 ? 4.6 : 2.5), v),
    yaw: p.yaw - Math.sign(side * v) * 0.27 * Math.sin(f * Math.PI),
  };
}
