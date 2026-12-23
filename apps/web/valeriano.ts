import { garden } from "../../core/radiales.json";
import { streetPole } from "./street-pole.ts";
import { at } from "../../core/light-frame.ts";
import { radialArms, outerLip } from "../../core/radiales.ts";
import type { Trunk } from "../../core/contact.ts";
import type { Batch, V } from "./world.ts";
import type { Network, Point, Pose } from "../../core/network.ts";
import {
  ringPoint,
  radius,
  laneRadius,
  kerb,
  outer,
  sectors,
  valeriano,
} from "../../core/valeriano.ts";
import { paseoFrame, paseoPoint, paseoEnd } from "../../core/paseo.ts";
import { buildRadiales } from "./radiales.ts";
import { avenueOrigin, flares, outerWalks } from "../../core/avenue.ts";
import { valerianoLinks } from "../../core/valeriano-lanes.ts";
import {
  planOrbit,
  steerOrbit,
  orbitPose,
} from "../../core/valeriano-orbit.ts";
import type { Mark } from "../../core/markings.ts";

import palms from "../../core/palms.json";

// Store interpolated cover in the green channel of the island alone.
// Surface variation is generated locally. No orthophoto pixels are shipped.
export const islandFinish = `
 if (abs(gcPosition.x-${valeriano.x})<20.&&abs(gcPosition.z-${valeriano.z})<20.) {
   vec2 bed=gcPosition.xz-vec2(${valeriano.x},${valeriano.z});
   float radius=length(bed);
   float fleck=.47*gcNoise(bed*9.7)+.53*grain;
   if(radius<17.05&&abs(vColor.r-.3126)<.0006&&abs(vColor.b-.1432)<.0006) {
     float turf=smoothstep(.22,.74,vColor.g+.31*(fleck-.5));
     float mulch=gcNoise(bed*1.72)*.32+gcNoise(bed*.34)*.33+fleck*.35;
     vec3 grass=mix(vec3(.061,.084,.026),vec3(.195,.238,.084),mulch);
     vec3 earth=mix(vec3(.247,.163,.104),vec3(.538,.452,.316),mulch);
     diffuseColor.rgb=mix(earth,grass,turf)*(.67+.66*fleck);
     diffuseColor.rgb+=.04*smoothstep(.69,.86,fleck);
   }
   if(radius>=17.04&&radius<19.52&&gcPosition.y>0.){
    float angle=atan(bed.y,bed.x)*.15915494309;
    float course=floor((radius-17.04)*5.);
    float blocks=floor((17.14+course*.2)*18.48);
    vec2 uv=vec2(angle*blocks+.5*mod(course,2.),(radius-17.04)*5.);
    vec2 seam=abs(fract(uv)-.5);
    float joint=smoothstep(.455,.495,max(seam.x,seam.y));
    float nearTile=1.-smoothstep(.028,.127,length(fwidth(bed)));
    float color=hash2(floor(uv));
    diffuseColor.rgb*=(.73+.55*fleck)*mix(1.,.86+.25*color-.37*joint,nearTile);
   }
 }
`;
const cover = palms.beds.rows.map((row) =>
  Array.from(row, (c) => parseInt(c, 16) / 15),
);
export function groundCover(j: number, i: number) {
  const a = cover[Math.min(cover.length - 1, i)],
    n = a.length;
  const t = ((j % sectors) * n) / sectors;
  const k = Math.floor(t);
  return a[k] + (a[(k + 1) % n] - a[k]) * (t - k);
}

// The avenue's gutter channel is unused inside the ring. Project pairs of
// tyre paths there at the same texel density as the paint. Only these eight
// links and eight lane changes contribute, independent of the current seed.
const paths = new WeakMap<Network, Mark[]>();
export function ringTracks(net: Network) {
  const known = paths.get(net);
  if (known) return known;
  const marks: Mark[] = [];
  const point = (p: Pose, side: number): [number, number] => [
    p.x - avenueOrigin.x - side * 0.776 * Math.sin(p.yaw),
    p.z - avenueOrigin.z + side * 0.776 * Math.cos(p.yaw),
  ];
  function stamp(a: Pose, b: Pose, width: number) {
    if (radius(a) > 32.45 || radius(b) > 32.45) return;
    for (const side of [-1, 1])
      marks.push({ a: point(a, side), b: point(b, side), width });
  }
  for (const [edge, link] of valerianoLinks(net)) {
    if (!link.limit) continue;
    const steps = Math.ceil(link.length / 0.45);
    for (let i = 0; i < steps; i++)
      stamp(link.position(i / steps), link.position((i + 1) / steps), 1.02);
    if (!link.entry) continue;
    const route = planOrbit(net, net.choices(edge)[0], 0.99);
    if (!route) continue;
    const driver = { ...link.position(1), v: 5, orbit: route };
    let prior = driver;
    for (let s = 0.5; s <= route.station; s += 0.5) {
      steerOrbit(driver, route, s, []);
      const next = {
        ...driver,
        ...orbitPose(
          route,
          ringPoint(link.merge - s / laneRadius, laneRadius),
          s,
        ),
      };
      if (route.phase === "in" || route.phase === "out")
        stamp(prior, next, 0.91);
      prior = next;
    }
  }
  paths.set(net, marks);
  return marks;
}

// Tie the different survey frames to the outer circumference. All the
// artwork, including the give-way bars, uses the same surface mask.
export function buildValeriano(
  b: Batch,
  props: Batch,
  posts: Trunk[],
  pavement: Batch,
  net: Network,
  road: number,
  inside: (x: number, z: number) => boolean,
) {
  const pos = ({ x, z }: Point, h = 0): V => [x, net.height(x, z) + h, z];
  // Lighting is interpretive. Georeferenced trees retain their positions.
  const pole = (
    p: { x: number; z: number; yaw: number },
    reach: number,
    h: number,
  ) => {
    if (!inside(p.x, p.z)) return;
    posts.push({ x: p.x, z: p.z, radius: 0.11, fixture: "lamp" });
    const base = net.height(p.x, p.z);
    streetPole(
      props,
      (d, h, along = 0) => {
        const v = at(d, along, p);
        return [v.x, base + h, v.z];
      },
      reach,
      h,
      0.11,
    );
  };
  if (inside(valeriano.x, valeriano.z)) {
    for (const { section, width, length, count } of outerWalks) {
      for (let j = 0; j < count; j++) {
        const point = (i: number, d: number, h: number) =>
          pos(section(i / count, d), h);
        const band = (
          l: number,
          r: number,
          c: number,
          h: number,
          k = h,
          tile = false,
        ) => {
          b.quad(
            point(j, l, h),
            point(j + 1, l, h),
            point(j + 1, r, k),
            point(j, r, k),
            c,
          );
          if (tile)
            b.pavement.panel(
              b.xyz.length,
              -2,
              (j * length) / count,
              ((j + 1) * length) / count,
              l,
              l,
              r,
              r,
            );
        };
        band(0, 0, 0x8e8980, -0.26, 0.129);
        band(0, 0.026, 0xd4cdc1, 0.129, 0.145);
        band(0.026, 0.18, j % 3 ? 0xc2bcb1 : 0xd0cbbf, 0.145);
        band(0.18, 0.27, 0x918579, 0.145, 0.136);
        for (let d = 0.27; d < width; d += 0.49) {
          const end = Math.min(d + 0.49, width);
          const height = (at: number) =>
            0.136 + (0.009 * (at - 0.27)) / (width - 0.27);
          band(d, end, 0xaaa79f, height(d), height(end), true);
        }
        band(width, width, 0x918579, 0.145, -0.31);
      }
    }
    for (let j = 0; j < sectors; j++) {
      const a = (-j * Math.PI * 2) / sectors,
        t = (-(j + 1) * Math.PI * 2) / sectors;
      const band = (
        l: number,
        r: number,
        c: number,
        h = 0,
        k = h,
        batch = b,
      ) => {
        batch.quad(
          pos(ringPoint(a, l), h),
          pos(ringPoint(t, l), h),
          pos(ringPoint(t, r), k),
          pos(ringPoint(a, r), k),
          c,
        );
      };
      for (let i = 0; i < 10; i++)
        band(
          kerb + ((outer - kerb) * i) / 10,
          kerb + ((outer - kerb) * (i + 1)) / 10,
          road,
          0,
          0,
          pavement,
        );
      band(kerb, kerb, 0x9c948b, -0.18, 0.13);
      band(kerb, kerb - 0.025, 0xd7d1c6, 0.13, 0.148);
      band(kerb - 0.025, kerb - 0.265, j % 2 ? 0xc2bcb1 : 0xd0cbbf, 0.148);
      band(kerb - 0.265, kerb - 0.32, 0x897e70, 0.148, 0.128);
      for (let i = 0; i < 34; i++) {
        const l = i * 0.5,
          r = i === 33 ? 17.04 : l + 0.5;
        const before = b.rgb.length;
        band(l, r, 0xb8a188, 0.128);
        const A = groundCover(j, i),
          B = groundCover(j + 1, i),
          C = groundCover(j + 1, i + 1),
          D = groundCover(j, i + 1);
        let offset = before;
        for (const v of [A, B, C, C, D, A]) {
          b.rgb[offset++] = 0.3126;
          b.rgb[offset++] = v;
          b.rgb[offset++] = 0.1432;
        }
      }
      band(17.04, 17.13, 0x948275, 0.128, 0.145);
      band(17.13, 17.38, j % 5 === 0 ? 0xc0ad98 : 0xad9d8b, 0.145);
      band(17.38, 17.48, 0x86705f, 0.145, 0.116);
      const k = Math.floor(72 * ((0.5 - (j + 0.5) / sectors + 1) % 1));
      const planted = garden.arcs.some(([slot]) => slot === k);
      band(17.48, 18.45, planted ? 0x544731 : 0x9b8067, 0.116, 0.13);
      band(18.45, kerb - 0.32, planted ? 0x61583d : 0x9f846e, 0.13, 0.128);
    }
  }
  for (let i = 0; i < 8; i++) {
    const yaw = ((i + 0.28) * Math.PI) / 4;
    pole({ ...ringPoint(yaw, 18.16), yaw }, 3.18, 8.52);
  }
  for (const a of radialArms)
    for (const l of a.legs) {
      for (const u of [l.u - 4.9, l.u + 10.3]) {
        const p = at(u, l.sign * (outerLip(l, u) + 0.56), a.site);
        pole({ ...p, yaw: p.yaw - (l.sign * Math.PI) / 2 }, 2.96, 7.73);
      }
    }
  buildRadiales(b, pavement, net, road, inside);
  for (const { sign, start, section } of flares) {
    const pin = paseoPoint(paseoEnd, start.q * 0.5);
    if (!inside(pin.x, pin.z)) continue;
    const p = (j: number, i: number) => pos(section(j / 16, i / 16));
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++)
        pavement.quad(p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1), road);
      const side = (j: number, x: number, h: number) => {
        const { u, q } = paseoFrame(section(j / 16, 1));
        return pos(paseoPoint(u, q + sign * x), h);
      };
      const strip = (lo: number, hi: number, c: number, h: number, H = h) => {
        b.quad(
          side(j, lo, h),
          side(j + 1, lo, h),
          side(j + 1, hi, H),
          side(j, hi, H),
          c,
        );
      };
      strip(0, 0, 0x90877c, -0.28, 0.13);
      strip(0, 0.026, 0xd3cabe, 0.13, 0.145);
      strip(0.026, 0.18, j % 3 ? 0xd0cbbf : 0xc2bcb1, 0.145);
      strip(0.18, 0.24, 0x8c8278, 0.145, 0.136);
      strip(0.24, 3.8, 0xaaa79f, 0.136, 0.145);
      b.pavement.panel(
        b.xyz.length,
        -2,
        start.u + j,
        start.u + j + 1,
        0.24,
        0.24,
        3.8,
        3.8,
      );
      strip(3.8, 3.8, 0x8c8278, 0.145, -0.31);
    }
  }
}
