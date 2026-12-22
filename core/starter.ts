// Equivalent DC machine referred to the crankshaft. Calibration for the
// simulator, including the reduction ratio in both torque and back EMF.
export const capacity = 55 * 3600;
export const restingVolts = (charge: number) => 11.6 + 1.08 * charge;
export const resistance = (charge: number) => 0.008 + 0.064 * (1 - charge) ** 3;
export function starterState() {
  return {
    active: false,
    firing: false,
    elapsed: 0,
    turns: 0,
    volts: 12.68,
    amps: 0,
    minVolts: 12.68,
    joules: 0,
    charge: 1,
    fault: "",
  };
}
type Motor = {
  starter: ReturnType<typeof starterState>;
  rpm: number;
  on: boolean;
  v: number;
  gear: number;
  selected: boolean;
  energy: number;
  temp: number;
};
type Spec = { ev: boolean; auto: boolean; torque: number };

function cancel(c: Motor, reason: string) {
  const a = c.starter;
  a.fault = reason;
  a.active = a.firing = c.on = false;
  a.amps = c.rpm = 0;
}
function interlock(c: Motor, spec: Spec, clutch: number, assist: boolean) {
  if (!c.gear) return "";
  if (spec.auto) return c.selected ? "Selecciona N o P" : "";
  return assist || clutch >= 0.7 ? "" : "Pisa el embrague o selecciona N";
}
export function ignition(c: Motor, spec: Spec, clutch: number, assist = false) {
  const a = c.starter;
  if (a.active) {
    cancel(c, "Arranque interrumpido");
    return;
  }
  if (c.on) {
    if (Math.abs(c.v) >= 0.1) return "Detén el vehículo antes de apagarlo";
    cancel(c, "");
    return;
  }
  if (c.energy <= 0) return spec.ev ? "Sin carga" : "Sin combustible";
  const block = interlock(c, spec, clutch, assist);
  if (block) return block;
  if (spec.ev && a.charge <= 0) return "Batería auxiliar agotada";
  if (spec.ev) {
    c.on = true;
    return;
  }
  const charge = a.charge;
  Object.assign(a, starterState(), { active: true, charge });
}
export function crank(
  c: Motor,
  spec: Spec,
  clutch: number,
  assist: boolean,
  dt: number,
  parallel = 0,
) {
  const a = c.starter;
  if (spec.ev) return;
  const resting = restingVolts(a.charge);
  if (!a.active) {
    a.amps = 0;
    a.volts = c.on ? 14.1 : resting;
    return;
  }
  const stop = interlock(c, spec, clutch, assist);
  if (stop || c.energy <= 0 || a.elapsed > 2.5) {
    cancel(
      c,
      stop ||
        (c.energy <= 0 ? "Sin combustible" : "Tiempo de arranque agotado"),
    );
    return;
  }
  a.elapsed += dt;
  if (a.elapsed < 0.06) {
    a.volts = resting;
    return;
  }
  const omega = (c.rpm * Math.PI) / 30;
  const k = 0.31,
    internal = resistance(a.charge);
  // The brake and turn lamps are still connected to the bus while
  // cranking. Use the equivalent source seen by the starter winding.
  const divisor = 1 + internal * parallel;
  a.amps = a.firing
    ? 0
    : Math.max(
        0,
        (resting / divisor - k * omega) / (internal / divisor + 0.026),
      );
  a.volts = (resting - internal * a.amps) / divisor;
  a.minVolts = Math.min(a.minVolts, a.volts);
  a.charge = Math.max(0, a.charge - (a.amps * dt) / capacity);
  a.joules += a.volts * a.amps * dt;
  if (a.volts < 7 || !a.charge) {
    cancel(c, "Tensión insuficiente para arrancar");
    return;
  }
  const inertia = spec.auto ? 0.24 : 0.13 + 0.00055 * spec.torque;
  const drag =
    (14 + 0.035 * spec.torque) *
    (1 - 0.002 * Math.max(0, Math.min(70, c.temp - 20)));
  const ripple = Math.sin(4 * Math.PI * a.turns);
  const torque =
    k * a.amps * 0.86 +
    (a.firing ? 0.34 * spec.torque : 0) -
    drag * (1 + 0.69 * ripple) -
    0.056 * omega;
  const next = Math.max(0, omega + (torque * dt) / inertia);
  a.turns += ((next + omega) * 0.5 * dt) / (2 * Math.PI);
  c.rpm = (next * 30) / Math.PI;
  if (a.turns >= 1.68 && c.rpm >= 195) a.firing = true;
  if (a.firing && c.rpm >= (spec.auto ? 810 : 670)) {
    a.active = a.firing = false;
    a.amps = 0;
    c.on = true;
  }
}
