import { falla } from "../../core/formation.ts";
import { offset, type Parked } from "../../core/parking.ts";
import { rng } from "../../core/network.ts";
import { lift, type Device } from "../../core/calming.ts";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";

// Use the same signed profile for the triangles and all four contact patches.
// Station breakpoints keep corners sharp, even on a 2.5 m ramp.
export function raisedRoad(b: Batch, net: Network, d: Device, asphalt: number) {
  const c = Math.cos(d.yaw),
    s = Math.sin(d.yaw),
    w = d.halfWidth;
  const point = (u: number, v: number, h = 0): V => {
    const x = d.x + u * c - v * s,
      z = d.z + u * s + v * c;
    return [x, net.height(x, z) + 0.012 + lift(d, u) + h, z];
  };
  const white = 0xf5f2df;
  const table = d.kind === "table",
    bands = d.kind === "rumble_strip",
    prefab = d.kind === "bump";
  const n = table ? Math.ceil(d.half / 0.32) : bands ? 64 : 16;
  const stations = Array.from(
    { length: 2 * n + 1 },
    (_, i) => ((i - n) * d.half) / n,
  );
  if (table) stations.push(-d.top, d.top);
  stations.sort((x, y) => x - y);
  const cuts = [-w, 0, w];
  if (table) {
    for (const q of d.stripes)
      for (const edge of [q - 0.25, q + 0.25])
        if (Math.abs(edge) < w) cuts.push(edge);
  } else if (prefab) {
    for (let v = -w + 0.42; v < w; v += 0.42) cuts.push(v);
  } else cuts.push(-w * 0.5, w * 0.5);
  cuts.sort((x, y) => x - y);
  for (let i = 1; i < stations.length; i++) {
    const u = stations[i - 1],
      v = stations[i],
      mid = (u + v) / 2;
    if (v - u < 0.0001 || (bands && lift(d, mid) === 0)) continue;
    for (let j = 1; j < cuts.length; j++) {
      const a = cuts[j - 1],
        z = cuts[j],
        q = (a + z) / 2;
      const paint =
        table &&
        Math.abs(mid) < d.top &&
        d.stripes.some((x) => Math.abs(x - q) < 0.25);
      const color =
        paint || bands
          ? white
          : prefab
            ? Math.floor((q + w) / 0.42) % 2
              ? 0xe4b137
              : 0x292a2b
            : asphalt;
      b.quad(point(u, a), point(v, a), point(v, z), point(u, z), color);
    }
    for (const sign of [-1, 1]) {
      const q = sign * w;
      b.quad(
        point(u, q),
        point(v, q),
        point(v, q, -0.175),
        point(u, q, -0.175),
        0x57534c,
      );
    }
  }
  if (table || d.kind === "hump") {
    const oneWay = net.way(d.owner)[4];
    for (const sign of [-1, 1]) {
      if (oneWay && Math.cos(net.segment(d.owner).yaw - d.yaw) * sign > 0)
        continue;
      const centre = oneWay ? 0 : -Math.min(w, 3.2) * sign * 0.5;
      const span = (table ? d.half - d.top : d.half) * 0.82;
      for (const k of [-1, 0, 1]) {
        const v = centre + k * 0.73;
        const triangle = (t: number, side: number) =>
          point(
            sign * (d.half - 0.09 - t * span),
            v + side * 0.252 * (1 - t),
            0.009,
          );
        for (let i = 0; i < 6; i++)
          b.quad(
            triangle(i / 6, -1),
            triangle(i / 6, 1),
            triangle((i + 1) / 6, 1),
            triangle((i + 1) / 6, -1),
            white,
          );
      }
    }
  }
}

// PNOA shows parallel parking flanking the two raised crossings. Density,
// model and occupancy are deterministic scenery, independent of the imagery.
export function kerbParking(net: Network) {
  const list: Parked[] = [];
  for (const i of net.near(45935, 12215, 135)) {
    const { a } = net.segment(i),
      road = net.way(i);
    if (!falla(road, a.z)) continue;
    const random = rng(road[0] + Math.round(a.z * 10));
    for (const sign of [-1, 1]) {
      const len = net.len(i);
      for (let d = 9.6; d < len - 8; d += 6.23) {
        const index = [0, 2, 4, 5, 8, 9, 10][Math.floor(random() * 7)];
        const p = offset(
          net.point(i, d / len),
          0,
          sign * (4.24 + random() * 0.09),
        );
        if (random() > 0.74 || net.nearest(p, 8).d < 4.1) continue;
        list.push({ ...p, index, yaw: p.yaw + (sign < 0 ? Math.PI : 0) });
      }
    }
  }
  // Only the east parking band is visible along the northern park edge.
  for (const i of net.near(45867, 11120, 205)) {
    const { a } = net.segment(i);
    if (net.way(i)[0] !== 32196776 || a.z < 10962 || a.z > 11233) continue;
    const len = net.len(i),
      random = rng(317 + i);
    for (let d = 11; d < len - 9; d += 6.7) {
      const index = [0, 2, 4, 5, 8, 9][Math.floor(random() * 6)];
      const p = offset(net.point(i, d / len), 0, -4.24);
      if (random() > 0.54 || net.nearest(p, 8).d < 4.1) continue;
      list.push({ ...p, index, yaw: p.yaw + Math.PI });
    }
  }
  return list;
}
