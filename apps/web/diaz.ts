import * as T from "three";
import {
  diaz,
  diazBeds,
  diazOutline,
  diazIsland,
  diazKerbs,
  diazMarks,
  diazRing,
} from "../../core/diaz.ts";
import { rng, type Network, type Point } from "../../core/network.ts";
import { wearTexture } from "./harald.ts";
import { member } from "./matias.ts";
import { roadPaint } from "./feria.ts";
import type { Batch, V } from "./world.ts";

const vertices = [...diazOutline, ...diazIsland];
const outline = (p: Point) => new T.Vector2(p.x, p.z);
const faces = T.ShapeUtils.triangulateShape(diazOutline.map(outline), [
  diazIsland.map(outline),
]);
const tau = 2 * Math.PI;
function wear(net: Network) {
  const { dab, map } = wearTexture(diaz, 128);
  for (const [i, lane] of net.diaz) {
    const ring = diazRing.has(net.way(i)[0]);
    for (let s = 0; s < lane.length; s += 0.128) {
      const { x, z, yaw } = lane.position(s / lane.length);
      for (const shift of [-0.78, 0.78]) {
        dab(
          x - Math.sin(yaw) * shift,
          z + Math.cos(yaw) * shift,
          0.62,
          ring ? 216 : 169,
        );
      }
    }
  }
  // The inside track follows the gap between the solid and dashed lines.
  for (let i = 0; i < diazIsland.length; i++) {
    const p = diazIsland[i],
      q = diazIsland[(i + 1) % diazIsland.length];
    const d = Math.hypot(p.x - q.x, p.z - q.z);
    for (let u = 0; u < d; u += 0.13)
      for (const shift of [2.28, 3.83])
        dab(
          p.x + ((q.x - p.x) * u + (q.z - p.z) * shift) / d,
          p.z + ((q.z - p.z) * u - (q.x - p.x) * shift) / d,
          0.61,
          109,
        );
  }
  for (const e of diazKerbs)
    for (let s = 0; s < e.length; s += 0.14)
      dab(e.x + s * e.tx, e.z + s * e.tz, 0.91, 255);
  return map;
}

export function buildDiaz(
  b: Batch,
  props: Batch,
  net: Network,
  wet: boolean,
  detail: boolean,
) {
  const rand = rng(1709371184);
  const color = wet ? 0x343b40 : 0x47494c;
  const v = (x: number, z: number, h = 0): V => [x, net.height(x, z) + h, z];
  const roadPoint = (p: Point): V => [
    p.x,
    p.z > 11702 && p.x < 46386
      ? net.roadHeight(p, net.ramp.inbound)
      : net.height(p.x, p.z),
    p.z,
  ];
  function face(a: Point, c: Point, d: Point) {
    const square = (a: Point, c: Point) => (c.x - a.x) ** 2 + (c.z - a.z) ** 2;
    const u = square(a, c),
      w = square(c, d),
      r = square(d, a);
    if (Math.max(u, w, r) < 2.05 ** 2) {
      b.tri(roadPoint(a), roadPoint(d), roadPoint(c), color);
      return;
    }
    if (w > u && w >= r) [a, c, d] = [c, d, a];
    else if (r > u && r > w) [a, c, d] = [d, a, c];
    const mid = { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 };
    face(a, mid, d);
    face(mid, c, d);
  }
  for (const [i, j, k] of faces) face(vertices[i], vertices[j], vertices[k]);
  // Restrict the lighting shader to the two batches that contain the
  // upper deck. Neighbouring districts should not pay for these lights.
  b.ovalLights = props.ovalLights = true;
  b.wear = wear(net);
  roadPaint(b, net, diaz, diazMarks);
  // Paired bevels, sunken gutter and slotted inlets. Normals point
  // towards the asphalt on both sides of the travelled surface.
  for (const [i, e] of diazKerbs.entries()) {
    const normal = (end: boolean) => {
      const next =
        diazKerbs[
          end
            ? i + 1 === diazIsland.length
              ? 0
              : i + 1
            : i
              ? i - 1
              : diazIsland.length - 1
        ];
      if (
        !next ||
        Math.hypot(
          e.x +
            e.tx * (end ? e.length : 0) -
            next.x -
            next.tx * (end ? 0 : next.length),
          e.z +
            e.tz * (end ? e.length : 0) -
            next.z -
            next.tz * (end ? 0 : next.length),
        ) > 0.002
      )
        return e;
      const w = Math.max(0.65, 1 + next.nx * e.nx + next.nz * e.nz);
      return { nx: (e.nx + next.nx) / w, nz: (e.nz + next.nz) / w };
    };
    const a = normal(false),
      c = normal(true);
    const at = (u: number, q: number, h: number) => {
      const t = u / e.length;
      return v(
        e.x + e.tx * u - (a.nx + (c.nx - a.nx) * t) * q,
        e.z + e.tz * u - (a.nz + (c.nz - a.nz) * t) * q,
        h,
      );
    };
    const band = (s: number, t: number, y: number, Y: number, col: number) =>
      b.quad(
        at(0, s, y),
        at(e.length, s, y),
        at(e.length, t, Y),
        at(0, t, Y),
        col,
      );
    band(-0.172, 0, 0.009, 0.007, 0x64625d);
    band(0, 0, -0.55, e.height - 0.035, 0x807c73);
    band(0, 0.034, e.height - 0.035, e.height, 0xb7b19e);
    band(0.034, 0.232, e.height, e.height, i % 3 ? 0xc0baac : 0xb1aa99);
    band(0.232, 0.28, e.height, e.height - 0.024, 0x666253);
    if (i >= diazIsland.length) {
      band(0.28, 0.92, 0.116, 0.118, 0xaa9e89);
      b.pavement.panel(b.xyz.length, -2, i, i + 1, 0, 0, 0.64, 0.64);
      band(0.92, 1.15, 0.118, 0.1, 0x948677);
      band(1.15, 1.92, 0.1, -0.6, 0x8c816b);
      // Cap the exposed end where the next approach changes width.
      for (const u of [0, e.length])
        b.quad(
          at(u, 0, -0.55),
          at(u, 0, 0.117),
          at(u, 1.15, 0.1),
          at(u, 1.15, -0.55),
          0x897d6d,
        );
    }
    if (detail && i % 13 === 4 && e.length > 0.81) {
      const part = (u: number, l: number, h: number, col: number) =>
        b.quad(
          at(u, -0.28, h),
          at(u + l, -0.28, h),
          at(u + l, 0.005, h),
          at(u, 0.005, h),
          col,
        );
      part(0.09, 0.64, 0.016, 0x242829);
      for (let j = 0; j <= 10; j++)
        part(0.1 + j * 0.059, 0.026, 0.023, 0x555853);
    }
  }
  // The inner dark planting strip is broken by four circular beds.
  const chips = b.xyz.length;
  const centre = { x: diaz.x + 1.4, z: diaz.z + 1.1 };
  const from = (p: Point, f: number) => ({
    x: centre.x + (p.x - centre.x) * f,
    z: centre.z + (p.z - centre.z) * f,
  });
  const gravel = (p: Point, f: number, h: number) => {
    const a = from(p, f);
    return v(a.x, a.z, h);
  };
  for (let i = 0; i < diazIsland.length; i++) {
    const a = diazIsland[i],
      c = diazIsland[(i + 1) % diazIsland.length];
    const band = (u: number, t: number, h: number, col: number) =>
      b.quad(
        gravel(a, u, h),
        gravel(c, u, h),
        gravel(c, t, h),
        gravel(a, t, h),
        col,
      );
    for (let j = 0; j < 12; j++) {
      const dark = j >= 5 && j < 10;
      band(j / 12, (j + 1) / 12, 0.138, dark ? 0x623f32 : 0x736e64);
    }
    band(0.986, 1, 0.143, 0x514b43);
    band(0.15, 0.16, 0.17, 0x9a8b76);
  }
  b.pavement.add(chips, b.xyz.length, 8, 1, 0);

  function succulent(x: number, z: number, size: number) {
    const y = net.height(x, z) + 0.16;
    const leaves = detail ? 18 : 8;
    b.circle(x, y + 0.045, z, 0.48 * size, 0x392f21, undefined, 9);
    for (let i = 0; i < leaves; i++) {
      const a = i * 2.399 + rand() * 0.32,
        w = size * (0.35 + 0.57 * rand()),
        h = size * (1.17 - w * 0.68);
      const leaf = (f: number, s: number, l: number): V => [
        x + Math.cos(a) * f * w - Math.sin(a) * s * size,
        y + l * h,
        z + Math.sin(a) * f * w + Math.cos(a) * s * size,
      ];
      const p = leaf(0, 0, 0),
        tip = leaf(1, 0, 0.89),
        mid = leaf(0.45, 0, 0.68);
      for (const side of [-1, 1]) {
        const edge = leaf(0.49, side * 0.102, 0.55);
        props.tri(p, edge, mid, side < 0 ? 0x425535 : 0x506437);
        props.tri(mid, edge, tip, side < 0 ? 0x718251 : 0x9ba568);
      }
    }
  }
  for (const bed of diazBeds) {
    const at = (i: number, r: number, h: number) =>
      v(
        bed.x + Math.cos((tau * i) / 36) * r,
        bed.z + Math.sin((tau * i) / 36) * r,
        h,
      );
    const begin = b.xyz.length;
    for (let j = 0; j < 36; j++) {
      const band = (r: number, R: number, h: number, H: number, c: number) =>
        b.quad(at(j, r, h), at(j + 1, r, h), at(j + 1, R, H), at(j, R, H), c);
      const d = bed.radius;
      band(0, d, 0.26, 0.23, 0x4e3b2b);
      band(d, d + 0.12, 0.23, 0.32, 0x8c7c69);
      band(d + 0.12, d + 0.43, 0.32, 0.32, 0xc0b29d);
      band(d + 0.43, d + 0.5, 0.32, 0.16, 0x8d8170);
      band(d + 0.5, d + 1.38, 0.16, 0.16, 0x877b69);
      if (j % 3 === 0) {
        const [x, , z] = at(j, 1.87, 0);
        succulent(x, z, 0.63 + rand() * 0.32);
      }
    }
    b.pavement.add(begin, b.xyz.length, 8, 0.8, 0.6);
    succulent(bed.x, bed.z, 1.52);
  }
  for (const f of [0.595, 0.708])
    for (let i = 0; i < 180; i += detail ? 3 : 6) {
      const p = from(diazIsland[i], f);
      if (diazBeds.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 4.95))
        succulent(p.x, p.z, 0.65 + rand() * 0.3);
    }

  // An original bronze ribbon landmark at the scale documented for
  // La Ballena. The curved faces and the plinth are simulated geometry.
  const bottom = net.height(centre.x, centre.z) + 0.17;
  const at = (u: number, h: number, q: number): V => [
    centre.x + 0.434 * u + 0.901 * q,
    bottom + h,
    centre.z - 0.901 * u + 0.434 * q,
  ];
  for (const [r, h, H, col] of [
    [3.5, -0.35, 0.27, 0x938776],
    [2.65, 0.27, 0.54, 0xc5bda9],
    [1.56, 0.54, 0.73, 0x6a655b],
  ]) {
    const ring = (j: number, y: number) =>
      at(r * Math.sin((tau * j) / 36), y, r * Math.cos((tau * j) / 36));
    for (let j = 0; j < 36; j++) {
      props.quad(ring(j, h), ring(j + 1, h), ring(j + 1, H), ring(j, H), col);
      props.tri(at(0, H, 0), ring(j, H), ring(j + 1, H), col);
    }
  }
  for (const side of [-1, 1]) {
    const arch = (u: number, r: number, s: number): V => {
      const a = 5.56 * u - 0.96;
      const h = 12.52 - 5.48 * Math.cos(a);
      const d = 0.83 + side * 0.37;
      return at(
        side * ((5.26 + r) * Math.sin(a)),
        h - r * Math.cos(a),
        side * (d + 0.45 * Math.sin(2 * a)) + s,
      );
    };
    member(
      props,
      at(side * 0.44, 0.65, side * 0.44),
      arch(0, 0, 0),
      1.12,
      1.05,
      0xb3a38b,
    );
    member(
      props,
      at(side * 0.15, 0.65, -side * 0.27),
      arch(0.21, 0, 0),
      0.82,
      0.76,
      0xc4b49e,
    );
    for (let k = 0; k < 64; k++) {
      const a = k / 64,
        c = (k + 1) / 64;
      const w = (t: number) => 0.57 - 0.29 * t;
      const face = (r: number, q: number, R: number, Q: number, col: number) =>
        props.quad(
          arch(a, r * w(a), q * 0.34),
          arch(c, r * w(c), q * 0.34),
          arch(c, R * w(c), Q * 0.34),
          arch(a, R * w(a), Q * 0.34),
          col,
        );
      face(1, -1, 1, 1, 0x947854);
      face(-1, -1, -1, 1, 0x40392d);
      face(1, -1, -1, -1, 0x6a5540);
      face(1, 1, -1, 1, 0x776549);
      face(0.95, 1.01, 0.71, 1.01, 0x798271);
    }
    for (const t of [0, 1]) {
      const r = 0.57 - 0.29 * t;
      props.quad(
        arch(t, r, -0.34),
        arch(t, -r, -0.34),
        arch(t, -r, 0.34),
        arch(t, r, 0.34),
        0x6f5842,
      );
    }
  }
  // Two recessed projectors just outside the footing.
  for (const s of [-1, 1]) {
    member(
      props,
      at(0, 0.15, s * 4.04),
      at(0, 0.41, s * 4.04),
      0.38,
      0.35,
      0x444037,
    );
    member(
      props,
      at(-0.24, 0.39, s * 4.04),
      at(0.24, 0.39, s * 4.04),
      0.35,
      0.17,
      0x35312e,
    );
    member(
      props,
      at(-0.18, 0.48, s * 4.04),
      at(0.18, 0.48, s * 4.04),
      0.28,
      0.022,
      0xffefd1,
    );
  }
  // Estimate the gravel shoulder and rail behind the south chevrons,
  // stopping short of the portal lintel and the modelled ramp guards.
  const rail = (j: number, h: number): V => {
    const f = j / 18,
      x = 46388.4 + 26.2 * f,
      z = 11719.94 + 1.23 * f + 1.08 * Math.sin(Math.PI * f);
    return v(x, z, h);
  };
  for (let j = 0; j < 18; j++) {
    const a = rail(j, 0),
      c = rail(j + 1, 0);
    const lo = (p: V, d: number, h: number) => v(p[0], p[2] + d, h);
    const begin = b.xyz.length;
    b.quad(
      lo(a, -3.3, -0.17),
      lo(c, -3.3, -0.17),
      lo(c, 0, 0.03),
      lo(a, 0, 0.03),
      0x837763,
    );
    b.quad(
      lo(a, 0, 0.03),
      lo(c, 0, 0.03),
      lo(c, 3.9, -0.15),
      lo(a, 3.9, -0.15),
      0x766956,
    );
    b.pavement.add(begin, b.xyz.length, 8, 0.93, 0.37);
    member(props, rail(j, -0.41), rail(j, 0.93), 0.105, 0.105, 0x596468);
    for (const h of [0.48, 0.91])
      member(props, rail(j, h), rail(j + 1, h), 0.085, 0.08, 0x838b87);
    if (j === 17)
      member(props, rail(18, -0.4), rail(18, 0.93), 0.11, 0.11, 0x596468);
  }
  // Estimated pole positions and optics on the island margin.
  for (let i = 4; i < 180; i += 15) {
    const e = diazKerbs[i];
    const head = (q: number, h: number) => v(e.x + e.nx * q, e.z + e.nz * q, h);
    member(props, head(-1.3, 0.1), head(-1.3, 1.03), 0.31, 0.31, 0x60645b);
    member(props, head(-1.3, 0.88), head(-1.3, 8.35), 0.143, 0.143, 0x68706d);
    member(props, head(-1.3, 8.14), head(0.59, 8.91), 0.104, 0.104, 0x73817d);
    member(props, head(0.48, 8.87), head(1.62, 8.87), 0.43, 0.17, 0x47535c);
    member(props, head(0.59, 8.77), head(1.54, 8.77), 0.36, 0.06, 0xffefd1);
    props.lamps.push(head(1.04, 8.68));
  }
}

// A soft contribution from the distant poles keeps their pools visible
// beyond the moving budget of real-time spotlights. The landmark receives
// two warm uplights. Mask by height to keep the lower bores independent.
const lampOffsets = Array.from({ length: 12 }, (_, i) => {
  const e = diazKerbs[4 + 15 * i];
  return (
    "vec2(" +
    (e.x + e.nx * 1.04 - diaz.x).toFixed(3) +
    "," +
    (e.z + e.nz * 1.04 - diaz.z).toFixed(3) +
    ")"
  );
});
export const diazLights = `
 #if NUM_HEMI_LIGHTS > 0
 if(abs(gcPosition.x-46405.)<50. && abs(gcPosition.z-11667.)<59. && gcPosition.y>146.){
   vec2 localDR=gcPosition.xz-vec2(46405.,11667.);
   float darkDR=1.-smoothstep(.26,.76,hemisphereLights[0].skyColor.b);
   if(darkDR>.003){
    if(gcPosition.y<151.4){
     float lightDR=0.;
     ${lampOffsets.map((p) => `{vec2 d=localDR-${p};lightDR+=exp(-dot(d,d)*.017);}`).join("\n")}
     outgoingLight+=darkDR*lightDR*diffuseColor.rgb*vec3(.69,.54,.39);
    }
    vec3 dp=gcPosition-vec3(46406.4,150.38,11668.1);
    if(dot(dp.xz,dp.xz)<55. && dp.y>-.22){
      vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      float power=0.;
      for(int k=-1;k<=1;k+=2){
        vec3 l=vec3(3.64,.29,1.77)*vec3(float(k),1.,float(k))-dp;
        float falloff=1./(1.+.017*dot(l,l));
        float aim=smoothstep(.04,.77,dot(normalize(-l),vec3(-.25*float(k),.96,-.12*float(k))));
        power+=falloff*aim*(.21+.79*abs(dot(n,normalize(l))));
      }
      outgoingLight+=darkDR*power*diffuseColor.rgb*vec3(4.3,3.55,2.4);
    }
   }
 }
 #endif
`;
