import { cityBlocks, ramblasPart } from "./ramblas.ts";
import { archContours } from "./archivero-blocks.ts";
import type { Network, Point } from "./network.ts";
import {
  prevailing,
  windAt,
  pressureArm,
  pressureLead,
  type BodyWind,
} from "./wind.ts";

// Include the northern row. Without this margin the 96 m upwind
// search fades out in the middle of Juan Carlos I and the plaza.
export const shelterTiles = [
  "44_9",
  "45_9",
  "46_9",
  "44_10",
  "44_11",
  "44_12",
  "45_10",
  "45_11",
  "45_12",
  "46_10",
  "46_11",
  "46_12",
];
const x0 = 44000,
  z0 = 9000,
  side = 1500,
  rows = 2000,
  step = 2;
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
type Portal = Point & { dx: number; dz: number };

// Follow the topology rather than distance to the nearest tunnel polygon.
// An avenue on the roof of a tunnel is still open to the wind.
export class Portals {
  readonly mouths: Portal[] = [];
  private edges = new Map<number, Portal[]>();
  constructor(private net: Network) {
    const ends = new Map<number, number[]>(),
      covered = new Set<number>();
    for (let i = 1; i < net.lengths.length; i++) {
      if (net.way(i)[8] >= 0) continue;
      covered.add(net.from(i));
      covered.add(net.to(i));
    }
    for (let i = 1; i < net.lengths.length; i++) {
      for (const j of [i, -i]) {
        const n = net.from(j);
        if (covered.has(n)) ends.set(n, [...(ends.get(n) ?? []), j]);
      }
    }
    for (const [n, list] of ends) {
      if (!list.some((i) => net.way(i)[8] >= 0)) continue;
      const a = net.node(n);
      for (const i of list) {
        if (net.way(i)[8] >= 0 || net.len(i) < 0.01) continue;
        const b = net.node(net.to(i)),
          mouth = {
            ...a,
            dx: (b.x - a.x) / net.len(i),
            dz: (b.z - a.z) / net.len(i),
          };
        this.mouths.push(mouth);
        // A short approach can span multiple one-way edges. Keep both signs
        // so a reversing car samples the same continuous exposure.
        const queue = list.map((edge) => ({ edge, d: 0 }));
        const seen = new Set<number>();
        for (const { edge, d } of queue) {
          const k = Math.abs(edge);
          if (seen.has(k)) continue;
          seen.add(k);
          this.edges.set(k, [...(this.edges.get(k) ?? []), mouth]);
          const distance = d + net.len(edge);
          if (distance >= 24) continue;
          const next = net.to(edge);
          for (const e of net.near(a.x, a.z, 28)) {
            if (seen.has(e)) continue;
            if (net.from(e) === next) queue.push({ edge: e, d: distance });
            else if (net.to(e) === next) queue.push({ edge: -e, d: distance });
          }
        }
      }
    }
  }
  has(edge: number) {
    return this.edges.has(Math.abs(edge));
  }
  // Three lengths for the same portal plane. The airflow is sheltered
  // outside the tunnel, the glass crosses the lip and the road dries more
  // slowly inside it. Dedicated motorway and ramp profiles take precedence.
  factor(p: Point, edge: number) {
    return this.sample(p, edge, 8, 20);
  }
  road(p: Point, edge: number) {
    return this.sample(p, edge, 10, 11.5);
  }
  glass(p: Point, edge: number) {
    return this.sample(p, edge, 1.3, 2.1);
  }
  private sample(p: Point, edge: number, inside: number, length: number) {
    if (!edge) return 1;
    const open = this.net.way(edge)[8] < 0 ? 0 : 1;
    let d = 24,
      exposure = open;
    for (const a of this.edges.get(Math.abs(edge)) ?? []) {
      const x = p.x - a.x,
        z = p.z - a.z,
        r = Math.hypot(x, z);
      if (r >= d) continue;
      d = r;
      const along = x * a.dx + z * a.dz;
      exposure = smooth((inside - along) / length);
    }
    return exposure + (open - exposure) * smooth((d - 15) / 9);
  }
}

export class Shelter {
  private height = new Uint8Array(side * rows);
  private cache = new Map<number, number>();
  readonly portals: Portals;
  buildings = 0;
  constructor(net: Network, tiles: number[][][]) {
    this.portals = net.portals;
    const seen = new Set<string>();
    const append = (row: number[]) => {
      if (
        row.length < 7 ||
        row[1] < 439000 ||
        row[1] > 471000 ||
        row[2] < 89000 ||
        row[2] > 131000
      )
        return;
      const key = row.join(",");
      if (seen.has(key)) return;
      seen.add(key);
      // Use mapped heights or floor counts only. Unmeasured façades have
      // no aerodynamic effect, even if the renderer supplies a placeholder.
      const part = ramblasPart(row);
      if (part?.floors === 0) return;
      const height = Math.min(
        80,
        Math.round(row[0] / 10 || (net.palmas?.floors(row) ?? 0) * 3.1),
      );
      if (height < 3) return;
      const points = [];
      let low = rows,
        high = 0;
      for (let i = 1; i < row.length; i += 2) {
        const x = (row[i] / 10 - x0) / step,
          z = (row[i + 1] / 10 - z0) / step;
        low = Math.min(low, z);
        high = Math.max(high, z);
        points.push({ x, z });
      }
      const contours = archContours(row, points, (x, z) => ({
        x: (x - x0) / step,
        z: (z - z0) / step,
      }));
      let used = false;
      for (let j = Math.max(0, Math.ceil(low)); j < Math.min(rows, high); j++) {
        const cuts = [];
        for (const points of contours)
          for (let k = 0, l = points.length - 1; k < points.length; l = k++) {
            const a = points[l],
              b = points[k];
            if (a.z > j !== b.z > j)
              cuts.push(a.x + ((j - a.z) * (b.x - a.x)) / (b.z - a.z));
          }
        cuts.sort((a, b) => a - b);
        for (let k = 1; k < cuts.length; k += 2)
          for (
            let i = Math.max(0, Math.ceil(cuts[k - 1]));
            i < Math.min(side, cuts[k]);
            i++
          ) {
            const id = j * side + i;
            // The site drops towards the rear. A constant roof datum
            // exposes a taller wall downhill, even within a single slab.
            const local =
              part && net.heights
                ? Math.round(
                    part.top - net.residentHeight(x0 + i * step, z0 + j * step),
                  )
                : height;
            if (local < 3) continue;
            this.height[id] = Math.max(Math.min(80, local), this.height[id]);
            used = true;
          }
      }
      if (used) this.buildings++;
    };
    for (const tile of tiles) for (const row of cityBlocks(tile)) append(row);
    if (net.palmas)
      for (const rows of Object.values(net.palmas.city.additions))
        for (const row of rows) append(row);
  }
  private sample(i: number, j: number, index: number) {
    const key = (rows * index + j) * side + i;
    const known = this.cache.get(key);
    if (known !== undefined) return known;
    const air = prevailing(index),
      v = Math.hypot(air.x, air.z);
    if (!v) return 1;
    const dx = -air.x / v,
      dz = -air.z / v;
    let shelter = 0;
    // Five upwind rays approximate the exposed width of the street.
    // Widen the footprint further upwind. This is a training heuristic.
    for (let k = -2; k <= 2; k++) {
      let cover = 0;
      for (let d = 2; d <= 96; d += 2) {
        const w = k * (1.2 + d * 0.11);
        const x = i + Math.round((d * dx - w * dz) / step),
          z = j + Math.round((d * dz + w * dx) / step);
        const h = this.height[x + z * side];
        if (h > 0) cover = Math.max(cover, smooth(1 - d / (h * 4.8)));
      }
      shelter += (cover * (3 - Math.abs(k))) / 9;
    }
    const fade = smooth((Math.min(i, j, side - 1 - i, rows - 1 - j) - 52) / 24);
    const value = 1 - 0.73 * shelter * fade;
    this.cache.set(key, value);
    return value;
  }
  exposure(p: Point, index: number) {
    const x = (p.x - x0) / step,
      z = (p.z - z0) / step;
    if (x <= 52 || z <= 52 || x >= side - 53 || z >= rows - 53) return 1;
    const i = Math.floor(x),
      j = Math.floor(z);
    const row = (k: number) =>
      this.sample(i, k, index) * (i + 1 - x) +
      this.sample(i + 1, k, index) * (x - i);
    return row(j) * (j + 1 - z) + row(j + 1) * (z - j);
  }
  // Evaluate the same weather instant at the pressure stations of the
  // car. At a corner or a tunnel mouth one can be sheltered before the
  // other. Keep the centre sample for longitudinal drag and instruments.
  bodyWind(
    index: number,
    seed: number,
    t: number,
    p: Point & { yaw: number },
    edge: number,
    length: number,
  ): BodyWind {
    const centre = this.wind(index, seed, t, p, edge);
    if (!index) return centre;
    const dx = Math.cos(p.yaw) * length,
      dz = Math.sin(p.yaw) * length;
    const station = (u: number) =>
      this.wind(index, seed, t, { x: p.x + u * dx, z: p.z + u * dz }, edge);
    return {
      ...centre,
      nose: station(pressureLead + pressureArm),
      tail: station(pressureLead - pressureArm),
    };
  }
  wind(index: number, seed: number, t: number, p: Point, edge: number) {
    if (!index) return { x: 0, z: 0 };
    const gain = this.portals.factor(p, edge) * this.exposure(p, index);
    if (!gain) return { x: 0, z: 0 };
    const w = windAt(index, seed, t, p);
    return { x: w.x * gain, z: w.z * gain };
  }
}
