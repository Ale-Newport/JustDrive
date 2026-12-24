import { angle, clamp, distance, type Pose, type Network } from "./network.ts";
import { offset } from "./parking.ts";
import { bodyCenter } from "./contact.ts";
import { windAt } from "./wind.ts";
import { advance, cars, step, type Vehicle, type Input } from "./vehicle.ts";
export const pedals = (): Input => ({
  gas: 0,
  brake: 0,
  hand: false,
  clutch: 0,
  steer: 0,
});
export function control(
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

// School traffic uses the same fixed-step chassis solver as the player.
// The visual origin is between axles, not the integrated centre of mass.
export function trafficBody(c: Vehicle, at: { edge: number; t: number }) {
  return {
    ...at,
    ...bodyCenter(c, cars[c.index]),
    v: 0,
    next: 0,
    indicator: 0,
    braking: false,
    wait: 0,
    target: 1,
    done: false,
    wheel: 0,
    chassis: { pitch: 0, roll: 0, rise: 0, rotation: [0, 0, 0, 0] },
  };
}
export function runTrafficCar(
  net: Network,
  c: Vehicle,
  u: Input,
  actor: ReturnType<typeof trafficBody>,
  time: number,
  wet: boolean,
  water: number,
  wind: number,
  seed: number,
) {
  const spec = cars[c.index],
    plane = net.contactPlane(c, actor.edge, spec);
  const air =
    net.shelter?.bodyWind(wind, seed, time, c, actor.edge, spec.length) ??
    windAt(wind, seed, time, c);
  advance(c, u, plane, wet, true, false, air, water);
  Object.assign(actor, bodyCenter(c, spec), {
    v: c.v,
    wheel: c.wheel,
    braking: u.brake > 0.047,
    chassis: {
      pitch: Math.atan(plane.grade + c.bodyPitch) - c.pitch,
      roll: Math.atan(plane.bank + c.bodyRoll) + c.roll,
      rise: c.bodyRise,
      rotation: c.tyres.map((k) => k.angle),
    },
  });
}
