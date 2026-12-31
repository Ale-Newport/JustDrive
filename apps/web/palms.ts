import lasRamblas from "../../core/ramblas.json";
import * as T from "three";
import { streetBounds } from "./street-bounds.ts";
import survey from "../../core/palms.json";
import type { Batch, V } from "./world.ts";

type Site = { node: number; radii: (number | null)[] };
function median(site: Site) {
  const a = site.radii
    .filter((x): x is number => x !== null)
    .sort((a, b) => a - b);
  return (
    (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) * 0.5
  );
}
// Height, lean, age, trunk diameter and leaf type are visual estimates.
// The radius comes from the same three registered flights at all levels.
export const palmSurvey = new Map(
  [...survey.island, ...survey.hoya].map((site) => {
    const island = "retained" in site;
    const radius = Math.min(5.1, Math.max(1.9, median(site)));
    const height = island ? 5.36 + 0.84 * radius : 4.15 + 0.53 * radius;
    return [
      site.node,
      {
        island,
        radius,
        height,
        reach: radius * 1.52,
        shade: 0.12 + 0.026 * radius,
      },
    ];
  }),
);

// Estimated canopy dimensions in Hoya. Use the same dimensions for the
// fronds, trunk collisions and the diffuse light received at street level.
export const parkPalms = [
  [11.76, -7.31, 5.69, 3.8],
  [15.91, -4.76, 6.11, 3.3],
  [7.54, 12.21, 4.36, 2.4],
  [1.34, 48.95, 4.52, 2.6],
  // Continuation of the avenue east of the mapped palm 11188997287.
  [90.86, 50.55, 6.7, 3.35],
  [96.28, 54.45, 5.9, 2.92],
  [102.16, 59.08, 5.42, 2.35],
  [118.14, 69.08, 6.36, 3.05],
];
const ramblasHeights = new Map(lasRamblas.trees.map(([node, h]) => [node, h]));
export const ramblasTree = (node: number) => ramblasHeights.has(node);
export function pilarPalm(id: number) {
  // The PBF locates these three trunks on the outer parking pavement.
  if (id >= 7395805632 && id <= 7395805634) {
    const radius = [3.15, 2.77, 3.54][id - 7395805632];
    return { radius, height: 3.18 + radius, ...palmShadow(radius) };
  }
  // Maximum vegetation height in a 3 m disk in the first LiDAR coverage.
  // Palms seen in later flights may postdate those returns. Keep a visual
  // minimum for small or absent returns and allow for the crown above.
  const h = ramblasHeights.get(id);
  if (h !== undefined) {
    const facade = id < 12051716450,
      garden = id >= 12051716450 && id <= 12051716452;
    const radius = facade
      ? 1.54 + 0.09 * (id % 4)
      : garden
        ? 2.36
        : 2.06 + 0.17 * (id % 5);
    const height = Math.max(facade ? 3.25 : 4.48, h - 0.78) + 0.24 * (id % 4);
    return { radius, height, ...palmShadow(radius) };
  }
  // Existing mapped trees along Guillermo beyond the crossing and in
  // the access island. Crown size and height are visual approximations.
  if ((id >= 7395805635 && id <= 7395805644) || id === 11188997286) {
    const radius =
      id === 11188997286
        ? 2.3
        : [2.78, 3.02, 3.44, 2.91, 3.37, 2.88, 2.61, 2.48, 3.21, 2.96][
            id - 7395805635
          ];
    return { height: 3.12 + radius, radius, ...palmShadow(radius) };
  }
  // Four crown silhouettes in the latest flight. The tree species,
  // trunk heights and frond lengths here are visual estimates.
  if (id >= 11170773676 && id <= 11170773679) {
    const radius = [2.6, 3.22, 3.03, 2.38][id - 11170773676];
    return { radius, height: 4.2 + 0.63 * radius, ...palmShadow(radius) };
  }
  if (
    (id >= 12048164421 && id <= 12048164431) ||
    id === 12048164433 ||
    (id >= 12048164434 && id <= 12048164446) ||
    [4547716291, 4547720839, 4547720840, 4547720908].includes(id) ||
    [
      4547715278, 4547715279, 4547715280, 4547718955, 4547719352, 4547719353,
      4547716292, 4547716490,
    ].includes(id) ||
    (id >= 12048178673 && id <= 12048178676) ||
    (id >= 12048178680 && id <= 12048178683) ||
    (id >= 11188997303 && id <= 11188997309) ||
    id === 12055575444 ||
    id === 12055575445 ||
    id === 11188997311 ||
    id === 11188997312 ||
    id === 11188997325 ||
    id === 11188997346 ||
    (id >= 11188997287 && id <= 11188997293) ||
    id === 11188997294 ||
    id === 11188997284
  ) {
    const radius = id === 11188997284 ? 2.16 : 2.64 + 0.16 * (id % 6);
    return { height: 4.85 + 0.36 * (id % 6), radius, ...palmShadow(radius) };
  }
}
export function palmShadow(radius: number) {
  return { reach: radius * 1.52, shade: 0.12 + 0.026 * radius };
}

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
type Palm = {
  node: number;
  x: number;
  y: number;
  z: number;
  estimate?: { height: number; radius: number };
};
export function palmStem(b: Batch, p: Palm, quality: number) {
  const { node, x, y, z } = p;
  const { height, radius } = p.estimate ?? palmSurvey.get(node)!;
  const rand = random(node);
  const dx = (rand() - 0.5) * 0.62,
    dz = (rand() - 0.5) * 0.62;
  const sides = quality === 2 ? 10 : 7;
  const levels = quality === 2 ? Math.ceil(height / 0.27) : 12;
  const trunk = 0.14 + 0.029 * radius;
  const centre = (u: number, d: number, a: number): V => [
    x + dx * u * u + Math.cos(a) * d,
    y + height * u,
    z + dz * u * u + Math.sin(a) * d,
  ];
  const thickness = (u: number) =>
    trunk *
    (0.9 + 0.45 * (1 - u) ** 6 + 0.34 * u ** 8 + 0.054 * Math.sin(u * 19));
  for (let j = 0; j < levels; j++) {
    const lower = j / levels,
      upper = (j + 1) / levels;
    const phase = (j % 2) * 0.48;
    const vertex = (k: number, t: number, d: number) => {
      const u = lower * (1 - t) + upper * t;
      const shift = t === 1 ? ((j + 1) % 2) * 0.48 : phase;
      const a = (2 * Math.PI * (k + shift)) / sides;
      return centre(u, d * thickness(u), a);
    };
    for (let k = 0; k < sides; k++) {
      const l = vertex(k, 0, 1),
        r = vertex(k + 1, 0, 1);
      const L = vertex(k, 1, 1),
        R = vertex(k + 1, 1, 1);
      const c = [0x78624e, 0x836953, 0x89725e, 0x6a5441, 0x78614e][
        Math.floor(rand() * 5)
      ];
      if (quality === 2) {
        // Widened, overlapping bases of shed fronds, with a dark lip below.
        const tip = vertex(k + 0.5, 0.77, 1.08 + upper ** 6 * 0.37);
        b.tri(l, r, tip, c);
        b.tri(l, tip, L, 0x947d61);
        b.tri(tip, r, R, 0x705b46);
        b.tri(L, tip, R, 0x584431);
      } else b.quad(l, r, R, L, c);
    }
  }
  return centre(1, 0, 0);
}

// A single indexed crown per sector. Each pinna tapers independently from
// the arch of its rachis. The bending weight vanishes at the leaf bases.
export function palmGeometry(quality: number) {
  const rand = random(7951);
  const xyz: number[] = [],
    rgb: number[] = [],
    bend: number[] = [],
    vein: number[] = [],
    indices: number[] = [];
  const color = new T.Color();
  function point(
    p: V,
    col: number,
    value: number,
    flex: number,
    across = 0,
    along = -1,
  ) {
    vein.push(across, along);
    xyz.push(...p);
    color.setHex(col).multiplyScalar(value);
    rgb.push(color.r, color.g, color.b);
    return bend.push(flex) - 1;
  }
  const fronds = [22, 31, 44][quality];
  const steps = [8, 14, 24][quality];
  for (let j = 0; j < fronds; j++) {
    const age = (j + 0.5) / fronds;
    const phi = j * 2.39996323 + 0.113 * rand();
    const c = Math.cos(phi),
      s = Math.sin(phi),
      twist = (rand() - 0.5) * 0.22;
    const radius =
      (0.27 + 0.68 * Math.sin(2.16 * age)) * (0.91 + 0.14 * rand());
    const height = 0.88 - 1.68 * age ** 1.61 + 0.28 * (rand() - 0.5);
    const arch = 0.16 + 0.349 * age;
    const hue =
      age > 0.93
        ? 0x927243
        : age < 0.17
          ? 0x819443
          : [0x506829, 0x55713a, 0x637b32, 0x466131, 0x738339, 0x436236][j % 6];
    const brightness = 0.82 + 0.4 * rand();
    const arc = (t: number, d: number, down = 0): V => {
      const f = t * radius;
      const side = d + twist * t * t;
      return [
        c * f - s * side,
        height * t + 4 * t * (1 - t) * arch - down,
        s * f + c * side,
      ];
    };
    const rachis = (u: number, sign: number) =>
      point(
        arc(u, (0.012 - 0.009 * u) * sign),
        0x959555,
        0.63 + 0.28 * u,
        u * u,
      );
    let left = rachis(0, -1),
      right = rachis(0, 1);
    for (let i = 0; i < steps; i++) {
      const u = i / steps,
        v = (i + 1) / steps;
      const L = rachis(v, -1),
        R = rachis(v, 1);
      indices.push(left, right, R, R, L, left);
      left = L;
      right = R;
      if (!i) continue;
      const spread =
        (quality === 0 ? 0.178 : 0.148) *
        Math.sin(Math.PI * (0.11 + 0.87 * u)) ** 0.61;
      for (const side of [-1, 1]) {
        const width = spread * (0.77 + 0.34 * rand());
        const drop = width * (0.32 + 0.67 * age + 0.22 * rand());
        const sweep = (0.092 + 0.048 * rand()) * (1 - 0.45 * u);
        const f = brightness * (0.84 + 0.27 * rand());
        const torn = 0.52 + 0.35 * rand();
        const a = point(arc(u, 0), hue, 0.57 * f, u * u, 0, 0);
        const b = point(arc(v, 0), hue, 0.67 * f, v * v, 1, 0);
        const d = point(
          arc(u + sweep, width * side, drop),
          hue,
          f,
          u * u + 0.3,
          0,
          1,
        );
        const e = point(
          arc(v + sweep * 0.83, width * side * torn, drop * 0.95),
          hue,
          f * 0.89,
          v * v + 0.23,
          1,
          1,
        );
        if (side > 0) indices.push(a, d, b, b, d, e);
        else indices.push(a, b, d, b, e, d);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute("flex", new T.Float32BufferAttribute(bend, 1));
  geo.setAttribute("vein", new T.Float32BufferAttribute(vein, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius += 0.19;
  return geo;
}

export function buildPalms(
  group: T.Group,
  props: Batch,
  palms: Palm[],
  quality: number,
  wind: T.Uniform<T.Vector3>,
) {
  if (!palms.length) return;
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const mesh = new T.InstancedMesh(palmGeometry(quality), mat, palms.length);
  const bend: T.Material["onBeforeCompile"] = (shader) => {
    shader.uniforms.palmWind = wind;
    shader.fragmentShader =
      "varying vec2 vPinna;\n" +
      shader.fragmentShader.replace(
        "#include <alphatest_fragment>",
        `
     if(vPinna.y>=0.){
       float n=vPinna.x*3.0+.12*sin(vPinna.y*3.14);
       float u=fract(n);
       float v=vPinna.y;
       float width=clamp(.51-.145*v-.335*v*v*v,.0,.5);
       float aa=smoothstep(.15,.83,fwidth(n));
       if(abs(u-.5)>mix(width,.51,aa)||v>mix(.99,.33+.67*sin(vPinna.x*3.14159),aa))discard;
       #ifdef VALERIANO_FROND
         float ridge=.78+.38*smoothstep(.08,.51,u)-.26*smoothstep(.53,.69,u);
         diffuseColor.rgb*=mix(ridge,.9,aa);
         diffuseColor.rgb*=.91+.12*v;
       #endif
     }
     #include <alphatest_fragment>
   `,
      );
    shader.vertexShader =
      "uniform vec3 palmWind; attribute float flex; attribute vec2 vein; varying vec2 vPinna;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
    #include <begin_vertex>
    vPinna=vein;
    mat3 axes=mat3(instanceMatrix);
    vec3 local=axes*position;
    vec2 origin=instanceMatrix[3].xz;
    float phase=palmWind.z*2.05+dot(origin,vec2(.433,.151))+dot(local.xz,vec2(.316,.387));
    float gust=sin(phase)+.33*sin(phase*2.779+local.y);
    float drag=(.012+.004*gust)*flex;
    vec3 shift=vec3(palmWind.x*drag,.0028*flex*length(palmWind.xy)*gust,palmWind.y*drag);
    transformed+=(shift*axes)/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
   `,
      );
  };
  mat.defines = { VALERIANO_FROND: 1 };
  mat.onBeforeCompile = bend;
  if (quality > 0) {
    const depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    });
    depth.onBeforeCompile = bend;
    mesh.customDepthMaterial = depth;
    mesh.addEventListener("dispose", () => depth.dispose());
  }
  const m = new T.Object3D();
  for (const [i, p] of palms.entries()) {
    const { radius } = p.estimate ?? palmSurvey.get(p.node)!;
    const top = palmStem(props, p, quality);
    m.position.set(...top);
    m.rotation.y = p.node % 197;
    m.scale.set(radius, radius * 0.68, radius);
    m.updateMatrix();
    mesh.setMatrixAt(i, m.matrix);
  }
  mesh.name = palms[0].estimate ? "pilar-palms" : "survey-palms";
  mesh.userData.nodes = palms.map((p) => p.node);
  mesh.castShadow = quality > 0;
  mesh.receiveShadow = true;
  streetBounds(mesh, 1.5);
  group.add(mesh);
}
