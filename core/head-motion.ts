import { clamp } from "./network.ts";

type Axis = { position: number; speed: number };

// Exact step of a critically damped spring with a target held over dt.
// Using simulation time keeps repeated mirror passes and pauses inert.
function follow(axis: Axis, dt: number, target: number, rate: number) {
  const displacement = axis.position - target;
  const kick = axis.speed + rate * displacement;
  const decay = Math.exp(-rate * dt);
  axis.position = target + (displacement + kick * dt) * decay;
  axis.speed = (axis.speed - rate * kick * dt) * decay;
}
export class HeadMotion {
  readonly side = { position: 0, speed: 0 };
  readonly fore = { position: 0, speed: 0 };
  private last?: number;
  update(t: number, ax: number, ay: number, active: boolean) {
    const dt = this.last === undefined ? 0 : t - this.last;
    this.last = active ? t : undefined;
    // Hard cuts to an incident, outside camera or another seat must not
    // carry the velocity from an unrelated frame across the cut.
    if (!active || dt < 0 || dt > 0.35) {
      this.side.position =
        this.side.speed =
        this.fore.position =
        this.fore.speed =
          0;
      return;
    }
    if (dt === 0) return;
    follow(this.side, dt, clamp(-ay * 0.004, -0.03, 0.03), 12.8);
    follow(this.fore, dt, clamp(-ax * 0.003, -0.024, 0.024), 14.2);
  }
}

// Deliberate motion is independent of inertial motion and camera damping.
// The eye stays behind the wheel even with the seat fully forward.
export class DriverReach {
  private weight = { position: 0, speed: 0 };
  update(held: boolean, dt: number, driving: boolean) {
    if (!driving || !Number.isFinite(dt) || dt < 0 || dt > 0.35) {
      this.weight.position = this.weight.speed = 0;
      return;
    }
    follow(this.weight, dt, Number(held), 14);
    if (!held && this.weight.position < 1e-5)
      this.weight.position = this.weight.speed = 0;
  }
  offset(look: number, seatBack: number) {
    const reach = this.weight.position;
    return {
      fore: reach * clamp(0.23 + seatBack / 100, 0, 0.2),
      side: reach * 0.065 * Math.sin(look),
    };
  }
}
