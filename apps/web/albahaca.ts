import * as T from "three";
import { busPaths } from "../../core/transit.ts";
import { albahaca, curb, laneCentre } from "../../core/saramago.ts";
import survey from "../../core/transit.json";
import { offset, type Parked } from "../../core/parking.ts";
import { clamp, rng, type Network, type Pose } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { sidewalk } from "./hoya.ts";
import { box } from "./car.ts";

export const yardWalk = 2.58;
export const yardFence = laneCentre - curb - yardWalk - 0.09;
const paint = 0xefe9d8;
export const customProps = new Set([
  survey.west.id,
  survey.centre.id,
  survey.east.id,
  ...survey.routes.flatMap((r) => r.stops.map((stop) => stop.id)),
]);
export function schoolParking(net: Network) {
  const parked: Parked[] = [];
  if (!busPaths(net).length) return parked;
  const rand = rng(663);
  for (const s of [-1, 1]) {
    for (let d = s === 1 ? 40 : 43; d <= 102; d += 6.23) {
      if (rand() < (s === 1 ? 0.37 : 0.25)) continue;
      const p = offset(albahaca, d, laneCentre + 5.02 * s);
      parked.push({
        ...p,
        yaw: p.yaw + (s < 0 ? Math.PI : 0),
        index: [1, 8, 2, 4, 0, 9][Math.floor(rand() * 6)],
      });
    }
  }
  return parked;
}

type F = (d: number, q: number, h?: number) => V;
// The base importer assumes 3.12 m lanes here. Use the measured separation
// of paint and kerb estimates only along the two anchor segments.
export function bays(
  b: Batch,
  props: Batch,
  f: F,
  from: number,
  to: number,
  start: number,
  road: number,
) {
  const u = from + start,
    v = to + start;
  const strip = (
    a: number,
    z: number,
    q: number,
    r: number,
    h: number,
    color: number,
  ) => {
    a = Math.max(a, u) - start;
    z = Math.min(z, v) - start;
    if (z - a > 0.0001)
      b.quad(f(a, q, h), f(z, q, h), f(z, r, h), f(a, r, h), color);
  };
  for (const s of [-1, 1]) {
    const outer = laneCentre + s * curb;
    strip(u, v, 0, outer, 0, road);
    const edge = laneCentre + 4 * s;
    for (let d = 5; d < 134; d += 3.5)
      strip(d, d + 1.1, edge - 0.054, edge + 0.054, 0.029, paint);
    for (const d of s < 0 ? [24, 27.5, 31, 34.5] : [111, 114.5, 118, 121.5])
      strip(d - 0.12, d + 0.12, laneCentre + s * 2.08, edge, 0.035, paint);
    const ints = [
      from,
      ...survey.crossings
        .flatMap((c) => [c.lo - 1, c.lo, c.hi, c.hi + 1])
        .filter((d) => d > u && d < v)
        .map((d) => d - start),
      to,
    ];
    const low = (d: number) =>
      survey.crossings.some(
        (c) => d + start >= c.lo - 0.001 && d + start <= c.hi + 0.001,
      );
    for (let j = 1; j < ints.length; j++)
      sidewalk(
        b,
        f,
        ints[j - 1],
        ints[j],
        outer,
        low(ints[j - 1]),
        low(ints[j]),
        s < 0 ? yardWalk : 4.85,
      );
    for (const cross of survey.crossings) {
      const line = s > 0 ? cross.lo - 1.6 : cross.hi + 1.6;
      if ((s === 1 && cross.lo < 0) || (s === -1 && cross.lo > 100)) continue;
      strip(line - 0.17, line + 0.17, laneCentre, edge, 0.037, paint);
    }
    if (s < 0 && u >= 7 && u % 30 === 0) {
      const q = outer - 0.69;
      props.beam(f(from, q, 0), f(from, q, 7.2), 0.079, 0x646e6a);
      props.beam(f(from, q, 7.15), f(from, q + 1.4, 7.44), 0.052, 0x5f6761);
      props.beam(
        f(from, q + 1.4, 7.44),
        f(from, q + 2.2, 7.44),
        0.128,
        0xcacbc3,
      );
    }
  }
  for (const cross of survey.crossings) {
    for (const q of cross.stripes)
      strip(cross.lo, cross.hi, q - 0.25, q + 0.25, 0.047, paint);
  }
  strip(4.5, 134.82, laneCentre - 0.072, laneCentre + 0.072, 0.028, paint);
}

export function platform(
  group: T.Group,
  props: Batch,
  net: Network,
  p: Pose,
  ref: number,
  shelter: boolean,
  line = "35",
) {
  const y = net.height(p.x, p.z) + 0.135;
  const f = (d: number, q: number, h: number): V => {
    const pt = offset(p, d, q);
    return [pt.x, y + h, pt.z];
  };
  const metal = 0x505b5e;
  props.beam(f(0, 0, -0.7), f(0, 0, 2.77), 0.047, metal);
  const sign = new T.Group();
  sign.name = "Parada " + ref;
  sign.position.set(p.x, y, p.z);
  sign.rotation.y = -p.yaw - Math.PI / 2;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 440;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fdb72e";
  g.fillRect(0, 0, 256, 440);
  g.textAlign = "center";
  g.fillStyle = "#0e2330";
  g.font = "bold 130px sans-serif";
  g.fillText(line, 128, 129);
  g.fillRect(0, 163, 256, 168);
  g.fillStyle = "#fff";
  g.font = "bold 38px sans-serif";
  g.fillText("PARADA", 128, 216);
  g.font = "bold 86px sans-serif";
  g.fillText(String(ref), 128, 304);
  g.fillStyle = "#0e2330";
  g.font = "bold 34px sans-serif";
  g.fillText("GUAGUA", 128, 400);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new T.MeshLambertMaterial({ map: tex });
  box(
    sign,
    new T.MeshLambertMaterial({ color: 0x142432 }),
    0,
    2.337,
    0,
    0.532,
    0.906,
    0.094,
    0.035,
  );
  for (const side of [-1, 1]) {
    const plane = new T.Mesh(new T.PlaneGeometry(0.503, 0.869), face);
    plane.rotation.y = side < 0 ? Math.PI : 0;
    plane.position.set(0, 2.337, side * 0.048);
    sign.add(plane);
  }
  const card = new T.MeshLambertMaterial({ color: 0xe6e1d6 });
  box(sign, card, 0, 1.34, 0.039, 0.288, 0.412, 0.028);
  for (let i = 0; i < 6; i++)
    props.beam(
      f(-0.064, -0.096, 1.41 - i * 0.033),
      f(-0.064, 0.096, 1.41 - i * 0.033),
      0.006,
      metal,
    );
  group.add(sign);
  if (!shelter) return;
  for (const d of [-4.3, -1.15]) {
    props.beam(f(d, 1.4, -0.54), f(d, 1.4, 2.48), 0.07, metal);
    props.beam(f(d, 1.49, 2.45), f(d, -0.08, 2.51), 0.056, metal);
    if (line === "35")
      props.beam(f(d, 1.05, -0.38), f(d, 1.05, 0.51), 0.048, metal);
  }
  props.quad(
    f(-4.52, 1.58, 2.46),
    f(-4.52, -0.23, 2.54),
    f(-0.89, -0.23, 2.54),
    f(-0.89, 1.58, 2.46),
    0xa7b5b4,
  );
  props.beam(f(-4.54, -0.22, 2.54), f(-0.87, -0.22, 2.54), 0.069, 0xffbb27);
  if (line === "35")
    for (let j = 0; j < 4; j++)
      props.beam(
        f(-4.38, 0.82 + 0.12 * j, 0.48),
        f(-1, 0.82 + 0.12 * j, 0.48),
        0.056,
        0x987551,
      );
  const panel = new T.MeshLambertMaterial({
    color: 0x88afba,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  box(sign, panel, 1.44, 1.35, 2.743, 0.038, 2, 3.2);
}

function schoolGround(b: Batch, props: Batch, net: Network) {
  // Interpolate the four corners, retaining the nonparallel sides of each pitch.
  for (const field of [survey.west, survey.centre, survey.east]) {
    const [a, c, d, e] = field.points;
    const at = (u: number, v: number, h = 0): V => {
      const xy = (j: number) =>
        (a[j] * (1 - u) + c[j] * u) * (1 - v) + (e[j] * (1 - u) + d[j] * u) * v;
      const x = xy(0),
        z = xy(1);
      return [x, net.height(x, z) + 0.035 + h, z];
    };
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 16; j++)
        b.quad(
          at(i / 8, j / 16),
          at((i + 1) / 8, j / 16),
          at((i + 1) / 8, (j + 1) / 16),
          at(i / 8, (j + 1) / 16),
          i === 0 || i === 7 || j === 0 || j === 15 ? 0x9b6551 : 0x7d8e68,
        );
    for (let i = 0; i <= 32; i++) {
      const line = (u: number, v: number, u2: number, v2: number) =>
        props.beam(at(u, v, 0.032), at(u2, v2, 0.032), 0.043, 0xe8dfce);
      const arc = (Math.PI * i) / 16,
        arc2 = (Math.PI * (i + 1)) / 16;
      if (i < 32)
        line(
          0.5 + Math.cos(arc) * 0.149,
          0.5 + Math.sin(arc) * 0.075,
          0.5 + Math.cos(arc2) * 0.149,
          0.5 + Math.sin(arc2) * 0.075,
        );
      if (i % 4 || i === 32) continue;
      const start = 0.071 + (i * 0.858) / 32,
        end = start + 0.858 / 8;
      for (const t of [0.071, 0.929]) {
        line(start, t, end, t);
        line(t, start, t, end);
      }
      line(start, 0.5, end, 0.5);
    }
    for (const t of [0.071, 0.929]) {
      for (const u of [0.424, 0.576])
        props.beam(at(u, t), at(u, t, 2.08), 0.051, 0xefe9d8);
      props.beam(at(0.424, t, 2.08), at(0.576, t, 2.08), 0.05, 0xf2e5d7);
    }
  }
  // Chain-link fence between the road and the three courts.
  const f = (d: number, q: number, h: number): V => {
    const p = offset(albahaca, d, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  for (const side of [-1, 1]) {
    const q = side > 0 ? 10.73 : yardFence;
    for (let d = 5; d < 128; d += 3) {
      const wall = side > 0 ? 0.66 : 1.04;
      const col = side > 0 ? 0xc2b59b : 0x8e8072;
      props.quad(
        f(d, q, -0.64),
        f(d, q, wall),
        f(d + 3, q, wall),
        f(d + 3, q, -0.64),
        col,
      );
      props.beam(f(d, q, wall), f(d + 3, q, wall), 0.081, 0xcebfac);
      const h = side > 0 ? 3.2 : 2.17;
      props.beam(f(d, q, wall), f(d, q, h), 0.045, 0x394b48);
      props.beam(f(d, q, h), f(d + 3, q, h), 0.032, 0x475553);
      for (let j = 0; j < 12; j++) {
        const u = d + j * 0.25;
        props.beam(f(u, q, wall), f(u, q, h), 0.012, 0x56655d);
      }
      for (let v = wall + 0.32; v < h; v += 0.38)
        props.beam(f(d, q, v), f(d + 3, q, v), 0.011, 0x5f6b65);
    }
  }
  const rand = rng(204598962);
  const [a, c, d, , e] = survey.garden.points;
  // Plant beds follow the sloping allotments west of Hoya.
  const plot = (u: number, v: number, h: number): V => {
    const at = (j: number) =>
      (a[j] * (1 - u) + c[j] * u) * (1 - v) + (e[j] * (1 - u) + d[j] * u) * v;
    const x = at(0),
      z = at(1);
    return [x, net.height(x, z) + h, z];
  };
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 8; i++) {
      const u = 0.067 + 0.11 * i,
        v = 0.048 + 0.09 * j;
      const soil = rand() > 0.42 ? 0x72583c : 0x564633;
      b.quad(
        plot(u, v, 0.01),
        plot(u + 0.091, v, 0.01),
        plot(u + 0.091, v + 0.073, 0.01),
        plot(u, v + 0.073, 0.01),
        soil,
      );
      for (let k = 0; k < 4; k++) {
        const t = v + 0.013 + k * 0.016;
        if (rand() < 0.31) continue;
        const h = 0.09 + rand() * 0.21;
        const green = [0x5f7030, 0x618435, 0x426630, 0x436a27][
          Math.floor(rand() * 4)
        ];
        props.beam(plot(u + 0.006, t, h), plot(u + 0.084, t, h), h, green);
      }
    }
}
export function schoolArea(
  group: T.Group,
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
) {
  if (inside(albahaca.x, albahaca.z)) {
    schoolGround(b, props, net);
    depot(b, props, net);
  }
  for (const route of survey.routes) {
    for (const pos of route.stops) {
      if (!inside(pos.x, pos.z)) continue;
      const path = busPaths(net).find(
        (p) => p.direction === survey.routes.indexOf(route),
      );
      const stop = path?.stops.find((s) => s.id === pos.id);
      if (!path || !stop) continue;
      const pose = path.at(stop.station);
      const dock = offset(pose, 4.1, 0);
      // Keep the post outside the usable lane where the source point sits on asphalt.
      const delta = clamp(
        2.07 - Math.hypot(pos.x - dock.x, pos.z - dock.z),
        0,
        2.07,
      );
      const p = offset({ ...pos, yaw: pose.yaw }, 0, delta);
      platform(
        group,
        props,
        net,
        p,
        stop.ref,
        !!stop.shelter && stop.shelter === "yes",
      );
    }
  }
}

// Long roof candidates on the west side of Albahaca. These stationary
// background silhouettes share a mesh and use no active traffic slots.
function depot(b: Batch, props: Batch, net: Network) {
  for (const [index, roof] of survey.yard.entries()) {
    const m = roof.length * 0.5;
    const p = offset(roof, -m, 0),
      r = offset(roof, m, 0);
    const h = net.height(p.x, p.z),
      slope = (net.height(r.x, r.z) - h) / roof.length;
    const shell = (u: number, v: number, y: number): V => {
      const pt = offset(roof, u, v);
      return [pt.x, h + (u + m) * slope + y, pt.z];
    };
    const tone = [0xc9d8df, 0xe6e1d3, 0xe4e4e6, 0xc3cdd6, 0xe1e0e0][index % 5];
    const band = [0x398496, 0xb85131, 0xc49630, 0x45768c][index % 4];
    const panel = (
      start: number,
      end: number,
      q1: number,
      q2: number,
      y: number,
      Y: number,
      c: number,
    ) => {
      props.quad(
        shell(start, q1, y),
        shell(end, q2, y),
        shell(end, q2, Y),
        shell(start, q1, Y),
        c,
      );
    };
    for (const sign of [-1, 1]) {
      const q = 1.215 * sign;
      panel(-m, m, q, q, 0.44, 1.53, tone);
      panel(-m, m, q, q, 1.53, 2.96, 0x21333c);
      panel(-m, m, q, q, 2.96, 3.18, tone);
      panel(-m, m, q * 1.005, q * 1.005, 1.12, 1.36, band);
      for (let d = -m + 0.18; d < m; d += 1.67)
        panel(d, d + 0.055, q * 1.005, q * 1.005, 1.54, 2.96, 0x101b23);
      for (const d of [-m * 0.53, m * 0.53]) {
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            k = a + Math.PI / 6;
          const point = (a: number, R: number, x: number) =>
            shell(d + R * Math.cos(a), q * x, 0.46 + R * Math.sin(a));
          props.tri(
            point(a, 0.483, 1.008),
            point(k, 0.483, 1.008),
            shell(d, q * 1.008, 0.46),
            0x1d2121,
          );
          props.tri(
            point(a, 0.26, 1.012),
            point(k, 0.26, 1.012),
            shell(d, q * 1.012, 0.46),
            0x969da1,
          );
        }
      }
      const end = sign * m;
      panel(end, end, -1.215, 1.215, 0.41, sign > 0 ? 1.12 : 2.08, tone);
      panel(end, end, -1.215, 1.215, sign > 0 ? 1.12 : 2.08, 3.18, 0x26373e);
      for (const v of [-1, 1])
        panel(
          end + 0.014 * sign,
          end + 0.014 * sign,
          v * 0.72,
          v * 1.09,
          0.61,
          0.8,
          sign > 0 ? 0xd4e1e9 : 0xa32419,
        );
    }
    props.quad(
      shell(-m, -1.215, 3.18),
      shell(m, -1.215, 3.18),
      shell(m, 1.215, 3.18),
      shell(-m, 1.215, 3.18),
      tone,
    );
    props.quad(
      shell(-1.6, -0.84, 3.21),
      shell(1, -0.84, 3.21),
      shell(1, 0.84, 3.21),
      shell(-1.6, 0.84, 3.21),
      0x919896,
    );
    for (let i = 0; i < 5; i++) {
      const u = -m + (roof.length * i) / 5,
        v = u + roof.length / 5;
      b.quad(
        shell(u, -1.32, -0.21),
        shell(v, -1.32, -0.21),
        shell(v, 1.32, -0.21),
        shell(u, 1.32, -0.21),
        0x24252a,
      );
    }
  }
}
