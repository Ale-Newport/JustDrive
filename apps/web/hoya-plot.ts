import block from "../../core/hoya-alta.json";
import { upperPoint } from "../../core/alferez-sur.ts";
import { upperOutside } from "./alferez-sur.ts";
import site from "../../core/hoya-plot.json";
import { homeSite, eastLip } from "../../core/home.ts";
import { at, frame } from "../../core/light-frame.ts";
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
if(street.x>10.2 && street.x<126. && street.y>121. && street.y<181.){
   bool dust=distance(vColor.rgb,vec3(.46778,.37124,.26225))<.001;
   if(dust || distance(vColor.rgb,vec3(.18447,.12744,.08228))<.001){
      float crust=gcNoise(street*.53)*.46+gcNoise(street*2.34)*.32+.22*grain;
      float pebble=gcNoise(street*13.4)*.68+.32*grain;
      vec3 dirt=mix(vec3(.064,.046,.039),vec3(.247,.178,.128),smoothstep(.17,.79,crust));
      float gravel=smoothstep(.53,.87,pebble);
      if(dust)dirt=mix(dirt,vec3(.46,.395,.305),.34+.5*crust);
      diffuseColor.rgb=dirt*(.66+.6*pebble)+gravel*.147;
   }else if(distance(vColor.rgb,vec3(.28744,.24228,.19807))<.001){
      vec2 uv=vec2((street.x+street.y)/.51,gcPosition.y/.235);
      uv.x+=.5*mod(floor(uv.y),2.);
      float join=min(abs(fract(uv.x+.5)-.5),abs(fract(uv.y+.5)-.5));
      diffuseColor.rgb*=.72+.21*hash2(floor(uv))+.12*grain-.26*(1.-smoothstep(.009,.051+length(fwidth(uv)),join));
   }
}`;

// Five independent pale streaks visible on both surveys. Keep them split,
// including where the lower path disappears behind the outbuilding.
const traces = block.traces as [number, number[], number][];
function trailAt(e: number, branch: boolean) {
  for (const [start, stations] of traces) {
    const t = e - start;
    if (stations[0] < 145 !== branch || t < 0 || t > stations.length - 1)
      continue;
    const i = Math.min(stations.length - 2, Math.floor(t));
    return {
      u: stations[i] + (stations[i + 1] - stations[i]) * (t - i),
      width: Math.max(
        0.018,
        Math.min(t, stations.length - 1 - t, 1) *
          (0.51 + 0.09 * Math.sin(e * 1.72)),
      ),
    };
  }
}
export function upperLimits(e: number) {
  const t = (a: number, b: number) =>
    Math.min(1, Math.max(0, (e - a) / (b - a)));
  const cut = lotSection(end);
  return {
    north:
      cut.north +
      (146 - cut.north) * t(54, 59) -
      21 * t(80, 84) +
      4 * t(84, 121),
    south:
      cut.south +
      (179.54 - cut.south) * t(54, 63) -
      2.04 * t(63, 72) -
      0.5 * t(72, 121),
  };
}
export function buildUpperPlot(b: Batch, net: Network, detail: boolean) {
  const random = rng(935899176);
  const soil = 0x776451,
    dust = 0xb6a48c;
  const lift = ([x, y, z]: V, h: number): V => [x, y + h, z];
  const point = (e: number, u: number): V => {
    const { x, z } = at(u, -e, homeSite);
    const rise =
      -0.105 +
      0.03 * Math.sin(e * 0.94 + u * 1.41) +
      0.016 * Math.sin(e * 3.1 - u * 0.49);
    return [x, net.height(x, z) + rise, z];
  };
  const wall = (a: V, c: V, h: number, pillar: boolean) => {
    b.quad(lift(a, -0.88), lift(c, -0.88), lift(c, h), lift(a, h), 0x92877b);
    member(b, lift(a, h), lift(c, h), 0.24, 0.095, 0xbfb5a6);
    if (pillar)
      member(b, lift(a, -0.21), lift(a, h + 0.08), 0.21, 0.2, 0xb8aa98);
  };
  // Cut both trails directly into the terrain. No decals hovering over the
  // grade or projecting through the retaining walls. Reuse section 54.
  const n = detail ? 13 : 7;
  let prev: V[] = [];
  const side: V[] = [];
  for (let e = end; e <= 121; e++) {
    const { north, south } = upperLimits(e);
    const main = trailAt(e, false),
      spur = trailAt(e, true);
    const middle = main?.u ?? (e < 65 ? 156 : e < 90 ? 151 : 154);
    const branch = spur?.u ?? (north + middle) * 0.5;
    const row: V[] = [];
    const span = (a: number, c: number, steps: number) => {
      for (let i = 0; i <= steps; i++)
        row.push(point(e, a + ((c - a) * i) / steps));
    };
    const steep = e > 80 && e <= 84;
    const steps = Math.floor(n / 2);
    span(north, branch - (spur?.width ?? 0.018), steps);
    span(
      branch + (spur?.width ?? 0.018),
      middle - (main?.width ?? 0.018),
      n - steps,
    );
    span(middle + (main?.width ?? 0.018), south, n);
    if (prev.length) {
      for (let i = 1; i < row.length; i++) {
        const path = i === steps + 1 ? spur : i === n + 2 ? main : undefined;
        b.quad(
          prev[i - 1],
          row[i - 1],
          row[i],
          prev[i],
          path && path.width > 0.018 ? dust : soil,
        );
      }
      wall(prev[0], row[0], steep ? 1.12 : 1.32, e % 4 === 1);
      wall(prev.at(-1)!, row.at(-1)!, e < 72 ? 1.75 : 1.27, e % 4 === 1);
    }
    prev = row;
  }
  // Close the last narrow wedge against the actual edge of the
  // widening pavement in its own local frame.
  const edge = (u: number) => {
    let s = u - 5;
    for (let j = 0; j < 3; j++)
      s += u - frame(upperPoint(s, upperOutside(s, 1)), homeSite).u;
    return upperPoint(s, upperOutside(s, 1));
  };
  for (const v of prev) {
    const p = edge(frame({ x: v[0], z: v[2] }, homeSite).u);
    side.push([p.x, net.height(p.x, p.z) + 0.119, p.z]);
  }
  for (let i = 1; i < side.length; i++) {
    const a = side[i - 1],
      c = side[i];
    b.quad(prev[i - 1], a, c, prev[i], soil);
    wall(a, c, 1.04, i % 3 === 0);
  }
  wall(prev[0], side[0], 1.32, true);
  wall(prev.at(-1)!, side.at(-1)!, 1.27, true);
  // Clumps on the south boundary, scattered gravel, stems and folded
  // fleshy rosettes elsewhere. Distribution and species are interpretive.
  const count = detail ? 1850 : 250;
  for (let i = 0; i < count; i++) {
    const e = 55 + random() * 64;
    const { north, south } = upperLimits(e);
    const belt = i < 169 && e > 77;
    const u = belt
      ? south - 0.9 - random() * 3.3
      : north + 0.72 + random() * (south - north - 1.44);
    if (
      [true, false].some(
        (branch) => Math.abs((trailAt(e, branch)?.u ?? 0) - u) < 0.87,
      )
    )
      continue;
    const [x, y, z] = point(e, u);
    const p = (a: number, r: number, h: number): V => [
      x + Math.cos(a) * r,
      y + h,
      z + Math.sin(a) * r,
    ];
    const angle = random() * 6.28;
    const hue = Math.sin(0.4 * e + 0.54 * u) + Math.cos(e * 0.6 - u * 0.07);
    const succulent = belt || hue > 1.3,
      stone = !succulent && random() < 0.37;
    const h = belt
      ? 0.73 + random() * 1.23
      : succulent
        ? 0.32 + random() * 0.42
        : stone
          ? 0.07 + random() * 0.18
          : 0.12 + random() * 0.31;
    const leaves = succulent ? (detail ? 15 : 8) : 5;
    for (let j = 0; j < leaves; j++) {
      const a = angle + j * (stone ? Math.PI * 0.4 : 2.4);
      if (stone)
        b.tri(
          p(a, h, -0.073),
          p(a + Math.PI * 0.4, h, -0.073),
          p(angle, 0.23 * h, h * 0.65),
          j < 2 ? 0x655643 : 0x9d8b72,
        );
      else if (succulent) {
        const r = (0.24 + random() * 0.55) * h;
        const tip = p(
          a,
          r * (1.15 + random() * 0.51),
          h * (1.26 - (0.66 * r) / h),
        );
        const mid = p(a, r * 0.62, h * 0.45);
        const color = belt
          ? j % 2
            ? 0x46512f
            : 0x596539
          : j % 2
            ? 0x657445
            : 0x788049;
        for (const sign of [-1, 1]) {
          const flank = p(a + sign * 0.44, r * 0.69, h * 0.32);
          b.tri(p(a, 0.04, -0.11), flank, mid, 0x414824);
          b.tri(mid, flank, tip, color);
        }
      } else
        b.tri(
          p(a - 0.76, h * 0.2, -0.08),
          p(a + 0.76, h * 0.2, -0.08),
          p(a, h * 0.63, h * (0.45 + random() * 0.6)),
          hue > 0 ? 0x726f3e : 0xa48654,
        );
    }
  }
}
