import rows from "./clearances.json";
import { grades, held, joints, stations, type Grades } from "./grades.ts";
import { curve, storey, type Strand } from "./alignment.ts";
import { clamp, width, type Network } from "./network.ts";

// The terrain model has the same height above and below most bridges. Each
// row is one crossing: upper edge, lower edge, metres to gain and which road
// moves (0: the lower one goes down in a trench, 1: the upper one rises on
// an embankment). Ramps follow the streets and end before other bridges.
export type Clearance = readonly [number, number, number, number];
export const clearances = rows as unknown as Clearance[];
export const headroom = 5.6;

export type Piece = {
  x: number;
  z: number;
  dx: number;
  dz: number;
  l2: number;
  half: number;
  from: number;
  to: number;
  // Sides with a retaining wall instead of a slope: 1 left, 2 right.
  walls: number;
  // Metres between the roadway and the foot of the wall.
  ledge: number;
  // Importance of the road. The ground below a bridge has none.
  rank: number;
  // The road keeps to its own profile between its ends, whatever the ground
  // does there. Heights of both ends, for one revision of the terrain.
  own: boolean;
  // Nodes of its street.
  ends: [number, number];
  // Metres from the start of the street to this piece and from there to the
  // end. Infinite where no other street of the same class joins.
  before: number;
  after: number;
  // Metres at each end that lie on the carriageway of a more important road.
  lead: number;
  tail: number;
  a: number;
  b: number;
  revision: number;
  // Mouth of the tunnel where this street goes in.
  mouth?: Portal;
  // Its road in the vertical alignment, and where the piece starts on it.
  strand?: Strand;
  start: number;
  // Deck that this ground has to stay below.
  over?: Strand;
};
// Mouth of a tunnel at the end of a trench, or abutment of a bridge at the
// end of an embankment. The heading points inside.
export type Portal = {
  x: number;
  z: number;
  yaw: number;
  half: number;
  depth: number;
  // Tunnel edge behind the mouth, and whether it is met at its end.
  edge: number;
  end: boolean;
};
const cell = 20,
  key = (x: number, z: number) =>
    Math.floor(x / cell) * 8192 + Math.floor(z / cell),
  // Flat strip beside the carriageway, wide enough for the pavement.
  strip = 2.6,
  widest = 7;
// Thickness of the step in the ground behind the face of a wall.
export const face = 0.5;
export const slopeSink = 0.55;
// From the surface of a deck to the ground that touches it from below.
const thick = 0.95;
// Width behind a retaining wall that the coping covers instead of the coarse
// terrain, a little more than one of its squares.
export const behind = 3.2;
// Several times faster than Math.hypot, and called millions of times.
const far = (x: number, z: number) => Math.sqrt(x * x + z * z);
const still = new Float32Array(2);
const fade = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
// Metres before a main road where a lesser street takes its height.
const join = 4;
// Whether a lesser street follows the profile of a main road where they
// overlap. On a small road that parts steeply each keeps its own side.
const yields = (main: Piece, p: Piece, apart: number) =>
  p.rank < 0 || main.rank > 3 || !main.ends.some((v) => p.ends.includes(v))
    ? 1
    : 1 - fade((Math.abs(apart) - 0.8) / 0.8);
// Slopes higher than this get some more ground drawn above them.
export const tall = 2.5;
// Roads without a pavement of their own.
const bare = (kind: number) => kind < 3 || (kind > 8 && kind < 13);
// Order in which the roads keep their profile where they overlap, by class.
// A slip road gives way to both roads that it joins.
const ranks = [6, 6, 5, 4, 3, 1, 1, 1, 0, 2.5, 2.5, 2.4, 2.2, 2, 0, 0];
const steepest = (kind: number) =>
  kind < 2 || kind === 9 || kind === 10 ? 0.055 : kind < 5 ? 0.07 : 0.09;

export class Levels {
  // Offsets at regular stations of each edge: [trenches, embankments].
  private stations = new Map<number, [Float32Array, Float32Array]>();
  private pieces = new Map<number, Piece[]>();
  readonly portals: Portal[] = [];
  readonly abutments: Portal[] = [];
  // Short streets on the ground that cross over a trench. They keep a
  // straight profile between their ends, like a bridge.
  readonly spans = new Set<number>();
  // Tunnels with an excavated approach.
  readonly tunnels = new Set<number>();
  private mouths = new Map<number, Portal[]>();
  private fixed = new Map<number, Piece[]>();
  constructor(
    private net: Network,
    list: readonly Clearance[] = clearances,
    slopes: Grades = grades(net),
    private firm: ReadonlySet<number> = slopes === grades(net)
      ? held(net)
      : new Set(),
    joined: Grades = slopes === grades(net) ? joints(net) : new Map(),
  ) {
    // Every edge at each node, also against the traffic.
    const count = net.edges.length / 3;
    this.head = new Int32Array(net.head.length);
    this.next = new Int32Array(2 * count + 2);
    for (let i = 1; i <= count; i++)
      for (const j of [i, -i]) {
        const v = net.from(j),
          k = 2 * i + Number(j < 0);
        this.next[k] = this.head[v];
        this.head[v] = j;
      }
    this.rows = list;
    this.hold(list);
    for (const row of list) this.solve(row);
    for (const [i, metres] of slopes) {
      const [low, high] = this.own(i);
      metres.forEach((h, k) => ((h < 0 ? low : high)[k] += h));
    }
    this.meet(slopes.keys());
    for (const [i, metres] of joined) {
      const [low, high] = this.own(i);
      metres.forEach((h, k) => {
        const all = low[k] + high[k] + h;
        low[k] = Math.min(0, all);
        high[k] = Math.max(0, all);
      });
    }
    for (const i of firm) this.own(i);
    // Where another street runs beside the trench there is no room for a
    // slope. Close the short gaps along the same street.
    const sides = new Map<number, number>();
    for (const [i, [low]] of this.stations) sides.set(i, this.tight(i, low));
    const same = (i: number, way: number) =>
      this.stations.has(i) && net.way(i)[0] === way;
    for (const [i, side] of [...sides])
      for (let gap = 1; gap < 4; gap++) {
        const j = i + gap,
          way = net.way(i)[0];
        if (!same(j, way)) break;
        const both = side & sides.get(j)!;
        for (let k = i + 1; both && k < j; k++)
          sides.set(k, sides.get(k)! | both);
      }
    for (const [i, [low, high]] of this.stations)
      for (const j of [i, -i]) {
        const n = j > 0 ? low.length - 1 : 0;
        if (low[n] < -1.5)
          for (const k of this.around(net.to(j)))
            if (net.way(k)[8] < 0) {
              this.mouth(k, -low[n], this.portals);
              for (const e of this.chain(k).edges) this.tunnels.add(e);
            }
        if (high[n] > 1.5)
          for (const k of this.around(net.to(j)))
            if (net.way(k)[8] > 0 && this.short(k, high[n]))
              this.mouth(k, high[n], this.abutments);
      }
    this.sides = sides;
    // With the alignment each square lays its own streets when it is needed.
    if (net.alignment) {
      for (let i = 1; i <= count; i++)
        if (net.alignment.lifted(i) && !net.way(i)[8]) this.spans.add(i);
      return;
    }
    for (const [i, [low, high]] of this.stations)
      for (const p of this.place(i, low, high, sides.get(i)!))
        for (const k of this.squares(p)) {
          const list = this.pieces.get(k);
          if (list) list.push(p);
          else this.pieces.set(k, [p]);
        }
    for (const [upper] of list)
      for (const v of [net.from(upper), net.to(upper)])
        for (const j of this.around(v)) this.span(Math.abs(j));
  }
  // The ground under a bridge starts at the height of the street that reaches
  // it. With another one the end of the deck would stay half way.
  private meet(list: Iterable<number>) {
    const { net } = this;
    for (const i of list) {
      if (!net.way(i)[8]) continue;
      for (const j of [i, -i]) {
        let sum = 0,
          count = 0;
        for (const e of this.around(net.from(j))) {
          const own = this.stations.get(Math.abs(e));
          if (net.way(e)[8] || !own) continue;
          const k = e > 0 ? 0 : own[0].length - 1;
          sum += own[0][k] + own[1][k];
          count++;
        }
        if (!count) continue;
        const [low, high] = this.own(i),
          k = j > 0 ? 0 : low.length - 1,
          h = sum / count;
        low[k] = Math.min(0, h);
        high[k] = Math.max(0, h);
      }
    }
  }
  private span(i: number) {
    const { net } = this,
      l = net.len(i),
      own = this.stations.get(i);
    if (net.way(i)[8] || l < 2 || l > 60 || this.spans.has(i)) return;
    if (own?.some((v) => v.some((h) => Math.abs(h) > 0.25))) return;
    let last: number | undefined;
    for (let s = 0; s <= l; s++) {
      const p = net.point(i, s / l),
        h = this.at(p.x, p.z);
      if (last !== undefined && Math.abs(h - last) > 1.2) {
        this.spans.add(i);
        return;
      }
      last = h;
    }
  }
  readonly rows: readonly Clearance[];
  private sides = new Map<number, number>();
  private head: Int32Array;
  private next: Int32Array;
  // Edges that leave a node, also against the traffic.
  around(v: number) {
    const res: number[] = [];
    for (
      let j = this.head[v];
      j;
      j = this.next[2 * Math.abs(j) + Number(j < 0)]
    )
      res.push(j);
    return res;
  }
  // Metres that each station of a street moves, if it has them.
  moves(i: number) {
    const own = this.stations.get(i);
    return own && Array.from(own[0], (h, k) => h + own[1][k]);
  }
  get edges() {
    return this.stations.keys();
  }
  // Nodes of a bridge or tunnel, with both portals.
  private chain(i: number) {
    const { net } = this,
      s = net.way(i)[8],
      nodes = new Set([net.from(i), net.to(i)]),
      edges = new Set([Math.abs(i)]);
    for (let v of [net.from(i), net.to(i)])
      for (;;) {
        const all = this.around(v).map(Math.abs),
          out = all.filter((j) => net.way(j)[8] === s);
        const next = out.find((j) => !edges.has(j));
        if (!next || out.length !== 2) break;
        edges.add(next);
        v = net.from(next) === v ? net.to(next) : net.from(next);
        nodes.add(v);
      }
    return { nodes, edges };
  }
  // Streets that stay where they are at a crossing. The ramps of every
  // other crossing nearby have to end before them.
  private kept = new Map<number, { x: number; z: number }>();
  private hold(list: readonly Clearance[]) {
    const { net } = this,
      moves = new Set(list.map((r) => (r[3] ? r[0] : r[1])));
    for (const [upper, lower, , mode] of list) {
      const other = mode ? lower : upper;
      if (moves.has(other)) continue;
      const edges = net.way(other)[8] ? this.chain(other).edges : [other];
      for (const i of edges) {
        const { a, b } = net.segment(i);
        this.kept.set(net.from(i), a);
        this.kept.set(net.to(i), b);
      }
    }
  }
  // Distance along the streets from some nodes, whatever their direction.
  private reach(start: Iterable<readonly [number, number]>, limit: number) {
    const { net } = this,
      done = new Map<number, number>(),
      open = new Map<number, number>(start);
    while (open.size) {
      let v = 0,
        d = Infinity;
      for (const [n, k] of open)
        if (k < d) {
          v = n;
          d = k;
        }
      open.delete(v);
      if (d > limit) break;
      done.set(v, d);
      for (const j of this.around(v)) {
        const w = net.to(j),
          k = d + net.len(j);
        if (done.has(w) || k > limit || k >= (open.get(w) ?? Infinity))
          continue;
        open.set(w, k);
      }
    }
    return done;
  }
  // Where two edges cross on the plan.
  crossing(upper: number, lower: number) {
    const p = this.net.segment(upper),
      q = this.net.segment(lower),
      dx = p.b.x - p.a.x,
      dz = p.b.z - p.a.z,
      ex = q.b.x - q.a.x,
      ez = q.b.z - q.a.z,
      t = ((q.a.x - p.a.x) * ez - (q.a.z - p.a.z) * ex) / (dx * ez - dz * ex);
    return { x: p.a.x + t * dx, z: p.a.z + t * dz };
  }
  private own(i: number) {
    let list = this.stations.get(i);
    if (!list) {
      const n = stations(this.net.len(i)) + 1;
      this.stations.set(i, (list = [new Float32Array(n), new Float32Array(n)]));
    }
    return list;
  }
  private solve([upper, lower, metres, mode]: Clearance) {
    // The tunnel already dips enough on its own.
    if (!metres) return;
    const { net } = this,
      moved = mode ? upper : lower,
      other = mode ? lower : upper,
      top = (metres * 1.5) / steepest(net.way(moved)[3]);
    // Flat stretch at the crossing itself.
    const p = net.segment(upper),
      q = net.segment(lower),
      ex = q.b.x - q.a.x,
      ez = q.b.z - q.a.z,
      dx = p.b.x - p.a.x,
      dz = p.b.z - p.a.z,
      det = dx * ez - dz * ex,
      t = ((q.a.x - p.a.x) * dz - (q.a.z - p.a.z) * dx) / det;
    const structure = net.way(moved)[8] !== 0,
      l = net.len(moved),
      sine = Math.max(0.35, Math.abs(det) / (net.len(upper) * net.len(lower))),
      flat = (width(net.way(upper)) / 2 + 2) / sine;
    const own = structure
      ? this.chain(moved)
      : { nodes: new Set<number>(), edges: new Set<number>() };
    if (net.way(moved)[8] < 0) for (const i of own.edges) this.tunnels.add(i);
    const start: [number, number][] = structure
      ? [...own.nodes].map((v) => [v, 0])
      : [
          [net.from(moved), Math.max(0, t * l - flat)],
          [net.to(moved), Math.max(0, (1 - t) * l - flat)],
        ];
    const anchors =
      net.way(other)[8] !== 0
        ? this.chain(other).nodes
        : new Set([net.from(other), net.to(other)]);
    // Streets are longer than the straight line, so this leaves none out.
    const span = own.edges.size
        ? [...own.edges].map((i) => net.segment(i))
        : [q, p].slice(mode, mode + 1),
      far = 2 * top;
    for (const [v, c] of this.kept)
      if (
        !own.nodes.has(v) &&
        span.some(
          ({ a, b }) =>
            Math.min(
              Math.hypot(c.x - a.x, c.z - a.z),
              Math.hypot(c.x - b.x, c.z - b.z),
            ) < far,
        )
      )
        anchors.add(v);
    const near = this.reach(start, top),
      held = this.reach(
        [...anchors].map((v) => [v, 0] as const),
        top,
      );
    const offset = (d: number, h: number) => {
      const room = d + h,
        r = room < 50 ? top : Math.min(top, room);
      return metres * (1 - fade(d / r));
    };
    const edges = new Set<number>(structure ? [] : [Math.abs(moved)]);
    for (const v of near.keys())
      for (const j of this.around(v)) edges.add(Math.abs(j));
    for (const i of edges) {
      if (net.way(i)[8]) continue;
      const length = net.len(i),
        n = stations(length),
        a = near.get(net.from(i)) ?? Infinity,
        b = near.get(net.to(i)) ?? Infinity,
        ha = held.get(net.from(i)) ?? Infinity,
        hb = held.get(net.to(i)) ?? Infinity;
      const list = this.own(i);
      for (let k = 0; k <= n; k++) {
        const s = (k * length) / n;
        let d = Math.min(a + s, b + length - s);
        if (i === Math.abs(moved) && !structure)
          d = Math.min(d, Math.max(0, Math.abs(s - t * l) - flat));
        if (d >= top) continue;
        const v = offset(d, Math.min(ha + s, hb + length - s));
        if (mode) list[1][k] = Math.max(list[1][k], v);
        else list[0][k] = Math.min(list[0][k], -v);
      }
    }
  }
  // The earth in front of a bridge would reach the street below.
  private short(i: number, h: number) {
    const { net } = this,
      { a } = net.segment(i),
      { edges } = this.chain(i),
      reach = width(net.way(i)) / 2 + strip + clamp(h * 1.1, 1.5, widest);
    return this.rows.some(([upper, lower]) => {
      if (!edges.has(upper) || net.way(lower)[8] < 0) return false;
      return net.project(a, lower).d - width(net.way(lower)) / 2 < reach;
    });
  }
  private mouth(i: number, depth: number, found: Portal[]) {
    const { a, yaw } = this.net.segment(i);
    if (found.some((p) => Math.hypot(p.x - a.x, p.z - a.z) < 0.1)) return;
    const p = {
      x: a.x,
      z: a.z,
      yaw,
      half: width(this.net.way(i)) / 2,
      depth,
      edge: Math.abs(i),
      end: i < 0,
    };
    found.push(p);
    for (let u = -1; u < 2; u++)
      for (let v = -1; v < 2; v++) {
        const k = key(p.x + u * cell, p.z + v * cell),
          list = this.mouths.get(k);
        if (list) list.push(p);
        else this.mouths.set(k, [p]);
      }
  }
  // Another street, or the houses along it, well above the trench.
  private beside(
    list: number[],
    name: string | number,
    x: number,
    z: number,
    h: number,
  ) {
    const { net } = this;
    for (const j of list) {
      const r = net.way(j);
      // The other carriageway shares the same trench.
      if (name && r[1] === name) continue;
      const { t, d } = net.project({ x, z }, j);
      if (d > width(r) / 2 + 2.4 + (r[3] > 2 && r[3] < 8 ? 6 : 0)) continue;
      const own = this.stations.get(j);
      if (!own) return true;
      if (r[3] < 3 || r[3] > 7) continue;
      const k = Math.round(t * (own[0].length - 1));
      if (own[0][k] + own[1][k] - h > 1.2) return true;
    }
    return false;
  }
  // The ground has to stay below a deck.
  private cover(i: number) {
    const over = this.net.alignment!.strand(i);
    if (!over) return [];
    const size = over.l / over.n;
    return Array.from({ length: over.n }, (_, k): Piece => ({
      over,
      start: k * size,
      x: over.x + k * size * over.c,
      z: over.z + k * size * over.s,
      dx: size * over.c,
      dz: size * over.s,
      l2: size * size,
      half: over.half,
      from: 0,
      to: 0,
      walls: 0,
      ledge: 0,
      rank: -1,
      own: false,
      ends: over.ends,
      before: Infinity,
      after: Infinity,
      lead: 0,
      tail: 0,
      a: 0,
      b: 0,
      revision: -1,
    }));
  }
  // Sides of a trench without room for a slope before the next street.
  private tight(i: number, low: Float32Array) {
    const n = low.length - 1,
      half = width(this.net.way(i)) / 2,
      { a, b, yaw } = this.net.segment(i);
    let res = 0,
      deepest = 0;
    for (const h of low) deepest = Math.min(deepest, h);
    if (deepest > -1.2) return 0;
    const reach = half + strip - deepest * 1.1 + 16;
    const list = [
      ...this.net.near(
        (a.x + b.x) / 2,
        (a.z + b.z) / 2,
        this.net.len(i) / 2 + reach,
      ),
    ].filter((j) => {
      if (j === i || this.net.way(j)[8] || this.net.len(j) < 0.1) return false;
      const s = this.net.segment(j);
      return (
        Math.min(s.a.x, s.b.x) < Math.max(a.x, b.x) + reach &&
        Math.max(s.a.x, s.b.x) > Math.min(a.x, b.x) - reach &&
        Math.min(s.a.z, s.b.z) < Math.max(a.z, b.z) + reach &&
        Math.max(s.a.z, s.b.z) > Math.min(a.z, b.z) - reach
      );
    });
    for (let k = 0; k <= n && res < 3; k++) {
      if (low[k] > -1.2) continue;
      const p = this.net.point(i, k / n);
      for (const side of [1, 2])
        for (let q = half + 1; q < half + strip - low[k] * 1.1; q += 1.5) {
          const u = side === 1 ? -q : q,
            x = p.x - u * Math.sin(yaw),
            z = p.z + u * Math.cos(yaw);
          if (this.beside(list, this.net.way(i)[1], x, z, low[k])) {
            res |= side;
            break;
          }
        }
    }
    return res;
  }
  private place(
    i: number,
    low: Float32Array,
    high: Float32Array,
    walls: number,
  ) {
    const res: Piece[] = [],
      strand = this.net.alignment?.strand(i) ?? undefined,
      ground = !this.net.way(i)[8];
    const { a, b } = this.net.segment(i),
      n = strand && ground ? strand.n : low.length - 1,
      half = width(this.net.way(i)) / 2,
      // A street that moves somewhere also holds its level stretches against
      // the slope of its neighbours. The ground under a bridge does not.
      moves =
        !this.net.way(i)[8] &&
        (this.firm.has(i) ||
          [low, high].some((v) => v.some((h) => Math.abs(h) > 0.25)));
    const length = this.net.len(i),
      level = [this.net.from(i), this.net.to(i)].map((v) => this.even(v, i));
    for (let k = 0; k < n; k++) {
      const from = strand && ground ? 0 : low[k] + high[k],
        to = strand && ground ? 0 : low[k + 1] + high[k + 1];
      if (
        !(strand && ground) &&
        !moves &&
        Math.abs(from) < 0.01 &&
        Math.abs(to) < 0.01
      )
        continue;
      const x = a.x + ((b.x - a.x) * k) / n,
        z = a.z + ((b.z - a.z) * k) / n,
        dx = (b.x - a.x) / n,
        dz = (b.z - a.z) / n;
      const mouth = this.mouths.get(key(x + dx / 2, z + dz / 2))?.find((p) => {
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw),
          u = (x + dx / 2 - p.x) * c + (z + dz / 2 - p.z) * s,
          v = (z + dz / 2 - p.z) * c - (x + dx / 2 - p.x) * s;
        return u < 0 && u > -16 && Math.abs(v) < 1.5 - u * 0.4;
      });
      const piece: Piece = {
        mouth,
        x,
        z,
        dx,
        dz,
        l2: dx * dx + dz * dz,
        half,
        from,
        to,
        walls: from + to < 0 || (strand && ground) ? walls : 0,
        ledge: bare(this.net.way(i)[3]) ? 0.9 : strip,
        rank: this.net.way(i)[8] ? -1 : (ranks[this.net.way(i)[3]] ?? 0),
        own: moves,
        ends: [this.net.from(i), this.net.to(i)],
        before: level[0] ? (k * length) / n : Infinity,
        after: level[1] ? length - (k * length) / n : Infinity,
        lead: k ? 0 : this.aside(i),
        tail: k < n - 1 ? 0 : this.aside(-i),
        a: 0,
        b: 0,
        revision: -1,
        start: (k * length) / n,
        strand: ground ? strand : undefined,
      };
      res.push(piece);
    }
    return res;
  }
  // Squares that a piece reaches with its slopes.
  private *squares(p: Piece) {
    const margin = p.half + strip + widest;
    for (
      let u = Math.floor((Math.min(p.x, p.x + p.dx) - margin) / cell);
      u <= (Math.max(p.x, p.x + p.dx) + margin) / cell;
      u++
    )
      for (
        let v = Math.floor((Math.min(p.z, p.z + p.dz) - margin) / cell);
        v <= (Math.max(p.z, p.z + p.dz) + margin) / cell;
        v++
      )
        yield u * 8192 + v;
  }
  // Pieces of every street around a square, cut the first time.
  private cuts = new Map<number, Piece[]>();
  private lay(x: number, z: number) {
    const k = key(x, z);
    let list = this.pieces.get(k);
    if (list || !this.net.alignment) return list;
    list = [];
    this.pieces.set(k, list);
    const { net } = this,
      cx = (Math.floor(x / cell) + 0.5) * cell,
      cz = (Math.floor(z / cell) + 0.5) * cell;
    for (const i of net.near(cx, cz, cell / 2 + 16 + strip + widest)) {
      const own = this.stations.get(i),
        structure = net.way(i)[8];
      const over = net.alignment!.lifted(i) && structure >= 0;
      if (structure && !own && !over) continue;
      const { a, b } = net.segment(i),
        reach = cell / 2 + width(net.way(i)) / 2 + strip + widest;
      if (
        Math.min(a.x, b.x) - reach > cx ||
        Math.max(a.x, b.x) + reach < cx ||
        Math.min(a.z, b.z) - reach > cz ||
        Math.max(a.z, b.z) + reach < cz
      )
        continue;
      let all = this.cuts.get(i);
      if (!all)
        this.cuts.set(
          i,
          (all =
            net.len(i) < 0.02
              ? []
              : over
                ? this.cover(i)
                : this.place(
                    i,
                    own?.[0] ?? still,
                    own?.[1] ?? still,
                    this.sides.get(i) ?? 0,
                  )),
        );
      for (const p of all)
        if (
          Math.min(p.x, p.x + p.dx) - reach <= cx &&
          Math.max(p.x, p.x + p.dx) + reach >= cx &&
          Math.min(p.z, p.z + p.dz) - reach <= cz &&
          Math.max(p.z, p.z + p.dz) + reach >= cz
        )
          list.push(p);
    }
    return list;
  }
  // Offsets of a street from the ground at both ends of a piece.
  private measure(p: Piece) {
    const now = this.net.relief?.revision ?? 0;
    if (!p.strand || p.revision === now) return p;
    p.revision = now;
    if (!p.strand.hand) {
      const l = Math.sqrt(p.l2);
      p.from = curve(p.strand, p.start, 0) - this.net.surfaceHeight(p.x, p.z);
      p.to =
        curve(p.strand, p.start + l, 0) -
        this.net.surfaceHeight(p.x + p.dx, p.z + p.dz);
    }
    return p;
  }
  // Pieces of street that start inside a square, each one once.
  *within(x: number, z: number, size: number) {
    const seen = new Set<Piece>();
    for (let u = x; u < x + size; u += cell)
      for (let v = z; v < z + size; v += cell)
        for (const p of this.lay(u, v) ?? []) {
          if (seen.has(p)) continue;
          seen.add(p);
          if (p.x >= x && p.x < x + size && p.z >= z && p.z < z + size)
            yield this.measure(p);
        }
  }
  // The slope between a moved street and the ground around it.
  onSlope(x: number, z: number) {
    if (!this.touches(x, z)) return false;
    this.at(x, z);
    return this.slope;
  }
  // Metres that the coarse terrain has to go down under a slope. The square
  // grid cuts the corners of a high one.
  sink(x: number, z: number) {
    const h = Math.abs(this.at(x, z)),
      e = this.effect;
    return (
      slopeSink +
      4 * e * (1 - e) * clamp((h / Math.max(e, 0.1) - tall) / 1.5, 0, 5)
    );
  }
  // Metres that the coarse terrain has to go down so it does not stick out
  // of a retaining wall. The coping covers the gap behind it.
  behind(x: number, z: number) {
    const now = this.at(x, z);
    return Math.max(0, now - this.bottom);
  }
  // Foot of a wall, where a pavement of the street above cannot go.
  below(x: number, z: number) {
    if (!this.touches(x, z)) return false;
    this.at(x, z);
    return this.floor;
  }
  private slope = false;
  private effect = 0;
  private floor = false;
  private bottom = 0;
  // Whether a street near this point leaves the natural ground.
  touches(x: number, z: number) {
    const k = key(x, z);
    if (!this.net.alignment) return this.pieces.has(k);
    const now = this.net.relief?.revision ?? 0;
    if (this.known !== now) {
      this.known = now;
      this.rough.clear();
    }
    let res = this.rough.get(k);
    if (res === undefined) {
      res = this.lay(x, z)!.some((p) => {
        if (!p.strand || p.mouth) return true;
        const { from, to } = this.measure(p);
        return Math.max(Math.abs(from), Math.abs(to)) > 0.35;
      });
      this.rough.set(k, res);
    }
    return res;
  }
  private rough = new Map<number, boolean>();
  private known = -1;
  // Streets that keep their height beside a trench or an embankment.
  private steady(k: number, x: number, z: number) {
    let list = this.fixed.get(k);
    if (list) return list;
    const { net } = this;
    list = [];
    const cx = (Math.floor(x / cell) + 0.5) * cell,
      cz = (Math.floor(z / cell) + 0.5) * cell;
    for (const i of net.near(cx, cz, 34)) {
      if (net.way(i)[8] || net.len(i) < 0.1 || this.firm.has(i)) continue;
      const own = this.stations.get(i);
      if (own && own.some((v) => v.some((h) => Math.abs(h) > 0.25))) continue;
      const { a, b } = net.segment(i);
      list.push({
        x: a.x,
        z: a.z,
        dx: b.x - a.x,
        dz: b.z - a.z,
        l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2,
        half: width(net.way(i)) / 2,
        from: 0,
        to: 0,
        walls: 0,
        // Streets keep their pavement too.
        ledge: net.way(i)[3] < 8 ? 2.4 : 0,
        rank: ranks[net.way(i)[3]] ?? 0,
        own: false,
        ends: [net.from(i), net.to(i)],
        before: 0,
        after: 0,
        lead: 0,
        tail: 0,
        a: 0,
        b: 0,
        revision: -1,
        start: 0,
      });
    }
    this.fixed.set(k, list);
    return list;
  }
  // Whether other streets as important as this one meet it at a node.
  // Metres that a street runs on the carriageway of a more important one, from
  // its start to the edge of that road.
  aside(i: number) {
    const { net } = this,
      rank = (j: number) => ranks[net.way(j)[3]] ?? 0,
      way = net.way(i),
      own = rank(i);
    let res = 0;
    if (way[8] || own <= 0) return 0;
    for (const j of this.around(net.from(i))) {
      if (net.way(j)[8] || rank(j) <= own) continue;
      const sine = Math.abs(Math.sin(net.segment(j).yaw - net.segment(i).yaw));
      // One that leaves almost in parallel adapts by stations instead.
      if (sine > 0.35) res = Math.max(res, width(net.way(j)) / 2 / sine);
    }
    return res;
  }
  private even(v: number, i: number) {
    const { net } = this,
      rank = (j: number) => ranks[net.way(j)[3]] ?? 0,
      own = rank(i),
      arms = this.around(v).filter((j) => !net.way(j)[8] && rank(j) > 0);
    return arms.length > 2 && arms.filter((j) => rank(j) === own).length > 2;
  }
  // Metres from the ground to the profile of a road.
  private rise(p: Piece, t: number, ground: number) {
    if (!p.own) return p.from + (p.to - p.from) * t;
    // It starts to climb at the edge of the other road and not at its middle.
    const l = Math.sqrt(p.l2),
      room = Math.min(1, (0.75 * l) / (p.lead + p.tail)),
      s = t * l;
    if (p.lead || p.tail)
      t = clamp((s - p.lead * room) / (l - (p.lead + p.tail) * room), 0, 1);
    const h = p.from + (p.to - p.from) * t;
    const now = this.net.relief?.revision ?? 0;
    if (p.revision !== now) {
      p.a = this.net.surfaceHeight(p.x, p.z);
      p.b = this.net.surfaceHeight(p.x + p.dx, p.z + p.dz);
      p.revision = now;
    }
    // Two streets of the same class cross on the natural slope, because the
    // profile of one would be a step on the other.
    const free = fade((Math.min(p.before + s, p.after - s) - 2) / 6);
    return h + free * clamp(p.a + (p.b - p.a) * t - ground, -4, 4);
  }
  // The ground around streets that have their own alignment.
  private shape(x: number, z: number, ground: number) {
    this.slope = this.floor = false;
    this.bottom = this.effect = 0;
    const list = this.lay(x, z)!;
    let sum = 0,
      weight = 0,
      effect = 0,
      walled = false,
      clear = join;
    const caps: number[] = [];
    // On a street and its verge the ground does not rise to one that runs
    // above. The wall between them stands behind the verge.
    let lowest = Infinity,
      foot = 0;
    if (list.length > 1)
      for (const p of list) {
        const { strand } = p;
        if (!strand) continue;
        const l = Math.sqrt(p.l2),
          u = ((x - p.x) * p.dx + (z - p.z) * p.dz) / l,
          q = ((z - p.z) * p.dx - (x - p.x) * p.dz) / l,
          d = Math.abs(q) - p.half;
        if (u < -0.2 || u > l + 0.2 || d > p.ledge + face) continue;
        const h = strand.hand ? 0 : curve(strand, p.start + u, q) - ground;
        if (h >= lowest) continue;
        lowest = h;
        foot = d - p.ledge;
      }
    for (const p of list) {
      const { strand } = p,
        l = Math.sqrt(p.l2),
        u = ((x - p.x) * p.dx + (z - p.z) * p.dz) / l,
        q = ((z - p.z) * p.dx - (x - p.x) * p.dz) / l,
        past = u < 0 ? -u : u > l ? u - l : 0,
        d = (past ? far(past, q) : Math.abs(q)) - p.half;
      if (d > widest + Math.max(strip, p.ledge + face + behind) && !p.mouth)
        continue;
      if (p.over) {
        const h =
          curve(p.over, p.start + clamp(u, 0, l), clamp(q, -p.half, p.half)) -
          thick -
          ground;
        caps.push(h, (1 - fade((d - 0.4) / 1.6)) * (1 - fade(past)));
        continue;
      }
      if (strand) clear = Math.min(clear, d);
      const h = !strand
        ? p.from + (p.to - p.from) * clamp(u / l, 0, 1)
        : strand.hand
          ? 0
          : curve(
              strand,
              p.start + clamp(u, -2, l + 2),
              clamp(q, -p.half - 0.4, p.half + 0.4),
            ) - ground;
      // The trench ends at the headwall of the tunnel.
      let end = 1;
      if (p.mouth) {
        const { x: X, z: Z, yaw } = p.mouth,
          v = (x - X) * Math.cos(yaw) + (z - Z) * Math.sin(yaw) - 0.02;
        // A road that goes in askew has one corner behind the front.
        if (v > 0 && !(d < 0.6 && !past)) {
          if (v < 2.4 && d < widest) this.bottom = Math.min(this.bottom, h);
          end = 1 - fade(v / face);
          if (end <= 0) continue;
          walled = true;
        }
      }
      const wall = h < 0 && (p.walls & (q > 0 ? 2 : 1)) !== 0;
      if (wall && d < p.ledge + face + behind)
        this.bottom = Math.min(this.bottom, h);
      const slope = wall ? face : clamp(Math.abs(h) * 1.1, 1.5, widest),
        // Fades in along the wall of the street below.
        clearly = h > lowest + storey ? fade(foot / face) : 1,
        f = end * clearly * (1 - fade((d - (wall ? p.ledge : strip)) / slope));
      if (f <= 0) continue;
      if (wall && d > 0) {
        walled = true;
        if (p.ledge < 1 && h < -0.5) this.floor = true;
      }
      // The ground of a deck only sets how high the rest may be.
      if (!strand && h <= 0) {
        caps.push(h, f * (1 - fade(past)));
        continue;
      }
      // Where two carriageways overlap, the nearest centre line decides. A
      // street keeps its own pavement before that of the next one.
      const near =
          d <= 0
            ? (0.5 * (d + p.half)) / p.half
            : d < p.ledge
              ? 0.5 + (0.25 * d) / p.ledge
              : 0.75 + d - p.ledge,
        w = f / (near ** 2 + 0.02) ** 2;
      sum += w * h;
      weight += w;
      effect = Math.max(effect, f);
    }
    let res = weight ? (sum / weight) * effect : 0;
    this.effect = effect;
    this.slope =
      !walled && effect > 0.02 && effect < 0.98 && Math.abs(sum) > weight / 2;
    let drop = 0;
    for (let k = 0; k < caps.length; k += 2)
      drop = Math.max(drop, caps[k + 1] * (res - caps[k]));
    // Never on the carriageway of a street, however small.
    drop *= fade(clear / 1.5);
    if (drop > 0.5 && !walled) this.slope = true;
    if (drop > 0.02) this.effect = Math.max(this.effect, 0.5);
    res -= drop;
    return res;
  }
  // Height of the streets themselves, where nothing else has a say.
  surface(x: number, z: number) {
    const list = this.lay(x, z);
    if (!list?.length) return undefined;
    for (let j = 0; j < list.length; j++) if (list[j].mouth) return undefined;
    return this.net.alignment!.road(x, z, 0);
  }
  // Change of the ground height at one point.
  at(x: number, z: number, ground = this.net.surfaceHeight(x, z)) {
    if (this.net.alignment) return this.shape(x, z, ground);
    const k = key(x, z),
      list = this.pieces.get(k);
    this.slope = this.floor = false;
    this.bottom = this.effect = 0;
    if (!list) return 0;
    let sum = 0,
      weight = 0,
      effect = 0,
      nearest = Infinity,
      walled = false;
    const caps: number[] = [];
    // A road keeps its profile on its own carriageway. A lesser one that joins
    // it adapts in the last metres, and one that goes below does not count.
    let main: Piece | undefined,
      level = 0,
      off = join,
      clear = join,
      lesser: Piece | undefined,
      most = 0;
    const still = this.steady(k, x, z);
    for (const all of [list, still])
      for (const p of all) {
        if (p.rank < 0) continue;
        const u = ((x - p.x) * p.dx + (z - p.z) * p.dz) / p.l2,
          t = clamp(u, 0, 1);
        // The end counts as part of it, but not what lies beyond.
        if ((u - t) ** 2 * p.l2 > 0.04) continue;
        const d = far(x - p.x - t * p.dx, z - p.z - t * p.dz) - p.half;
        clear = Math.min(clear, d);
        if (
          d >= join ||
          (main && (p.rank < main.rank || (p.rank === main.rank && d >= off)))
        )
          continue;
        main = p;
        off = d;
        level = this.rise(p, t, ground);
      }
    for (const p of list) {
      const t = clamp(((x - p.x) * p.dx + (z - p.z) * p.dz) / p.l2, 0, 1),
        d = far(x - p.x - t * p.dx, z - p.z - t * p.dz) - p.half;
      // Out of reach of its slope, its wall and its headwall.
      if (d > widest + Math.max(strip, p.ledge + face + behind) && !p.mouth)
        continue;
      const h = this.rise(p, t, ground);
      // The trench ends at the headwall of the tunnel.
      let end = 1;
      if (p.mouth) {
        const { x: X, z: Z, yaw } = p.mouth,
          u = (x - X) * Math.cos(yaw) + (z - Z) * Math.sin(yaw) - 0.02;
        // A road that goes in askew has one corner behind the front.
        if (u > 0 && !(d < 0.6 && t > 0 && t < 1)) {
          if (u < 2.4 && d < widest) this.bottom = Math.min(this.bottom, h);
          end = 1 - fade(u / face);
          if (end <= 0) continue;
          walled = true;
        }
      }
      const side = (z - p.z) * p.dx > (x - p.x) * p.dz ? 2 : 1,
        wall = (p.walls & side) !== 0;
      if (wall && d < p.ledge + face + behind)
        this.bottom = Math.min(this.bottom, h);
      const slope = wall ? face : clamp(Math.abs(h) * 1.1, 1.5, widest),
        f = end * (1 - fade((d - (wall ? p.ledge : strip)) / slope));
      if (f <= 0) continue;
      if (wall && d > 0) {
        walled = true;
        if (p.ledge < 1 && h < -0.5) this.floor = true;
      }
      // The ground of a deck only sets how high the rest may be.
      if (p.rank < 0 && h <= 0) {
        // Beyond its end the next piece decides, or the street that arrives.
        const u = ((x - p.x) * p.dx + (z - p.z) * p.dz) / p.l2;
        caps.push(h, f * (1 - fade(Math.abs(u - t) * Math.sqrt(p.l2))));
        continue;
      }
      // Where two carriageways overlap, the nearest centre line decides.
      const near = d > 0 ? 0.5 + d : (0.5 * (d + p.half)) / p.half,
        under = main && p.rank < main.rank ? yields(main, p, h - level) : 0,
        w =
          (f / (near ** 2 + 0.02) ** 2) *
          (off < 0 ? 1 - 0.998 * under * fade(-off / 0.4) : 1);
      if (under && p.rank >= 0 && w > most) {
        most = w;
        lesser = p;
      }
      sum += w * h;
      weight += w;
      effect = Math.max(effect, f);
      nearest = Math.min(nearest, d);
    }
    const cap = (now: number) => {
      let drop = 0;
      for (let k = 0; k < caps.length; k += 2)
        drop = Math.max(drop, caps[k + 1] * (now - caps[k]));
      // Never on the carriageway of a street, however small.
      drop *= fade(clear / 1.5);
      if (drop > 0.5 && !walled) this.slope = true;
      if (drop > 0.02) this.effect = Math.max(this.effect, 0.5);
      return now - drop;
    };
    if (!weight) return caps.length ? cap(0) : 0;
    if (main && off < 0 && still.includes(main))
      weight +=
        fade(-off / 0.4) /
        ((off + main.half) ** 2 / main.half ** 2 / 4 + 0.02) ** 2;
    if (main && lesser && off >= 0) {
      const cross =
          Math.abs(main.dx * lesser.dz - main.dz * lesser.dx) /
          Math.sqrt(main.l2 * lesser.l2),
        k =
          fade(1 - off / join) *
          (1 - fade((Math.abs(sum / weight - level) - 0.8) / 0.8)) *
          (lesser.ends.some((v) => main!.ends.includes(v))
            ? 1
            : fade((cross - 0.2) / 0.2));
      sum += (level * weight - sum) * k;
    }
    this.effect = effect;
    this.slope =
      !walled && effect > 0.02 && effect < 0.98 && Math.abs(sum) > weight / 2;
    let keep = 1;
    if (nearest > 0.3)
      for (const p of still) {
        const t = clamp(((x - p.x) * p.dx + (z - p.z) * p.dz) / p.l2, 0, 1),
          d = far(x - p.x - t * p.dx, z - p.z - t * p.dz) - p.half - p.ledge;
        keep = Math.min(keep, walled ? fade(d / 0.3) : fade((d - 0.6) / 3));
      }
    const free = walled ? (nearest - 0.2) / 0.5 : (nearest - 0.3) / 1.5;
    return cap((sum / weight) * effect * (1 - (1 - keep) * fade(free)));
  }
}
