import site from "../../core/hoya-plot.json";
import { homeSite, eastLip } from "../../core/home.ts";
import { at } from "../../core/light-frame.ts";
import { rng, type Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// East from the road axis. Only the two edge alignments and the pale
// centreline come from imagery. Use the same height field as the street.
export const entrance = eastLip(162) + 4.85;
const end = 54;
export function lotSection(e: number) {
  const t = Math.max(0, Math.min(e - site.start, site.path.length - 1)),
    i = Math.min(site.path.length - 2, Math.floor(t));
  return {
    north: site.north[0] + site.north[1] * e,
    south: site.south[0] + site.south[1] * e,
    trail: site.path[i] + (site.path[i + 1] - site.path[i]) * (t - i),
    width:
      0.55 *
      Math.min(1, Math.max(0, (site.start + site.path.length - 1 - e) / 8)),
  };
}
export function buildPlot(b: Batch, net: Network, detail: boolean) {
  const random = rng(11468);
  const point = (e: number, u: number, h = 0): V => {
    const { x, z } = at(u, -e, homeSite);
    const land = Math.min(1, Math.max(0, (e - entrance) / 1.9));
    const rise =
      0.122 +
      land *
        (-0.227 +
          0.03 * Math.sin(e * 0.94 + u * 1.41) +
          0.016 * Math.sin(e * 3.1 - u * 0.49));
    return [x, net.height(x, z) + rise + h, z];
  };
  const transect = (e: number) => {
    const { north, south, trail, width } = lotSection(e);
    const w = Math.max(0.018, width * (0.77 + 0.53 * random()));
    const a = trail - w,
      b = trail + w;
    const samples = detail ? 13 : 7;
    const row: number[] = [];
    for (let j = 0; j <= samples; j++)
      row.push(north + ((a - north) * j) / samples);
    for (let j = 0; j <= samples; j++)
      row.push(b + ((south - b) * j) / samples);
    return row.map((u) => point(e, u));
  };
  const soil = 0x776451,
    dust = 0xb6a48c;
  let last = transect(entrance);
  const cuts = detail ? 72 : 38;
  for (let j = 1; j <= cuts; j++) {
    const e = entrance + ((end - entrance) * j) / cuts;
    const row = transect(e);
    for (let i = 1; i < row.length; i++) {
      const path = i === row.length * 0.5 && e < site.start + site.path.length;
      b.quad(last[i - 1], row[i - 1], row[i], last[i], path ? dust : soil);
      if (j === cuts) {
        const lower = ([x, y, z]: V): V => [x, y - 0.97, z];
        b.quad(row[i - 1], row[i], lower(row[i]), lower(row[i - 1]), soil);
      }
    }
    for (const k of [0, row.length - 1]) {
      const lift = ([x, y, z]: V, h: number): V => [x, y + h, z];
      const a = last[k],
        d = row[k];
      const h = k === 0 ? 1.32 : 1.75;
      b.quad(lift(a, -0.88), lift(d, -0.88), lift(d, h), lift(a, h), 0x92877b);
      member(b, lift(a, h), lift(d, h), 0.23, 0.084, 0xbfb5a6);
      if (j % 6 === 1 || j === cuts)
        member(b, lift(a, -0.21), lift(a, h + 0.047), 0.2, 0.17, 0xb8aa98);
    }
    last = row;
  }
  if (!detail) return;
  // Deterministic tufts and stones. Keep the centre trace and the entire
  // pedestrian pavement clear. Interleave dry stems and evergreen blades.
  for (let i = 0; i < 1450; i++) {
    const e = entrance + 0.35 + (end - entrance - 0.6) * random() ** 1.37;
    const { north, south, trail, width } = lotSection(e);
    const u = north + 0.29 + random() * (south - north - 0.58);
    if (Math.abs(trail - u) < width + 0.28) continue;
    const [x, y, z] = point(e, u);
    const p = (a: number, r: number, h: number): V => [
      x + Math.cos(a) * r,
      y + h,
      z + Math.sin(a) * r,
    ];
    const angle = random() * Math.PI;
    if (random() < 0.37) {
      const size = 0.03 + random() ** 3 * 0.17;
      for (let j = 0; j < 5; j++) {
        const a = angle + j * Math.PI * 0.4;
        b.tri(
          p(a, size, -0.056),
          p(a + Math.PI * 0.4, size, -0.056),
          p(angle, 0.27 * size, size * 0.72),
          j < 2 ? 0x685746 : 0x897360,
        );
      }
    } else {
      const height = 0.124 + random() ** 2 * 0.291;
      const green = Math.sin(u * 0.87 - e * 0.92) + Math.cos(e * 0.37) > 0.48;
      const n = green ? 9 : 6;
      for (let j = 0; j < n; j++) {
        const a = angle + j * 2.4,
          r = height * 0.19;
        b.tri(
          p(a - 0.72, r, -0.067),
          p(a + 0.72, r, -0.067),
          p(
            a,
            (0.32 + random() * 0.51) * height,
            height * (0.52 + random() * 0.61),
          ),
          green ? (j % 2 ? 0x6a6e3a : 0x454d27) : j % 2 ? 0xb3975e : 0x897147,
        );
      }
    }
  }
}

export const plotShader = `
if(street.x>10.2 && street.x<55. && street.y>148. && street.y<181.){
   bool dust=distance(vColor.rgb,vec3(.46778,.37124,.26225))<.001;
   if(dust || distance(vColor.rgb,vec3(.18447,.12744,.08228))<.001){
      float crust=gcNoise(street*.53)*.46+gcNoise(street*2.34)*.32+.22*grain;
      float pebble=gcNoise(street*13.4)*.68+.32*grain;
      vec3 dirt=mix(vec3(.064,.046,.039),vec3(.247,.178,.128),smoothstep(.17,.79,crust));
      float gravel=smoothstep(.53,.87,pebble);
      if(dust)dirt=mix(dirt,vec3(.46,.395,.305),.34+.5*crust);
      diffuseColor.rgb=dirt*(.66+.6*pebble)+gravel*.147;
   }else if(distance(vColor.rgb,vec3(.28744,.24228,.19807))<.001){
      vec2 uv=vec2(street.x/.51,gcPosition.y/.235);
      uv.x+=.5*mod(floor(uv.y),2.);
      float join=min(abs(fract(uv.x+.5)-.5),abs(fract(uv.y+.5)-.5));
      diffuseColor.rgb*=.72+.21*hash2(floor(uv))+.12*grain-.26*(1.-smoothstep(.009,.051+length(fwidth(uv)),join));
   }
}`;
