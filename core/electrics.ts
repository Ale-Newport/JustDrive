import type { Vehicle } from "./vehicle.ts";
import { capacity, resistance, restingVolts } from "./starter.ts";

export type Switches = {
  lights: boolean;
  high: boolean;
  fog: boolean;
  wiper: boolean;
  horn: boolean;
  blink: number;
};
export function electricalState() {
  return {
    watts: 0,
    amperes: 0,
    supply: 0,
    joules: 0,
    peak: 0,
    input: 0,
    loadTorque: 0,
    idleTorque: 0,
    available: true,
    intensity: 1,
  };
}

export function safetyCircuit(brake: boolean, blink = 0) {
  return ((brake ? 16 : 0) + (blink ? (blink === 2 ? 84 : 42) : 0)) / 13.5 ** 2;
}

// Equivalent resistive loads at 13.5 V. Battery current is positive on
// discharge. The DC motor already contributes its own Ah in crank().
export function accessories(
  c: Vehicle,
  ev: boolean,
  dt: number,
  brake: boolean,
  controls?: Switches,
) {
  const a = c.starter,
    b = c.electrical;
  const lights = controls?.lights && !a.active;
  const rated =
    (lights
      ? 16 + 110 + (controls.high ? 110 : 0) + (controls.fog ? 70 : 0)
      : 0) +
    (c.gear === -1 && c.on ? 21 : 0) +
    (controls?.wiper && !a.active ? 48 : 0) +
    (controls?.horn && !a.active ? 72 : 0);
  const conductance = rated / 13.5 ** 2 + safetyCircuit(brake, controls?.blink);
  const supplyLimit = !c.on
    ? 0
    : ev
      ? 80
      : Math.min(95, Math.max(0, (c.rpm - 400) * 0.075));
  const open = restingVolts(a.charge);
  const ohms = resistance(a.charge);
  const regulated = ev ? 13.85 : 14.1;
  const minimum = conductance * open;
  let current = 0,
    volts = a.volts;
  if (supplyLimit >= minimum && c.on) {
    volts = conductance
      ? Math.min(regulated, supplyLimit / conductance)
      : regulated;
    const needed = conductance * volts;
    // Limit charging by the spare current, acceptance and remaining Ah.
    const charge = Math.min(
      Math.max(0, supplyLimit - needed),
      13,
      ((1 - a.charge) * capacity) / (0.88 * dt),
    );
    current = -charge;
    b.supply = needed + charge;
  } else {
    // At low rpm the battery supplements the alternator. Solve the
    // terminal voltage and accessory current together, including a start.
    b.supply = supplyLimit;
    if (!a.amps) volts = (open + ohms * b.supply) / (1 + ohms * conductance);
    current = conductance * volts - b.supply;
    if (current > 0 && a.charge * capacity < current * dt) {
      current = (a.charge * capacity) / dt;
      volts = conductance ? (current + b.supply) / conductance : 0;
    }
  }
  a.charge = Math.max(
    0,
    Math.min(
      1,
      a.charge - (current * dt * (current < 0 ? 0.88 : 1)) / capacity,
    ),
  );
  a.volts = volts;
  b.amperes = current + a.amps;
  b.watts = volts * volts * conductance;
  b.joules += b.watts * dt;
  b.peak = Math.max(b.peak, b.watts);
  b.input = (b.supply * volts) / (ev ? 0.92 : 0.62);
  // Shaft drag acts immediately. The idle controller opens the throttle
  // more slowly and runs out of authority above idle and at full pedal.
  b.loadTorque =
    c.on && !ev ? (b.input * 30) / (Math.PI * Math.max(400, c.rpm)) : 0;
  b.idleTorque =
    c.on && !ev
      ? b.idleTorque +
        (b.loadTorque - b.idleTorque) * (1 - Math.exp(-dt / 0.16))
      : 0;
  b.available = volts > 7 && (a.charge > 0 || c.on);
  b.intensity =
    b.available && !a.active ? Math.min(1, (volts / regulated) ** 2) : 0;
}
