import * as T from "three";
import { type Network, width } from "../../core/network.ts";
import { measured } from "../../core/pavements.ts";
import { SignMesh, picture } from "./road-furniture.ts";
import type { Batch, V } from "./world.ts";

// Shops at street level and what stands on the roofs of the ordinary
// buildings. The map has neither: they are an estimate from the kind of
// street, always the same for each building. The names are of trades, not of
// real businesses.

const trades: readonly (readonly [string, string, string])[] = [
  ["PANADERÍA", "#7a3b12", "#fff4dc"],
  ["FARMACIA", "#0d7a3e", "#ffffff"],
  ["CAFETERÍA", "#3b2417", "#f3d9a8"],
  ["PELUQUERÍA", "#1f1f24", "#f1c6d6"],
  ["FRUTERÍA", "#2f7d32", "#fff6c9"],
  ["BAZAR", "#b3261e", "#ffffff"],
  ["FERRETERÍA", "#c25b0b", "#ffffff"],
  ["LIBRERÍA", "#123a63", "#f4f1e4"],
  ["ÓPTICA", "#eef2f4", "#14506e"],
  ["ZAPATERÍA", "#f2eadb", "#50301d"],
  ["ALIMENTACIÓN", "#0f4f8a", "#ffdd55"],
  ["BAR", "#6b1420", "#ffe9b8"],
  ["ESTANCO", "#6d3b1a", "#ffd34d"],
  ["RESTAURANTE", "#20352c", "#e9dcb6"],
  ["TINTORERÍA", "#e8eef3", "#255a8f"],
  ["FLORISTERÍA", "#efe6f1", "#6a2c70"],
];
const awnings = [
  0x8f2f2a, 0x2e5d46, 0x274b73, 0xcfc4ae, 0xb1762f, 0x3c4146, 0x7f8f5a,
  0xb9493a,
];
const w = 512,
  h = 96;
let shared: T.CanvasTexture | undefined;
function names() {
  if (shared) return shared;
  const canvas = document.createElement("canvas");
  canvas.width = 2 * w;
  canvas.height = (trades.length / 2) * h;
  const c = canvas.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  trades.forEach(([name, ground, ink], k) => {
    const x = (k % 2) * w,
      y = Math.floor(k / 2) * h;
    c.fillStyle = ground;
    c.fillRect(x, y, w, h);
    c.fillStyle = ink;
    c.font = `bold ${k % 3 ? 54 : 50}px ${k % 3 === 2 ? "Georgia, serif" : "Arial, sans-serif"}`;
    c.fillText(name, x + w / 2, y + h / 2 + 3, w - 40);
  });
  shared = picture(canvas);
  return shared;
}
export const shopSigns = () => new SignMesh(names);

export type Front = {
  net: Network;
  signs: SignMesh;
};
type Panel = (
  l: number,
  r: number,
  y: number,
  Y: number,
  o: number,
  c: number,
) => void;

// Share of shops, in eighths, that the streets in front of a wall have.
function liveliness(
  net: Network,
  x: number,
  z: number,
  nx: number,
  nz: number,
) {
  let share = 0;
  for (const i of net.near(x + 5 * nx, z + 5 * nz, 12)) {
    const r = net.way(i);
    if (r[8] || r[3] < 2 || r[3] > 7) continue;
    const p = net.project({ x, z }, i),
      d = p.d - width(r) / 2;
    if (d > (r[3] < 5 ? 11 : 7.5) || d < 0.4) continue;
    // In front of the wall, not behind it.
    const q = net.point(i, p.t);
    if ((q.x - x) * nx + (q.z - z) * nz < 0.6 * p.d) continue;
    share = Math.max(share, r[3] < 5 ? 6 : r[3] === 5 ? 4 : 1);
  }
  return share;
}
export const facesStreet = (
  net: Network,
  x: number,
  z: number,
  nx: number,
  nz: number,
) => !measured({ x, z }) && liveliness(net, x, z, nx, nz) > 0;
// Whether a wall has shops: a street with life passes right before it.
export function hasShops(
  net: Network,
  x: number,
  z: number,
  nx: number,
  nz: number,
  seed: number,
) {
  if (measured({ x, z })) return false;
  return (seed >>> 3) % 8 < liveliness(net, x, z, nx, nz);
}

// One shop in each pair of bays, but for the entrance of the building.
export function shops(
  b: Batch,
  front: Front,
  f: (t: number, y: number, o?: number) => V,
  panel: Panel,
  wide: number,
  bays: number,
  entrance: boolean,
  level: (t: number) => number,
  sign: number,
  seed: number,
  dx: number,
  dz: number,
) {
  const size = wide / bays;
  for (let i = 0; i < bays; i++) {
    const x = size * (i + 0.5);
    if (entrance && Math.abs(x - wide / 2) < 1.95) continue;
    const y =
        Math.max(level(x - size / 2), level(x + size / 2), level(x)) + 0.06,
      half = Math.min(size / 2 - 0.16, 2.1),
      key =
        (Math.imul(seed + 31 * Math.floor(i / 2), 0x9e3779b1) >>> 8) & 0xffff,
      trade = key % trades.length,
      frame = [0x2a2d30, 0x5b5f63, 0x6a4630, 0xd8d6cf][(key >> 4) % 4];
    panel(x - half, x + half, y - 0.5, y + 2.62, sign * 0.055, frame);
    const door = i % 2 === 0;
    for (const [l, r, low] of door
      ? ([
          [-half + 0.09, half - 1.12, 0.42],
          [half - 1.03, half - 0.09, 0.04],
        ] as const)
      : ([[-half + 0.09, half - 0.09, 0.42]] as const)) {
      if (r - l < 0.3) continue;
      const glass = b.xyz.length;
      panel(x + l, x + r, y + low, y + 2.44, sign * 0.085, 0x3d5058);
      if (b.xyz.length - glass === 18) b.glazing.pane(glass, dx, dz);
    }
    // Board with the trade over both windows of the shop.
    const last = i % 2 === 1 || i + 1 === bays,
      other =
        i % 2 === 1 && !(entrance && Math.abs(x - size - wide / 2) < 1.95),
      from = other ? x - size : x;
    panel(
      x - size / 2 + 0.06,
      x + size / 2 - 0.06,
      y + 2.62,
      y + 3.06,
      sign * 0.1,
      0x3a3d40,
    );
    if (last) {
      const middle = (from + x) / 2,
        wideSign = Math.min(2.5, size - 0.3),
        at = f(middle, y + 2.84, sign * 0.125),
        k = trade;
      front.signs.face(
        at,
        // Read from the street: opposite to the way out of the wall.
        Math.atan2(dx * sign, -dz * sign),
        wideSign,
        0.4,
        [(k % 2) / 2, 1 - (Math.floor(k / 2) + 1) / (trades.length / 2)],
        [(k % 2) / 2 + 0.5, 1 - Math.floor(k / 2) / (trades.length / 2)],
      );
    }
    if ((key >> 7) % 5 < 3) {
      const color = awnings[(key >> 9) % awnings.length],
        out = sign * 1.05,
        l = x - half,
        r = x + half;
      b.quad(
        f(l, y + 2.66, sign * 0.1),
        f(r, y + 2.66, sign * 0.1),
        f(r, y + 2.3, out),
        f(l, y + 2.3, out),
        color,
      );
      panel(l, r, y + 2.12, y + 2.3, out, color);
    }
  }
}

const inside = (p: readonly T.Vector2[], x: number, z: number) => {
  let odd = false;
  for (let k = 0, m = p.length - 1; k < p.length; m = k++)
    if (
      p[k].y > z !== p[m].y > z &&
      x < ((p[m].x - p[k].x) * (z - p[k].y)) / (p[m].y - p[k].y) + p[k].x
    )
      odd = !odd;
  return odd;
};
// Corners where the outline really turns.
function outline(p: readonly T.Vector2[]) {
  return p.filter((b, k) => {
    const a = p[(k + p.length - 1) % p.length],
      c = p[(k + 1) % p.length],
      u = b.clone().sub(a),
      v = c.clone().sub(b);
    return Math.abs(u.cross(v)) > 0.12 * u.length() * v.length();
  });
}
const tiles = [0x9a4a31, 0xa85a3a, 0x8d4630];
// Tiled roof of the houses of the hills. Returns false where it does not fit.
export function tiledRoof(
  b: Batch,
  corners: readonly T.Vector2[],
  top: number,
  seed: number,
) {
  const p = outline(corners);
  if (p.length !== 4) return false;
  const side = (k: number) => p[(k + 1) % 4].clone().sub(p[k % 4]),
    s = [0, 1, 2, 3].map(side);
  for (let k = 0; k < 4; k++)
    if (
      Math.abs(s[k].dot(s[(k + 1) % 4])) >
      0.3 * s[k].length() * s[(k + 1) % 4].length()
    )
      return false;
  const long =
      s[0].length() + s[2].length() > s[1].length() + s[3].length() ? 0 : 1,
    deep = Math.min(s[1 - long].length(), s[3 - long].length()),
    size = Math.min(s[long].length(), s[long + 2].length());
  if (deep < 3.5 || deep > 13 || size > 26) return false;
  // Middle of the two short sides, and the ridge between them.
  const m = (k: number) =>
      p[k % 4]
        .clone()
        .add(p[(k + 1) % 4])
        .multiplyScalar(0.5),
    a = m(long + 1),
    c = m(long + 3),
    axis = c.clone().sub(a),
    hip = Math.min(0.42, (deep * 0.42) / axis.length()),
    h = deep * 0.21,
    at = (v: T.Vector2, y: number, o = 0): V => {
      const mid = a.clone().add(c).multiplyScalar(0.5),
        d = v.clone().sub(mid);
      return [
        v.x + (d.x / (d.length() || 1)) * o,
        top + y,
        v.y + (d.y / (d.length() || 1)) * o,
      ];
    },
    u = at(a.clone().addScaledVector(axis, hip), h),
    v = at(a.clone().addScaledVector(axis, 1 - hip), h),
    e = p.map((q) => at(q, -0.02, 0.45)),
    color = tiles[seed % tiles.length];
  const k = long;
  // p[k]..p[k+1] is a long side, p[k+1]..p[k+2] the short side of a.
  b.quad(e[k % 4], e[(k + 1) % 4], u, v, color);
  b.tri(e[(k + 1) % 4], e[(k + 2) % 4], u, color);
  b.quad(e[(k + 2) % 4], e[(k + 3) % 4], v, u, color);
  b.tri(e[(k + 3) % 4], e[k % 4], v, color);
  return true;
}
// Stair head, water tanks and aerials of a flat roof.
export function rooftop(
  b: Batch,
  corners: readonly T.Vector2[],
  top: number,
  seed: number,
  wall: number,
) {
  let area = 0;
  for (let k = 0, m = corners.length - 1; k < corners.length; m = k++)
    area += corners[m].x * corners[k].y - corners[k].x * corners[m].y;
  area = Math.abs(area) / 2;
  if (area < 45) return;
  const first = corners[0],
    next = corners[1],
    yaw = Math.atan2(next.y - first.y, next.x - first.x),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  let state = seed * 7919 + 17;
  const rand = () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const p of corners) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.y);
    maxZ = Math.max(maxZ, p.y);
  }
  // A place with room around it, or nothing.
  const place = (reach: number) => {
    for (let k = 0; k < 7; k++) {
      const x = minX + rand() * (maxX - minX),
        z = minZ + rand() * (maxZ - minZ);
      if (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].every(([i, j]) =>
          inside(
            corners,
            x + reach * (i * c - j * s),
            z + reach * (i * s + j * c),
          ),
        )
      )
        return { x, z };
    }
  };
  const box = (
    { x, z }: { x: number; z: number },
    l: number,
    d: number,
    low: number,
    high: number,
    color: number,
    cover: number,
  ) => {
    const v = (i: number, j: number, y: number): V => [
      x + (i * l * c - j * d * s) / 2,
      top + y,
      z + (i * l * s + j * d * c) / 2,
    ];
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    ring.forEach(([i, j], k) => {
      const [m, n] = ring[(k + 1) % 4];
      b.quad(v(i, j, low), v(m, n, low), v(m, n, high), v(i, j, high), color);
    });
    b.quad(
      v(-1, -1, high),
      v(1, -1, high),
      v(1, 1, high),
      v(-1, 1, high),
      cover,
    );
  };
  const count = Math.min(3, 1 + Math.floor(area / 260));
  for (let k = 0; k < count; k++) {
    if (area > 70 && rand() < 0.75) {
      const at = place(2);
      if (at) {
        box(at, 3.1, 2.3, 0, 2.35, wall, 0xbdb3a2);
        // Its door to the roof.
        const o = { x: at.x + 1.17 * s, z: at.z - 1.17 * c };
        box(o, 0.8, 0.05, 0.05, 1.95, 0x6b5a48, 0x6b5a48);
      }
    }
    const at = place(0.9);
    if (at && rand() < 0.8) {
      const color = [0xe9e8e2, 0x2b3a4a, 0x9fb4bd, 0xd9c9a4][
          Math.floor(rand() * 4)
        ],
        n = 8,
        r = 0.55,
        tall = 1.25;
      box(at, 1.2, 1.2, 0, 0.3, 0x9d9486, 0x9d9486);
      for (let j = 0; j < n; j++) {
        const u = (2 * Math.PI * j) / n,
          v = (2 * Math.PI * (j + 1)) / n,
          p = (a: number, y: number, q = r): V => [
            at.x + q * Math.cos(a),
            top + y,
            at.z + q * Math.sin(a),
          ];
        b.quad(p(u, 0.3), p(v, 0.3), p(v, 0.3 + tall), p(u, 0.3 + tall), color);
        b.tri(
          p(u, 0.3 + tall),
          p(v, 0.3 + tall),
          [at.x, top + 0.48 + tall, at.z],
          color,
        );
      }
    }
    const mast = place(0.4);
    if (mast && rand() < 0.7) {
      const y = top + 2.6;
      b.beam([mast.x, top, mast.z], [mast.x, y, mast.z], 0.022, 0x8d9296);
      for (const [q, l] of [
        [0, 0.55],
        [0.28, 0.42],
        [-0.26, 0.62],
      ])
        b.beam(
          [mast.x + q * c + l * s, y - 0.12, mast.z + q * s - l * c],
          [mast.x + q * c - l * s, y - 0.12, mast.z + q * s + l * c],
          0.012,
          0x9aa0a4,
        );
      b.beam(
        [mast.x - 0.4 * c, y - 0.12, mast.z - 0.4 * s],
        [mast.x + 0.45 * c, y - 0.12, mast.z + 0.45 * s],
        0.014,
        0x9aa0a4,
      );
    }
  }
}
