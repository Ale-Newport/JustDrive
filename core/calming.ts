import { lateralSpace } from "./formation.ts";
import { coverage, patchHalfLength } from "./paint-area.ts";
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

// The raised section must fit on the original arms. Only its wheelbase
// margin may continue through a degree-two shape node of the same way.
// Include incoming one-way arms in the count, unlike route choices.
function margin(net: Network, arm: number, reach: number) {
  const length = net.len(arm);
  if (length >= reach + 2.25) return 0;
  if (length < reach) return;
  const node = net.to(arm);
  const p = net.node(node);
  const other: number[] = [];
  for (const key of net.near(p.x, p.z, 1)) {
    if (key === Math.abs(arm)) continue;
    for (const j of [key, -key]) if (net.from(j) === node) other.push(j);
  }
  if (other.length !== 1) return;
  const next = other[0],
    w = net.way(next);
  if (
    w[0] !== net.way(arm)[0] ||
    w[8] ||
    w[9] ||
    Math.sign(next) !== Math.sign(arm)
  )
    return;
  const angleChange = angle(net.segment(next).yaw - net.segment(arm).yaw);
  if (
    Math.abs(angleChange) > 0.1 ||
    length + net.len(next) * Math.cos(angleChange) < reach + 2.25
  )
    return;
  return Math.abs(next);
}

// FOM/3053/2008, §3.3.2, is a reference for plausible dimensions. Neither
// OSM nor an orthophoto gives a measured vertical profile for these streets.
export function indexDevices(net: Network) {
  const omitted = new Map<number, string>();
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
    if (arms.length !== 2) {
      omitted.set(row.id, "arms");
      continue;
    }
    const [a, b] = arms,
      node = net.from(a);
    const wa = net.way(a),
      wb = net.way(b);
    if (net.from(b) !== node || wa[8] || wb[8] || wa[9] || wb[9]) {
      omitted.set(row.id, "junction");
      continue;
    }
    const direction = net.segment(-a).yaw,
      bend = angle(net.segment(b).yaw - direction);
    if (Math.abs(bend) > 0.45) {
      omitted.set(row.id, "bend");
      continue;
    }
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
    const reach = half + Math.abs(shift);
    const before = margin(net, a, reach),
      after = margin(net, b, reach);
    if (before === undefined || after === undefined) {
      omitted.set(row.id, "margin");
      continue;
    }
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
    for (const key of new Set([Math.abs(a), Math.abs(b), before, after])) {
      if (!key) continue;
      edges.set(key, [...(edges.get(key) ?? []), device]);
    }
  }
  return { edges, nodes, omitted };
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

// Convolve the vertical section with the rectangular footprint. Its
// projection onto the road axis is a trapezoid, or a box at zero yaw.
// Split at every change of polynomial so Simpson integrates height
// exactly (quadratic section times linear weight). Integration by parts
// gives the mean slope from those same three samples.
export function profileContact(
  d: Device,
  u: number,
  heading: number,
  tread: number,
  scale: number,
) {
  const x = patchHalfLength(tread / 2, scale) * Math.abs(Math.cos(heading));
  const z = (tread / 2) * Math.abs(Math.sin(heading));
  const a = Math.max(x, z),
    b = Math.min(x, z);
  if (a < 1e-8) return { height: lift(d, u), slope: 0 };
  const reach = b > 1e-7 ? a + b : a;
  if (Math.abs(u) >= d.half + reach) return { height: 0, slope: 0 };
  if (d.kind === "table" && Math.abs(u) <= d.top - reach)
    return { height: 0.1, slope: 0 };
  const flat = a - b;
  const cuts = b > 1e-7 ? [-reach, -flat, flat, reach] : [-a, a];
  const add = (v: number) => {
    if (Math.abs(v - u) < reach) cuts.push(v - u);
  };
  if (d.kind === "rumble_strip") {
    for (let i = -2; i <= 2; i++) {
      add(i * 0.75 - 0.1);
      add(i * 0.75 + 0.1);
    }
  } else {
    add(-d.half);
    add(d.half);
    if (d.kind === "table") {
      add(-d.top);
      add(d.top);
    }
  }
  cuts.sort((p, q) => p - q);
  const weight = (t: number) =>
    b <= 1e-7 ? 1 : clamp((reach - Math.abs(t)) / (2 * b), 0, 1);
  let h = 0,
    g = 0;
  let l = cuts[0],
    fl = lift(d, u + l),
    wl = weight(l);
  for (let i = 1; i < cuts.length; i++) {
    const r = cuts[i];
    if (r === l) continue;
    const fr = lift(d, u + r),
      wr = weight(r),
      fm = lift(d, u + (l + r) / 2);
    h += ((r - l) * (fl * wl + 2 * fm * (wl + wr) + fr * wr)) / 6;
    g += fr * wr - fl * wl - ((wr - wl) * (fl + 4 * fm + fr)) / 6;
    l = r;
    fl = fr;
    wl = wr;
  }
  return { height: h / (2 * a), slope: g / (2 * a) };
}

const stripesByDevice = new WeakMap<Device, ReturnType<typeof coverage>>();
function paintAt(
  d: Device,
  u: number,
  v: number,
  heading: number,
  tread: number,
  scale: number,
) {
  let area = stripesByDevice.get(d);
  if (!area) {
    area = coverage(
      d.stripes.map((q) => {
        const l = Math.max(-d.halfWidth, q - 0.25),
          r = Math.min(d.halfWidth, q + 0.25);
        return {
          a: [-d.top, (l + r) / 2],
          b: [d.top, (l + r) / 2],
          width: r - l,
        };
      }),
    );
    stripesByDevice.set(d, area);
  }
  return area(u, v, heading, tread, 0, scale);
}

export function devicePatch(
  list: Device[],
  p: Point,
  yaw: number,
  base: Patch,
  tread = 0,
  steer = 0,
  scale = 1,
): Patch {
  for (const d of list) {
    const c = Math.cos(d.yaw),
      s = Math.sin(d.yaw);
    const x = p.x - d.x,
      z = p.z - d.z,
      u = x * c + z * s,
      v = z * c - x * s;
    if (
      Math.abs(v) > d.halfWidth ||
      Math.abs(u) > d.half + Math.max(0.08, tread)
    )
      continue;
    const heading = yaw + steer - d.yaw;
    const { height, slope } =
      tread > 0
        ? profileContact(d, u, heading, tread, scale)
        : {
            height: lift(d, u),
            slope: (lift(d, u + 0.08) - lift(d, u - 0.08)) / 0.16,
          };
    if (!height && !slope) continue;
    const paint =
      Math.abs(u) < d.top && d.stripes.some((q) => Math.abs(v - q) < 0.25);
    const grade = clamp(slope, -0.17, 0.17);
    const patch: Patch = {
      ...base,
      material: paint ? "paint" : base.material,
      height: base.height + height,
      rise: height,
      grade: grade * Math.cos(d.yaw - yaw),
      bank: grade * Math.sin(d.yaw - yaw),
    };
    if (tread && d.stripes.length) {
      const fraction = paintAt(d, u, v, heading, tread, scale);
      if (fraction > 0) patch.paintShare = fraction;
    }
    return patch;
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
