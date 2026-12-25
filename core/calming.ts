import { lateralSpace } from "./formation.ts";
import devices from "./calming.json";
import {
  angle,
  clamp,
  distance,
  width,
  type Network,
  type Point,
} from "./network.ts";
import type { Patch } from "./surface.ts";

export type Device = Point & {
  id: number;
  node: number;
  kind: string;
  yaw: number;
  halfWidth: number;
  half: number;
  top: number;
  owner: number;
  stripes: number[];
};

// FOM/3053/2008, §3.3.2, is a reference for plausible dimensions. Neither
// OSM nor an orthophoto gives a measured vertical profile for these streets.
export function indexDevices(net: Network) {
  const edges = new Map<number, Device[]>(),
    nodes = new Map<number, Device>();
  for (const row of devices) {
    // A crossing that the photographs moved takes its device along.
    const moved = net.shifted.get(
      `${Math.round(row.x * 10)},${Math.round(row.z * 10)}`,
    );
    const raw = moved === undefined ? row : { ...row, ...net.node(moved) };
    const arms: number[] = [];
    for (const i of net.near(raw.x, raw.z, 1)) {
      if (!raw.ways.includes(net.way(i)[0])) continue;
      for (const signed of [i, -i])
        if (distance(net.node(net.from(signed)), raw) < 0.15) arms.push(signed);
    }
    if (arms.length !== 2) continue;
    const [a, b] = arms,
      node = net.from(a);
    const wa = net.way(a),
      wb = net.way(b);
    if (net.from(b) !== node || wa[8] || wb[8] || wa[9] || wb[9]) continue;
    const direction = net.segment(-a).yaw,
      bend = angle(net.segment(b).yaw - direction);
    if (Math.abs(bend) > 0.45) continue;
    const limit = Math.max(wa[7], wb[7]) || 30;
    const ramp = limit <= 30 ? 1 : limit <= 40 ? 1.5 : 2.5;
    const { id, kind, observed } = raw,
      yaw = observed?.yaw ?? direction + bend / 2;
    const top = observed ? (observed.to - observed.from) / 2 : 2;
    const half =
      kind === "table"
        ? top + ramp
        : kind === "hump"
          ? 2
          : kind === "bump"
            ? limit < 50
              ? 0.6
              : 0.3
            : 1.6;
    const shift = observed ? (observed.from + observed.to) / 2 : 0;
    // Keep a full wheelbase margin for changes of the nearest road. Do not
    // extrapolate a platform into a junction or onto an unrelated street.
    if (Math.min(net.len(a), net.len(b)) < half + 2.25 + Math.abs(shift))
      continue;
    const halfWidth =
      Math.min(width(wa), width(wb)) * 0.5 +
      (observed
        ? lateralSpace(wa, net.len(a), net.segment(Math.abs(a)).a.z)
        : 0);
    const stripes: number[] = [];
    if (raw.crossing && kind === "table") {
      if (observed)
        stripes.push(
          ...observed.stripes.filter((v) => Math.abs(v) < halfWidth),
        );
      else
        for (let v = -Math.floor(halfWidth - 0.18); v <= halfWidth - 0.18; v++)
          stripes.push(v);
    }
    const device = {
      id,
      kind,
      node,
      yaw,
      x: raw.x + Math.cos(yaw) * shift,
      z: raw.z + Math.sin(yaw) * shift,
      halfWidth,
      half,
      top,
      owner: Math.abs(a),
      stripes,
    };
    nodes.set(node, device);
    for (const arm of arms) {
      const key = Math.abs(arm);
      edges.set(key, [...(edges.get(key) ?? []), device]);
    }
  }
  return { edges, nodes };
}

export function lift(d: Device, u: number) {
  const r = Math.abs(u);
  if (r >= d.half) return 0;
  if (d.kind === "table")
    return 0.1 * Math.min(1, (d.half - r) / (d.half - d.top));
  if (d.kind === "rumble_strip") {
    const t = (r - 0.75 * Math.round(r / 0.75)) / 0.1;
    return 0.012 * Math.max(0, 1 - t * t);
  }
  return (
    (d.kind === "hump" ? 0.06 : d.half > 0.3 ? 0.05 : 0.03) *
    (1 - (r / d.half) ** 2)
  );
}

export function devicePatch(
  list: Device[],
  p: Point,
  yaw: number,
  base: Patch,
): Patch {
  for (const d of list) {
    const c = Math.cos(d.yaw),
      s = Math.sin(d.yaw);
    const x = p.x - d.x,
      z = p.z - d.z,
      u = x * c + z * s,
      v = z * c - x * s;
    if (Math.abs(v) > d.halfWidth || Math.abs(u) > d.half + 0.08) continue;
    const height = lift(d, u);
    const paint =
      Math.abs(u) < d.top - 0.025 &&
      d.stripes.some((q) => Math.abs(v - q) < 0.25);
    // Mean slope across a 16 cm contact patch. Project the road normal into
    // the car's frame even in reverse or on a skewed approach.
    const slope = clamp(
      (lift(d, u + 0.08) - lift(d, u - 0.08)) / 0.16,
      -0.17,
      0.17,
    );
    return {
      material: paint ? "paint" : base.material,
      height: base.height + height,
      rise: height,
      grade: slope * Math.cos(d.yaw - yaw),
      bank: slope * Math.sin(d.yaw - yaw),
    };
  }
  return base;
}

// AI drivers approach the device under a comfortable 1.8 m/s² deceleration.
export function passageSpeed(
  net: Network,
  i: number,
  next: number,
  distanceLeft: number,
) {
  let limit = Infinity;
  for (const [node, remaining] of [
    [net.from(i), distanceLeft - net.len(i)],
    [net.to(i), distanceLeft],
    [next ? net.to(next) : -1, next ? distanceLeft + net.len(next) : Infinity],
  ]) {
    const d = net.devices.nodes.get(node);
    if (!d || remaining < -d.half - 2.3) continue;
    const speed =
      d.kind === "bump"
        ? 2.9
        : d.kind === "table"
          ? 4.4
          : d.kind === "hump"
            ? 5.1
            : 8.3;
    limit = Math.min(
      limit,
      Math.sqrt(speed * speed + 3.6 * Math.max(0, remaining - d.half - 2.3)),
    );
  }
  return limit;
}
