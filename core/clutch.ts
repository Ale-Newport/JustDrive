import { clamp } from "./network.ts";

// Normalised pressure as a function of pedal travel. The inverse lets
// the parking driver command the same torque across the bite zone.
export function clutchPressure(pedal: number) {
  return clamp((0.81 - pedal) / 0.52, 0, 1) ** 1.5;
}
export function pedalAtPressure(fraction: number) {
  return 0.81 - 0.52 * clamp(fraction, 0, 1) ** (2 / 3);
}
export function coldClutch() {
  return {
    reaction: 0,
    torque: 0,
    rpm: 0,
    watts: 0,
    joules: 0,
    lining: 20,
    plate: 20,
  };
}
type Assembly = ReturnType<typeof coldClutch>;

// The friction interface is in series with a sprung, damped hub.
// Solve the hub by backward Euler. In stick the hub takes up all
// differential motion and no friction heat is created. In slip the
// pressure plate limits torque and the remaining travel heats the faces.
export function dryClutch(
  c: Assembly,
  deltaRPM: number,
  capacity: number,
  rating: number,
  speed: number,
  dt: number,
) {
  const scale = rating / 200;
  const stiffness = 315 * scale;
  const impedance = 6.9 * Math.sqrt(scale) + stiffness * dt;
  const omega = (deltaRPM * Math.PI) / 30;
  const fade = 1 - 0.58 * clamp((c.lining - 180) / 190, 0, 1);
  const max = capacity * fade;
  const requested = c.reaction + impedance * omega;
  c.torque = clamp(requested, -max, max);
  const sliding = (requested - c.torque) / impedance;
  c.reaction += dt * stiffness * (omega - sliding);
  c.rpm = max > 0 ? (sliding * 30) / Math.PI : 0;
  c.watts = Math.abs(c.torque * sliding);
  c.joules += dt * c.watts;
  // Lumped thermal capacities of friction faces and pressure plate.
  // Effective heat capacity, cooling and fade are simulator assumptions.
  const conduct = 24 * scale * (c.lining - c.plate);
  const cool = (6 + 0.54 * speed) * (c.plate - 20);
  c.lining += (dt * (c.watts * 0.4 - conduct)) / (340 * scale);
  c.plate += (dt * (c.watts * 0.6 + conduct - cool)) / (3500 * scale);
  return c.torque;
}
// Binary pedal release crosses the bite zone slowly at manoeuvring speed.
// The mapped pedal supplies its own continuous stroke.
export function digitalClutch(
  position: number,
  pressed: boolean,
  gear: number,
  speed: number,
  gas: number,
  dt: number,
) {
  if (pressed) return Math.min(1, position + 6 * dt);
  const feather =
    Math.abs(gear) === 1 &&
    Math.abs(speed) < 2.4 &&
    gas < 0.23 &&
    position <= 0.835 &&
    position > 0.47;
  // Quicker free travel, then feather as the clamp load builds.
  // Resume normal release when the vehicle is already rolling.
  const rate = !feather
    ? 1.55
    : position > 0.738
      ? 0.26
      : position > 0.58 && Math.abs(speed) < 1.46
        ? 0.125
        : 0.48;
  return Math.max(0, position - rate * dt);
}
