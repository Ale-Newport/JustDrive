import { cars, drivingSpec, type Vehicle } from "./vehicle.ts";
import { clamp } from "./network.ts";

export function wheelDegrees(c: Vehicle, range: number) {
  return (c.wheel * range) / (2 * cars[c.index].steer);
}
// Diagnostic torque at the handwheel before steering assist. The two
// steering axes have opposite scrub arms. The pneumatic part of the trail
// decays as the combined contact force reaches the friction circle.
// Neither the assumed lengths nor the power assistance are OEM data.
export function steeringTorque(c: Vehicle, range: number) {
  const s = drivingSpec(c);
  const midSpeed = c.v + c.spin * (s.laden?.balance?.offset ?? 0);
  const a = Math.sin(c.wheel),
    b = Math.cos(c.wheel);
  let moment = 0;
  for (let i = 0; i < 2; i++) {
    const t = c.tyres[i],
      sign = i === 0 ? -1 : 1;
    const capacity = t.load * t.grip;
    if (!(capacity > 0)) continue;
    const spare = clamp(
      1 - (t.lateral * t.lateral + t.force * t.force) / (capacity * capacity),
      0,
      1,
    );
    const speed = midSpeed - (c.spin * sign * s.track) / 2;
    const travel = Math.tanh(speed / 1.35);
    const trail = 0.015 + 0.22 * s.tread * spare * travel;
    // Reserve room for longitudinal and lateral force. Static scrub
    // opposes twisting the patch, including when travel is zero.
    const scrub =
      -0.3 *
      s.tread *
      capacity *
      Math.sqrt(spare) *
      (t.windup / 0.09) *
      Math.max(0, 1 - Math.abs(speed) / 3);
    const contact =
      (-t.lateral * trail - sign * 0.012 * t.force) * Math.abs(travel) + scrub;
    // Virtual work. Differentiate each Ackermann angle with respect to
    // the centre road-wheel angle before applying the steering ratio.
    const k = (sign * 0.5 * s.track) / s.base;
    moment += contact / ((b - k * a) ** 2 + a * a);
  }
  return (moment * s.steer) / ((Math.max(180, range) * Math.PI) / 360);
}
