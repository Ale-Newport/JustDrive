import { GallerySigns } from "./gallery-signs.ts";
import type { Barrier } from "./road-furniture.ts";
import { streetLens } from "./street-lighting.ts";
import { canopyPosts, onShopWalk } from "./shop-walk.ts";
import { galleryWalks, type GalleryWalk } from "./gallery-walk.ts";
import { roofDeck } from "./roof-deck.ts";
import type { Trunk } from "../../core/contact.ts";
import * as T from "three";
import plan from "./mall.json";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";

// Revalidate the whole ring before hiding a generic plot. The north
// building straddles both kilometre tiles and the southern one spans three.
const plots = [...plan.plots, ...plan.roofs].map((p) => [
  p.height * 10,
  ...p.outline.flat().map((n) => Math.round(n * 10)),
]);
export function mallIndex(row: number[]) {
  if (row[1] < 450860 || row[1] > 452110 || row[2] < 118090 || row[2] > 121940)
    return -1;
  return plots.findIndex(
    (r) => r.length === row.length && r.every((v, i) => v === row[i]),
  );
}
const metal = 0x5e6b71,
  stone = 0xcfc1a6,
  trim = 0xe5e4d9,
  glass = 0x476879;
type Line = (u: number, y: number, n?: number) => V;

// Simple original wayfinding, without commercial logos or advertisements.
export function lettering(
  group: T.Group,
  f: Line,
  mid: number,
  y: number,
  width: number,
  main: string,
  sub: string,
  tint: string,
  offset: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.fillStyle = tint;
  c.fillRect(0, 0, 1024, 192);
  c.fillStyle = "#faf9ef";
  c.font = "bold 97px Arial";
  c.textAlign = "center";
  c.fillText(main, 512, 112, 948);
  c.fillStyle = "#e8ded3";
  c.font = "bold 30px Arial";
  c.fillText(sub, 512, 161);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new T.Mesh(
    new T.PlaneGeometry(width, (width * 192) / 1024),
    new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.41,
      roughness: 0.72,
    }),
  );
  const [x, h, z] = f(mid, y, offset),
    [X, , Z] = f(mid, y, offset + 1);
  sign.position.set(x, h, z);
  sign.rotation.y = Math.atan2(X - x, Z - z);
  group.add(sign);
}

export function shell(
  b: Batch,
  points: number[][],
  bottom: number,
  top: number,
  base: number,
  roof: number,
) {
  const ring = points.map(([x, z]) => new T.Vector2(x, z));
  const corners = ring.map((p) => [p.x, top, p.y] as V);
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(ring.slice(), []))
    b.tri(corners[a], corners[d], corners[c], roof);
  const sign = T.ShapeUtils.isClockWise(ring) ? -1 : 1;
  return ring.map((a, i) => {
    const d = ring[(i + 1) % ring.length],
      w = a.distanceTo(d),
      dx = (d.x - a.x) / w,
      dz = (d.y - a.y) / w;
    const f: Line = (u, y, o = 0) => [
      a.x + dx * u + sign * dz * o,
      y,
      a.y + dz * u - sign * dx * o,
    ];
    b.quad(f(0, bottom), f(w, bottom), f(w, top), f(0, top), base);
    member(b, f(0, top + 0.07), f(w, top + 0.07), 0.19, 0.22, trim);
    return { f, w, dx, dz, i, nx: dz * sign, nz: -dx * sign };
  });
}

// The canopy posts along the shopping street are aligned with the axes
// of their concrete shoes. Model the folded faces, inspection cover and
// anchor bolts in that frame. Do not rotate or widen the collision box.
export function columnFinish(
  b: Batch,
  x: number,
  z: number,
  floor: number,
  h: number,
  nx: number,
  nz: number,
) {
  const axisX = Math.abs(nx) > Math.abs(nz);
  const c = axisX ? Math.sign(nx) : 0,
    s = axisX ? 0 : Math.sign(nz);
  const p = (u: number, y: number, d: number): V => [
    x - s * u + c * d,
    floor + y,
    z + c * u + s * d,
  ];
  const panel = (
    a: number,
    l: number,
    r: number,
    d: number,
    y: number,
    Y: number,
    color: number,
  ) => b.quad(p(a, y, l), p(r, y, d), p(r, Y, d), p(a, Y, l), color);
  // A 14 mm fold along the arris and a 10 mm return to the seam.
  const extent = h - floor;
  for (let j = 0; j < 4; j++) {
    const side = (u: number, d: number) =>
      j === 0 ? [u, d] : j === 1 ? [d, -u] : j === 2 ? [-u, -d] : [-d, u];
    const rim = [
      [-0.106, 0.12],
      [-0.079, 0.12],
      [-0.069, 0.114],
      [-0.059, 0.12],
      [0.106, 0.12],
      [0.12, 0.106],
    ];
    const paint = [0x647378, 0x344348, 0x4d5c61, metal, 0x75868a];
    for (let i = 0; i < rim.length - 1; i++) {
      const a = side(rim[i][0], rim[i][1]),
        d = side(rim[i + 1][0], rim[i + 1][1]);
      panel(a[0], a[1], d[0], d[1], -0.42, extent, paint[i]);
    }
    const cap = side(0.106, 0.12),
      tip = side(0.12, 0.106);
    b.tri(
      p(0, extent, 0),
      p(cap[0], extent, cap[1]),
      p(tip[0], extent, tip[1]),
      metal,
    );
    const start = side(-0.106, 0.12);
    b.tri(
      p(0, extent, 0),
      p(start[0], extent, start[1]),
      p(cap[0], extent, cap[1]),
      metal,
    );
  }
  // The removable cover faces the pavement. Its shadow line and
  // countersunk screw heads occupy different depths from the shaft.
  const cover = (
    a: number,
    r: number,
    y: number,
    Y: number,
    d: number,
    col: number,
  ) => panel(a, d, r, d, y, Y, col);
  cover(-0.091, 0.091, 0.438, 0.798, 0.126, 0x26373d);
  cover(-0.085, 0.085, 0.444, 0.792, 0.132, 0x6a787d);
  for (const u of [-0.067, 0.067])
    for (const y of [0.467, 0.769])
      cover(u - 0.008, u + 0.008, y - 0.008, y + 0.008, 0.139, 0xb5b7ad);
  for (let j = 0; j < 4; j++) {
    const y = 0.645 + j * 0.024;
    cover(-0.05, 0.05, y, y + 0.01, 0.138, 0x343d3d);
  }
  // Each anchor sits on the exposed 4 cm edge of the base plate.
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const bolt = (y: number) => p(i * 0.153, y, j * 0.153);
      b.post(bolt(0.228), bolt(0.251), 0.015, 0.015, 0x575955, 6);
      const [u, Y, v] = bolt(0.251);
      b.circle(u, Y, v, 0.015, 0xb7b8ad, undefined, 6);
    }
}

export function entrance(
  b: Batch,
  net: Network,
  wall: ReturnType<typeof shell>[number],
  h: number,
  depth: number,
  detail: boolean,
  columns?: Barrier[],
) {
  const p = 0x49585c,
    light = 0xe6e1d7;
  const { w, f } = wall;
  // The promenade rises independently of the floor slabs. Sample each
  // post and keep the braces clear of the pavement at the uphill end.
  const posts = canopyPosts(wall).map((x) => {
    const [a, , d] = f(x, 0, depth - 0.67);
    const floor = net.height(a, d) + 0.16;
    h = Math.max(h, floor + 2.86);
    return { x, floor };
  });
  b.quad(f(0, h), f(0, h, depth), f(w, h, depth), f(w, h), p);
  member(b, f(0, h, depth), f(w, h, depth), 0.25, 0.41, light);
  if (detail) {
    // Separate panels, recessed downlights and the inner fascia sit
    // above the clear opening. Fit whole panels to each return.
    const count = Math.ceil(w / 2.95);
    member(
      b,
      f(0, h - 0.06, 0.24),
      f(w, h - 0.06, 0.24),
      0.146,
      0.16,
      0x35434a,
    );
    for (let i = 0; i < count; i++) {
      const along = ((i + 0.5) * w) / count,
        centre = depth * 0.49;
      if (i)
        member(
          b,
          f((i * w) / count, h - 0.012, 0),
          f((i * w) / count, h - 0.012, depth),
          0.027,
          0.023,
          0x303c40,
        );
      if (w / count < 0.75) continue;
      const lamp = (at: number, d: number, height: number) =>
        f(along + at, h - height, centre + d);
      member(
        b,
        lamp(-0.32, 0, 0.033),
        lamp(0.32, 0, 0.033),
        0.18,
        0.06,
        0x243236,
      );
      b.quad(
        lamp(-0.286, -0.064, 0.066),
        lamp(0.286, -0.064, 0.066),
        lamp(0.286, 0.064, 0.066),
        lamp(-0.286, 0.064, 0.066),
        streetLens(0xfaf3dc),
      );
    }
  }
  for (const { x, floor } of posts) {
    // Vertical members have a world-aligned square section. The lower
    // shoe is wider than the shaft and meets the bumper first.
    const [cx, , cz] = f(x, 0, depth - 0.67);
    columns?.push({
      x: cx,
      z: cz,
      y: floor - 0.16,
      yaw: 0,
      width: 0.36,
      length: 0.36,
      fixture: "column",
    });
    const brace = Math.max(h - 1.6, floor + 2.33);
    if (detail) columnFinish(b, cx, cz, floor, h, wall.nx, wall.nz);
    else
      member(
        b,
        f(x, floor - 0.42, depth - 0.67),
        f(x, h, depth - 0.67),
        0.24,
        0.24,
        metal,
      );
    member(b, f(x, brace, depth - 0.67), f(x, h, depth), 0.13, 0.13, light);
    member(b, f(x, brace, depth - 0.67), f(x, h, 0.2), 0.13, 0.13, light);
    {
      const end = (y: number) => f(x, floor + y, depth - 0.67);
      member(b, end(-0.14), end(0.194), 0.338, 0.338, 0x676863);
      member(b, end(0.194), end(0.228), 0.36, 0.36, 0xb7b9b1);
      if (detail) {
        member(b, end(-0.14), end(0.041), 0.36, 0.36, 0x424442);
        member(b, end(0.229), end(0.245), 0.277, 0.277, 0x374242);
        member(
          b,
          end(brace - floor - 0.075),
          end(brace - floor + 0.075),
          0.288,
          0.288,
          0x7d8c8a,
        );
      }
    }
    if (detail)
      member(b, f(x, h - 0.06, 0.04), f(x, h - 0.06, depth), 0.1, 0.19, trim);
  }
}
function dome(b: Batch, x: number, z: number, r: number, roof: number) {
  const f = (i: number, j: number): V => {
    const a = (i * Math.PI) / 12,
      t = (j * Math.PI) / 10;
    return [
      x + r * Math.cos(t) * Math.cos(a),
      roof + 0.3 + r * 0.38 * Math.sin(t),
      z + r * Math.cos(t) * Math.sin(a),
    ];
  };
  for (let i = 0; i < 24; i++) {
    member(b, f(i, 0), f(i + 1, 0), 0.32, 0.67, trim);
    for (let j = 0; j < 5; j++) {
      const tint = (i + j) % 3 === 0 ? 0x658495 : 0x98b2bd;
      b.tri(f(i, j), f(i, j + 1), f(i + 1, j), tint);
      if (j < 4) b.tri(f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), tint);
      if (i % 2 === 0) member(b, f(i, j), f(i, j + 1), 0.124, 0.13, 0xdbdcd7);
      if (j === 2) member(b, f(i, j), f(i + 1, j), 0.1, 0.11, trim);
    }
  }
}

const shopPitch = 8.5;

// Match the packed wall heading used by the fragment shader. Project
// the face of the glass, including its 71 mm setback from the frame.
function shopGrid(wall: ReturnType<typeof shell>[number]) {
  const { f, dx, dz } = wall;
  const heading = Math.round(Math.atan2(dz, dx) * 4800) / 4800;
  const [a, , b] = f(0, 0, 0.071);
  const c = Math.cos(heading),
    s = Math.sin(heading);
  const offset = (a - 45200) * c + (b - 11920) * s;
  const stride = dx * c + dz * s;
  return {
    room: (u: number) => Math.floor((offset + stride * u) / shopPitch),
    station: (id: number) => (id * shopPitch - offset) / stride,
  };
}

// Intersect the actual façade with the same grid as the interior shader.
// The packed heading has finite precision, visible on the longer walls.
// Keep only complete openings with space above the walk and no masonry,
// change of level or column across the path. These are visual modules,
// not mapped public entrances or navigation destinations.
export function shopDoors(
  wall: ReturnType<typeof shell>[number],
  net: Network,
  low: number,
  high: number,
  south: boolean,
) {
  const { w, f } = wall;
  if (!onShopWalk(south, wall.i)) return [];
  const grid = shopGrid(wall);
  const n = Math.max(1, Math.round(w / 2.16));
  const posts = !south || w < 30 ? canopyPosts(wall) : [];
  const doors: { u: number; floor: number }[] = [];
  for (let k = grid.room(0); k <= grid.room(w); k++) {
    const u = grid.station(k + 0.5);
    if (u < 1.17 || u > w - 1.17) continue;
    const first = Math.floor(((u - 1.07) * n) / w),
      last = Math.floor(((u + 1.07) * n) / w);
    if (south && (first % 10 > 6 || last % 10 > 6)) continue;
    if (posts.some((x) => Math.abs(x - u) < 1.15)) continue;
    const levels = [-1.04, 0, 1.04].map((q) => {
      const [x, , z] = f(u + q, 0, 0.37);
      return net.height(x, z) + 0.16;
    });
    const floor = Math.max(...levels);
    if (
      floor < low + 0.24 ||
      floor > high - 3.54 ||
      floor - Math.min(...levels) > 0.16
    )
      continue;
    doors.push({ u, floor });
  }
  return doors;
}

// Ribbed entrance mat on the actual pavement grade. Join the raised
// threshold to the walk instead of projecting the floor through a slope.
export function entranceMat(
  b: Batch,
  f: Line,
  u: number,
  floor: number,
  net: Network,
) {
  function pt(x: number, d: number, h = 0): V {
    const [X, , Z] = f(u + x, 0, d);
    const k = Math.min(1, Math.max(0, (d - 0.374) / 0.48));
    const level = net.height(X, Z) + 0.149;
    return [
      X,
      Math.max(level, floor + 0.003 + (level - floor - 0.003) * k) + h,
      Z,
    ];
  }
  const strip = (
    x: number,
    X: number,
    z: number,
    Z: number,
    h: number,
    tint: number,
  ) => {
    b.quad(pt(x, z, h), pt(X, z, h), pt(X, Z, h), pt(x, Z, h), tint);
  };
  const rows = 16,
    pitch = 0.057;
  for (let i = 0; i < rows; i++) {
    const d = 0.375 + pitch * i;
    strip(-0.978, 0.978, d, d + pitch, 0, 0x353837);
    for (const s of [-1, 1])
      strip(0.978 * s, 1.016 * s, d, d + pitch, 0, 0xa9a89a);
    if (!i || i === rows - 1)
      strip(-0.978, 0.978, d + 0.006, d + 0.041, 0.004, 0x979786);
    else {
      strip(-0.978, 0.978, d + 0.007, d + 0.017, 0.004, 0x81827a);
      strip(
        -0.978,
        0.978,
        d + 0.019,
        d + 0.046,
        0.003,
        i % 3 ? 0x514f47 : 0x57534c,
      );
    }
  }
}

function shopDoor(b: Batch, f: Line, u: number, floor: number) {
  const p = (x: number, y: number, d: number) => f(u + x, floor + y, d);
  const strip = (
    x: number,
    X: number,
    y: number,
    Y: number,
    d: number,
    tint: number,
  ) => b.quad(p(x, y, d), p(X, y, d), p(X, Y, d), p(x, Y, d), tint);
  const rail = 0x9ca8a7;
  member(
    b,
    p(-1.07, -0.125, 0.218),
    p(1.07, -0.125, 0.218),
    0.31,
    0.25,
    0x89877e,
  );
  // Anti-slip grooves, a recessed runner and the foot of the jamb.
  for (const z of [0.163, 0.215, 0.267, 0.319])
    b.quad(
      p(-1, 0.003, z),
      p(1, 0.003, z),
      p(1, 0.003, z + 0.016),
      p(-1, 0.003, z + 0.016),
      0x42494a,
    );
  // Raised drive box, guide channel and infrared detector.
  member(
    b,
    p(-1.113, 2.351, 0.175),
    p(1.113, 2.351, 0.175),
    0.21,
    0.224,
    metal,
  );
  member(
    b,
    p(-0.123, 2.342, 0.301),
    p(0.123, 2.342, 0.301),
    0.074,
    0.095,
    0x273337,
  );
  strip(-1.08, 1.08, 2.247, 2.27, 0.284, 0x31383c);
  // A thin, indirect light under the head of the door. The two
  // perforated intake grilles flank the sensor, clear of the glass.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const y = 2.305 + 0.027 * j;
      strip(0.49 * s, 0.93 * s, y, y + 0.013, 0.284, 0x293637);
    }
    strip(0.16 * s, 1.04 * s, 2.273, 2.295, 0.284, streetLens(0xfde5b5));
  }
  // Double-sided projecting wayfinding blade with a shopping bag
  // pictogram. Fit it above the left end of the motor housing.
  member(
    b,
    p(-0.77, 2.646, 0.074),
    p(-0.77, 2.646, 0.393),
    0.054,
    0.058,
    0x4a5656,
  );
  member(
    b,
    p(-0.77, 2.646, 0.392),
    p(-0.77, 2.646, 0.903),
    0.068,
    0.446,
    0x334646,
  );
  const mark = streetLens(0xf4e7cd);
  for (const sign of [-1, 1]) {
    const tag = (d: number, h: number, inset = 0) =>
      p(-0.77 + sign * (0.04 + inset), 2.646 + h, 0.649 + d);
    b.quad(
      tag(-0.229, -0.201),
      tag(0.229, -0.201),
      tag(0.229, 0.201),
      tag(-0.229, 0.201),
      0x2d6866,
    );
    const icon = (d: number, h: number) => tag(d, h, 0.004);
    b.quad(
      icon(-0.12, -0.125),
      icon(0.12, -0.125),
      icon(0.093, 0.048),
      icon(-0.093, 0.048),
      mark,
    );
    for (let i = 0; i < 8; i++) {
      const ring = (j: number, r: number) =>
        icon(
          r * Math.cos((j * Math.PI) / 8),
          0.044 + r * Math.sin((j * Math.PI) / 8),
        );
      b.quad(
        ring(i, 0.054),
        ring(i + 1, 0.054),
        ring(i + 1, 0.078),
        ring(i, 0.078),
        mark,
      );
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 1.017;
    strip(x - 0.05, x + 0.05, 0, 2.24, 0.234, rail);
    for (const a of [x - 0.05, x + 0.05])
      b.quad(
        p(a, 0, 0.073),
        p(a, 0, 0.234),
        p(a, 2.24, 0.234),
        p(a, 2.24, 0.073),
        metal,
      );
    const left = sign * 0.034,
      right = sign * 0.966;
    strip(left, right, 0.018, 0.151, 0.117, metal);
    strip(left, right, 2.181, 2.235, 0.117, rail);
    for (const h of [0.91, 1.44]) {
      strip(left, right, h, h + 0.038, 0.084, 0xd3ddd8);
      strip(left, right, h - 0.029, h - 0.016, 0.084, 0x77999b);
    }
    // Two frosted sliding-leaf pictograms face opposite directions.
    const tag = (x: number, h: number, depth: number) =>
      p(sign * (0.5 + x), 1.187 + h, depth);
    for (let i = 0; i < 16; i++) {
      const point = (j: number) =>
        tag(
          0.106 * Math.cos((j * Math.PI) / 8),
          0.106 * Math.sin((j * Math.PI) / 8),
          0.084,
        );
      b.tri(tag(0, 0, 0.084), point(i), point(i + 1), 0x226064);
    }
    for (const s of [-1, 1])
      b.quad(
        tag(-0.014, 0, 0.092),
        tag(0.01, 0, 0.092),
        tag(-0.046, s * 0.057, 0.092),
        tag(-0.057, s * 0.041, 0.092),
        0xe2e1cf,
      );
    strip(sign * 0.011, sign * 0.041, 0, 2.24, 0.121, rail);
  }
  strip(-0.011, 0.011, 0, 2.24, 0.119, 0x172b32);
}

// The glass floor stays level within each shop. Its exterior apron
// follows the sloping footway instead, and stops at both door jambs.
export function shopSill(
  b: Batch,
  f: Line,
  net: Network,
  u: number,
  end: number,
  door?: number,
) {
  function panel(a: number, d: number) {
    if (d - a < 0.036) return;
    const edge = (x: number) => {
      const [X, , Z] = f(x, 0, 0.154);
      return net.height(X, Z) + 0.14;
    };
    const left = edge(a),
      right = edge(d);
    const line = (h: number, z: number): [V, V] => [
      f(a, left + h, z),
      f(d, right + h, z),
    ];
    const strip = (
      h: number,
      z: number,
      H: number,
      Z: number,
      c: number,
      lo = 1,
      hi = 1,
    ) => {
      const [l, r] = line(h, z),
        [L, R] = line(H, Z);
      b.reveal(l, r, R, L, c, lo, hi);
    };
    // Dark stone toe, brushed metal drip, sloped return and glazing bead.
    strip(-0.15, 0.146, 0.116, 0.146, 0x897e70, 0.32, 0.86);
    strip(0.116, 0.146, 0.131, 0.165, 0x504a42);
    strip(0.131, 0.165, 0.158, 0.165, 0x9ca5a1);
    strip(0.158, 0.165, 0.17, 0.086, 0xc0c6bc, 1, 0.65);
    strip(0.17, 0.086, 0.192, 0.086, 0x303935);
    for (const [x, y] of [
      [a, left],
      [d, right],
    ])
      b.quad(
        f(x, y - 0.15, 0.071),
        f(x, y - 0.15, 0.146),
        f(x, y + 0.158, 0.165),
        f(x, y + 0.17, 0.071),
        0x554f48,
      );
  }
  const a = u + 0.043,
    d = end - 0.043;
  if (door === undefined) panel(a, d);
  else {
    panel(a, Math.min(d, door - 1.07));
    panel(Math.max(a, door + 1.07), d);
  }
}

export function curtain(
  b: Batch,
  wall: ReturnType<typeof shell>[number],
  low: number,
  high: number,
  detail: boolean,
  south: boolean,
  net?: Network,
  signs?: GallerySigns,
  walks?: GalleryWalk[],
) {
  const { w, f, dx, dz } = wall;
  const n = Math.max(1, Math.round(w / (detail ? 2.16 : 4.7)));
  const tile = (i: number, y: number, h: number, color: number, z: number) => {
    const a = (w * i) / n,
      d = (w * (i + 1)) / n;
    b.quad(f(a, y, z), f(d, y, z), f(d, h, z), f(a, h, z), color);
  };
  // Along the sloping promenade, keep the same shop floor across a
  // group of adjacent lights. Upper galleries use the structural slab.
  const doors = net ? shopDoors(wall, net, low, high, south) : [];
  walks?.push(...galleryWalks(wall, doors, south));
  const grid = shopGrid(wall);
  const levels = new Map<number, number>();
  for (const d of doors) levels.set(grid.room(d.u), d.floor);
  // A level belongs to a shop, not to an arbitrary run of mullions.
  // Use the centre of the part of the room actually behind this wall
  // when there isn't a measured door sill to carry across the display.
  const level = (id: number) => {
    if (!net) return low;
    let h = levels.get(id);
    if (h === undefined) {
      const left = Math.max(0, grid.station(id)),
        right = Math.min(w, grid.station(id + 1));
      const [x, , z] = f((left + right) * 0.5, 0, 2.1);
      h = Math.min(high - 3.54, Math.max(low, net.height(x, z) + 0.16));
      levels.set(id, h);
    }
    return h;
  };
  for (let j = 0; j < n; j++) {
    const u = (w * j) / n;
    const end = (w * (j + 1)) / n;
    const door = doors.find((d) => d.u + 1.07 > u && d.u - 1.07 < end);
    const dark = south && !door && j % 10 > 6;
    tile(j, low, high - 0.48, dark ? 0x746e63 : glass, 0.049);
    if (detail && dark && net && end - u > 1.3) {
      const base = level(grid.room((u + end) / 2));
      // Only the blind lights of the lower south gallery. No doors,
      // display glazing or collision boundaries are moved.
      const back = (
        a: number,
        bx: number,
        y: number,
        Y: number,
        z: number,
        c: number,
      ) => b.quad(f(a, y, z), f(bx, y, z), f(bx, Y, z), f(a, Y, z), c);
      const l = u + 0.088,
        r = end - 0.088,
        m = (l + r) / 2;
      back(l, r, low, high - 1.355, 0.067, 0x26373a);
      for (const [a, d] of [
        [l + 0.036, m - 0.016],
        [m + 0.016, r - 0.036],
      ]) {
        back(a, d, low, high - 1.38, 0.083, 0x657376);
        back(a, d, base + 0.016, base + 0.212, 0.101, 0x91968f);
        const y = base + 0.355,
          Y = high - 1.512;
        if (Y - y < 0.22) continue;
        back(a + 0.072, d - 0.072, y, Y, 0.094, 0x233339);
        const n = Math.floor((Y - y) / 0.102);
        for (let k = 0; k < n; k++) {
          const z = y + (k * (Y - y)) / n;
          b.quad(
            f(a + 0.077, z, 0.127),
            f(d - 0.077, z, 0.127),
            f(d - 0.077, z + 0.079, 0.096),
            f(a + 0.077, z + 0.079, 0.096),
            k % 3 === 0 ? 0x727d7b : 0x6a7777,
          );
        }
      }
    } else if (!dark) {
      // Where a room divider falls inside a pane, split only the display
      // surface. The two sides of the divider can have different floor
      // heights. The structural glass, mullions and shadow mesh stay put.
      const display = (a: number, d: number, id: number) => {
        const start = b.xyz.length;
        b.quad(
          f(a, low + 0.24, 0.071),
          f(d, low + 0.24, 0.071),
          f(d, high - 0.81, 0.071),
          f(a, high - 0.81, 0.071),
          j % 4 ? 0x51707a : 0x405e6c,
        );
        const base = level(id);
        b.glazing.display(start, dx, dz, low + 0.24 - base, high - 0.81 - base);
      };
      const id = grid.room(u),
        cut = grid.station(id + 1);
      if (net && cut > u + 0.0001 && cut < end - 0.0001) {
        display(u, cut, id);
        display(cut, end, id + 1);
      } else display(u, end, grid.room((u + end) / 2));
      if (detail && net && onShopWalk(south, wall.i))
        shopSill(b, f, net, u, end, door?.u);
    }
    if (detail) {
      const start = doors.find((d) => Math.abs(u - d.u) < 1.17);
      member(
        b,
        f(u, start ? start.floor + 2.46 : low, 0.11),
        f(u, high, 0.11),
        0.089,
        0.14,
        metal,
      );
      member(
        b,
        f(u, high - 1.3, 0.105),
        f((w * (j + 1)) / n, high - 1.3, 0.105),
        0.06,
        0.062,
        metal,
      );
    }
  }
  if (detail) {
    for (const d of doors) {
      shopDoor(b, f, d.u, d.floor);
      if (net) entranceMat(b, f, d.u, d.floor, net);
    }
    signs?.add(b, wall, doors);
  }
  member(
    b,
    f(0, high - 0.39, 0.14),
    f(w, high - 0.39, 0.14),
    0.45,
    0.75,
    south ? stone : trim,
  );
  member(
    b,
    f(0, high - 0.83, 0.21),
    f(w, high - 0.83, 0.21),
    0.34,
    0.12,
    metal,
  );
}

export function shoppingCenter(
  b: Batch,
  group: T.Group,
  net: Network,
  index: number,
  detail: boolean,
  columns?: Barrier[],
  walks?: GalleryWalk[],
) {
  const plot = plan.plots[index];
  const north = index === 0;
  const signs = detail ? new GallerySigns(!north) : undefined;
  const ground = north
    ? net.height(45255.1, 11999)
    : net.height(45195.9, 12144.8);
  const lowest =
    Math.min(...plot.outline.map(([x, z]) => net.height(x, z))) - 3;
  if (north) {
    const storey = 4.86;
    const street = shell(
      b,
      plot.outline,
      lowest,
      ground + storey,
      0xbdb7a7,
      0xb6b8b2,
    );
    for (const wall of street) {
      if (wall.nx > 0.25 && wall.w > 2.7) {
        curtain(
          b,
          wall,
          ground - 3.1,
          ground + storey,
          detail,
          false,
          net,
          signs,
          walks,
        );
        entrance(b, net, wall, ground + 3.99, 2.77, detail, columns);
        if (wall.w > 38 && wall.nx > 0.84) {
          member(
            b,
            wall.f(3.3, ground + 3.04, 2.84),
            wall.f(19.2, ground + 3.04, 2.84),
            0.21,
            2.5,
            metal,
          );
          lettering(
            group,
            wall.f,
            11.25,
            ground + 3.04,
            13.3,
            "SIETE PALMAS",
            "A C C E S O",
            "#274954",
            3,
          );
        }
      }
    }
    for (const { level, outline } of plan.tiers) {
      const top = ground + storey * level;
      const walls = shell(
        b,
        outline,
        top - storey - 0.013,
        top,
        level === 3 ? 0xcbc8be : 0xa8afa9,
        0x939496,
      );
      for (const wall of walls) {
        const { f, w, nx } = wall;
        if (w < 2.1) continue;
        if (nx > 0.36 && level < 4)
          curtain(b, wall, top - storey, top, detail, false);
        if (nx > 0.45 && level === 3 && w > 15 && w < 25)
          lettering(
            group,
            f,
            w * 0.5,
            top - 2.37,
            Math.min(w - 0.3, 18.6),
            "SIETE PALMAS",
            "C E N T R O   C O M E R C I A L",
            "#205663",
            0.62,
          );
        if (nx > 0.36 && level === 4) {
          for (let j = 0; j < w; j += detail ? 0.67 : 1.75)
            member(
              b,
              f(j, top - storey, 0.34),
              f(j, top + 0.49, 0.28),
              0.19,
              0.31,
              j % 4 < 1 ? 0xc68a50 : 0xa26542,
            );
          member(b, f(0, top, 0.33), f(w, top, 0.33), 0.62, 0.36, 0xe5d5c6);
        }
        if (nx > 0.85 && level === 3 && w > 40) {
          member(
            b,
            f(w * 0.5 - 12, top - 2.27, 0.39),
            f(w * 0.5 + 12, top - 2.27, 0.39),
            0.72,
            4.52,
            metal,
          );
          lettering(
            group,
            f,
            w * 0.5,
            top - 2.27,
            23.7,
            "SIETE PALMAS",
            "C E N T R O   C O M E R C I A L",
            "#205663",
            0.78,
          );
        }
        if (w > 12 && nx < 0.3) {
          member(
            b,
            f(0, top - 0.59, 0.11),
            f(w, top - 0.59, 0.11),
            0.24,
            0.48,
            metal,
          );
          for (let j = 1.3; j < w; j += 3.8)
            member(
              b,
              f(j, top - storey, 0.13),
              f(j, top - 0.84, 0.13),
              0.197,
              0.24,
              trim,
            );
        }
      }
    }
    roofDeck(b, group, ground + storey * 4, detail);
  } else {
    const high = ground + plot.height;
    rooflights(b, high, detail);
    for (const wall of shell(b, plot.outline, lowest, high, stone, 0xc0ad95)) {
      const { f, w, nx } = wall;
      if (w < 1.6) continue;
      if (nx > 0.62) {
        const mid = high - 11.7;
        curtain(b, wall, ground - 6, mid, detail, true, net, signs, walks);
        if (w < 30) entrance(b, net, wall, mid - 0.74, 2.67, detail, columns);
        const n = Math.ceil(w / 2.95);
        for (let j = 0; j < n; j++) {
          const a = (j * w) / n,
            d = ((j + 1) * w) / n;
          const col =
            j % 7 === 2 ? 0xa9aea4 : j % 7 === 6 ? 0xd4cbb9 : 0xc2b59f;
          b.quad(
            f(a, mid, 0.13),
            f(d, mid, 0.13),
            f(d, high, 0.13),
            f(a, high, 0.13),
            col,
          );
          member(b, f(a, mid, 0.14), f(a, high, 0.14), 0.057, 0.083, 0x7d7a70);
        }
        for (let j = 0; j < 7; j++)
          member(
            b,
            f(0, mid + j * 1.65, 0.18),
            f(w, mid + j * 1.65, 0.18),
            0.062,
            0.037,
            0x807e71,
          );
        if (w > 90) {
          lettering(
            group,
            f,
            0.69 * w,
            high - 5.3,
            26.4,
            "EL CORTE INGLÉS",
            "S I E T E   P A L M A S",
            "#255745",
            0.62,
          );
          for (let i = 0; i < 3; i++)
            member(
              b,
              f(0, high - 0.41 - i * 0.24, 0.44),
              f(w, high - 0.41 - i * 0.24, 0.44),
              0.6,
              0.126,
              trim,
            );
        }
      } else {
        const [x, , z] = f(w / 2, 0);
        // North facade behind the station. Reuse the mapped wall segments.
        // Panel seams, louvres and service doors are illustrative.
        if (wall.nz < -0.75 && x > 45080 && w > 4) {
          const plinth = net.height(x, z);
          const n = Math.ceil(w / 3.15);
          member(
            b,
            f(0, plinth + 0.41, 0.086),
            f(w, plinth + 0.41, 0.086),
            0.2,
            1.49,
            0x8e8477,
          );
          for (let j = 0; j < n; j++) {
            const start = (w * j) / n,
              end = (w * (j + 1)) / n;
            member(
              b,
              f(start, plinth - 0.55, 0.046),
              f(start, high, 0.046),
              0.092,
              0.078,
              0x918777,
            );
            for (let k = 1; k < 5; k++)
              member(
                b,
                f(start, high - 5 * k, 0.054),
                f(end, high - 5 * k, 0.054),
                0.076,
                0.045,
                0x928e81,
              );
            if (j % 4 === 2 || w < 7) {
              const a = start + 0.17,
                d = end - 0.17,
                h = plinth + 5.88;
              b.quad(
                f(a, h - 1.4, 0.077),
                f(d, h - 1.4, 0.077),
                f(d, h, 0.077),
                f(a, h, 0.077),
                0x485455,
              );
              for (let k = 0; k <= 10; k++)
                member(
                  b,
                  f(a, h - k * 0.14, 0.12),
                  f(d, h - k * 0.14, 0.12),
                  0.11,
                  0.04,
                  0xa7a89d,
                );
              if (j === 2 || w < 7) {
                const m = (a + d) * 0.5;
                b.quad(
                  f(a, plinth - 0.7, 0.23),
                  f(d, plinth - 0.7, 0.23),
                  f(d, plinth + 2.67, 0.23),
                  f(a, plinth + 2.67, 0.23),
                  0x536369,
                );
                member(
                  b,
                  f(m, plinth - 0.7, 0.24),
                  f(m, plinth + 2.67, 0.24),
                  0.07,
                  0.05,
                  metal,
                );
                member(
                  b,
                  f(a, plinth + 2.79, 0.32),
                  f(d, plinth + 2.79, 0.32),
                  0.62,
                  0.16,
                  trim,
                );
                member(
                  b,
                  f(m - 0.62, plinth + 2.67, 0.38),
                  f(m + 0.62, plinth + 2.67, 0.38),
                  0.21,
                  0.08,
                  streetLens(0xffefd1),
                );
              }
            }
          }
        }
        for (let i = 0; i < 3; i++)
          member(
            b,
            f(0, high - 4.1 - i * 5, 0.17),
            f(w, high - 4.1 - i * 5, 0.17),
            0.36,
            0.71,
            metal,
          );
      }
    }
    for (const wing of plan.wings)
      shell(b, wing.outline, high, ground + wing.height, 0x858783, 0xc5b6a2);
    for (const [x, z, r] of plan.domes)
      dome(b, x, z, r, ground + plan.wings[0].height);
  }
  signs?.mount(group);
}

// Covered walkways from the two separate OSM roof outlines. Only the posts
// impede the player. The main stepped building is handled independently.
export function arcade(b: Batch, net: Network, index: number, posts: Trunk[]) {
  const shape = plan.roofs[index - 2],
    clearance = shape.height || 4.2;
  const ring = shape.outline.map(([x, z]) => new T.Vector2(x, z));
  const height = (p: T.Vector2) => net.height(p.x, p.y) + clearance;
  const roof = ring.map((p) => [p.x, height(p), p.y] as V);
  const triangles = T.ShapeUtils.triangulateShape(ring.slice(), []);
  for (const [a, d, c] of triangles) b.tri(roof[a], roof[d], roof[c], 0xb0bdc0);
  if (index === 2) {
    // The arcade over the south walk tapers and climbs. Attach each
    // rib and light to the actual triangulated underside, not the
    // ground height at its centre. No extra light or material per bay.
    const a = ring[2],
      axis = ring[3].clone().sub(a).normalize();
    const length = a.distanceTo(ring[3]);
    const inner = ring[4].clone().sub(ring[5]);
    const start = axis.dot(ring[5].clone().sub(a));
    const span = axis.dot(inner);
    const stop = Math.min(length, start + span) - 0.28;
    const count = Math.floor((stop - start) / 2.86),
      pitch = (stop - start) / count;
    const point = (u: number, t: number, drop: number): V => {
      const v = a.clone().addScaledVector(axis, u);
      v.lerp(ring[5].clone().addScaledVector(inner, (u - start) / span), t);
      for (const [i, j, k] of triangles) {
        const d = ring[j].clone().sub(ring[i]);
        const e = ring[k].clone().sub(ring[i]);
        const r = v.clone().sub(ring[i]);
        const w = r.cross(e) / d.cross(e),
          q = d.cross(r) / d.cross(e);
        if (w >= -1e-6 && q >= -1e-6 && w + q <= 1.000001)
          return [
            v.x,
            (1 - w - q) * roof[i][1] + w * roof[j][1] + q * roof[k][1] - drop,
            v.y,
          ];
      }
      throw new RangeError("Luminaria fuera de la marquesina");
    };
    for (let i = 0; i < count; i++) {
      const u = start + (i + 0.5) * pitch;
      const seam = u + pitch * 0.5;
      member(
        b,
        point(seam, 0, 0.043),
        point(seam, 1, 0.043),
        0.047,
        0.082,
        0x677278,
      );
      for (const t of [0.29, 0.71]) {
        member(
          b,
          point(u - 0.62, t, 0.07),
          point(u + 0.62, t, 0.07),
          0.218,
          0.118,
          metal,
        );
        const lens = (x: number, d: number) => point(u + x, t + d, 0.136);
        b.quad(
          lens(-0.575, -0.012),
          lens(0.575, -0.012),
          lens(0.575, 0.012),
          lens(-0.575, 0.012),
          streetLens(0xfaf0d9),
        );
      }
    }
  }
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      d = ring[(i + 1) % ring.length],
      w = a.distanceTo(d);
    member(b, roof[i], roof[(i + 1) % ring.length], 0.24, 0.39, trim);
    if (w < 12 || (index === 2 && i !== 2)) continue;
    const steps = Math.ceil(w / 6.1);
    for (let j = 0; j < steps; j++) {
      const p = a.clone().lerp(d, (j + 0.5) / steps);
      const h = height(a) + ((height(d) - height(a)) * (j + 0.5)) / steps;
      const foot: V = [p.x, net.height(p.x, p.y) - 0.23, p.y];
      member(b, foot, [p.x, h, p.y], 0.24, 0.24, metal);
      posts.push({ x: p.x, z: p.y, radius: 0.14 });
    }
  }
}

// Virtual displays behind street-facing glass. Positions are continuous
// along the street so a single shop spans several panes.
export const shopWindow = `
if(gcPane.z>.005){
  float heading=(gcPane.z*32767.-16000.)/4800.;
  vec3 axis=vec3(cos(heading),0.,sin(heading));
  vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
  vec2 slope=vec2(dot(eye,axis),eye.y);
  float facing=sqrt(max(.01,1.-dot(slope,slope)));
  vec2 ray=-slope/facing;
  float u=dot(gcPosition.xz-vec2(45200.,11920.),axis.xz);
  bool fitted=gcRoom.x>2048. && gcRoom.x<30000.;
  vec2 floors=fitted?(gcRoom-16384.)*.01:vec2(0.,5.4);
  float roof=min(4.05,floors.y+.02);
  vec2 p=vec2(u,mix(floors.x,floors.y,gcPane.y*.5+.5));
  // Intersect a bounded gallery. A grazing ray hits the side return,
  // never a shop on the other side of a partition.
  float width=${shopPitch};
  float shop=floor(p.x/width);
  float mid=(shop+.5)*width;
  vec2 limit=(vec2(width*.5,roof*.5)-vec2(p.x-mid,p.y-roof*.5)*sign(ray))/max(vec2(.001),abs(ray));
  float depth=max(0.,min(6.6,min(limit.x,limit.y)));
  vec2 hit=p+depth*ray;
  float v=hash2(vec2(shop,3.719));
  vec3 paint=mix(vec3(.39,.14,.065),vec3(.076,.224,.24),v);
  vec3 lamp=mix(vec3(1.,.72,.44),vec3(.77,.87,1.),smoothstep(.38,.86,v));
  vec2 plan=vec2(hit.x-mid,depth);
  float px=clamp(max(fwidth(p.x),fwidth(p.y)),.004,.24);
  vec2 planWidth=fwidth(plan);
  float fixture=length(vec2(mod(plan.x+1.05,2.1)-1.05,mod(depth,1.9)-.95));
  float wash=.58+.42*exp(-fixture*1.93);
  float back=step(6.59,depth);
  float aisle=mix(depth,hit.x-mid,back);
  float board=1.-smoothstep(.15,.16+px,abs(hit.y-2.6));
  float groove=1.-smoothstep(.002,.006+px,abs(fract(aisle)-.5));
  vec3 room=mix(vec3(.15,.126,.093),paint,board*.9+.21);
  room*=lamp*(.6+.58*wash)*(.47+.53*smoothstep(.04,1.24,hit.y))*(1.-.4*groove);
  if(hit.y>=roof-.005){
    float spot=1.-smoothstep(.061,.08+px,fixture);
    float rail=1.-smoothstep(.016,.038+px,abs(mod(plan.x+1.05,2.1)-1.05));
    room=lamp*(.132-.089*rail+3.44*spot+.42*exp(-fixture*6.));
  }else if(hit.y<.005){
    // The projected floor foreshortens much faster than the pane.
    // Filter the joints in tile coordinates and fade them to their
    // average coverage instead of leaving a dotted line at a grazing angle.
    vec2 grid=plan/.74;
    vec2 grout=abs(fract(grid)-.5);
    vec2 footprint=clamp(planWidth/.74,vec2(.002),vec2(.6));
    vec2 seam=(1.-smoothstep(vec2(.003),.006+footprint*.66,grout))*
      min(vec2(1.),.013/footprint);
    float tile=hash2(floor(grid+.5)+vec2(shop,8.7));
    float stone=.113+.018*tile;
    float floorLight=.127*exp(-fixture*2.7);
    // Two pairs of display stands leave a clear central aisle.
    // Give each a contact shadow and a softer band beneath its ledges.
    float wing=abs(plan.x);
    vec2 frontDist=max(vec2(0.),abs(vec2(wing-2.41,depth-1.27))-vec2(1.45,.09));
    vec2 rearDist=max(vec2(0.),abs(vec2(wing-2.565,depth-3.46))-vec2(1.395,.12));
    float shadow=min(dot(frontDist,frontDist),dot(rearDist,rearDist));
    float shade=1.-.52*exp(-shadow*62.)-.29*exp(-shadow*5.);
    shade*=.64+.36*smoothstep(0.,.32,min(6.6-depth,width*.5-wing));
    // Trace the mirrored ray to the ceiling. Reflections can only
    // appear if they hit a downlight before reaching a partition.
    float ceiling=depth+roof/max(.02,-ray.y);
    float spotU=plan.x+(ceiling-depth)*ray.x;
    float valid=(1.-smoothstep(6.43,6.6,ceiling))*(1.-smoothstep(4.05,4.25,abs(spotU)));
    vec2 spotDelta=vec2(mod(spotU+1.05,2.1)-1.05,mod(ceiling,1.9)-.95);
    float shine=valid*.25*exp(-dot(spotDelta,spotDelta)*11.);
    room=lamp*(stone+floorLight+shine)*(1.-max(seam.x,seam.y)*.54)*shade;
  }
  // A second, narrower room opens off the central aisle. Intersect
  // its four returns from the rear wall, not from the street pane.
  // Shelving and the suspended lights are still nearer than this cut.
  if(back>.5 && fitted && floors.x<=0. && abs(plan.x)<1.32 && hit.y<2.78){
    float d=max(abs(plan.x)-1.09,hit.y-2.48);
    float aa=clamp(px*1.35,.008,.14);
    float frameGC=1.-smoothstep(.056,.076+aa,abs(d));
    float glowGC=exp(-abs(hit.y-2.51)*7.);
    vec3 profile=lamp*(.032+.13*glowGC+.14*(1.-smoothstep(.0,.017+aa,abs(d-.061))));
    room=mix(room,profile,frameGC);
    if(d<aa){
      vec2 inset=vec2(plan.x,hit.y-1.24);
      vec2 ends=(vec2(1.09,1.24)-inset*sign(ray))/max(vec2(.001),abs(ray));
      float travelGC=clamp(min(ends.x,ends.y),0.,3.45);
      vec2 pointGC=inset+ray*travelGC;
      float shineGC=exp(-abs(travelGC-1.6)*1.62);
      float yGC=pointGC.y+1.24;
      float bandGC=1.-smoothstep(.054,.072+aa,abs(yGC-.89));
      float kickGC=1.-smoothstep(.115,.126+aa,yGC);
      vec3 revealGC=mix(vec3(.325,.303,.24),paint,bandGC)*(.62+shineGC*.51)*(1.-kickGC*.8);
      if(ends.y<=min(3.45,ends.x)){
        float spotGC=length(vec2(pointGC.x,travelGC-1.6));
        revealGC=vec3(pointGC.y<0.?.125+.09*shineGC:
           .26+.32*shineGC+2.4*(1.-smoothstep(.08,.11+aa,spotGC)));
      }else if(travelGC>=3.45){
        float panelGC=max(abs(pointGC.x)-.82,yGC-2.14);
        float centreGC=smoothstep(.011,.024+aa,abs(pointGC.x));
        vec3 doorGC=mix(paint*.48,vec3(.061,.074,.078),.53)*(.6+.4*centreGC);
        float slotGC=abs(abs(pointGC.x)-.48);
        float paneGC=max(slotGC-.14,abs(yGC-1.49)-.33);
        doorGC+=vec3(.52,.63,.69)*(1.-smoothstep(-aa,aa,paneGC));
        revealGC=mix(doorGC,revealGC,smoothstep(-aa,aa,panelGC));
      }
      room=mix(room,lamp*revealGC*(.68+.32*smoothstep(.0,.53,travelGC)),1.-smoothstep(-aa,aa,d));
    }
  }
  // A second island stands behind the display. Its shelf edges, hanging
  // rail and the shop window slide past each other as the car goes by.
  vec2 farBay=p+3.46*ray;
  float farSide=abs(farBay.x-mid);
  if(depth>3.46 && farSide>1.17 && farSide<3.96 && farBay.y<1.53 && farBay.y>0.){
    vec2 uv=vec2(farSide*2.7,farBay.y*2.);
    float ledge=smoothstep(.86,.94,fract(uv.y));
    float tone=hash2(floor(uv)+shop);
    vec3 surfaceGC=mix(vec3(.042,.05,.058),paint*1.35,tone);
    if(fract(uv.y)<.46+.33*tone || ledge>.0)
      room=mix(surfaceGC,lamp*.44,ledge)*(.36+.51*farBay.y);
  }
  vec2 bay=p+1.36*ray;
  float offset=abs(bay.x-mid);
  if(depth>1.36 && offset>.96 && offset<3.86 && bay.y<2.1 && bay.y>0.){
    float side=sign(bay.x-mid);
    float styleGC=hash2(vec2(shop,side*27.));
    float aa=clamp(px*.65,.003,.065);
    float pole=min(offset-.96,3.86-offset);
    float rack=1.-smoothstep(.013,.029+aa,pole);
    vec3 metalGC=mix(vec3(.086,.098,.11),vec3(.39,.25,.13),v);
    if(styleGC<.46){
      // A hanging rail with individual hooks, collars, sleeves and folds.
      float cell=floor((offset-.96)/.725);
      float x=fract((offset-.96)/.725)-.5;
      float hue=hash2(vec2(cell,shop+5.33*side));
      float cut=hash2(vec2(shop*side,cell+19.));
      bool jacketGC=cut>.34 && cut<.68;
      float hem=.803-.108*hue-(jacketGC?.108:0.);
      float y=bay.y;
      float hanger=.018-abs(y-1.653+.35*abs(x));
      float hook=.018-abs(x);
      float mount=max(min(hook,min(y-1.65,1.848-y)),min(hanger,.34-abs(x)));
      float poleGC=min(abs(y-1.85),abs(y-.163));
      float fixtureGC=max(rack,max(smoothstep(-aa,aa,mount),1.-smoothstep(.014,.025+aa,poleGC)));
      room=mix(room,metalGC*lamp,fixtureGC);
      float shoulder=1.656-.35*abs(x)-.37*max(0.,abs(x)-.26)-y;
      float body=min(.326+.024*(1.-y)-abs(x),y-hem-.018*cos(x*9.));
      float cuffGC=jacketGC?.846+.28*(abs(x)-.46):1.21+.17*abs(x);
      float sleeves=min(min(.464-abs(x),y-cuffGC),jacketGC?abs(x)-.384+.09*(y-.82):1.);
      float collar=length(vec2(x*.75,y-1.65))-.096;
      float cloth=min(min(shoulder,collar),max(body,sleeves));
      vec3 cotton=hue<.22?vec3(.74,.67,.54):hue<.49?vec3(.074,.21,.24):hue<.77?vec3(.62,.119,.052):vec3(.066,.082,.14);
      float stripe=step(.68,cut)*(1.-smoothstep(.012,.02+aa,abs(y-1.32)));
      if(cut<.24)stripe=.82*(1.-smoothstep(.005,.012+aa,abs(mod(y+.05,.10)-.05)));
      if(cut>.79)cotton=vec3(.18,.31,.16);
      if(cut>.35&&cut<.59)cotton=mix(cotton,vec3(.26,.061,.041),.71);
      cotton=mix(cotton,vec3(.73,.65,.49),max(stripe,1.-smoothstep(.014,.022+aa,collar)));
      if(jacketGC) {
        // Unfastened overshirts. Follow both sides of the opening down
        // to the hem and continue the lapels into the shoulder seams.
        float neckGC=clamp((y-1.23)*2.5,0.,1.);
        float edgeGC=abs(x)-.027-.086*neckGC+.011*sin(8.*y+3.*hue);
        float lapelGC=abs(edgeGC-.048)-.043*neckGC;
        vec3 lining=mix(vec3(.69,.61,.49),vec3(.039,.071,.084),step(.51,hue));
        cotton=mix(lining*(.58+.42*smoothstep(-.072,0.,-edgeGC)),cotton,smoothstep(-aa,aa,edgeGC));
        cotton*=1.+.45*(1.-smoothstep(-aa,aa,lapelGC))-.34*(1.-smoothstep(.004,.016+aa,edgeGC));
        if(px<.036) {
          float threadGC=1.-smoothstep(.004,.012+aa,abs(edgeGC-.017));
          float snapGC=length(vec2((edgeGC-.038)*.725,mod(y-.072,.144)-.072));
          float pocketGC=max(abs(x-.204)*.725-.069,abs(y-1.263)-.082);
          float seamGC=1.-smoothstep(.003,.01+aa,abs(pocketGC));
          float repeatGC=1.-smoothstep(.018,.036,px);
          cotton*=1.+repeatGC*(.28*threadGC-.39*seamGC);
          cotton=mix(cotton,vec3(.72,.59,.37),repeatGC*step(x,0.)*step(y,1.31)*(1.-smoothstep(.008,.015+aa,snapGC)));
        }
      }
      float fold=cos(x*48.+.81*sin(y*5.7+hue*12.));
      float relief=.81+.12*fold+.16*cos(x*8.)+.22*smoothstep(1.34,1.6,y);
      room=mix(room,cotton*lamp*relief,smoothstep(-aa,aa,cloth));
    }else{
      // Books and ceramics share the same timber uprights. Keep the
      // partition and the clear central passage at their original depth.
      bool books=styleGC<.73;
      float pitch=books?.394:.493;
      vec2 uv=vec2((offset-.96)*(books?9.8:2.91),(bay.y-.071)/pitch);
      vec2 id=floor(uv);
      float tint=hash2(id+vec2(shop,6.1));
      float height=.52+.35*hash2(id+5.);
      vec2 st=fract(uv);
      float z=st.y/height;
      float roundness=hash2(id+vec2(shop,8.33));
      float profile=books?.452:.139+.095*roundness+(.24-.13*roundness)*sin(min(1.,z*(1.53-.29*roundness))*3.14)-.073*smoothstep(.72,.83,z);
      float dist=min(profile-abs(st.x-.5),min(st.y,height-st.y));
      float gap=smoothstep(.038,.1,tint);
      vec3 enamel=tint<.22?vec3(.64,.179,.067):tint<.41?vec3(.052,.185,.217):tint<.62?vec3(.071,.098,.171):tint<.8?vec3(.72,.472,.2):vec3(.75,.702,.59);
      float highlight=exp(-63.*abs(st.x-.38+.39*profile));
      if(!books)enamel*=mix(.48,1.,smoothstep(.0,.32,profile-(st.x-.5)));
      float band=books?(1.-smoothstep(.018,.04+aa,abs(z-.81))):0.;
      // A printed title near the spine head, with rows of varying
      // length. Fade before adjacent rows merge from across the road.
      if(books && px<.016){
        float title=abs(z-.642);
        float line=abs(fract((z-.642)*18.+.5)-.5);
        float ink=(1.-smoothstep(.13,.25+aa*14.,line))*(1.-smoothstep(.047,.081,title));
        ink*=1.-smoothstep(.17+.08*tint,.29+.08*tint,abs(st.x-.5));
        band=max(band,ink*(1.-smoothstep(.006,.016,px)));
      }
      enamel=mix(enamel,vec3(.85,.76,.55),band);
      float falloff=books?.8+.15*sin(st.x*3.14):.92-.46*abs(st.x-.29)+.32*highlight;
      room=mix(room,enamel*lamp*falloff*mix(.45,1.12,st.y),gap*smoothstep(-aa,aa,dist));
      float rail=1.-smoothstep(.049,.084+aa,st.y);
      if(bay.y>2.03)rail=1.;
      float stile=1.-smoothstep(.012,.025+aa,abs(fract(offset-.96)-.5));
      room=mix(room,lamp*vec3(.41,.32,.217),max(rail,max(rack,stile)));
      // The short warm strip under each ledge grazes the display.
      // Keep shelf labels on the rail, separate from the merchandise.
      float liner=1.-smoothstep(.0,.051+aa,abs(st.y-.92));
      // Paper tags are only 32 mm high. Integrate their colour
      // into the shelf edge as they become smaller than one pixel.
      if(px<.05){
        float tagU=abs(mod(offset-.96,.725)-.3625);
        float tagHeight=abs(st.y-.036)*pitch;
        float tagGC=(1.-smoothstep(.0,.01+aa,max(tagU-.072,tagHeight-.016)))*
          (1.-smoothstep(.018,.05,px));
        float codeGC=.3+.7*smoothstep(.32,.68,fract(tagU*62.));
        float letteringGC=(1.-smoothstep(.0,.006+aa,tagHeight-.006))*(1.-smoothstep(.005,.012,px));
        room=mix(room,lamp*.66*(1.-codeGC*letteringGC),tagGC);
      }
      room+=lamp*liner*.32;
    }
    if(bay.y<.132)room=metalGC*(.22+.58*step(.048,bay.y));
    room*=.63+.37*smoothstep(.05,1.56,bay.y);
  }
  // A solid plinth in front of each rack. At an oblique angle the
  // exposed end, counter and kick plate occupy different parts of the
  // image. Cast against their real depths so the aisle remains open.
  if(depth>1.18 && p.y+1.36*ray.y<.14 && ray.y<-.001){
    float slopeX=abs(ray.x)<.00001?.00001:ray.x;
    float toTop=(.132-p.y)/ray.y;
    float toFloor=-p.y/ray.y;
    // At most .09 * 10 m of lateral travel either side of the
    // midplane, less than the .96 m free half-width of the aisle.
    // Only the plinth on that side can intersect this ray.
    float centre=mid+(p.x+1.27*ray.x<mid?-2.41:2.41);
    float sideDepth=(centre-p.x)/slopeX;
    float halfSpan=1.45/abs(slopeX);
    float entry=max(max(1.18,toTop),sideDepth-halfSpan);
    float exitDepth=min(min(depth,1.36),min(toFloor,sideDepth+halfSpan));
    if(entry<exitDepth){
      vec2 posGC=p+ray*entry;
      float capGC=step(entry,toTop);
      float faceGC=step(entry,1.18);
      float trim=1.-smoothstep(.0,.012+.35*px,abs(posGC.y-.116));
      vec3 timber=mix(vec3(.24,.17,.109),vec3(.113,.157,.169),v);
      float gapGC=smoothstep(.031,.041,posGC.y);
      float bevelGC=1.-smoothstep(.0,.021,abs(entry-1.18));
      float section=abs(fract((posGC.x-centre)*1.03448+.5)-.5);
      float jointGC=(1.-smoothstep(.003,.006+px*.5,section))*faceGC;
      vec3 apronGC=timber*(.12+.55*gapGC)*(.62+.38*faceGC)*(1.-.7*jointGC);
      room=lamp*mix(apronGC+.082*trim,timber*(.83+.24*bevelGC),capGC);
    }
  }
  // Three spun-metal pendants per fitted display. Intersect the actual
  // ceiling and partition before projecting each pair of shades. Keep
  // the central entrance and the full-height shelves clear.
  if(fitted && roof>3.18 && length(vViewPosition)<86.){
    float fixtureDepth=1.89+.31*v;
    vec2 lightBay=p+fixtureDepth*ray;
    float across=abs(lightBay.x-mid);
    if(depth>fixtureDepth && across>1.14 && across<3.96){
      float i=floor((across-1.14)/.94);
      float centre=1.61+i*.94;
      float hanging=hash2(vec2(shop+11.,i+sign(lightBay.x-mid)*2.));
      vec2 lens=vec2(across-centre,lightBay.y-(2.31+.46*hanging));
      float a=clamp(px*.65,.006,.12);
      float bodyGC=max(abs(lens.y-.105)-.105,abs(lens.x)-.235+.78*lens.y);
      float halo=length(lens*vec2(1.,1.62));
      float wire=max(abs(lens.x)-.009,.193-lens.y);
      float socketGC=max(abs(lens.x)-.052,abs(lens.y-.23)-.061);
      float bowl=max(abs(lens.x)-.219,abs(lens.y+.024)-.029);
      vec3 bronze=mix(vec3(.32,.132,.064),vec3(.069,.126,.127),v);
      float sheenGC=.48+.35*cos(lens.x*12.)+.93*exp(-abs(lens.x+.064)*39.);
      room=mix(room,vec3(.034,.031,.029),1.-smoothstep(-a,a,min(wire,socketGC)));
      room=mix(room,bronze*sheenGC,1.-smoothstep(-a,a,bodyGC));
      room+=lamp*(.53*exp(-halo*5.2)+2.32*(1.-smoothstep(-a,a,bowl)));
    }
  }
  // The toe board, skirt and soffit remain fixed to the real glazing.
  float jamb=1.-smoothstep(.006,.052+px,abs(abs(p.x-mid)-width*.5));
  float cap=1.-smoothstep(.002,.026+px,abs(p.y-2.55));
  float trim=max(max(jamb,cap),1.-smoothstep(.14,.155+px,p.y));
  trim=max(trim,smoothstep(roof-.06,roof+px,p.y));
  room=mix(room,vec3(.058,.065,.061),trim);
  room*=.63+.37*smoothstep(.0,.32,depth);
  float glow=.9;
  #if NUM_HEMI_LIGHTS > 0
    glow=smoothstep(.15,1.1,hemisphereLights[0].skyColor.b);
  #endif
  vec3 reflected=mix(vec3(.065,.092,.11),vec3(.36,.6,.83),smoothstep(-.075,.26,-eye.y));
  #ifdef LOCAL_STORE_GLASS
    if(streetReady>.5 && length(vViewPosition)<100.){
      vec3 n=vec3(-axis.z,0.,axis.x);
      vec3 r=reflect(-eye,n);
      // Estimate parallax against the opposite street frontage. Fade out
      // when the moving probe is distant from the pane or behind it.
      vec3 delta=gcPosition-streetLocation;
      vec3 target=delta+r*(26./max(.17,facing));
      float coverage=smoothstep(0.,2.,-dot(delta,n)*sign(dot(eye,n)))*
                     (1.-smoothstep(43.,95.,length(delta)));
      vec3 local=textureCube(streetEnvironment,target).rgb;
      reflected=mix(reflected,local*vec3(.85,.96,1.05),coverage*.92);
    }
  #endif
  float edge=smoothstep(.909,1.,max(abs(gcPane.x),abs(gcPane.y)));
  float sheen=.21+.71*pow(1.-facing,3.);
  // At night a local probe already contains the light of actual lamps.
  room*=mix(.45,1.14,glow)+.25*step(.48,v)*(1.-glow);
  vec3 glass=mix(room*vec3(.68,.77,.86),reflected*(.32+.68*glow),sheen);
  outgoingLight=mix(outgoingLight,glass*(1.-edge*.56),.91-.51*smoothstep(50.,110.,length(vViewPosition)));
}
`;

// Metal rooflights across the western hall. A shallow barrel cross-section
// catches the sky along each longitudinal rib.
function rooflights(b: Batch, top: number, detail: boolean) {
  const point = (u: number, q: number, h: number): V => [
    45038.4 + 0.926 * q - 0.378 * u,
    top + h,
    12088 + 0.378 * q + 0.926 * u,
  ];
  for (const q of [-9, 14, 39, 63]) {
    const f = (u: number, i: number) =>
      point(
        u,
        q + 2.55 * Math.cos((i * Math.PI) / 6),
        0.32 + 1.6 * Math.sin((i * Math.PI) / 6),
      );
    for (let j = 0; j < 6; j++) {
      b.quad(
        f(-28, j),
        f(34, j),
        f(34, j + 1),
        f(-28, j + 1),
        j === 2 || j === 3 ? 0x9babb0 : 0xc2cbcd,
      );
      if (detail)
        for (let k = -28; k <= 34; k += 6.2)
          member(b, f(k, j), f(k, j + 1), 0.115, 0.11, metal);
    }
    for (const i of [0, 6]) member(b, f(-28, i), f(34, i), 0.46, 0.63, metal);
  }
}
