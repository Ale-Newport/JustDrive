import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glassMaterial } from "./mirror.ts";
import { box } from "./car.ts";
import { housing } from "../../core/mirrors.ts";
import { clamp } from "../../core/network.ts";
import { cars, type Vehicle } from "../../core/vehicle.ts";

// Local rather than world coordinates keep the grain attached to a rotating
// wheel, with a derivative cutoff to avoid shimmer at grazing angles.
export function leather(col: number, quality: number) {
  const m = new T.MeshStandardMaterial({ color: col, roughness: 0.72 });
  if (quality) m.onBeforeCompile = grain;
  return m;
}
const grain: T.Material["onBeforeCompile"] = (shader) => {
  shader.vertexShader =
    `varying vec3 hidePt;
#ifdef BAKED_HIDE
attribute vec3 hidePosition;
#else
#define hidePosition position
#endif
` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nhidePt=hidePosition;",
    );
  shader.fragmentShader =
    "varying vec3 hidePt;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 vec2 coords=(hidePt.xy+vec2(.52,-.65)*hidePt.z)*680.;
 vec3 seed=fract(vec3(floor(coords).xyx)*vec3(.1031,.1021,.0973));
 seed+=dot(seed,seed.yzx+33.33);
 float grain=fract((seed.x+seed.y)*seed.z)-.5;
 diffuseColor.rgb*=1.+grain*.51*(1.-smoothstep(.6,2.,length(fwidth(coords))));
 `,
    );
};

// Batch only a rigid assembly, before attaching hands or movable parts.
// Keep indexed primitives indexed (in particular, the rim). The controls'
// decals and stitching retain their original material and draw order.
export function compactTrim(root: T.Group) {
  type Part = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  const batches = [
    new Map<T.MeshStandardMaterial, Part[]>(),
    new Map<T.MeshStandardMaterial, Part[]>(),
  ];
  root.traverseVisible((mesh) => {
    if (
      !(mesh instanceof T.Mesh) ||
      !(mesh.material instanceof T.MeshStandardMaterial) ||
      mesh.material.transparent ||
      mesh.material.map ||
      mesh.name
    )
      return;
    const groups = batches[mesh.geometry.index ? 1 : 0];
    const parts = groups.get(mesh.material) ?? [];
    parts.push(mesh);
    groups.set(mesh.material, parts);
  });
  for (const groups of batches)
    for (const [material, meshes] of groups) {
      if (meshes.length < 2) continue;
      const hide = material.onBeforeCompile === grain;
      const parts = meshes.map((mesh) => {
        const geometry = mesh.geometry.clone();
        // The soft dashboard profile has no UVs. None of these finishes
        // uses a map. Grain is sampled in the original part's coordinates.
        geometry.deleteAttribute("uv");
        if (hide)
          geometry.setAttribute(
            "hidePosition",
            mesh.geometry.attributes.position,
          );
        const transform = new T.Matrix4();
        for (let p: T.Object3D = mesh; p !== root; p = p.parent!) {
          p.updateMatrix();
          transform.premultiply(p.matrix);
        }
        return geometry.applyMatrix4(transform);
      });
      const combined = mergeGeometries(parts);
      if (!combined) continue;
      let finish = material;
      if (hide) {
        finish = material.clone();
        finish.defines = { ...material.defines, BAKED_HIDE: 1 };
        finish.onBeforeCompile = grain;
      }
      for (const mesh of meshes) mesh.removeFromParent();
      root.add(new T.Mesh(combined, finish));
    }
}

export function decal(
  parent: T.Object3D,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color = "#e1e9ed",
) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.font = "600 65px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 96, 46, 182);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  face.position.set(x, y, z);
  parent.add(face);
}

export function steering(
  group: T.Group,
  cabin: T.Group,
  car: number,
  quality: number,
  dark: T.Material,
  inlay: T.Material,
  trim: T.Material,
  chrome: T.Material,
  accent: T.Material,
) {
  const hide = leather(0x171b21, quality);
  const sport = car === 7 || car === 9;
  const size = sport ? 0.173 : car === 10 ? 0.192 : 0.182;
  const ring = (r: number, w: number, z: number, m: T.Material) => {
    const mesh = new T.Mesh(new T.TorusGeometry(r, w, 16, 96), m);
    mesh.position.z = z;
    group.add(mesh);
  };
  ring(size, 0.0178, 0, hide);
  ring(size - 0.014, 0.00135, 0.0105, dark);
  if (quality) {
    const pts = [];
    for (let j = 0; j < 134; j++) {
      const a = (j * 2 * Math.PI) / 134;
      for (const [angle, r] of [
        [a, size - 0.0146],
        [a + 0.026, size - 0.0118],
      ])
        pts.push(r * Math.cos(angle), r * Math.sin(angle), 0.014);
    }
    const stitch = new T.LineSegments(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(pts, 3),
      ),
      new T.LineBasicMaterial({ color: sport ? cars[car].color : 0x958877 }),
    );
    group.add(stitch);
  }
  for (const s of [-1, 1]) {
    const wing = new T.Group();
    wing.position.set(s * 0.115, 0, 0);
    wing.rotation.z = s * 0.07;
    group.add(wing);
    box(wing, hide, 0, 0, 0, 0.138, 0.059, 0.033, 0.014);
    box(wing, trim, 0, -0.021, 0.014, 0.101, 0.012, 0.01, 0.004);
    box(wing, chrome, 0, -0.024, 0.019, 0.099, 0.002, 0.003, 0.001);
    box(wing, inlay, 0, 0.004, 0.014, 0.094, 0.045, 0.02, 0.009);
    const labels = s < 0 ? ["−", "SET", "+"] : ["‹", "OK", "›"];
    for (let j = -1; j < 2; j++) {
      box(wing, dark, j * 0.029, 0.004, 0.023, 0.027, 0.035, 0.01, 0.004);
      decal(wing, labels[j + 1], j * 0.029, 0.005, 0.0283, 0.023, 0.014);
    }
    box(
      group,
      hide,
      s * (size - 0.008),
      0.009,
      0,
      0.04,
      0.087,
      0.043,
      0.018,
    ).rotation.z = -s * 0.18;
    if (sport) box(group, accent, s * size, 0.0, 0.021, 0.015, 0.003, 0.002);
    box(
      group,
      hide,
      0.033 * s,
      -0.106,
      0,
      0.029,
      0.142,
      0.019,
      0.008,
    ).rotation.z = -s * 0.29;
    box(
      group,
      trim,
      0.032 * s,
      -0.11,
      0.011,
      0.014,
      0.138,
      0.006,
      0.003,
    ).rotation.z = -s * 0.29;
  }
  // Pad of the airbag, softer at its edges than a box.
  const pad = (
    mat: T.Material,
    w: number,
    h: number,
    z: number,
    depth: number,
    bevel: number,
  ) => {
    const x = w / 2 - bevel,
      y = h / 2 - bevel,
      shape = new T.Shape();
    shape.moveTo(-x * 0.72, -y);
    shape.quadraticCurveTo(0, -y * 1.12, x * 0.72, -y);
    shape.quadraticCurveTo(x * 0.98, -y * 0.8, x, 0);
    shape.quadraticCurveTo(x * 1.02, y * 0.94, x * 0.7, y);
    shape.quadraticCurveTo(0, y * 1.1, -x * 0.7, y);
    shape.quadraticCurveTo(-x * 1.02, y * 0.94, -x, 0);
    shape.quadraticCurveTo(-x * 0.98, -y * 0.8, -x * 0.72, -y);
    const mesh = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 5,
        curveSegments: 14,
      }),
      mat,
    );
    mesh.position.set(0, -0.006, z);
    group.add(mesh);
  };
  pad(chrome, 0.147, 0.113, 0.004, 0.022, 0.004);
  pad(hide, 0.144, 0.11, 0.008, 0.0225, 0.0115);
  box(group, chrome, 0, 0.008, 0.043, 0.025, 0.025, 0.003, 0.001).rotation.z =
    Math.PI / 4;
  box(group, inlay, 0, 0.008, 0.045, 0.019, 0.019, 0.002, 0.001).rotation.z =
    Math.PI / 4;
  decal(group, "AIRBAG", 0, -0.035, 0.0424, 0.045, 0.01, "#707680");
  compactTrim(group);
  group.rotation.x = -0.19;
  group.position.set(0, -0.211, -0.382);
  cabin.add(group);
  return size;
}

// Windscreen pillars, from the end of the dashboard to the roof. The outer
// mirrors have to be seen between them and the edge of the picture.
export function pillars(cabin: T.Group, cloth: T.Material) {
  for (const sign of [-1, 1]) {
    const foot = new T.Vector3(0.31 + sign * 0.812, -0.2, -0.915),
      head = new T.Vector3(0.31 + sign * 0.74, 0.4, -0.535),
      along = head.clone().sub(foot);
    const pillar = box(
      cabin,
      cloth,
      0,
      0,
      0,
      0.056,
      along.length(),
      0.075,
      0.02,
    );
    pillar.position.copy(foot).lerp(head, 0.5);
    pillar.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      along.normalize(),
    );
  }
}

// Mirror frames and attachment arms are fixed to the door. Driver and
// passenger see the same geometry when they turn their heads.
export function door(
  cabin: T.Group,
  sign: number,
  texture: T.Texture,
  dark: T.Material,
  trim: T.Material,
  inlay: T.Material,
  cloth: T.Material,
  paint: T.Material,
) {
  const x = 0.31 + sign * 0.825;
  const mount = new T.Group();
  cabin.add(mount);
  mount.position.set(0.31 + sign * housing.x, housing.y, housing.z);
  mount.rotation.y = -sign * housing.turn;
  // Painted shell, black lip and glass set back from it.
  box(mount, paint, 0, 0.002, -0.034, 0.224, 0.146, 0.072, 0.034);
  box(mount, dark, 0, 0, 0.001, 0.214, 0.136, 0.022, 0.011);
  const mirror = new T.Mesh(
    new T.PlaneGeometry(0.196, 0.119),
    glassMaterial(texture, true, sign),
  );
  mirror.name = "mirror-" + sign;
  mirror.scale.x = -1;
  mirror.position.z = housing.glass;
  mount.add(mirror);
  box(
    cabin,
    dark,
    x + 0.052 * sign,
    -0.146,
    -0.79,
    0.13,
    0.026,
    0.05,
    0.011,
  ).rotation.z = 0.3 * sign;
  // Quarter panel where the mirror is fixed.
  box(cabin, dark, x, -0.19, -0.82, 0.05, 0.1, 0.17, 0.02);
  box(cabin, dark, x, -0.178, 0.013, 0.084, 0.093, 1.78, 0.034);
  box(cabin, cloth, x, 0.063, 0.382, 0.078, 0.834, 0.135, 0.022);
  box(cabin, cloth, x, 0.349, 0.13, 0.12, 0.17, 1.31, 0.048);
  box(cabin, dark, x, -0.417, 0.487, 0.1, 0.54, 0.93, 0.03);
  box(cabin, inlay, x - sign * 0.047, 0.02, 0.389, 0.021, 0.54, 0.049, 0.008);
  box(cabin, trim, x - sign * 0.064, 0.19, 0.389, 0.015, 0.066, 0.055, 0.008);
  // Handle, window switches and speaker.
  const inner = 0.31 + sign * 0.752;
  box(cabin, inlay, inner, -0.252, -0.47, 0.014, 0.036, 0.115, 0.006);
  box(
    cabin,
    trim,
    inner - sign * 0.008,
    -0.25,
    -0.48,
    0.009,
    0.013,
    0.082,
    0.004,
  );
  const buttons = sign < 0 ? 4 : 1;
  box(
    cabin,
    inlay,
    inner - sign * 0.014,
    -0.2375,
    -0.29,
    0.056,
    0.008,
    0.105,
    0.003,
  );
  for (let j = 0; j < buttons; j++)
    box(
      cabin,
      trim,
      inner - sign * (0.003 + 0.022 * (j % 2)),
      -0.232,
      -0.315 + 0.038 * Math.floor(j / 2),
      0.015,
      0.005,
      0.024,
      0.002,
    );
  const speaker = new T.Mesh(
    new T.CylinderGeometry(0.075, 0.075, 0.01, 36),
    inlay,
  );
  speaker.rotation.z = Math.PI / 2;
  speaker.position.set(inner + sign * 0.007, -0.45, -0.42);
  cabin.add(speaker);
  return mirror.material.userData as {
    focus: { value: number };
    alert: { value: number };
    rainFilm: T.Uniform<T.Vector4>;
  };
}
export function upholstery(
  cabin: T.Group,
  dark: T.Material,
  trim: T.Material,
  inlay: T.Material,
  cloth: T.Material,
) {
  box(cabin, inlay, 0.31, -0.698, 0.05, 1.79, 0.105, 1.98);
  box(cabin, inlay, 0.31, -0.512, -0.748, 1.79, 0.36, 0.103);
  box(cabin, cloth, 0.31, 0.397, 0.488, 1.87, 0.105, 1.06, 0.035);
  box(cabin, inlay, 0.365, -0.526, 0.018, 0.229, 0.31, 0.952, 0.043);
  box(cabin, dark, 0.365, -0.36, 0.129, 0.198, 0.064, 0.369, 0.031);
  for (const x of [0, 0.705]) {
    const seat = new T.Group();
    cabin.add(seat);
    seat.position.x = x;
    if (x === 0) seat.name = "driver-seat";
    box(seat, dark, 0, -0.496, 0.01, 0.46, 0.115, 0.475, 0.049);
    const back = new T.Group();
    seat.add(back);
    back.position.set(0, -0.217, 0.286);
    back.rotation.x = 0.175;
    box(back, dark, 0, 0, 0, 0.415, 0.569, 0.128, 0.062);
    for (const sign of [-1, 1]) {
      box(
        back,
        inlay,
        sign * 0.204,
        -0.029,
        -0.035,
        0.089,
        0.492,
        0.165,
        0.044,
      );
      box(seat, inlay, sign * 0.212, -0.47, 0.018, 0.072, 0.126, 0.47, 0.035);
      box(back, trim, sign * 0.076, 0.314, 0, 0.013, 0.112, 0.013, 0.006);
    }
    box(back, dark, 0, 0.406, 0, 0.275, 0.159, 0.124, 0.056);
  }
}
const dialAngle = (fraction: number) => Math.PI * (0.73 + 1.54 * fraction);
function dialArc(
  c: CanvasRenderingContext2D,
  r: number,
  start: number,
  end: number,
  color: string,
  width: number,
) {
  c.beginPath();
  c.arc(0, 0, r, dialAngle(start), dialAngle(end));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// Bake the scales in backing pixels. Each panel owns its canvas so a
// change of vehicle or display density cannot reuse a different dial.
const dials = new WeakMap<
  HTMLCanvasElement,
  { ev: boolean; face: HTMLCanvasElement }
>();
function dialFace(canvas: HTMLCanvasElement, ev: boolean) {
  const old = dials.get(canvas);
  const { width, height } = canvas;
  if (
    old &&
    old.ev === ev &&
    old.face.width === width &&
    old.face.height === height
  )
    return old.face;
  const face = document.createElement("canvas");
  face.width = width;
  face.height = height;
  const c = face.getContext("2d")!;
  c.setTransform(width / 512, 0, 0, height / 192, 0, 0);
  c.fillStyle = "#09121b";
  c.fillRect(0, 0, 512, 192);
  c.textAlign = "center";
  for (const x of [96, 416]) {
    const tach = x === 416;
    c.save();
    c.translate(x, 97);
    const bg = c.createRadialGradient(0, 0, 30, 0, 0, 90);
    bg.addColorStop(0, "#101a23");
    bg.addColorStop(0.83, "#1b2b39");
    bg.addColorStop(1, "#070c12");
    c.fillStyle = bg;
    c.beginPath();
    c.arc(0, 0, 89, 0, Math.PI * 2);
    c.fill();
    dialArc(c, 87, 0, 1, "#485a68", 2);
    dialArc(c, 82, 0, 1, "#384b5c", 5);
    if (tach && !ev) dialArc(c, 82, 0.825, 1, "#cf3928", 5);
    const major = tach && !ev ? 5 : 4;
    for (let j = 0; j <= 40; j++) {
      const labelled = j % major === 0,
        a = dialAngle(j / 40),
        u = Math.cos(a),
        w = Math.sin(a);
      c.lineWidth = labelled ? 2.45 : 1.55;
      c.strokeStyle = labelled ? "#f5faff" : "#8ca5b5";
      c.beginPath();
      c.moveTo(u * 78, w * 78);
      c.lineTo(u * (labelled ? 68 : 74), w * (labelled ? 68 : 74));
      c.stroke();
      if (labelled) {
        c.fillStyle = "#d6e5f2";
        c.font = "600 13px system-ui";
        c.fillText(
          String(j * (tach ? (ev ? 0.5 : 0.2) : 5)),
          u * 54,
          w * 54 + 5,
        );
      }
    }
    if (tach) {
      c.font = "600 11px system-ui";
      c.fillStyle = "#9fb4c5";
      c.fillText("×1000", 0, -26);
    }
    c.font = "600 15px system-ui";
    c.fillStyle = "#bed1dc";
    c.fillText(tach ? "rpm" : "km/h", 0, 34);
    c.restore();
  }
  dials.set(canvas, { ev, face });
  return face;
}
export function cluster(c: CanvasRenderingContext2D, v: Vehicle) {
  const spec = cars[v.index];
  c.drawImage(dialFace(c.canvas, spec.ev), 0, 0, 512, 192);
  c.textAlign = "center";
  const gauge = (x: number, reading: number, limit: number) => {
    const value = clamp(reading / limit, 0, 1);
    c.save();
    c.translate(x, 97);
    if (value > 0) dialArc(c, 82, 0, value, spec.ev ? "#5ee6cf" : "#ffca4e", 5);
    c.save();
    c.rotate(dialAngle(value));
    c.fillStyle = "#fa6545";
    c.beginPath();
    c.moveTo(40, -3);
    c.lineTo(91, -0.6);
    c.lineTo(91, 0.6);
    c.lineTo(40, 3);
    c.fill();
    c.restore();
    c.fillStyle = "#fff";
    c.font = "bold 33px system-ui";
    c.fillText(String(Math.round(reading)), 0, 10, 78);
    c.restore();
  };
  gauge(96, Math.abs(v.v) * 3.6, 200);
  gauge(416, v.rpm, spec.ev ? 20000 : 8000);
  c.fillStyle = "#8599ac";
  c.font = "600 15px system-ui";
  if (v.starter.active || !v.on || !v.electrical.available) {
    c.fillStyle = v.starter.firing ? "#7ce9ce" : "#ffcb71";
    c.fillText(v.starter.volts.toFixed(1) + " V", 256, 57);
  } else {
    c.font = "600 13px system-ui";
    c.fillText((v.dist / 1000).toFixed(1) + " km", 226, 58);
    c.fillText(
      Math.ceil(clamp(v.energy / spec.tank, 0, 1) * 100) + " %",
      290,
      58,
    );
  }
  c.fillStyle = "#ffca33";
  c.font = "bold 44px system-ui";
  c.fillText(
    v.park
      ? "P"
      : v.gear < 0
        ? "R"
        : !v.gear
          ? "N"
          : (spec.auto ? "D" : "") + v.gear,
    256,
    105,
  );
  const fraction = clamp(v.energy / spec.tank, 0, 1);
  c.fillStyle = "#37424e";
  c.fillRect(212, 117, 88, 5);
  c.fillStyle = fraction < 0.15 ? "#ff5e3d" : "#70e1c2";
  c.fillRect(212, 117, 88 * fraction, 5);
}

export type Lamps = Record<
  | "dipped"
  | "high"
  | "fog"
  | "brake"
  | "belt"
  | "battery"
  | "abs"
  | "esc"
  | "left"
  | "right",
  boolean
>;
// Warning lamps with the shapes of a real cluster. Only the lit ones show.
export function lamps(c: CanvasRenderingContext2D, on: Lamps) {
  c.save();
  c.lineWidth = 2;
  c.lineCap = "round";
  c.lineJoin = "round";
  const draw = (x: number, y: number, color: string, paint: () => void) => {
    c.save();
    c.translate(x, y);
    c.strokeStyle = c.fillStyle = color;
    paint();
    c.restore();
  };
  const line = (...p: number[]) => {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.stroke();
  };
  const arrow = (dir: number) => {
    c.beginPath();
    c.moveTo(dir * 13, 0);
    c.lineTo(0, -10);
    c.lineTo(0, -4.5);
    c.lineTo(-dir * 9, -4.5);
    c.lineTo(-dir * 9, 4.5);
    c.lineTo(0, 4.5);
    c.lineTo(0, 10);
    c.fill();
  };
  // Lamp with its beam towards the left, level or bent down.
  const beam = (drop: number) => () => {
    c.beginPath();
    c.arc(1, 0, 8, -Math.PI / 2, Math.PI / 2);
    c.closePath();
    c.stroke();
    for (const y of [-6, -2, 2, 6]) line(-3, y, -12, y + drop);
  };
  if (on.left) draw(206, 26, "#4df08a", () => arrow(-1));
  if (on.right) draw(306, 26, "#4df08a", () => arrow(1));
  if (on.high) draw(256, 26, "#4c9dff", beam(0));
  else if (on.dipped) draw(256, 26, "#4dd483", beam(4));
  const row: [boolean, string, () => void][] = [
    [
      on.brake,
      "#ff4b3e",
      () => {
        c.beginPath();
        c.arc(0, 0, 8, 0, 7);
        c.stroke();
        for (const s of [0, Math.PI]) {
          c.beginPath();
          c.arc(0, 0, 11.5, s - 0.8, s + 0.8);
          c.stroke();
        }
        c.font = "bold 12px system-ui";
        c.textAlign = "center";
        c.fillText("P", 0, 4.4);
      },
    ],
    [
      on.belt,
      "#ff4b3e",
      () => {
        c.beginPath();
        c.arc(0, -7, 3.6, 0, 7);
        c.fill();
        line(-7, 10, -6, 0, 0, -2, 6, 0, 7, 10);
        line(-5, 0, 6, 9);
      },
    ],
    [
      on.battery,
      "#ff4b3e",
      () => {
        c.strokeRect(-10, -5, 20, 13);
        line(-6, -5, -6, -8);
        line(6, -5, 6, -8);
        line(-7, 1.5, -2, 1.5);
        line(2, 1.5, 7, 1.5);
        line(4.5, -1, 4.5, 4);
      },
    ],
    [on.fog, "#4dd483", beam(2)],
    [
      on.abs,
      "#ffb03b",
      () => {
        c.beginPath();
        c.arc(0, 0, 10, 0, 7);
        c.stroke();
        c.font = "bold 9px system-ui";
        c.textAlign = "center";
        c.fillText("ABS", 0, 3.4);
      },
    ],
    [
      on.esc,
      "#ffb03b",
      () => {
        c.strokeRect(-6, -6, 12, 6);
        for (const x of [-5, 5]) {
          c.beginPath();
          c.moveTo(x, 3);
          c.bezierCurveTo(x - 5, 6, x + 5, 8, x, 11);
          c.stroke();
        }
      },
    ],
  ];
  const lit = row.filter(([a]) => a);
  lit.forEach(([, color, paint], i) =>
    draw(256 + (i - (lit.length - 1) / 2) * 27, 139, color, paint),
  );
  c.restore();
}
