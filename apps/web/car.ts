import { tyrePath, wheelPath } from "../../core/traffic-ride.ts";
import { trimName, updateTrim } from "./traffic-trim.ts";
import { Casing } from "./tyre.ts";
import { coachwork, creased, Sheets, steps } from "./coachwork.ts";
import { coachSkin, type P } from "./coach-skin.ts";
import { frontBody } from "./front.ts";
import { tailgate } from "./tail.ts";
import { cabinInsert } from "./cabin-insert.ts";
import { windscreenProfile } from "../../core/body.ts";
import { angle, clamp, distance, type Pose } from "../../core/network.ts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cars, tyreClearance, type Vehicle } from "../../core/vehicle.ts";
export function box(
  group: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  l: number,
  r = 0,
) {
  const m = new T.Mesh(
    r ? new RoundedBoxGeometry(w, h, l, 3, r) : new T.BoxGeometry(w, h, l),
    mat,
  );
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
export function dispose(g: T.Object3D) {
  g.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      o.geometry.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
      for (const m of [o.material].flat()) {
        if (!(o instanceof T.InstancedMesh)) m.map?.dispose();
        m.dispose();
      }
    }
  });
}
export function studio() {
  const w = 256,
    h = 128,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = y / h,
        f = x / w,
        k = (y * w + x) * 4;
      let value =
        t < 0.44
          ? 0.09
          : t < 0.49
            ? 0.6
            : t < 0.55
              ? 0.05
              : t < 0.62
                ? 0.65
                : t < 0.82
                  ? 1.65
                  : 1;
      if (
        t > 0.53 &&
        t < 0.87 &&
        ((f > 0.1 && f < 0.19) || (f > 0.74 && f < 0.9))
      )
        value = 4;
      if (t > 0.54 && t < 0.87 && f > 0.3 && f < 0.43) value = 0.1;
      if (t > 0.72 && t < 0.757) value = 5;
      data.set([value * 0.94, value, value * 1.1, 1], k);
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
const enamel = [
  "#c5c6c8",
  "#323d4a",
  "#f2f3ed",
  "#677d86",
  "#672e32",
  "#91979b",
  "#164457",
  "#a09488",
  "#a6acaf",
  "#b1bfca",
  "#413f3c",
  "#ece9df",
  "#334354",
  "#7b2121",
  "#797e75",
  "#2b3937",
];
export function trafficColor(index: number, variant: number) {
  // Position-derived serials often form nearly arithmetic sequences in
  // parking rows. Decorrelate their low bits before picking the enamel.
  const hash = Math.imul(variant ^ (variant >>> 13), 0x9e3779b1) >>> 0;
  return hash % 7 === 0
    ? cars[index].color
    : enamel[(hash >>> 19) % enamel.length];
}
export function registration(index: number, lite: boolean, variant: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 448;
  canvas.height = 112;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#edece3";
  c.fillRect(0, 0, 448, 112);
  c.fillStyle = "#184b96";
  c.fillRect(0, 0, 46, 112);
  c.font = "bold 38px sans-serif";
  c.fillStyle = "#fff";
  c.fillText("E", 11, 92);
  c.fillStyle = "#171716";
  c.font = "bold 86px monospace";
  c.fillText(
    lite
      ? String((variant * 73 + 1750) % 10000).padStart(4, "0") + " JD"
      : "JD 0" + String(index + 1).padStart(2, "0"),
    54,
    88,
    385,
  );
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Find the light centre of the paired projector faces in body space.
// The centre strip linking the EV lamps is a position light. Exclude it
// from the pair. Weight triangles by area rather than tessellation.
function projectorOrigin(
  geo: T.BufferGeometry,
  scale: T.Vector3,
  minimumX = 0.493,
) {
  const pos = geo.getAttribute("position");
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  let area = 0,
    x = 0,
    y = 0;
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    const u = (a.x + b.x + c.x) / 3,
      h = (a.y + b.y + c.y) / 3;
    if (u < minimumX) continue;
    const weight = b.sub(a).cross(c.sub(a)).length();
    area += weight;
    x += u * weight;
    y += h * weight;
  }
  return { x: (x * scale.x) / area, y: (y * scale.y) / area };
}

// Traffic repeats twelve bodies. Build each one once and share its geometry.
// Finishes, plates and the cabin belong to every car.
const moulds = new Map<string, T.Group>();
export function vehicleMesh(
  index: number,
  lite = false,
  rolling = false,
  serial = index,
  travel?: readonly number[],
  occupied = !lite || rolling,
) {
  const variant = Math.abs(31 * serial + 73 * index);
  let car: T.Group;
  if (!lite || travel) car = assemble(index, lite, rolling, travel);
  else {
    const key = [index, rolling].join();
    let mould = moulds.get(key);
    if (!mould) moulds.set(key, (mould = assemble(index, true, rolling)));
    car = mould.clone();
    car.userData = { ...mould.userData };
    const own = new Map<T.Material, T.Material>();
    car.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      let m = own.get(o.material);
      if (!m) own.set(o.material, (m = o.material.clone() as T.Material));
      o.material = m;
    });
  }
  for (const o of car.children) {
    if (!(o instanceof T.Mesh)) continue;
    if (lite && o.material.name === "paint")
      o.material.color.set(trafficColor(index, variant));
    if (o.material.name === "registration")
      o.material.map = registration(index, lite, variant);
  }
  car.add(cabinInsert(index, occupied, variant));
  return car;
}

function assemble(
  index: number,
  lite: boolean,
  rolling: boolean,
  travel?: readonly number[],
) {
  const s = cars[index],
    g = new T.Group();
  const mat = (color: string, metalness = 0.1, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const scale = new T.Vector3(s.width / 1.8, s.height / 1.46, s.length / 4.27);
  const axleZ = (rear: boolean) => (s.base * (rear ? 0.5 : -0.5)) / scale.z;
  const radius = s.wheel,
    hubHeight = (radius - 0.017) / scale.y;
  const paint = lite
      ? mat("#ffffff", 0.48, 0.225)
      : new T.MeshPhysicalMaterial({
          color: s.color,
          metalness: 0.48,
          roughness: 0.245,
          clearcoat: 1,
          clearcoatRoughness: 0.11,
        }),
    glass = mat("#18303c", 0.36, 0.09),
    rubber = mat("#131518", 0, 0.86),
    black = mat("#090b0e", 0.05, 0.3),
    cladding = mat("#16181a", 0, 0.74),
    silver = mat("#c3ccd4", 0.95, 0.06),
    iron = mat("#797c7c", 0.76, 0.48),
    rim = mat("#b4b9c0", 0.82, 0.24),
    white = mat("#b9c7d2", 0.35, 0.12),
    fogLamp = mat("#81909e"),
    plate = mat("#dfded7"),
    red = mat("#b5000b");
  fogLamp.name = "fog";
  fogLamp.emissive.setHex(0xffe6b5);
  fogLamp.emissiveIntensity = 0;
  glass.envMapIntensity = 0.64;
  glass.side = T.DoubleSide;
  glass.transparent = true;
  glass.depthWrite = false;
  glass.opacity = 0.49;
  glass.name = "glazing";
  paint.name = "paint";
  paint.vertexColors = true;
  paint.envMapIntensity = 0.69;
  red.name = "brake";
  white.name = "head";
  red.emissive.setHex(0xff1006);
  red.emissiveIntensity = 0;
  const axles: T.Group[] = [];
  white.emissive.setHex(0x9ca5c5);
  const reversing = mat("#9aadb8");
  reversing.name = "reverse";
  reversing.emissive.setHex(0xe4f4ff);
  reversing.emissiveIntensity = 0;
  const add = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    r = 0,
  ) => box(g, m, x, y, z, w, h, l, lite ? 0 : r);
  const wagon = [10, 11, 6, 5].includes(index),
    saloon = [4, 7, 9].includes(index);
  const skin = coachSkin(index);
  const centres = skin.axles;
  const archRadius = skin.arch;
  const archSteps = lite ? 16 : 32;
  const sheets = new Sheets();
  const indicators = [-1, 1].map((d) => {
    const amber = mat("#8d5a33", 0.3, 0.2);
    amber.name = d < 0 ? "left" : "right";
    amber.emissive.setHex(0xff8004);
    amber.emissiveIntensity = 0;
    return amber;
  });
  const body = coachwork(
    index,
    sheets,
    { paint, glass, black, cladding, rim, mirror: silver, indicators },
    lite,
  );
  add(black, 0, 0.235, 0, 1.25, 0.148, 3.54, 0.051);
  const { roofH, end, rear, roofW } = windscreenProfile(index);
  // Group strips by finish before allocating GPU geometry. Preserve
  // hard folds with flat normals on these unindexed triangles.
  const ribbons = new Map<T.Material, number[]>();
  const ribbon = (
    m: T.Material,
    a: number[],
    b: number[],
    c: number[],
    d: number[],
  ) => {
    let v = ribbons.get(m);
    if (!v) {
      v = [];
      ribbons.set(m, v);
    }
    // Round lenses and mirror shells terminate in triangle fans.
    const distinct = (p: number[], q: number[]) =>
      Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) >
      1e-8;
    if (distinct(a, b) && distinct(b, c)) v.push(...a, ...b, ...c);
    if (distinct(a, d) && distinct(c, d)) v.push(...a, ...c, ...d);
  };
  if (!saloon) {
    // Rolled edge of the roof spoiler. The face drops towards the pillars.
    const wing = (u: number, row: number, under = false): P => {
      const [h, z] = (
        under
          ? [
              [-0.05, 0.126],
              [-0.085, 0.112],
              [-0.074, -0.06],
            ]
          : [
              [0.004, -0.15],
              [-0.008, 0.0],
              [-0.019, 0.106],
              [-0.024, 0.128],
              [-0.034, 0.134],
              [-0.05, 0.126],
            ]
      )[row];
      return [
        (roofW - 0.004) * u,
        roofH - 0.012 + h - 0.05 * u * u,
        end + z - 0.07 * u * u,
      ];
    };
    const us = steps(-1, 1, lite ? 10 : 20);
    const centre: P = [0, roofH - 0.3, end - 0.4];
    sheets.chart(
      paint,
      us,
      [0, 1, 2, 3, 4, 5],
      (u, v) => {
        const j = Math.min(4, Math.max(0, Math.floor(v)));
        const a = wing(u, j),
          b = wing(u, j + 1);
        return a.map((x, i) => x + (b[i] - x) * (v - j)) as P;
      },
      centre,
    );
    sheets.chart(
      black,
      us,
      [0, 1, 2],
      (u, v) => {
        const j = Math.min(1, Math.max(0, Math.floor(v)));
        const a = wing(u, j, true),
          b = wing(u, j + 1, true);
        return a.map((x, i) => x + (b[i] - x) * (v - j)) as P;
      },
      [0, roofH + 0.2, end - 0.2],
    );
  }
  frontBody(
    index,
    sheets,
    ribbon,
    black,
    cladding,
    rim,
    white,
    fogLamp,
    indicators,
    lite,
  );
  // Number plates sit flush in their recesses.
  const rearPlate = 0.478,
    plateHeight = [
      0.413, 0.394, 0.364, 0.416, 0.36, 0.352, 0.335, 0.317, 0.32, 0.282, 0.351,
      0.365,
    ][index];
  const behind = skin.point(1, skin.length, rearPlate)[2] + 0.006;
  add(black, 0, rearPlate, behind - 0.007, 0.47, 0.125, 0.018, 0.004);
  add(plate, 0, rearPlate, behind + 0.001, 0.446, 0.111, 0.007, 0.002);
  add(black, 0, plateHeight, -2.128, 0.476, 0.125, 0.008, 0.003);
  add(plate, 0, plateHeight, -2.131, 0.448, 0.111, 0.006, 0.002);
  if (typeof document !== "undefined") {
    const plate = new T.Mesh(
      new T.PlaneGeometry(0.44, 0.107),
      new T.MeshStandardMaterial({ roughness: 0.55 }),
    );
    plate.material.name = "registration";
    plate.position.set(0, rearPlate, behind + 0.0052);
    g.add(plate);
    const frontPlate = plate.clone();
    frontPlate.rotation.y = Math.PI;
    frontPlate.position.set(0, plateHeight, -2.1347);
    g.add(frontPlate);
  }
  {
    // Trace the heated rear window and its seals on the same surface as the
    // glass. The hatch angle varies by body style.
    const hatch = (u: number, v: number, depth: number) => {
      const p = body.back(u, v),
        n = body.nBack(u, v);
      return p.map((x, i) => x + n[i] * depth);
    };
    for (let i = 0; i < (lite ? 5 : 9); i++)
      for (const s of [-1, 1])
        ribbon(
          black,
          hatch(0, 0.16 + (lite ? 0.134 : 0.075) * i, 0.0025),
          hatch(s * 0.68, 0.16 + (lite ? 0.134 : 0.075) * i, 0.0025),
          hatch(s * 0.68, 0.1627 + (lite ? 0.134 : 0.075) * i, 0.0025),
          hatch(0, 0.1627 + (lite ? 0.134 : 0.075) * i, 0.0025),
        );
    if (!saloon) {
      // Rear wiper: spindle cover, arm and blade.
      const strip = (
        from: [number, number],
        to: [number, number],
        w: number,
        lift: number,
      ) =>
        ribbon(
          black,
          hatch(from[0], from[1] - w, lift),
          hatch(to[0], to[1] - w, lift),
          hatch(to[0], to[1] + w, lift),
          hatch(from[0], from[1] + w, lift),
        );
      strip([-0.06, 0.93], [0.06, 0.93], 0.034, 0.016);
      strip([0, 0.93], [0.42, 0.862], 0.013, 0.026);
      strip([0.1, 0.868], [0.62, 0.84], 0.008, 0.017);
    }
    tailgate(
      index,
      wagon,
      saloon,
      sheets,
      paint,
      black,
      rim,
      red,
      reversing,
      indicators,
      ribbon,
    );
    // A hollow metal badge with the hatch colour visible between the bars.
    const emblem = skin.point(1, skin.length, 0.775)[2];
    for (const d of [-1, 1])
      for (const v of [-1, 1]) {
        add(
          rim,
          0.021 * d,
          0.775 + 0.02 * v,
          emblem + 0.002,
          0.066,
          0.01,
          0.009,
          0.003,
        ).rotation.z = -d * v * 0.76;
      }
    const stop = mat("#88050a", 0.24, 0.23);
    stop.name = "stop";
    stop.emissive.setHex(0xdd0204);
    stop.emissiveIntensity = 0;
    add(
      stop,
      0,
      saloon ? 1.037 : roofH - 0.079,
      saloon ? rear - 0.047 : end + 0.117,
      0.44,
      0.017,
      0.016,
      0.005,
    );
  }
  if (lite) {
    white.emissiveIntensity = 0.08;
  }
  for (const d of [-1, 1]) {
    const bar = (
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      r = 0.009,
    ) => add(m, x * d, y, z, w, h, l, r);
    if (!s.ev) {
      // Tail pipe set into the dark apron.
      bar(rim, 0.56, 0.222, 2.092, 0.15, 0.052, 0.05, 0.02);
      bar(black, 0.56, 0.222, 2.111, 0.126, 0.034, 0.016, 0.014);
    }
    if (!lite)
      for (const x of [0.3, 0.52]) {
        const [px, y, z] = skin.point(d, skin.atRear(x), 0.4);
        add(black, px, y, z - 0.003, 0.018, 0.018, 0.012, 0.006);
      }
    for (const e of [-1, 1]) {
      const wheel = new T.Group();
      wheel.position.set(
        (s.track * d) / (2 * scale.x),
        hubHeight,
        axleZ(e > 0),
      );
      const pivot = new T.Group();
      pivot.position.copy(wheel.position);
      if (travel)
        pivot.position.y += travel[(e > 0 ? 2 : 0) + (d > 0 ? 1 : 0)] / scale.y;
      pivot.scale.set(1 / scale.x, 1 / scale.y, 1 / scale.z);
      wheel.scale.set(radius / 0.341, s.tread / 0.207, radius / 0.341);
      wheel.position.set(0, 0, 0);
      // Local +Y must point right. With forward travel along -Z a point
      // at the bottom of the wheel moves rearwards relative to the hub.
      wheel.rotation.z = -Math.PI / 2;
      if (lite && !rolling) g.add(pivot);
      else {
        pivot.name = "tyre" + ((e > 0 ? 2 : 0) + (d > 0 ? 1 : 0));
        pivot.userData.rest = pivot.position.y;
        axles.push(pivot);
      }
      const knuckle = new T.Group();
      pivot.add(knuckle);
      knuckle.add(wheel);
      const disk = (r: number, h: number, m: T.Material, y: number) => {
        const mesh = new T.Mesh(
          new T.CylinderGeometry(r, r, h, lite ? 24 : 48),
          m,
        );
        mesh.position.y = d * y;
        wheel.add(mesh);
      };
      if (lite) {
        disk(0.341, 0.207, rubber, 0);
        // Rounded sidewall rolls into the tread. Keep the outside diameter
        // identical to the wheel used by the tyre and contact solvers.
        for (const sign of [-1, 1]) {
          const wall = new T.Mesh(
            new T.TorusGeometry(0.317, 0.024, 6, lite ? 24 : 48),
            rubber,
          );
          wall.rotation.x = Math.PI / 2;
          wall.position.y = 0.098 * sign;
          wheel.add(wall);
        }
        disk(0.307, 0.237, rubber, 0);
        disk(0.253, 0.243, rim, 0);
        disk(0.219, 0.249, black, 0);
        disk(0.172, 0.2505, iron, 0);
      } else {
        knuckle.add(new Casing(s, e < 0));
        // Turned lip and open barrel, leaving room behind the spokes for
        // a vented rotor and a caliper that turns with the knuckle.
        const lathe = (profile: number[][], m: T.Material) => {
          const strip = profile.map(([r, y]) => new T.Vector2(r, d * y));
          if (d < 0) strip.reverse();
          wheel.add(new T.Mesh(new T.LatheGeometry(strip, 48), m));
        };
        lathe(
          [
            [0.204, -0.101],
            [0.236, -0.101],
            [0.25, -0.089],
            [0.25, 0.114],
            [0.246, 0.124],
            [0.242, 0.128],
            [0.236, 0.128],
            [0.231, 0.116],
            [0.226, 0.114],
            [0.215, 0.12],
            [0.211, 0.118],
            [0.211, 0.063],
            [0.204, -0.101],
          ],
          rim,
        );
        disk(0.21, 0.011, black, -0.06);
        const size = e < 0 ? 0.177 : 0.158;
        disk(size, 0.025, iron, 0.079);
        disk(0.091, 0.055, black, 0.069);
        for (const r of [0.105, size - 0.007])
          lathe(
            [
              [r, 0.0918],
              [r + 0.002, 0.0918],
            ],
            black,
          );
        for (let i = 0; i < 12; i++) {
          const a = (2 * Math.PI * i) / 12;
          const hole = new T.Mesh(
            new T.CylinderGeometry(0.005, 0.005, 0.002, 8),
            black,
          );
          hole.position.set(
            (size - 0.021) * Math.cos(a),
            d * 0.0912,
            (size - 0.021) * Math.sin(a),
          );
          wheel.add(hole);
        }
        const pad = box(
          knuckle,
          mat(index === 7 ? "#a61710" : "#484b50", 0.53, 0.39),
          (d * 0.102 * s.tread) / 0.207,
          0.012,
          ((e < 0 ? 1 : -1) * size * radius) / 0.341,
          0.033,
          0.112,
          0.046,
          0.008,
        );
        pad.name = "caliper";
        pad.castShadow = pad.receiveShadow = true;
      }
      disk(0.071, 0.262, rim, 0);
      disk(0.041, 0.276, black, 0);
      disk(0.028, 0.28, rim, 0);
      if (!lite) {
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * Math.PI * 2;
          const nut = new T.Mesh(
            new T.CylinderGeometry(0.008, 0.008, 0.01, 6),
            black,
          );
          nut.position.set(Math.sin(a) * 0.053, d * 0.134, Math.cos(a) * 0.053);
          wheel.add(nut);
        }
      }
      // Cast wheel faces. Each rib is a pair of facets over a raised
      // ridge, with rolled edges down to the darker brake-disc plane.
      const [spokes, width, sweep, fork] = [
        [7, 0.031, 0.011, 0.029],
        [7, 0.024, -0.016, 0],
        [4, 0.056, 0.011, 0],
        [5, 0.047, 0.025, 0],
        [9, 0.023, 0.023, 0.028],
        [6, 0.042, 0.024, 0.044],
        [6, 0.056, -0.009, 0],
        [5, 0.028, -0.014, 0.055],
        [5, 0.071, 0.036, 0],
        [8, 0.042, 0.031, 0],
        [12, 0.026, 0, 0],
        [7, 0.034, -0.012, 0.042],
      ][index];
      const face: number[] = [];
      const rib = (
        a: number,
        x0: number,
        z0: number,
        w0: number,
        x1: number,
        z1: number,
        w1: number,
      ) => {
        const c = Math.cos(a),
          b = Math.sin(a);
        const point = (r: number, z: number, h: number) => [
          r * c - z * b,
          d * h,
          r * b + z * c,
        ];
        const section = (r: number, z: number, w: number) => [
          point(r, z - w, 0.124),
          point(r, z - w, 0.133),
          point(r, z - w * 0.36, 0.143),
          point(r, z + w, 0.134),
          point(r, z + w, 0.124),
        ];
        const root = section(x0, z0, w0),
          tip = section(x1, z1, w1);
        for (let i = lite ? 1 : 0; i < (lite ? 3 : 4); i++) {
          const [l, r] = d === -1 ? [i, i + 1] : [i + 1, i];
          face.push(
            ...root[l],
            ...tip[l],
            ...tip[r],
            ...root[l],
            ...tip[r],
            ...root[r],
          );
        }
      };
      for (let j = 0; j < spokes; j++) {
        const a = (j * Math.PI * 2) / spokes;
        if (fork) {
          rib(a, 0.048, 0, width * 0.8, 0.133, sweep * 0.42, width * 0.82);
          for (const direction of [-1, 1])
            rib(
              a,
              0.122,
              sweep * 0.39 + direction * width * 0.32,
              width * 0.47,
              0.226,
              sweep + direction * fork,
              width * 0.47,
            );
        } else {
          rib(a, 0.052, 0, width * 0.66, 0.229, sweep, width);
        }
      }
      const alloy = new T.BufferGeometry();
      alloy.setAttribute("position", new T.Float32BufferAttribute(face, 3));
      alloy.computeVertexNormals();
      wheel.add(new T.Mesh(alloy, rim));
      // A single draw per wheel for moving traffic. Keep the hub, tire and
      // spokes in wheel space so the yaw and rotation axes stay independent.
      if (lite && rolling) {
        const pieces: T.BufferGeometry[] = [];
        for (const child of wheel.children) child.updateMatrixWorld(true);
        wheel.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          const part = o.geometry.index
            ? o.geometry.toNonIndexed()
            : o.geometry.clone();
          part.deleteAttribute("uv");
          part.applyMatrix4(o.matrixWorld);
          const rgb = new Float32Array(3 * part.attributes.position.count);
          for (let i = 0; i < rgb.length; i += 3)
            o.material.color.toArray(rgb, i);
          part.setAttribute("color", new T.BufferAttribute(rgb, 3));
          pieces.push(part);
        });
        wheel.clear();
        const mesh = new T.Mesh(
          mergeGeometries(pieces),
          new T.MeshStandardMaterial({
            vertexColors: true,
            metalness: 0.27,
            roughness: 0.48,
          }),
        );
        mesh.castShadow = mesh.receiveShadow = true;
        wheel.add(mesh);
      }
      if (!lite) {
        // Batch all rotating pieces by finish. The casing and fixed
        // caliper are attached directly to the steering knuckle.
        const byFinish = new Map<T.Material, T.BufferGeometry[]>();
        for (const child of wheel.children) child.updateMatrixWorld(true);
        wheel.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          const part = o.geometry.index
            ? o.geometry.toNonIndexed()
            : o.geometry;
          part.deleteAttribute("uv");
          part.applyMatrix4(o.matrixWorld);
          const parts = byFinish.get(o.material) ?? [];
          parts.push(part);
          byFinish.set(o.material, parts);
        });
        wheel.clear();
        for (const [finish, parts] of byFinish) {
          const mesh = new T.Mesh(mergeGeometries(parts), finish);
          mesh.castShadow = mesh.receiveShadow = true;
          wheel.add(mesh);
        }
      }
      // Roll the actual fender edge into the wheel well. Close the two
      // legs against the sill and sweep the black liner to the inboard
      // wall so daylight and paint cannot appear behind a steered tyre.
      const wheelZ = pivot.position.z;
      const trim = wagon ? 0.046 : 0.02;
      const rimPoint = (i: number, dr: number, out: number, inner = false) => {
        const a = clamp(i / archSteps, 0, 1) * Math.PI;
        const z = wheelZ + (Math.cos(a) * (archRadius + dr)) / scale.z;
        const y =
          i < 0 || i > archSteps
            ? e > 0
              ? 0.176
              : 0.16
            : hubHeight + (Math.sin(a) * (archRadius + dr)) / scale.y;
        return inner ? [d * 0.55, y, z] : skin.door(d, z, y, out);
      };
      for (let k = -1; k <= archSteps; k++) {
        const sweep = (
          m: T.Material,
          r: number,
          w: number,
          R: number,
          W: number,
          inside = false,
        ) => {
          ribbon(
            m,
            rimPoint(k, r, w),
            rimPoint(k + 1, r, w),
            rimPoint(k + 1, R, W, inside),
            rimPoint(k, R, W, inside),
          );
        };
        if (wagon) sweep(cladding, trim, 0.001, trim - 0.005, 0.009);
        sweep(
          wagon ? cladding : paint,
          wagon ? trim - 0.005 : trim,
          wagon ? 0.009 : 0.0005,
          0.002,
          0.008,
        );
        sweep(wagon ? cladding : paint, 0.002, 0.008, -0.008, -0.004);
        sweep(black, -0.008, -0.004, -0.01, 0, true);
        const floor = [d * 0.55, 0.166, wheelZ];
        ribbon(
          black,
          rimPoint(k, -0.01, 0, true),
          rimPoint(k + 1, -0.01, 0, true),
          floor,
          floor,
        );
      }
    }
  }
  for (const [m, v] of ribbons) {
    const mesh = new T.BufferGeometry();
    mesh.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    creased(mesh);
    m.side = T.DoubleSide;
    g.add(new T.Mesh(mesh, m));
  }
  for (const mesh of sheets.meshes()) {
    mesh.material.side = T.DoubleSide;
    g.add(mesh);
  }
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  g.updateMatrixWorld();
  g.traverse((o) => {
    if (o instanceof T.Mesh) {
      const parts = groups.get(o.material) || [];
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      if (o.material.name !== "registration") geo.deleteAttribute("uv");
      if (o.material.vertexColors && !geo.hasAttribute("color"))
        geo.setAttribute(
          "color",
          new T.BufferAttribute(
            new Float32Array(geo.attributes.position.count * 3).fill(1),
            3,
          ),
        );
      geo.applyMatrix4(o.matrixWorld);
      parts.push(geo);
      groups.set(o.material, parts);
    }
  });
  const car = new T.Group();
  for (const [m, parts] of groups) {
    const mesh = new T.Mesh(mergeGeometries(parts), m);
    if (m === white)
      car.userData.projector = projectorOrigin(mesh.geometry, scale);
    if (m === reversing)
      car.userData.tail = projectorOrigin(mesh.geometry, scale, 0);
    // The solid plate and its holder already cast the shadow. The lettering
    // is an opaque decal right above them. Casting it again would compile a
    // textured depth program when traffic first enters the headlamps.
    mesh.castShadow = m !== glass && m.name !== "registration";
    mesh.receiveShadow = true;
    car.add(mesh);
  }
  if (axles.length) car.add(...axles);
  car.scale.copy(scale);
  return car;
}
// Derive Ackermann steering and rolling distance from successive poses.
// Ignore discontinuities when an actor slot is reused or a replay seeks.
export function trafficWheels(
  model: T.Group,
  index: number,
  p: Pose & {
    wheel?: number;
    chassis?: import("../../core/traffic.ts").Chassis;
  },
) {
  const s = cars[index],
    last = model.userData.lastPose as Pose | undefined;
  model.userData.lastPose = { x: p.x, z: p.z, yaw: p.yaw };
  const ds = last ? distance(p, last) : 0;
  const turn = last ? angle(p.yaw - last.yaw) : 0;
  const continuous = ds > 0.0001 && ds < 3 && Math.abs(turn) < 0.7;
  if (last && ds <= 0.0001 && p.wheel === undefined) return;
  const path =
    last && continuous ? wheelPath(s, last, p) : { length: 0, curvature: 0 };
  const curvature =
    p.wheel !== undefined ? Math.tan(p.wheel) / s.base : path.curvature;
  for (const node of model.children) {
    if (!node.name.startsWith("tyre")) continue;
    const i = Number(node.name[4]);
    const wheel = tyrePath(s, i, curvature);
    const knuckle = node.children[0],
      tyre = knuckle.children[0];
    knuckle.rotation.y = -wheel.steer;
    tyre.rotation.order = "ZXY";
    if (p.chassis) tyre.rotation.y = -p.chassis.rotation[i];
    else if (ds > 0.0001 || !last)
      tyre.rotation.y = continuous
        ? (tyre.rotation.y - (path.length * wheel.scale) / s.wheel) %
          (2 * Math.PI)
        : 0;
  }
}
export function animateCar(
  model: T.Group,
  c: Vehicle | undefined,
  brake: boolean,
  lights: boolean,
  turn: number,
  suspension?: number[],
  belt = true,
  fog = false,
  reversing = c?.gear === -1 && c.on,
) {
  const power = c?.electrical?.intensity ?? 1;
  const head = lights ? 3 * power : 0.08,
    mist = lights && fog ? 4.5 * power : 0,
    stop = brake ? 5 * power : 0,
    reverse = reversing ? 3.6 : 0,
    left = turn === 2 || turn === -1 ? 4 : 0,
    right = turn === 2 || turn === 1 ? 4 : 0;
  for (const node of model.children) {
    if (node.name.startsWith("tyre")) {
      const t = c?.tyres?.[Number(node.name[4])];
      if (!t) continue;
      const knuckle = node.children[0],
        tyre = knuckle.children[0];
      knuckle.rotation.set(0, -t.steer, 0);
      const casing = knuckle.children[1];
      if (casing instanceof Casing)
        casing.roll(t.angle, tyreClearance(t) > 0 ? 0 : t.load);
      tyre.rotation.order = "ZXY";
      tyre.rotation.y = -t.angle;
      node.position.y =
        node.userData.rest +
        (suspension?.[Number(node.name[4])] ?? t.compression) / model.scale.y;
    } else if (node instanceof T.Mesh) {
      const m = node.material;
      if (node.name === "occupied" && node.userData.beltStart)
        node.geometry.setDrawRange(
          0,
          belt ? Infinity : node.userData.beltStart,
        );
      if (m.name === trimName)
        updateTrim(m, head, mist, stop, reverse, left, right);
      else if (m.name === "brake")
        m.emissiveIntensity = (brake ? 6.6 : lights ? 0.57 : 0) * power;
      else if (m.name === "stop" || m.name === "brakeGuide")
        m.emissiveIntensity = stop;
      else if (m.name === "head") m.emissiveIntensity = head;
      else if (m.name === "fog") m.emissiveIntensity = mist;
      else if (m.name === "reverse") m.emissiveIntensity = reverse;
      else if (m.name === "left") m.emissiveIntensity = left;
      else if (m.name === "right") m.emissiveIntensity = right;
    }
  }
}
export function preview(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setSize(740, 320, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 740 / 320, 0.1, 80);
  scene.environment = studio();
  scene.environmentIntensity = 0.52;
  const sun = new T.DirectionalLight(0xfff6e8, 1.32);
  sun.position.set(3, 6, -3);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0x444455, 1.05));
  let model: T.Group;
  return (index: number) => {
    if (model) {
      scene.remove(model);
      dispose(model);
    }
    model = vehicleMesh(index);
    scene.add(model);
    const s = cars[index];
    camera.position
      .set(5.24, 1.99, -4.66)
      .multiplyScalar((s.length + 1.6) / 5.87);
    camera.lookAt(0, s.height * 0.52, 0);
    renderer.render(scene, camera);
  };
}
