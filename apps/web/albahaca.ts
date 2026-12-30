import { mimosaStops } from "../../core/mimosa.ts";
import { juanRoads } from "../../core/juan-carlos.ts";
import { archPole } from "../../core/archivero.ts";
import { oldPitches } from "./pirez-rise.ts";
import type { Trunk } from "../../core/contact.ts";
import { allotments } from "./feria-grounds.ts";
import * as T from "three";
import { busPaths } from "../../core/transit.ts";
import {
  albahaca,
  curb,
  laneCentre,
  schoolSurvey,
} from "../../core/saramago.ts";
import { paradaStop } from "../../core/parada.ts";
import survey from "../../core/transit.json";
import { offset, type Parked } from "../../core/parking.ts";
import { clamp, rng, type Network, type Pose } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { box } from "./car.ts";
import { member } from "./matias.ts";
import {
  feloShelter,
  stopLabel,
  stopDetails,
  litterBin,
} from "./felo-stops.ts";

export const yardWalk = 2.58;
export const yardFence = laneCentre - curb - yardWalk - 0.09;
export const customProps = new Set([
  paradaStop.id,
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

export function platform(
  group: T.Group,
  props: Batch,
  net: Network,
  p: Pose,
  ref: number,
  shelter: boolean,
  line = "35",
  bench = line === "35",
  posts?: Trunk[],
) {
  const y = net.height(p.x, p.z) + 0.135;
  const f = (d: number, q: number, h: number): V => {
    const pt = offset(p, d, q);
    return [pt.x, y + h, pt.z];
  };
  const metal = 0x505b5e;
  const name = line === "BUS" ? stopLabel(ref) : undefined;
  const fixture = name ? "shelter" : "stop";
  posts?.push({ x: p.x, z: p.z, radius: 0.047, fixture });
  if (name) {
    member(props, f(0, 0, -0.7), f(0, 0, 2.77), 0.084, 0.084, metal);
    member(props, f(0, 0, -0.16), f(0, 0, 0.205), 0.147, 0.147, 0x293d45);
  } else props.beam(f(0, 0, -0.7), f(0, 0, 2.77), 0.047, metal);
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
  g.fillText(line, 128, 129, 224);
  g.fillRect(0, 163, 256, 168);
  g.fillStyle = "#fff";
  g.font = "bold 38px sans-serif";
  g.fillText("PARADA", 128, 216);
  g.font = ref >= 10000 ? "bold 57px sans-serif" : "bold 86px sans-serif";
  g.fillText(String(ref), 128, 304, 232);
  g.fillStyle = "#0e2330";
  g.font = "bold 34px sans-serif";
  if (name) {
    g.font = "bold 29px sans-serif";
    g.fillText("GUAGUA", 128, 368);
    g.font = "bold 23px sans-serif";
    g.fillText(name, 128, 409, 238);
  } else g.fillText("GUAGUA", 128, 400);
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
  if (name) {
    // Information pocket on the back of the pole as well. Keep the
    // service diagram schematic, without fabricated times or fares.
    member(
      props,
      f(0.049, -0.143, 1.34),
      f(0.049, 0.143, 1.34),
      0.028,
      0.413,
      0xe6e1d6,
    );
    member(
      props,
      f(0.069, -0.143, 1.507),
      f(0.069, 0.143, 1.507),
      0.013,
      0.079,
      0x1d3948,
    );
    member(
      props,
      f(0.066, -0.099, 1.172),
      f(0.066, -0.099, 1.431),
      0.011,
      0.011,
      0xab6213,
    );
    for (let i = 0; i < 6; i++) {
      const h = 1.415 - i * 0.044;
      member(
        props,
        f(0.071, -0.116, h),
        f(0.071, -0.081, h),
        0.011,
        0.017,
        0x895621,
      );
      member(
        props,
        f(0.068, -0.06, h),
        f(0.068, i % 2 ? 0.084 : 0.114, h),
        0.01,
        0.012,
        metal,
      );
    }
  }
  group.add(sign);
  if (!shelter) return;
  if (ref === 506) {
    // Less than a metre separates the cadastral footprint from the
    // kerb. Model a shallow cantilever without a bench or rear posts.
    for (const d of [-4.18, -2.61, -1.04]) {
      props.beam(f(d, 0.46, 2.15), f(d, -0.31, 2.51), 0.038, metal);
      props.beam(f(d, 0.46, 2.46), f(d, -0.38, 2.53), 0.046, metal);
    }
    props.quad(
      f(-4.46, 0.46, 2.49),
      f(-4.46, -0.38, 2.56),
      f(-0.76, -0.38, 2.56),
      f(-0.76, 0.46, 2.49),
      0xa7b5b4,
    );
    props.beam(f(-4.48, -0.38, 2.56), f(-0.74, -0.38, 2.56), 0.045, 0xffbb27);
    return;
  }
  for (const d of [-4.3, -1.15]) {
    const [x, , z] = f(d, 1.4, 0);
    posts?.push({ x, z, radius: 0.07, fixture });
    if (name) {
      member(props, f(d, 1.4, -0.54), f(d, 1.4, 2.48), 0.116, 0.116, metal);
      member(props, f(d, 1.49, 2.429), f(d, -0.08, 2.49), 0.058, 0.06, metal);
      if (bench)
        member(props, f(d, 1.05, -0.38), f(d, 1.05, 0.44), 0.083, 0.083, metal);
      continue;
    }
    props.beam(f(d, 1.4, -0.54), f(d, 1.4, 2.48), 0.07, metal);
    props.beam(f(d, 1.49, 2.45), f(d, -0.08, 2.51), 0.056, metal);
    if (bench) props.beam(f(d, 1.05, -0.38), f(d, 1.05, 0.51), 0.048, metal);
  }
  if (name) {
    const mapped = stopDetails.get(ref)!;
    if (mapped.bin === "yes") litterBin(props, f);
    feloShelter(props, f, bench, mapped.lit !== "no");
    props.quad(
      f(-4.42, 1.58, 2.46),
      f(-4.42, -0.22, 2.54),
      f(-0.98, -0.22, 2.54),
      f(-0.98, 1.58, 2.46),
      0xa7b5b4,
    );
    if (bench)
      for (let j = 0; j < 4; j++) {
        const q = 0.83 + j * 0.115;
        member(
          props,
          f(-4.34, q, 0.473),
          f(-1.105, q, 0.473),
          0.102,
          0.062,
          j % 2 ? 0xa6704d : 0xb8865f,
        );
      }
  } else {
    props.quad(
      f(-4.52, 1.58, 2.46),
      f(-4.52, -0.23, 2.54),
      f(-0.89, -0.23, 2.54),
      f(-0.89, 1.58, 2.46),
      0xa7b5b4,
    );
    props.beam(f(-4.54, -0.22, 2.54), f(-0.87, -0.22, 2.54), 0.069, 0xffbb27);
    if (bench)
      for (let j = 0; j < 4; j++)
        props.beam(
          f(-4.38, 0.82 + 0.12 * j, 0.48),
          f(-1, 0.82 + 0.12 * j, 0.48),
          0.056,
          0x987551,
        );
  }
  const panel = new T.MeshLambertMaterial({
    color: 0x88afba,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  box(sign, panel, 1.44, 1.35, 2.743, 0.038, 2, 3.2);
}

// The terrain sheet contains roof and vehicle colours. Cover the two hard
// standing areas before placing the separate shells and sports courts.
function grounds(b: Batch, props: Batch, net: Network) {
  const pos = (u: number, q: number, h: number): V => {
    const p = offset(albahaca, u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  const tile = (
    u: number,
    v: number,
    q: number,
    r: number,
    c: number,
    material: number,
  ) => {
    const start = b.xyz.length;
    b.quad(
      pos(u, q, 0.029),
      pos(v, q, 0.029),
      pos(v, r, 0.029),
      pos(u, r, 0.029),
      c,
    );
    if (material)
      b.pavement.add(
        start,
        b.xyz.length,
        material,
        Math.cos(albahaca.yaw),
        Math.sin(albahaca.yaw),
      );
  };
  for (let i = 0; i < 67; i++) {
    const u = 6 + i * 2;
    for (let j = 0; j < 15; j++) {
      const q = yardFence - j * 2;
      tile(u, u + 2, q, q - 2, 0x676463, 5);
    }
    for (let j = 0; j < 7; j++) {
      const q = schoolSurvey.fence.q + j * 2;
      const dry = u < 88 && j > 0;
      tile(u, u + 2, q, q + 2, dry ? 0x877862 : 0x585a5c, dry ? 6 : 0);
    }
  }
  // The footprints of these clumps follow patches of high local contrast.
  // Their dry leaves, stalks and size are artistic approximations.
  const random = rng(569077103);
  for (const [u, q, contrast] of schoolSurvey.cells) {
    for (let i = 0; i < 5; i++) {
      const x = u + (random() - 0.5) * 3.3,
        y = q + (random() - 0.5) * 3.25;
      const height = Math.min(1.86, 0.19 + random() * contrast * 0.084);
      const g = pos(x, y, 0.026);
      const r = height * 0.55 + 0.21;
      const top: V = [g[0] + 0.11, g[1] + height * 0.72, g[2] - 0.07];
      const tone = [0x666034, 0x55542c, 0x9a8147, 0x747339][
        Math.floor(random() * 4)
      ];
      const ring = Array.from({ length: 8 }, (_, k): V => {
        const a = (Math.PI * k) / 4,
          l = r * (0.63 + 0.45 * random());
        return [
          g[0] + Math.cos(a) * l,
          g[1] + height * (0.35 + random() * 0.38),
          g[2] + Math.sin(a) * l,
        ];
      });
      for (const [k, v] of ring.entries()) {
        const next = ring[(k + 1) % ring.length];
        props.tri(v, next, top, k % 3 ? tone : 0x626337);
        const tip: V = [
          g[0] + (v[0] - g[0]) * 0.65,
          v[1] + height * 0.34,
          g[2] + (v[2] - g[2]) * 0.64,
        ];
        props.tri(v, tip, top, k % 2 ? 0x656733 : 0x807044);
        props.tri(tip, next, top, tone);
        props.tri(
          [tip[0] - 0.12, tip[1] - 0.12, tip[2]],
          [tip[0] + 0.24, tip[1] + 0.17, tip[2] - 0.21],
          v,
          0x94854f,
        );
        props.tri(v, next, g, 0x47472c);
        const dx = v[0] - g[0],
          dz = v[2] - g[2];
        props.tri(
          [v[0] + dz * 0.15, v[1], v[2] - dx * 0.15],
          [v[0] + dx * 0.3, v[1] + 0.27, v[2] + dz * 0.3],
          g,
          k % 2 ? tone : 0x967b43,
        );
      }
    }
  }
}

function schoolGround(b: Batch, props: Batch, net: Network) {
  // Chain-link fence between the road and the three courts.
  const f = (d: number, q: number, h: number): V => {
    const p = offset(albahaca, d, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  for (const side of [-1, 1]) {
    const q = side > 0 ? schoolSurvey.fence.q : yardFence;
    for (let d = 5; d < 149; d += 3) {
      const wall = side > 0 ? 0.66 : 1.04;
      const col = side > 0 ? 0xc2b59b : 0x8e8072;
      props.quad(
        f(d, q, -0.64),
        f(d, q, wall),
        f(d + 3, q, wall),
        f(d + 3, q, -0.64),
        col,
      );
      const front = q - side * 0.025;
      props.quad(
        f(d, front, 0.145),
        f(d, front, 0.29),
        f(d + 3, front, 0.29),
        f(d + 3, front, 0.145),
        side > 0 ? 0x9f907b : 0x6a6457,
      );
      props.beam(f(d, front, 0.14), f(d, front, wall), 0.038, 0x736e60);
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
  allotments(b, props, net);
}
export function schoolArea(
  group: T.Group,
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
) {
  oldPitches(b, props, net, inside);
  if (inside(albahaca.x, albahaca.z)) {
    grounds(b, props, net);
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
      const mimosa = mimosaStops.find((r) => r.ref === stop.ref);
      const pole =
        mimosa?.pole ??
        archPole(pos, stop.ref) ??
        juanRoads.find((r) => r.ref === stop.ref)?.pole;
      const p = pole ?? offset({ ...pos, yaw: pose.yaw }, 0, delta);
      platform(
        group,
        props,
        net,
        p,
        stop.ref,
        !!stop.shelter && stop.shelter === "yes",
        "35",
        !pole || !!mimosa,
        pole || stop.ref === 663 || stop.ref === 670 ? posts : undefined,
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
      panel(-m + 0.02, m - 0.02, q * 0.88, q * 0.88, 0.245, 0.47, 0x232627);
      for (let j = 0; j < 5; j++) {
        const l = -m + 0.18 + ((roof.length - 0.36) * j) / 5;
        panel(l, l + 0.021, q * 1.009, q * 1.009, 0.47, 1.08, 0x63686a);
        panel(l + 0.32, l + 0.61, q * 1.009, q * 1.009, 0.91, 0.968, 0x4b5051);
        panel(l, l + 0.065, q * 1.009, q * 1.009, 0.58, 0.635, 0xd99031);
      }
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
      for (let i = 0; i < 6; i++)
        panel(
          end + sign * 0.009,
          end + sign * 0.009,
          -0.61,
          0.61,
          0.654 + i * 0.051,
          0.675 + i * 0.051,
          0x3f454b,
        );
      if (sign > 0)
        for (const v of [-1, 1]) {
          props.beam(
            shell(end - 0.07, v * 1.19, 2.77),
            shell(end + 0.34, v * 1.43, 2.7),
            0.033,
            0x323532,
          );
          props.beam(
            shell(end + 0.34, v * 1.43, 2.7),
            shell(end + 0.34, v * 1.43, 2.12),
            0.112,
            0x303337,
          );
        }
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
      const shade = (u: number, q: number): V => {
        const p = offset(roof, u, q);
        return [p.x, net.height(p.x, p.z) + 0.055, p.z];
      };
      b.quad(
        shade(u, -1.32),
        shade(v, -1.32),
        shade(v, 1.32),
        shade(u, 1.32),
        0x24252a,
      );
    }
  }
}
