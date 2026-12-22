// Equivalent manual gearbox at the input shaft. Parameters below are
// calibration choices for the simulator. The clutch has its own heat budget.
export function inputShaft() {
  return {
    rpm: 0,
    target: 0,
    active: false,
    torque: 0,
    seconds: 0,
    joules: 0,
    last: 0,
  };
}
type Shaft = ReturnType<typeof inputShaft>;
const rpm = 30 / Math.PI;
export const inertia = 0.012;
export const coneLimit = 11.4;
export function selectRatio(s: Shaft, target: number, rolling: boolean) {
  s.target = target;
  s.active = rolling && Math.abs(target - s.rpm) > 1;
  s.last = s.torque = 0;
}

// Output speed is frozen for one 120 Hz step. Return reaction torque at the
// input, before multiplying by the gear ratio. Integrate the final partial
// step at the torque limit instead of stepping through synchronous speed.
export function synchronize(s: Shaft, target: number, dt: number) {
  s.target = target;
  s.torque = 0;
  if (!s.active) {
    s.rpm = target;
    return 0;
  }
  const slip = (target - s.rpm) / rpm,
    time = (Math.abs(slip) * inertia) / coneLimit,
    duration = Math.min(dt, time),
    delta = (Math.sign(slip) * coneLimit * duration) / inertia;
  s.torque = (delta * inertia) / dt;
  s.seconds += duration;
  const work = inertia * delta * (slip - delta * 0.5);
  s.last += work;
  s.joules += work;
  s.active = time > dt;
  s.rpm = s.active ? s.rpm + delta * rpm : target;
  return -s.torque;
}
export function neutral(
  s: Shaft,
  engine: number,
  pressure: number,
  dt: number,
) {
  s.active = false;
  s.target = s.torque = 0;
  // Viscous drag with the clutch open. A double declutch in neutral can
  // spin the shaft back up before the lower gear is selected.
  const coupling = pressure * 39;
  const rate = coupling + 0.74;
  s.rpm += ((engine * coupling) / rate - s.rpm) * -Math.expm1(-rate * dt);
}
