import type { Network } from "../../core/network.ts";
import { drivingSpec, restoreVehicle } from "../../core/vehicle.ts";
import { WheelWake } from "../../core/wheel-wake.ts";
import type { Incident } from "./state.ts";

// Incident samples are ten per second. Advance through every recorded
// contact even if a slow display skips a sample. Never re-run physics,
// interpolate a teleport or mutate a frame shared by two incidents.
export class ReplayWake {
  readonly film = new WheelWake(0.101);
  private next = 0;
  private edge: number;
  constructor(
    private net: Network,
    private incident: Incident,
  ) {
    this.edge = incident.edge;
  }
  show(index: number) {
    const { frames } = this.incident;
    if (index < 0 || index >= frames.length) return;
    if (index < this.next - 1) {
      this.next = 0;
      this.edge = this.incident.edge;
    }
    while (this.next <= index) {
      const f = frames[this.next++];
      const car = restoreVehicle(f.car);
      this.edge =
        f.controls?.edge ||
        this.net.nearest(car, 50, false, this.edge).edge ||
        this.edge;
      if (!this.edge) continue;
      this.film.step(
        this.net,
        car,
        this.edge,
        this.net.contactPlane(car, this.edge, drivingSpec(car)),
        f.time,
        f.actors,
      );
    }
  }
}
