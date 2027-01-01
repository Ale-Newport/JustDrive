import type { SoleShade } from "./sole-shade.ts";
import { streetGait, legLength, type Support } from "./street-gait.ts";
import { shoppingBag } from "./shopping-bag.ts";
import { Trousers } from "./trousers.ts";
import { stepGait } from "../../core/palm-steps.ts";
import * as T from "three";
import type { Pose } from "../../core/network.ts";
import type { Walker } from "../../core/crossing.ts";

// Skin, hair, shirt, trousers, build, height, accessory and bare legs.
// Keep style with the simulated walker when the render pool is reordered.
const wardrobe = [
  [0xb47854, 0x34251e, 0xaf4926, 0x293848, 1, 1, 0],
  [0xd39872, 0x34251e, 0x2a7082, 0x293848, 0.95, 1.04, 1],
  [0x89553a, 0x251d1a, 0xdfa33c, 0x303239, 1.03, 0.96, 2],
  [0xcb8a61, 0x39302c, 0xe0d4c2, 0x2c363e, 0.96, 0.96, 3],
  [0xe3aa86, 0x785038, 0x4f5973, 0x9c8b73, 0.98, 1.04, 0],
  [0xd89e7a, 0x393333, 0x846176, 0x303e55, 0.92, 0.89, 1],
  [0xaf7650, 0x292325, 0x3c453d, 0x4a5861, 0.97, 0.99, 3],
  [0xd19872, 0x9c968a, 0x973b40, 0x34363e, 1.06, 1.03, 0],
  [0x9a6141, 0x292327, 0xd3dadf, 0x2f343d, 1.04, 1, 2],
  [0xd99c75, 0x583a26, 0x426b78, 0x57432e, 1.05, 1.05, 0],
  [0xeaaf88, 0x482e24, 0xbe6951, 0x333e50, 0.95, 0.94, 1],
  [0xbd815c, 0x48322a, 0x233d61, 0x7f8581, 1, 1.03, 3],
  [0xd3a483, 0x706860, 0x4b6055, 0xa49981, 1.03, 0.98, 2],
  [0xce8d68, 0x46342d, 0x863934, 0x374850, 0.97, 1.01, 1],
  [0x956346, 0x27201f, 0xcac0a6, 0x2c3643, 1, 0.97, 0],
];

// People outside the first list combine tones, clothes and build. The same
// number always gives the same person.
const tones = [
    0xe8b796, 0xd9a17c, 0xc98d66, 0xb87c56, 0xa36a45, 0x8a573a, 0x6d432d,
    0xe0ab88,
  ],
  hairs = [
    0x2a211d, 0x3a2a21, 0x523825, 0x6e4a2c, 0x8d6a42, 0x9b948b, 0xc4bdb2,
    0x1e1a19,
  ],
  shirts = [
    0xe9e4d8, 0x2b3442, 0x9c3a34, 0x3f6f8c, 0x6f8b5b, 0xd8a13c, 0x7b5a86,
    0x20252b, 0xb9c7cf, 0xc4684a, 0x4a5a3c, 0xe2c5b4, 0x2f5b57, 0x8b8f94,
    0x5b3a30, 0xd9d2a8, 0x33508a, 0xa94f68,
  ],
  trousers = [
    0x283447, 0x1f2226, 0x4c5866, 0x8d8268, 0x3b3f35, 0x5a4636, 0x6c7680,
    0xa89f8a, 0x32486a,
  ];
export const childSize = 0.68;
const grey = new Set([0x9c968a, 0x706860, 0x9b948b, 0xc4bdb2]);
const outfits = new Map<number, number[]>();
export function outfit(style: number, child = false): number[] {
  if (child) {
    // Nobody has grey hair at that age.
    const res = [...outfit(style)];
    if (grey.has(res[1])) res[1] = hairs[style % 5];
    return res;
  }
  if (style < wardrobe.length) return [...wardrobe[style], 0];
  let res = outfits.get(style);
  if (!res) {
    let n = Math.imul(style + 11, 2654435761) >>> 0;
    const draw = () => {
      n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0;
      n = (n ^ (n >>> 13)) >>> 0;
      return n / 4294967296;
    };
    const pick = (list: number[]) => list[Math.floor(draw() * list.length)];
    res = [
      pick(tones),
      pick(hairs),
      pick(shirts),
      pick(trousers),
      0.92 + 0.15 * draw(),
      0.92 + 0.14 * draw(),
      [0, 0, 1, 1, 2, 3, 4, 4][Math.floor(draw() * 8)],
      // It is warm all the year round.
      draw() < 0.34 ? 1 : 0,
    ];
    outfits.set(style, res);
  }
  return res;
}

// Shape each ring from the bottom hem to the ribbed collar. The front
// sits further forward at the chest. Vertex light gives the folds depth.
function garment() {
  const rings = [
    // y, half width, depth, centre z, shading, fold amplitude
    [-0.031, 0.163, 0.126, 0.008, 0.52, 0.003],
    [-0.027, 0.192, 0.15, 0.006, 0.78, 0.004],
    [-0.019, 0.194, 0.151, 0.006, 1, 0.005],
    [-0.009, 0.193, 0.151, 0.005, 0.93, 0.005],
    [0.038, 0.184, 0.146, 0.002, 1, 0.009],
    [0.098, 0.174, 0.139, -0.004, 0.86, 0.009],
    [0.124, 0.179, 0.139, -0.006, 0.98, 0.009],
    [0.149, 0.174, 0.131, -0.009, 0.91, 0.008],
    [0.204, 0.177, 0.135, -0.016, 1, 0.006],
    [0.315, 0.199, 0.145, -0.03, 1, 0.002],
    [0.393, 0.215, 0.132, -0.037, 0.98, 0.002],
    [0.451, 0.215, 0.109, -0.041, 0.96, 0.002],
    [0.481, 0.185, 0.092, -0.041, 1, 0.001],
    [0.501, 0.103, 0.08, -0.044, 0.85, 0],
    [0.511, 0.097, 0.079, -0.044, 0.65, 0],
    [0.518, 0.086, 0.074, -0.044, 0.8, 0],
    [0.514, 0.058, 0.061, -0.044, 0.43, 0],
  ];
  const xyz: number[] = [],
    colour: number[] = [],
    indices: number[] = [];
  const sides = 32;
  for (const [
    j,
    [height, width, depth, centre, light, fold],
  ] of rings.entries()) {
    for (let i = 0; i < sides; i++) {
      const a = (2 * Math.PI * i) / sides;
      const crease =
        fold *
        (Math.sin(7 * a + 4 * height) + 0.51 * Math.sin(12 * a - 7 * height));
      const y = height + fold * Math.sin(3 * a + 9 * height);
      xyz.push(
        Math.cos(a) * (width + crease),
        y,
        centre + Math.sin(a) * (depth + crease),
      );
      const shade = light * (1 + crease * 5);
      colour.push(shade, shade, shade);
      if (!j) continue;
      const l = (j - 1) * sides + i,
        r = (j - 1) * sides + ((i + 1) % sides);
      indices.push(l, l + sides, r, r, l + sides, r + sides);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
}

// Local forward is -Z. The stance foot travels
// backwards at ground speed while the other clears the road. Solve the knee
// between hip and ankle, then counter-rotate the shoulders and upper arms.
export class Pedestrian {
  mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 10),
    new T.MeshLambertMaterial(),
    72,
  );
  private torso = garment();
  private bag?: ReturnType<typeof shoppingBag>;
  private trousers?: Trousers;
  private part = new T.Object3D();
  private color = new T.Color();
  private count = 0;
  constructor(private index: number) {
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.torso.castShadow = this.torso.receiveShadow = true;
    this.torso.visible = false;
    this.mesh.add(this.torso);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.2);
  }
  private draw(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    rot = 0,
    turn = 0,
  ) {
    const p = this.part;
    p.position.set(x, y, z);
    p.rotation.set(rot, turn, 0, "YXZ");
    p.scale.set(w, h, l);
    p.updateMatrix();
    this.mesh.setMatrixAt(this.count, p.matrix);
    this.mesh.setColorAt(this.count++, this.color.setHex(c));
  }
  private bone(
    c: number,
    x: number,
    y: number,
    z: number,
    Y: number,
    Z: number,
    r: number,
  ) {
    this.draw(
      c,
      x,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      Math.hypot(Y - y, Z - z) / 2 + r * 0.6,
      r,
      Math.atan2(Z - z, Y - y),
    );
  }
  // Arms and legs are instanced. The garment also needs an ordinary,
  // single-sided depth pass in the headlight shadow map. Submit both
  // below the world during camera preparation. Zero instances link the
  // programs but skip creation of the render and shadow pipelines.
  private warming = false;
  prepare(on: boolean) {
    this.mesh.frustumCulled = this.torso.frustumCulled = !on;
    if (!on && this.warming) this.standby();
  }
  standby() {
    const prepare = !this.mesh.frustumCulled;
    this.warming = prepare;
    this.mesh.count = prepare ? 1 : 0;
    if (prepare) {
      this.mesh.position.set(0, -1500, 0);
      if (!this.mesh.instanceColor) this.mesh.setColorAt(0, this.color);
    }
    this.mesh.visible = prepare;
    this.torso.visible = prepare;
    if (this.trousers) this.trousers.mesh.visible = false;
    if (this.bag) this.bag.visible = false;
    this.torso.geometry.setDrawRange(0, prepare ? 3 : Infinity);
  }
  move(
    p: Pose | Walker,
    y: number,
    t: number,
    stepHeight = 0,
    detail = true,
    ground?: Support,
    shadows?: SoleShade,
    fade = 1,
  ) {
    this.mesh.visible = true;
    if (this.warming) {
      this.warming = false;
      this.torso.geometry.setDrawRange(0, Infinity);
    }
    this.mesh.position.set(p.x, y, p.z);
    if (this.bag) this.bag.visible = false;
    this.mesh.rotation.y = -p.yaw - Math.PI / 2;
    this.count = 0;
    const steps = "steps" in p ? p.steps : undefined;
    const stride = "stride" in p ? p.stride : undefined;
    const style =
      "route" in p && p.route === "palmeras"
        ? 0
        : (("style" in p ? p.style : undefined) ?? this.index % 3);
    const [skin, hair, shirt, jeans, width, height, accessory, bare] = outfit(
      style,
      "child" in p && !!p.child,
    );
    const size = "child" in p && p.child ? childSize : 1;
    this.mesh.scale.set(
      width * size,
      (steps || stride ? 1 : height) * size,
      size,
    );
    const walking = !("walking" in p) || p.walking;
    // How much of the step is left when somebody stops in the street, and
    // what the hands do in the meantime.
    const pace = ("pace" in p ? p.pace : undefined) ?? 1,
      action = "action" in p ? p.action : undefined,
      phone = action === "phone" ? 1 - pace : 0,
      chat = action === "chat" ? 1 - pace : 0;
    const distance =
      Math.max(
        0,
        "distanceWalked" in p && p.distanceWalked !== undefined
          ? p.distanceWalked
          : t * 1.31,
      ) / size;
    const street =
      steps || stride
        ? undefined
        : streetGait(
            distance,
            walking,
            width,
            height,
            ground,
            "leg" in p ? p.leg : undefined,
          );
    if (shadows && ground && street && size === 1 && !street.turn) {
      shadows.add(p, y, street.left, width, height, ground, fade);
      shadows.add(p, y, street.right, width, height, ground, fade);
    }
    if (street) street.swing *= pace;
    if (street) this.mesh.rotation.y -= street.turn;
    const cycles = stride
      ? stride.cycle
      : steps
        ? stepGait(steps.fraction, steps.up, -1).phase
        : street!.cycles;
    const phase = cycles % 1;
    const hip =
      street?.hip ??
      (stride
        ? 0.894 -
          0.058 * Math.min(1, Math.abs(stride.left.h - stride.right.h) * 3.2)
        : 0.846) +
        (walking ? -0.023 * pace * Math.cos(4 * Math.PI * phase) : 0);
    this.draw(jeans, 0, hip, 0.01, 0.171, 0.141, 0.125);
    this.torso.visible = true;
    this.torso.position.y = hip;
    const response =
      ("leg" in p ? p.leg?.gaze : undefined) ??
      ("gaze" in p ? p.gaze : undefined) ??
      (phone + chat > 0.05
        ? chat * (style % 2 ? 0.7 : -0.7) + 0.12 * phone
        : undefined);
    // Turn the shoulders slightly into the look, keeping the hips and
    // both shoes fixed. The forearms follow the rotating shoulder line.
    const attention = (response ?? 0) * 0.19;
    // Simulated pedestrians can hurry away from a late launch. Rotate
    // around the hips and keep the gaze level. Reused rigs must return
    // to the ordinary walking pose even if the previous actor ran.
    const hurry = walking && "hurry" in p ? (p.hurry ?? 0) : 0;
    const lean = 0.17 * hurry;
    const pitchSin = hurry ? Math.sin(lean) : 0;
    const pitchCos = hurry ? Math.cos(lean) : 1;
    this.torso.rotation.x = -lean;
    this.torso.rotation.y =
      attention +
      (walking
        ? 0.066 *
          (street
            ? -street.swing * Math.sin(2 * Math.PI * phase)
            : Math.cos(2 * Math.PI * phase))
        : 0);
    this.torso.material.color.setHex(shirt);
    if (detail && !this.trousers) {
      this.trousers = new Trousers();
      this.torso.add(this.trousers.mesh);
    }
    if (this.trousers) {
      const cloth = this.trousers.mesh;
      cloth.visible = detail;
      if (detail) this.trousers.dress(jeans, bare ? skin : undefined);
      // The torso carries the hip position but twists independently.
      if (hurry) cloth.quaternion.copy(this.torso.quaternion).invert();
      else cloth.rotation.set(0, -this.torso.rotation.y, 0);
    }
    // Head ornaments and facial details share the same local gaze.
    const gaze =
      response !== undefined
        ? response + 0.066 * Math.sin(t * 2.16 + style * 1.67)
        : (walking ? 0.066 : 0.55) *
          Math.sin(t * (walking ? 2.16 : 3.18) + style * 1.67);
    const c = Math.cos(gaze),
      d = Math.sin(gaze);
    const neckHeight = 0.536 * pitchCos - 0.052 * pitchSin;
    const neckZ = -0.052 * pitchCos - 0.536 * pitchSin;
    const head = (
      color: number,
      x: number,
      h: number,
      z: number,
      w: number,
      r: number,
      l: number,
      rot = 0,
    ) => {
      this.draw(
        color,
        x * c + z * d,
        hip + h + (neckHeight - 0.536),
        -0.063 + z * c - x * d + (neckZ + 0.052),
        w,
        r,
        l,
        rot,
        gaze,
      );
    };
    this.draw(skin, 0, hip + neckHeight, neckZ, 0.065, 0.114, 0.066, -lean);
    // A continuous surface from cheek to chin avoids a shadow seam.
    // Vary the profile independently of colour and headwear.
    const jaw = ((style >>> 2) % 7) / 6,
      cheek = 0.092 + ((style >>> 5) % 6) * 0.0016;
    const fringe = ((style >>> 3) % 5) * 0.004;
    head(skin, 0, 0.68, 0, cheek, 0.127 + 0.011 * jaw, 0.119);
    head(
      hair,
      0,
      0.758 + fringe,
      0.019 + fringe * 0.4,
      cheek + 0.006,
      0.065 + fringe * 0.55,
      0.123,
      -0.18,
    );
    head(hair, 0, 0.699, 0.066, cheek - 0.003, 0.111, 0.066);
    if (accessory === 4) {
      // Long hair over the shoulders.
      head(hair, 0, 0.66, 0.083, 0.102, 0.14, 0.058);
      head(hair, 0, 0.545, 0.108, 0.094, 0.125, 0.045, -0.1);
    } else if (accessory === 1) {
      head(hair, 0, 0.704, 0.124, 0.065, 0.061, 0.071);
      head(hair, 0, 0.585, 0.147, 0.05, 0.143, 0.05, -0.19);
    } else if (accessory === 2) {
      head(jeans, 0, 0.785, 0, 0.113, 0.067, 0.135);
      head(jeans, 0, 0.756, -0.121, 0.101, 0.012, 0.097, -0.09);
    } else if (accessory === 3) {
      this.draw(
        0x263344,
        0,
        hip + 0.268 * pitchCos + 0.142 * pitchSin,
        0.142 * pitchCos - 0.268 * pitchSin,
        0.162,
        0.232,
        0.111,
        -0.1 - lean,
      );
      if (detail)
        this.draw(
          0x344459,
          0,
          hip + 0.22 * (pitchCos + pitchSin),
          0.22 * (pitchCos - pitchSin),
          0.134,
          0.112,
          0.053,
          -lean,
        );
    }
    if (detail) {
      head(skin, 0, 0.664, -0.112, 0.013, 0.029, 0.017 + jaw * 0.005, 0.29);
      head(0x75463d, 0, 0.624, -0.105, 0.023 + jaw * 0.004, 0.0035, 0.004);
      for (const side of [-1, 1]) {
        head(skin, (cheek - 0.002) * side, 0.671, 0.002, 0.013, 0.028, 0.021);
        head(hair, 0.039 * side, 0.714, -0.107, 0.023, 0.005, 0.006);
        head(0x382820, 0.039 * side, 0.692, -0.109, 0.013, 0.007, 0.006);
        if (accessory === 3)
          this.draw(
            0x263344,
            0.142 * side,
            hip + 0.317 * pitchCos - 0.137 * pitchSin,
            -0.137 * pitchCos - 0.317 * pitchSin,
            0.023,
            0.21,
            0.019,
            0.08 - lean,
          );
      }
    }
    for (const s of [-1, 1]) {
      const f = (phase + (s > 0 ? 0.5 : 0)) % 1;
      const gait = steps ? stepGait(steps.fraction, steps.up, s) : undefined;
      const sole = stride && (s < 0 ? stride.left : stride.right);
      const foot = s < 0 ? street?.left : street?.right;
      const ankleZ = foot?.ankleZ ?? (sole ? 0.046 - sole.u : -gait!.forward);
      const ankleY =
        foot?.ankleY ??
        0.095 + (sole ? sole.h : gait!.offset * stepHeight + gait!.lift);
      const norm = Math.hypot(ankleZ, hip - ankleY);
      const length = foot ? legLength / 2 : 0.446;
      const bend =
        Math.sqrt(Math.max(0, length ** 2 - (norm * 0.5) ** 2)) / norm;
      const kneeY = (hip + ankleY) / 2 - bend * ankleZ,
        kneeZ = ankleZ / 2 - bend * (hip - ankleY);
      const x = foot?.ankleX ?? (sole ? sole.q / width : s * 0.102);
      if (detail) this.trousers!.leg(s, x, hip, kneeY, kneeZ, ankleY, ankleZ);
      else {
        this.bone(jeans, x, hip, 0, kneeY, kneeZ, 0.096);
        if (!bare) this.bone(jeans, x, kneeY, kneeZ, ankleY, ankleZ, 0.075);
        this.draw(jeans, x, kneeY, kneeZ, 0.079, 0.081, 0.082);
      }
      if (bare && !detail) {
        // Knee, calf and ankle.
        const down = (t: number): [number, number] => [
          kneeY + (ankleY - kneeY) * t,
          kneeZ + (ankleZ - kneeZ) * t,
        ];
        this.bone(skin, x, ...down(-0.08), ...down(0.3), 0.058);
        this.bone(skin, x, ...down(0.12), ...down(0.62), 0.054);
        this.bone(skin, x, ...down(0.5), ...down(1), 0.038);
      }
      this.draw(
        0x302d28,
        foot?.upperX ?? x,
        foot?.upperY ?? ankleY - 0.022,
        foot?.upperZ ?? ankleZ - 0.046,
        0.067,
        0.064,
        0.144,
        foot?.pitch,
        foot?.turn,
      );
      this.draw(
        0xe4ddca,
        foot?.soleX ?? x,
        foot?.soleY ?? ankleY - (sole ? 0.072 : 0.07),
        foot?.soleZ ?? ankleZ - 0.046,
        0.068,
        0.023,
        0.15,
        foot?.pitch,
        foot?.turn,
      );
      // Opposite arm swing with fixed upper arm and forearm lengths.
      const carrying = s < 0 && "shopping" in p && p.shopping;
      const shoulder = s * (carrying ? 0.242 : 0.216) * Math.cos(attention);
      let angle = walking
        ? street
          ? 0.074 * (1 - street.swing) -
            street.swing * (0.43 + 0.2 * hurry) * Math.sin(f * 2 * Math.PI)
          : 0.42 * Math.cos(f * 2 * Math.PI)
        : 0.074;
      // The right hand holds the telephone in front of the chest. When two
      // people talk, the hands go with the words.
      const raise = s > 0 ? phone : 0,
        talk =
          chat *
          Math.max(0, Math.sin(t * 1.9 + style + s)) *
          (0.5 + 0.5 * Math.sin(t * 0.43 + style * 2.1));
      // Keep the loaded hand low. Gestures and the phone use the other arm.
      angle = carrying
        ? 0.084 + 0.36 * angle
        : angle * (1 - raise) - 0.34 * raise - 0.16 * talk + 0.24 * hurry;
      const flex = carrying
        ? angle - 0.13
        : (angle - 0.26 + 0.13 * angle - 0.82 * hurry) * (1 - raise) -
          2.02 * raise -
          1.1 * talk;
      const drop = Math.cos(angle),
        back = Math.sin(angle);
      const depth = -0.042 - s * 0.216 * Math.sin(attention);
      const shoulderY = hip + 0.423 * pitchCos + depth * pitchSin,
        shoulderZ = depth * pitchCos - 0.423 * pitchSin;
      const elbowY = shoulderY - 0.302 * drop,
        elbowZ = shoulderZ + 0.302 * back;
      const wristY = elbowY - 0.253 * Math.cos(flex),
        wristZ = elbowZ + 0.253 * Math.sin(flex);
      this.bone(
        shirt,
        shoulder,
        shoulderY,
        shoulderZ,
        shoulderY - 0.201 * drop,
        shoulderZ + 0.201 * back,
        0.075,
      );
      this.bone(
        skin,
        shoulder,
        shoulderY - 0.143 * drop,
        shoulderZ + 0.143 * back,
        elbowY,
        elbowZ,
        0.052,
      );
      this.bone(skin, shoulder, elbowY, elbowZ, wristY, wristZ, 0.044);
      this.draw(
        skin,
        shoulder,
        wristY - 0.058 * Math.cos(flex),
        wristZ + 0.058 * Math.sin(flex),
        0.035,
        detail ? 0.055 : 0.083,
        0.047,
        -flex,
      );
      if (raise > 0.3)
        this.draw(
          0x14181d,
          shoulder - 0.012,
          wristY - 0.1 * Math.cos(flex),
          wristZ + 0.1 * Math.sin(flex) - 0.02,
          0.034,
          0.066,
          0.008,
          -flex - 0.35,
        );
      // Shopping in one hand.
      if (carrying) {
        if (!this.bag) {
          this.bag = shoppingBag();
          this.mesh.add(this.bag);
        }
        const bag = this.bag;
        bag.visible = true;
        bag.position.set(
          shoulder - 0.018,
          wristY - 0.078 * Math.cos(flex),
          wristZ + 0.078 * Math.sin(flex),
        );
        // Lag the wrist slightly through each stride and settle at the glass.
        bag.rotation.x = walking
          ? 0.137 * pace * Math.sin(f * 2 * Math.PI - 0.78)
          : 0;
        bag.rotation.z = -0.064;
        bag.material.color.setHex(
          [0xb9865c, 0x4c887e, 0xe3d6ba, 0xb66045][(style >> 1) % 4],
        );
      } else if (
        s < 0 &&
        !("shopping" in p) &&
        style % 7 === 3 &&
        accessory !== 3
      )
        this.draw(
          [0xd9d4c6, 0x4a7f56, 0x7c4a3a][style % 3],
          shoulder - 0.012,
          wristY - 0.27,
          wristZ + 0.03,
          0.055,
          0.17,
          0.13,
        );
      if (detail) {
        const c = Math.cos(flex),
          d = Math.sin(flex);
        // Keep the thumb forward. Stagger the relaxed fingertips around
        // the palm and curl the ends inwards towards the trousers.
        const finger = (
          out: number,
          length: number,
          depth: number,
          r: number,
          h: number,
          twist: number,
        ) => {
          this.draw(
            skin,
            shoulder + s * out,
            wristY - length * c + depth * d,
            wristZ + length * d + depth * c,
            r,
            h,
            r * 1.04,
            -flex + twist,
          );
        };
        finger(-0.016, 0.067, -0.042, 0.016, 0.036, 0.47);
        for (let k = 0; k < 4; k++) {
          const h = [0.033, 0.036, 0.032, 0.026][k];
          finger(-0.009, 0.082 + h, 0.02 * k - 0.031, 0.011, h + 0.008, -0.15);
        }
      }
    }
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
