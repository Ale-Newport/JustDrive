import * as T from "three";
import { glassMaterial } from "./mirror.ts";
import { box } from "./car.ts";
import { clamp } from "../../core/network.ts";
import { cars, type Vehicle } from "../../core/vehicle.ts";

// Local rather than world coordinates keep the grain attached to a rotating
// wheel, with a derivative cutoff to avoid shimmer at grazing angles.
export function leather(col: number, quality: number) {
  const m = new T.MeshStandardMaterial({ color: col, roughness: 0.72 });
  if (quality === 0) return m;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 hidePt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nhidePt=position;",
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
  return m;
}

function decal(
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
    // Fixed stalks behind the steering wheel.
    box(
      cabin,
      inlay,
      0.127 * s,
      -0.191,
      -0.445,
      0.171,
      0.014,
      0.015,
      0.005,
    ).rotation.z = s * 0.19;
    box(cabin, dark, 0.209 * s, -0.174, -0.445, 0.077, 0.026, 0.031, 0.009);
    for (const d of [0.19, 0.197, 0.224])
      box(cabin, trim, s * d, -0.174, -0.445, 0.002, 0.028, 0.03);
    decal(
      cabin,
      s < 0 ? "◀  ▶" : "INT",
      s * 0.211,
      -0.174,
      -0.428,
      0.027,
      0.012,
    );
  }
  box(group, chrome, 0, -0.008, 0.009, 0.159, 0.119, 0.047, 0.021);
  box(group, inlay, 0, -0.008, 0.015, 0.158, 0.118, 0.043, 0.021);
  box(group, hide, 0, -0.006, 0.026, 0.152, 0.111, 0.032, 0.015);
  box(group, chrome, 0, 0.008, 0.043, 0.025, 0.025, 0.003, 0.001).rotation.z =
    Math.PI / 4;
  box(group, inlay, 0, 0.008, 0.045, 0.019, 0.019, 0.002, 0.001).rotation.z =
    Math.PI / 4;
  decal(group, "AIRBAG", 0, -0.035, 0.0424, 0.045, 0.01, "#707680");
  box(cabin, dark, 0, -0.216, -0.421, 0.089, 0.073, 0.052, 0.014);
  group.rotation.x = -0.19;
  group.position.set(0, -0.211, -0.382);
  cabin.add(group);
  return size;
}

export function pillars(cabin: T.Group, dark: T.Material) {
  for (const x of [-0.49, 1.11])
    box(cabin, dark, x, 0.08, -0.64, 0.077, 1.08, 0.085, 0.025).rotation.x =
      0.47;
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
) {
  const x = 0.31 + sign * 0.825;
  const mount = new T.Group();
  cabin.add(mount);
  mount.position.set(0.31 + sign * 0.962, -0.048, -0.674);
  mount.rotation.y = -sign * 0.27;
  box(mount, dark, 0, 0, -0.021, 0.216, 0.132, 0.066, 0.032);
  box(mount, trim, 0, 0, 0.008, 0.195, 0.112, 0.017, 0.007);
  const mirror = new T.Mesh(
    new T.PlaneGeometry(0.186, 0.104),
    glassMaterial(texture, true),
  );
  mirror.name = "mirror-" + sign;
  mirror.scale.x = -1;
  mirror.position.z = 0.017;
  mount.add(mirror);
  box(
    cabin,
    inlay,
    x + 0.067 * sign,
    -0.109,
    -0.695,
    0.18,
    0.044,
    0.055,
    0.017,
  ).rotation.z = 0.22 * sign;
  box(cabin, dark, x, -0.163, -0.675, 0.066, 0.18, 0.125, 0.02);
  box(cabin, dark, x, -0.173, 0.073, 0.084, 0.093, 1.66, 0.034);
  box(cabin, trim, x - 0.043 * sign, -0.186, 0.045, 0.012, 0.009, 1.14);
  box(cabin, dark, x, 0.063, 0.382, 0.078, 0.834, 0.135, 0.022);
  box(cabin, dark, x, 0.344, 0.14, 0.12, 0.17, 1.31, 0.048);
  box(cabin, dark, x, -0.417, 0.487, 0.1, 0.54, 0.93, 0.03);
  box(cabin, inlay, x - sign * 0.047, 0.02, 0.389, 0.021, 0.54, 0.049, 0.008);
  box(cabin, trim, x - sign * 0.064, 0.19, 0.389, 0.015, 0.066, 0.055, 0.008);
  return mirror.material.userData.focus as { value: number };
}
export function upholstery(
  cabin: T.Group,
  dark: T.Material,
  trim: T.Material,
  inlay: T.Material,
) {
  box(cabin, inlay, 0.31, -0.698, 0.05, 1.79, 0.105, 1.98);
  box(cabin, inlay, 0.31, -0.512, -0.748, 1.79, 0.36, 0.103);
  box(cabin, dark, 0.31, 0.397, 0.488, 1.87, 0.105, 1.06, 0.035);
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
export function cluster(c: CanvasRenderingContext2D, v: Vehicle) {
  const spec = cars[v.index];
  c.fillStyle = "#09121b";
  c.fillRect(0, 0, 512, 192);
  c.textAlign = "center";
  const gauge = (x: number, reading: number, label: string, step: number) => {
    const light = spec.ev ? "#5ee6cf" : "#ffca4e";
    const a = (fraction: number) => Math.PI * (0.73 + 1.54 * fraction);
    c.save();
    c.translate(x, 97);
    const face = c.createRadialGradient(0, 0, 33, 0, 0, 90);
    face.addColorStop(0, "#101a23");
    face.addColorStop(0.83, "#1b2b39");
    face.addColorStop(1, "#070c12");
    c.fillStyle = face;
    c.beginPath();
    c.arc(0, 0, 89, 0, Math.PI * 2);
    c.fill();
    const arc = (
      r: number,
      start: number,
      end: number,
      color: string,
      w: number,
    ) => {
      c.beginPath();
      c.arc(0, 0, r, a(start), a(end));
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    };
    const value = clamp(reading / (10 * step), 0, 1);
    arc(87, 0, 1, "#485a68", 2);
    arc(82, 0, 1, "#384b5c", 5);
    if (!spec.ev && x > 260) arc(82, 0.82, 1, "#cf3928", 5);
    if (value > 0) arc(82, 0, value, light, 5);
    for (let j = 0; j <= 40; j++) {
      const m = j % 4 === 0,
        u = Math.cos(a(j / 40)),
        w = Math.sin(a(j / 40));
      c.strokeStyle = m ? "white" : "#8ca5b5";
      c.lineWidth = m ? 2.45 : 1.55;
      c.beginPath();
      c.moveTo(u * 78, w * 78);
      c.lineTo(u * (m ? 68 : 74), w * (m ? 68 : 74));
      c.stroke();
      if (j % (x > 260 && !spec.ev ? 5 : 8) === 0) {
        c.fillStyle = "#c6d6e5";
        c.font = "600 13px system-ui";
        c.fillText(
          String((j * step) / (x > 260 ? 4000 : 4)),
          u * 54,
          w * 54 + 5,
        );
      }
    }
    c.save();
    c.rotate(a(value));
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
    c.font = "600 15px system-ui";
    c.fillStyle = "#bed1dc";
    c.fillText(label, 0, 34);
    c.restore();
  };
  gauge(96, Math.abs(v.v) * 3.6, "km/h", 20);
  gauge(416, v.rpm, "rpm", spec.ev ? 2000 : 800);
  c.fillStyle = "#8599ac";
  c.font = "600 15px system-ui";
  if (v.starter.active || !v.on || !v.electrical.available) {
    c.fillStyle = v.starter.firing ? "#7ce9ce" : "#ffcb71";
    c.fillText(v.starter.volts.toFixed(1) + " V", 256, 57);
  } else c.fillText((v.dist / 1000).toFixed(2) + " km", 256, 57);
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
  c.fillStyle = "#cedfea";
  c.font = "16px system-ui";
  c.fillText(Math.ceil(fraction * 100) + " %", 256, 143);
}
