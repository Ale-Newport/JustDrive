import * as T from "three";
import { strFromU8 } from "fflate";
import {
  Network,
  read,
  width,
  lanes,
  rng,
  type Point,
  type Pose,
  clamp,
  distance,
} from "../../core/network.ts";
import { applies, phase, walker } from "../../core/traffic.ts";
import { dispose, box } from "./car.ts";
type V = [number, number, number];
class Batch {
  xyz: number[] = [];
  rgb: number[] = [];
  color = new T.Color();
  tri(a: V, b: V, c: V, col: number) {
    this.xyz.push(...a, ...b, ...c);
    const { r, g, b: blue } = this.color.setHex(col);
    this.rgb.push(r, g, blue, r, g, blue, r, g, blue);
  }
  quad(a: V, b: V, c: V, d: V, col: number) {
    this.tri(a, b, c, col);
    this.tri(c, d, a, col);
  }
  beam(a: V, b: V, r: number, c: number) {
    const [x, y, z] = a,
      [X, Y, Z] = b;
    this.quad([x - r, y, z], [x + r, y, z], [X + r, Y, Z], [X - r, Y, Z], c);
    this.quad([x, y, z - r], [x, y, z + r], [X, Y, Z + r], [X, Y, Z - r], c);
  }
  circle(x: number, y: number, z: number, r: number, c: number, sides = 12) {
    for (let j = 0; j < sides; j++) {
      const u = (j * Math.PI * 2) / sides,
        v = ((j + 1) * Math.PI * 2) / sides;
      this.tri(
        [x, y, z],
        [x + r * Math.cos(v), y, z + r * Math.sin(v)],
        [x + r * Math.cos(u), y, z + r * Math.sin(u)],
        c,
      );
    }
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        flatShading: true,
      }),
    );
    m.receiveShadow = true;
    return m;
  }
}
const asphalt = 0x47494c,
  stone = 0xc9beab;
function palm(b: Batch, x: number, y: number, z: number, h: number) {
  b.beam([x, y - 0.35, z], [x + 0.26, y + h, z], 0.17, 0x806045);
  for (let j = 0; j < 21; j++) {
    const a = j * 2.39,
      l = 1.6 + j * 0.064,
      f = (t: number, d: number): V => [
        x + 0.26 + l * t * Math.cos(a) - d * Math.sin(a),
        y + h + (1 - j * 0.081) * t + 3 * t * (1 - t),
        z + l * t * Math.sin(a) + d * Math.cos(a),
      ];
    for (let k = 0; k < 5; k++) {
      const t = k / 5,
        w = 0.29 * Math.sin(Math.PI * t);
      b.quad(
        f(t, -w),
        f(t, w),
        f(t + 0.2, w * 0.68),
        f(t + 0.2, -w * 0.68),
        [0x536e25, 0x839038, 0x355d2b][j % 3],
      );
    }
  }
}
function building(b: Batch, raw: number[], net: Network, near: boolean) {
  const corners: T.Vector2[] = [];
  for (let j = 1; j < raw.length; j += 2)
    corners.push(new T.Vector2(raw[j] / 10, raw[j + 1] / 10));
  const levels = corners.map((v) => net.height(v.x, v.y)),
    ground = Math.min(...levels) - 1;
  const seed = Math.floor(raw[1] + raw[2]),
    rand = rng(seed);
  const h = raw[0] / 10 || 3.2 * ((seed % 4) + 1),
    top = Math.max(...levels) + h;
  const walls = [
      0xead8b9, 0xdfd7c8, 0xe3b87c, 0xdda796, 0xf1eddd, 0xb7d3d5, 0xf5edd9,
      0xd5c4aa,
    ],
    wall = walls[seed % walls.length];
  const roof = corners.map((p) => [p.x, top, p.y] as V);
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(corners.slice(), []))
    b.tri(roof[a], roof[d], roof[c], 0xcebead);
  for (let j = 0; j < corners.length; j++) {
    const a = corners[j],
      d = corners[(j + 1) % corners.length],
      w = a.distanceTo(d);
    if (w < 0.01) continue;
    const dx = (d.x - a.x) / w,
      dz = (d.y - a.y) / w;
    const f = (t: number, y: number, o = 0): V => [
      a.x + dx * t + dz * o,
      y,
      a.y + dz * t - dx * o,
    ];
    const panel = (
      l: number,
      r: number,
      y: number,
      Y: number,
      o: number,
      c: number,
    ) => b.quad(f(l, y, o), f(r, y, o), f(r, Y, o), f(l, Y, o), c);
    panel(0, w, ground, top, 0, wall);
    if (!near) continue;
    for (const sign of [-1, 1]) {
      panel(0, w, top - 0.24, top, 0.06 * sign, 0xf3ebdb);
      panel(0, w, ground, top - h + 1, 0.04 * sign, 0x92867c);
    }
    const count = Math.min(22, Math.floor(w / 2.8));
    for (let i = 0; i < count; i++) {
      const x = (w * (i + 0.5)) / count;
      for (let y = top - 2.63; y > top - h - 0.1; y -= 3.15) {
        const shade = rand() > 0.82 ? 0x879a9b : 0x344950;
        for (const sign of [-1, 1]) {
          panel(x - 0.65, x + 0.65, y, y + 1.6, sign * 0.08, shade);
          panel(x - 0.8, x + 0.8, y - 0.12, y, sign * 0.16, 0xfcf1dc);
          if (seed % 3 === 0)
            panel(
              x - 0.72,
              x + 0.72,
              y + 1.29,
              y + 1.62,
              sign * 0.14,
              0x61786e,
            );
        }
      }
    }
  }
}
const size = 160;
export class World {
  root = new T.Group();
  sectors = new Map<string, T.Group>();
  pending = new Set<string>();
  tiles = new Map<string, Promise<number[][]>>();
  net: Network;
  quality: number;
  closed = false;
  wet: boolean;
  crossings = new Map<number, number>();
  signals = new Map<number, T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>>();
  people: T.Group[] = [];
  active: Pose[] = [];
  constructor(net: Network, q: number, wet: boolean) {
    this.net = net;
    this.quality = q;
    this.wet = wet;
  }
  height = (x: number, z: number) => this.net.height(x, z);
  async update(p: Point) {
    const x = Math.floor(p.x / size),
      z = Math.floor(p.z / size),
      radius = this.quality === 2 ? 2 : 1,
      keys = new Set<string>(),
      jobs: Promise<void>[] = [];
    for (let a = x - radius; a <= x + radius; a++)
      for (let d = z - radius; d <= z + radius; d++) {
        const k = a + "_" + d;
        keys.add(k);
        if (this.sectors.has(k) || this.pending.has(k)) continue;
        this.pending.add(k);
        jobs.push(
          this.make(a, d)
            .then((g) => {
              if (this.closed) {
                dispose(g);
                return;
              }
              this.sectors.set(k, g);
              this.root.add(g);
            })
            .finally(() => this.pending.delete(k)),
        );
      }
    for (const [k, g] of this.sectors)
      if (!keys.has(k)) {
        this.root.remove(g);
        dispose(g);
        this.sectors.delete(k);
      }
    for (const k of this.tiles.keys()) {
      const [a, d] = k.split("_").map(Number);
      if (Math.abs(a - p.x / 1000) > 2 || Math.abs(d - p.z / 1000) > 2)
        this.tiles.delete(k);
    }
    await Promise.all(jobs);
  }
  async make(cx: number, cz: number) {
    const originX = cx * size,
      originZ = cz * size,
      net = this.net,
      H = this.height,
      group = new T.Group();
    const inside = (x: number, z: number) =>
      x >= originX && x < originX + size && z >= originZ && z < originZ + size;
    const tiles: Promise<number[][]>[] = [];
    for (
      let x = Math.floor(originX / 1000);
      x <= Math.floor((originX + size) / 1000);
      x++
    )
      for (
        let z = Math.floor(originZ / 1000);
        z <= Math.floor((originZ + size) / 1000);
        z++
      ) {
        const k = x + "_" + z,
          file = "tiles/" + k + ".gz";
        if (!net.meta.files[file]) continue;
        if (!this.tiles.has(k))
          this.tiles.set(
            k,
            read(file, net.meta).then((data) => JSON.parse(strFromU8(data))),
          );
        tiles.push(this.tiles.get(k)!);
      }
    const b = new Batch(),
      houses = new Batch(),
      rand = rng(cx * 573 + cz);
    for (const rows of await Promise.all(tiles))
      for (const pts of rows) {
        if (inside(pts[1] / 10, pts[2] / 10))
          building(houses, pts, net, this.quality > 0);
      }
    if (houses.xyz.length) {
      const mesh = houses.mesh();
      mesh.castShadow = true;
      group.add(mesh);
    }
    const terrain = (x: number, z: number): V => [x, H(x, z) - 0.48, z];
    for (let x = originX; x < originX + size; x += 5)
      for (let z = originZ; z < originZ + size; z += 5) {
        const a = terrain(x, z);
        b.quad(
          a,
          terrain(x + 5, z),
          terrain(x + 5, z + 5),
          terrain(x, z + 5),
          a[1] <= -0.3 ? 0x367688 : a[1] > 450 ? 0x89834b : 0xb39f71,
        );
      }
    for (const i of net.near(originX + 80, originZ + 80, 110)) {
      const { a, yaw } = net.segment(i),
        r = net.way(i),
        w = width(r),
        l = net.len(i),
        n = lanes(r),
        cos = Math.cos(yaw),
        sin = Math.sin(yaw);
      const f = (d: number, q: number, h = 0): V => {
        const x = a.x + cos * d - sin * q,
          z = a.z + sin * d + cos * q;
        return [x, H(x, z) + h, z];
      };
      const panel = (
        d: number,
        end: number,
        u: number,
        v: number,
        h: number,
        color: number,
      ) => b.quad(f(d, u, h), f(end, u, h), f(end, v, h), f(d, v, h), color);
      const urban = r[3] >= 4 && r[3] <= 7 && !r[8];
      const center = f(l / 2, 0);
      if (!inside(center[0], center[2])) continue;
      const roadColor = this.wet ? 0x343b40 : asphalt;
      for (const d of [0, l]) {
        const [x, y, z] = f(d, 0);
        b.circle(x, y - 0.018, z, w * 0.5, roadColor);
      }
      for (let d = 0; d < l; d += 3) {
        const end = Math.min(d + 3, l);
        for (let j = 0; j < n; j++) {
          const u = -w / 2 + (w * j) / n,
            v = u + w / n;
          panel(d, end, u, v, 0, roadColor);
          if (j && d % 6 === 0 && d > 0 && end < l - 0.2)
            panel(d, end, u - 0.068, u + 0.068, 0.032, 0xf5f2df);
        }
        for (const sign of [-1, 1]) {
          const q = (sign * w) / 2;
          if (!urban && r[3] < 5)
            panel(d, end, q - 0.24 * sign, q - 0.11 * sign, 0.03, 0xeee9d9);
          if (urban && d >= 3 && end < l - 3) {
            panel(d, end, q, q + sign * 1.88, 0.122, stone);
            b.quad(
              f(d, q),
              f(d, q, 0.13),
              f(end, q, 0.13),
              f(end, q),
              0xe2ded0,
            );
            if (d % 33 === 6 && sign === 1) {
              const pos = f(d, q + 1.24 * sign);
              if (net.nearest({ x: pos[0], z: pos[2] }, 10).d > w / 2 + 0.5) {
                b.beam(pos, f(d, q + 1.24, 6.4), 0.065, 0x494e4a);
                b.beam(
                  f(d, q + 1.24, 6.4),
                  f(d, q - 0.67, 6.8),
                  0.07,
                  0x41494e,
                );
                b.beam(
                  f(d, q - 0.66, 6.8),
                  f(d, q - 1.42, 6.8),
                  0.14,
                  0xf5f0d7,
                );
              }
            }
            if (d % 24 === 12 && sign === -1 && rand() > 0.18) {
              const [x, y, z] = f(d, q - 1.15);
              if (net.nearest({ x, z }, 10).d > w / 2 + 0.48)
                palm(b, x, y, z, 4.6 + rand() * 2.5);
            }
          }
          if (r[8] < 0) {
            b.quad(f(d, q), f(end, q), f(end, q, 5), f(d, q, 5), 0x6a6864);
            panel(d, end, 0, q, 5, 0x45443e);
          }
          if (r[8] > 0 || r[3] === 0) {
            b.beam(f(d, q), f(d, q, 0.85), 0.072, 0x818994);
            b.quad(
              f(d, q, 0.52),
              f(end, q, 0.52),
              f(end, q, 0.85),
              f(d, q, 0.85),
              0xb2b8bf,
            );
          }
        }
      }
      for (const signed of r[4] ? [i] : [i, -i]) {
        const control = applies(net, signed);
        if (!control || l < 1) continue;
        const kind = control[2],
          d = signed > 0 ? l : 0,
          sg = Math.sign(signed),
          q = sg * (w / 2 + 0.48);
        if (kind === "crossing") {
          if (!this.crossings.has(control[0]))
            this.crossings.set(control[0], signed);
          if (signed < 0 && !r[4] && net.head[control[0]] !== signed) continue;
          for (let t = -w / 2 + 0.16; t < w / 2 - 0.54; t += 1.02)
            panel(d - 1.62, d + 1.62, t, t + 0.52, 0.047, 0xe8e5d8);
          continue;
        }
        if (!["stop", "give_way", "traffic_signals"].includes(kind)) continue;
        const base = f(d, q),
          top = f(d, q, 2.4);
        b.beam(base, top, 0.046, 0x777e84);
        if (kind === "traffic_signals") {
          const mat = new T.MeshBasicMaterial({ color: 0xffffff });
          const lamp = new T.Mesh(new T.SphereGeometry(0.138, 10, 8), mat);
          const pos = f(d - 0.15 * sg, q, 2.64);
          lamp.position.set(...pos);
          group.add(lamp);
          this.signals.set(signed, lamp);
          box(
            group,
            new T.MeshLambertMaterial({ color: 0x161b1f }),
            top[0],
            top[1] + 0.3,
            top[2],
            0.42,
            1.05,
            0.25,
          ).rotation.y = -yaw + Math.PI / 2;
        } else {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 128;
          const ctx = canvas.getContext("2d")!,
            stop = kind === "stop",
            sides = stop ? 8 : 3;
          ctx.fillStyle = stop ? "#c0180b" : "#ffffff";
          ctx.strokeStyle = stop ? "white" : "#c6190a";
          ctx.lineWidth = stop ? 5 : 12;
          ctx.beginPath();
          for (let j = 0; j < sides; j++) {
            const v =
              (j * 2 * Math.PI) / sides + (stop ? Math.PI / 8 : Math.PI / 2);
            ctx.lineTo(64 + Math.cos(v) * 57, 64 + Math.sin(v) * 57);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (stop) {
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.font = "bold 34px sans-serif";
            ctx.fillText("STOP", 64, 77);
          }
          const tex = new T.CanvasTexture(canvas);
          tex.colorSpace = T.SRGBColorSpace;
          const sign = new T.Mesh(
            new T.PlaneGeometry(0.91, 0.91),
            new T.MeshBasicMaterial({
              map: tex,
              alphaTest: 0.3,
              side: T.DoubleSide,
            }),
          );
          sign.position.set(...top);
          sign.rotation.y = -yaw - (sg * Math.PI) / 2;
          group.add(sign);
          panel(
            d - 1.7 * sg,
            d - 1.38 * sg,
            r[4] ? -w / 2 : 0,
            (w / 2) * sg,
            0.048,
            0xffffff,
          );
        }
      }
    }
    group.add(b.mesh());
    return group;
  }
  animate(t: number, p: Point) {
    for (const [i, lamp] of this.signals) {
      if (!lamp.parent?.parent) {
        this.signals.delete(i);
        continue;
      }
      const state = phase(t, this.net.segment(i).yaw);
      lamp.material.color.setHex(
        { red: 0xff2612, green: 0x20ff65, amber: 0xffac20 }[state],
      );
      lamp.position.y =
        this.height(lamp.position.x, lamp.position.z) +
        { red: 3, green: 2.4, amber: 2.7 }[state];
    }
    this.active = [];
    for (const [n, i] of this.crossings) {
      if (distance(this.net.node(n), p) > 680) {
        this.crossings.delete(n);
        continue;
      }
      const pos = walker(this.net, i, t);
      if (!pos || distance(pos, p) > 110) continue;
      if (!this.people[this.active.length]) {
        const guy = new T.Group(),
          skin = new T.MeshLambertMaterial({ color: 0xa27551 }),
          coat = new T.MeshLambertMaterial({ color: 0xd76532 }),
          denim = new T.MeshLambertMaterial({ color: 0x283140 });
        box(guy, coat, 0, 1.12, 0, 0.42, 0.71, 0.24, 0.1);
        box(guy, skin, 0, 1.66, 0, 0.27, 0.33, 0.275, 0.12);
        for (const d of [-1, 1]) {
          box(guy, denim, d * 0.105, 0.43, 0, 0.15, 0.86, 0.16);
          box(guy, skin, d * 0.26, 1.1, 0, 0.105, 0.65, 0.13);
        }
        this.root.add(guy);
        this.people.push(guy);
      }
      const guy = this.people[this.active.length];
      guy.visible = true;
      guy.rotation.y = -pos.yaw - Math.PI / 2;
      guy.position.set(pos.x, this.height(pos.x, pos.z), pos.z);
      guy.children.forEach((v, j) => {
        if (j > 1)
          v.rotation.x = Math.sin(t * 7) * 0.4 * (j === 2 || j === 5 ? 1 : -1);
      });
      this.active.push(pos);
    }
    this.people.forEach((g, i) => (g.visible = i < this.active.length));
  }
  destroy() {
    this.closed = true;
    dispose(this.root);
  }
}
