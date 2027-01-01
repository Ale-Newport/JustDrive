import { northScrub } from "./hoya-lot.ts";
import { canopyBatches, type Crown } from "./canopy-batches.ts";
import { crownDetail } from "./street-detail.ts";
import type { StreetField } from "../../core/pavements.ts";
import { fastRoad } from "../../core/crossroads.ts";
import { mimosaPavement } from "../../core/mimosa.ts";
import { ojedaPavement } from "../../core/ojeda.ts";
import { trees as ojedaTrees } from "../../core/ojeda.json";
import juanSurvey from "../../core/juan-carlos.json";
import { trees as gregorioTrees } from "../../core/gregorio.json";
import { gregorioPavement } from "../../core/gregorio.ts";
import { profesorMast } from "./profesor.ts";
import { profesorPavement } from "../../core/profesor-road.ts";
import { waste as diegoBins } from "../../core/diego-norte.json";
import { doblePavement } from "../../core/diego-norte.ts";
import { diegoWalls } from "./diego.ts";
import { garden as ringBeds } from "../../core/radiales.json";
import { ringPoint, valeriano, outer as ringR } from "../../core/valeriano.ts";
import { streetLens } from "./street-lighting.ts";
import { avenueBed } from "./paseo.ts";
import { paseoFrame } from "../../core/paseo.ts";
import { at as schoolAt } from "../../core/light-frame.ts";
import { albahaca } from "../../core/saramago.ts";
import { pathCorner, riseSurvey } from "../../core/pirez-rise.ts";
import { courtSurvey, courtPoint } from "../../core/pirez-court.ts";
import { mouthAxis, mouthSurvey, mouthBeds } from "../../core/mouth-frame.ts";
import { pirezSurvey } from "../../core/pirez.ts";
import { haraldPavement, flickEdges, nearHarald } from "../../core/harald.ts";
import {
  nearUpper,
  upperFrame,
  upperLip,
  upperHeight,
  upperJoin,
} from "../../core/alferez-sur.ts";
import {
  buildPalms,
  palmSurvey,
  pilarPalm,
  ramblasTree,
  parkPalms,
  palmShadow,
} from "./palms.ts";
import { aisleTrees } from "../../core/donante.ts";
import { pilarPoint } from "../../core/pilar.ts";
import transects from "../../core/canopy.json";
import south from "../../core/hoya-sur.json";
import { farinosPavement } from "../../core/farinos.ts";
import { alferezPavement } from "../../core/alferez.ts";
import { feria, approaches, armFrame, kerb } from "../../core/feria.ts";
import { schoolWall } from "./feria-grounds.ts";
import { feriaPavement } from "../../core/feria.ts";
import {
  avenuePlan,
  avenuePavement,
  avenueAccess,
  avenues,
  crossSection,
} from "../../core/avenue.ts";
import { garden as shrubs } from "../../core/central-walk.json";
import {
  at,
  frame as centralFrame,
  plan as sitePlan,
} from "../../core/lights.ts";
import { frame as fondosFrame, cx as fx, cz as fz } from "../../core/fondos.ts";
import { coordinates as matiasFrame } from "../../core/matias.ts";
import matiasPlan from "../../core/matias.json";
import type { Trunk } from "../../core/contact.ts";
import patios from "../../core/patios.json";
import { customProps } from "./albahaca.ts";
import { localPavement } from "../../core/lazaro.ts";
import plan from "../../core/parque.json";
import * as T from "three";
import { streetBounds } from "./street-bounds.ts";
import {
  rng,
  sharedWay,
  distance,
  width,
  type Network,
} from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { boulevards, kerbWidth, mallStops } from "../../core/mall.ts";
import { northPavement, northSlab } from "../../core/alferez-norte.ts";
import {
  northBeds,
  northSurvey,
  nearNorth,
  northSite,
  northEdge,
  northInner,
  northRoot,
  northStart,
  northEnd,
  northRow,
} from "../../core/norte-frame.ts";
import { landingTree } from "../../core/hoya-landing.ts";
import { treeWell } from "./hoya.ts";
import { hillSurvey } from "../../core/graderio.ts";

// Green extent measured towards the road, not trunk or crown height.
// Fit the envelope of the existing clusters rather than scaling the
// trunk, roots or their collision cylinders.
const juanTrees = new Set(juanSurvey.points.map((p) => p[0]));
export const crownEdge = new Map<number, number>(
  [
    ...transects.hoya,
    ...transects.segura,
    ...transects.avenida,
    ...transects.valeriano,
  ].map(([id, , edge]) => [id!, edge!]),
);
// The map does not say which footpaths go over a bridge. Those that cross a
// motorway, or a street in a cutting, cannot lie on the ground there.
function elsewhere(net: Network, x: number, z: number) {
  if (Math.abs(net.levels?.at(x, z) ?? 0) > 1.2) return true;
  for (const i of net.near(x, z, 12)) {
    const r = net.way(i);
    if (!r[8] && fastRoad(r[3]) && net.project({ x, z }, i).d < width(r) / 2)
      return true;
  }
  return false;
}

export function crownShape(edge: number) {
  const radius = Math.min(5.85, Math.max(1.16, edge / 1.29));
  const mature = Math.min(1, Math.max(0, (edge - 1.6) / 5));
  return {
    radius,
    mature,
    reach: Math.min(11.9, 3.8 + edge * 1.14),
    shade: 0.19 + 0.225 * mature,
  };
}

// Branch cards are generated once per scene. Every crown combines several
// intersecting, independently tilted clusters in world space.
export function leafTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d")!,
    r = rng(87021);
  const twig = (x: number, y: number, a: number, l: number, depth: number) => {
    const u = x + l * Math.cos(a),
      v = y + l * Math.sin(a);
    g.strokeStyle = "#59432b";
    g.lineWidth = 0.85 + depth * 0.7;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
    if (depth > 0) {
      for (const d of [-1, 0, 1])
        twig(
          u,
          v,
          a + d * (0.5 + r() * 0.72),
          l * (0.55 + r() * 0.36),
          depth - 1,
        );
    } else {
      // Tapered leaf pairs grow along the terminal shoots.
      for (let j = 0; j < 19; j++) {
        const s = r() * 6.28,
          rad = r() * 34;
        const light = 20 + Math.floor(r() * 34) - Math.floor(v / 34);
        const hue = 64 + r() * 38;
        const h = 1.5 + r() * 2.9,
          w = 4 + r() * 8;
        const along = Math.cos(s),
          across = Math.sin(s);
        g.setTransform(
          along,
          across,
          -across,
          along,
          u + along * rad,
          v + across * rad,
        );
        g.fillStyle = "hsl(" + hue + " 29% " + light + "%)";
        g.beginPath();
        g.moveTo(-w, 0);
        g.quadraticCurveTo(-0.25 * w, -h * 1.95, w, 0);
        g.quadraticCurveTo(0.1 * w, h * 1.68, -w, 0);
        g.fill();
        g.fillStyle =
          j % 4 === 1 ? "rgba(204,231,175,.32)" : "rgba(252,231,123,.21)";
        g.beginPath();
        g.moveTo(-w, 0);
        g.quadraticCurveTo(-0.25 * w, -h * 1.87, w, 0);
        g.lineTo(-w, h * 0.1);
        g.fill();
        g.resetTransform();
      }
    }
  };
  for (let i = 0; i < 11; i++) twig(256, 256, 2.4 * i, 48 + r() * 25, 3);
  // Shorter interior shoots break up the empty annulus left by the
  // long outer branches. Keep the existing silhouette and seed sequence.
  for (let i = 0; i < 5; i++) twig(256, 256, 0.87 + 2.4 * i, 15 + r() * 19, 2);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A point conflicting with the modelled drivable lane needs review. Hide
// conflicting scenery rather than moving its georeferenced coordinates.
export function intrudes(net: Network, x: number, z: number) {
  if (
    mimosaPavement({ x, z }) ||
    ojedaPavement({ x, z }) ||
    gregorioPavement({ x, z }) ||
    profesorPavement({ x, z }) ||
    doblePavement({ x, z }) ||
    avenueAccess({ x, z })
  )
    return true;
  const n = net.nearest({ x, z }, 8);
  if (!n.edge) return false;
  const r = net.way(n.edge);
  if (
    northPavement(r[0], { x, z }) ||
    haraldPavement({ x, z }) ||
    farinosPavement({ x, z }) ||
    alferezPavement(r[0], { x, z }) ||
    feriaPavement(r[0], { x, z })
  )
    return true;
  if (avenuePavement(r[0], { x, z })) return true;
  if (r[0] === sharedWay)
    return (
      distance({ x, z }, net.point(n.edge, n.t, true)) < width(r) / 2 + 0.15
    );
  return (
    !r[8] && (n.d < width(r) * 0.5 + 0.15 || localPavement(r[0], { x, z }))
  );
}

// Approximate crown centres read from the park cutout. Keep them apart
// from PBF node IDs and the survey of measured radii in crownEdge.
const parkEdges = new Map<number, number>();
type PointFeature = [string, number, number, number];
const parkClumps = new Map<number, PointFeature[]>();
for (const [i, [u, v, r]] of [
  [-0.52, -18.95, 2.4],
  [7.95, -21.65, 2.69],
  [14.58, -16.48, 2.89],
  [26.3, -9.41, 2.64],
  [31.03, -12.1, 1.71],
  [37.98, -10.51, 2.42],
  [48.72, -22.79, 1.72],
  [56.21, -25.03, 1.55],
  [58.95, -12.77, 1.37],
  [63.11, -19.35, 1.62],
  [70.17, -16.85, 1.44],
  [36.33, -39.62, 1.85],
  [28.85, -36.49, 1.44],
  [9.09, -40.15, 1.91],
  [48.17, -31.58, 1.12],
  [-7.36, -26.44, 1.48],
  [-11.46, -30.7, 1.61],
  [13.93, -33.95, 1.54],
  [58.1, 8.32, 1.98],
  [62.33, 13.3, 1.21],
  [69.57, 15.46, 2.14],
  [74.73, 3.8, 1.48],
  [76.15, 8.88, 1.43],
  [46.74, -3.11, 1.4],
  [54.37, -7.2, 1.64],
  [80.2, 10.32, 1.3],
  ...aisleTrees,
  // East edge of the Guillermo garden. Estimates of crown centres
  // traced from the latest orthophoto, omitting existing mapped trees.
  [94.62, -38.9, 1.77],
  [98.34, -33.16, 1.92],
  [100.8, -28.3, 1.43],
  [105.44, -24, 1.33],
  [107.7, -18.68, 1.46],
  [110.32, -11.9, 1.7],
  [112.67, -4.43, 1.58],
  [114.7, 1.7, 1.21],
  [115.1, 8.24, 1.56],
  [117.69, 14.7, 1.23],
  [118.83, 20.87, 1.38],
  [120.5, 26.7, 1.8],
  [121.52, 31.29, 1.28],
  [101.28, 35.65, 1.65],
  [87.6, 33.05, 1.62],
  [72.96, 15.92, 1.38],
  [84.51, -11.83, 1.29],
].entries()) {
  const { x, z } = pilarPoint(u, v);
  const key = Math.floor(x / 160) * 512 + Math.floor(z / 160);
  const id = -8300 - i;
  parkEdges.set(id, r * 1.29);
  const points = parkClumps.get(key) ?? [];
  points.push(["tree", id, x * 10, z * 10]);
  parkClumps.set(key, points);
}
// Approximate centres in the planted gaps between the Archivero blocks.
// They share the shading and trunk visibility of the other local clumps.
for (const [j, [u, v, r]] of [
  [567, 903, 2.52],
  [620, 898, 1.82],
  [538, 977, 2.8],
  [526, 1047, 2.1],
  [495, 1113, 2.26],
  [563, 1102, 2.12],
  [563, 1264, 1.32],
  [559, 1347, 1.1],
  [1001, 1257, 2.21],
  [1056, 1287, 2.39],
  [1046, 1320, 1.84],
  [974, 1344, 1.81],
].entries()) {
  const x = 457200 + u,
    z = 102600 + v;
  const key = Math.floor(x / 1600) * 512 + Math.floor(z / 1600);
  const id = -8500 - j;
  parkEdges.set(id, r * 1.29);
  const points = parkClumps.get(key) ?? [];
  points.push(["tree", id, x, z]);
  parkClumps.set(key, points);
}
function withPark<T>(key: number, rows: T[] | undefined) {
  const clumps = parkClumps.get(key);
  return clumps ? [...(rows ?? []), ...clumps] : rows;
}

// One metre per texel, 48 m overlap. Neighbouring road meshes and
// triangle edges outside their home tile query the same absolute positions.
// This is the diffuse sky reduction only, independent of solar azimuth.
export function canopyShade(net: Network, cx: number, cz: number) {
  const layers = net.palmas?.layers;
  if (!layers) return;
  const x0 = cx * 160 - 48,
    z0 = cz * 160 - 48;
  let pixels: Uint8Array | undefined;
  for (let x = cx - 1; x <= cx + 1; x++)
    for (let z = cz - 1; z <= cz + 1; z++) {
      const key = x * 512 + z;
      const features = withPark(key, layers[key]);
      if (!features) continue;
      for (const [kind, id, ex, ez] of features) {
        if (kind !== "tree" && kind !== "palm") continue;
        if (id === 11170773680) continue;
        const u = ex / 10 - x0 - 0.5,
          v = ez / 10 - z0 - 0.5;
        if (
          u < -12 ||
          v < -12 ||
          u > 267 ||
          v > 267 ||
          intrudes(net, ex / 10, ez / 10)
        )
          continue;
        const edge = crownEdge.get(id) ?? parkEdges.get(id);
        const shape =
          palmSurvey.get(id) ??
          pilarPalm(id) ??
          (edge && kind === "tree" ? crownShape(edge) : undefined);
        const r =
          shape?.reach ?? (kind === "palm" ? 4.4 : 6.7) + rng(id)() * 1.8;
        const strength = shape?.shade ?? (kind === "palm" ? 0.128 : 0.298);
        cast(u, v, r, strength);
      }
    }
  function cast(u: number, v: number, r: number, strength: number) {
    pixels ??= new Uint8Array(256 * 256);
    for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(255, u + r); i++)
      for (
        let j = Math.max(0, Math.ceil(v - r));
        j <= Math.min(255, v + r);
        j++
      ) {
        const q = ((i - u) ** 2 + (j - v) ** 2) / (r * r);
        if (q >= 1) continue;
        const k = j * 256 + i;
        pixels[k] = Math.min(
          123,
          Math.round(pixels[k] + (255 - pixels[k]) * strength * (1 - q) ** 3),
        );
      }
  }
  for (const [a, b, , radius] of parkPalms) {
    const { x, z } = pilarPoint(a, b),
      u = x - x0 - 0.5,
      v = z - z0 - 0.5;
    if (u >= -12 && v >= -12 && u <= 267 && v <= 267) {
      const { reach, shade } = palmShadow(radius);
      cast(u, v, reach, shade);
    }
  }
  if (!pixels) return;
  const map = new T.DataTexture(pixels, 256, 256, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return { map, origin: new T.Vector2(x0, z0) };
}

// Shade the intact corners in linear colour while emitting the sector.
// Keep the original material, wind pass and tunnel clipping.
function toned(
  b: Batch,
  a: V,
  c: V,
  d: V,
  ink: number,
  first: number,
  middle: number,
  last: number,
) {
  const offset = b.rgb.length;
  b.tri(a, c, d, ink);
  if (b.rgb.length !== offset + 9 || b.cuts?.length) return;
  for (let k = offset; k < offset + 3; k++) {
    b.rgb[k] *= first;
    b.rgb[k + 3] *= middle;
    b.rgb[k + 6] *= last;
  }
}

// Use a single continuous volume across the stem and the fork. The
// horizontal coordinates are relative to the district (gcStone) so the
// fine cracks stay attached as the camera and its floating origin move.
export const treeBark = `
     if(vColor.b < 0.){
       diffuseColor.b=-diffuseColor.b;
       if(gcFootprint < .084){
         vec3 trunkGC=vec3(gcStone.x,gcPosition.y,gcStone.y);
         float patchGC=gcNoise(trunkGC*vec3(5.1,2.1,5.1));
         float splitGC=gcNoise(trunkGC*vec3(14.,6.8,14.)+patchGC*.83);
         float flakesGC=smoothstep(.53,.73,.43*patchGC+.42*splitGC+.15*grain);
         vec3 woodGC=diffuseColor.rgb*(.61+.62*patchGC+.24*splitGC);
         woodGC=mix(woodGC,diffuseColor.rgb*vec3(1.69,1.81,1.91),flakesGC);
         if(gcFootprint<.031){
           vec3 grainGC=trunkGC*vec3(44.,7.,44.)+patchGC*.93+splitGC*.53;
           float ridgeGC=gcNoise(grainGC);
           float crackGC=1.-smoothstep(.19,.41,ridgeGC);
           float scalesGC=gcNoise(trunkGC*vec3(69.,41.,69.)+ridgeGC);
           woodGC*=1.+(.55*(ridgeGC-.5)-.61*crackGC+.7*(scalesGC-.5))*
             (1.-smoothstep(.007,.031,gcFootprint));
         }
         diffuseColor.rgb=mix(woodGC,diffuseColor.rgb,smoothstep(.029,.084,gcFootprint));
       }
     }
`;

export function treeStem(
  props: Batch,
  base: V,
  fork: V,
  w: number,
  id: number,
  detail: boolean,
) {
  const start = props.xyz.length;
  const rand = rng(id + 641);
  const sides = detail ? 13 : 9,
    phase = rand() * 6.28;
  const [x, y, z] = base;
  const rise = fork[1] - y;
  if (rise <= 0) return;
  // A low fork still leaves room for the collar and the sloped cap.
  const scale = Math.min(1, rise / 3.5);
  const heights = (
    detail ? [0, 0.72, 0.96, 1.34, 2, 2.77] : [0, 0.73, 1.15, 2.3]
  ).map((s) => s * scale);
  heights.push(rise);
  const eccentric = 0.035 + 0.076 * rand();
  const rings = heights.map((height, k) => {
    const t = height / rise;
    const bend = Math.sin(t * Math.PI) * eccentric;
    return Array.from({ length: sides }, (_, j): V => {
      const a = phase + (Math.PI * 2 * j) / sides + t * 0.27;
      const flute = Math.sin(5 * a + phase + t);
      const flare = Math.max(0, 1.43 - height);
      const r =
        w *
        (1 -
          0.35 * t +
          0.037 * flute +
          (0.29 + 0.29 * flute) * flare * flare +
          0.21 * t ** 8);
      return [
        x + t * (fork[0] - x) + bend * Math.cos(phase) + r * Math.cos(a),
        y +
          height +
          (k === 0
            ? 0
            : k === heights.length - 1
              ? -0.23 * scale * (1 - Math.cos(a - phase))
              : 0.092 * scale * flute),
        z + t * (fork[2] - z) + bend * Math.sin(phase) + r * Math.sin(a),
      ];
    });
  });
  const top = rings.at(-1)!;
  for (let j = 0; j < sides; j++)
    props.tri(top[j], top[(j + 1) % sides], fork, 0x594637);
  // Long furrows continue across the seams between rings, with cooler
  // bark near the exposed roots and a lighter, flaking shoulder.
  const bark = [0x776451, 0x806955, 0x766957, 0x6d5e4d][Math.floor(rand() * 4)];
  const grain = Array.from(
    { length: sides },
    (_, j) =>
      0.78 +
      0.46 * rand() +
      0.16 * Math.sin((5 * j * 2 * Math.PI) / sides + phase),
  );
  const value = (i: number, j: number) => {
    const v = grain[j];
    const stain = Math.sin(j * 4.55 + phase + i * 0.93);
    return (
      v *
      (i === 0 ? 0.27 : i === 1 ? 0.52 : i === 2 ? 0.86 : 1.04) *
      (0.93 + 0.19 * stain + 0.34 * Math.max(0, stain - 0.42))
    );
  };
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < sides; j++) {
      const a = rings[i - 1],
        b = rings[i],
        k = (j + 1) % sides;
      const lo = value(i - 1, j),
        hi = value(i, j),
        end = value(i, k),
        foot = value(i - 1, k);
      toned(props, a[j], b[j], b[k], bark, lo, hi, end);
      toned(props, b[k], a[k], a[j], bark, end, foot, lo);
    }
  props.bark.push(start, props.xyz.length);
}

export function datePalm(
  b: Batch,
  x: number,
  y: number,
  z: number,
  h: number,
  id: number,
  detail: boolean,
) {
  const rand = rng(id);
  const tilt = (rand() - 0.5) * 0.8,
    lean = (rand() - 0.5) * 0.8;
  const phase = rand() * Math.PI * 2;
  const segments = detail ? Math.min(32, Math.ceil(h * 4.6)) : 7;
  // Alternating offsets and raised cut edges form the spiral of old
  // leaf bases. Share every corner, including the seam on the back.
  const sides = 8;
  const ring = (i: number) =>
    Array.from({ length: sides }, (_, j): V => {
      const f = i / segments;
      const a = phase + (Math.PI * 2 * (j + 0.5 * (i % 2))) / sides;
      const r =
        (0.192 + 0.092 * (1 - f) ** 5 + 0.097 * f ** 4) * (0.95 + 0.1 * rand());
      return [
        x + tilt * f + r * Math.sin(a),
        y +
          h * f +
          (i && i < segments ? 0.048 * Math.sin(j * 1.57 + i * 0.73) : 0),
        z + lean * f + r * Math.cos(a),
      ];
    });
  let lower = ring(0);
  for (let i = 1; i <= segments; i++) {
    const upper = ring(i);
    const occlusion = i === 1 ? 0.64 : i === segments ? 0.55 : 1;
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides,
        l = i % 2 ? j : k;
      const lum = occlusion * (0.78 + 0.47 * rand());
      toned(b, lower[j], upper[l], lower[k], 0x927c60, lum, 0.45 * lum, lum);
      toned(
        b,
        upper[j],
        upper[k],
        lower[i % 2 ? k : j],
        0x79624b,
        0.59 * lum,
        0.76 * lum,
        1.28 * lum,
      );
    }
    lower = upper;
  }
  // Trade crossed beams and slab leaves for a continuous tapered rachis
  // with fine individual pinnae. The silhouette stays below the previous
  // high-detail triangle budget even on the tallest trees.
  const count = detail ? 24 : 18;
  for (let j = 0; j < count; j++) {
    const t = j / count,
      a = phase + j * 2.39996 + (rand() - 0.5) * 0.25;
    const span = 1.28 + 2.55 * t + rand() * 0.28;
    const lift = 2.1 - 3.46 * t + (rand() - 0.5) * 0.54;
    const bow = 3.85 + 1.65 * rand(),
      sweep = (rand() - 0.5) * 1.25;
    const ca = Math.cos(a),
      sa = Math.sin(a);
    const point = (u: number, offset: number, drop = 0): V => {
      const side = offset + sweep * u * u;
      return [
        x + tilt + ca * span * u - sa * side,
        y + h + lift * u + bow * u * (1 - u) - drop,
        z + lean + sa * span * u + ca * side,
      ];
    };
    const colour =
      t > 0.84 && rand() > 0.68
        ? 0x998349
        : [0x54742f, 0x779144, 0x688034, 0x526d38, 0x788c3a][
            Math.floor(rand() * 5)
          ];
    const steps = detail ? 10 : 4;
    for (let i = 0; i < steps; i++) {
      const u = i / steps,
        v = (i + 1) / steps;
      const r = 0.052 - 0.045 * u,
        q = 0.052 - 0.045 * v;
      b.quad(
        point(u, -r),
        point(u, r),
        point(v, q),
        point(v, -q),
        i < 3 ? 0x927e45 : 0x9b994c,
      );
    }
    const pairs = detail ? 21 + Math.floor(t * 4) : 6;
    for (const dir of [-1, 1]) {
      const skip = rand() * 0.018;
      for (let i = 0; i < pairs; i++) {
        const step = 0.92 / pairs,
          u = 0.052 + skip + i * step;
        const w = Math.sin(u * Math.PI) ** 0.65 * (0.36 + rand() * 0.2);
        const sweepTip = 0.083 + 0.112 * rand();
        const tip = point(
          u + (1 - u) * sweepTip,
          dir * w,
          w * (0.28 + 0.55 * t + 0.42 * rand()),
        );
        const tint = (0.91 + rand() * 0.32) * (1 - 0.22 * t);
        const edge = dir * (0.031 - 0.027 * u);
        toned(
          b,
          point(u, edge),
          tip,
          point(u + step * (0.81 + 0.18 * rand()), edge),
          colour,
          tint * 0.72,
          tint * 1.54,
          tint,
        );
      }
    }
  }
}

// Share each five-sided joint across consecutive lengths. With separate
// end faces, the outside of a bent elbow can open up against the sky.
export function branch(b: Batch, points: V[], radii: number[]) {
  const start = b.xyz.length;
  let prev: V[] | undefined;
  const axis = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3();
  for (let k = 0; k < points.length; k++) {
    const p = points[k],
      before = points[k - 1] ?? p,
      after = points[k + 1] ?? p;
    axis
      .set(after[0] - before[0], after[1] - before[1], after[2] - before[2])
      .normalize();
    // Transport the last section across the bend. A fixed world axis
    // collapsed the pentagon on horizontal limbs and could flip its faces.
    if (k) u.addScaledVector(axis, -axis.dot(u));
    if (!k || u.lengthSq() < 0.0001) {
      if (Math.abs(axis.x) > 0.9) u.set(0, 0, 1);
      else u.set(1, 0, 0);
      u.cross(axis);
    }
    u.normalize();
    v.copy(axis).cross(u);
    const next: V[] = [];
    for (let i = 0; i < 5; i++) {
      const angle = (i * 2 * Math.PI) / 5,
        x = Math.cos(angle) * radii[k],
        z = Math.sin(angle) * radii[k];
      next.push([
        p[0] + x * u.x + z * v.x,
        p[1] + x * u.y + z * v.y,
        p[2] + x * u.z + z * v.z,
      ]);
    }
    if (prev) {
      // Occlusion at the fork, lighter wood on the shoulder and a
      // transition back into the crown. Share the tint along each edge.
      const low = k === 1 ? 0.52 : 1;
      const high = k === points.length - 1 ? 0.68 : 1;
      for (let j = 0; j < 5; j++) {
        const n = (j + 1) % 5;
        const colour = j === 2 ? 0x8c7661 : j % 2 ? 0x806c59 : 0x786653;
        toned(b, prev[j], next[j], next[n], colour, low, high, high);
        toned(b, next[n], prev[n], prev[j], colour, high, low, low);
      }
    }
    prev = next;
  }
  b.bark.push(start, b.xyz.length);
}

// Sample the measured green patches once, then use the same instanced
// foliage material, lighting and wind as the other gardens in the sector.
const pirezBeds = new Map<number, [number, number, number][]>();
const register = (x: number, z: number, fraction: number) => {
  const key = Math.floor(x / 160) * 512 + Math.floor(z / 160);
  const tiles = pirezBeds.get(key) ?? [];
  tiles.push([x, z, fraction]);
  pirezBeds.set(key, tiles);
};
for (const [x, z, , old, recent] of ringBeds.cells)
  register(
    valeriano.x + x,
    valeriano.z + z,
    Math.min(old, recent) * (Math.hypot(x, z) < 4.5 ? 0.71 : 0.21),
  );
for (const [j, , , cover] of ringBeds.arcs) {
  const p = ringPoint(((j + 0.5) * Math.PI) / 36 - Math.PI, 18.42);
  register(p.x, p.z, 0.12 + cover * 0.11);
}
for (const [u, q, ...values] of northBeds) {
  const p = schoolAt(u, q, northSite);
  register(p.x, p.z, values.sort((a, b) => a - b)[1]);
}
for (const [u, q, ...values] of mouthBeds) {
  const p = schoolAt(u, q, mouthAxis);
  register(p.x, p.z, values.sort((a, b) => a - b)[1]);
}
for (const [u, q, fraction] of pirezSurvey.cover) {
  const { x, z } = schoolAt(u, q, albahaca);
  register(x, z, fraction);
}
for (const [u, q, fraction] of courtSurvey.garden.cells) {
  const { x, z } = courtPoint(u, q);
  register(x, z, fraction);
}

for (const [x, z, , density] of riseSurvey.cells)
  register(46000 + x, 10700 + z, density);
// Avoid populating the small dark patches that might be vehicles. Use
// only clusters found on at least two of the three flights.
for (const [u, q, modern, old, first] of riseSurvey.scrub) {
  if (Math.max(old, first) <= 0.24) continue;
  const pt = schoolAt(u, q, riseSurvey.pitch);
  register(pt.x, pt.z, modern * 0.79);
}

// Street container: a body that narrows towards the ground under a sloping lid.
function container(props: Batch, [x, y, z]: V, yaw: number, color: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    at = (u: number, v: number, h: number): V => [
      x + u * c - v * s,
      y + h,
      z + u * s + v * c,
    ],
    ring = (u: number, v: number, h: number, back = h) => [
      at(-u, -v, h),
      at(u, -v, h),
      at(u, v, back),
      at(-u, v, back),
    ];
  const rings = [
      ring(0.52, 0.38, -0.3),
      ring(0.55, 0.41, 0.14),
      ring(0.63, 0.5, 1.12),
      ring(0.67, 0.54, 1.14),
      ring(0.67, 0.54, 1.24, 1.3),
      ring(0.52, 0.3, 1.42, 1.46),
    ],
    tones = [0x2a2d2d, color, 0x2a2d2d, color, color];
  for (let k = 1; k < rings.length; k++)
    for (let j = 0; j < 4; j++)
      props.quad(
        rings[k - 1][j],
        rings[k - 1][(j + 1) % 4],
        rings[k][(j + 1) % 4],
        rings[k][j],
        tones[k - 1],
      );
  const [a, b, d, e] = rings.at(-1)!;
  props.quad(a, b, d, e, color);
}
export function streets(
  group: T.Group,
  b: Batch,
  props: Batch,
  net: Network,
  key: number,
  texture: T.Texture,
  quality: number,
  palm: (b: Batch, x: number, y: number, z: number, h: number) => void,
  trunks: Trunk[] = [],
  sway = new T.Uniform(new T.Vector3()),
  field?: StreetField,
) {
  const features = withPark(key, net.palmas?.layers[key]) ?? [];
  const palms: Parameters<typeof buildPalms>[2] = [];
  const northPalms: Parameters<typeof buildPalms>[2] = [];
  const beds = pirezBeds.get(key);
  const scrub = northScrub(net, key, quality);
  if (!features.length && !beds && !scrub) return;
  const H = (x: number, z: number) => net.height(x, z);
  // Shrubs and hedges do not share the broadleaf crown envelope.
  const groups: Crown[] = [];
  const crowns: T.Matrix4[] = [],
    colors: T.Color[] = [];
  const m = new T.Object3D();
  for (const { x, y, z, scale, hue, seed } of scrub ?? []) {
    const random = rng(seed);
    const n = quality === 0 ? 3 : quality === 1 ? 5 : 7;
    for (let i = 0; i < n; i++) {
      const angle = i * 2.39996 + random() * 0.49,
        r = scale * (0.16 + 0.35 * random());
      const dx = r * Math.cos(angle),
        dz = r * Math.sin(angle);
      const h = scale * (0.23 + 0.45 * random());
      if (i < 3)
        props.beam(
          [x, y - 0.22, z],
          [x + dx, y + h, z + dz],
          scale * 0.031,
          0x594233,
        );
      m.position.set(x + dx, y + h, z + dz);
      m.scale.set(
        scale * (1.04 + random() * 0.57),
        scale * (0.93 + random() * 0.54),
        1,
      );
      m.rotation.set(
        i % 4 === 3 ? -1.24 : random() * 0.8 - 0.29,
        angle,
        random() * 0.54 - 0.27,
        "YXZ",
      );
      m.updateMatrix();
      crowns.push(m.matrix.clone());
      colors.push(new T.Color(hue).multiplyScalar(0.66 + 0.49 * random()));
    }
  }
  for (const [x, z, fraction] of beds ?? []) {
    const random = rng(Math.round(x * 13 + z * 411));
    const size = 1.12 + fraction * 1.72,
      base = H(x, z) - 0.23;
    const hue = random() > 0.5 ? 0x899355 : 0x71804d;
    // Root each clump in the local slope. Dry leaves and stems break up
    // the silhouette at eye level, below the translucent canopy.
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + random(),
        radius = 0.38 + 0.73 * random();
      const cx = x + Math.cos(a) * radius,
        cz = z + Math.sin(a) * radius;
      const y = H(cx, cz) - 0.054;
      const length = (0.16 + 0.42 * random()) * size;
      const root: V = [cx, y, cz];
      if (i < 2) props.beam(root, [x, base + 0.52 * size, z], 0.05, 0x645237);
      for (let j = 0; j < 14; j++) {
        const angle = j * 2.399 + random() * 0.44,
          r = length * (0.23 + random() * 0.46);
        const dx = r * Math.cos(angle),
          dz = r * Math.sin(angle);
        const h = length * (0.18 + random() * 0.58);
        const color = [0x74713c, 0x5c592c, 0x868145, 0xae9052][
          Math.floor(random() * 4)
        ];
        const left: V = [
          cx + dx * 0.49 - dz * 0.15,
          y + 0.77 * h,
          cz + dz * 0.49 + dx * 0.15,
        ];
        const right: V = [
          cx + dx * 0.49 + dz * 0.15,
          y + 0.71 * h,
          cz + dz * 0.49 - dx * 0.15,
        ];
        props.tri(root, left, right, 0x57512e);
        props.tri(left, right, [cx + dx, y + h, cz + dz], color);
      }
    }
    for (let i = 0; i < (quality === 0 ? 4 : 8); i++) {
      const a = i * 2.399 + random() * 0.45;
      m.position.set(
        x + Math.cos(a) * 0.58,
        base + size * (0.22 + 0.24 * random()),
        z + Math.sin(a) * 0.58,
      );
      m.scale.set(
        size * (0.88 + 0.34 * random()),
        size * (0.74 + 0.46 * random()),
        1,
      );
      m.rotation.set(
        i % 4 === 2 ? -1.27 : random() * 0.7 - 0.29,
        a,
        random() * 0.54 - 0.27,
        "YXZ",
      );
      m.updateMatrix();
      crowns.push(m.matrix.clone());
      colors.push(new T.Color(hue).multiplyScalar(0.69 + 0.55 * random()));
    }
  }
  for (const [kind, id, ...coords] of features) {
    if (
      (kind === "steps" && id === hillSurvey.stairs.id) ||
      (kind === "pitch" &&
        (id === hillSurvey.court.id ||
          id === 1303693448 ||
          id === 1303693449)) ||
      (kind === "footway" &&
        (id === hillSurvey.route.id || id === hillSurvey.walk.id))
    )
      continue;
    if (
      (kind === "bus_stop" &&
        (id === 4281948325 ||
          mallStops.has(id) ||
          avenuePlan.routes.some((a) => a.stops[0].id === id))) ||
      (kind === "square" && avenuePlan.islands.slice(0, 2).includes(id)) ||
      avenuePlan.walks.includes(id)
    )
      continue;
    if (customProps.has(id) && (kind === "bus_stop" || kind === "pitch"))
      continue;
    if (
      kind === "wall" &&
      id === 1302953189 &&
      diegoWalls.some(
        ([x, z], i) =>
          coords[0] === x &&
          coords[1] === z &&
          coords[2] === diegoWalls[i + 1]?.[0] &&
          coords[3] === diegoWalls[i + 1]?.[1],
      )
    )
      continue;
    if (
      kind === "wall" &&
      id === northSurvey.wall.id &&
      northSurvey.wall.path
        .slice(0, -1)
        .some(([x, z]) => coords[0] === x && coords[1] === z)
    )
      continue;
    if (
      kind === "footway" &&
      id === northSurvey.walk.id &&
      northSurvey.walk.path
        .slice(0, -1)
        .some(([x, z]) => coords[0] === x && coords[1] === z)
    )
      continue;
    // Join the wall beside the pitches to the back of the new sidewalk.
    if (
      kind === "wall" &&
      id === 1302523916 &&
      coords[0] === 460124 &&
      coords[2] === 460313
    ) {
      coords[2] = pathCorner.x * 10;
      coords[3] = pathCorner.z * 10;
    }
    if (id === 820950667 || id === 820950669) continue;
    // Along the ascent this short arm is integrated into the stepped wall.
    if (
      kind === "wall" &&
      id === 1298176820 &&
      coords[0] > 460300 &&
      (coords[1] < 108056 || coords[0] === 460466 || coords[0] === 460443)
    )
      continue;
    if (kind === "water" && (id === plan.lake.id || id === plan.pond.id))
      continue;
    // Radial silhouettes at the edge of the park. Keep the PBF position
    // and do not count these estimates as measured crown radii.
    // The historic SW crown is unresolved in the newest image. The
    // custom light and planting bed use the same positions as the PBF.
    if (id === 11170775649 && kind === "street_lamp") {
      profesorMast(props, net, trunks, coords[0] / 10, coords[1] / 10);
      continue;
    }
    if (id === 11170773680 || id === 1205353585) continue;
    const estimate = kind === "tree" ? pilarPalm(id) : undefined;
    if (estimate) {
      const x = coords[0] / 10,
        z = coords[1] / 10;
      if (quality > 0 && id >= 7395805635 && id <= 7395805637)
        treeWell(b, net, x, z, false, 0.812, 0.584, 0.64, () => 0.017);
      if (quality > 0 && id >= 7395805638 && id <= 7395805644) {
        const yaw =
          id === 7395805638
            ? 0.66
            : id === 7395805639
              ? 1.32
              : id === 7395805640
                ? 1.58
                : 2;
        treeWell(b, net, x, z, false, Math.cos(yaw), Math.sin(yaw), 0.64);
      }
      if (quality > 0 && id >= 7395805632 && id <= 7395805634)
        treeWell(b, net, x, z, false, 0, 1, 0.64);
      if (ramblasTree(id)) {
        // Keep the frame of the planting pit parallel to the local tiles.
        for (const [r, h, tone] of [
          [0.85, 0.218, 0xccc6b5],
          [0.69, 0.236, 0x514535],
        ])
          b.circle(
            x,
            H(x, z) + h,
            z,
            r,
            tone,
            (x, z) => H(x, z) + h + 0.018,
            16,
          );
      }
      northPalms.push({ node: id, x, y: H(x, z) - 0.1, z, estimate });
      trunks.push({ x, z, radius: 0.14 + estimate.radius * 0.029 });
      continue;
    }
    const planted = kind === "tree" ? palmSurvey.get(id) : undefined;
    if (planted) {
      const x = coords[0] / 10,
        z = coords[1] / 10;
      palms.push({ node: id, x, y: H(x, z) - 0.1, z });
      // The four trees at the crossing retain the precise PBF bases
      // and the collision posts that belong to their paving cut-outs.
      if (id < 11188997299 || id > 11188997302)
        trunks.push({ x, z, radius: 0.14 + planted.radius * 0.029 });
      continue;
    }
    if (kind === "waste_disposal" && diegoBins.some((b) => b.node === id))
      continue;
    if (kind === "football" && (id === plan.red.id || id === plan.turf.id))
      continue;
    // Outside the surveyed area the furniture keeps clear of the parked cars.
    const place =
      field && coords.length === 2
        ? field.beside(coords[0] / 10, coords[1] / 10)
        : { x: coords[0] / 10, z: coords[1] / 10 };
    if (!place) continue;
    const plantedHoya =
      kind === "tree" ? landingTree(net, id, place) : undefined;
    const { x, z } = plantedHoya ?? place,
      rand = rng(id),
      y = H(x, z),
      dx = coords[2] / 10 - x,
      dz = coords[3] / 10 - z;
    const k = (x - 45831.3 + (z - 11304.9) * 0.194) * 0.982;
    const hoya = 10944 < z && z < 11574 && Math.abs(k) < 10;
    if (
      (kind === "tree" ||
        kind === "palm" ||
        kind === "street_lamp" ||
        kind === "bench") &&
      intrudes(net, x, z)
    )
      continue;
    if (id >= 11170773681 && id <= 11170773687) {
      const base = (id < 11170773684 ? ojedaTrees : gregorioTrees).find(
        (t) => t.node === id,
      )!;
      datePalm(
        props,
        base.x,
        H(base.x, base.z) + 0.07,
        base.z,
        6.6 + rand() * 3.7,
        id,
        quality === 2,
      );
      trunks.push({ x: base.x, z: base.z, radius: 0.24 });
      continue;
    }
    if (
      id === 31508278 &&
      x === 44962.2 &&
      z === 11719.1 &&
      coords[2] === 450334 &&
      coords[3] === 112656
    ) {
      // Only the two returns are visible outside the dedicated stepped building.
      for (const [a, d] of [
        [0, 0.126],
        [0.927, 1],
      ]) {
        const pt = (t: number, h: number): V => [
          x + t * dx,
          H(x + t * dx, z + t * dz) + h,
          z + t * dz,
        ];
        const n = Math.ceil((d - a) * 100);
        for (let j = 0; j < n; j++) {
          const u = a + ((d - a) * j) / n,
            v = a + ((d - a) * (j + 1)) / n;
          props.quad(
            pt(u, -0.58),
            pt(v, -0.58),
            pt(v, 1.96),
            pt(u, 1.96),
            0xb9aa95,
          );
          props.beam(pt(u, 1.96), pt(v, 1.96), 0.13, 0xe6d7bd);
        }
      }
      continue;
    }
    if (id === 1299806910 || id === 1299806909) continue;
    if (id === matiasPlan.bike) {
      const u = matiasFrame({ x, z }).u;
      if (u >= 38 && u <= 572) continue;
    }
    if (id === 4546692966 || id === 13116623418) continue;
    if (id === 1046957684 || id === 1046957687) continue;
    if (kind === "tree" || kind === "palm") {
      if (x > 44950 && x < 45250 && z > 11118 && z < 11752) {
        const { u, q } = matiasFrame({ x, z });
        const court = u > 504 && u < 560 && q > 35 && q < 59;
        if (court || (u < 110 && q > 23 && q < 62)) {
          const floor = court ? net.groundHeight(45034, 11302.5) - 12.36 : y;
          datePalm(
            props,
            x,
            floor - 0.2,
            z,
            5.1 + rand() * 2.9,
            id,
            quality === 2,
          );
          b.circle(x, floor + 0.054, z, 0.91, 0x645145, undefined, 16);
          continue;
        }
      }
      // Rows of compact crowns on the embankment by Cronista Martín
      // Moreno. Keep their mapped positions. Species and heights inferred.
      if (
        (id >= 11014535629 && id <= 11014535633) ||
        (id >= 11014535812 && id <= 11014535819)
      ) {
        datePalm(props, x, y - 0.42, z, 3.8 + rand() * 2.9, id, quality === 2);
        trunks.push({ x, z, radius: 0.24 });
        continue;
      }
      const station = (z - 11304.9 - 0.194 * (x - 45831.3)) * 0.982;
      const plaza = station > 61 && station < 131 && k < -20 && k > -41.5;
      if (kind === "palm" || plaza) {
        if (plaza)
          datePalm(props, x, y - 0.3, z, 6.6 + rand() * 3.7, id, quality === 2);
        else palm(props, x, y - 0.3, z, 3.8 + rand() * 3.7);
        if (plaza) {
          const ring = (r: number, h: number, c: number) =>
            b.circle(x, y + h, z, r, c, (a, b) => H(a, b) + h + 0.018, 16);
          ring(1.05, 0.082, 0x756755);
          ring(0.9, 0.091, 0x4c3e30);
        }
        continue;
      }
      if (quality > 0 && nearHarald({ x, z })) {
        const e = flickEdges.reduce((best, p) =>
          (x - p.x) ** 2 + (z - p.z) ** 2 <
          (x - best.x) ** 2 + (z - best.z) ** 2
            ? p
            : best,
        );
        const limit = -(x - e.x) * e.nx - (z - e.z) * e.nz;
        if (
          limit > 0.34 &&
          limit < 3.32 &&
          Math.abs((x - e.x) * e.tx + (z - e.z) * e.tz) < 0.85 &&
          e.height > 0.14
        )
          treeWell(b, net, x, z, false, e.nx, e.nz, limit);
      }
      if (quality > 0 && nearNorth({ x, z })) {
        const { u, q } = centralFrame({ x, z }, northSite);
        const limit =
          q > 0
            ? q - northEdge(u, 1)
            : (u < northRoot ? northEdge(u, -1) : northInner(u)) - q;
        if (id === 12124329475) {
          treeWell(
            b,
            net,
            x,
            z,
            false,
            -Math.sin(northSite.yaw),
            Math.cos(northSite.yaw),
            0.445,
            (d) => northSlab(u, limit + d) - 0.144,
          );
        } else if (
          u >= northStart &&
          u <= northEnd &&
          limit > 0.38 &&
          limit < 2.1 &&
          (u < northRow.lo - 1 || u > northRow.hi + 1)
        )
          treeWell(
            b,
            net,
            x,
            z,
            false,
            -Math.sin(northSite.yaw),
            Math.cos(northSite.yaw),
            limit,
          );
      }
      if (quality > 0 && nearUpper({ x, z })) {
        const { u, q, yaw } = upperFrame({ x, z });
        const limit = Math.abs(q) - upperLip(u, q);
        if (
          u > 1 &&
          u < upperJoin &&
          upperHeight(u) > 0.14 &&
          limit > 0.32 &&
          limit < 2.8
        )
          treeWell(b, net, x, z, false, -Math.sin(yaw), Math.cos(yaw), limit);
      }
      const local = fondosFrame({ x, z });
      const fondos = local.u > -54 && local.u < 325 && Math.abs(local.q) < 8.7;
      if (quality > 0 && z > 11813 && z < 12225 && x > 45150 && x < 45365) {
        for (const road of boulevards) {
          const { u, q } = centralFrame({ x, z }, road);
          if (
            u > 6 &&
            u < road.length - 6 &&
            Math.abs(q) > 5.9 &&
            Math.abs(q) < (q > 0 ? 11.6 : 8)
          )
            treeWell(
              b,
              net,
              x,
              z,
              false,
              -Math.sin(road.yaw),
              Math.cos(road.yaw),
              Math.abs(q) - kerbWidth(road, u, q),
            );
        }
      }
      if (fondos && quality > 0) treeWell(b, net, x, z, false, fx, fz);
      const felo = avenues.find((a) => {
        if (Math.abs(x - a.site.x) > 86 || Math.abs(z - a.site.z) > 247)
          return false;
        const { u, q } = centralFrame({ x, z }, a.site);
        const section = crossSection(a, u);
        return (
          section.reach > 0 &&
          q > section.median &&
          q < section.line + a.front + 0.6
        );
      });
      const median = felo && centralFrame({ x, z }, felo.site).q < 0;
      if (felo && median && quality > 0) {
        const { u, q } = centralFrame({ x, z }, felo.site);
        const lane = crossSection(felo, u);
        if (
          q < lane.left - 0.62 &&
          lane.clear > 1.92 &&
          Math.abs(paseoFrame({ x, z }).q) > 3.76
        )
          avenueBed(b, net, x, z);
      }
      if (felo && !median && quality > 0) {
        const { u, q } = centralFrame({ x, z }, felo.site);
        const lane = crossSection(felo, u);
        if (q > lane.right + 0.57 && lane.clear > 1)
          treeWell(
            b,
            net,
            x,
            z,
            false,
            Math.cos(felo.site.yaw),
            Math.sin(felo.site.yaw),
          );
      }
      const lakeside = station > -362 && station < -15 && k < -12 && k > -80;
      const park = hoya && k < 0;
      const circle = distance({ x, z }, feria) < 60;
      const arm =
        circle &&
        approaches.find((a) => {
          const { u, q } = armFrame(a, { x, z });
          const gap = Math.sign(q) * (q - kerb(a, u, Math.sign(q)));
          return u >= 15 && u < a.end && gap > 0.56 && gap < 1.93;
        });
      if (arm && quality > 0) treeWell(b, net, x, z, false, arm.cos, arm.sin);
      const range = distance({ x, z }, valeriano);
      const onRing = range < 34.3;
      if (quality > 0 && range > ringR + 0.62 && range < ringR + 1.55)
        treeWell(
          b,
          net,
          x,
          z,
          false,
          (x - valeriano.x) / range,
          (z - valeriano.z) / range,
          range - ringR,
          // Seat the frame on the sloping footway by the outer kerb.
          (d) => -0.006 + 0.003 * (range - ringR + d - 0.27),
        );
      const mature = park || lakeside || !!median;
      if (
        hoya &&
        Math.abs(k) > 5.78 &&
        Math.abs(k) < 8 &&
        z > 10964 &&
        z < 11510 &&
        quality > 0
      )
        treeWell(b, net, x, z, park);
      const extent = crownEdge.get(id) ?? parkEdges.get(id);
      const envelope = extent ? crownShape(extent) : undefined;
      const fallbackRadius = felo
        ? median
          ? 2.77 + rand() * 1.04
          : 2.13 + rand() * 0.84
        : fondos
          ? 2.16 + rand() * 1.08
          : lakeside
            ? 3.36 + rand() * 2.38
            : park
              ? 4.12 + rand() * 1.13
              : hoya
                ? 3.29 + rand() * 0.86
                : 1.55 + rand() * 2.2;
      // Keep the signal lenses clear below the crowns on both approaches.
      const avenueTree =
        juanTrees.has(id) || Math.hypot(x - 45935.6, z - 9992.4) < 60;
      const pruned =
        id === 11188367727 || id === 11188367699 || id === 11188367716;
      const radius = pruned
        ? Math.min(2.42, fallbackRadius)
        : (envelope?.radius ?? fallbackRadius);
      const h = pruned
        ? 5.12 + radius * 0.93
        : envelope
          ? 3.42 + 1.12 * radius + rand() * 0.92
          : radius * 0.83 +
            (felo || hoya || lakeside || fondos ? 4.05 : 2.6) +
            rand() * 1.5;
      if (plantedHoya && quality > 0)
        treeWell(
          b,
          net,
          x,
          z,
          false,
          -Math.sin(plantedHoya.yaw),
          Math.cos(plantedHoya.yaw),
          plantedHoya.limit,
        );
      const localTree = !!(
        plantedHoya ||
        avenueTree ||
        parkEdges.has(id) ||
        (x > 46208 && x < 46432 && z > 11710 && z < 12240) ||
        circle ||
        onRing ||
        felo ||
        hoya ||
        lakeside ||
        fondos ||
        (z > 11813 && z < 12225 && x > 45150 && x < 45365)
      );
      const shaped = quality > 0 && localTree;
      const full = quality === 2 && localTree;
      const angle = id % 53;
      const base: V = [x, y - 0.65, z],
        fork: V = shaped
          ? [
              x + 0.24 * Math.cos(angle),
              y + h * (0.395 + 0.11 * rng(id + 1)()),
              z + 0.27 * Math.sin(angle),
            ]
          : [x + 0.14, y + h * 0.47, z - 0.1];
      const w = mature
        ? 0.24 + rand() * 0.07
        : (hoya ? 0.169 : 0.125) + rand() * 0.076;
      if (
        circle ||
        onRing ||
        felo ||
        fondos ||
        plantedHoya ||
        (hoya && station > -113 && station < 208) ||
        avenueTree ||
        parkEdges.has(id) ||
        patios.lugo.trees.some((row) => row[0] === id)
      )
        trunks.push({ x, z, radius: w });
      if (shaped) treeStem(props, base, fork, w, id, full);
      else
        for (let j = 0; j < 6; j++) {
          const trunk = (i: number, pt: V, a: number): V => [
            pt[0] + Math.cos((i * Math.PI) / 3) * a,
            pt[1],
            pt[2] + Math.sin((i * Math.PI) / 3) * a,
          ];
          props.quad(
            trunk(j, base, w),
            trunk(j + 1, base, w),
            trunk(j + 1, fork, w * 0.69),
            trunk(j, fork, w * 0.69),
            j % 2 ? 0x685945 : 0x594637,
          );
        }

      const shoots = rng(id + 571);
      // Bias branch groups away from a uniformly dense sphere. Keep
      // the surveyed tree centre and the span towards the carriageway.
      const avenueCrown = shaped && !!(hoya || felo);
      const pruning = rng(id + 8293);
      const forkAngle = pruning() * Math.PI * 2;
      const shape = pruning();
      const count =
        quality === 0
          ? 5
          : full
            ? 24
            : felo || onRing || hoya || lakeside || fondos
              ? 16
              : quality === 2
                ? 15
                : 9;
      const tint = new T.Color()
        .setHSL(
          (hoya ? 0.214 : 0.19) + rand() * 0.08,
          0.16 + rand() * 0.15,
          0.42 + rand() * 0.17,
          T.SRGBColorSpace,
        )
        .multiplyScalar(felo || onRing ? 1.26 : hoya ? 1.32 : 1.69);
      if (envelope) {
        // Stronger self-occlusion and cooler shadows in dense crowns.
        tint.lerp(new T.Color(0x697f63), 0.28 + 0.28 * envelope.mature);
      }
      if (quality > 0)
        groups.push({
          start: crowns.length,
          end: crowns.length + count,
          x,
          y: y + h - 0.07 * radius,
          z,
          radius,
        });
      for (let j = 0; j < count; j++) {
        const a = j * 2.399 + (id % 7),
          spread = radius * (j < 3 ? 0.2 : 0.41 + rand() * 0.39);
        const top: V = [
          x + Math.cos(a) * spread,
          y + h + (j < 3 ? 0.33 : rand() * 0.73 - 0.48) * radius,
          z + Math.sin(a) * spread,
        ];
        if (avenueCrown && j >= 3) {
          const sector = a - forkAngle;
          const vigour = 0.5 + 0.5 * Math.cos(sector * 3 + shape * 2);
          const stretch = 0.67 + 0.31 * vigour;
          top[0] = x + (top[0] - x) * stretch;
          top[2] = z + (top[2] - z) * stretch;
          top[1] += radius * (0.21 * Math.sin(sector) + 0.27 * vigour - 0.1);
        }
        if (j >= 3 && j < (hoya ? 10 : 7)) {
          if (localTree) {
            const mid: V = [
              (top[0] + fork[0]) / 2,
              y + h * 0.68,
              (top[2] + fork[2]) / 2,
            ];
            if (shaped) {
              const forkScale = envelope ? Math.min(1, radius * 0.37) : 1;
              const arc = (0.24 + shoots() * 0.44) * forkScale;
              mid[0] += arc * Math.sin(a);
              mid[1] += (shoots() - 0.5) * 0.49;
              mid[2] -= arc * Math.cos(a);
              const origin: V = [
                fork[0] + Math.cos(a) * w * 0.36,
                fork[1] - shoots() * 0.41 - (felo || hoya ? 0.41 : 0.19),
                fork[2] + Math.sin(a) * w * 0.36,
              ];
              const width = w * (j === 3 ? 0.79 : 0.54);
              if (full) {
                // The thicker boughs bend gradually towards daylight.
                // Keep both ends, four rings and the crown seed sequence.
                // Offset the shoulder outward and ease the turn into the
                // upper limb instead of making a pointed elbow at the fork.
                const reach = 0.45 + 0.14 * Math.sin(2 * a - angle);
                const extension =
                  (0.26 + 0.21 * Math.sin(a + angle)) * forkScale;
                const elbow: V = [
                  origin[0] +
                    (mid[0] - origin[0]) * reach +
                    extension * Math.cos(a),
                  origin[1] + (mid[1] - origin[1]) * reach,
                  origin[2] +
                    (mid[2] - origin[2]) * reach +
                    extension * Math.sin(a),
                ];
                for (const k of [0, 1, 2]) {
                  const shoulder =
                    0.24 * elbow[k] + 0.55 * mid[k] + 0.21 * top[k];
                  elbow[k] = 0.19 * origin[k] + 0.62 * elbow[k] + 0.19 * mid[k];
                  mid[k] = shoulder;
                }
                branch(
                  props,
                  [origin, elbow, mid, top],
                  [width, width * 0.83, w * 0.32, 0.025],
                );
              } else
                branch(props, [origin, mid, top], [width, w * 0.32, 0.025]);
              const split: V = [
                mid[0] +
                  (top[0] - mid[0]) * 0.55 +
                  0.64 * forkScale * Math.sin(a),
                top[1] + 0.14,
                mid[2] +
                  (top[2] - mid[2]) * 0.55 -
                  0.64 * forkScale * Math.cos(a),
              ];
              branch(props, [mid, split], [w * 0.21, 0.009]);
            } else {
              props.beam(fork, mid, w * 0.49, 0x584431);
              props.beam(mid, top, w * 0.28, 0x584431);
            }
          } else props.beam(fork, top, w * 0.4, 0x584431);
        }
        m.position.set(...top);
        m.rotation.set((rand() - 0.5) * 1.62, a + 0.4, rand() * 3, "YXZ");
        if (shaped) {
          // Turn each cluster towards the outside of its branch. Cross
          // three axes through the centre to avoid an edge-on gap
          // from the street or from above, even in a still breeze.
          const jitter = 0.51 * (shoots() - 0.5);
          if (j < 3) {
            m.rotation.y = angle + (j * Math.PI) / 3 + jitter;
            m.rotation.x = j === 2 ? -1.17 : -0.14 + 0.24 * j;
          } else {
            m.rotation.y = Math.PI * 0.5 - a + jitter;
            m.rotation.x -= 0.21;
          }
          m.position.y += (shoots() - 0.5) * 0.48;
        }
        const size = full ? 1.28 + rand() * 0.58 : 1.88;
        m.scale.set(size * radius, size * radius * (0.77 + rand() * 0.32), 1);
        if (shaped) {
          m.scale.x *= 0.76 + 0.32 * shoots();
          m.scale.y *= 0.77 + 0.28 * shoots();
        }
        if (avenueCrown) {
          const vigour = 0.5 + 0.5 * Math.cos((a - forkAngle) * 3 + shape * 2);
          // Keep the crossed core, let sunlight through the younger
          // shoots. A few sprays rise above each row of pruned crowns.
          if (j >= 3) {
            m.scale.x *= 0.64 + 0.33 * vigour;
            m.scale.y *= 0.63 + 0.29 * vigour;
          }
        }
        if (envelope) {
          // Broad rows overhang the lane. Keep the whole cluster clear
          // of vehicles, even when a card has tilted onto its diagonal.
          const e = m.matrix.makeRotationFromEuler(m.rotation).elements;
          const down =
            0.5 * (Math.abs(e[1]) * m.scale.x + Math.abs(e[5]) * m.scale.y) +
            0.16;
          const clearance = extent! > 3.5 ? 4.6 : 2.94;
          const slack = m.position.y - y - clearance;
          if (slack < down) {
            const k = Math.max(0.65, slack / down);
            m.scale.multiplyScalar(k);
            m.position.y += Math.max(0, down * k - slack);
          }
        }
        m.updateMatrix();
        crowns.push(m.matrix.clone());
        const light = j < 3 ? 1.1 : 0.52 + rand() * 0.45;
        const lower = Math.min(
          1,
          Math.max(0, (y + h - m.position.y) / radius + 0.34),
        );
        const rgb = tint.clone().multiplyScalar(light);
        // Reflected sky and paving light soften the undersides of the
        // street trees. Vary shoot age without changing the mapped crown,
        // its wind motion or random sequence used for the next tree.
        if (shaped && (felo || hoya)) {
          const young = Math.max(0, Math.sin(angle + j * 2.39996));
          const bounce = 1.16 + 0.41 * lower + 0.23 * shape + 0.19 * young;
          rgb.r *= bounce * (1.17 + 0.34 * young + 0.26 * lower);
          rgb.g *= bounce * (1.13 + 0.1 * young + 0.28 * lower);
          rgb.b *= bounce * (1.1 - 0.18 * young + 0.32 * lower);
        }
        if (envelope)
          rgb.multiplyScalar(1.08 - (0.24 + 0.38 * envelope.mature) * lower);
        colors.push(rgb);
      }
      continue;
    }
    const pole = (h: number, r: number, c: number) =>
      props.beam([x, y - 0.55, z], [x, y + h, z], r, c);
    if (coords.length === 2) {
      if (kind === "street_lamp" || kind === "bus_stop") {
        const light = kind === "street_lamp",
          h = light ? 6.7 : 2.55;
        pole(h, 0.07, 0x616664);
        if (light) {
          props.beam(
            [x, y + h, z],
            [x + 0.67, y + h, z],
            0.17,
            streetLens(0xffefd1),
          );
          props.lamps.push([x + 0.335, y + h - 0.23, z]);
        } else {
          props.beam([x, y + 1.88, z], [x, y + 2.62, z], 0.27, 0xebba2e);
          props.beam([x, y + 2.11, z], [x, y + 2.4, z], 0.28, 0x1e4d72);
        }
      } else if (kind === "bench") {
        for (const d of [-0.65, 0.65])
          props.beam(
            [x + d, y - 0.48, z],
            [x + d, y + 0.32, z],
            0.065,
            0x41494b,
          );
        for (let i = 0; i < 4; i++)
          props.beam(
            [x - 0.93, y + 0.25, z + i * 0.118],
            [x + 0.93, y + 0.25, z + i * 0.118],
            0.059,
            0x855536,
          );
        props.beam(
          [x - 0.93, y + 0.56, z],
          [x + 0.93, y + 0.56, z],
          0.14,
          0x895f38,
        );
      } else if (kind === "bollard" || kind === "bicycle_parking")
        pole(0.83, 0.065, 0x353c3e);
      else {
        if (field && kind !== "waste_basket") {
          const { edge } = net.nearest({ x, z }, 14);
          container(
            props,
            [x, y, z],
            edge ? net.segment(edge).yaw : 0,
            kind === "recycling"
              ? [0x2f5f94, 0xc7a92c, 0x2f6f4c][id % 3]
              : 0x47564c,
          );
          continue;
        }
        const color =
          kind === "recycling"
            ? [0x40668d, 0xc0ad35, 0x367855][id % 3]
            : 0x535e5b;
        pole(0.91, 0.32, color);
        props.circle(x, y + 0.92, z, 0.35, 0x323d38);
      }
      continue;
    }
    const colorsByUse: Record<string, number> = {
      garden: 0x687947,
      grass: 0x698450,
      water: 0x549799,
      swimming_pool: 0x40b8ce,
      parking: 0x666666,
      football: 0x426e5b,
      pitch: 0xba785b,
      playground: 0xb5774a,
      square: 0xc2aa8b,
    };
    if (id === 1300774477 || id === 552401411) continue;
    // The parking polygon covers Nardo and half the new zebra. MA
    // shows exposed ground behind the kerb, with no paved parking aisles.
    if (kind === "parking" && id === 544540008) continue;
    // The local meshes already include the surveyed parking surfaces.
    if (kind === "parking" && (id === 1482038869 || id === 552402436)) continue;
    if (id === feria.lot.id || (kind === "pitch" && id === south.court.id))
      continue;
    if (colorsByUse[kind]) {
      if (kind === "square" && id === 849844178) continue;
      if (kind === "grass" && (id === 583836759 || id === 1185166896)) {
        // Vegetation supported by both images. Use the existing foliage
        // instances without treating a green pixel as a mapped tree.
        for (const [owner, u, q, cover] of shrubs) {
          if (owner !== id) continue;
          const p = at(u, q),
            base = H(p.x, p.z) - 0.23;
          const shoots = rng(id + u * 137 + Math.round(q * 100));
          const size = 1.1 + 0.63 * cover;
          const tall = q > 20.9 ? 1.27 : 0.85;
          for (let j = 0; j < (quality === 0 ? 3 : 7); j++) {
            const angle = shoots() * Math.PI * 2;
            m.position.set(
              p.x + 0.43 * Math.cos(angle),
              base + size * tall * (0.21 + shoots() * 0.38),
              p.z + 0.43 * Math.sin(angle),
            );
            m.scale.set(
              size * (0.88 + 0.67 * shoots()),
              size * tall * (0.92 + shoots() * 0.31),
              1,
            );
            m.rotation.set(
              j === 2 ? -1.24 : shoots() * 0.63 - 0.2,
              (j * Math.PI) / 3,
              shoots() * 0.5 - 0.25,
              "YXZ",
            );
            m.updateMatrix();
            crowns.push(m.matrix.clone());
            colors.push(
              new T.Color(j % 2 ? 0x879c6a : 0x9ea66a).multiplyScalar(
                0.78 + 0.46 * shoots(),
              ),
            );
          }
        }
      }
      if (kind === "garden" && (id === 203236856 || id === 1192734821))
        continue;
      if (kind === "garden" && id === patios.east.garden) continue;
      // The parking surface is now triangulated against both kerbs in pilarScene.
      if (
        id === 623585855 ||
        id === 552400949 ||
        id === 1300774478 ||
        id === 1300774479 ||
        id === 1300774480
      )
        continue;
      const points: T.Vector2[] = [];
      for (let i = 0; i < coords.length; i += 2)
        points.push(new T.Vector2(coords[i] / 10, coords[i + 1] / 10));
      // A single triangle from one end of the garden to the other
      // used to poke through the sidewalk and then drop below it.
      const mouth = kind === "garden" && id === mouthSurvey.garden.id;
      const north =
        kind === "garden" &&
        (id === 1302946823 ||
          id === 1302946822 ||
          northSurvey.gardens.some((g) => g.id === id));
      const plazaGrass = kind === "grass" && id >= 820950684 && id <= 820950687;
      const level = (x: number, z: number) =>
        H(x, z) + (plazaGrass ? 0.202 : north ? 0.01 : mouth ? 0.208 : -0.23);
      const verts = points.map((p) => [p.x, level(p.x, p.y), p.y] as V);
      if (verts.length < 3) continue;
      // The gardens flanking the GC-23 viaduct have long, thin triangles.
      // Drape their interiors as well as their boundaries, or hanging sheets
      // connect the two roundabouts across the open cut.
      const drape = (a: V, d: V, c: V) => {
        const length = (p: V, q: V) => (p[0] - q[0]) ** 2 + (p[2] - q[2]) ** 2;
        const l = length(a, d),
          m = length(d, c),
          n = length(c, a);
        if (
          Math.max(l, m, n) < (north || plazaGrass ? 1.44 : mouth ? 2.56 : 64)
        )
          return b.tri(a, d, c, mouth ? 0x82734f : colorsByUse[kind]);
        if (m > l && m >= n) [a, d, c] = [d, c, a];
        else if (n > l) [a, d, c] = [c, a, d];
        const x = (a[0] + d[0]) * 0.5,
          z = (a[2] + d[2]) * 0.5;
        const mid: V = [x, level(x, z), z];
        drape(a, mid, c);
        drape(mid, d, c);
      };
      const hillside =
        kind === "garden" && (id === 831920048 || id === 831920057);
      const oldCuts = b.cuts,
        oldOverlay = b.overlay;
      if (hillside) {
        b.cuts = net.gc23.cuts(net.gc23.byEdge.keys(), true);
        b.overlay = undefined;
      }
      for (const [a, d, c] of T.ShapeUtils.triangulateShape(points, [])) {
        if (hillside || mouth || north) drape(verts[a], verts[d], verts[c]);
        else b.tri(verts[a], verts[d], verts[c], colorsByUse[kind]);
      }
      b.cuts = oldCuts;
      b.overlay = oldOverlay;
      if (kind === "water" && (id === plan.lake.id || id === plan.pond.id))
        continue;
      if (kind === "football" || kind === "pitch") {
        for (let j = 0; j < verts.length; j++) {
          const a = verts[j],
            d = verts[(j + 1) % verts.length];
          props.beam(a, d, 0.07, 0xf8eee0);
          props.beam(a, [a[0], a[1] + 3.3, a[2]], 0.052, 0x515557);
          props.beam(
            [a[0], a[1] + 3.3, a[2]],
            [d[0], d[1] + 3.3, d[2]],
            0.032,
            0x465854,
          );
        }
      }
      continue;
    }
    const length = Math.hypot(dx, dz);
    if (length < 0.1) continue;
    const pt = (t: number, d: number, h: number): V => {
      const a = x + t * dx - (dz * d) / length,
        c = z + t * dz + (dx * d) / length;
      return [a, H(a, c) + h, c];
    };
    // The median beds follow 34 commercial and 40 northern hedge ways. Reuse the crown
    // material for the shoots so the strips add no new render passes.
    if (
      kind === "hedge" &&
      ((id >= 1193224762 && id <= 1193224801) ||
        (id >= 1193197456 && id <= 1193197475) ||
        (id >= 1192940561 && id <= 1192940574))
    ) {
      const n = Math.ceil(length / (quality ? 0.58 : 1.04));
      const yaw = Math.atan2(-dz, dx);
      const shoots = rng(id + coords[0] * 7 + coords[1]);
      let prev = 1.04;
      for (let j = 0; j < n; j++) {
        const a = j / n,
          c = (j + 1) / n;
        const h = j + 1 === n ? 1.04 : 1.04 + shoots() * 0.108 - 0.054;
        const strip = (
          lo: number,
          hi: number,
          y: number,
          Y: number,
          color: number,
        ) =>
          props.quad(
            pt(a, lo, y * prev),
            pt(c, lo, y * h),
            pt(c, hi, Y * h),
            pt(a, hi, Y * prev),
            color,
          );
        for (const sign of [-1, 1]) {
          strip(0.38 * sign, 0.38 * sign, 0.07, 0.155, 0x897d6b);
          strip(0.38 * sign, 0.31 * sign, 0.155, 0.16, 0x958975);
          strip(0.31 * sign, 0.18 * sign, 0.16, 0.16, 0x554539);
          strip(0.18 * sign, 0.256 * sign, 0.16, 0.69, 0x334225);
          strip(0.256 * sign, 0.19 * sign, 0.69, 0.94, 0x405527);
          strip(0.19 * sign, 0, 0.94, 1, 0x637437);
        }
        for (const end of j === 0 && n === 1
          ? [a, c]
          : j === 0
            ? [a]
            : j === n - 1
              ? [c]
              : []) {
          props.quad(
            pt(end, -0.19, 0.16),
            pt(end, 0.19, 0.16),
            pt(end, 0.19, 0.96),
            pt(end, -0.19, 0.96),
            0x405527,
          );
        }
        const sign = j % 2 ? 1 : -1;
        for (const side of quality ? [sign, -sign, 0] : [sign, 0]) {
          const [u, v, w] = pt(
            (j + shoots() * 0.42 + 0.29) / n,
            side * 0.243,
            side ? 0.61 : h,
          );
          m.position.set(u, v, w);
          m.scale.set(
            (quality ? 1.03 : 1.6) + shoots() * 0.31,
            side ? 1.12 : 0.87,
            1,
          );
          m.rotation.set(
            side ? side * 0.12 : -1.55,
            yaw + shoots() * 0.24 - 0.12,
            shoots() * 0.21 - 0.1,
            "YXZ",
          );
          m.updateMatrix();
          crowns.push(m.matrix.clone());
          colors.push(
            new T.Color(side ? 0x9ca767 : 0xbfc57d).multiplyScalar(
              0.85 + 0.42 * shoots(),
            ),
          );
        }
        prev = h;
      }
      continue;
    }
    const fence = kind === "fence" || kind === "handrail";
    const wall =
      kind === "wall" || kind === "retaining_wall" || kind === "hedge";
    const reina = kind === "retaining_wall" && id === 623585854;
    const n = Math.ceil(length / (reina ? 1.6 : fence ? 2.45 : 3.3));
    for (let j = 0; j < n; j++) {
      const a = j / n,
        c = (j + 1) / n;
      if (
        !fence &&
        !wall &&
        elsewhere(net, x + (dx * (a + c)) / 2, z + (dz * (a + c)) / 2)
      )
        continue;
      if (fence) {
        if (id === south.fence) {
          // Two 1.9 m ways cross the vehicle gate in the source line.
          if (x < 45802 && z >= 11513.5 && z <= 11517.5 && length < 2.1)
            continue;
          props.quad(
            pt(a, 0, -0.7),
            pt(c, 0, -0.7),
            pt(c, 0, 0.62),
            pt(a, 0, 0.62),
            0xb6a48e,
          );
          props.quad(
            pt(a, -0.15, 0.62),
            pt(c, -0.15, 0.62),
            pt(c, 0.15, 0.62),
            pt(a, 0.15, 0.62),
            0xe2d6c3,
          );
        }
        if (id === 31508227) {
          const [X, , Z] = pt((a + c) * 0.5, 0, 0);
          const { u, q } = centralFrame({ x: X, z: Z });
          if (
            Math.abs(u - sitePlan.entry[0]) < 2.57 &&
            Math.abs(q - sitePlan.entry[1]) < 0.6
          )
            continue;
        }
        const h = kind === "fence" ? 1.94 : 0.91;
        props.beam(pt(a, 0, -0.55), pt(a, 0, h), 0.043, 0x383e41);
        for (const v of [h, h * 0.3])
          props.beam(pt(a, 0, v), pt(c, 0, v), 0.032, 0x3e4849);
        if (quality > 0)
          for (let k = 1; k < 7; k++) {
            const u = a + k / (n * 7);
            props.beam(pt(u, 0, -0.29), pt(u, 0, h), 0.012, 0x556063);
          }
      } else if (reina) {
        // The OSM way fixes the alignment. Both courses, the volcanic
        // aggregate and the projecting coping are visual estimates.
        for (const side of [-1, 1]) {
          const wall = (t: number, d: number, h: number) => pt(t, side * d, h);
          props.quad(
            wall(a, 0.119, -0.76),
            wall(c, 0.119, -0.76),
            wall(c, 0.119, 0.486),
            wall(a, 0.119, 0.486),
            0x554d47,
          );
          if (quality)
            for (let row = 0; row < 2; row++) {
              const start = row ? 0.219 : 0.347,
                end = row ? 0.583 : 0.73;
              const seams = [0, start, end, 1];
              for (let i = 0; i < 3; i++) {
                const k = 3 * row + i + 7 * j;
                const lo = a + (seams[i] + 0.007) / n,
                  hi = a + (seams[i + 1] - 0.007) / n;
                const h = row ? 0.207 : -0.06;
                const d = 0.138 + 0.01 * Math.sin(k * 57.4);
                const col = [
                  0x8c8172, 0x766e66, 0x6a6158, 0x968675, 0x766c61, 0x655c54,
                ][k % 6];
                props.quad(
                  wall(lo, d, h),
                  wall(hi, d, h),
                  wall(hi, d, h + 0.251),
                  wall(lo, d, h + 0.251),
                  col,
                );
              }
            }
          props.quad(
            wall(a, 0.175, 0.468),
            wall(c, 0.175, 0.468),
            wall(c, 0.175, 0.55),
            wall(a, 0.175, 0.55),
            j % 3 ? 0xc1b6a1 : 0xafa591,
          );
        }
        props.quad(
          pt(a, -0.175, 0.55),
          pt(c, -0.175, 0.55),
          pt(c, 0.175, 0.55),
          pt(a, 0.175, 0.55),
          0xd2c7af,
        );
      } else if (wall && (id === 158811026 || id === 205606785)) {
        schoolWall(props, pt, a, c, id);
      } else if (wall) {
        const hedge = kind === "hedge",
          h = hedge ? 1.13 : kind === "retaining_wall" ? 0.55 : 1.59;
        props.quad(
          pt(a, 0, -0.72),
          pt(c, 0, -0.72),
          pt(c, 0, h),
          pt(a, 0, h),
          hedge ? 0x45652d : 0xc2b39e,
        );
        props.quad(
          pt(a, -0.13, h),
          pt(c, -0.13, h),
          pt(c, 0.13, h),
          pt(a, 0.13, h),
          hedge ? 0x637b42 : 0xe9ddd0,
        );
      } else {
        const w = kind === "pedestrian" ? 1.72 : kind === "path" ? 0.57 : 1.05;
        b.quad(
          pt(a, -w, -0.095),
          pt(c, -w, -0.095),
          pt(c, w, -0.095),
          pt(a, w, -0.095),
          kind === "cycleway"
            ? 0x9d6455
            : kind === "path"
              ? 0xad926c
              : 0xb6aca1,
        );
      }
    }
  }
  buildPalms(group, props, palms, quality, sway);
  buildPalms(group, props, northPalms, quality, sway);
  if (crowns.length) {
    const geometry = new T.PlaneGeometry(1, 1, quality + 1, quality + 1);
    let envelope: Float32Array | undefined;
    if (quality > 0) {
      const p = geometry.getAttribute("position");
      for (let j = 0; j < p.count; j++)
        p.setZ(j, 0.115 - 0.47 * (p.getX(j) ** 2 + p.getY(j) ** 2));
      geometry.computeVertexNormals();
      const sites = new Float32Array(4 * crowns.length);
      for (const { start, end, x, y, z, radius } of groups)
        for (let j = start; j < end; j++) {
          const t = crowns[j].elements;
          sites[4 * j] = (t[12] - x) / radius;
          sites[4 * j + 1] = (t[13] - y) / radius;
          sites[4 * j + 2] = (t[14] - z) / radius;
          sites[4 * j + 3] = 1 / radius;
        }
      envelope = sites;
    }
    const material = new T.MeshLambertMaterial({
      map: texture,
      alphaTest: 0.42,
      side: T.DoubleSide,
      alphaToCoverage: quality > 0,
    });
    let depth: T.MeshDepthMaterial | undefined;
    // A completely fog-coloured leaf still writes depth and can erase
    // the foot of an entire block in the longer-range city layer.
    const bend: T.Material["onBeforeCompile"] = (shader) => {
      shader.uniforms.canopyWind = sway;
      shader.vertexShader =
        "uniform vec3 canopyWind;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        mat3 basis=mat3(instanceMatrix);
        vec3 local=basis*transformed;
        vec2 center=instanceMatrix[3].xz;
        float phase=canopyWind.z*2.7+dot(center,vec2(.32,.23));
        float flutter=sin(phase*2.83+dot(local,vec3(2.,2.8,1.3)));
        float flex=clamp(.65+.16*local.y,.2,1.15)*(.012+.005*sin(phase)+.002*flutter);
        vec3 d=vec3(canopyWind.x*flex,.0015*length(canopyWind.xy)*flutter,canopyWind.y*flex);
        transformed+=(d*basis)/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        `,
        );
    };
    if (quality > 0) {
      depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: texture,
        alphaTest: 0.42,
        side: T.DoubleSide,
      });
      depth.onBeforeCompile = bend;
      material.onBeforeCompile = (shader, renderer) => {
        bend(shader, renderer);
        // Use the surface of a single crown for the large-scale lighting.
        // Each group of leaves still has its own tilt and wind displacement.
        shader.vertexShader =
          "attribute vec4 gcCrown; varying vec4 gcTwig;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            `
          vec3 fromCentre=gcCrown.xyz + (basis*transformed)*gcCrown.w;
          gcTwig=vec4(fromCentre, gcCrown.w);
          #include <project_vertex>
          `,
          );
        shader.fragmentShader =
          "varying vec4 gcTwig;\n" + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <normal_fragment_begin>",
            `
            #include <normal_fragment_begin>
            if(gcTwig.w>0.){
              // A flattened ellipsoid is a closer envelope than a sphere.
              // Near the core, retain local orientation. Never renormalize
              // a zero length vector at the centre or on a grazing face.
              vec3 radial=gcTwig.xyz*vec3(1.,1.34,1.);
              float offsetGC=length(radial);
              float wrapGC=.58*smoothstep(.04,.77,offsetGC);
              vec3 outGC=mat3(viewMatrix)*radial/max(offsetGC,.001);
              vec3 perturbed=mix(normal,outGC,wrapGC);
              normal=length(perturbed)>.012?normalize(perturbed):normal;
              float upperGC=smoothstep(-.8,1.07,radial.y);
              float shellGC=smoothstep(.12,1.38,offsetGC);
              // Cooler, more diffuse bounce among the interior branches.
              float occludedGC=(1.-upperGC)*(.88-.38*shellGC);
              vec3 albedoGC=diffuseColor.rgb;
              float neutralGC=dot(albedoGC,vec3(.22,.71,.07));
              albedoGC=mix(albedoGC,vec3(neutralGC),.19+.23*occludedGC);
              diffuseColor.rgb=albedoGC*mix(vec3(.71,.91,1.04),vec3(1.11,1.06,.92),upperGC);
              diffuseColor.rgb*=.86+.24*shellGC-.31*occludedGC;
              // Each shoot has its own age and place in the crown.
              vec3 cellGC=floor(gcTwig.xyz*3.1+37.);
              float shootGC=fract(sin(dot(cellGC,vec3(12.99,78.23,37.72)))*43758.55);
              diffuseColor.rgb*=.78+.42*shootGC;
            }
            `,
          )
          .replace(
            "#include <alphatest_fragment>",
            `
          // A chase camera can pass into an overhanging crown. Open a
          // small aperture close to the eye without affecting the shadow.
          float distanceGC=length(vViewPosition);
          float nearGC=smoothstep(.86,2.52,distanceGC);
          // Near grazing incidence, projection compresses an entire
          // twig into a straight blade. Fade before the tips merge,
          // using the original normal before rounding crown lighting.
          float incidenceGC=abs(dot(vNormal,vViewPosition))/max(distanceGC,.001);
          diffuseColor.a*=nearGC*smoothstep(.083,.32,incidenceGC);
          #include <alphatest_fragment>
          `,
          )
          .replace(
            "#include <opaque_fragment>",
            `
        #if NUM_DIR_LIGHTS > 0
         // Thin leaves pass warm light through to a shaded viewer.
         vec3 rayGC=normalize(vViewPosition);
         vec3 sourceGC=directionalLights[0].direction;
         float through=pow(max(0.,dot(-rayGC,sourceGC)),3.3);
         float facing=.3+.7*abs(dot(normal,sourceGC));
         outgoingLight+=directionalLights[0].color*diffuseColor.rgb*vec3(.132,.157,.042)*through*facing;
        #endif
        #include <opaque_fragment>
        `,
          )
          .replace(
            "#include <fog_fragment>",
            `
        #ifdef USE_FOG
          if(fogFar>100.){
            float d=length(vViewPosition);
            float fade=smoothstep(fogFar*.77,fogFar,d);
            vec3 a=fract(vec3(floor(gl_FragCoord.xy).xyx)*.1031);
            a+=dot(a,a.yzx+33.33);
            if(fade>fract((a.x+a.y)*a.z))discard;
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.31*smoothstep(.15*fogNear,fogFar,d));
          }else{
            #include <fog_fragment>
          }
        #endif
      `,
          );
      };
    } else material.onBeforeCompile = bend;
    // Use the original tile's layer mask in every view of the tunnel.
    const overhead = props.cuts?.some((cut) =>
      crowns.some((m) => {
        const [x, y, z] = m.elements.slice(12, 15);
        return cut.planes.every((distance) => distance([x, y - 1.6, z]) >= 0);
      }),
    );
    const parts = quality === 2 ? canopyBatches(crowns, groups) : undefined;
    for (let k = 0; k < (parts?.length ?? 1); k++) {
      const ids = parts?.[k];
      const count = ids?.length ?? crowns.length;
      // Use the template itself last so the distant grid is appended once.
      const g = parts && k < parts.length - 1 ? geometry.clone() : geometry;
      const canopy = new T.InstancedMesh(g, material, count);
      const positions =
        envelope && ids ? new Float32Array(count * 4) : envelope;
      for (let j = 0; j < count; j++) {
        const i = ids ? ids[j] : j;
        canopy.setMatrixAt(j, crowns[i]);
        canopy.setColorAt(j, colors[i]);
        if (ids && positions && envelope)
          for (let m = 0; m < 4; m++)
            positions[4 * j + m] = envelope[4 * i + m];
      }
      if (positions)
        g.setAttribute("gcCrown", new T.InstancedBufferAttribute(positions, 4));
      if (depth) {
        canopy.customDepthMaterial = depth;
        if (!k) canopy.addEventListener("dispose", () => depth!.dispose());
      }
      canopy.castShadow = quality > 0;
      canopy.receiveShadow = true;
      if (overhead) canopy.layers.set(2);
      if (quality) crownDetail(canopy, quality + 1);
      streetBounds(canopy, 1.5);
      group.add(canopy);
    }
  }
}
