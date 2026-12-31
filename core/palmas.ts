import { plan } from "./lights.ts";
import quays from "./quays.json";
import segura from "./segura.json";
import vilela from "./vilela.json";
import patios from "./patios.json";
import { strFromU8 } from "fflate";
import { clamp } from "./network.ts";

type Feature = [kind: string, osmId: number, ...xy: number[]];
export class Palmas {
  readonly layers: Record<string, Feature[]>;
  readonly city: {
    heights: Record<string, number>;
    additions: Record<string, number[][]>;
  };
  private dem: Int16Array;
  constructor(dem: Uint8Array, features: Uint8Array, buildings: Uint8Array) {
    this.layers = JSON.parse(strFromU8(features));
    this.city = JSON.parse(strFromU8(buildings));
    // Local cadastral cutouts from the pinned lp-1/OSM pair.
    const keyOf = (part: number[]) =>
      Math.floor(part[1] / 1600) * 512 + Math.floor(part[2] / 1600);
    const high = segura.high;
    const ok = this.city.additions[keyOf(high)]?.some(
      (r) => r.length === high.length && high.every((v, i) => r[i] === v),
    );
    // Require all the neighbouring lp-1 volumes. If the city layer
    // starts to supply any restored footprint, re-survey before merging.
    const sameRing = vilela.blocks.every(({ key, edges }) => {
      const restored = vilela.infill.some((r) =>
        key.every((x, j) => r[j] === x),
      );
      const local = this.city.additions[keyOf(key)] ?? [];
      return restored
        ? !local.some(
            (r) => r[1] === key[1] && r[2] === key[2] && r[0] === key[0],
          )
        : local.some(
            (r) =>
              r.length === 1 + 2 * edges.length &&
              key.every((x, j) => r[j] === x),
          );
    });
    for (const part of [
      ...(sameRing ? vilela.infill : []),
      ...patios.lugo.parts,
      ...plan.residence.parts,
      ...(ok ? segura.infill : []),
    ]) {
      const key = keyOf(part);
      (this.city.additions[key] ??= []).push(part);
    }
    this.dem = new Int16Array(dem.buffer, dem.byteOffset, dem.byteLength / 2);
    if (this.dem.length !== 3200 * 3600) throw Error("Malla MDT incompatible");
    for (let i = 0; i < this.dem.length; i += 3200)
      for (let j = i + 1; j < i + 3200; j++) this.dem[j] += this.dem[j - 1];
    // The same quays as in the terrain of the island, on this grid.
    for (const [key, runs] of Object.entries(
      quays as Record<string, number[][]>,
    )) {
      const [west, north] = key.split(/[-.]/).map((v) => 1000 * Number(v));
      for (const [first, ...run] of runs)
        for (const [n, h] of run.entries()) {
          const k = first + n,
            i = west + (k % 1001) - 6000,
            j = north + Math.floor(k / 1001);
          if (i < 0 || i >= 3200 || j >= 3600) continue;
          this.dem[j * 3200 + i] = Math.max(this.dem[j * 3200 + i], 2 * h);
        }
    }
  }
  height(x: number, z: number, coarse: number) {
    const border = Math.min(x - 38000, 54000 - x, z, 18000 - z);
    if (border <= 2.5) return coarse;
    const u = (x - 38002.5) / 5,
      v = (z - 2.5) / 5,
      col = Math.floor(u),
      row = Math.floor(v),
      i = row * 3200 + col,
      a = u - col,
      b = v - row,
      h = this.dem;
    const fine =
      ((h[i] * (1 - a) + h[i + 1] * a) * (1 - b) +
        (h[i + 3200] * (1 - a) + h[i + 3201] * a) * b) /
      20;
    const t = clamp((border - 2.5) / 160, 0, 1);
    return coarse + (fine - coarse) * t * t * (3 - 2 * t);
  }
  floors(p: number[]) {
    return this.city.heights[p.slice(1, 5).join(",")] || 0;
  }
}
