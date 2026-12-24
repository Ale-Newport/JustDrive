import { streetLens } from "./street-lighting.ts";
import { at } from "../../core/light-frame.ts";
import { boulevards, kerbWidth } from "../../core/mall.ts";
import { farinos, returns, refuges, ringPoint } from "../../core/farinos.ts";
import { rng, type Network, type Point } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

export function buildFarinos(
  b: Batch,
  props: Batch,
  net: Network,
  asphalt: number,
  detail: boolean,
  pavement: Batch = b,
) {
  const { x, z, kerb } = farinos;
  const surface = (x: number, z: number, y = 0): V => [
    x,
    net.height(x, z) + y,
    z,
  ];
  // The footprint is star shaped. Share each ray between its neighbouring
  // panels and resample the MDT out to the flared entrances on all four arms.
  const ray = (p: Point) => {
    const dx = p.x - x,
      dz = p.z - z,
      l = Math.hypot(dx, dz);
    return (k: number) => {
      const f = ((kerb - 0.08) * (1 - k)) / l + k;
      return surface(x + f * dx, z + f * dz, 0.006 * Math.min(1, (1 - k) * 20));
    };
  };
  const outline = returns.flatMap((path, i) => {
    const a = path.at(-1)!,
      e = returns[(i + 1) % 4][0];
    // A single straight chord between opposite street corners cuts
    // through the zebra if the two axes have different bearings. Meet
    // each carriageway on its own cross-section and bridge the median.
    if (i === 1 || i === 3) {
      const cross = (index: number, enter: boolean) => {
        const r = boulevards[index],
          u = enter ? r.length : 0;
        return Array.from({ length: 11 }, (_, j) => {
          const n = (5 - j) * (enter ? 1 : -1);
          return at(u, (n * kerbWidth(r, u, n)) / 5, r);
        });
      };
      const left = cross(i === 1 ? 3 : 0, true),
        right = cross(i === 1 ? 2 : 1, false);
      const start = left.at(-1)!,
        end = right[0];
      const bridge = Array.from({ length: 14 }, (_, j) => ({
        x: start.x + ((end.x - start.x) * (j + 1)) / 15,
        z: start.z + ((end.z - start.z) * (j + 1)) / 15,
      }));
      return [...path, ...left.slice(1), ...bridge, ...right.slice(0, -1)];
    }
    const n = Math.ceil(Math.hypot(a.x - e.x, a.z - e.z) / 0.87);
    const cut = Array.from({ length: n - 1 }, (_, j) => ({
      x: a.x + ((e.x - a.x) * (j + 1)) / n,
      z: a.z + ((e.z - a.z) * (j + 1)) / n,
    }));
    return [...path, ...cut];
  });
  const rays = outline.map(ray);
  for (let i = 0; i < rays.length; i++) {
    const a = rays[i],
      c = rays[(i + 1) % rays.length];
    for (let j = 0; j < 20; j++) {
      const k = j / 20,
        h = (j + 1) / 20;
      pavement.quad(a(k), c(k), c(h), a(h), asphalt);
    }
  }
  for (const [index, path] of returns.entries()) {
    const end = path[index % 2 ? path.length - 1 : 0];
    const edge =
      (p: (typeof path)[number]) =>
      (d: number, h = 0) => {
        // Meet the dropped kerb of Felo Monzón at the seam. The taller
        // rounded coping belongs to the arc away from the zebra.
        const rise =
          h > 0
            ? h *
              Math.min(
                1,
                Math.max(
                  0,
                  (Math.hypot(p.x - end.x, p.z - end.z) - 1.6) / 1.52,
                ),
              )
            : h;
        return surface(p.x + p.nx * d, p.z + p.nz * d, p.height + rise);
      };
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        e = path[j],
        u = edge(a),
        v = edge(e);
      const panel = (d: number, q: number, color: number, h = 0, H = 0) =>
        b.quad(u(d, h), v(d, h), v(q, H), u(q, H), color);
      const ramp = a.height < 0.067;
      panel(0, 0, 0x897e72, -0.34);
      panel(0, 0.075, 0xd3cabb, 0, 0.026);
      panel(0.075, 0.29, j % 3 ? 0xbab5a8 : 0xb1aa9b, 0.026, 0.026);
      panel(0.29, 0.335, 0x777368, 0.026);
      panel(0.335, 0.94, ramp ? 0xbb6a50 : 0xb0a899);
      // Split the pavement into bands on the tighter inside bends.
      const w = index === 0 ? 5.4 : 4.7;
      panel(0.94, 1.26, 0x8d8982);
      panel(1.26, 2.88, 0xbfb8ab);
      panel(2.88, 3.06, 0x8d8982);
      panel(3.06, w, 0xbfb8ab);
      panel(w, w + 0.4, 0x807567, 0, -0.52);
      if (j % 22 === 11 && !ramp && j < path.length - 6) {
        member(props, u(0.88, 0), u(0.88, 7.86), 0.134, 0.134, 0x556064);
        member(props, u(0.88, 7.79), u(-0.98, 8.35), 0.095, 0.095, 0x647177);
        member(props, u(-0.81, 8.28), u(-1.95, 8.28), 0.41, 0.18, 0x43525b);
        member(
          props,
          u(-0.88, 8.18),
          u(-1.91, 8.18),
          0.36,
          0.046,
          streetLens(0xffe6bc),
        );
        props.lamps.push(u(-1.4, 8.05));
      }
    }
  }
  // The painted noses end at two raised pedestrian refuges. Match the
  // dropped end of the boulevard before gaining the full kerb height.
  for (const path of refuges) {
    const cx = path.reduce((n, p) => n + p.x, 0) / path.length;
    const cz = path.reduce((n, p) => n + p.z, 0) / path.length;
    const cd = path.reduce((n, p) => n + p.d, 0) / path.length;
    for (const [j, a] of path.entries()) {
      const e = path[(j + 1) % path.length];
      const pt = (p: typeof a, k: number, h = 0): V => {
        const d = p.d + (cd - p.d) * k;
        const ramp = path === refuges[0] ? 2.5 : 2.05;
        const y = 0.023 + 0.14 * Math.min(1, Math.max(0, (d - ramp) / 1.44));
        return surface(p.x + (cx - p.x) * k, p.z + (cz - p.z) * k, y + h);
      };
      b.quad(pt(a, 0, -0.24), pt(a, 0), pt(e, 0), pt(e, 0, -0.24), 0x9c9486);
      b.quad(
        pt(a, 0),
        pt(e, 0),
        pt(e, 0.063),
        pt(a, 0.063),
        j % 3 === 0 ? 0xc4bda9 : 0xe2dac9,
      );
      const lowered = a.height < 0.065;
      b.quad(
        pt(a, 0.063),
        pt(e, 0.063),
        pt(e, 0.208),
        pt(a, 0.208),
        lowered && a.d > 0.2 ? 0xc47356 : 0xb1a599,
      );
      for (let k = 0; k < 4; k++) {
        const s = 0.208 + 0.198 * k,
          t = s + 0.198;
        b.quad(
          pt(a, s),
          pt(e, s),
          pt(e, t),
          pt(a, t),
          k % 2 ? 0xc2b1a1 : 0xb7a694,
        );
      }
    }
  }
  // The eastern plaza fans out between the line of trees and the
  // residential block. The alternating radial panels follow the ortho.
  const arc = (j: number, k: number) => {
    const t = (j / 44) * 0.914 - 0.607;
    const r = 34.6 + k * 1.42;
    return surface(x + Math.cos(t) * r, z + Math.sin(t) * r, 0.106);
  };
  for (let i = 0; i < 44; i++)
    for (let k = 0; k < 11; k++) {
      b.quad(
        arc(i, k),
        arc(i, k + 1),
        arc(i + 1, k + 1),
        arc(i + 1, k),
        k === 3 ? 0xb7af9e : Math.floor(i / 5) % 2 ? 0xccc6ba : 0xbcb8b1,
      );
    }
  const rand = rng(31538821);
  const radial = (i: number, r: number, h: number) =>
    surface(...ringPoint(i, r), h);
  const ground = net.height(x, z);
  for (let j = 0; j < 192; j++) {
    const band = (s: number, e: number, h: number, t: number, col: number) =>
      b.quad(
        radial(j, s, h),
        radial(j + 1, s, h),
        radial(j + 1, e, t),
        radial(j, e, t),
        col,
      );
    band(kerb, kerb, -0.22, 0.136, 0x958477);
    band(kerb, kerb - 0.063, 0.136, 0.18, 0xe5dccd);
    band(
      kerb - 0.063,
      kerb - 0.29,
      0.18,
      0.18,
      j % 3 === 0 ? 0xb7ac9a : 0xc9beac,
    );
    band(kerb - 0.29, 17.92, 0.18, 0.24, 0x78493c);
    band(17.92, 17.64, 0.24, 0.25, 0xa9a393);
    for (let k = 0; k < 8; k++)
      band(
        17.64 - 2 * k,
        15.64 - 2 * k,
        0.25 + k * 0.033,
        0.283 + k * 0.033,
        k % 2 ? 0x77873e : 0x70823b,
      );
    b.tri(
      radial(j, 1.64, 0.514),
      radial(j + 1, 1.64, 0.514),
      [x, ground + 0.51, z],
      0x72594c,
    );
    if (!detail && j % 3) continue;
    // Irregular clusters of flowering groundcover over the red aggregate.
    for (let k = 0; k < (detail ? 6 : 5); k++) {
      const i = j + rand(),
        r = 18.2 + rand() * 1.7,
        y = 0.26 + rand() * 0.16;
      const c = rand() < 0.54 ? 0x697234 : 0x515e26;
      b.tri(
        radial(i - 0.37, r - 0.19, 0.189),
        radial(i + 0.37, r + 0.24, 0.18),
        radial(i, r, y + 0.13),
        c,
      );
      b.tri(
        radial(i - 0.32, r + 0.24, 0.186),
        radial(i + 0.37, r - 0.24, 0.19),
        radial(i, r, y + 0.1),
        c,
      );
      const col =
        rand() < 0.44 ? 0xf9dfac : rand() < 0.52 ? 0xd36458 : 0xf0bfb4;
      b.tri(
        radial(i - 0.19, r - 0.095, y),
        radial(i + 0.2, r - 0.057, y + 0.045),
        radial(i, r + 0.116, y + 0.09),
        col,
      );
    }
  }
  const shrub = (x: number, z: number, r: number, h: number) => {
    const y = net.height(x, z);
    const point = (k: number, t: number): V => {
      const a = (k * Math.PI) / 4;
      return [
        x + r * Math.cos(a) * Math.cos(t),
        y + h * (0.48 + 0.65 * Math.sin(t)),
        z + r * Math.sin(a) * Math.cos(t),
      ];
    };
    for (let k = 0; k < 8; k++)
      for (let j = 0; j < 3; j++) {
        const a = ((j - 1) * Math.PI) / 4,
          e = (j * Math.PI) / 4;
        const c = j === 0 ? 0x385123 : rand() < 0.52 ? 0x51672a : 0x617835;
        props.quad(
          point(k, a),
          point(k, e),
          point(k + 1, e),
          point(k + 1, a),
          c,
        );
      }
  };
  for (let i = 0; i < 22; i++) {
    const [u, v] = ringPoint((192 * i) / 22, 3.55);
    shrub(u, v, 0.69 + rand() * 0.21, 1.04 + rand() * 0.13);
  }
  const bed = (u: number, v: number, h: number) =>
    surface(
      x + 3.46 + 0.941 * u - 0.338 * v,
      z - 8.5 + 0.338 * u + 0.941 * v,
      h,
    );
  b.quad(
    bed(-3, -1.7, 0.54),
    bed(-3, 1.7, 0.54),
    bed(3, 1.7, 0.54),
    bed(3, -1.7, 0.54),
    0x855840,
  );
  for (const d of [-1, 1]) {
    member(
      props,
      bed(3 * d, -1.77, 0.5),
      bed(3 * d, 1.77, 0.5),
      0.22,
      0.42,
      0xbaaa93,
    );
    member(
      props,
      bed(-3, 1.7 * d, 0.5),
      bed(3, 1.7 * d, 0.5),
      0.22,
      0.42,
      0xccb59b,
    );
  }
  for (let i = -2.6; i <= 2.7; i += 0.51)
    for (let j = -1.24; j <= 1.26; j += 0.5) {
      const [u, , v] = bed(i, j, 0.4);
      shrub(u, v, 0.34, 0.92);
      b.tri(
        bed(i - 0.17, j, 0.96),
        bed(i + 0.17, j, 1.12),
        bed(i, j + 0.22, 1.14),
        rand() > 0.51 ? 0xe3a0a9 : 0xba5057,
      );
    }
  // The central light mast is a visual approximation from the shadow.
  const base = (i: number, r: number, y: number): V => [
    x + r * Math.cos((i * Math.PI) / 12),
    ground + y,
    z + r * Math.sin((i * Math.PI) / 12),
  ];
  for (let j = 0; j < 24; j++) {
    const panel = (r: number, s: number, h: number, k: number, col: number) =>
      props.quad(
        base(j, r, h),
        base(j + 1, r, h),
        base(j + 1, s, k),
        base(j, s, k),
        col,
      );
    panel(1.53, 1.53, 0.1, 1.09, 0x88745f);
    panel(1.53, 1.33, 1.09, 1.23, 0xc0ad8e);
    panel(1.33, 0.33, 1.23, 1.23, 0xd9cbb1);
    panel(0.4, 0.163, 1.23, 18.56, 0x77868a);
    panel(1.25, 1.25, 17.43, 17.56, 0x545e62);
    if (j % 3 === 0) {
      member(
        props,
        base(j, 0, 17.61),
        base(j, 1.74, 17.28),
        0.09,
        0.14,
        0x48515a,
      );
      member(
        props,
        base(j, 1.29, 17.51),
        base(j, 1.93, 17.18),
        0.49,
        0.21,
        0x445661,
      );
      member(
        props,
        base(j, 1.3, 17.37),
        base(j, 1.86, 17.07),
        0.45,
        0.044,
        0xffefcf,
      );
    }
  }
}
export const farinosMaterial = `
vec2 fd=gcPosition.xz-vec2(${farinos.x},${farinos.z});
if(abs(fd.x)<31.&&abs(fd.y)<31.){
 float r=length(fd);
 if(r>20.44 && r<30. && (distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009)){
   float tracks=abs(abs(length(fd-vec2(.615,.24))-24.63)-2.04);
   float path=1.-smoothstep(.07,.53,abs(tracks-.79));
   float seal=1.-smoothstep(.0,.09,abs(r-21.14));
   diffuseColor.rgb*=1.04-.163*path-.22*seal-.28*(1.-smoothstep(20.46,21.5,r));
 }else if(r<17.68 && distance(vColor.rgb,vec3(.17,.24,.045))<.061){
   diffuseColor.rgb*=.55+.48*grain+.51*gcNoise(fd*3.1)+.14*gcNoise(fd*.73);
 }else if(r>17.9 && r<20.2 && distance(vColor.rgb,vec3(.188,.067,.045))<.015){
   diffuseColor.rgb*=.47+grain*.85+gcNoise(fd*19.)*.42;
 }
}
`;

// Approximate the spill of the eight mast luminaires across the circular
// carriageway without spending eight extra shadow maps. Street-level pools
// from the simulated streetlamps remain independent.
export const farinosLights = `
#if NUM_HEMI_LIGHTS > 0
 if(abs(fd.x)<44. && abs(fd.y)<44.){
  float night=1.-smoothstep(.24,.69,hemisphereLights[0].skyColor.b);
  if(night>.002) {
    float r=length(fd);
    float beam=exp(-.0071*(r-23.)*(r-23.));
    float lobe=.944+.056*cos(8.*atan(fd.y,fd.x+.0001));
    float uphill=smoothstep(.04,.77,abs((normal*mat3(viewMatrix)).y));
    outgoingLight+=night*beam*lobe*diffuseColor.rgb*mix(.082,.68,uphill)*vec3(1.,.833,.62);
  }
 }
#endif`;
