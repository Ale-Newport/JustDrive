import { streetLens } from "./street-lighting.ts";
import * as T from "three";
import {
  harald,
  haraldOutline,
  haraldMarks,
  flickPanels,
  flickEdges,
  flickLevel,
} from "../../core/harald.ts";
import { flickArc, type Movement } from "../../core/harald-lanes.ts";
import type { Network, Point } from "../../core/network.ts";
import { roadPaint } from "./feria.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

// Rasterise wheel paths and gutter staining once per loaded junction.
// A single-channel mask follows the actual six curves, including the slip.
// The brightness weights describe visual wear, not measured traffic counts.
export function wearTexture(origin: Point, span: number) {
  const texels = 5,
    size = span * texels,
    img = new Uint8Array(size * size);
  const dab = (x: number, z: number, r: number, strength: number) => {
    const u = (x - origin.x) * texels + size / 2 - 0.5,
      v = (z - origin.z) * texels + size / 2 - 0.5;
    r *= texels;
    for (let i = Math.max(0, Math.floor(u - r)); i <= u + r && i < size; i++)
      for (
        let j = Math.max(0, Math.floor(v - r));
        j <= v + r && j < size;
        j++
      ) {
        const d = Math.max(0, 1 - ((u - i) ** 2 + (v - j) ** 2) / (r * r));
        const k = i + j * size;
        img[k] = Math.max(img[k], strength * d * d);
      }
  };
  const map = new T.DataTexture(img, size, size, T.RedFormat);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  map.userData.bounds = new T.Vector3(origin.x, origin.z, span);
  return { map, dab };
}
export function flickWear() {
  const { map, dab } = wearTexture({ x: harald.x, z: harald.z + 8 }, 64);
  for (const move of ["NS", "SN", "EN", "ES", "NE", "SE"] as Movement[]) {
    const { total, sample } = flickArc(move);
    for (let s = 0; s < total; s += 0.14) {
      const { x, z, yaw } = sample(s);
      const alpha =
        Math.min(1, s / 3, (total - s) / 3) * (move.includes("E") ? 137 : 202);
      for (const q of [-0.78, 0.78])
        dab(x - Math.sin(yaw) * q, z + Math.cos(yaw) * q, 0.57, alpha);
    }
  }
  for (const e of flickEdges)
    for (let t = 0; t < e.length; t += 0.14)
      dab(e.x + e.tx * t, e.z + e.tz * t, 0.92, 255);
  return map;
}
export const flickShader = `
 if (gcHasWear && (distance(vColor.rgb,vec3(.063,.067,.072))<.012 ||
     distance(vColor.rgb,vec3(.034,.044,.051))<.009 ||
     distance(vColor.rgb,vec3(.807,.784,.687))<.012)) {
    vec2 uvHF=(gcPosition.xz-gcWearBounds.xy)/gcWearBounds.z+.5;
    float exposureHF=texture2D(gcWear,uvHF).r;
    float scrubHF=gcNoise(surface*vec2(2.4,.51))*.58+grain*.42;
    float fadeHF=.132+.28*scrubHF;
    if(vColor.r>.7) fadeHF+=.53*smoothstep(.43,.69,scrubHF);
    diffuseColor.rgb*=1.-exposureHF*fadeHF;
 }
`;

const outline = haraldOutline.map((p) => new T.Vector2(p.x, p.z));
const faces = T.ShapeUtils.triangulateShape(outline, []);
export function buildHarald(
  b: Batch,
  props: Batch,
  net: Network,
  wet: boolean,
) {
  const vertex = (x: number, z: number, h = 0): V => [
    x,
    net.height(x, z) + h,
    z,
  ];
  const v = (p: Point) => vertex(p.x, p.z);
  const road = wet ? 0x343b40 : 0x47494c;
  // Bisect shared edges at the same metric threshold. The long diagonals
  // of the T must follow the terrain underneath the road paint.
  function face(p: Point, q: Point, r: Point) {
    const d = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
    const a = d(p, q),
      c = d(q, r),
      e = d(r, p);
    if (Math.max(a, c, e) < 1.65 ** 2) {
      b.tri(v(p), v(r), v(q), road);
      return;
    }
    if (c > a && c >= e) [p, q, r] = [q, r, p];
    else if (e > a && e > c) [p, q, r] = [r, p, q];
    const m = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
    face(p, m, r);
    face(m, q, r);
  }
  for (const [a, c, d] of faces)
    face(haraldOutline[a], haraldOutline[c], haraldOutline[d]);
  b.wear = flickWear();
  for (const [side, row] of flickPanels.entries()) {
    const at = (p: (typeof row)[number], d: number, h: number) =>
      vertex(p.x + p.ox * d, p.z + p.oz * d, h);
    for (let j = 1; j < row.length; j++) {
      const a = row[j - 1],
        c = row[j];
      const quad = (
        s: number,
        t: number,
        y: number,
        Y: number,
        h: number,
        H: number,
        color: number,
      ) => b.quad(at(a, s, y), at(c, s, Y), at(c, t, H), at(a, t, h), color);
      quad(-0.19, 0, 0.009, 0.009, 0.009, 0.009, 0x726f67);
      quad(0, 0, -0.17, -0.17, a.h, c.h, 0x8b857c);
      quad(0, 0.205, a.h, c.h, a.h, c.h, j % 3 === 0 ? 0xc1bcb0 : 0xcac6b9);
      const tactile = a.h < 0.135 || c.h < 0.135;
      quad(
        0.205,
        1.3,
        a.h - 0.004,
        c.h - 0.004,
        flickLevel(a.h, 1.3),
        flickLevel(c.h, 1.3),
        tactile ? 0xbc7860 : 0xb0aaa2,
      );
      b.pavement.panel(
        b.xyz.length,
        tactile ? -3 : -2,
        a.u,
        c.u,
        0.205,
        0.205,
        1.3,
        1.3,
      );
      quad(
        1.3,
        3.8,
        flickLevel(a.h, 1.3),
        flickLevel(c.h, 1.3),
        0.124,
        0.124,
        0xb0aaa2,
      );
      b.pavement.panel(b.xyz.length, -2, a.u, c.u, 1.3, 1.3, 3.8, 3.8);
      quad(3.8, 3.8, 0.124, 0.124, -0.85, -0.85, 0x857663);
      if (j % 17 === 7 && !tactile) {
        // A slotted metal drain in the channel, clear of the tactile slabs.
        const strip = (u: number, w: number, h: number, color: number) => {
          const pt = (s: number, d: number) =>
            vertex(
              a.x + (c.x - a.x) * s + a.ox * d,
              a.z + (c.z - a.z) * s + a.oz * d,
              h,
            );
          b.quad(
            pt(u, -0.28),
            pt(w, -0.28),
            pt(w, -0.026),
            pt(u, -0.026),
            color,
          );
        };
        strip(0, 1, 0.017, 0x494945);
        for (let k = 0; k < 7; k++)
          strip(0.05 + k * 0.13, 0.117 + k * 0.13, 0.021, 0x1b1b19);
      }
    }
    // Estimated street lighting. The lamp heads also drive the night pass.
    const pole = row.reduce((best, p) =>
      Math.abs(p.u - [10.2, 15, 20][side]) <
      Math.abs(best.u - [10.2, 15, 20][side])
        ? p
        : best,
    );
    const p = (d: number, h: number) => at(pole, d, h);
    member(props, p(0.84, 0.08), p(0.84, 6.83), 0.124, 0.124, 0x4c5150);
    member(props, p(0.84, 0.09), p(0.84, 0.7), 0.192, 0.192, 0x393e3d);
    member(props, p(0.84, 6.83), p(0.42, 7.36), 0.112, 0.12, 0x606465);
    member(props, p(0.42, 7.36), p(-1.28, 7.61), 0.086, 0.1, 0x606465);
    member(props, p(-1.28, 7.61), p(-2.04, 7.61), 0.33, 0.16, 0x4b504f);
    member(
      props,
      p(-1.34, 7.51),
      p(-1.97, 7.51),
      0.302,
      0.046,
      streetLens(0xe6e1d2),
    );
    props.lamps.push(p(-1.66, 7.47));
  }
  roadPaint(b, net, harald, haraldMarks);
}
