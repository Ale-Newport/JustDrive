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
      const f = t - b;
      const line = [
        [0, t],
        [0.65 * w, t - 0.015],
        [0.88 * w, t - 0.045],
        [0.98 * w, t - 0.14 * f],
        [w, t - 0.27 * f],
        [w, b + 0.25 * f],
        [0.94 * w, b + 0.035],
        [0.86 * w, b],
      ];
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
  const shoulder = [
    [-2.13, 0.685, 0.24, 0.715],
    [-2.09, 0.806, 0.175, 0.776],
    [-1.95, 0.87, 0.17, 0.81],
    [-1.68, 0.898, 0.16, 0.855],
    [-1.28, 0.92, 0.16, 0.902],
    [-0.95, 0.903, 0.16, 0.918],
    [-0.3, 0.882, 0.16, 0.938],
    [0.58, 0.89, 0.16, 0.963],
    [1.32, 0.924, 0.17, 0.995],
    [1.83, 0.898, 0.185, 1.008],
    [2.05, 0.81, 0.21, 0.97],
    [2.092, 0.699, 0.255, 0.88],
  ];
  // Cut the arches into the swept body. A gap above the tyre allows suspension
  // travel. The model is centred halfway between the two axles.
  const stations = new Set(shoulder.map((row) => row[0]));
  const centres = [axleZ(false), axleZ(true)];
  const archRadius = radius + 0.053;
  for (const z of centres)
    for (let k = 0; k <= 16; k++) {
      const u = z + (archRadius * Math.cos((Math.PI * k) / 16)) / scale.z;
      if (u > -2.13 && u < 2.092) stations.add(u);
    }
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
    return [z, blend(1) + (opening ? 0.012 : 0), bottom, blend(3)];
  };
  shell([...stations].sort((a, b) => a - b).map(sill), paint);
  add(black, 0, 0.235, 0, 1.25, 0.148, 3.54, 0.051);
  // Projected roof rails and pillars share vertices with the cabin loft.
  const end = [
    1.22, 1.22, 1.46, 1.42, 0.79, 1.49, 1.58, 0.63, 1.35, 0.76, 1.8, 1.63,
  ][index];
  const rear = saloon ? 1.65 : index === 10 ? 2.056 : 1.923;
  const { front, foot, roofH, bottom, top } = windscreenProfile(index);
  const roofW = index === 10 ? 0.8 : index === 7 ? 0.64 : wagon ? 0.75 : 0.714;
  const cabin = [
    [foot, 0.831, 0.862, bottom],
    [front - 0.1, roofW + 0.022, 0.872, top],
    [front, roofW, 0.874, roofH - 0.037],
    [(front + end) * 0.5, roofW + 0.008, 0.899, roofH],
    [end - 0.11, roofW, 0.913, roofH - 0.026],
    [end, roofW - 0.004, 0.918, roofH - 0.059],
    [rear, 0.818, 0.942, 1.003],
  ];
  shell(cabin, glass);
  shell(
    [
      [front - 0.042, roofW * 0.855, roofH - 0.095, roofH - 0.027],
      [front + 0.082, roofW * 0.93, roofH - 0.039, roofH + 0.008],
      [(front + end) * 0.5, roofW * 0.96, roofH - 0.022, roofH + 0.036],
      [end - 0.09, roofW * 0.94, roofH - 0.056, roofH + 0.007],
      [end + 0.034, roofW * 0.88, roofH - 0.088, roofH - 0.041],
    ],
    paint,
  );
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
    v.push(...a, ...b, ...c, ...a, ...c, ...d);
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
    for (let k = 1; k < cabin.length; k++) {
      const a = cabin[k - 1],
        b = cabin[k];
      const at = (p: number[], u: number, v: number) => [
        sign * (p[1] * u + 0.007),
        p[3] - v,
        p[0],
      ];
      ribbon(
        paint,
        at(a, 0.78, 0.024),
        at(b, 0.78, 0.024),
        at(b, 0.994, 0.085),
        at(a, 0.994, 0.085),
      );
      ribbon(
        rim,
        at(a, 0.994, 0.085),
        at(b, 0.994, 0.085),
        at(b, 0.997, 0.096),
        at(a, 0.997, 0.096),
      );
      const belt = (p: number[], dh: number) => [
        sign * (p[1] + 0.014),
        p[2] + dh,
        p[0],
      ];
      ribbon(
        black,
        belt(a, 0.062),
        belt(b, 0.062),
        belt(b, 0.082),
        belt(a, 0.082),
      );
    }
    const bar = (
      start: number,
      y: number,
      width: number,
      lower: number,
      top: number,
      w: number,
      m: T.Material,
    ) => {
      const outer = [
        [sign * width, y, start],
        [sign * (width - 0.01), y + 0.01, start + lower],
        [sign * (roofW + 0.01), roofH - 0.039, top + w],
        [sign * roofW, roofH - 0.038, top],
      ];
      const depth = m === black ? 0.049 : 0.117;
      const inner = outer.map(([x, y, z], i) => [
        x - sign * depth,
        y - (i < 2 ? 0.033 : 0.052),
        z + (i < 2 ? 0 : 0.036),
      ]);
      ribbon(m, outer[0], outer[1], outer[2], outer[3]);
      ribbon(black, inner[3], inner[2], inner[1], inner[0]);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        ribbon(
          j === 3 || j === 2 ? m : black,
          outer[j],
          inner[j],
          inner[k],
          outer[k],
        );
      }
    };
    bar(foot, 0.891, 0.819, 0.097, front - 0.106, 0.087, paint);
    bar(0.13, 0.918, roofW + 0.025, 0.12, 0.17, 0.095, black);
    bar(
      rear - (wagon ? 0.28 : 0.36),
      0.965,
      0.836,
      wagon ? 0.32 : 0.38,
      end - 0.14,
      0.177,
      paint,
    );
    if (wagon && index !== 10)
      bar(1, 0.951, roofW + 0.023, 0.087, 1, 0.082, black);
    if (index === 10)
      ribbon(
        paint,
        [sign * 0.838, 0.945, 0.375],
        [sign * 0.84, 0.965, rear],
        [sign * roofW, roofH - 0.071, end],
        [sign * (roofW + 0.012), roofH - 0.065, 0.38],
      );
    if (wagon && index !== 10) {
      add(black, sign * 0.59, 1.52, 0.51, 0.035, 0.038, 1.68, 0.016);
      for (const z of [-0.27, 1.29])
        add(black, sign * 0.59, 1.48, z, 0.046, 0.09, 0.113, 0.012);
    }
  }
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
  add(black, 0, 0.922, foot + 0.019, 1.49, 0.044, 0.069);
  add(black, 0, roofH - 0.074, front - 0.069, roofW * 1.728, 0.044, 0.078);
  // The lower lip follows the wheel arch instead of ending at the
  // width of the intake. The edge of the painted surround turns inwards.
  const nose = [
    [0, 2.174],
    [0.492, 2.174],
    [0.63, 2.16],
    [0.725, 2.139],
    [0.797, 2.103],
    [0.845, 2.033],
    [0.879, 1.947],
    [0.889, 1.819],
    [0.871, 1.755],
  ];
  const folds = [
    [0.141, 0.968, 0.05],
    [0.16, 0.997, 0],
    [0.191, 1, 0.005],
    [0.224, 0.989, 0.019],
    [0.246, 0.994, 0.013],
    [0.298, 1, 0.042],
    [0.486, 0.99, 0.065],
  ];
  for (const d of [-1, 1]) {
    const pt = (i: number, j: number) => {
      const [x, z] = nose[i],
        [y, k, a] = folds[j];
      return [d * k * x, y + 0.053 * Math.max(0, 2.08 - z), a - z];
    };
    for (let i = 1; i < nose.length; i++)
      for (let j = 1; j < folds.length; j++)
        ribbon(
          j <= 3 ? black : paint,
          pt(i - 1, j - 1),
          pt(i, j - 1),
          pt(i, j),
          pt(i - 1, j),
        );
    // Swept projector cowling and eyebrow. Change bevel at the corner
    // of the wing. Each strip shares its contour with the next.
    const lamps = [
      [0.46, -2.16, 0.667, 0.59],
      [0.544, -2.166, 0.703, 0.578],
      [0.694, -2.145, 0.718, 0.581],
      [0.772, -2.126, 0.728, 0.594],
      [0.838, -2.076, 0.745, 0.617],
      [0.868, -2.012, 0.752, 0.655],
      [0.875, -1.959, 0.747, 0.709],
    ];
    const lens = (i: number, f: number, depth: number) => {
      const [x, z, h, b] = lamps[i];
      return [d * x, b + f * (h - b), z + depth];
    };
    for (let i = 1; i < lamps.length; i++) {
      const strip = (m: T.Material, p: number, q: number, bias = 0) =>
        ribbon(
          m,
          lens(i - 1, p, bias),
          lens(i, p, bias),
          lens(i, q, bias),
          lens(i - 1, q, bias),
        );
      strip(black, 0, 1);
      strip(white, 0.76, 0.9, -0.005);
      strip(rim, 0.08, 0.14, -0.003);
      strip(paint, 1, 1.12, 0.001);
      ribbon(
        paint,
        lens(i - 1, 1.12, 0.001),
        lens(i, 1.12, 0.001),
        lens(i, 1, 0.082),
        lens(i - 1, 1, 0.082),
      );
    }
    for (const [x, z, r] of [
      [0.592, -2.167, 0.031],
      [0.692, -2.148, 0.037],
    ]) {
      for (const [m, rad, dz] of [
        [rim, r + 0.006, 0],
        [black, r, 0.003],
        [white, r * 0.69, 0.006],
      ] as const) {
        const lens = new T.Mesh(new T.CylinderGeometry(rad, rad, 0.012, 16), m);
        lens.rotation.order = "YXZ";
        lens.rotation.set(Math.PI / 2, -d * 0.2, 0);
        lens.position.set(x * d, 0.638, z - dz);
        g.add(lens);
      }
    }
  }
  add(black, 0, 0.376, -2.113, 1.13, 0.271, 0.095, 0.041);
  add(black, 0, 0.636, -2.114, 1.16, 0.124, 0.058, 0.025);
  add(rim, 0, 0.672, -2.149, 1.08, 0.015, 0.01);

  add(black, 0, 0.48, 2.135, 0.47, 0.133, 0.014, 0.006);
  add(plate, 0, 0.479, 2.143, 0.446, 0.113, 0.024, 0.01);
  add(plate, 0, 0.437, -2.167, 0.446, 0.109, 0.016, 0.009);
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
    frontPlate.position.set(0, 0.437, -2.181);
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
    const indicators = [-1, 1].map((d) => {
      const amber = mat("#764124", 0.3, 0.24);
      amber.name = d < 0 ? "left" : "right";
      amber.emissive.setHex(0xff8004);
      amber.emissiveIntensity = 0;
      add(
        amber,
        d * 0.82,
        0.64,
        -2.108,
        0.088,
        0.035,
        0.026,
        0.008,
      ).rotation.y = -d * 0.31;
      return amber;
    });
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
    add(rim, 0, 0.628, -2.151, 0.084, 0.08, 0.019, 0.008).rotation.z =
      Math.PI / 4;
    for (let k = 0; k < 4; k++)
      add(rim, 0, 0.278 + k * 0.047, -2.163, 1.01, 0.006, 0.003);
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
    for (let k = 0; k < 3; k++)
      bar(rim, 0.703, 0.311 + k * 0.046, -2.132, 0.17, 0.005, 0.006, 0, 0.24);
    bar(black, 0.795, 0.49, -2.105, 0.019, 0.019, 0.016, 0, -0.28);
    bar(black, 0.708, 0.361, -2.09, 0.218, 0.173, 0.069, 0, 0.24, 0, 0.03);
    if (!s.ev) {
      bar(rim, 0.548, 0.224, 2.157, 0.19, 0.059, 0.03, 0, 0.018, 0, 0.022);
      bar(black, 0.548, 0.224, 2.172, 0.163, 0.041, 0.016, 0, 0.018, 0, 0.016);
    }
    for (const x of [0.307, 0.51])
      bar(black, x, 0.363, 2.163, 0.019, 0.019, 0.012, 0, 0, 0, 0.008);
    // Keep the side repeater, seams and beltline on the swept skin. The
    // shoulders change both height and slope at the wheel arches.
    const flank = (y: number, z: number, stand = 0.004) => {
      const [, w, b, t] = sill(z),
        h = (t - y) / Math.max(0.001, t - b);
      let x = w;
      if (h < 0.27) x *= 1 - 0.02 * Math.min(1, (0.27 - h) / 0.13);
      if (h < 0.14)
        x -= 0.1 * w * clamp((0.14 - h) / (0.14 - 0.045 / (t - b)), 0, 1);
      if (h > 0.75)
        x -=
          0.06 *
          w *
          clamp((h - 0.75) / Math.max(0.01, 0.25 - 0.035 / (t - b)), 0, 1);
      return [d * (x + stand), y, z];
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
    bar(black, 0.929, 0.987, -0.774, 0.266, 0.052, 0.076);
    bar(paint, 1.033, 1.017, -0.764, 0.206, 0.103, 0.188, 0, 0, 0, 0.047);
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
      bar(black, 0.828, 0.943, 0.217, 0.022, 0.021, 2.484, -0.037);
      contour(rim, 0.658, -0.895, 0.882, 0.012, 0.052, 13, 0.004);
      contour(black, 0.647, -0.895, 0.882, 0.009, 0.052, 13, 0.004);
      for (const z of [0.059, 0.973]) {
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
      for (const z of [-0.868, 0.229, 1.132]) {
        let a = z;
        const lower = z > 1 ? sill(z)[2] + 0.025 : 0.29;
        for (let j = 0; j < 12; j++) {
          const v = (j + 1) / 12;
          const b = z + (z > 1 ? 0.058 : -0.037) * v;
          const y = lower + (0.85 - lower) * (v - 1 / 12),
            h = lower + (0.85 - lower) * v;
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
      bar(rim, 0.699, 0.381, -2.16, 0.153, 0.068, 0.017, 0, 0.255, 0, 0.014);
      bar(black, 0.699, 0.381, -2.172, 0.142, 0.06, 0.016, 0, 0.255, 0, 0.012);
      bar(
        fogLamp,
        0.699,
        0.381,
        -2.182,
        0.13,
        0.043,
        0.012,
        0,
        0.255,
        0,
        0.009,
      );
      bar(black, 0.51, 0.89, -1.333, 0.008, 0.008, 0.576, -0.116);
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
      wheel.rotation.z = Math.PI / 2;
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
        mesh.position.y = -d * y;
        wheel.add(mesh);
      };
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
      disk(0.071, 0.262, rim, 0);
      disk(0.041, 0.276, black, 0);
      disk(0.028, 0.28, rim, 0);
      if (!lite) {
        disk(0.185, 0.252, mat("#63656a", 0.64, 0.52), 0);
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * Math.PI * 2;
          const nut = new T.Mesh(
            new T.CylinderGeometry(0.008, 0.008, 0.01, 6),
            black,
          );
          nut.position.set(
            Math.sin(a) * 0.053,
            -d * 0.134,
            Math.cos(a) * 0.053,
          );
          wheel.add(nut);
        }
      }
      const spokes = [7, 7, 5, 5, 9, 6, 6, 10, 5, 8, 6, 7][index];
      for (let j = 0; j < spokes; j++) {
        const spoke = new T.Group();
        spoke.rotation.y = (j * Math.PI * 2) / spokes;
        wheel.add(spoke);
        box(spoke, rim, 0.14, -d * 0.13, 0, 0.178, 0.018, 0.033).rotation.y =
          0.24;
        if (!lite)
          box(
            spoke,
            rim,
            0.155,
            -d * 0.132,
            0.032,
            0.144,
            0.02,
            0.014,
          ).rotation.y = -0.16;
      }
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
        // Keep the outside tyre cylinder as the reference surface. Combine
        // all the repeated spokes, bolts and trim in rotating wheel space.
        const first = wheel.children[0],
          byFinish = new Map<T.Material, T.BufferGeometry[]>();
        for (const child of wheel.children) child.updateMatrixWorld(true);
        wheel.traverse((o) => {
          if (!(o instanceof T.Mesh) || o === first) return;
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
        wheel.add(first);
        first.castShadow = first.receiveShadow = true;
        for (const [finish, parts] of byFinish) {
          const mesh = new T.Mesh(mergeGeometries(parts), finish);
          mesh.castShadow = mesh.receiveShadow = true;
          wheel.add(mesh);
        }
      }
      const arch = new T.Mesh(
        new T.TorusGeometry(archRadius, 0.018, 5, lite ? 16 : 32, Math.PI),
        black,
      );
      arch.rotation.y = Math.PI / 2;
      arch.scale.set(1 / scale.z, 1 / scale.y, 1);
      arch.position.set(d * 0.911, hubHeight, pivot.position.z);
      g.add(arch);
      const liner = new T.Mesh(
        new T.CylinderGeometry(
          archRadius,
          archRadius,
          0.025,
          24,
          1,
          false,
          0,
          Math.PI,
        ),
        black,
      );
      liner.rotation.z = Math.PI / 2;
      liner.scale.set(1 / scale.y, 1, 1 / scale.z);
      liner.position.set(d * 0.68, hubHeight, pivot.position.z);
      g.add(liner);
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
      parts.push(geo);
      groups.set(o.material, parts);
    }
  });
  const car = new T.Group();
  for (const [m, parts] of groups) {
    const mesh = new T.Mesh(mergeGeometries(parts), m);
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
  const curvature =
    p.wheel !== undefined
      ? Math.tan(p.wheel) / s.base
      : continuous
        ? clamp(turn / ds, -0.19, 0.19)
        : 0;
  for (const node of model.children) {
    if (!node.name.startsWith("tyre")) continue;
    const i = Number(node.name[4]);
    const lateral = ((i % 2 ? 1 : -1) * s.track) / 2;
    const forward = 1 - curvature * lateral,
      side = i < 2 ? curvature * s.base : 0;
    const knuckle = node.children[0],
      tyre = knuckle.children[0];
    knuckle.rotation.y = -Math.atan2(side, forward);
    tyre.rotation.order = "ZXY";
    if (p.chassis) tyre.rotation.y = -p.chassis.rotation[i];
    else if (ds > 0.0001 || !last)
      tyre.rotation.y = continuous
        ? (tyre.rotation.y - (ds * Math.hypot(forward, side)) / s.wheel) %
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
) {
  for (const node of model.children) {
    if (node.name.startsWith("tyre")) {
      const t = c?.tyres?.[Number(node.name[4])];
      if (!t) continue;
      const knuckle = node.children[0],
        tyre = knuckle.children[0];
      knuckle.rotation.y = -t.steer;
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
      if (m.name === "reverse")
        m.emissiveIntensity = c?.gear === -1 && c.on ? 3.6 : 0;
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
