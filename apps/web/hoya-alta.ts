import estate from "../../core/mercedes.json";
import * as T from "three";
import sites from "../../core/harald-blocks.json";
import data from "../../core/hoya-alta.json";
import { rng, type Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

const [ox, oz] = data.origin;
export function upperBlock(row: number[]) {
  return (
    data.source.length === row.length &&
    data.source.every((v, i) => v === row[i])
  );
}

// Cadastral floor counts and shared boundaries. A common model datum for
// the central stair and wings, separate pads for the small outbuildings.
export function upperParts(net: Network) {
  const datum = net.groundHeight(45893, 11510) + 0.7;
  return data.parts.map(({ floors, ring }) => {
    const outline = ring.map(([x, z]) => new T.Vector2(ox + x, oz + z));
    const base =
      floors === 1
        ? Math.max(...outline.map((v) => net.groundHeight(v.x, v.y))) - 0.3
        : floors === 2
          ? net.groundHeight(45912, 11513)
          : datum;
    return { floors, ring, outline, base, top: base + 3.1 * floors };
  });
}

export function flickBuilding(row: number[]) {
  const block = estate.block;
  if (
    row[1] === block.source[1] &&
    row.length === block.source.length &&
    block.source.every((v, i) => row[i] === v)
  )
    return block;
  if (row[1] < 458870 || row[1] > 459390 || row[2] < 115330 || row[2] > 116640)
    return;
  return sites.find(
    (s) =>
      s.source.length === row.length && s.source.every((v, i) => v === row[i]),
  );
}
export function flickParts(site: (typeof sites)[number], net: Network) {
  const [x, z] = site.origin;
  // A shared reference for the street, horizon and light atlas. The school
  // retains the existing detailed OSM geometry at street level.
  const base =
    site.kind === "school"
      ? Math.max(
          ...site.source
            .slice(1)
            .flatMap((a, i) =>
              i % 2 ? [] : [net.height(a / 10, site.source[i + 2] / 10)],
            ),
        ) - 0.38
      : net.groundHeight(x, z) - (site.kind === "residential" ? 0.78 : 0.3);
  return site.parts.map(({ floors, ring, support }) => ({
    floors,
    ring,
    base,
    top: base + floors * 3.1,
    support,
    outline: ring.map(([a, b]) => new T.Vector2(x + a, z + b)),
  }));
}

// Shared roof elevations for the skyline and the street illumination bake.
// The tile format stores decimetres.
export function expandUpperBlock(
  row: number[],
  net: Network,
  append: (outline: number[], roof: number) => void,
) {
  const site = flickBuilding(row);
  if (!site && !upperBlock(row)) return false;
  for (const { floors, outline, top } of site
    ? flickParts(site, net)
    : upperParts(net))
    append(
      [floors * 31, ...outline.flatMap(({ x, y }) => [x * 10, y * 10])],
      top,
    );
  return true;
}

export function upperResidence(
  b: Batch,
  row: number[],
  net: Network,
  near: boolean,
) {
  const site = flickBuilding(row);
  if (site?.kind === "school" || (!site && !upperBlock(row))) return false;
  const mercedes = site === estate.block;
  const clinic = site?.kind === "hospital",
    apartments = site?.kind === "residential";
  const parts = site
    ? flickParts(site, net)
    : upperParts(net).map((p) => ({ ...p, support: 0 }));
  const random = rng(site?.id ?? data.id);
  // Match the exact roof height across the two directions of each seam,
  // including the two adjacent single-storey parts on different pads.
  const seams = new Map<string, number>();
  const key = (a: T.Vector2, c: T.Vector2) => [a.x, a.y, c.x, c.y].join(",");
  for (const { outline, top } of parts)
    outline.forEach((v, j) =>
      seams.set(key(outline[(j + 1) % outline.length], v), top),
    );
  for (const { floors, ring, outline, base, top, support } of parts) {
    const roof = outline.map(({ x, y }): V => [x, top, y]);
    for (const [a, c, d] of T.ShapeUtils.triangulateShape(outline, []))
      b.tri(
        roof[a],
        roof[c],
        roof[d],
        clinic
          ? 0x94897b
          : apartments
            ? 0xb26252
            : floors <= 2
              ? 0xb48672
              : floors === 5
                ? 0xb26252
                : 0xb76e59,
      );
    const plaster = clinic
      ? 0xdfdfd8
      : apartments
        ? floors === 7 || (mercedes && floors === 13)
          ? 0xb9644a
          : 0xe6d6bb
        : floors === 5
          ? 0xb9644a
          : floors < 3
            ? 0xd4bea8
            : 0xe6d6bb;
    for (const [i, a] of outline.entries()) {
      const c = outline[(i + 1) % outline.length],
        w = a.distanceTo(c);
      const neighbor = seams.get(key(a, c));
      if (neighbor !== undefined && neighbor >= top) continue;
      const dx = (c.x - a.x) / w,
        dz = (c.y - a.y) / w;
      const f = (t: number, y: number, d = 0): V => [
        a.x + dx * t + dz * d,
        y,
        a.y + dz * t - dx * d,
      ];
      const face = (
        l: number,
        r: number,
        y: number,
        h: number,
        d: number,
        col: number,
      ) => b.quad(f(l, y, d), f(r, y, d), f(r, h, d), f(l, h, d), col);
      const beam = (
        l: number,
        r: number,
        y: number,
        d: number,
        depth: number,
        h: number,
        col: number,
      ) => member(b, f(l, y, d), f(r, y, d), depth, h, col);
      const low =
        neighbor ??
        (support
          ? base + support * 3.1
          : Math.min(
              net.groundHeight(a.x, a.y),
              net.groundHeight(c.x, c.y),
              base,
            ) - 1.15);
      face(0, w, low, top + 0.31, 0, plaster);
      face(0, w, top - 0.24, top - 0.12, 0.022, 0xb36a51);
      face(0, w, top, top + 0.3, -0.13, 0xe4cdb5);
      beam(0, w, top + 0.31, -0.06, 0.22, 0.094, 0xf6e8cd);
      if (ring[i][2] || neighbor !== undefined || support) continue;
      if (site) {
        // Recessed floor lines and a dressed stone base, broken at returns.
        for (let l = 1; l < floors; l++) {
          const y = base + 3.1 * l;
          face(0, w, y - 0.16, y - 0.06, 0.017, clinic ? 0x5c8485 : 0xb28f77);
          if (near && w > 2) beam(0, w, y - 0.04, 0.065, 0.15, 0.084, 0xece3d3);
        }
        if (w > 3 && near) {
          member(
            b,
            f(0.18, base, 0.125),
            f(0.18, top, 0.125),
            0.089,
            0.09,
            0x978e7a,
          );
          for (let l = 0; l < floors; l++)
            beam(
              0.09,
              0.27,
              base + l * 3.1 + 0.63,
              0.124,
              0.136,
              0.049,
              0x4f524d,
            );
        }
      }
      face(0, w, low, base + 0.43, 0.015, 0x897262);
      if (w < 2.1) continue;
      // Keep railings and reveals on the façades facing the crossing.
      // Windows on the inner and far façades retain their glass shader.
      const detail =
        near &&
        (!apartments ||
          (a.x < 45950 && a.y > 11560) ||
          (mercedes && (dz > 0 || dx < 0)));
      const count = Math.max(1, Math.round(w / (clinic ? 2.54 : 3.08)));
      for (let k = 0; k < count; k++) {
        const x = (w * (k + 0.5)) / count;
        for (let j = 0; j < floors; j++) {
          const y = base + 3.1 * j;
          const balcony =
            !clinic &&
            j > 0 &&
            w > (mercedes ? 4.7 : 6) &&
            (k === 0 || k === count - 1);
          const door =
            j === 0 &&
            (site
              ? floors >= 3 && w > 6 && k === Math.floor(count / 2)
              : floors === 3 && w > 5 && w < 8);
          const l = x - (balcony ? 0.87 : 0.7),
            r = x + (balcony ? 0.87 : 0.7);
          const floor =
            door && site ? net.height(a.x + dx * x, a.y + dz * x) + 0.13 : y;
          const sill =
              door && site ? floor : y + (door || balcony ? 0.14 : 0.88),
            lintel = y + 2.49;
          face(l - 0.1, r + 0.1, sill - 0.1, lintel + 0.1, 0.036, 0x645346);
          const glazing = b.xyz.length;
          face(
            l,
            r,
            sill,
            lintel,
            0.064,
            random() > 0.77 ? 0x718181 : 0x354853,
          );
          if (door) b.glazing.lobby(b.xyz, glazing);
          else if (b.xyz.length - glazing === 18)
            b.glazing.pane(glazing, dx, dz);
          face(x - 0.032, x + 0.032, sill, lintel, 0.091, 0xf5ebd6);
          if (site && door) {
            beam(
              l - 0.4,
              r + 0.4,
              lintel + 0.265,
              0.69,
              1.42,
              0.19,
              clinic ? 0x39636a : 0x9a735c,
            );
            beam(
              l - 0.38,
              r + 0.38,
              lintel + 0.132,
              1.39,
              0.076,
              0.073,
              0xf2eee3,
            );
            face(l - 0.27, l - 0.13, sill + 1.17, sill + 1.5, 0.15, 0x343b3c);
            for (const q of [-1, 1])
              member(
                b,
                f(x + q * 0.087, sill + 0.78, 0.158),
                f(x + q * 0.087, sill + 1.39, 0.158),
                0.034,
                0.043,
                0xc0bcae,
              );
          }
          if (!detail) continue;
          for (const edge of [l - 0.049, r + 0.049])
            member(
              b,
              f(edge, sill - 0.05, 0.08),
              f(edge, lintel + 0.087, 0.08),
              0.09,
              0.09,
              0xe9e0ca,
            );
          beam(l - 0.17, r + 0.17, lintel + 0.13, 0.103, 0.25, 0.147, 0xffefd7);
          beam(l - 0.13, r + 0.13, sill - 0.058, 0.095, 0.244, 0.085, 0xe8d8c0);
          if (clinic && !door) {
            for (const h of [0.46, 1.19])
              face(l, r, sill + h, sill + h + 0.047, 0.121, 0xd4e5e2);
          } else if (!door) {
            const rows = 1 + Math.floor(random() ** 3 * 12);
            for (let m = 0; m < rows; m++) {
              const h = lintel - m * 0.098;
              face(l, r, h - 0.091, h, 0.124, 0xbda991);
            }
          }
          if (!balcony) continue;
          beam(l - 0.21, r + 0.21, y + 0.043, 0.41, 0.88, 0.17, 0xf6e9d4);
          beam(l - 0.2, r + 0.2, y + 0.038, 0.86, 0.026, 0.072, 0xb65a40);
          const bar = 0x424745;
          beam(l - 0.14, r + 0.14, y + 1.16, 0.78, 0.062, 0.066, bar);
          beam(l - 0.14, r + 0.14, y + 0.32, 0.78, 0.042, 0.041, bar);
          for (let m = -5; m <= 5; m++)
            member(
              b,
              f(x + 0.202 * m, y + 0.11, 0.78),
              f(x + 0.202 * m, y + 1.15, 0.78),
              0.031,
              0.033,
              bar,
            );
          for (const t of [l - 0.14, r + 0.14]) {
            for (const h of [0.32, 1.16])
              member(b, f(t, y + h), f(t, y + h, 0.79), 0.053, 0.052, bar);
            for (const d of [0.15, 0.36, 0.57])
              member(b, f(t, y + 0.11, d), f(t, y + 1.15, d), 0.03, 0.03, bar);
          }
        }
      }
    }
  }
  return true;
}

// Procedural finishes only. Keep the unshifted cadastral footprint in
// projected space so the grain does not move with the floating origin.
export const upperFinish = `
 bool mercedes=abs(gcPosition.x-45999.)<24.&&abs(gcPosition.z-10313.)<23.;
 if(mercedes||(street.x>72.&&street.x<126.&&street.y>175.&&street.y<210.)||
    (gcPosition.z>11524.&&gcPosition.z<11668.&&gcPosition.x>45886.&&gcPosition.x<45974.)){
    vec2 p=gcPosition.xz-vec2(45890.,11510.);
    vec2 uv=vec2(dot(p,vec2(.974,.227)),dot(p,vec2(-.227,.974)));
    if(mercedes)uv=vec2(dot(p,vec2(.673,.740)),dot(p,vec2(-.740,.673)));
    bool terracotta=distance(vColor.rgb,vec3(.45641,.23840,.16827))<.001||
      distance(vColor.rgb,vec3(.4452,.12214,.08438))<.001||
      distance(vColor.rgb,vec3(.47353,.15593,.0999))<.001;
    bool render=distance(vColor.rgb,vec3(.48515,.12744,.06848))<.001||
      distance(vColor.rgb,vec3(.65837,.51492,.39157))<.001||
      distance(vColor.rgb,vec3(.7913,.67244,.49693))<.001;
    if(terracotta){
      vec2 tile=uv*3.2;
      vec2 insideTile=abs(fract(tile)-.5);
      float joint=smoothstep(.454,.493,max(insideTile.x,insideTile.y));
      float fade=1.-smoothstep(.2,.82,length(fwidth(tile)));
      diffuseColor.rgb*=.79+.18*hash2(floor(tile))+.23*gcNoise(uv*.58)+.067*grain-.27*joint*fade;
    }else if(render){
      vec2 vertical=vec2(uv.x+uv.y,gcPosition.y);
      float wash=gcNoise(vertical*vec2(2.4,.15))*.52+gcNoise(vertical*vec2(.43,.23))*.33+.15*grain;
      float cornice=1.-smoothstep(0.,.61,mod(192.085-gcPosition.y,3.1));
      diffuseColor.rgb*=.86+.25*wash+.098*grain-.137*cornice*wash;
    }else if(distance(vColor.rgb,vec3(.25016,.16827,.12214))<.001){
      vec2 block=vec2((uv.x+uv.y)*2.1,gcPosition.y*4.);
      block.x+=.5*mod(floor(block.y),2.);
      vec2 edge=abs(fract(block)-.5);
      float bond=smoothstep(.443,.489,max(edge.x,edge.y))*(1.-smoothstep(.1,.8,length(fwidth(block))));
      diffuseColor.rgb*=.64+.19*hash2(floor(block))+.23*gcNoise(surface*2.7)+.21*grain+.36*bond;
    }
 }
 if(gcPosition.z>11333. && gcPosition.z<11601. && gcPosition.x>45900. && gcPosition.x<45960.
    && distance(vColor.rgb,vec3(.80695,.78354,.68669))<.001){
    float wear=gcNoise(gcPosition.xz*4.82)*.32+gcNoise(gcPosition.xz*vec2(.67,2.1))*.24+grain*.44;
    diffuseColor.rgb*=.98-.65*smoothstep(.57,.84,wear);
 }`;
