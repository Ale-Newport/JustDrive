import * as T from "three";
import { box } from "./car.ts";
import { cars, type Input, type Vehicle } from "../../core/vehicle.ts";
import { clamp } from "../../core/network.ts";

// z is positive towards the occupants. The odd gears are forward,
// reverse has a separate gate beyond sixth.
function gate(n: number) {
  return [
    n < 0 ? -0.44 : n === 0 ? 0 : (1 - Math.floor((n - 1) / 2)) * 0.238,
    n === 0 ? 0 : n > 0 && n % 2 ? -0.266 : 0.252,
  ];
}
export function leverPose(c: Vehicle) {
  if (cars[c.index].auto)
    return {
      side: 0,
      fore: c.park ? -0.29 : c.gear < 0 ? -0.105 : c.gear > 0 ? 0.225 : 0.055,
    };
  const [x0, z0] = gate(c.gearFrom ?? 0),
    [x1, z1] = gate(c.gear);
  const f = clamp(1 - c.changeTime / 0.15, 0, 1);
  const smooth = (x: number) => T.MathUtils.smoothstep(x, 0, 1);
  const side = x0 + (x1 - x0) * smooth((f - 0.25) * 2);
  const fore = z0 * (1 - smooth(f * 3)) + z1 * smooth(f * 3 - 2);
  return { side, fore };
}
function pattern() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#151a20";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#e1e9ee";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(48, 128);
  g.lineTo(211, 128);
  g.lineTo(211, 155);
  for (let j = 0; j < 3; j++) {
    g.moveTo(48 + 55 * j, 91);
    g.lineTo(48 + 55 * j, 164);
  }
  g.stroke();
  g.textAlign = "center";
  g.font = "bold 44px sans-serif";
  g.fillStyle = "#ffffff";
  for (let j = 0; j < 6; j++)
    g.fillText(String(j + 1), 48 + 55 * Math.floor(j / 2), j % 2 ? 207 : 78);
  g.fillStyle = "#ff8739";
  g.fillText("R", 211, 199);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.39,
    roughness: 0.36,
  });
}
export class Gearbox {
  private lever = new T.Group();
  private hand = new T.Group();
  private boot?: T.Mesh<T.BufferGeometry, T.Material>;
  private pedals: T.Group[] = [];
  private last = Infinity;
  constructor(
    parent: T.Group,
    auto: boolean,
    hide: T.Material,
    trim: T.Material,
    black: T.Material,
    chrome: T.Material,
  ) {
    const grip = this.hand;
    parent.add(grip);
    grip.position.set(0.298, -0.326, 0.115);
    grip.name = "parking-brake";
    box(parent, black, 0.298, -0.344, 0.068, 0.063, 0.043, 0.179, 0.013);
    box(grip, trim, 0, 0, -0.071, 0.021, 0.022, 0.149, 0.007);
    box(grip, hide, 0, 0, -0.164, 0.036, 0.038, 0.129, 0.015);
    box(grip, chrome, 0, 0, -0.232, 0.017, 0.016, 0.018, 0.006);
    const lever = this.lever;
    lever.position.set(0.374, -0.338, -0.283);
    parent.add(lever);
    const cylinder = (r: number, h: number, y: number, mat: T.Material) => {
      const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 32), mat);
      m.position.y = y;
      lever.add(m);
    };
    cylinder(0.009, 0.108, 0.051, trim);
    if (auto) {
      box(lever, black, 0, 0.108, 0, 0.052, 0.061, 0.055, 0.021);
      box(lever, chrome, 0, 0.13, 0, 0.044, 0.022, 0.044, 0.009);
      box(lever, trim, -0.026, 0.108, 0, 0.007, 0.024, 0.021, 0.003);
    } else {
      const g = new T.BufferGeometry();
      const indices: number[] = [];
      for (let j = 0; j < 10; j++)
        for (let i = 0; i < 32; i++) {
          const a = 32 * j + i,
            b = 32 * j + ((i + 1) % 32);
          indices.push(a, a + 32, b, b, a + 32, b + 32);
        }
      g.setIndex(indices);
      g.setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(11 * 32 * 3), 3),
      );
      this.boot = new T.Mesh(g, hide);
      this.boot.position.copy(lever.position);
      parent.add(this.boot);
      this.flex(0, 0);
      cylinder(0.015, 0.018, 0.081, black);
      cylinder(0.016, 0.004, 0.087, chrome);
      const grip = new T.Mesh(
        new T.SphereGeometry(
          0.032,
          32,
          20,
          0,
          Math.PI * 2,
          0.89,
          Math.PI - 0.89,
        ),
        hide,
      );
      grip.position.y = 0.118;
      grip.scale.y = 1.09;
      lever.add(grip);
      cylinder(0.026, 0.004, 0.141, chrome);
      const face = new T.Mesh(new T.CircleGeometry(0.024, 40), pattern());
      face.position.y = 0.1432;
      face.rotation.x = -Math.PI * 0.5;
      lever.add(face);
    }
    for (let i = 0; i < (auto ? 2 : 3); i++) {
      const pivot = new T.Group();
      pivot.position.set(0.113 - i * 0.118, -0.401, -0.526);
      parent.add(pivot);
      const width = auto && i === 1 ? 0.121 : i === 0 ? 0.054 : 0.077;
      box(pivot, black, 0, -0.082, 0.001, 0.017, 0.19, 0.015, 0.003);
      const face = box(
        pivot,
        trim,
        0,
        -0.166,
        0.013,
        width,
        i === 0 ? 0.138 : 0.094,
        0.021,
        0.007,
      );
      face.rotation.x = -0.19;
      const n = i === 0 ? 8 : 5;
      for (let j = 0; j < n; j++)
        box(
          face,
          black,
          0,
          (j - (n - 1) / 2) * 0.016,
          0.011,
          width - 0.009,
          0.009,
          0.005,
          0.002,
        );
      this.pedals.push(pivot);
    }
  }
  // The outer seam stays attached to the console. The collar and folds
  // follow the upper end of the lever as it travels through neutral.
  private flex(side: number, fore: number) {
    const g = this.boot!.geometry,
      p = g.getAttribute("position");
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16,
          u = Math.cos(a),
          v = Math.sin(a);
        const square = Math.pow(u ** 4 + v ** 4, -0.25);
        const rib =
          Math.sin(6 * Math.PI * t + Math.sin(4 * a)) *
          Math.sin(Math.PI * t) *
          0.006;
        const spread = (1 - t) * square;
        const h = -0.006 + t * 0.082;
        p.setXYZ(
          j * 32 + i,
          u * (spread * 0.053 + 0.014 * t + rib) - 0.076 * t * Math.sin(side),
          h + rib * 0.35,
          v * (spread * 0.067 + 0.014 * t + rib) + 0.076 * t * Math.sin(fore),
        );
      }
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  }
  update(c: Vehicle, u?: Input) {
    const { fore, side } = leverPose(c);
    if (this.boot && (this.last !== fore || this.lever.rotation.z !== side))
      this.flex(side, fore);
    this.last = fore;
    this.lever.rotation.set(fore, 0, side);
    this.hand.rotation.x = u?.hand ? 0.49 : 0.091;
    this.pedals.forEach(
      (f, j) =>
        (f.rotation.x =
          -0.16 +
          [0.33, 0.29, 0.64][j] * ([u?.gas, u?.brake, u?.clutch][j] ?? 0)),
    );
  }
}
