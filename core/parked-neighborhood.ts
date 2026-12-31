import type { Point } from "./network.ts";
import type { Parked } from "./parking.ts";

type Source = {
  parked: readonly Parked[];
  rowsVersion: number;
  parkedNear(p: Point, reach: number): Parked[];
};

export const parkedVisibility = 124;
const reserve = 16;
const reach = 9;

// The curated rows stay in catalogue order throughout a drive. Both
// contact resolution and the mesh pool depend on that order. Keep the
// indices even when the same model occurs in several parking spaces.
export class ParkedNeighborhood {
  readonly ids: number[] = [];
  readonly fixed: Parked[] = [];
  private readonly nearby: Parked[] = [];
  private street: Parked[] = [];
  private catalogue?: readonly Parked[];
  private x = Infinity;
  private z = Infinity;
  private rowsVersion = -1;
  revision = 0;

  update(p: Point, parked: readonly Parked[]) {
    if (
      parked === this.catalogue &&
      Math.abs(p.x - this.x) <= reserve &&
      Math.abs(p.z - this.z) <= reserve
    )
      return;
    this.catalogue = parked;
    this.x = p.x;
    this.z = p.z;
    this.revision++;
    this.rowsVersion = -1;
    this.ids.length = this.fixed.length = 0;
    for (let i = 0; i < parked.length; i++) {
      const car = parked[i];
      if (
        Math.abs(car.x - p.x) <= parkedVisibility + reserve &&
        Math.abs(car.z - p.z) <= parkedVisibility + reserve
      ) {
        this.ids.push(i);
        this.fixed.push(car);
      }
    }
  }

  // The streamed rows can change between two steps at the same pose.
  // Refresh from the window centre, then impose the exact original
  // open square around the live vehicle on every step.
  contacts(p: Point, source: Source) {
    this.update(p, source.parked);
    if (this.rowsVersion !== source.rowsVersion) {
      this.street = source.parkedNear(
        { x: this.x, z: this.z },
        reach + reserve,
      );
      this.rowsVersion = source.rowsVersion;
      this.nearby.length = 0;
      for (let i = 0; i < this.fixed.length; i++)
        this.nearby.push(this.fixed[i]);
    }
    const result = this.nearby;
    result.length = this.fixed.length;
    for (let i = 0; i < this.street.length; i++) {
      const car = this.street[i];
      if (Math.abs(car.x - p.x) < reach && Math.abs(car.z - p.z) < reach)
        result.push(car);
    }
    return result;
  }
}
