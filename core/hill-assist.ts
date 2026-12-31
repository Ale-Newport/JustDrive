import type { Vehicle } from "./vehicle.ts";

export function hillAssistEnabled(s: { mode: number; hillAssist?: boolean }) {
  // Standard lessons and exams measure the driver's own start.
  return (
    s.hillAssist === true && (s.mode === 0 || s.mode === 1 || s.mode === 4)
  );
}

// Passive hydraulic hold. Closing a valve preserves the pressure already
// present at the wheels. It cannot raise pressure, create grip or restore
// a hot brake. The ordinary contact solver still decides if the car moves.
export function retainHillBrake(
  c: Vehicle,
  pedal: number,
  previous: number,
  slope: number,
  traction: number,
  dt: number,
) {
  c.hillHolding = false;
  const direction = c.gear;
  if (
    !c.on ||
    c.park ||
    Math.abs(direction) !== 1 ||
    c.v !== 0 ||
    c.side !== 0 ||
    c.spin !== 0 ||
    slope * direction < 0.245 ||
    (traction - slope) * direction > 0.13
  ) {
    c.hillTime = 0;
    return;
  }
  // Arm only on a deliberate brake application. Do not restart the
  // countdown from the residual line pressure after lifting the foot.
  if (pedal >= 0.15 && pedal >= previous) {
    c.hillTime = 1.5;
  } else if (c.hillTime > 0 && c.pressure < previous) {
    c.hillTime = Math.max(0, c.hillTime - dt);
    if (c.hillTime < 1e-8) c.hillTime = 0;
    c.pressure = previous;
    c.hillHolding = true;
  }
}
