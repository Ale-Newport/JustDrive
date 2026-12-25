import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { windscreenProfile } from "../../core/body.ts";

type XYZ = [number, number, number];

// Exterior views and other cars. All interior trim and the occupant use
// a single opaque depth pass. Positions are in the unscaled body loft.
export function cabinInsert(index: number, occupied: boolean, variant: number) {
  const { roofH, front, foot, rear } = windscreenProfile(index);
  const parts: T.BufferGeometry[] = [];
  const trim = 0x202126,
    cloth = [0x42454a, 0x645951, 0x393e47, 0x434448][variant % 4];
  function put(g: T.BufferGeometry, color: number, pos: XYZ, pitch = 0) {
    g.rotateX(pitch).translate(...pos);
    const p = g.getAttribute("position");
    const c = new T.Color(color),
      rgb = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const light = 0.26 + 0.69 * T.MathUtils.smoothstep(p.getY(i), 0.84, 1.23);
      rgb.set([light * c.r, light * c.g, light * c.b], 3 * i);
    }
    g.deleteAttribute("uv");
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  const box = (c: number, p: XYZ, size: XYZ, pitch = 0) =>
    put(new T.BoxGeometry(...size), c, p, pitch);
  const round = (c: number, p: XYZ, size: XYZ, pitch = 0) =>
    put(new T.SphereGeometry(1, 10, 7).scale(...size), c, p, pitch);
  function bar(c: number, a: XYZ, b: XYZ, r: number, end = r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      v.clone().normalize(),
    );
    put(new T.CylinderGeometry(end, r, v.length(), 7).applyQuaternion(q), c, [
      a[0] + v.x / 2,
      a[1] + v.y / 2,
      a[2] + v.z / 2,
    ]);
  }
  // Loft the side bolsters, shoulders and padded head restraints.
  function pad(
    x: number,
    z: number,
    y: number,
    w: number,
    h: number,
    l: number,
    tilt: number,
  ) {
    const verts: number[] = [],
      tri: number[] = [];
    for (const [k, s] of [
      [0, 0.77],
      [0.13, 1],
      [0.73, 0.98],
      [0.92, 0.88],
      [1, 0.65],
    ]) {
      const first = verts.length / 3;
      for (let j = 0; j < 12; j++) {
        const a = (Math.PI * j) / 6,
          exp = (u: number) => Math.sign(u) * Math.sqrt(Math.abs(u));
        verts.push(
          x + s * w * exp(Math.cos(a)),
          y + h * k,
          z + tilt * k + s * l * exp(Math.sin(a)),
        );
        const i = first + j,
          b = first + ((j + 1) % 12);
        if (first) tri.push(i - 12, i, b, b, b - 12, i - 12);
        if (k === 1 && j > 0 && j < 11) tri.push(first, b, i);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setIndex(tri);
    g.computeVertexNormals();
    put(g, cloth, [0, 0, 0]);
  }
  for (const d of [-1, 1]) {
    const x = 0.36 * d;
    pad(x, 0.071, 0.746, 0.255, 0.374, 0.105, 0.112);
    for (const k of [-1, 1])
      bar(
        0x9ca3a7,
        [x + 0.067 * k, 1.09, 0.178],
        [x + 0.067 * k, 1.189, 0.202],
        0.008,
      );
    pad(x, 0.183, 1.152, 0.142, 0.169, 0.085, 0.043);
    if (index !== 10) {
      const top =
        index === 7 ? 1.124 : index === 4 || index === 9 ? 1.176 : 1.209;
      pad(d * 0.426, 1.006, top - 0.154, 0.137, 0.154, 0.074, 0.035);
    }
    box(trim, [d * 0.686, 0.907, 0.2], [0.076, 0.086, 1.64]);
  }
  if (index === 10) box(trim, [0, 1.104, 0.384], [1.423, 0.49, 0.032]);
  else box(cloth, [0, 0.919, 1.024], [1.345, 0.251, 0.166], 0.23);
  // The parcel shelf covers the bodywork, which rises to 1.008 behind it.
  const shelf = [1.02, rear - 0.035];
  box(
    trim,
    [0, 0.99, (shelf[0] + shelf[1]) / 2],
    [1.372, 0.052, shelf[1] - shelf[0]],
  );
  box(trim, [0, 0.907, (foot - 0.41) / 2], [1.392, 0.086, -foot - 0.41]);
  round(trim, [-0.36, 0.931, -0.679], [0.222, 0.088, 0.173]);
  box(trim, [0, roofH - 0.153, front + 0.011], [0.218, 0.059, 0.038], 0.17);
  bar(
    trim,
    [0, roofH - 0.075, front + 0.025],
    [0, roofH - 0.153, front + 0.011],
    0.012,
  );
  const wheel: XYZ = [-0.36, 1.005, -0.405];
  put(new T.TorusGeometry(0.166, 0.015, 6, 24), trim, wheel, -0.39);
  box(trim, wheel, [0.315, 0.036, 0.025], -0.39);
  round(trim, wheel, [0.079, 0.066, 0.032], -0.39);
  let beltStart = 0;
  if (occupied) {
    const shirt = [0x495969, 0x92674e, 0x695a62, 0x355553][(variant >> 1) % 4];
    const skin = [0xb38970, 0x835945, 0xb18a73, 0x956956][variant % 4];
    const hair = [0x33231d, 0x51453b, 0x211c1b][variant % 3];
    round(shirt, [-0.36, 0.912, -0.039], [0.224, 0.23, 0.119], 0.25);
    bar(skin, [-0.36, 1.07, -0.002], [-0.36, 1.18, -0.034], 0.067, 0.058);
    round(skin, [-0.36, 1.212, -0.049], [0.09, 0.124, 0.103], -0.12);
    round(hair, [-0.36, 1.256, -0.027], [0.096, 0.092, 0.102], -0.16);
    round(skin, [-0.36, 1.202, -0.147], [0.017, 0.023, 0.014]);
    for (const d of [-1, 1]) {
      const x = -0.36 + d * 0.156,
        elbow: XYZ = [-0.36 + d * 0.222, 0.903, -0.203];
      round(skin, [-0.36 + d * 0.088, 1.203, -0.034], [0.013, 0.028, 0.017]);
      bar(shirt, [-0.36 + d * 0.163, 1.031, -0.04], elbow, 0.07, 0.049);
      const hand: XYZ = [x, 1.052, -0.416];
      bar(shirt, elbow, hand, 0.051, 0.035);
      round(skin, hand, [0.039, 0.044, 0.038]);
    }
    beltStart = parts.reduce((sum, g) => sum + g.attributes.position.count, 0);
    bar(trim, [-0.531, 1.08, -0.104], [-0.253, 0.876, -0.201], 0.018);
  }
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.89,
  });
  material.name = "upholstery";
  const mesh = new T.Mesh(mergeGeometries(parts), material);
  mesh.name = occupied ? "occupied" : "vacant";
  mesh.userData.beltStart = beltStart;
  mesh.receiveShadow = true;
  return mesh;
}
