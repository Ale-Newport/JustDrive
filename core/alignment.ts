import type { Network } from "./network.ts";
import { clamp, width } from "./network.ts";

// Vertical alignment of every road, solved once for the whole island by
// tools/alignment.mjs. Each street is a chain of smooth curves, each junction
// a plane that its arms share, and a bridge goes on with the slope of the road
// that reaches it. Without it the wheels would follow the 5 m squares of the
// terrain model.

// Longest curve between two stations.
const reach = 12;
export const pieces = (length: number) =>
  Math.max(1, Math.ceil(length / reach - 1e-6));
// Units of the stored slopes.
const fine = 2000;

// Bytes of the same weight together, because they compress far better.
function split(values: ArrayLike<number>, bytes: number, out: Uint8Array[]) {
  const n = values.length,
    res = new Uint8Array(n * bytes);
  for (let i = 0; i < n; i++) {
    const v = Math.round(values[i]),
      z = v < 0 ? -2 * v - 1 : 2 * v;
    if (z >= 256 ** bytes) throw Error("Rasante fuera de rango");
    for (let b = 0; b < bytes; b++)
      res[b * n + i] = Math.floor(z / 256 ** b) % 256;
  }
  out.push(res);
}
export function encode(
  net: Network,
  nodes: Float64Array,
  inner: Float64Array,
  // One for each road: 1 up in the air or below the ground, 2 surveyed.
  flags: Uint8Array,
) {
  const out: Uint8Array[] = [],
    count = nodes.length / 3,
    total = net.edges.length / 3,
    column = (list: Float64Array, k: number, scale: number) =>
      Array.from({ length: list.length / 3 }, (_, i) =>
        Math.round(list[3 * i + k] * scale),
      );
  const cm = column(nodes, 0, 100);
  split(
    cm.map((v, i) => v - (i ? cm[i - 1] : 0)),
    3,
    out,
  );
  split(column(nodes, 1, fine), 2, out);
  split(column(nodes, 2, fine), 2, out);
  const bend: number[] = [];
  let at = 0;
  for (let i = 1; i <= total; i++) {
    const n = pieces(net.len(i)),
      a = cm[net.from(i)],
      b = cm[net.to(i)];
    for (let k = 1; k < n; k++)
      bend.push(
        Math.round(100 * inner[3 * at++]) - Math.round(a + ((b - a) * k) / n),
      );
  }
  if (3 * at !== inner.length) throw Error("Rasante incompleta");
  split(bend, 3, out);
  split(column(inner, 1, fine), 2, out);
  split(column(inner, 2, fine), 2, out);
  const head = new Uint8Array(Uint32Array.of(count, total, at).buffer),
    size = out.reduce((s, v) => s + v.length, head.length + flags.length),
    res = new Uint8Array(size);
  let k = 0;
  for (const part of [head, flags, ...out]) {
    res.set(part, k);
    k += part.length;
  }
  return res;
}

export type Strand = {
  id: number;
  x: number;
  z: number;
  c: number;
  s: number;
  l: number;
  half: number;
  // Up in the air or below the ground.
  deck: boolean;
  // With a survey of its own, so its height comes from the ground.
  hand: boolean;
  ends: [number, number];
  // Height, slope and crossfall at each station.
  own: Float64Array;
  n: number;
};
const cell = 24;
const key = (x: number, z: number) =>
  Math.floor(x / cell) * 8192 + Math.floor(z / cell);

export class Alignment {
  private nodes: Float64Array;
  private inner: Float32Array;
  private flags: Uint8Array;
  private start: Uint32Array;
  private strands = new Map<number, Strand | null>();
  private cells = new Map<number, Strand[]>();
  constructor(
    private net: Network,
    data: Uint8Array,
  ) {
    const [count, total, stations] = new Uint32Array(data.slice(0, 12).buffer);
    if (total !== net.edges.length / 3 || count !== net.pos.length / 2)
      throw Error("Rasante de otra red");
    let at = 12;
    this.flags = data.subarray(at, (at += total));
    const column = (n: number, bytes: number) => {
      const res = new Int32Array(n);
      for (let i = 0; i < n; i++) {
        let z = 0;
        for (let b = 0; b < bytes; b++) z += data[at + b * n + i] << (8 * b);
        res[i] = z & 1 ? -((z + 1) >> 1) : z >> 1;
      }
      at += n * bytes;
      return res;
    };
    const h = column(count, 3),
      gx = column(count, 2),
      gz = column(count, 2);
    this.nodes = new Float64Array(3 * count);
    for (let i = 0, sum = 0; i < count; i++) {
      sum += h[i];
      this.nodes[3 * i] = sum / 100;
      this.nodes[3 * i + 1] = gx[i] / fine;
      this.nodes[3 * i + 2] = gz[i] / fine;
    }
    const bend = column(stations, 3),
      slope = column(stations, 2),
      cross = column(stations, 2);
    this.inner = new Float32Array(3 * stations);
    for (let i = 0; i < stations; i++) {
      this.inner[3 * i] = bend[i] / 100;
      this.inner[3 * i + 1] = slope[i] / fine;
      this.inner[3 * i + 2] = cross[i] / fine;
    }
    this.start = new Uint32Array(total + 2);
    for (let i = 1; i <= total; i++)
      this.start[i + 1] = this.start[i] + pieces(net.len(i)) - 1;
  }
  node(v: number) {
    return this.nodes[3 * v];
  }
  // Roads that do not lie on the ground.
  lifted(i: number) {
    return (this.flags[i - 1] & 1) === 1;
  }
  strand(i: number) {
    let res = this.strands.get(i);
    if (res !== undefined) return res;
    const { net } = this,
      l = net.len(i);
    if (l < 0.02) res = null;
    else {
      const { a, yaw } = net.segment(i),
        c = Math.cos(yaw),
        s = Math.sin(yaw),
        n = pieces(l),
        own = new Float64Array(3 * n + 3),
        hand = (this.flags[i - 1] & 2) === 2;
      [net.from(i), net.to(i)].forEach((v, k) => {
        const h = this.nodes[3 * v],
          x = this.nodes[3 * v + 1],
          z = this.nodes[3 * v + 2];
        own.set([h, x * c + z * s, z * c - x * s], 3 * k * n);
      });
      for (let k = 1, j = 3 * this.start[i]; k < n; k++, j += 3) {
        own[3 * k] = own[0] + ((own[3 * n] - own[0]) * k) / n + this.inner[j];
        own[3 * k + 1] = this.inner[j + 1];
        own[3 * k + 2] = this.inner[j + 2];
      }
      const half = width(net.way(i)) / 2,
        deck = this.lifted(i),
        ends: [number, number] = [net.from(i), net.to(i)];
      res = { id: i, x: a.x, z: a.z, c, s, l, half, deck, hand, own, n, ends };
    }
    this.strands.set(i, res);
    return res;
  }
  // Every road whose carriageway may cover some point of a square.
  around(x: number, z: number) {
    const k = key(x, z);
    let list = this.cells.get(k);
    if (list) return list;
    list = [];
    const cx = (Math.floor(x / cell) + 0.5) * cell,
      cz = (Math.floor(z / cell) + 0.5) * cell;
    for (const i of this.net.near(cx, cz, cell / 2 + 19)) {
      const o = this.strand(i);
      if (!o) continue;
      const u = clamp((cx - o.x) * o.c + (cz - o.z) * o.s, 0, o.l),
        d = Math.hypot(cx - o.x - u * o.c, cz - o.z - u * o.s);
      if (d < cell * 0.7072 + o.half + beside) list.push(o);
    }
    this.cells.set(k, list);
    return list;
  }
  // Height of one road at a point, with its crossfall. Beyond its ends the
  // plane of the junction goes on.
  height(o: Strand, x: number, z: number) {
    const dx = x - o.x,
      dz = z - o.z;
    return curve(o, dx * o.c + dz * o.s, dz * o.c - dx * o.s);
  }
  // Surface of the road under a car, shared with the others at its level.
  // Without an edge it is that of the streets that lie on the ground, and only
  // on their carriageways.
  road(x: number, z: number, i: number): number | undefined {
    const own = i ? this.strand(i) : null;
    if (i && (!own || own.hand)) return undefined;
    // Under a deck the ground of the next street does not count.
    const beyond =
      !own?.deck ||
      Math.abs((x - own.x) * own.c + (z - own.z) * own.s - own.l / 2) >
        own.l / 2;
    let base = own ? this.height(own, x, z) : 0,
      sum = 0,
      weight = 0,
      nearest = Infinity,
      lowest = Infinity,
      highest = -Infinity;
    const strands = this.around(x, z);
    let ground: number | undefined;
    for (let k = 0; k < strands.length; k++) {
      const o = strands[k];
      if (!own && o.deck) continue;
      if (o.hand && !beyond) continue;
      const dx = x - o.x,
        dz = z - o.z,
        u = dx * o.c + dz * o.s,
        q = dz * o.c - dx * o.s,
        over = u < 0 ? -u : u > o.l ? u - o.l : 0,
        far = over ? Math.sqrt(over * over + q * q) : Math.abs(q),
        d = far - o.half;
      if (d > (own ? verge : beside)) continue;
      const kin =
        !!own && (o.ends.includes(own.ends[0]) || o.ends.includes(own.ends[1]));
      const h =
        o === own
          ? base
          : o.hand
            ? (ground ??= this.net.surfaceHeight(x, z))
            : curve(o, u, q);
      let w = fade((verge - d) / verge);
      if (!own) {
        // The ground belongs to the lower of two streets that overlap.
        if (!over && h < lowest) lowest = h;
        if (d > verge) continue;
        if (h > highest) highest = h;
      } else {
        // Another road above or below it does not count.
        const apart = Math.abs(h - base),
          most = kin ? 0.8 : 0.35;
        if (apart > 2 * most) continue;
        w *= 1 - fade(apart / most - 1);
      }
      const near = d > 0 ? 0.5 + d : (0.5 * far) / o.half;
      // One that comes closer little by little takes over the same way.
      w /= (near * near + (own && !kin ? 0.15 : 0.02)) ** 2;
      sum += w * h;
      weight += w;
      if (d < nearest) nearest = d;
    }
    if (!own)
      return nearest <= 0 && highest < lowest + storey
        ? sum / weight
        : undefined;
    base = weight ? sum / weight : base;
    if (own.deck || nearest <= 0) return base;
    // Off the carriageway there is only the ground.
    const h = this.net.height(x, z);
    return h + (base - h) * fade(1 - nearest / verge);
  }
}
// Metres beside a carriageway where it still has a say.
const verge = 1.5;
// The same for the ground, up to the wall behind the verge.
const beside = 3.1;
// Two streets with more than this between them are at different levels.
export const storey = 2.2;
export const fade = (t: number) => {
  const u = t < 0 ? 0 : t > 1 ? 1 : t;
  return u * u * (3 - 2 * u);
};
export function curve(o: Strand, u: number, q: number) {
  const { own, n, l } = o,
    at = u < 0 ? 0 : u > l ? l : u,
    step = l / n;
  let k = Math.floor(at / step);
  if (k >= n) k = n - 1;
  const t = at / step - k,
    j = 3 * k,
    a = own[j],
    b = own[j + 3],
    m = own[j + 1] * step,
    e = own[j + 4] * step,
    f = t * t * (3 - 2 * t);
  return (
    a +
    (b - a) * f +
    t * (1 - t) * ((1 - t) * m - t * e) +
    (own[j + 2] + (own[j + 5] - own[j + 2]) * t) * q +
    // The slope goes on for some metres, not up to another street.
    clamp(u - at, -16, 16) * (u < 0 ? own[1] : own[3 * n + 1])
  );
}
