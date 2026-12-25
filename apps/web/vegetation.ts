import * as T from "three";
import type { Trunk } from "../../core/contact.ts";
import { rng, type Network, type Point } from "../../core/network.ts";
import {
  Cover,
  isTree,
  kinds,
  patch,
  plantsIn,
  type Layer,
  type Plant,
} from "../../core/plants.ts";

// Pines, palms, cardones and bushes of the open country. Near the car every
// plant is a small model; further away the same models, painted once on a
// flat card, stand in for the trees.
type V = [number, number, number];
const cell = 512;

// Four pictures: leaves, needles, a palm frond and blades of grass. The
// corner of the last one is plain white, for stems.
function atlas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2 * cell;
  const g = canvas.getContext("2d")!,
    r = rng(5517);
  const at = (i: number, j: number) => {
    g.setTransform(1, 0, 0, 1, i * cell, j * cell);
    g.beginPath();
    g.rect(0, 0, cell, cell);
    g.save();
    g.clip();
  };
  // Leaves, densest at the centre.
  at(0, 0);
  for (let k = 0; k < 1500; k++) {
    const a = r() * 6.2832,
      d = 236 * Math.sqrt(r()) * (0.72 + 0.28 * Math.sin(5 * a + 1) ** 2),
      x = 256 + d * Math.cos(a),
      y = 256 + d * Math.sin(a),
      l = 9 + 12 * r();
    g.save();
    g.translate(x, y);
    g.rotate(r() * 6.2832);
    g.fillStyle = `hsl(${74 + 26 * r()} ${22 + 16 * r()}% ${34 + 34 * r()}%)`;
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -l * 0.62, l, 0);
    g.quadraticCurveTo(0, l * 0.62, -l, 0);
    g.fill();
    g.restore();
  }
  g.restore();
  // Needles in tufts along drooping twigs.
  at(1, 0);
  for (let k = 0; k < 74; k++) {
    const a = r() * 6.2832,
      d = 190 * Math.sqrt(r()),
      x = 256 + d * Math.cos(a),
      y = 256 + d * Math.sin(a) * 0.8;
    for (let n = 0; n < 34; n++) {
      const b = r() * 6.2832,
        l = 26 + 40 * r();
      g.strokeStyle = `hsl(${78 + 22 * r()} ${20 + 13 * r()}% ${24 + 30 * r()}%)`;
      g.lineWidth = 1.7 + 1.1 * r();
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + 0.6 * l * Math.cos(b),
        y + 0.6 * l * Math.sin(b),
        x + l * Math.cos(b),
        y + l * Math.sin(b) + 0.16 * l,
      );
      g.stroke();
    }
  }
  g.restore();
  // A frond from left to right, with leaflets on both sides.
  at(0, 1);
  for (let k = 0; k < 68; k++) {
    const u = k / 68,
      x = 14 + 484 * u,
      l = (46 + 178 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.86))) * 0.98;
    for (const s of [-1, 1]) {
      g.strokeStyle = `hsl(${74 + 18 * r()} ${22 + 11 * r()}% ${25 + 26 * r()}%)`;
      g.lineWidth = 4.9 - 2.2 * u;
      g.beginPath();
      g.moveTo(x, 256);
      g.quadraticCurveTo(
        x + 0.3 * l,
        256 + s * 0.62 * l,
        x + (0.42 + 0.3 * u) * l,
        256 + s * l * (0.94 + 0.1 * r()),
      );
      g.stroke();
    }
  }
  g.strokeStyle = "hsl(62 34% 52%)";
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(4, 256);
  g.lineTo(500, 256);
  g.stroke();
  g.restore();
  // Dry and green blades.
  at(1, 1);
  for (let k = 0; k < 150; k++) {
    const x = 40 + 432 * r(),
      l = 190 + 270 * r(),
      lean = (r() - 0.5) * 210;
    g.strokeStyle = `hsl(${50 + 34 * r()} ${15 + 15 * r()}% ${40 + 32 * r()}%)`;
    g.lineWidth = 3 + 3.4 * r();
    g.beginPath();
    g.moveTo(256 + (x - 256) * 0.62, 512);
    g.quadraticCurveTo(256 + (x - 256) * 0.7, 512 - 0.6 * l, x + lean, 512 - l);
    g.stroke();
  }
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#fff";
  g.fillRect(2 * cell - 26, cell, 26, 26);
  // Bleed the colour under the transparent texels, or the mipmaps darken
  // the rim of every leaf.
  const picture = g.getImageData(0, 0, 2 * cell, 2 * cell),
    data = picture.data;
  const mean = [
    [96, 106, 62],
    [84, 98, 58],
    [98, 112, 62],
    [146, 136, 88],
  ];
  for (let y = 0; y < 2 * cell; y++)
    for (let x = 0; x < 2 * cell; x++) {
      const k = 4 * (y * 2 * cell + x);
      if (data[k + 3] > 8) continue;
      const c = mean[(x >= cell ? 1 : 0) + (y >= cell ? 2 : 0)];
      data[k] = c[0];
      data[k + 1] = c[1];
      data[k + 2] = c[2];
      // Unlike a canvas, this array keeps the colour of an empty texel.
      data[k + 3] = 0;
    }
  const map = new T.DataTexture(
    new Uint8Array(data.buffer),
    2 * cell,
    2 * cell,
  );
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
// Corners of each picture: left, top, right, bottom of the array.
const leaf = [0.004, 0.004, 0.496, 0.496],
  needle = [0.504, 0.004, 0.996, 0.496],
  frond = [0.004, 0.504, 0.496, 0.996],
  blade = [0.504, 0.53, 0.996, 0.998],
  plain = [0.99, 0.508, 0.99, 0.508];

// Every model is one unit tall; its size stretches it.
class Shape {
  private xyz: number[] = [];
  private uv: number[] = [];
  private rgb: number[] = [];
  private out: number[] = [];
  private tint = new T.Color();
  quad(
    corners: [V, V, V, V],
    [u, v, s, t]: number[],
    color: number,
    normal: (p: V) => V,
    shade: [number, number] = [1, 1],
  ) {
    const c = this.tint.setHex(color),
      flat = [u, t, s, t, s, v, u, v];
    for (const k of [0, 1, 2, 2, 3, 0]) {
      const p = corners[k],
        n = normal(p),
        l = Math.hypot(...n) || 1,
        f = shade[k > 1 ? 1 : 0];
      this.xyz.push(...p);
      this.uv.push(flat[2 * k], flat[2 * k + 1]);
      this.rgb.push(c.r * f, c.g * f, c.b * f);
      this.out.push(n[0] / l, n[1] / l, n[2] / l);
    }
  }
  // Card centred on a point, facing (yaw, pitch).
  card(
    [x, y, z]: V,
    w: number,
    h: number,
    yaw: number,
    pitch: number,
    picture: number[],
    color: number,
    normal: (p: V) => V,
    shade: [number, number] = [1, 1],
  ) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      up: V = [-s * Math.sin(pitch), Math.cos(pitch), c * Math.sin(pitch)];
    const at = (a: number, b: number): V => [
      x + (a * w * c) / 2 + (b * h * up[0]) / 2,
      y + (b * h * up[1]) / 2,
      z + (a * w * s) / 2 + (b * h * up[2]) / 2,
    ];
    this.quad(
      [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)],
      picture,
      color,
      normal,
      shade,
    );
  }
  // Tapered stem between two points.
  stem(a: V, b: V, ra: number, rb: number, color: number, sides = 5) {
    for (let j = 0; j < sides; j++) {
      const [p, q] = [j, j + 1].map((k) => (k * 6.2832) / sides);
      const ring = ([x, y, z]: V, r: number, t: number): V => [
        x + r * Math.cos(t),
        y,
        z + r * Math.sin(t),
      ];
      const mid = (p + q) / 2;
      this.quad(
        [ring(a, ra, p), ring(a, ra, q), ring(b, rb, q), ring(b, rb, p)],
        plain,
        color,
        () => [Math.cos(mid), 0.25, Math.sin(mid)],
      );
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    for (const [name, data, n] of [
      ["position", this.xyz, 3],
      ["uv", this.uv, 2],
      ["color", this.rgb, 3],
      ["normal", this.out, 3],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(data, n));
    return g;
  }
}
const around =
  (cy: number, flat = 1): ((p: V) => V) =>
  ([x, y, z]) => [x, (y - cy) * flat + 0.16, z];

function models() {
  const list: T.BufferGeometry[] = [];
  const make = (paint: (s: Shape, r: () => number) => void, seed: number) => {
    const s = new Shape();
    paint(s, rng(seed));
    list.push(s.geometry());
  };
  // Canary pine: a straight trunk and loose tiers up to a rounded top.
  make((s, r) => {
    s.stem([0, -0.03, 0], [0.012, 0.55, 0], 0.021, 0.014, 0x6b4a36, 6);
    s.stem([0.012, 0.55, 0], [0, 0.95, 0.006], 0.014, 0.004, 0x6b4a36, 5);
    for (let k = 0; k < 30; k++) {
      const t = k / 30,
        y = 0.3 + 0.64 * t,
        wide = 0.2 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.86 * t)) + 0.03,
        a = k * 2.4 + 0.4 * r(),
        d = wide * (0.45 + 0.6 * r()),
        x = d * Math.cos(a),
        z = d * Math.sin(a);
      if (k % 3 === 0)
        s.stem([0, y - 0.05, 0], [x, y, z], 0.006, 0.003, 0x5b4131, 3);
      s.card(
        [x, y, z],
        0.23 + 0.09 * r(),
        0.15 + 0.06 * r(),
        a + 1.57 + (r() - 0.5),
        (r() - 0.5) * 1.1,
        needle,
        0xdde2c4,
        around(0.6, 0.7),
        [0.62, 1.1],
      );
    }
    for (let k = 0; k < 6; k++)
      s.card(
        [0, 0.9 - 0.09 * k, 0],
        0.2 + 0.035 * k,
        0.16,
        k * 1.1,
        0.2,
        needle,
        0xdde2c4,
        around(0.6, 0.7),
        [0.7, 1.1],
      );
  }, 71);
  // Canary date palm: a full crown over a thick trunk.
  make((s, r) => {
    const top = 0.7;
    s.stem([0, -0.03, 0], [0.004, 0.08, 0], 0.052, 0.036, 0x6e5844, 7);
    s.stem([0.004, 0.08, 0], [0.012, top, 0], 0.036, 0.034, 0x76604a, 7);
    s.stem(
      [0.012, top - 0.05, 0],
      [0.012, top + 0.03, 0],
      0.05,
      0.03,
      0x7d6636,
    );
    for (let k = 0; k < 38; k++) {
      const age = k / 37,
        a = k * 2.4 + 0.2 * r(),
        c = Math.cos(a),
        n = Math.sin(a),
        l = 0.34 + 0.05 * r(),
        lift = 1.12 - 1.72 * age;
      // Two bent halves, each leaning outwards.
      const at = (t: number, w: number): V => {
        const d = l * t * Math.cos(lift * (1 - 0.35 * t)),
          y = l * (t * Math.sin(lift) - (0.34 + 0.4 * (1 - age)) * t * t * 0.9);
        return [
          0.012 + d * c - w * n,
          top + 0.02 + y - Math.abs(w) * 0.32,
          d * n + w * c,
        ];
      };
      const color = age > 0.93 ? 0xb39a62 : age < 0.2 ? 0xe6e6b2 : 0xdce0bc;
      const [u, v, q, t] = frond,
        mid = (v + t) / 2,
        steps = 3;
      for (let j = 0; j < steps; j++)
        for (const w of [-1, 1]) {
          const [d, e] = [j / steps, (j + 1) / steps],
            [ud, ue] = [u + (q - u) * d, u + (q - u) * e];
          const corners: [V, V, V, V] = [
            at(d, 0),
            at(e, 0),
            at(e, 0.085 * w),
            at(d, 0.085 * w),
          ];
          s.quad(
            corners,
            [ud, w < 0 ? v : t, ue, mid],
            color,
            around(top - 0.12, 0.9),
            [0.86, 1],
          );
        }
    }
  }, 72);
  // Broad crown of laurel, eucalyptus, almond and chestnut alike.
  make((s, r) => {
    s.stem([0, -0.03, 0], [0.02, 0.36, 0.01], 0.034, 0.022, 0x6c5a48, 6);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + r();
      s.stem(
        [0.02, 0.34, 0.01],
        [0.19 * Math.cos(a), 0.62 + 0.1 * r(), 0.19 * Math.sin(a)],
        0.017,
        0.007,
        0x66543f,
        3,
      );
    }
    for (let k = 0; k < 34; k++) {
      const t = (k + 0.5) / 34,
        polar = Math.acos(1 - 1.72 * t),
        a = k * 2.4,
        d = 0.2 + 0.075 * r(),
        x = d * 1.28 * Math.sin(polar) * Math.cos(a),
        y = 0.62 + d * 1.1 * Math.cos(polar),
        z = d * 1.28 * Math.sin(polar) * Math.sin(a);
      const size = 0.27 + 0.12 * r();
      s.card(
        [x, y, z],
        size,
        size * 0.9,
        a + 1.57 + (r() - 0.5) * 0.9,
        (0.9 - polar) * 0.6 + (r() - 0.5) * 0.7,
        leaf,
        0xd2d8b8,
        around(0.56),
        [0.66, 1.08],
      );
    }
  }, 73);
  // Cardón: a clump of upright square stems.
  make((s, r) => {
    for (let k = 0; k < 19; k++) {
      const a = k * 2.4,
        d = 0.42 * Math.sqrt(k / 19),
        x = d * Math.cos(a),
        z = d * Math.sin(a),
        h = (1 - 0.72 * d * (0.7 + 0.6 * r())) * (0.82 + 0.18 * r()),
        w = 0.042 + 0.012 * r(),
        out = 1.14;
      const color = [0x6d8450, 0x7a8f58, 0x647a4c][k % 3];
      s.stem([x * 0.8, -0.06, z * 0.8], [x * out, h, z * out], w, w, color, 4);
      s.quad(
        [
          [x * out - w, h, z * out],
          [x * out, h, z * out - w],
          [x * out + w, h, z * out],
          [x * out, h, z * out + w],
        ],
        plain,
        0xa08a5c,
        () => [0, 1, 0],
      );
    }
  }, 74);
  const bush = (
    cards: number,
    wide: number,
    color: number,
    picture: number[],
    seed: number,
    droop: number,
  ) =>
    make((s, r) => {
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + r();
        s.stem(
          [0, -0.08, 0],
          [0.3 * wide * Math.cos(a), 0.5, 0.3 * wide * Math.sin(a)],
          0.035,
          0.014,
          0x7d6f5e,
          3,
        );
      }
      for (let k = 0; k < cards; k++) {
        const a = k * 2.4,
          d = wide * 0.44 * Math.sqrt((k + 0.4) / cards),
          y = 0.62 - 0.5 * (d / (wide * 0.5)) ** 2 + 0.1 * r(),
          size = 0.62 + 0.22 * r();
        s.card(
          [d * Math.cos(a), y, d * Math.sin(a)],
          size * (0.7 + 0.3 * wide),
          size,
          a + 1.57 + (r() - 0.5),
          droop * (d / wide) + (r() - 0.5) * 0.5,
          picture,
          color,
          around(0.1),
          [0.55, 1.1],
        );
      }
    }, seed);
  // Tabaiba: a low dome of grey green. Broom: taller, thin and yellowish.
  bush(11, 1.75, 0xd4dcc0, leaf, 75, 1.1);
  bush(12, 1.15, 0xc9cf9c, needle, 76, 0.5);
  // Agave: a rosette of stiff blades.
  make((s, r) => {
    for (let k = 0; k < 22; k++) {
      const a = k * 2.4,
        lift = 1.45 - 1.15 * (k / 21),
        l = 0.86 + 0.14 * r(),
        c = Math.cos(a),
        n = Math.sin(a),
        w = 0.085;
      const at = (t: number, side: number): V => [
        l * t * Math.cos(lift) * c - side * n,
        l * t * Math.sin(lift) - 0.04 + 0.02 * Math.abs(side) * 10,
        l * t * Math.cos(lift) * n + side * c,
      ];
      const color = [0x7f9a86, 0x8ba591, 0x9aa877][k % 3];
      for (const side of [-1, 1])
        s.quad(
          [at(0, 0), at(0.45, 0), at(0.45, side * w), at(0, side * w * 0.6)],
          plain,
          color,
          () => [side * -n * 0.5 + c * 0.3, 0.9, side * c * 0.5 + n * 0.3],
        );
      s.quad(
        [at(0.45, -w), at(0.45, w), at(1, 0), at(1, 0)],
        plain,
        color,
        () => [c * 0.35, 0.9, n * 0.35],
      );
    }
  }, 77);
  // Tuft of dry grass.
  make((s) => {
    for (let k = 0; k < 3; k++)
      s.card(
        [0, 0.45, 0],
        1.5,
        1.05,
        k * 1.05,
        0,
        blade,
        0xdedac6,
        () => [0, 1, 0],
        [0.6, 1.05],
      );
  }, 78);
  return list;
}

const eye = /* glsl */ `
  uniform vec4 gcEye; uniform vec3 gcWind; uniform vec2 gcFar;
`;
const layers: Layer[] = ["trees", "bushes", "grass"];
// How far each one is drawn at each quality, and how many fit.
const reaches = [
  [430, 70, 0],
  [620, 115, 38],
  [860, 150, 52],
];
const room = [900, 700, 900, 700, 2600, 2600, 500, 9000];

export class Vegetation {
  readonly root = new T.Group();
  // Trees near the car, to run into.
  trunks: Trunk[] = [];
  private readonly cover = new Cover();
  private readonly patches = new Map<string, Plant[]>();
  private readonly near: T.InstancedMesh[] = [];
  private readonly far: T.InstancedMesh;
  private readonly picture: T.WebGLRenderTarget;
  private readonly map = atlas();
  private readonly uniforms = {
    gcEye: { value: new T.Vector4() },
    gcWind: { value: new T.Vector3() },
    gcFar: { value: new T.Vector2() },
  };
  private readonly reach: number[];
  private readonly close: number;
  private built = new Blocks();
  private painted = false;
  private at?: Point;
  private atFar?: Point;
  private pending = false;
  private closed = false;
  private queue: [Layer, number, number][] = [];
  constructor(
    private net: Network,
    quality: number,
    clear: number | undefined,
    limit: number,
    private tile: (k: string) => Promise<number[][]> | undefined,
    // Whether the streets around a place are drawn, and their pavements.
    private streetsAt: (
      x: number,
      z: number,
    ) => ((x: number, z: number) => boolean) | undefined,
    // The ground is drawn a little below the level of the streets.
    private drop: (x: number, z: number) => number,
  ) {
    this.reach = reaches[quality].map((r) => Math.min(r, limit));
    this.close = quality === 2 ? 105 : quality ? 70 : 34;
    this.root.name = "Vegetación";
    const { uniforms } = this;
    const air = (shader: { fragmentShader: string }) => {
      if (clear === undefined) return;
      // The same air as the ground around the plant.
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `float gcAir=.03+.8*(1.-exp(-vFogDepth*.95/${clear.toFixed(1)}));
         gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,gcAir);`,
      );
    };
    // Leaves are lit as part of a round crown, not as flat cards.
    const soft = (shader: { fragmentShader: string }) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_begin>",
        "vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;",
      );
    };
    const geometries = models();
    kinds.forEach((kind, k) => {
      const tree = isTree(k),
        reach = tree ? this.close : this.reach[k === 7 ? 2 : 1];
      const bend = (shader: T.WebGLProgramParametersWithUniforms) => {
        Object.assign(shader.uniforms, uniforms);
        shader.uniforms.gcReach = { value: reach };
        shader.vertexShader =
          eye +
          "uniform float gcReach;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            vec2 gcRoot=instanceMatrix[3].xz;
            float gcAway=distance(gcRoot,gcEye.xz);
            transformed*=${tree ? "step(gcAway,gcReach)" : "1.-smoothstep(.8*gcReach,gcReach,gcAway)"};
            float gcBend=transformed.y*transformed.y*${tree ? ".0032" : ".016"};
            float gcBeat=sin(gcWind.z*${tree ? "1.3" : "2.6"}+dot(gcRoot,vec2(.31,.23))+transformed.y*2.);
            vec2 gcPush=gcWind.xy*gcBend*(1.+.6*gcBeat)+gcBend*.35*vec2(gcBeat,-gcBeat);
            transformed.xz+=gcPush;`,
          );
      };
      const material = new T.MeshLambertMaterial({
        map: this.map,
        vertexColors: true,
        alphaTest: 0.4,
        side: T.DoubleSide,
        alphaToCoverage: quality > 0,
      });
      material.onBeforeCompile = (shader) => {
        bend(shader);
        soft(shader);
        air(shader);
      };
      material.customProgramCacheKey = () => (tree ? "arbol" : "mata");
      const mesh = new T.InstancedMesh(geometries[k], material, room[k]);
      mesh.setColorAt(0, new T.Color());
      mesh.count = 0;
      mesh.name = kind;
      mesh.frustumCulled = false;
      mesh.castShadow = quality > 0 && k !== 7;
      mesh.receiveShadow = quality > 0;
      if (mesh.castShadow) {
        const depth = new T.MeshDepthMaterial({
          depthPacking: T.RGBADepthPacking,
          map: this.map,
          alphaTest: 0.4,
          side: T.DoubleSide,
        });
        depth.onBeforeCompile = bend;
        depth.customProgramCacheKey = material.customProgramCacheKey;
        mesh.customDepthMaterial = depth;
      }
      this.near.push(mesh);
      this.root.add(mesh);
    });
    this.picture = new T.WebGLRenderTarget(3 * 256, 512, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      magFilter: T.LinearFilter,
    });
    const card = new T.PlaneGeometry(1, 1);
    card.translate(0, 0.5, 0);
    const paint = new T.MeshLambertMaterial({
      map: this.picture.texture,
      alphaTest: 0.36,
      side: T.DoubleSide,
      alphaToCoverage: quality > 0,
    });
    paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.uniforms.gcReach = { value: this.close };
      shader.uniforms.gcLimit = { value: this.reach[0] };
      // Scale, column and height come in the matrix; the card turns to face
      // the car. Beyond the streets the ground is drawn lower.
      shader.vertexShader =
        eye +
        "uniform float gcReach,gcLimit;\n" +
        shader.vertexShader
          .replace(
            "#include <uv_vertex>",
            `#include <uv_vertex>
            float gcKind=instanceMatrix[0].y;
            float gcSide=instanceMatrix[0].z;
            vMapUv=vec2((gcKind+.5+(uv.x-.5)*gcSide)/3.,uv.y);`,
          )
          .replace(
            "#include <beginnormal_vertex>",
            "vec3 objectNormal=vec3(0.);",
          )
          .replace(
            "#include <defaultnormal_vertex>",
            `vec2 gcTo=normalize(gcEye.xz-instanceMatrix[3].xz);
            vec2 gcOver=vec2(-gcTo.y,gcTo.x);
            vec3 gcFace=normalize(vec3(gcTo.x*.6+gcOver.x*position.x*1.1,.35+.5*position.y,gcTo.y*.6+gcOver.y*position.x*1.1));
            vec3 transformedNormal=normalMatrix*gcFace;`,
          )
          .replace(
            "#include <project_vertex>",
            `float gcAway=distance(gcEye.xz,instanceMatrix[3].xz);
            float gcShow=step(gcReach,gcAway)*(1.-smoothstep(.88*gcLimit,gcLimit,gcAway));
            float gcTall=instanceMatrix[1].y*gcShow;
            vec3 gcPlace=instanceMatrix[3].xyz;
            gcPlace.y-=9.*smoothstep(.77*gcFar.x,gcFar.x,gcAway);
            gcPlace.xz+=gcOver*position.x*gcTall*.75;
            gcPlace.y+=(position.y*1.0667-.0333)*gcTall;
            vec4 mvPosition=modelViewMatrix*vec4(gcPlace,1.);
            gl_Position=projectionMatrix*mvPosition;`,
          )
          .replace(
            "#include <worldpos_vertex>",
            "vec4 worldPosition=modelMatrix*vec4(gcPlace,1.);",
          );
      soft(shader);
      air(shader);
    };
    this.far = new T.InstancedMesh(card, paint, 26000);
    this.far.setColorAt(0, new T.Color());
    this.far.count = 0;
    this.far.name = "Arboleda lejana";
    this.far.frustumCulled = false;
    this.root.add(this.far);
  }
  // Metres at which the streets give way to the coarse island.
  set streets(value: number) {
    this.uniforms.gcFar.value.x = value;
  }
  // Paint the three trees once on their cards, without any light.
  private paint(renderer: T.WebGLRenderer) {
    this.painted = true;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-0.375, 0.375, 1.0333, -0.0333, -2, 2),
      material = new T.MeshBasicMaterial({
        map: this.map,
        vertexColors: true,
        alphaTest: 0.4,
        side: T.DoubleSide,
      });
    const target = renderer.getRenderTarget(),
      clear = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha(),
      auto = renderer.autoClear,
      tone = renderer.toneMapping;
    renderer.toneMapping = T.NoToneMapping;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.picture);
    renderer.setClearColor(0x3a4424, 0);
    renderer.clear();
    for (let k = 0; k < 3; k++) {
      const mesh = new T.Mesh(this.near[k].geometry, material);
      scene.add(mesh);
      this.picture.viewport.set(k * 256, 0, 256, 512);
      this.picture.scissor.set(k * 256, 0, 256, 512);
      this.picture.scissorTest = true;
      renderer.setRenderTarget(this.picture);
      renderer.render(scene, camera);
      scene.remove(mesh);
    }
    this.picture.scissorTest = false;
    this.picture.viewport.set(0, 0, 768, 512);
    renderer.setRenderTarget(target);
    renderer.setClearColor(clear, alpha);
    renderer.autoClear = auto;
    renderer.toneMapping = tone;
    material.dispose();
  }
  // Read what covers the ground and which buildings stand on it.
  async prepare(p: Point) {
    const reach = this.reach[0] + patch;
    await Promise.all([
      this.cover.prepare(p, reach),
      this.built.prepare(this.net, p, reach, this.tile),
    ]);
  }
  private plants(layer: Layer, cx: number, cz: number) {
    const key = layer + cx + "_" + cz;
    let list = this.patches.get(key);
    if (!list) {
      const { covers } = this.built,
        paved =
          layer === "trees"
            ? undefined
            : this.streetsAt((cx + 0.5) * patch, (cz + 0.5) * patch);
      list = plantsIn(
        this.net,
        this.cover,
        cx,
        cz,
        layer,
        paved ? (x, z, m) => paved(x, z) || covers(x, z, m) : covers,
      );
      for (const o of list) o.y += this.drop(o.x, o.z);
      this.patches.set(key, list);
    }
    return list;
  }
  private missing(p: Point) {
    const res: [Layer, number, number][] = [];
    layers.forEach((layer, k) => {
      const reach = this.reach[k];
      if (!reach) return;
      for (
        let i = Math.floor((p.x - reach) / patch);
        i <= (p.x + reach) / patch;
        i++
      )
        for (
          let j = Math.floor((p.z - reach) / patch);
          j <= (p.z + reach) / patch;
          j++
        )
          if (
            !this.patches.has(layer + i + "_" + j) &&
            // The low plants wait for the pavements.
            (!k || this.streetsAt((i + 0.5) * patch, (j + 0.5) * patch))
          )
            res.push([layer, i, j]);
    });
    return res;
  }
  // The plants of a patch wait for the streets and their heights.
  forget(x0: number, z0: number, size: number) {
    for (const layer of layers)
      for (let x = x0; x < x0 + size; x += patch)
        for (let z = z0; z < z0 + size; z += patch)
          this.patches.delete(
            layer + Math.floor(x / patch) + "_" + Math.floor(z / patch),
          );
    this.at = undefined;
  }
  update(p: Point, renderer: T.WebGLRenderer, wind: T.Vector3) {
    if (!this.painted) this.paint(renderer);
    const { gcEye, gcWind } = this.uniforms;
    gcEye.value.set(
      p.x - this.root.position.x,
      0,
      p.z - this.root.position.z,
      0,
    );
    gcWind.value.copy(wind);
    const moved = (o?: Point) =>
      o ? Math.hypot(o.x - p.x, o.z - p.z) : Infinity;
    if (moved(this.at) < 11 && !this.queue.length) return;
    if (!this.pending && moved(this.at) >= 11) {
      const first = !this.at;
      this.at = { x: p.x, z: p.z };
      this.pending = true;
      void this.prepare(p)
        .then(() => {
          if (this.closed) return;
          this.queue = this.missing(p);
          if (first) this.work(Infinity);
          if (!this.queue.length) this.fill(p, first);
        })
        .catch((error) => console.warn("Vegetación", error))
        .finally(() => (this.pending = false));
    }
    if (this.queue.length) {
      this.work(1.2);
      if (!this.queue.length) this.fill(p, false);
    }
  }
  private work(ms: number) {
    const start = performance.now();
    while (this.queue.length && performance.now() - start < ms)
      this.plants(...this.queue.shift()!);
  }
  private fill(p: Point, all: boolean) {
    const origin = this.root.position,
      tint = new T.Color();
    if (all || Math.hypot(origin.x - p.x, origin.z - p.z) > 400) {
      origin.set(Math.round(p.x), 0, Math.round(p.z));
      this.atFar = undefined;
      this.uniforms.gcEye.value.set(p.x - origin.x, 0, p.z - origin.z, 0);
    }
    const distant =
      !this.atFar || Math.hypot(this.atFar.x - p.x, this.atFar.z - p.z) > 40;
    const count = this.near.map(() => 0);
    let far = 0;
    this.trunks = [];
    const place = (o: Plant, mesh: T.InstancedMesh, n: number) => {
      const c = Math.cos(o.yaw) * o.size,
        s = Math.sin(o.yaw) * o.size,
        wide = isTree(o.kind) ? 0.86 + 0.3 * o.tone : 1,
        m = mesh.instanceMatrix.array,
        k = 16 * n;
      m[k] = c * wide;
      m[k + 1] = 0;
      m[k + 2] = -s * wide;
      m[k + 4] = 0;
      m[k + 5] = o.size;
      m[k + 6] = 0;
      m[k + 8] = s * wide;
      m[k + 9] = 0;
      m[k + 10] = c * wide;
      m[k + 12] = o.x - origin.x;
      m[k + 13] = o.y - 0.05;
      m[k + 14] = o.z - origin.z;
      m[k + 15] = 1;
      mesh.setColorAt(n, colour(o, tint));
    };
    for (const [key, list] of this.patches) {
      if (!list.length) continue;
      const first = list[0],
        tree = isTree(first.kind),
        reach = tree ? this.close : this.reach[first.kind === 7 ? 2 : 1],
        away = Math.hypot(first.x - p.x, first.z - p.z);
      if (away > (tree ? this.reach[0] : reach) + 340) {
        this.patches.delete(key);
        continue;
      }
      for (const o of list) {
        const d = Math.hypot(o.x - p.x, o.z - p.z);
        if (d < reach + 14 && count[o.kind] < room[o.kind]) {
          place(o, this.near[o.kind], count[o.kind]++);
          if (tree && d < 60)
            this.trunks.push({ x: o.x, z: o.z, radius: 0.022 * o.size });
        }
        if (tree && distant && d > reach - 60 && far < 26000) {
          const m = this.far.instanceMatrix.array,
            k = 16 * far;
          m[k] = 1;
          m[k + 1] = o.kind;
          m[k + 2] = o.yaw > Math.PI ? 1 : -1;
          m[k + 5] = o.size;
          m[k + 12] = o.x - origin.x;
          m[k + 13] = o.y - 0.05;
          m[k + 14] = o.z - origin.z;
          m[k + 15] = 1;
          this.far.setColorAt(far++, colour(o, tint));
        }
      }
    }
    const done = (mesh: T.InstancedMesh, n: number) => {
      mesh.count = n;
      mesh.visible = n > 0;
      for (const [a, size] of [
        [mesh.instanceMatrix, 16],
        [mesh.instanceColor!, 3],
      ] as const) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * size);
        a.needsUpdate = true;
      }
    };
    this.near.forEach((mesh, k) => done(mesh, count[k]));
    if (distant) {
      this.atFar = { x: p.x, z: p.z };
      done(this.far, far);
    }
  }
  dispose() {
    this.closed = true;
    for (const mesh of [...this.near, this.far]) {
      mesh.geometry.dispose();
      (mesh.material as T.Material).dispose();
      mesh.customDepthMaterial?.dispose();
      mesh.dispose();
    }
    this.picture.dispose();
    this.map.dispose();
  }
}
// Olive and greyish greens of a dry island. Straw for the grass.
const greens: readonly (readonly [number, number, number])[] = [
  [0.5, 0.56, 0.44],
  [0.62, 0.66, 0.5],
  [0.56, 0.58, 0.46],
  [0.62, 0.68, 0.6],
  [0.66, 0.64, 0.56],
  [0.66, 0.62, 0.46],
  [0.7, 0.72, 0.7],
  [0.62, 0.6, 0.52],
];
function colour(o: Plant, c: T.Color) {
  const f = 0.72 + 0.5 * o.tone,
    dry = (o.size * 7.31 + o.yaw) % 1,
    [r, g, b] = greens[o.kind];
  return c.setRGB(
    f * r * (0.94 + 0.2 * dry),
    f * g,
    f * b * (1.04 - 0.12 * dry),
  );
}

// Outlines of the buildings, by squares of 40 m.
class Blocks {
  private cells = new Map<number, number[][]>();
  private done = new Map<string, Promise<void>>();
  prepare(
    net: Network,
    p: Point,
    reach: number,
    tile: (k: string) => Promise<number[][]> | undefined,
  ) {
    const jobs: Promise<void>[] = [];
    for (
      let i = Math.floor((p.x - reach) / 1000);
      i <= (p.x + reach) / 1000;
      i++
    )
      for (
        let j = Math.floor((p.z - reach) / 1000);
        j <= (p.z + reach) / 1000;
        j++
      ) {
        const key = i + "_" + j;
        let job = this.done.get(key);
        if (!job) {
          job = Promise.all([tile(key), net.blocks?.load(key)]).then(
            ([rows]) => {
              for (const row of rows ?? []) this.add(row);
              const additions = net.palmas?.city.additions;
              if (!additions) return;
              for (
                let a = Math.floor((i * 1000) / 160);
                a * 160 < (i + 1) * 1000;
                a++
              )
                for (
                  let d = Math.floor((j * 1000) / 160);
                  d * 160 < (j + 1) * 1000;
                  d++
                )
                  for (const row of additions[a * 512 + d] ?? [])
                    if (
                      Math.floor(row[1] / 10000) === i &&
                      Math.floor(row[2] / 10000) === j
                    )
                      this.add(row);
            },
          );
          job.catch(() => this.done.delete(key));
          this.done.set(key, job);
        }
        jobs.push(job);
      }
    return Promise.all(jobs);
  }
  private add(row: number[]) {
    let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 1; k < row.length; k += 2) {
      a = Math.min(a, row[k]);
      b = Math.min(b, row[k + 1]);
      c = Math.max(c, row[k]);
      d = Math.max(d, row[k + 1]);
    }
    for (let i = Math.floor((a - 30) / 400); i <= (c + 30) / 400; i++)
      for (let j = Math.floor((b - 30) / 400); j <= (d + 30) / 400; j++) {
        const list = this.cells.get(i * 4096 + j);
        if (list) list.push(row);
        else this.cells.set(i * 4096 + j, [row]);
      }
  }
  covers = (x: number, z: number, margin: number) => {
    const u = 10 * x,
      v = 10 * z,
      m = (10 * margin) ** 2;
    for (const row of this.cells.get(
      Math.floor(u / 400) * 4096 + Math.floor(v / 400),
    ) ?? []) {
      let inside = false;
      for (let k = 1, l = row.length - 2; k < row.length; l = k, k += 2) {
        const ax = row[l],
          az = row[l + 1],
          bx = row[k],
          bz = row[k + 1];
        if (az > v !== bz > v && u < ((bx - ax) * (v - az)) / (bz - az) + ax)
          inside = !inside;
        const dx = bx - ax,
          dz = bz - az,
          t = Math.max(
            0,
            Math.min(
              1,
              ((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz || 1),
            ),
          );
        if ((u - ax - t * dx) ** 2 + (v - az - t * dz) ** 2 < m) return true;
      }
      if (inside) return true;
    }
    return false;
  };
}
