import rows from "./clearances.json";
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
  // Mouth of the tunnel where this street goes in.
  mouth?: Portal;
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
const fade = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
// Roads without a pavement of their own.
const bare = (kind: number) => kind < 3 || (kind > 8 && kind < 13);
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
  ) {
    // Every edge at each node, also against the traffic.
    const count = net.edges.length / 3;
    this.head = new Int32Array(net.head.length);
    this.next = new Int32Array(2 * count + 2);
    for (let i = 1; i < count; i++)
      for (const j of [i, -i]) {
        const v = net.from(j),
          k = 2 * i + Number(j < 0);
        this.next[k] = this.head[v];
        this.head[v] = j;
      }
    this.rows = list;
    this.hold(list);
    for (const row of list) this.solve(row);
    // Where another street runs beside the trench there is no room for a
    // slope. Close the short gaps along the same street.
    const sides = new Map<number, number>();
    for (const [i, [low]] of this.stations) sides.set(i, this.tight(i, low));
    const own = (i: number, way: number) =>
      this.stations.has(i) && net.way(i)[0] === way;
    for (const [i, side] of [...sides])
      for (let gap = 1; gap < 4; gap++) {
        const j = i + gap,
          way = net.way(i)[0];
        if (!own(j, way)) break;
        const both = side & sides.get(j)!;
        for (let k = i + 1; both && k < j; k++)
          sides.set(k, sides.get(k)! | both);
      }
    for (const [i, [low, high]] of this.stations)
      for (const j of [i, -i]) {
        const n = j > 0 ? low.length - 1 : 0;
        if (low[n] < -1.5)
          for (const k of this.around(net.to(j)))
            if (net.way(k)[8] < 0) this.mouth(k, -low[n], this.portals);
        if (high[n] > 1.5)
          for (const k of this.around(net.to(j)))
            if (net.way(k)[8] > 0 && this.short(k, high[n]))
              this.mouth(k, high[n], this.abutments);
      }
    for (const [i, [low, high]] of this.stations)
      this.place(i, low, high, sides.get(i)!);
    for (const [upper] of list)
      for (const v of [net.from(upper), net.to(upper)])
        for (const j of this.around(v)) this.span(Math.abs(j));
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
  private rows: readonly Clearance[];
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
  private solve([upper, lower, metres, mode]: Clearance) {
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
        n = Math.max(1, Math.ceil(length / 6)),
        a = near.get(net.from(i)) ?? Infinity,
        b = near.get(net.to(i)) ?? Infinity,
        ha = held.get(net.from(i)) ?? Infinity,
        hb = held.get(net.to(i)) ?? Infinity;
      let list = this.stations.get(i);
      if (!list)
        this.stations.set(
          i,
          (list = [new Float32Array(n + 1), new Float32Array(n + 1)]),
        );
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
    const { a, b } = this.net.segment(i),
      n = low.length - 1,
      half = width(this.net.way(i)) / 2,
      margin = half + strip + widest;
    for (let k = 0; k < n; k++) {
      const from = low[k] + high[k],
        to = low[k + 1] + high[k + 1];
      if (Math.abs(from) < 0.01 && Math.abs(to) < 0.01) continue;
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
        walls: from + to < 0 ? walls : 0,
        ledge: bare(this.net.way(i)[3]) ? 0.9 : strip,
      };
      for (
        let u = Math.floor((Math.min(x, x + dx) - margin) / cell);
        u <= (Math.max(x, x + dx) + margin) / cell;
        u++
      )
        for (
          let v = Math.floor((Math.min(z, z + dz) - margin) / cell);
          v <= (Math.max(z, z + dz) + margin) / cell;
          v++
        ) {
          const list = this.pieces.get(u * 8192 + v);
          if (list) list.push(piece);
          else this.pieces.set(u * 8192 + v, [piece]);
        }
    }
  }
  // Pieces of street that start inside a square, each one once.
  *within(x: number, z: number, size: number) {
    const seen = new Set<Piece>();
    for (let u = x; u < x + size; u += cell)
      for (let v = z; v < z + size; v += cell)
        for (const p of this.pieces.get(key(u, v)) ?? []) {
          if (seen.has(p)) continue;
          seen.add(p);
          if (p.x >= x && p.x < x + size && p.z >= z && p.z < z + size) yield p;
        }
  }
  // The slope between a moved street and the ground around it.
  onSlope(x: number, z: number) {
    if (!this.touches(x, z)) return false;
    this.at(x, z);
    return this.slope;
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
  private floor = false;
  private bottom = 0;
  touches(x: number, z: number) {
    return this.pieces.has(key(x, z));
  }
  // Streets that keep their height beside a trench or an embankment.
  private steady(k: number, x: number, z: number) {
    let list = this.fixed.get(k);
    if (list) return list;
    const { net } = this;
    list = [];
    const cx = (Math.floor(x / cell) + 0.5) * cell,
      cz = (Math.floor(z / cell) + 0.5) * cell;
    for (const i of net.near(cx, cz, 34)) {
      if (net.way(i)[8] || net.len(i) < 0.1) continue;
      const own = this.stations.get(i);
      if (own && own.some((v) => v.some((h) => Math.abs(h) > 0.25))) continue;
      const { a, b } = net.segment(i);
      list.push({
        x: a.x,
        z: a.z,
        dx: b.x - a.x,
        dz: b.z - a.z,
        l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2,
        // Streets keep their pavement too.
        half: width(net.way(i)) / 2 + (net.way(i)[3] < 8 ? 2.4 : 0),
        from: 0,
        to: 0,
        walls: 0,
        ledge: 0,
      });
    }
    this.fixed.set(k, list);
    return list;
  }
  // Change of the ground height at one point.
  at(x: number, z: number) {
    const k = key(x, z),
      list = this.pieces.get(k);
    this.slope = this.floor = false;
    this.bottom = 0;
    if (!list) return 0;
    let sum = 0,
      weight = 0,
      effect = 0,
      nearest = Infinity,
      walled = false;
    for (const p of list) {
      const t = clamp(((x - p.x) * p.dx + (z - p.z) * p.dz) / p.l2, 0, 1),
        d = Math.hypot(x - p.x - t * p.dx, z - p.z - t * p.dz) - p.half,
        h = p.from + (p.to - p.from) * t;
      // The trench ends at the headwall of the tunnel.
      let end = 1;
      if (p.mouth) {
        const { x: X, z: Z, yaw } = p.mouth,
          u = (x - X) * Math.cos(yaw) + (z - Z) * Math.sin(yaw) - 0.02;
        if (u > 0) {
          if (u < 2.4 && d < widest) this.bottom = Math.min(this.bottom, h);
          end = 1 - fade(u / face);
          if (end <= 0) continue;
          walled = true;
        }
      }
      const side = (z - p.z) * p.dx > (x - p.x) * p.dz ? 2 : 1,
        wall = (p.walls & side) !== 0;
      if (wall && d < p.ledge + face + 1.9)
        this.bottom = Math.min(this.bottom, h);
      const slope = wall ? face : clamp(Math.abs(h) * 1.1, 1.5, widest),
        f = end * (1 - fade((d - (wall ? p.ledge : strip)) / slope));
      if (f <= 0) continue;
      if (wall && d > 0) {
        walled = true;
        if (p.ledge < 1 && h < -0.5) this.floor = true;
      }
      const w = f / (Math.max(0, d) ** 2 + 0.2) ** 2;
      sum += w * h;
      weight += w;
      effect = Math.max(effect, f);
      nearest = Math.min(nearest, d);
    }
    if (!weight) return 0;
    this.slope =
      !walled && effect > 0.02 && effect < 0.98 && Math.abs(sum) > weight / 2;
    let keep = 1;
    if (nearest > 0.3)
      for (const p of this.steady(k, x, z)) {
        const t = clamp(((x - p.x) * p.dx + (z - p.z) * p.dz) / p.l2, 0, 1),
          d = Math.hypot(x - p.x - t * p.dx, z - p.z - t * p.dz) - p.half;
        keep = Math.min(keep, walled ? fade(d / 0.3) : fade((d - 0.6) / 3));
      }
    const free = walled ? (nearest - 0.2) / 0.5 : (nearest - 0.3) / 1.5;
    return (sum / weight) * effect * (1 - (1 - keep) * fade(free));
  }
}
