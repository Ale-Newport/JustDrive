import { parkingStrip } from "./hoya-landing.ts";
import { upperIndex } from "./alferez-sur.ts";
import { avenueEdge } from "./avenue.ts";
import { section as fondosSection } from "./fondos.ts";
import { busBays } from "./saramago.ts";
import { clamp, width, type Network, type Way } from "./network.ts";

type Axis = {
  x: number;
  z: number;
  ux: number;
  uz: number;
  length: number;
  radius: number;
};

// Dimensions of the modelled section, in metres. Only the centreline is surveyed
// via the source data. The verge and parking widths are visual estimates.
export function falla(way: Way, startZ: number) {
  return (
    (way[0] === 179223606 || way[0] === 32880550) &&
    startZ > 12133 &&
    startZ < 12270
  );
}
export function lateralSpace(way: Way, length: number, startZ = 0) {
  if (way[0] === 40890551 && startZ >= 11914.8 && startZ <= 12142.1)
    return parkingStrip;
  if (upperIndex(way[0], startZ) >= 0) return 2.28;
  if (fondosSection(way[0], startZ)) return 3.32;
  if (busBays(way, startZ)) return 2.93;
  if (falla(way, startZ)) return 2.15;
  return way[0] === 32196776 && length > 0 ? 2.21 : 0;
}
const size = 20;

function fade(t: number) {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
}

// Reduce transverse terrain artefacts while retaining the longitudinal MDT
// profile. Blend nearby axes at junctions, never project onto a bridge/tunnel.
export class Formation {
  private sectors = new Map<number, Axis[][]>();
  constructor(private net: Network) {}
  private build(cx: number, cz: number) {
    const net = this.net;
    const cells = Array.from({ length: 64 }, () => [] as Axis[]);
    for (const i of net.near(cx * 160 + 80, cz * 160 + 80, 110)) {
      const r = net.way(i),
        length = net.len(i);
      if (r[8] || length < 0.1 || r[3] === 8) continue;
      const { a, b } = net.segment(i);
      const verge = r[0] === 32196776 ? 4.85 : r[3] >= 4 ? 2.1 : 0.6;
      // Include both pavements through the Aulaga flare. With the generic
      // 6.24 m carriageway the hillside continued up through the east walk.
      const northSchool =
        r[0] === 44886592 &&
        (Math.abs(a.z - 10645.6) < 0.1 || Math.abs(a.z - 10611.9) < 0.1);
      const radius = northSchool
        ? 9.78
        : avenueEdge(r[0], a)
          ? 8.4
          : width(r) / 2 + lateralSpace(r, length, a.z) + verge;
      const axis = {
        x: a.x,
        z: a.z,
        ux: (b.x - a.x) / length,
        uz: (b.z - a.z) / length,
        length,
        radius,
      };
      const bound = radius + 6;
      for (
        let x = Math.max(
          cx * 8,
          Math.floor((Math.min(a.x, b.x) - bound) / size),
        );
        x < cx * 8 + 8 && x * size <= Math.max(a.x, b.x) + bound;
        x++
      ) {
        for (
          let z = Math.max(
            cz * 8,
            Math.floor((Math.min(a.z, b.z) - bound) / size),
          );
          z < cz * 8 + 8 && z * size <= Math.max(a.z, b.z) + bound;
          z++
        ) {
          cells[(x - cx * 8) * 8 + z - cz * 8].push(axis);
        }
      }
    }
    if (this.sectors.size >= 192)
      this.sectors.delete(this.sectors.keys().next().value!);
    this.sectors.set(cx * 512 + cz, cells);
    return cells;
  }
  height(x: number, z: number, ground: number) {
    const cx = Math.floor(x / 160),
      cz = Math.floor(z / 160);
    const cells = this.sectors.get(cx * 512 + cz) ?? this.build(cx, cz);
    const items =
      cells[
        (Math.floor(x / size) - cx * 8) * 8 + Math.floor(z / size) - cz * 8
      ];
    if (!items.length) return ground;
    let change = 0,
      weight = 0,
      blend = 0;
    for (const a of items) {
      const offset = (x - a.x) * a.ux + (z - a.z) * a.uz;
      const t = clamp(offset, 0, a.length);
      const cx = a.x + t * a.ux,
        cz = a.z + t * a.uz;
      const d2 = (x - cx) ** 2 + (z - cz) ** 2;
      if (d2 >= (a.radius + 6) ** 2) continue;
      const d = Math.sqrt(d2);
      const effect =
        fade((a.radius + 6 - d) / 6) * fade(1 - Math.abs(t - offset) / 5);
      if (effect <= 0) continue;
      const value = this.net.groundHeight(cx, cz) - ground;
      // Preserve small crossfalls. Saturate larger ones smoothly near 2%.
      const cap = d * 0.02;
      const delta = value - cap * Math.tanh(value / Math.max(1e-6, cap));
      const w = effect / ((d2 + 0.18) * (d2 + 0.18));
      weight += w;
      change += w * delta;
      blend = Math.max(blend, effect);
    }
    return weight ? ground + (change / weight) * blend : ground;
  }
}
