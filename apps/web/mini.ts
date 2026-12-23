import { blocks as upperBlocks } from "../../core/diego-giro.json";
import { blocks as northBlocks } from "../../core/diego-norte.json";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { diegoPoint } from "../../core/diego.ts";
import {
  miniOutline,
  miniSlab,
  miniMarks,
  miniEast,
  miniWest,
  crossU,
  type ChainPoint,
} from "../../core/mini.ts";
import type { Batch, V } from "./world.ts";
import { paintDiego } from "./diego.ts";
import { blocks } from "../../core/mini.json";
import { member } from "./matias.ts";
import { streetPole } from "./street-pole.ts";

export const miniFinish = `
    if(gcPosition.x>46221. && gcPosition.x<46284. && gcPosition.z>10519. && gcPosition.z<10582.){
      vec2 m=gcPosition.xz-vec2(46231.6,10683.4);
      vec2 p=vec2(dot(m,vec2(.165085,-.98628)),dot(m,vec2(.98628,.165085)));
      bool asphalt=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
      bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
      if(asphalt||stripe){
        vec2 g=p-vec2(127.901,1.745);
        float r=length(g);
        float ring=abs(r-5.52);
        float lane=abs(abs(p.y-1.22)-2.55);
        float stain=gcNoise(p*vec2(.67,1.4));
        float bend=smoothstep(131.,145.,p.x);
        float pair=abs(mix(ring,lane,bend)-.805);
        float rubber=1.-smoothstep(.07,.55,pair+.075*(stain-.5));
        float wearIntensity=smoothstep(114.,120.,p.x)*(1.-smoothstep(153.,162.,p.x))*(1.-smoothstep(10.,17.,abs(g.y)));
        float dust=gcNoise(p*vec2(.21,3.8))*.4+grain*.25+stain*.35;
        if(asphalt){
          float dry=(1.-smoothstep(2.94,4.52,r))*dust;
          diffuseColor.rgb*=1.-wearIntensity*rubber*(.088+.133*dust);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.133,.105),wearIntensity*dry*.29);
        }else{
          float chip=gcNoise(p*15.)*.45+grain*.33+stain*.22;
          float flake=smoothstep(.57,.81,chip+.092*rubber);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.082,.081,.086),wearIntensity*(.086+.64*flake+.133*rubber));
        }
      }
    }
`;

// Slice the concave polygon at each kerb vertex. Matching rows on a
// fixed lateral grid keeps the two halves of each cut at the same height.
function slices() {
  const poly = miniOutline.flat();
  const cuts = [...new Set(poly.map((p) => p.u))].sort((a, b) => a - b);
  const sides = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    return {
      lo: Math.min(a.u, b.u),
      hi: Math.max(a.u, b.u),
      q: (u: number) => a.q + ((u - a.u) / (b.u - a.u)) * (b.q - a.q),
    };
  });
  const out: number[][] = [];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i],
      mid = (a + b) * 0.5;
    const span = sides
      .filter((s) => s.lo < mid && s.hi > mid)
      .sort((l, r) => l.q(mid) - r.q(mid));
    for (let k = 0; k < span.length; k += 2) {
      const l = span[k],
        r = span[k + 1];
      out.push([a, b, l.q(a), l.q(b), r.q(a), r.q(b)]);
    }
  }
  return out;
}
let bands: number[][] | undefined;
export function miniScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
) {
  const own = (u: number, q: number) => {
    const p = diegoPoint(u, q);
    return inside(p.x, p.z);
  };
  const pos = (u: number, q: number, h = 0): V => {
    const p = diegoPoint(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  for (const [a, c, l, L, r, R] of (bands ??= slices())) {
    if (!own((a + c) / 2, (l + L + r + R) / 4)) continue;
    let x = pos(a, l),
      y = pos(c, L);
    for (
      let j = Math.floor(Math.min(l, L)) + 1;
      j <= Math.ceil(Math.max(r, R));
      j++
    ) {
      const X = pos(a, Math.max(l, Math.min(r, j))),
        Y = pos(c, Math.max(L, Math.min(R, j)));
      b.quad(x, y, Y, X, road);
      x = X;
      y = Y;
    }
  }
  const rim = (p: ChainPoint, d: number, h = 0) =>
    pos(p.u + p.dq * d, p.q - p.du * d, miniSlab(p.u, d) + h);
  for (const chain of miniOutline)
    for (let k = 1; k < chain.length; k++) {
      const a = chain[k - 1],
        c = chain[k],
        mid = (a.u + c.u) / 2;
      if (!own(mid, (a.q + c.q) / 2)) continue;
      const band = (
        l: number,
        r: number,
        h: number,
        H: number,
        col: number,
        pave = false,
      ) => {
        b.quad(rim(a, l, h), rim(c, l, h), rim(c, r, H), rim(a, r, H), col);
        if (pave) b.pavement.panel(b.xyz.length, -2, a.s, c.s, l, l, r, r);
      };
      band(0, 0, -0.43, -0.014, 0x776b5e);
      band(0, 0.026, -0.014, 0, 0xd4cab9);
      band(0.026, 0.178, 0, 0, Math.floor(a.s * 1.6) % 2 ? 0xb9ac9d : 0xc9bdab);
      band(0.178, 0.208, 0, 0, 0x857867);
      const tactile = Math.abs(mid - crossU) < 1.76;
      if (tactile) band(0.208, 0.808, 0, 0, 0xad6c50, true);
      band(tactile ? 0.808 : 0.208, 1.52, 0, 0, 0xccc1aa, true);
      band(1.52, 2.1, 0, 0, 0xbfb5a4, true);
      band(2.1, 2.1, 0, -1.37, 0x968471);
    }
  paintDiego(
    b,
    pos,
    own,
    crossU,
    (_, s) => (s > 0 ? miniEast : -miniWest),
    miniMarks,
  );
  // Tiled paths connect the four model entrances to the backs of the
  // pavements. A narrow edge stone closes the drop to the grass.
  for (const [u, q, U, Q] of [
    [139.16, 18.86, 138.25, 8.48],
    [121.97, 29.88, 126.13, 16.33],
    [164.25, 19.5, 157.41, 8.14],
    [154.33, -18.04, 146.04, -5.79],
  ]) {
    if (!own((u + U) / 2, (q + Q) / 2)) continue;
    const len = Math.hypot(U - u, Q - q),
      n = Math.ceil(len / 0.58);
    const f = (t: number, d: number, h = 0) =>
      pos(
        u + (U - u) * t + ((Q - q) / len) * d,
        q + (Q - q) * t - ((U - u) / len) * d,
        0.142 + h,
      );
    for (let j = 0; j < n; j++) {
      const t = j / n,
        r = (j + 1) / n;
      b.quad(f(t, -1.16), f(r, -1.16), f(r, 1.16), f(t, 1.16), 0xc5ac91);
      b.pavement.panel(b.xyz.length, -2, t * len, r * len, 0, 0, 2.32, 2.32);
      for (const s of [-1, 1]) {
        const d = s * 1.16;
        b.quad(f(t, d), f(r, d), f(r, d * 1.11), f(t, d * 1.11), 0xd3c5a9);
        b.quad(
          f(t, d * 1.11),
          f(r, d * 1.11),
          f(r, d * 1.11, -0.94),
          f(t, d * 1.11, -0.94),
          0x89755c,
        );
      }
    }
  }

  // Model posts on the outside of the surveyed footprint. Heights and
  // exact offsets are illustrative and independent of the paint fit.
  for (const [i, t] of [
    [0, 0.43],
    [1, 0.36],
    [1, 0.81],
    [2, 0.13],
    [2, 0.55],
    [3, 0.19],
  ]) {
    const p = miniOutline[i][Math.round((miniOutline[i].length - 1) * t)];
    const [x, y, z] = rim(p, 0.58);
    if (!inside(x, z)) continue;
    posts.push({ x, z, radius: 0.1, fixture: "lamp" });
    streetPole(
      props,
      (d, h, s = 0) => {
        const a = diegoPoint(
          p.u + p.dq * (0.58 - d) + s * p.du,
          p.q - p.du * (0.58 - d) + s * p.dq,
        );
        return [a.x, y + h, a.z];
      },
      2.78,
      8.05,
      0.1,
    );
  }
  for (const [u, q, ang] of [
    [116.19, 7.39, 0.27],
    [140.94, -7.53, 3.18],
    [125.07, -8.98, 1.77],
    [126.23, 14.67, -0.87],
  ]) {
    if (!own(u, q)) continue;
    const [x, y, z] = pos(u, q, 0.12);
    posts.push({ x, z, radius: 0.052, fixture: "yield" });
    const c = Math.cos(ang),
      s = Math.sin(ang);
    const f = (t: number, d: number, h: number): V => {
      const p = diegoPoint(u - c * t - s * d, q - s * t + c * d);
      return [p.x, y + h, p.z];
    };
    props.beam(f(0, 0, -0.32), f(0, 0, 2.66), 0.052, 0x69757a);
    props.beam(f(0, 0, 0), f(0, 0, 0.24), 0.081, 0x4e5658);
    for (const [w, t, col] of [
      [0.476, 0.052, 0x505758],
      [0.466, 0.064, 0xf4eee1],
      [0.442, 0.071, 0xb32c20],
      [0.314, 0.078, 0xfffcf4],
    ])
      props.tri(
        f(t, -w, 2.47 + 0.58 * w),
        f(t, w, 2.47 + 0.58 * w),
        f(t, 0, 2.47 - 1.15 * w),
        col,
      );
    for (const h of [2.28, 2.59])
      props.beam(f(0.025, -0.13, h), f(0.025, 0.13, h), 0.023, 0x999d98);
  }
}

const streetBlocks = [...blocks, ...northBlocks, ...upperBlocks];
// Preserve each footprint and the OSM floor count. The openings, finishes
// and sun protection are a visual interpretation shared by the blocks along this street.
export function miniFront(
  b: Batch,
  raw: number[],
  w: number,
  top: number,
  base: number,
  side: number,
  f: (t: number, y: number, d?: number) => V,
  near: boolean,
) {
  if (raw[0] !== 372 && raw[0] !== 310) return false;
  const block = streetBlocks.find(
    (r) => r.origin[0] === raw[1] && r.origin[1] === raw[2],
  );
  if (!block) return false;
  const west = block.number % 2 === 1;
  const a = f(0, 0),
    c = f(w, 0),
    dx = (c[0] - a[0]) / w,
    dz = (c[2] - a[2]) / w;
  const p = (u: number, y: number, d: number) => f(u, y, side * d);
  const face = (
    l: number,
    r: number,
    y: number,
    Y: number,
    d: number,
    col: number,
  ) => b.quad(p(l, y, d), p(r, y, d), p(r, Y, d), p(l, Y, d), col);
  const ledge = (
    l: number,
    r: number,
    y: number,
    d: number,
    D: number,
    h: number,
    col: number,
  ) => member(b, p(l, y, d), p(r, y, d), D, h, col);
  const ivory = 0xf2e5ce,
    slate = 0x465359,
    brick =
      block.number > 22 && block.number % 4 < 2
        ? 0xa66951
        : west
          ? 0xa6694d
          : 0xc5855f;
  const stone = west ? 0x8e8070 : 0xb09272,
    light =
      block.number > 22
        ? [0xd1bb9d, 0xf2e5ce, 0xecd4b4, 0xe3cec5][block.number % 4]
        : west
          ? 0xe1d0bc
          : 0xf0dfbb;
  const height = raw[0] / 10,
    foot = top - height,
    step = height / block.storeys;
  face(0, w, base, top, 0.019, light);
  face(0, w, base, foot + 2.94, 0.035, stone);
  face(0, w, top - 0.62, top + 0.095, 0.034, brick);
  face(0, w, top - 0.14, top + 0.16, 0.047, ivory);
  if (!near || w < 2.8) return true;
  const long = w > 17;
  const front = long && (west ? dz * side > 0 : dz * side < 0);
  // Deep reveals alternate with enclosed galleries. Recessed courtyard
  // faces retain the simpler apertures to limit the cost in distant sectors.
  const count = long ? 6 : Math.max(1, Math.floor(w / 2.95)),
    pitch = w / count;
  const dx0 = Math.floor(a[0] + a[2]);
  for (let j = 0; j < count; j++) {
    const mid = (j + 0.5) * pitch;
    const gallery = front && (j === 1 || j === 4),
      entry = front && j === 2;
    const half = Math.min(pitch * 0.414, gallery ? 1.32 : entry ? 1.13 : 0.77);
    const l = mid - half,
      r = mid + half;
    if (gallery)
      face(l - 0.19, r + 0.19, foot + 2.85, top - 0.57, 0.056, brick);
    if (front && j === 3)
      face(
        l - 0.34,
        r + 0.34,
        foot + 2.85,
        top - 0.57,
        0.048,
        west ? 0xc2a482 : 0xd9b690,
      );
    for (let k = 0; k < block.storeys; k++) {
      const y = foot + k * step;
      const low = entry && !k ? base : y + (gallery ? 0.29 : 0.86);
      const high = y + 2.36;
      const d = gallery && k ? 0.337 : 0.09;
      if (gallery && k) {
        for (const t of [l, r])
          b.quad(
            p(t, y, 0.05),
            p(t, y, d),
            p(t, y + 2.81, d),
            p(t, y + 2.81, 0.05),
            stone,
          );
        ledge(l - 0.08, r + 0.08, y + 2.68, 0.243, 0.53, 0.215, ivory);
      }
      face(l - 0.079, r + 0.079, low - 0.075, high + 0.11, d - 0.014, 0x423e37);
      const start = b.xyz.length;
      face(l, r, low, high, d, !k && entry ? 0x26373e : 0x465e6a);
      if (b.xyz.length === start + 18) b.glazing.pane(start, dx, dz);
      const shade = (k * 19 + j * 11 + block.way + dx0) % 17;
      if (!entry || k) {
        const length =
          shade < 5 ? 0.19 : shade < 8 ? 0.81 : shade === 9 ? 1.32 : 0;
        if (length)
          face(
            l,
            r,
            high - length,
            high,
            d + 0.009,
            shade === 9 ? 0x938671 : 0xd5c8ae,
          );
      }
      face(mid - 0.027, mid + 0.027, low, high, d + 0.026, ivory);
      if (!front) continue;
      face(l - 0.036, l + 0.026, low, high, d + 0.03, ivory);
      face(r - 0.026, r + 0.036, low, high, d + 0.03, ivory);
      if (gallery && k) {
        face(l, r, y + 0.87, y + 0.953, d + 0.022, ivory);
        face(l, r, y + 0.13, y + 0.69, d + 0.04, brick);
        for (const t of [mid - half * 0.51, mid + half * 0.51])
          face(t - 0.024, t + 0.024, low, high, d + 0.029, ivory);
        ledge(l - 0.12, r + 0.12, y + 0.099, 0.224, 0.56, 0.165, ivory);
      } else if (entry && !k) {
        ledge(l - 0.52, r + 0.52, high + 0.28, 0.62, 1.34, 0.18, slate);
        ledge(l - 0.56, r + 0.56, high + 0.41, 0.62, 1.38, 0.093, ivory);
        face(l, r, y + 1.86, y + 1.94, 0.15, slate);
        face(r + 0.21, r + 0.36, y + 0.64, y + 1.13, 0.098, slate);
        for (let i = 0; i < 5; i++)
          face(
            r + 0.229,
            r + 0.342,
            y + 0.7 + i * 0.072,
            y + 0.726 + i * 0.072,
            0.11,
            ivory,
          );
        member(
          b,
          p(mid + 0.12, base + 0.89, 0.172),
          p(mid + 0.12, y + 1.46, 0.172),
          0.038,
          0.052,
          0xbfb5ac,
        );
      } else {
        ledge(l - 0.139, r + 0.139, low - 0.1, 0.109, 0.32, 0.115, ivory);
        if (k === 0)
          for (let t = l + 0.08; t < r; t += 0.175)
            face(t - 0.014, t + 0.014, low, high, 0.148, slate);
      }
    }
  }
  if (front) {
    for (const t of [0.18, w - 0.18])
      member(b, p(t, base, 0.097), p(t, top - 0.6, 0.097), 0.115, 0.1, stone);
    ledge(0, w, foot + 2.97, 0.153, 0.37, 0.22, ivory);
    ledge(0, w, top + 0.11, 0.126, 0.41, 0.13, ivory);
  }
  return true;
}
