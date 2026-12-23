import { tyrePath, wheelPath } from "../../core/traffic-ride.ts";
import { Casing } from "./tyre.ts";
import { greenhouse } from "./canopy-car.ts";
import { frontBody, join, joinWidth, noseHeight } from "./front.ts";
import { tailgate } from "./tail.ts";
import { cabinInsert } from "./cabin-insert.ts";
import { windscreenProfile } from "../../core/body.ts";
import { angle, clamp, distance, type Pose } from "../../core/network.ts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cars, type Vehicle } from "../../core/vehicle.ts";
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

export function vehicleMesh(
  index: number,
  lite = false,
  rolling = false,
  serial = index,
  travel?: readonly number[],
  occupied = !lite || rolling,
) {
  const s = cars[index],
    g = new T.Group();
  const mat = (color: string, metalness = 0.1, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const scale = new T.Vector3(s.width / 1.8, s.height / 1.46, s.length / 4.27);
  const axleZ = (rear: boolean) => (s.base * (rear ? 0.5 : -0.5)) / scale.z;
  const radius = s.wheel,
    hubHeight = (radius - 0.017) / scale.y;
  const variant = Math.abs(31 * serial + 73 * index);
  const paint = lite
      ? mat(trafficColor(index, variant), 0.48, 0.225)
      : new T.MeshPhysicalMaterial({
          color: s.color,
          metalness: 0.48,
          roughness: 0.245,
          clearcoat: 1,
          clearcoatRoughness: 0.11,
        }),
    glass = mat("#18303c", 0.36, 0.09),
    rubber = mat("#131518", 0, 0.86),
    black = mat("#090d13"),
    rim = mat("#acb2be", 0.77, 0.25),
    white = mat("#d6edff"),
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
  // Swept sections in metres. Local forward is negative Z.
  function shell(profile: number[][], m: T.Material) {
    const arr: number[] = [],
      inds: number[] = [];
    profile.forEach(([z, w, b, t], j) => {
      // A cutout in the lower panel must not move either of the
      // shoulder creases up the door. Keep the upper tooling fixed.
      const line = [
        [0, t],
        [0.65 * w, t - 0.015],
        [0.88 * w, t - 0.045],
        [0.967 * w, t - 0.083],
        [0.992 * w, t - 0.119],
      ];
      for (const depth of [0, 0.42, 0.8, 1]) {
        const y = T.MathUtils.lerp(t - 0.15, b, depth);
        line.push([panelWidth(y, w, t), y]);
      }
      line.push([0.85 * w, b - 0.006]);
      const ring = [
        ...line,
        ...line
          .slice(1)
          .reverse()
          .map(([x, y]) => [-x, y]),
      ];
      // Share the centreline vertex between both flanks. A duplicate
      // produces a normal discontinuity down the roof and rear window.
      const stride = ring.length;
      for (let i = 0; i < stride; i++) {
        arr.push(ring[i][0], ring[i][1], z);
        const u = stride * j + i,
          v = stride * j + ((i + 1) % stride);
        if (j) inds.push(u - stride, u, v, v, v - stride, u - stride);
        if (i > 0 && i < stride - 1 && j === 0) inds.push(0, i, i + 1);
        if (i > 0 && i < stride - 1 && j === profile.length - 1)
          inds.push(j * stride, v, u);
      }
    });
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
    geom.setIndex(inds);
    geom.computeVertexNormals();
    m.side = T.DoubleSide;
    g.add(new T.Mesh(geom, m));
  }
  const hood = noseHeight(index);
  const shoulder = [
    [join, joinWidth, 0.16, hood],
    [-1.68, 0.889, 0.16, hood + (0.933 - hood) * 0.31],
    [-1.28, 0.899, 0.16, hood + (0.933 - hood) * 0.79],
    [-0.95, 0.889, 0.16, 0.924],
    [-0.3, 0.882, 0.16, 0.938],
    [0.58, 0.89, 0.16, 0.963],
    [1.32, 0.899, 0.17, 0.995],
    [1.83, 0.898, 0.185, 1.008],
    [2.05, 0.81, 0.21, 0.97],
    [2.092, 0.699, 0.255, 0.88],
  ];
  // Cut the arches into the swept body. A gap above the tyre allows suspension
  // travel. The model is centred halfway between the two axles.
  const stations = new Set(shoulder.map((row) => row[0]));
  const centres = [axleZ(false), axleZ(true)];
  const archRadius = radius + 0.053;
  const archSteps = lite ? 16 : 32;
  for (const z of centres) {
    for (let k = 0; k <= archSteps; k++) {
      const u =
        z + (archRadius * Math.cos((Math.PI * k) / archSteps)) / scale.z;
      if (u > join && u < 2.092) stations.add(u);
    }
    for (const sign of [-1, 1]) {
      const u = z + (sign * (archRadius + 0.002)) / scale.z;
      if (u > join && u < 2.092) stations.add(u);
    }
  }
  const panelWidth = (y: number, w: number, t: number) => {
    const h = t - y;
    if (h < 0.083) return w * (0.88 + 0.087 * clamp((h - 0.045) / 0.038, 0, 1));
    if (h < 0.119) return w * (0.967 + (0.025 * (h - 0.083)) / 0.036);
    if (h < 0.15) return w * (0.992 + (0.008 * (h - 0.119)) / 0.031);
    return w * (1 - 0.028 * clamp((0.52 - y) / 0.36, 0, 1) ** 2);
  };
  const sill = (z: number) => {
    const i = Math.max(
      1,
      shoulder.findIndex((pt) => pt[0] >= z),
    );
    const a = shoulder[i - 1],
      b = shoulder[i],
      t = (z - a[0]) / (b[0] - a[0]);
    const blend = (k: number) => a[k] + (b[k] - a[k]) * t;
    const dist = Math.min(...centres.map((u) => Math.abs(u - z))) * scale.z;
    const opening = dist <= archRadius + 0.0001;
    const bottom = opening
      ? hubHeight +
        Math.sqrt(Math.max(0, archRadius ** 2 - dist ** 2)) / scale.y
      : blend(2);
    return [z, blend(1), bottom, blend(3)];
  };
  shell([...stations].sort((a, b) => a - b).map(sill), paint);
  add(black, 0, 0.235, 0, 1.25, 0.148, 3.54, 0.051);
  // Projected roof rails and pillars share vertices with the cabin loft.
  const { foot, roofH, end, rear, roofW, pillar } = windscreenProfile(index);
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
  // Wrap the rear bumper with one continuous surface. Keep adjoining
  // strips on the same perimeter so the corners meet at the waistline.
  const contour = [
    [0, 2.158],
    [0.58, 2.158],
    [0.686, 2.144],
    [0.757, 2.116],
    [0.802, 2.079],
    [0.837, 2.024],
    [0.868, 1.951],
    [0.882, 1.861],
    [0.856, 1.772],
  ];
  const bands = [
    [0.158, 0.934, 0.062],
    [0.179, 0.98, 0.014],
    [0.221, 0.989, 0.005],
    [0.293, 1, 0.004],
    [0.355, 1, 0],
    [0.399, 0.995, 0.008],
    [0.408, 0.97, 0.061],
  ];
  for (const sign of [-1, 1]) {
    const pt = (i: number, j: number) => {
      const [x, z] = contour[i],
        [h, scale, depth] = bands[j];
      return [sign * x * scale, h + 0.034 * Math.max(0, 2.09 - z), z - depth];
    };
    for (let i = 1; i < contour.length; i++)
      for (let j = 1; j < bands.length; j++)
        ribbon(
          j <= 3 ? black : paint,
          pt(i - 1, j - 1),
          pt(i, j - 1),
          pt(i, j),
          pt(i - 1, j),
        );
  }
  greenhouse(index, g, ribbon, glass, paint, black, rim, lite);
  if (!saloon) {
    // Rolled edge of the roof spoiler. The face drops towards the pillars.
    const wing = (u: number, h: number, z: number) => [
      roofW * u,
      roofH + h - 0.048 * u * u,
      end + z - 0.06 * u * u,
    ];
    for (let j = -8; j < 8; j++) {
      const a = j / 8,
        b = (j + 1) / 8;
      ribbon(
        paint,
        wing(a, -0.009, -0.15),
        wing(b, -0.009, -0.15),
        wing(b, -0.021, 0.132),
        wing(a, -0.021, 0.132),
      );
      ribbon(
        paint,
        wing(a, -0.021, 0.132),
        wing(b, -0.021, 0.132),
        wing(b, -0.05, 0.126),
        wing(a, -0.05, 0.126),
      );
      ribbon(
        black,
        wing(a, -0.05, 0.126),
        wing(b, -0.05, 0.126),
        wing(b, -0.088, 0.118),
        wing(a, -0.088, 0.118),
      );
      ribbon(
        black,
        wing(a, -0.088, 0.118),
        wing(b, -0.088, 0.118),
        wing(b, -0.076, -0.086),
        wing(a, -0.076, -0.086),
      );
    }
  }
  const indicators = [-1, 1].map((d) => {
    const amber = mat("#794225", 0.3, 0.24);
    amber.name = d < 0 ? "left" : "right";
    amber.emissive.setHex(0xff8004);
    amber.emissiveIntensity = 0;
    return amber;
  });
  frontBody(
    index,
    g,
    ribbon,
    paint,
    black,
    rim,
    white,
    fogLamp,
    indicators,
    lite,
  );
  add(black, 0, 0.48, 2.135, 0.47, 0.133, 0.014, 0.006);
  add(plate, 0, 0.479, 2.143, 0.446, 0.113, 0.024, 0.01);
  const plateHeight = [
    0.413, 0.394, 0.364, 0.416, 0.36, 0.352, 0.335, 0.317, 0.32, 0.282, 0.351,
    0.365,
  ][index];
  add(black, 0, plateHeight, -2.122, 0.481, 0.127, 0.011, 0.004);
  add(plate, 0, plateHeight, -2.13, 0.454, 0.113, 0.008, 0.003);
  if (typeof document !== "undefined") {
    const tex = registration(index, lite, variant);
    const plate = new T.Mesh(
      new T.PlaneGeometry(0.436, 0.107),
      new T.MeshStandardMaterial({ map: tex }),
    );
    plate.material.name = "registration";
    plate.position.set(0, 0.481, 2.157);
    g.add(plate);
    const frontPlate = plate.clone();
    frontPlate.rotation.y = Math.PI;
    frontPlate.position.set(0, plateHeight, -2.135);
    g.add(frontPlate);
  }
  {
    // Trace the heated rear window and its seals on the same ruled
    // surface as the glass. The hatch angle varies by body style.
    const hatch = (u: number, v: number, depth: number) => {
      const h = roofH - 0.059;
      const w = (roofW - 0.004) * (1 - v) + v * 0.818;
      return [
        u * w,
        h + (1.003 - h) * v - (0.015 * Math.abs(u)) / 0.65 + depth,
        rear * v + end * (1 - v) + depth * 0.75,
      ];
    };
    // Painted C pillars wrap into the rear glass with a narrow seal.
    for (const sign of [-1, 1]) {
      for (const [a, b, m, d] of [
        [0.725, 0.77, black, 0.012],
        [0.77, 1.015, paint, 0.015],
      ] as const) {
        ribbon(
          m,
          hatch(sign * a, 0.014, d),
          hatch(sign * b, 0.014, d),
          hatch(sign * b, 0.972, d),
          hatch(sign * a, 0.972, d),
        );
      }
    }
    const trim = (
      v: number,
      height: number,
      span: number,
      depth: number,
      m: T.Material,
    ) => {
      for (const s of [-1, 1])
        ribbon(
          m,
          hatch(0, v, depth),
          hatch(s * span, v, depth),
          hatch(s * span, v + height, depth),
          hatch(0, v + height, depth),
        );
    };
    trim(0.877, 0.093, 0.82, 0.014, black);
    trim(0.043, 0.031, 0.8, 0.013, black);
    for (let i = 0; i < (lite ? 5 : 9); i++)
      trim(0.16 + (lite ? 0.134 : 0.075) * i, 0.0027, 0.67, 0.006, black);
    if (!saloon) {
      const arm = hatch(0.05, 0.817, 0.029);
      add(black, arm[0], arm[1], arm[2], 0.54, 0.014, 0.026).rotation.y =
        -0.065;
      const pivot = hatch(0.31, 0.91, 0.036);
      add(black, pivot[0], pivot[1], pivot[2], 0.088, 0.032, 0.038, 0.009);
      ribbon(
        black,
        hatch(0.06, 0.815, 0.034),
        hatch(0.07, 0.84, 0.034),
        hatch(0.33, 0.922, 0.036),
        hatch(0.29, 0.877, 0.036),
      );
    }
    g.add(
      tailgate(
        index,
        wagon,
        saloon,
        paint,
        black,
        rim,
        red,
        reversing,
        indicators,
        ribbon,
      ),
    );
    // A hollow metal badge with the hatch colour visible between the bars.
    for (const d of [-1, 1])
      for (const v of [-1, 1]) {
        add(
          rim,
          0.025 * d,
          0.762 + 0.024 * v,
          2.168,
          0.078,
          0.011,
          0.011,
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
      saloon ? 1.037 : roofH - 0.072,
      saloon ? rear - 0.047 : end + 0.13,
      0.53,
      0.024,
      0.026,
      0.007,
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
      a = 0,
      b = 0,
      c = 0,
      r = 0.009,
    ) => {
      const part = add(m, x * d, y, z, w, h, l, r);
      part.rotation.set(a, b * d, c * d);
      return part;
    };
    if (!s.ev) {
      bar(rim, 0.548, 0.224, 2.157, 0.19, 0.059, 0.03, 0, 0.018, 0, 0.022);
      bar(black, 0.548, 0.224, 2.172, 0.163, 0.041, 0.016, 0, 0.018, 0, 0.016);
    }
    for (const x of [0.307, 0.51])
      bar(black, x, 0.363, 2.163, 0.019, 0.019, 0.012, 0, 0, 0, 0.008);
    // Keep the side repeater, seams and beltline on the swept skin. The
    // shoulders change both height and slope at the wheel arches.
    const flank = (y: number, z: number, stand = 0.004) => {
      const [, w, , t] = sill(z);
      return [d * (panelWidth(y, w, t) + stand), y, z];
    };
    const contour = (
      m: T.Material,
      y: number,
      z: number,
      end: number,
      height: number,
      slope: number,
      segments: number,
      stand: number,
    ) => {
      for (let j = 0; j < segments; j++) {
        const a = z + ((end - z) * j) / segments,
          b = z + ((end - z) * (j + 1)) / segments;
        const low = y + (a - z) * slope,
          high = y + (b - z) * slope;
        ribbon(
          m,
          flank(low, a, stand),
          flank(high, b, stand),
          flank(high + height, b, stand),
          flank(low + height, a, stand),
        );
      }
    };
    // The stalk starts at the base of each A pillar. Use a dark bezel
    // around the reflective insert, plus a recessed strip for the repeater.
    const mirrorZ = foot + 0.265,
      mirrorH = index === 10 ? 0.112 : 0.066;
    bar(black, 0.912, 0.963, mirrorZ, 0.247, 0.043, 0.082, 0, 0.24, 0.253);
    const stalk = (a: number, j: number): number[] => {
      const [x, y, z, rx, ry] = [
        [0.99, 1.001, -0.109, 0.032, 0.02],
        [1.002, 1.014, -0.074, 0.095, mirrorH * 0.76],
        [1.009, 1.012, 0.011, 0.115, mirrorH],
        [1.005, 1.009, 0.063, 0.109, mirrorH * 0.923],
        [1.005, 1.008, 0.067, 0.095, mirrorH * 0.724],
        [1.005, 1.008, 0.059, 0, 0],
      ][j];
      const u = Math.cos(a),
        v = Math.sin(a);
      return [
        d * (x + rx * u),
        y + v * ry * (1 - 0.114 * u),
        mirrorZ + z - (0.02 * u * rx) / 0.115,
      ];
    };
    const pieces = lite ? 10 : 20;
    for (let i = 0; i < pieces; i++) {
      const a = (i * Math.PI * 2) / pieces,
        b = ((i + 1) * Math.PI * 2) / pieces;
      for (let j = 0; j < 5; j++)
        ribbon(
          j === 4 ? rim : j >= 2 || i > pieces * 0.53 ? black : paint,
          stalk(a, j),
          stalk(b, j),
          stalk(b, j + 1),
          stalk(a, j + 1),
        );
      ribbon(
        paint,
        stalk(a, 0),
        stalk(b, 0),
        [d * 0.99, 1.001, mirrorZ - 0.109],
        [d * 0.99, 1.001, mirrorZ - 0.109],
      );
    }
    bar(
      indicators[d < 0 ? 0 : 1],
      1.087,
      1.003,
      mirrorZ - 0.057,
      0.057,
      0.011,
      0.013,
      0,
      -0.52,
    );

    bar(
      black,
      0.885,
      0.216,
      (centres[0] + centres[1]) / 2,
      0.057,
      0.105,
      (s.base - archRadius * 2) / scale.z,
    );
    {
      const twoDoors = index === 2 || index === 7;
      const van = index === 10;
      const seam = pillar + 0.053;
      const slope = index === 7 ? 0.108 : index === 10 ? 0.019 : 0.053;
      const y0 = van ? 0.664 : index === 7 ? 0.532 : 0.657;
      contour(van ? black : paint, y0, -0.877, 1.19, 0.018, slope, 21, 0.009);
      contour(black, y0 - 0.006, -0.877, 1.19, 0.006, slope, 21, 0.009);
      if (van) {
        contour(black, 0.716, 0.494, 1.777, 0.035, 0.02, 16, 0.014);
        contour(rim, 0.727, 0.494, 1.777, 0.01, 0.02, 16, 0.017);
      }
      if (wagon) {
        contour(black, 0.248, -0.876, 0.867, 0.091, 0.012, 21, 0.009);
        contour(
          index === 10 ? black : rim,
          0.343,
          -0.876,
          0.867,
          0.014,
          0.012,
          21,
          0.012,
        );
      }
      for (const z of twoDoors
        ? [seam - 0.162]
        : [seam - 0.166, van ? 0.452 : 0.979]) {
        const y = 0.795 + 0.039 * z;
        const x = Math.abs(flank(y, z)[0]);
        bar(
          black,
          x,
          y,
          z,
          0.024,
          0.041,
          0.155,
          0,
          z > 0.5 ? 0.055 : 0,
          0,
          0.014,
        );
        bar(
          paint,
          x + 0.016,
          y + 0.008,
          z,
          0.029,
          0.028,
          0.157,
          0,
          z > 0.5 ? 0.055 : 0,
          0,
          0.013,
        );
      }
      for (const z of twoDoors
        ? [-0.88, seam]
        : [-0.88, seam, van ? 1.202 : 1.142]) {
        let a = z;
        const lower = z > 1 ? sill(z)[2] + 0.025 : wagon ? 0.344 : 0.269;
        for (let j = 0; j < 12; j++) {
          const v = (j + 1) / 12;
          const b = z + (z > 1 ? 0.058 : -0.037) * v;
          const belt = 0.903 + z * 0.024;
          const y = lower + (belt - lower) * (v - 1 / 12),
            h = lower + (belt - lower) * v;
          ribbon(
            black,
            flank(y, a),
            flank(y, a + 0.008),
            flank(h, b + 0.008),
            flank(h, b),
          );
          a = b;
        }
      }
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
        const iron = mat("#797c7c", 0.76, 0.48);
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
      const trim = wagon ? 0.038 : 0.014;
      const rimPoint = (i: number, dr: number, out: number, inner = false) => {
        const a = clamp(i / archSteps, 0, 1) * Math.PI;
        const z = wheelZ + (Math.cos(a) * (archRadius + dr)) / scale.z;
        const [, w, , t] = sill(z);
        const y =
          i < 0 || i > archSteps
            ? e > 0
              ? 0.176
              : 0.16
            : hubHeight + (Math.sin(a) * (archRadius + dr)) / scale.y;
        const x = inner ? 0.55 : panelWidth(y, w, t) + out;
        return [d * x, y, z];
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
        sweep(wagon ? black : paint, trim, 0.003, 0.004, 0.013);
        sweep(black, 0.004, 0.013, -0.008, 0.009);
        sweep(black, -0.008, 0.009, -0.01, 0, true);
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
    mesh.computeVertexNormals();
    m.side = T.DoubleSide;
    g.add(new T.Mesh(mesh, m));
  }
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  g.updateMatrixWorld();
  g.traverse((o) => {
    if (o instanceof T.Mesh) {
      const parts = groups.get(o.material) || [];
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      if (!o.material.map) geo.deleteAttribute("uv");
      geo.applyMatrix4(o.matrixWorld);
      // Fit the rear trim inside the simulated overhang. Blend the rear
      // fascia into the last section behind the tyres, preserving plate
      // clearances and the normals of the curved corners.
      const pos = geo.getAttribute("position"),
        normals = geo.getAttribute("normal");
      const normal = new T.Vector3();
      for (let j = 0; j < pos.count; j++) {
        const z = pos.getZ(j);
        if (z <= 1.86) continue;
        const t = Math.min(1, (z - 1.86) / 0.24);
        const inset = 0.0465;
        pos.setZ(j, z - inset * t * t * (3 - 2 * t));
        if (t < 1) {
          normal.fromBufferAttribute(normals, j);
          normal.z /= 1 - (inset * 6 * t * (1 - t)) / 0.24;
          normal.normalize();
          normals.setXYZ(j, normal.x, normal.y, normal.z);
        }
      }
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
    mesh.castShadow = m !== glass;
    mesh.receiveShadow = true;
    car.add(mesh);
  }
  if (axles.length) car.add(...axles);
  car.add(cabinInsert(index, occupied, variant));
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
  for (const node of model.children) {
    if (node.name.startsWith("tyre")) {
      const t = c?.tyres?.[Number(node.name[4])];
      if (!t) continue;
      const knuckle = node.children[0],
        tyre = knuckle.children[0];
      knuckle.rotation.set(0, -t.steer, 0);
      const casing = knuckle.children[1];
      if (casing instanceof Casing) casing.roll(t.angle, t.load);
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
      if (m.name === "brake")
        m.emissiveIntensity =
          (brake ? 6.6 : lights ? 0.57 : 0) * (c?.electrical?.intensity ?? 1);
      if (m.name === "stop" || m.name === "brakeGuide")
        m.emissiveIntensity = brake ? 5 * (c?.electrical?.intensity ?? 1) : 0;
      if (m.name === "head")
        m.emissiveIntensity = lights
          ? 3 * (c?.electrical?.intensity ?? 1)
          : 0.08;
      if (m.name === "fog")
        m.emissiveIntensity =
          lights && fog ? 4.5 * (c?.electrical?.intensity ?? 1) : 0;
      if (m.name === "reverse") m.emissiveIntensity = reversing ? 3.6 : 0;
      if (m.name === "left" || m.name === "right")
        m.emissiveIntensity =
          turn === 2 || turn === (m.name === "left" ? -1 : 1) ? 4 : 0;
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
