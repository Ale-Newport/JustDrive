import * as T from "three";
import type { Trunk } from "../../core/contact.ts";
import { type Network, type Pose, width } from "../../core/network.ts";
import { type Roadside, type Sign, setback } from "../../core/roadside.ts";
import type { Batch, V } from "./world.ts";

// Drawing of the equipment of the open road: guard rails, marker posts and
// signs. All the common faces share one picture, and the panels of each
// sector another. They return the light of the headlamps to the driver.

// Strength of the headlamps of the car, set by the view.
export const signLight = { value: 0 };

const metal = 0xa6adb1,
  post = 0x7f878b,
  back = 0x596064;
const limits = [20, 30, 40, 50, 60, 70, 80, 90, 100, 120];
const side = 256,
  columns = 4,
  lines = 5;
type Face = number | "right" | "left" | "bendRight" | "bendLeft" | Plain;
type Plain = "radar" | "white" | "amber";
const others: Face[] = [
  "right",
  "left",
  "bendRight",
  "bendLeft",
  "radar",
  "white",
  "amber",
];
const cellOf = (face: Face) =>
  typeof face === "number"
    ? limits.indexOf(face)
    : limits.length + others.indexOf(face);

function chevrons(c: CanvasRenderingContext2D, way: number) {
  c.fillStyle = "#0b3d91";
  c.fillRect(6, 6, 244, 244);
  c.strokeStyle = "#f4f6f8";
  c.lineWidth = 40;
  for (const at of [60, 142]) {
    c.beginPath();
    c.moveTo(128 + way * (at - 128), 26);
    c.lineTo(128 + way * (at + 62 - 128), 128);
    c.lineTo(128 + way * (at - 128), 230);
    c.stroke();
  }
}
function triangle(c: CanvasRenderingContext2D, way: number) {
  c.beginPath();
  c.moveTo(128, 18);
  c.lineTo(248, 232);
  c.lineTo(8, 232);
  c.closePath();
  c.fillStyle = "#f7f7f2";
  c.strokeStyle = "#c3130c";
  c.lineJoin = "round";
  c.lineWidth = 26;
  c.fill();
  c.stroke();
  // Arrow of a bend.
  c.strokeStyle = "#111";
  c.lineWidth = 17;
  c.beginPath();
  c.moveTo(128 - way * 16, 208);
  c.lineTo(128 - way * 16, 158);
  c.quadraticCurveTo(128 - way * 16, 134, 128 + way * 12, 118);
  c.stroke();
  c.fillStyle = "#111";
  c.beginPath();
  c.moveTo(128 + way * 36, 100);
  c.lineTo(128 - way * 2, 98);
  c.lineTo(128 + way * 20, 138);
  c.fill();
}
let shared: T.CanvasTexture | undefined;
function faces() {
  if (shared) return shared;
  const canvas = document.createElement("canvas");
  canvas.width = columns * side;
  canvas.height = lines * side;
  const c = canvas.getContext("2d")!;
  const cell = (face: Face, draw: () => void) => {
    const k = cellOf(face);
    c.save();
    c.translate((k % columns) * side, Math.floor(k / columns) * side);
    c.beginPath();
    c.rect(0, 0, side, side);
    c.clip();
    draw();
    c.restore();
  };
  for (const n of limits)
    cell(n, () => {
      c.beginPath();
      c.arc(128, 128, 122, 0, 7);
      c.fillStyle = "#c3130c";
      c.fill();
      c.beginPath();
      c.arc(128, 128, 94, 0, 7);
      c.fillStyle = "#f7f7f2";
      c.fill();
      c.fillStyle = "#111";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `bold ${n > 99 ? 92 : 118}px Arial, sans-serif`;
      c.fillText(String(n), 128, 136);
    });
  cell("right", () => chevrons(c, 1));
  cell("left", () => chevrons(c, -1));
  cell("bendRight", () => triangle(c, 1));
  cell("bendLeft", () => triangle(c, -1));
  cell("radar", () => {
    c.fillStyle = "#0b3d91";
    c.fillRect(4, 4, 248, 248);
    c.strokeStyle = c.fillStyle = "#f4f6f8";
    c.lineWidth = 7;
    c.strokeRect(14, 14, 228, 228);
    c.textAlign = "center";
    c.font = "bold 44px Arial, sans-serif";
    c.fillText("RADAR", 128, 78);
    c.font = "bold 29px Arial, sans-serif";
    c.fillText("CONTROL DE", 128, 214 - 34);
    c.fillText("VELOCIDAD", 128, 216);
    c.beginPath();
    c.arc(92, 124, 12, 0, 7);
    c.fill();
    for (const r of [30, 48, 66]) {
      c.beginPath();
      c.arc(92, 124, r, -0.55, 0.55);
      c.stroke();
    }
  });
  for (const [face, color] of [
    ["white", "#ffffff"],
    ["amber", "#ffb02e"],
  ] as const)
    cell(face, () => {
      c.fillStyle = color;
      c.fillRect(0, 0, side, side);
    });
  shared = picture(canvas);
  return shared;
}
export function picture(canvas: HTMLCanvasElement) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

type Corner = [number, number];
export class SignMesh {
  private xyz: number[] = [];
  private uv: number[] = [];
  constructor(
    private map: () => T.Texture,
    private own = false,
  ) {}
  get empty() {
    return !this.xyz.length;
  }
  // A flat face towards the drivers that travel with this heading. The
  // centre is its middle.
  face(
    [x, y, z]: V,
    yaw: number,
    w: number,
    h: number,
    [u0, v0]: Corner,
    [u1, v1]: Corner,
  ) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    const at = (a: number, b: number) => [
      x - s * a * w * 0.5,
      y + b * h * 0.5,
      z + c * a * w * 0.5,
    ];
    const p = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)],
      t = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ];
    for (const k of [0, 1, 2, 2, 3, 0]) {
      this.xyz.push(...p[k]);
      this.uv.push(...t[k]);
    }
  }
  common(at: V, yaw: number, w: number, h: number, face: Face) {
    const k = cellOf(face),
      x = k % columns,
      y = Math.floor(k / columns),
      e = 1.5 / side;
    this.face(
      at,
      yaw,
      w,
      h,
      [(x + e) / columns, 1 - (y + 1 - e) / lines],
      [(x + 1 - e) / columns, 1 - (y + e) / lines],
    );
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("gcAt", new T.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const map = this.map(),
      material = new T.MeshLambertMaterial({ side: T.DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.gcFace = { value: map };
      shader.uniforms.gcBeam = signLight;
      shader.vertexShader =
        "attribute vec2 gcAt; varying vec2 gcOn;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ngcOn=gcAt;",
        );
      shader.fragmentShader =
        "uniform sampler2D gcFace; uniform float gcBeam; varying vec2 gcOn;\n" +
        shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            `vec4 gcPrint=texture2D(gcFace,gcOn);
            if(gcPrint.a<.5)discard;
            diffuseColor.rgb=gl_FrontFacing?gcPrint.rgb:vec3(.16,.175,.185);`,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
            if(gl_FrontFacing)totalEmissiveRadiance+=gcPrint.rgb*gcBeam*(1.-smoothstep(25.,240.,length(vViewPosition)));`,
          );
    };
    material.customProgramCacheKey = () => "cartel";
    if (this.own) material.addEventListener("dispose", () => map.dispose());
    const mesh = new T.Mesh(g, material);
    mesh.name = "road-signs";
    return mesh;
  }
}
export const commonSigns = () => new SignMesh(faces);

// Roads by their number: motorways in blue, the rest as in the network of
// the island.
const plate = (ref: string): [string, string] => {
  const n = Number(ref.match(/\d+/)?.[0] ?? 999);
  if (n < 6 || n === 31) return ["#0b3d91", "#f4f6f8"];
  return n < 100 ? ["#e8761a", "#111"] : ["#f3c613", "#111"];
};
const scale = 150;
function arrow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  turn: number,
) {
  // Eighths of a turn, like the arrows of the real panels.
  const step = Math.PI / 4,
    a = Math.max(-2, Math.min(2, Math.round((turn * 1.35) / step))) * step;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, -30);
  c.lineTo(22, -4);
  c.lineTo(8, -7);
  c.lineTo(8, 28);
  c.lineTo(-8, 28);
  c.lineTo(-8, -7);
  c.lineTo(-22, -4);
  c.closePath();
  c.fill();
  c.restore();
}
function board(sign: Extract<Sign, { kind: "way" }>) {
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d")!,
    font = "bold 40px Arial, sans-serif",
    small = "bold 32px Arial, sans-serif",
    line = 50,
    [ground, ink] = sign.fast ? ["#0b3d91", "#f4f6f8"] : ["#f4f5f2", "#111"];
  const rows = sign.rows.map((r) => {
    c.font = small;
    const refs = r.refs.map((t) => ({ t, w: c.measureText(t).width + 22 }));
    c.font = font;
    const to = r.to.length ? r.to : [],
      wide = Math.max(
        0,
        ...to.map((t) => c.measureText(t).width),
        refs.reduce((s, o) => s + o.w + 10, -10),
      );
    return {
      ...r,
      to,
      refs,
      wide,
      high: Math.max(70, line * to.length + (refs.length ? 52 : 0)) + 18,
    };
  });
  const w = Math.ceil(Math.max(150, ...rows.map((r) => r.wide)) + 122),
    top = sign.exit ? 62 : 0,
    h = top + rows.reduce((s, r) => s + r.high, 0) + 14;
  canvas.width = w;
  canvas.height = h;
  c.textBaseline = "middle";
  const box = (x: number, y: number, W: number, H: number) => {
    c.beginPath();
    c.roundRect(x, y, W, H, 12);
    c.fillStyle = ground;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(x + 6, y + 6, W - 12, H - 12, 9);
    c.stroke();
  };
  if (sign.exit) {
    c.font = small;
    const text = "Salida " + sign.exit,
      wide = c.measureText(text).width + 44;
    box(w - wide, 0, wide, top - 3);
    c.fillStyle = ink;
    c.fillText(text, w - wide + 22, top / 2);
  }
  box(0, top, w, h - top);
  let y = top + 7;
  rows.forEach((r, k) => {
    if (k) {
      c.fillStyle = ink;
      c.fillRect(8, y - 2, w - 16, 4);
    }
    const left = r.turn < 0.12,
      x = left ? 92 : 26;
    c.fillStyle = ink;
    arrow(c, left ? 48 : w - 48, y + r.high / 2, r.turn);
    let v = y + 9 + line / 2;
    c.font = font;
    for (const t of r.to) {
      c.fillText(t, x, v);
      v += line;
    }
    let u = x;
    c.font = small;
    if (!r.to.length) v = y + r.high / 2;
    for (const { t, w: wide } of r.refs) {
      const [fill, text] = plate(t);
      c.fillStyle = "#f4f6f8";
      c.fillRect(u - 3, v - 23, wide + 6, 46);
      c.fillStyle = fill;
      c.fillRect(u, v - 20, wide, 40);
      c.fillStyle = text;
      c.fillText(t, u + 11, v + 2);
      u += wide + 10;
    }
    y += r.high;
  });
  return canvas;
}
function kilometre(km: number, ref: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 220;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#f4f6f8";
  c.fillRect(0, 0, 160, 220);
  const [ground, ink] = plate(ref);
  c.fillStyle = ground;
  c.fillRect(6, 6, 148, 74);
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold 40px Arial, sans-serif";
  c.fillText(ref, 80, 46);
  c.fillStyle = "#111";
  c.font = "bold 30px Arial, sans-serif";
  c.fillText("km", 80, 108);
  c.font = "bold 66px Arial, sans-serif";
  c.fillText(String(Math.floor(km)), 80, 168);
  return canvas;
}

export type Barrier = Pose & {
  length: number;
  width: number;
  y: number;
  fixture?: "column";
};
export type Setting = {
  net: Network;
  props: Batch;
  common: SignMesh;
  posts: Trunk[];
  barriers: Barrier[];
  inside: (x: number, z: number) => boolean;
  // Free of pavements and buildings.
  clear: (x: number, z: number) => boolean;
  // Free of buildings, and whether there is a pavement.
  room: (x: number, z: number) => boolean;
  paved: (x: number, z: number) => boolean;
};

// Galvanised rail with two waves, and its posts.
const wave: Corner[] = [
  [0, 0.42],
  [0.075, 0.5],
  [0, 0.585],
  [0.075, 0.67],
  [0, 0.75],
];
export function guardRail(
  props: Batch,
  f: (d: number, q: number, h?: number) => V,
  d: number,
  end: number,
  q: number,
  sign: number,
  ends = 0,
) {
  // It goes down into the ground at each end.
  const low = ends & 1 ? 0.66 : 0,
    far = ends & 2 ? 0.66 : 0;
  for (let k = 1; k < wave.length; k++) {
    const [a, h] = wave[k - 1],
      [b, i] = wave[k];
    props.quad(
      f(d, q - sign * a, h - low),
      f(end, q - sign * a, h - far),
      f(end, q - sign * b, i - far),
      f(d, q - sign * b, i - low),
      metal,
    );
  }
  if (!low)
    props.beam(
      f(d, q + sign * 0.07, -0.7),
      f(d, q + sign * 0.07, 0.7),
      0.05,
      post,
    );
}
function parapet(
  props: Batch,
  f: (d: number, q: number, h?: number) => V,
  d: number,
  end: number,
  q: number,
  sign: number,
  color: number,
) {
  const a = d + 0.3,
    c = end - 0.3,
    near = q,
    away = q + sign * 0.42,
    top = 0.62;
  const wall = (s: number, u: number, e: number, v: number) =>
    props.quad(f(s, u, -0.7), f(e, v, -0.7), f(e, v, top), f(s, u, top), color);
  wall(a, near, c, near);
  wall(a, away, c, away);
  wall(a, near, a, away);
  wall(c, near, c, away);
  props.quad(
    f(a, near, top),
    f(c, near, top),
    f(c, away, top),
    f(a, away, top),
    0xc9c4b6,
  );
}

export function furnish(
  set: Setting,
  side: Roadside,
  i: number,
  f: (d: number, q: number, h?: number) => V,
) {
  const { net, props, common, posts, barriers, inside, clear, room } = set,
    r = net.way(i),
    half = width(r) / 2,
    { yaw } = net.segment(i),
    kit = side.equipment(i);
  for (const { from, to, side: sign, ends } of kit.rails) {
    const q = sign * (half + setback),
      [x, y, z] = f((from + to) / 2, q);
    if (!inside(x, z) || !clear(x, z)) continue;
    // Nor before a pavement that begins further out.
    const [u, , v] = f((from + to) / 2, q + sign * 1.1);
    if (!clear(u, v)) continue;
    if (kit.wall)
      parapet(props, f, from, to, q, sign, r[0] % 2 ? 0x9b9384 : 0xb7b1a3);
    else guardRail(props, f, from, to, q, sign, ends);
    barriers.push({ x, y, z, yaw, length: to - from, width: 0.24 });
  }
  const rail = (d: number, sign: number) =>
    kit.rails.some((o) => o.side === sign && d >= o.from && d <= o.to);
  for (const { d, side: sign } of kit.posts) {
    const q = sign * (half + setback),
      [x, , z] = f(d, q);
    if (!inside(x, z) || !clear(x, z)) continue;
    const railed = rail(d, sign);
    if (!railed) {
      for (const [u, v, color] of [
        [-0.4, 0.68, 0xe9ebe8],
        [0.68, 0.92, 0x1d2022],
        [0.92, 1.04, 0xe9ebe8],
      ])
        for (const o of [-0.035, 0.035]) {
          props.quad(
            f(d + o, q - 0.065, u),
            f(d + o, q + 0.065, u),
            f(d + o, q + 0.065, v),
            f(d + o, q - 0.065, v),
            color,
          );
          props.quad(
            f(d - 0.035, q + 1.85 * o, u),
            f(d + 0.035, q + 1.85 * o, u),
            f(d + 0.035, q + 1.85 * o, v),
            f(d - 0.035, q + 1.85 * o, v),
            color,
          );
        }
    }
    // On the rail they stand over its upper edge.
    const h = railed ? 0.82 : 0.8;
    for (const way of [1, -1])
      common.common(
        f(d - way * 0.045, q, h),
        way > 0 ? yaw : yaw + Math.PI,
        railed ? 0.1 : 0.06,
        railed ? 0.1 : 0.17,
        way === sign ? "amber" : "white",
      );
  }
  const stand = (
    d: number,
    q: number,
    way: number,
    h: number,
    size: number,
    face: Face,
  ) => {
    const [x, , z] = f(d, q);
    if (!inside(x, z) || !clear(x, z)) return;
    props.beam(f(d, q, -0.6), f(d, q, h + size * 0.42), 0.04, back);
    common.common(
      f(d - way * 0.055, q, h),
      way > 0 ? yaw : yaw + Math.PI,
      size,
      size,
      face,
    );
    posts.push({ x, z, radius: 0.05, fixture: "sign" });
  };
  for (const { d, side: sign, way, turn } of kit.panels)
    stand(
      d,
      sign * (half + setback + 0.75),
      way,
      1.2,
      0.8,
      turn > 0 ? "right" : "left",
    );
  for (const { d, side: sign, way, turn } of kit.warnings)
    stand(
      d,
      sign * (half + setback + 0.6),
      way,
      2.05,
      0.98,
      turn > 0 ? "bendRight" : "bendLeft",
    );
  for (const o of side.limits(i))
    if (limits.includes(o.limit) && inside(o.x, o.z) && room(o.x, o.z)) {
      const y = net.roadHeight(o, i);
      props.beam([o.x, y - 0.6, o.z], [o.x, y + 2.5, o.z], 0.04, back);
      common.common(
        [
          o.x - 0.055 * Math.cos(o.yaw),
          y + 2.15,
          o.z - 0.055 * Math.sin(o.yaw),
        ],
        o.yaw,
        0.88,
        0.88,
        o.limit,
      );
      posts.push({ x: o.x, z: o.z, radius: 0.05, fixture: "sign" });
    }
}

// Signs with a text of their own, which stand beside or over the road.
export function boards(set: Setting, signs: readonly Sign[]) {
  const { net, props, common, posts, room, paved } = set,
    res: T.Mesh[] = [];
  for (const sign of signs) {
    const c = Math.cos(sign.yaw),
      s = Math.sin(sign.yaw),
      y = net.roadHeight(sign, sign.edge);
    // To the right of the post and before it.
    const at = (q: number, h: number, d = 0): V => [
      sign.x + d * c - q * s,
      y + h,
      sign.z + d * s + q * c,
    ];
    const pole = (q: number, h: number, thick: number) => {
      const [x, , z] = at(q, 0);
      props.beam(
        [x, Math.min(y, net.height(x, z)) - 0.6, z],
        at(q, h),
        thick,
        post,
      );
      posts.push({ x, z, radius: thick, fixture: "sign" });
    };
    if (sign.kind === "camera") {
      if (!room(sign.x, sign.z)) continue;
      pole(0, 2.7, 0.045);
      common.common(at(0, 2.35, -0.055), sign.yaw, 0.95, 0.95, "radar");
      // Cabinet of the camera.
      const v = (d: number, q: number, h: number) => at(q, h, d);
      for (const q of [-0.3, 0.3])
        props.quad(
          v(6, q, -0.4),
          v(6.5, q, -0.4),
          v(6.5, q, 1.7),
          v(6, q, 1.7),
          0xb9bec0,
        );
      for (const d of [6, 6.5])
        props.quad(
          v(d, -0.3, -0.4),
          v(d, 0.3, -0.4),
          v(d, 0.3, 1.7),
          v(d, -0.3, 1.7),
          0xb9bec0,
        );
      props.quad(
        v(6, -0.3, 1.7),
        v(6.5, -0.3, 1.7),
        v(6.5, 0.3, 1.7),
        v(6, 0.3, 1.7),
        0x989ea1,
      );
      props.quad(
        v(5.98, -0.17, 1.1),
        v(5.98, 0.17, 1.1),
        v(5.98, 0.17, 1.45),
        v(5.98, -0.17, 1.45),
        0x14181b,
      );
      const [x, , z] = v(6.25, 0, 0);
      posts.push({ x, z, radius: 0.3, fixture: "sign" });
      continue;
    }
    if (!room(sign.x, sign.z)) continue;
    const canvas =
      sign.kind === "km"
        ? kilometre(sign.km, sign.ref)
        : sign.kind === "way"
          ? board(sign)
          : undefined;
    if (!canvas) continue;
    const mesh = new SignMesh(() => picture(canvas), true);
    if (sign.kind === "km") {
      pole(0, 1.45, 0.035);
      mesh.face(at(0, 1.2, -0.05), sign.yaw, 0.46, 0.63, [0, 0], [1, 1]);
    } else if (sign.kind === "way") {
      const size = sign.gantry ? 1.45 : sign.fast ? 1.2 : 0.82,
        w = (canvas.width / scale) * size,
        h = (canvas.height / scale) * size;
      if (sign.gantry) {
        // An arm over the right lane.
        pole(0.3, 6.1 + h, 0.17);
        for (const up of [5.95 + h * 0.3, 5.95 + h * 0.75])
          props.beam(at(0.3, up), at(-1 - w, up), 0.09, post);
        mesh.face(
          at(-0.9 - w / 2, 5.75 + h / 2, -0.14),
          sign.yaw,
          w,
          h,
          [0, 0],
          [1, 1],
        );
      } else {
        const bottom = paved(sign.x, sign.z) ? 2.3 : sign.fast ? 1.55 : 1.35,
          centre = w / 2 - 0.35;
        for (const q of [centre - w * 0.32, centre + w * 0.32])
          pole(q, bottom + h - 0.1, 0.055);
        mesh.face(
          at(centre, bottom + h / 2, -0.075),
          sign.yaw,
          w,
          h,
          [0, 0],
          [1, 1],
        );
      }
    }
    res.push(mesh.mesh());
  }
  return res;
}
