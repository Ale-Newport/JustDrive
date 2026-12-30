import * as T from "three";
import { box } from "./car.ts";
import { compactTrim, decal, leather } from "./cockpit.ts";

type Materials = {
  dark: T.Material;
  trim: T.Material;
  inlay: T.Material;
  chrome: T.Material;
  accent: T.Material;
};
// Surface that keeps one side profile, given as heights and depths from the
// windscreen towards the driver, along the width of the car.
function loft(profile: [number, number][], from: number, to: number) {
  const pts = new T.SplineCurve(
      profile.map(([y, z]) => new T.Vector2(y, z)),
    ).getPoints(profile.length * 7),
    pos: number[] = [],
    index: number[] = [];
  pts.forEach((p, j) => {
    for (const x of [from, to]) pos.push(x, p.x, p.y);
    if (j) index.push(2 * j - 2, 2 * j, 2 * j - 1, 2 * j - 1, 2 * j, 2 * j + 1);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
export function rounded(w: number, h: number, r: number, path: T.Path) {
  const x = w / 2,
    y = h / 2;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2);
  path.lineTo(-x + r, y);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  path.lineTo(-x, -y + r);
  path.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI);
  return path;
}
// Frame with a rounded opening, as deep as given behind its front.
function frame(
  parent: T.Object3D,
  mat: T.Material,
  at: [number, number, number],
  w: number,
  h: number,
  r: number,
  edge: number,
  depth: number,
) {
  const shape = rounded(w, h, r, new T.Shape()) as T.Shape;
  shape.holes.push(
    rounded(
      w - 2 * edge,
      h - 2 * edge,
      Math.max(0.002, r - edge),
      new T.Path(),
    ),
  );
  const mesh = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize: 0.0012,
      bevelThickness: 0.0015,
      bevelSegments: 2,
      curveSegments: 8,
    }),
    mat,
  );
  mesh.position.set(at[0], at[1], at[2] - depth);
  parent.add(mesh);
}
// Turning axis along the length of the car.
function round(
  parent: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  front: number,
  back: number,
  depth: number,
  sides = 32,
) {
  const mesh = new T.Mesh(
    new T.CylinderGeometry(front, back, depth, sides),
    mat,
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function vent(
  parent: T.Object3D,
  m: Materials,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  box(parent, m.inlay, x, y, z - 0.034, w, h, 0.004);
  frame(parent, m.dark, [x, y, z], w, h, 0.011, 0.006, 0.034);
  frame(
    parent,
    m.trim,
    [x, y, z + 0.002],
    w - 0.006,
    h - 0.006,
    0.009,
    0.0012,
    0.003,
  );
  const slats = Math.max(2, Math.round(h / 0.013));
  for (let j = 0; j < slats; j++)
    box(
      parent,
      m.dark,
      x,
      y + (h - 0.012) * ((j + 0.5) / slats - 0.5),
      z - 0.013,
      w - 0.013,
      0.0022,
      0.017,
      0.001,
    ).rotation.x = 0.28;
  for (const u of [-0.25, 0, 0.25])
    box(parent, m.inlay, x + u * w, y, z - 0.027, 0.0018, h - 0.012, 0.009);
  box(parent, m.trim, x, y, z - 0.002, 0.012, 0.01, 0.008, 0.002);
}
const icon = (
  ctx: CanvasRenderingContext2D,
  x: number,
  text: string,
  lit = false,
) => {
  ctx.fillStyle = lit ? "#ffb347" : "#c9d4db";
  ctx.fillText(text, x, 33);
};
function climate(parent: T.Object3D, m: Materials, z: number) {
  const x = 0.337,
    y = -0.296;
  box(parent, m.inlay, x, y, z, 0.262, 0.038, 0.012, 0.006);
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "600 31px system-ui";
  ctx.fillStyle = "#f4f7f9";
  ctx.fillText("21,5°", 62, 33);
  ctx.fillText("21,5°", 578, 33);
  ctx.font = "600 22px system-ui";
  icon(ctx, 176, "A/C", true);
  icon(ctx, 272, "AUTO", true);
  icon(ctx, 368, "MAX");
  icon(ctx, 464, "SYNC");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(0.166, 0.0166),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  face.position.set(x, y + 0.004, z + 0.0068);
  parent.add(face);
  for (let j = 0; j < 4; j++)
    box(
      parent,
      m.trim,
      x + (j - 1.5) * 0.025,
      y - 0.011,
      z + 0.006,
      0.013,
      0.0015,
      0.003,
    );
  for (const s of [-1, 1]) {
    const at = x + s * 0.107;
    round(parent, m.dark, at, y, z + 0.008, 0.0205, 0.022, 0.012);
    round(parent, m.trim, at, y, z + 0.016, 0.0165, 0.0178, 0.018, 40);
    round(parent, m.inlay, at, y, z + 0.0255, 0.0145, 0.0152, 0.002);
    box(parent, m.chrome, at, y + 0.0105, z + 0.027, 0.0018, 0.006, 0.001);
  }
}
// Everything in front of the driver except the wheel. The returned function
// moves the stalks and lights the hazard switch.
export function dashboard(parent: T.Group, m: Materials, quality: number) {
  const cabin = new T.Group();
  parent.add(cabin);
  const upper = leather(0x1d2227, quality),
    lower = leather(0x2b3036, quality),
    satin = new T.MeshStandardMaterial({
      color: 0x59626b,
      metalness: 0.62,
      roughness: 0.42,
    });
  const add = (geo: T.BufferGeometry, mat: T.Material) =>
    cabin.add(new T.Mesh(geo, mat));
  // Soft top down to the brow, then the face and the knee pad.
  add(
    loft(
      [
        [-0.236, -1.02],
        [-0.196, -0.93],
        [-0.171, -0.78],
        [-0.164, -0.6],
        [-0.168, -0.505],
        [-0.182, -0.468],
        [-0.204, -0.462],
        [-0.222, -0.472],
      ],
      -0.56,
      1.18,
    ),
    upper,
  );
  add(
    loft(
      [
        [-0.216, -0.476],
        [-0.236, -0.462],
        [-0.29, -0.452],
        [-0.335, -0.462],
        [-0.4, -0.5],
        [-0.5, -0.56],
        [-0.64, -0.6],
      ],
      -0.56,
      1.18,
    ),
    lower,
  );
  if (quality) {
    const pts: number[] = [];
    for (let x = -0.55; x < 1.17; x += 0.0072)
      pts.push(x, -0.1802, -0.4665, x + 0.0045, -0.1802, -0.4665);
    cabin.add(
      new T.LineSegments(
        new T.BufferGeometry().setAttribute(
          "position",
          new T.Float32BufferAttribute(pts, 3),
        ),
        new T.LineBasicMaterial({ color: 0x8a8f94 }),
      ),
    );
  }
  for (const [from, to] of [
    [-0.55, -0.165],
    [0.492, 1.17],
  ])
    box(
      cabin,
      satin,
      (from + to) / 2,
      -0.243,
      -0.459,
      to - from,
      0.011,
      0.014,
      0.004,
    );
  // Hood of the instruments, open towards the driver.
  frame(cabin, upper, [0, -0.151, -0.418], 0.322, 0.139, 0.032, 0.014, 0.08);
  box(cabin, m.inlay, 0, -0.151, -0.452, 0.3, 0.12, 0.014, 0.004);
  // Screen that stands free above the vents.
  box(cabin, m.inlay, 0.33, -0.151, -0.4405, 0.262, 0.16, 0.0125, 0.006);
  frame(
    cabin,
    satin,
    [0.33, -0.151, -0.4345],
    0.2645,
    0.1625,
    0.009,
    0.0016,
    0.009,
  );
  box(cabin, m.dark, 0.33, -0.18, -0.462, 0.14, 0.1, 0.03, 0.008);
  vent(cabin, m, -0.392, -0.208, -0.452, 0.122, 0.046);
  vent(cabin, m, 0.27, -0.252, -0.44, 0.098, 0.036);
  vent(cabin, m, 0.404, -0.252, -0.44, 0.098, 0.036);
  // The far vent normally falls outside the driver’s frustum.
  const passenger = new T.Group();
  parent.add(passenger);
  vent(passenger, m, 1.01, -0.208, -0.452, 0.122, 0.046);
  compactTrim(passenger);
  climate(cabin, m, -0.446);
  // The hazard switch stays between the two central vents.
  const hazard = new T.MeshStandardMaterial({
    color: 0x6b1613,
    emissive: 0xff2a1c,
    emissiveIntensity: 0.1,
    roughness: 0.4,
  });
  box(cabin, m.inlay, 0.337, -0.252, -0.443, 0.029, 0.031, 0.011, 0.003);
  const triangle = new T.Mesh(new T.RingGeometry(0.0052, 0.0082, 3), hazard);
  triangle.rotation.z = Math.PI / 2;
  triangle.position.set(0.337, -0.2535, -0.4371);
  cabin.add(triangle);
  // Lamp switch, at the left of the wheel.
  round(cabin, m.inlay, -0.262, -0.262, -0.452, 0.021, 0.022, 0.014);
  round(cabin, m.dark, -0.262, -0.262, -0.441, 0.0145, 0.016, 0.014);
  box(cabin, m.chrome, -0.262, -0.255, -0.4335, 0.0016, 0.007, 0.001);
  // Glove box: its gap, its lid and its handle.
  frame(cabin, m.inlay, [0.8, -0.345, -0.444], 0.4, 0.15, 0.014, 0.0025, 0.03);
  box(parent, satin, 0.8, -0.288, -0.451, 0.07, 0.012, 0.014, 0.004);
  // Column and stalks. They turn at the column, behind the wheel.
  box(cabin, m.dark, 0, -0.22, -0.43, 0.104, 0.086, 0.094, 0.022);
  compactTrim(cabin);
  const stalks = [-1, 1].map((s) => {
    const g = new T.Group();
    g.position.set(s * 0.042, -0.226, -0.436);
    g.rotation.order = "ZYX";
    cabin.add(g);
    const rod = (
      mat: T.Material,
      from: number,
      to: number,
      a: number,
      b: number,
    ) => {
      const mesh = new T.Mesh(new T.CylinderGeometry(b, a, to - from, 20), mat);
      mesh.rotation.z = (-s * Math.PI) / 2;
      mesh.scale.z = 0.8;
      mesh.position.x = (s * (from + to)) / 2;
      g.add(mesh);
    };
    rod(m.dark, 0, 0.158, 0.0082, 0.0105);
    rod(satin, 0.158, 0.1605, 0.0112, 0.0112);
    rod(m.dark, 0.1605, 0.189, 0.0118, 0.0122);
    rod(satin, 0.189, 0.1905, 0.0118, 0.0118);
    rod(m.dark, 0.1905, 0.217, 0.0121, 0.0112);
    rod(m.inlay, 0.217, 0.22, 0.0106, 0.0088);
    decal(g, s < 0 ? "◁ ▷" : "INT", s * 0.175, 0.0005, 0.0101, 0.021, 0.0105);
    decal(g, s < 0 ? "AUTO" : "AUT", s * 0.2035, 0.0005, 0.0101, 0.019, 0.0095);
    compactTrim(g);
    return g;
  });
  const rest = 0.2;
  return (turn: number, flash: boolean, wiping: boolean, high: boolean) => {
    const [left, right] = stalks,
      // Up for the right and down for the left, as the wheel turns.
      up = turn === 1 ? 0.16 : turn === -1 ? -0.16 : 0;
    left.rotation.z += (-rest - up - left.rotation.z) * 0.45;
    left.rotation.y += ((high ? 0.12 : 0) - 0.06 - left.rotation.y) * 0.45;
    right.rotation.z += (rest - (wiping ? 0.11 : 0) - right.rotation.z) * 0.45;
    right.rotation.y = 0.06;
    hazard.emissiveIntensity = turn === 2 && flash ? 3.2 : 0.1;
  };
}
