// The steering below drives the production vehicle in a regression test.
// It neither edits the player's inputs nor prescribes a manoeuvre on the street.
import { net } from "../tests/network-fixture.ts";
import { cars, vehicle, advance, gearRPM, step } from "../core/vehicle.ts";
import { pilarPoint } from "../core/pilar.ts";
import { paseo, guillermoWalk, paseoJoin } from "../core/guillermo.ts";
import { frame, at } from "../core/light-frame.ts";
import { bodyCenter } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { clamp } from "../core/network.ts";
import access from "../core/guillermo-access.json" with { type: "json" };
import survey from "../core/guillermo.json" with { type: "json" };

export const origin = {
  ...pilarPoint(...paseo(0, 0)),
  yaw: guillermoWalk.axis.yaw,
};
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const lip = access.entry[2] + access.entry[3] / 2;
const stop = Math.max(...survey.images[0].zebra.bars[1]);
const road = access.flights[0];
const end = frame(pilarPoint(...paseoJoin(0)), origin);
const q27 = road.offset + 27 * road.slope;
const slope = Math.tan(net.point(76366).yaw - origin.yaw);

// Lateral coordinate of the painted divider, including gaps and the
// connection to the ordinary road beyond the surveyed strip.
function middle(u) {
  if (u <= 27) return road.offset + road.slope * u;
  if (u < end.u) return q27 + ((u - 27) * (end.q - q27)) / (end.u - 27);
  return end.q + (u - end.u) * slope;
}

export function departure(index, wet, right, replay = false) {
  const target = right ? 76366 : -76365;
  if (!net.choices(224649).includes(target)) throw Error("Salida no conectada");
  const dest = net.point(target, 0, true),
    spec = cars[index];
  // Two different approaches in the apron. Align the right turn more
  // squarely before the stop. Starting it on the oblique centreline cuts
  // into the oncoming lane even when the tyres miss the kerb.
  // The new divider runs under the old fixed starting position. Line
  // the rear up in front of it for each body, then creep up to the bar.
  const rearOverhang = spec.length / 2 + (spec.staticFront - 0.5) * spec.base;
  const start = right
    ? { ...at(17.1, 9.94 - rearOverhang, origin), yaw: origin.yaw - 1.58 }
    : net.point(224648, 0.05, true);
  const car = vehicle(index, start);
  car.v = right ? 1 : 1.9;
  car.gear = 1;
  car.rpm = gearRPM(car, 1);
  for (const w of car.tyres) w.omega = car.v / spec.wheel;
  let hold = 0,
    braked = false,
    gap = Infinity,
    touch = 0,
    turn = false,
    divider = Infinity,
    halt = false,
    heldAtWalk = 0;
  const ink = [0, 0, 0, 0],
    trace = [];
  const corners = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ];
  for (let i = 0; i < 20 / step; i++) {
    const centre = bodyCenter(car, spec),
      f = frame(centre, origin);
    const hull = corners.map(([x, y]) =>
      frame(at((x * spec.length) / 2, (y * spec.width) / 2, centre), origin),
    );
    const margin = Math.min(hull[2].q, hull[3].q) - lip;
    const rolling = hold * step >= 1;
    if (!rolling) {
      gap = Math.min(margin, gap);
      if (margin < 1.38) braked = true;
      hold = braked && Math.abs(car.v) < 0.01 ? hold + 1 : 0;
    }
    const main = frame(centre, dest);
    turn = turn || (rolling && (right || f.q <= 3.4));
    const edge =
      main.u > 0 && f.q < 2.1
        ? target
        : net.project(car, 224648).t < 1
          ? 224648
          : 224649;
    const plane = net.contactPlane(car, edge, spec);
    if (sackCurb(car, net.way(edge)[0])) touch++;
    if (rolling)
      for (let k = 0; k < 4; k++) {
        ink[k] = Math.max(plane.patches[k].paintShare ?? 0, ink[k]);
      }
    // Cross both lanes on the left, then hold short of the pedestrian
    // crossing. On the right keep all four corners on our side throughout.
    const zebra = Math.min(...hull.map((p) => p.u)) - stop;
    if (!right && turn && zebra < 1.3) halt = true;
    if (halt) heldAtWalk = Math.abs(car.v) < 0.01 ? heldAtWalk + 1 : 0;
    const brake = (braked && !rolling) || halt;
    const done = right ? main.u > 18.5 : heldAtWalk * step >= 1;
    const nearest = Math.min(
      ...hull.map((h) => (right ? 1 : -1) * (h.q - middle(h.u))),
    );
    if (right || halt) divider = Math.min(divider, nearest);
    if (replay && (i % 6 === 0 || done))
      trace.push([
        i * step,
        f.u,
        f.q,
        wrap(car.yaw - origin.yaw),
        car.v,
        car.tyres[0].steer,
        car.tyres[1].steer,
        brake ? 1 : 0,
      ]);
    if (done)
      return {
        index,
        wet,
        right,
        seconds: i * step,
        gap,
        touch,
        divider,
        ink,
        offset: main.q,
        yaw: wrap(car.yaw - dest.yaw),
        zebra: right ? null : zebra,
        trace,
      };
    // Pure pursuit from the rear axle, easing back to the lane centre
    // once the longer bodies have cleared the inside of the right turn.
    const rear = at(-spec.staticFront * spec.base, 0, car),
      u = frame(rear, dest).u;
    const aim = frame(
      at(
        u + (right ? 3.1 : 3.35),
        right ? 1.25 * clamp((12 - u) / 5, 0, 1) : 0,
        dest,
      ),
      rear,
    );
    const steer = turn
      ? clamp(
          Math.atan2(2 * spec.base * aim.q, aim.u ** 2 + aim.q ** 2) /
            spec.steer,
          -1,
          1,
        )
      : 0;
    const drive = (1.74 - car.v) * 1.6 + plane.grade * 9.81;
    advance(
      car,
      {
        gas: brake ? 0 : clamp(0.05 + drive / 3.5, 0, 0.4),
        brake: brake ? 0.58 : clamp(-drive / 6, 0, 1),
        steer,
        clutch: 0,
        hand: false,
      },
      plane,
      wet,
      true,
      false,
      undefined,
      wet ? 3 : 0,
    );
  }
  throw Error("Salida incompleta " + JSON.stringify({ right, wet, index }));
}
