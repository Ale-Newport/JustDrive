import * as T from "three";
import { indexRigid } from "./pack-panels.ts";
import { outfit } from "./pedestrian.ts";

// People beyond the first metres. One draw call for all of them, with the
// clothes, build and step of each person.
const skin = 0,
  hair = 1,
  shirt = 2,
  jeans = 3,
  shoe = 4;
type Part = { limb: number; slot: number };
class Figure {
  xyz: number[] = [];
  normal: number[] = [];
  part: number[] = [];
  // Rings of [y, half width, half depth, centre x, centre z].
  tube(rings: number[][], sides: number, { limb, slot }: Part) {
    const at = (r: number[], k: number) => {
      const a = (2 * Math.PI * k) / sides;
      return [r[3] + Math.cos(a) * r[1], r[0], r[4] + Math.sin(a) * r[2]];
    };
    const out = (k: number) => {
      const a = (2 * Math.PI * k) / sides;
      return [Math.cos(a), 0, Math.sin(a)];
    };
    const put = (p: number[], n: number[]) => {
      this.xyz.push(...p);
      this.normal.push(...n);
      this.part.push(limb, slot);
    };
    for (let j = 1; j < rings.length; j++)
      for (let k = 0; k < sides; k++) {
        const a = at(rings[j - 1], k),
          b = at(rings[j - 1], k + 1),
          c = at(rings[j], k + 1),
          d = at(rings[j], k);
        const n = out(k),
          m = out(k + 1);
        for (const [p, q] of [
          [a, n],
          [d, n],
          [b, m],
          [b, m],
          [d, n],
          [c, m],
        ])
          put(p, q);
      }
    for (const [ring, up] of [
      [rings[0], -1],
      [rings[rings.length - 1], 1],
    ] as [number[], number][])
      for (let k = 1; k < sides - 1; k++)
        for (const v of up > 0 ? [0, k + 1, k] : [0, k, k + 1])
          put(at(ring, v), [0, up, 0]);
  }
  ball(
    [x, y, z]: number[],
    [w, h, l]: number[],
    detail: number,
    { limb, slot }: Part,
  ) {
    const g = new T.IcosahedronGeometry(1, detail),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const n = [p.getX(i), p.getY(i), p.getZ(i)];
      this.xyz.push(x + n[0] * w, y + n[1] * h, z + n[2] * l);
      const q = [n[0] / w, n[1] / h, n[2] / l],
        d = Math.hypot(...q);
      this.normal.push(...q.map((v) => v / d));
      this.part.push(limb, slot);
    }
    g.dispose();
  }
}
// The same measures as the detailed figure. Forward is -Z.
function figure() {
  const f = new Figure();
  f.tube(
    [
      [0.8, 0.15, 0.112, 0, 0.01],
      [0.88, 0.172, 0.128, 0, 0.008],
      [0.96, 0.165, 0.126, 0, 0.004],
    ],
    8,
    { limb: 0, slot: jeans },
  );
  f.tube(
    [
      [0.82, 0.19, 0.147, 0, 0.006],
      [0.95, 0.174, 0.138, 0, -0.004],
      [1.16, 0.199, 0.145, 0, -0.03],
      [1.28, 0.213, 0.118, 0, -0.04],
      [1.345, 0.17, 0.09, 0, -0.043],
      [1.37, 0.085, 0.07, 0, -0.044],
    ],
    10,
    { limb: 0, slot: shirt },
  );
  f.tube(
    [
      [1.34, 0.062, 0.062, 0, -0.05],
      [1.45, 0.056, 0.058, 0, -0.056],
    ],
    6,
    { limb: 0, slot: skin },
  );
  f.ball([0, 1.526, -0.063], [0.096, 0.131, 0.117], 1, { limb: 0, slot: skin });
  f.ball([0, 1.6, -0.042], [0.105, 0.086, 0.124], 1, { limb: 0, slot: hair });
  f.ball([0, 1.545, 0.003], [0.095, 0.11, 0.068], 1, { limb: 0, slot: hair });
  for (const s of [-1, 1]) {
    f.tube(
      [
        [0.09, 0.052, 0.056, s * 0.1, 0.02],
        [0.3, 0.06, 0.066, s * 0.1, 0.012],
        [0.47, 0.068, 0.077, s * 0.1, 0],
        [0.7, 0.084, 0.106, s * 0.098, 0.004],
        [0.87, 0.088, 0.11, s * 0.092, 0.006],
      ],
      6,
      { limb: s, slot: jeans },
    );
    f.ball([s * 0.1, 0.052, -0.035], [0.058, 0.05, 0.135], 0, {
      limb: s,
      slot: shoe,
    });
    f.tube(
      [
        [1.12, 0.05, 0.054, s * 0.222, -0.03],
        [1.33, 0.066, 0.066, s * 0.207, -0.042],
      ],
      6,
      { limb: 2 * s, slot: shirt },
    );
    f.tube(
      [
        [0.79, 0.03, 0.036, s * 0.226, -0.075],
        [0.98, 0.036, 0.038, s * 0.226, -0.032],
        [1.13, 0.044, 0.046, s * 0.222, -0.03],
      ],
      5,
      { limb: 2 * s, slot: skin },
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(f.xyz, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(f.normal, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(f.part, 2));
  indexRigid(g);
  return g;
}

// Swing of legs and arms about the hip and the shoulder. The knee of the
// leg that travels forwards bends.
const swing = `
  float limbs=abs(part.x);
  if(limbs>.5){
    float s=sign(part.x);
    float beat=gait.x*6.2831853+(s>0.?3.1415927:0.);
    bool arm=limbs>1.5;
    float top=arm?1.31:.87;
    float turn=gait.y*(arm?-.34:.43)*sin(beat);
    float bend=arm?gait.y*.22+.06:-gait.y*.82*max(0.,cos(beat));
    float knee=arm?1.05:.47;
    if(transformed.y<knee){
      float c=cos(bend),d=sin(bend);
      vec2 v=vec2(transformed.y-knee,transformed.z);
      transformed.y=knee+v.x*c-v.y*d;
      transformed.z=v.x*d+v.y*c;
    }
    float c=cos(turn),d=sin(turn);
    vec2 v=vec2(transformed.y-top,transformed.z);
    transformed.y=top+v.x*c-v.y*d;
    transformed.z=v.x*d+v.y*c;
  }
`;
const capacity = 260;

const cycle = 1.28;
export class Crowd {
  readonly mesh: T.InstancedMesh;
  private readonly values: Record<string, T.InstancedBufferAttribute>;
  private readonly o = new T.Object3D();
  private readonly c = new T.Color();
  constructor() {
    const g = figure();
    const put = (size: number) => {
      const a = new T.InstancedBufferAttribute(
        new Float32Array(capacity * size),
        size,
      );
      a.setUsage(T.DynamicDrawUsage);
      return a;
    };
    this.values = {
      skinTone: put(3),
      hairTone: put(3),
      shirtTone: put(3),
      jeansTone: put(3),
      gait: put(3),
    };
    for (const [name, a] of Object.entries(this.values))
      g.setAttribute(name, a);
    const material = new T.MeshLambertMaterial();
    material.name = "crowd";
    material.customProgramCacheKey = () => "crowd";
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        `attribute vec2 part; attribute vec3 gait; attribute vec3 skinTone;
         attribute vec3 hairTone; attribute vec3 shirtTone; attribute vec3 jeansTone;
         varying vec3 clothes;\n` +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           clothes=part.y<.5?skinTone:part.y<1.5?hairTone:part.y<2.5?shirtTone:part.y<3.5?(gait.z>.5&&position.y<.5?skinTone:jeansTone):vec3(.03);
           ${swing}`,
        );
      shader.fragmentShader =
        "varying vec3 clothes;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb*=clothes;",
        );
    };
    this.mesh = new T.InstancedMesh(g, material, capacity);
    this.mesh.name = "Peatones lejanos";
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.count = 0;
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    depth.customProgramCacheKey = () => "crowd-depth";
    depth.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "attribute vec2 part; attribute vec3 gait;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n" + swing,
        );
    };
    this.mesh.customDepthMaterial = depth;
  }
  begin() {
    this.mesh.count = 0;
  }
  add(
    p: { x: number; z: number; yaw: number },
    y: number,
    style: number,
    pace: number,
    distance: number,
    size = 1,
  ) {
    const n = this.mesh.count;
    if (n === capacity) return;
    const look = outfit(style, size < 1),
      { o, c, values } = this;
    o.position.set(p.x, y, p.z);
    o.rotation.set(0, -p.yaw - Math.PI / 2, 0);
    o.scale.set(look[4] * size, look[5] * size, size);
    o.updateMatrix();
    this.mesh.setMatrixAt(n, o.matrix);
    for (const [k, name] of [
      "skinTone",
      "hairTone",
      "shirtTone",
      "jeansTone",
    ].entries()) {
      c.setHex(look[k]);
      values[name].setXYZ(n, c.r, c.g, c.b);
    }
    values.gait.setXYZ(n, (distance / cycle / size) % 1, pace, look[7]);
    this.mesh.count++;
  }
  end() {
    this.mesh.visible = this.mesh.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const a of Object.values(this.values)) a.needsUpdate = true;
  }
}
