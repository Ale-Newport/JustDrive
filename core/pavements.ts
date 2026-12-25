import {
  clamp,
  distance,
  width,
  type Network,
  type Point,
  type Pose,
} from "./network.ts";
import { trafficModel } from "./contact.ts";
import { type Node, type Trail, walkLine } from "./strolls.ts";
import { roadMaterial } from "./surface.ts";

// Kerbs and pavements of every ordinary street, taken from the distance to
// the carriageways and to the buildings. The kerb goes round each corner
// without gaps, and the paving reaches the nearby facades.
export type Cover =
  "slab" | "kerb" | "gutter" | "road" | "tactile" | "skirt" | "soil";
export type Corner = [x: number, height: number, z: number];
export const kerbWidth = 0.22,
  pavementWidth = 2.3,
  kerbHeight = 0.144,
  slabHeight = 0.128;
// Paving fills the space to a facade up to this distance from the kerb.
const frontage = 7.6,
  builtUp = 24,
  corner = 6.4;

// The streets of this district were measured one by one.
export const measured = (p: Point) =>
  p.x > 44300 && p.x < 46720 && p.z > 9560 && p.z < 12420;
// The survey did not include GC-3, which crosses one corner of the district.
export const surveyed = (net: Network, i: number, p: Point) => {
  const kind = net.way(i)[3];
  return measured(p) && !((!kind || kind === 9) && p.x < 45100 && p.z > 11980);
};

const loose = new Set(["track", "gravel", "dirt", "mud"]);
// Kinds of road that have a pavement when there are houses beside them.
export function street(net: Network, i: number) {
  const r = net.way(i),
    kind = r[3],
    tags = r[12] as { sidewalk?: string; surface?: string };
  if (r[8] || kind < 2 || (kind > 7 && (kind < 11 || kind > 13))) return false;
  if (["no", "none"].includes(tags.sidewalk ?? "")) return false;
  if (loose.has(roadMaterial(tags.surface)) && !tags.sidewalk) return false;
  return r[7] <= 50;
}
// Many streets have no houses in the map. A dense grid of residential
// streets shows that they are there.
const settlements = new WeakMap<Network, Map<number, boolean>>();
export function settled(net: Network, i: number) {
  if (net.way(i)[3] !== 6 && net.way(i)[3] !== 7) return false;
  let known = settlements.get(net);
  if (!known) settlements.set(net, (known = new Map()));
  let res = known.get(i);
  if (res === undefined) {
    const m = net.point(i, 0.5);
    let metres = 0;
    for (const j of net.near(m.x, m.z, 110)) {
      const kind = net.way(j)[3];
      if ((kind === 6 || kind === 7) && distance(net.point(j, 0.5), m) < 110)
        metres += net.len(j);
    }
    known.set(i, (res = metres > 420));
  }
  return res;
}
// Stable number between 0 and 1 for a place.
const chance = (a: number, b: number) =>
  ((Math.imul(a + 71, 2654435761) ^ Math.imul(b + 13, 1597334677)) >>> 0) /
  4294967296;

// Lane for parked cars beside a street, from the kerb of the roadway.
export type Bay = {
  edge: number;
  side: number;
  from: number;
  to: number;
  x: number;
  z: number;
  yaw: number;
  half: number;
  way: number;
  // Metres that the asphalt goes on at each end to join the next bay.
  before: number;
  after: number;
};
export const bayWidth = 2.05;
// Mark of a slit between two carriageways.
const slit = 0.01;
export type StreetCar = Pose & { index: number };
type Segment = {
  x: number;
  z: number;
  dx: number;
  dz: number;
  l2: number;
  yaw: number;
  half: number;
  way: number;
  main: boolean;
  homes: boolean;
};
type Wall = { x: number; z: number; dx: number; dz: number; l2: number };
type Crossing = { x: number; z: number; yaw: number; half: number };

function away(
  s: { x: number; z: number; dx: number; dz: number; l2: number },
  x: number,
  z: number,
) {
  const px = x - s.x,
    pz = z - s.z,
    t = s.l2 ? clamp((px * s.dx + pz * s.dz) / s.l2, 0, 1) : 0;
  return Math.hypot(px - t * s.dx, pz - t * s.dz);
}

export class StreetField {
  private roads = new Map<number, Segment[]>();
  private walls = new Map<number, Wall[]>();
  private rings = new Map<number, number[][]>();
  private crossings: Crossing[] = [];
  private lanes = new Map<number, Bay[]>();
  readonly bays: Bay[] = [];
  constructor(
    net: Network,
    edges: Iterable<number>,
    buildings: Iterable<readonly number[]>,
  ) {
    const put = <T>(
      map: Map<number, T[]>,
      value: T,
      box: [number, number, number, number],
      margin: number,
    ) => {
      for (
        let i = Math.floor((box[0] - margin) / cell);
        i <= Math.floor((box[2] + margin) / cell);
        i++
      )
        for (
          let j = Math.floor((box[1] - margin) / cell);
          j <= Math.floor((box[3] + margin) / cell);
          j++
        ) {
          const key = i * 8192 + j,
            list = map.get(key);
          if (list) list.push(value);
          else map.set(key, [value]);
        }
    };
    const seen = new Set<number>(),
      list = [...edges];
    for (const i of list) {
      const r = net.way(i);
      if (r[8]) continue;
      const { a, b, yaw } = net.segment(i),
        half = width(r) / 2;
      const s: Segment = {
        x: a.x,
        z: a.z,
        dx: b.x - a.x,
        dz: b.z - a.z,
        l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2,
        yaw,
        half,
        way: r[0],
        main: street(net, i),
        homes: false,
      };
      s.homes = s.main && settled(net, i);
      put(
        this.roads,
        s,
        [
          Math.min(a.x, b.x),
          Math.min(a.z, b.z),
          Math.max(a.x, b.x),
          Math.max(a.z, b.z),
        ],
        half + frontage + 1.5,
      );
      if (!s.main) continue;
      for (const node of [net.from(i), net.to(i)]) {
        const control = net.controls.get(node);
        if (control?.[2] !== "crossing" || seen.has(node)) continue;
        seen.add(node);
        this.crossings.push({ ...net.node(node), yaw, half });
      }
    }
    for (const raw of buildings) {
      let x0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        z1 = -Infinity;
      const n = (raw.length - 1) / 2;
      for (let k = 0; k < n; k++) {
        const x = raw[1 + 2 * k] / 10,
          z = raw[2 + 2 * k] / 10,
          m = (k + 1) % n,
          X = raw[1 + 2 * m] / 10,
          Z = raw[2 + 2 * m] / 10;
        x0 = Math.min(x0, x);
        z0 = Math.min(z0, z);
        x1 = Math.max(x1, x);
        z1 = Math.max(z1, z);
        put(
          this.walls,
          { x, z, dx: X - x, dz: Z - z, l2: (X - x) ** 2 + (Z - z) ** 2 },
          [Math.min(x, X), Math.min(z, Z), Math.max(x, X), Math.max(z, Z)],
          builtUp,
        );
      }
      put(this.rings, raw as number[], [x0, z0, x1, z1], 0);
    }
    const found = list.flatMap((i) => this.park(net, i));
    // On the outer side of a bend the bays of two edges do not touch.
    for (const a of found)
      for (const b of found) {
        if (b.edge !== a.edge + 1 || b.way !== a.way || b.side !== a.side)
          continue;
        const c = Math.cos(a.yaw),
          s = Math.sin(a.yaw),
          dx = b.x - b.half * Math.cos(b.yaw) - a.x - a.half * c,
          dz = b.z - b.half * Math.sin(b.yaw) - a.z - a.half * s;
        if (dx * c + dz * s <= 0 || Math.hypot(dx, dz) > 2.6) continue;
        a.after = b.before = Math.hypot(dx, dz) / 2 + 0.25;
      }
    for (const bay of found) {
      this.bays.push(bay);
      const reach = Math.hypot(
        bay.half + Math.max(bay.before, bay.after, 1.5),
        bayWidth / 2,
      );
      put(
        this.lanes,
        bay,
        [bay.x - reach, bay.z - reach, bay.x + reach, bay.z + reach],
        frontage + 1.5,
      );
    }
  }
  // Rows of parked cars fit where the facades leave room for the lane, the
  // bay and a pavement. The map does not say which streets have them.
  private park(net: Network, i: number) {
    const r = net.way(i),
      kind = r[3],
      res: Bay[] = [];
    if (
      kind < 4 ||
      kind > 7 ||
      !street(net, i) ||
      r[9] ||
      measured(net.point(i, 0.5))
    )
      return res;
    const half = width(r) / 2,
      { a, yaw } = net.segment(i),
      l = net.len(i),
      c = Math.cos(yaw),
      d = Math.sin(yaw);
    for (const side of [-1, 1]) {
      if (chance(r[0] % 1000003, side) < 0.14) continue;
      const at = (s: number, q: number) => ({
        x: a.x + s * c - side * q * d,
        z: a.z + s * d + side * q * c,
      });
      const free = (s: number) => {
        const p = at(s, half + bayWidth / 2),
          back = at(s, half + bayWidth + 0.2);
        const wall = this.wall(back.x, back.z);
        if (wall < 1.7 || (wall > 15 && !settled(net, i))) return false;
        if (this.crossing(p.x, p.z) < 6.4) return false;
        for (const e of this.roads.get(this.key(p.x, p.z)) ?? []) {
          const gap = away(e, p.x, p.z) - e.half;
          const along = Math.abs(Math.sin(e.yaw - yaw)) < 0.3;
          if (gap < (along ? bayWidth / 2 - 0.12 : 5.6)) return false;
        }
        return true;
      };
      let from: number | undefined;
      const steps = Math.max(1, Math.round(l));
      for (let k = 0; k <= steps; k++) {
        const s = (k * l) / steps,
          open = free(s);
        if (open && from === undefined) from = s;
        if (from === undefined || (open && k < steps)) continue;
        const to = open ? s : ((k - 1) * l) / steps;
        const through = (from === 0 || to === l) && to - from > 5.6;
        if (to - from > 11 || through) {
          const m = at((from + to) / 2, half + bayWidth / 2);
          res.push({
            edge: i,
            side,
            from,
            to,
            ...m,
            yaw,
            half: (to - from) / 2,
            way: r[0],
            before: 0,
            after: 0,
          });
        }
        from = undefined;
      }
    }
    return res;
  }
  // Cars of one bay. They never change.
  parked(net: Network, bay: Bay): StreetCar[] {
    const n = Math.floor((2 * bay.half - 0.5) / 5.75),
      res: StreetCar[] = [],
      gap = (2 * bay.half) / Math.max(1, n);
    const back = bay.side < 0 && !net.way(bay.edge)[4];
    for (let k = 0; k < n; k++) {
      const pick = chance(
        bay.edge * 2 + (bay.side > 0 ? 1 : 0),
        k + 7 * Math.round(bay.from),
      );
      if (pick > 0.8) continue;
      const u = (k + 0.5) * gap - bay.half + (pick * 1.25 - 0.5) * 0.5,
        q = (((pick * 9973) % 1) - 0.5) * 0.14;
      res.push({
        x: bay.x + u * Math.cos(bay.yaw) - q * Math.sin(bay.yaw),
        z: bay.z + u * Math.sin(bay.yaw) + q * Math.cos(bay.yaw),
        yaw:
          bay.yaw + (back ? Math.PI : 0) + (((pick * 7919) % 1) - 0.5) * 0.03,
        index: trafficModel(Math.floor(pick * 1e5)),
      });
    }
    return res;
  }
  private key(x: number, z: number) {
    return Math.floor(x / cell) * 8192 + Math.floor(z / cell);
  }
  // Nearest place on the pavement for a post that stands on the roadway.
  aside(p: Point, reach = 9): Point {
    if (this.kerb(p.x, p.z).d > 0.3) return p;
    for (let r = 0.5; r <= reach; r += 0.5)
      for (let k = 0; k < 24; k++) {
        const x = p.x + r * Math.cos((k * Math.PI) / 12),
          z = p.z + r * Math.sin((k * Math.PI) / 12);
        if (this.kerb(x, z).d > 0.4 && this.onPavement(x, z, 0.35))
          return { x, z };
      }
    return p;
  }
  // Metres to the kerb of the streets, with rounded corners.
  kerb(x: number, z: number) {
    let open = 99,
      hard = 99,
      other = 99,
      near = 99,
      homes = false;
    // Nearest edge for each direction, so that the links of one street do
    // not count as a corner.
    const arms: { yaw: number; d: number }[] = [];
    // Carriageways close to the point, with the direction to each one.
    const sides: {
      e: number;
      u: number;
      v: number;
      way: number;
      bay: boolean;
    }[] = [];
    for (const s of this.roads.get(this.key(x, z)) ?? []) {
      const e = away(s, x, z) - s.half;
      if (!s.main) {
        other = Math.min(other, e);
        continue;
      }
      if (e < near) {
        near = e;
        homes = s.homes;
      }
      open = hard = Math.min(hard, e);
      if (e > -0.75 && e < 2.2) {
        const t = s.l2
            ? clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l2, 0, 1)
            : 0,
          px = s.x + t * s.dx - x,
          pz = s.z + t * s.dz - z,
          h = Math.hypot(px, pz) || 1;
        sides.push({ e, u: px / h, v: pz / h, way: s.way, bay: false });
      }
      const arm = arms.find((a) => Math.abs(Math.sin(a.yaw - s.yaw)) < 0.42);
      if (!arm) arms.push({ yaw: s.yaw, d: e });
      else if (e < arm.d) arm.d = e;
    }
    for (const bay of this.lanes.get(this.key(x, z)) ?? []) {
      const px = x - bay.x,
        pz = z - bay.z,
        c = Math.cos(bay.yaw),
        d = Math.sin(bay.yaw),
        s = px * c + pz * d,
        join = s < 0 ? bay.before : bay.after,
        out = bay.side * (pz * c - px * d),
        // The bay overlaps the roadway so that no edge shows between them.
        q = Math.max(out - bayWidth / 2, -bayWidth / 2 - 0.5 - out),
        // It opens at an angle, except where another one follows.
        slant = join ? 0 : 1.5,
        n = Math.hypot(bayWidth, slant),
        u =
          ((Math.abs(s) - join - bay.half) * bayWidth +
            (out - bayWidth / 2) * slant) /
          n,
        e = Math.max(u, q);
      if (e > 0 && e < 2.2) {
        // Direction to the nearest side of the bay.
        const along = u > q ? (-Math.sign(s) * u * bayWidth) / n : 0,
          lateral = bay.side * (u > q ? (-u * slant) / n : out > 0 ? -q : q);
        sides.push({
          e,
          u: (along * c - lateral * d) / e,
          v: (along * d + lateral * c) / e,
          way: bay.way,
          bay: true,
        });
      }
      if (e >= open) continue;
      open = e;
      const arm = arms.find((a) => Math.abs(Math.sin(a.yaw - bay.yaw)) < 0.42);
      if (arm) arm.d = Math.min(arm.d, e);
    }
    // The tip of an island ends where it is 1.7 m wide. The rest of the
    // narrow part is paved, even far from the houses.
    let island = false;
    for (let a = 1; a < sides.length; a++)
      for (let b = 0; b < a; b++) {
        // The bays of a street touch it and one another. No island there.
        if (sides[a].way === sides[b].way && (sides[a].bay || sides[b].bay))
          continue;
        if (sides[a].u * sides[b].u + sides[a].v * sides[b].v < -0.6) {
          // Slits between two carriageways are smaller than the grid.
          hard = Math.max(hard, slit);
          open = Math.min(open, sides[a].e + sides[b].e - 1.7);
          if (sides[a].e >= 0 && sides[b].e >= 0) island = true;
        }
      }
    let round = 0;
    const first = arms.reduce((a, b) => (b.d < a.d ? b : a), arms[0]);
    for (const arm of arms) {
      if (arm === first) continue;
      const k =
        corner *
        clamp((Math.abs(Math.sin(arm.yaw - first.yaw)) - 0.4) / 0.5, 0, 1);
      const h = k && Math.max(0, k - (arm.d - first.d)) / k;
      round = Math.max(round, (h * h * k) / 4);
    }
    return { d: open - round, hard, other, homes, island };
  }
  // Metres to the nearest wall. Negative inside a building.
  wall(x: number, z: number) {
    let d = 99;
    const key = this.key(x, z);
    for (const s of this.walls.get(key) ?? []) d = Math.min(d, away(s, x, z));
    for (const raw of this.rings.get(key) ?? []) {
      let odd = false;
      const n = (raw.length - 1) / 2;
      for (let k = 0, m = n - 1; k < n; m = k++) {
        const ax = raw[1 + 2 * k] / 10,
          az = raw[2 + 2 * k] / 10,
          bx = raw[1 + 2 * m] / 10,
          bz = raw[2 + 2 * m] / 10;
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
          odd = !odd;
      }
      if (odd) return -d;
    }
    return d;
  }
  // Metres along the street to the nearest zebra crossing.
  crossing(x: number, z: number) {
    let d = 99;
    for (const c of this.crossings) {
      const px = x - c.x,
        pz = z - c.z;
      if (Math.abs(px) + Math.abs(pz) > c.half + 9) continue;
      const u = Math.abs(px * Math.cos(c.yaw) + pz * Math.sin(c.yaw)),
        q = Math.abs(pz * Math.cos(c.yaw) - px * Math.sin(c.yaw));
      if (q < c.half + 3.2) d = Math.min(d, u);
    }
    return d;
  }
  // Where to stand something that the map puts on the roadway or in a parking
  // bay: the nearest place behind the kerb. Nothing if it is too far inside.
  beside(x: number, z: number, margin = 0.75): Point | undefined {
    const first = this.kerb(x, z).d;
    if (first >= margin) return { x, z };
    if (first < -2.6) return;
    for (let k = 0; k < 8; k++) {
      const d = this.kerb(x, z).d;
      if (d >= margin - 0.05)
        return this.wall(x, z) > 0.25 ? { x, z } : undefined;
      const a = this.kerb(x + 0.3, z).d - this.kerb(x - 0.3, z).d,
        b = this.kerb(x, z + 0.3).d - this.kerb(x, z - 0.3).d,
        h = Math.hypot(a, b);
      if (h < 0.1) return;
      x += (a / h) * (margin - d);
      z += (b / h) * (margin - d);
    }
  }
  // The values are positive on the pavement.
  sample(x: number, z: number) {
    const { d, hard, other, homes, island } = this.kerb(x, z);
    if (d > frontage + 1.5)
      return { d, hard, other, reach: -1, wall: -1, u: 99 };
    if (island)
      return { d, hard, other, reach: 1, wall: 1, u: this.crossing(x, z) };
    const wall = d > -1.5 ? this.wall(x, z) : builtUp;
    let reach = Math.max(pavementWidth - d, frontage - d - Math.max(0, wall));
    if (reach < 0.4 && d < 4.8)
      reach = Math.max(reach, pavementWidth + this.infill(x, z, d) - d);
    return {
      d,
      hard,
      other,
      reach,
      wall: homes ? wall + 0.7 : Math.min(builtUp - wall, wall + 0.7),
      u: this.crossing(x, z),
    };
  }
  // Metres that the paving grows where the block is so narrow that its bed
  // would be a slit or a hole.
  private infill(x: number, z: number, d: number) {
    const e = 0.5,
      a = this.kerb(x + e, z).d - this.kerb(x - e, z).d,
      b = this.kerb(x, z + e).d - this.kerb(x, z - e).d,
      h = Math.hypot(a, b),
      t = 2.8;
    // The distance to the kerb grows up to the middle of the block and falls
    // beyond it.
    const middle =
      h < 0.35
        ? d
        : (d + t + this.kerb(x + (t * a) / h, z + (t * b) / h).d) / 2;
    return 2.6 * clamp((4.7 - middle) / 0.5, 0, 1);
  }
  // Height of the open ground beside the streets, above the level of the road.
  ground(x: number, z: number) {
    const { d, other, reach, wall } = this.sample(x, z),
      out = -Math.min(reach, wall);
    if (d < 0.02 || other < 0.05 || out < 0 || out > verge || d > 7.4)
      return -deep;
    return bankHeight(d, out);
  }
  onPavement(x: number, z: number, margin = 0) {
    const s = this.sample(x, z);
    return (
      s.d > margin && s.other > margin && s.reach > margin && s.wall > margin
    );
  }
}
const cell = 10;

// The kerb drops to the road at each crossing.
export function pavementHeight(d: number, u: number) {
  const t = clamp((u - 1.75) / 1.15, 0, 1),
    ramp = 0.022 + (slabHeight - 0.022) * clamp((d - 0.2) / 1.5, 0, 1);
  return ramp + (slabHeight - ramp) * t * t * (3 - 2 * t);
}

type Vertex = number[];
// x, z, kerb, hard, other, reach, wall, crossing
const D = 2,
  HARD = 3,
  OTHER = 4,
  REACH = 5,
  WALL = 6,
  U = 7;
function clip(poly: Vertex[], value: (v: Vertex) => number) {
  const res: Vertex[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k],
      b = poly[(k + 1) % poly.length],
      p = value(a),
      q = value(b);
    if (p >= 0) res.push(a);
    if (p >= 0 !== q >= 0) {
      const t = p / (p - q);
      res.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return res;
}
const limits = [
  (v: Vertex) => v[OTHER],
  (v: Vertex) => v[REACH],
  (v: Vertex) => v[WALL],
];
// Line where a value changes sign inside a triangle.
function level(poly: Vertex[], value: (v: Vertex) => number) {
  const res: Vertex[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k],
      b = poly[(k + 1) % poly.length],
      p = value(a),
      q = value(b);
    if (p >= 0 !== q >= 0) {
      const t = p / (p - q);
      res.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return res.length === 2 ? res : undefined;
}
function cut(line: Vertex[] | undefined, value: (v: Vertex) => number) {
  if (!line) return;
  const [a, b] = line,
    p = value(a),
    q = value(b);
  if (p < 0 && q < 0) return;
  if (p >= 0 && q >= 0) return line;
  const t = p / (p - q),
    m = a.map((v, j) => v + (b[j] - v) * t);
  return p >= 0 ? [a, m] : [m, b];
}

// Metres outside the paving, towards the open ground.
const beyond = (v: Vertex) => Math.min(v[REACH], v[WALL]);
const verge = 3,
  deep = 0.56;
// The ground is drawn half a metre below the streets, or it would show
// through them. This bank joins the paving to it.
function bankHeight(d: number, out: number) {
  const t = clamp(Math.max(out / verge, (d - 6) / 1.4), 0, 1),
    // Beside a roadway without a pavement it starts below the asphalt.
    top = 0.075 - 0.17 * clamp(1 - d / 0.9, 0, 1);
  return top + (-deep - top) * t * t * (3 - 2 * t);
}
const bank = (v: Vertex) => bankHeight(v[D], -beyond(v));

// Emit the triangles of one square sector. Heights are above the road.
export function* pavements(
  field: StreetField,
  originX: number,
  originZ: number,
  size: number,
  emit: (a: Corner, b: Corner, c: Corner, cover: Cover) => void,
  trail?: Trail,
) {
  const row = (z: number) =>
    Array.from({ length: size + 1 }, (_, i): Vertex => {
      const x = originX + i,
        s = field.sample(x, z);
      return [x, z, s.d, s.hard, s.other, s.reach, s.wall, s.u];
    });
  const face = (
    poly: Vertex[],
    height: (v: Vertex) => number,
    cover: Cover,
  ) => {
    for (let k = 2; k < poly.length; k++) {
      const p = [poly[0], poly[k - 1], poly[k]].map((v): Corner => [
        v[0],
        height(v),
        v[1],
      ]);
      emit(p[0], p[1], p[2], cover);
    }
  };
  const wall = (
    line: Vertex[] | undefined,
    low: number,
    height: (v: Vertex) => number,
    cover: Cover,
  ) => {
    if (!line) return;
    const [a, b] = line;
    const p: Corner = [a[0], low, a[1]],
      q: Corner = [b[0], low, b[1]],
      r: Corner = [b[0], height(b), b[1]],
      s: Corner = [a[0], height(a), a[1]];
    emit(p, q, r, cover);
    emit(r, s, p, cover);
  };
  const top = (v: Vertex) => pavementHeight(v[D], v[U]),
    edge = (v: Vertex) =>
      pavementHeight(v[D], v[U]) * (kerbHeight / slabHeight);
  // Walking line: near the kerb on wide pavements, in the middle of others.
  const node = (v: Vertex): Node => {
    const wall = v[WALL] - 0.7;
    return {
      x: v[0],
      z: v[1],
      line: Math.max(v[D] - walkLine, (v[D] - wall) / 2),
      room: Math.min(v[REACH] - 0.3, v[OTHER] - 0.5, v[D] - 0.6, wall - 0.6),
      height: top(v),
    };
  };
  let north = row(originZ);
  for (let j = 0; j < size; j++) {
    const south = row(originZ + j + 1);
    for (let i = 0; i < size; i++) {
      const square = [north[i], north[i + 1], south[i + 1], south[i]];
      const near = Math.min(...square.map((v) => v[D]));
      if (
        near > frontage ||
        (Math.max(...square.map((v) => v[D])) < -0.3 &&
          Math.max(...square.map((v) => v[HARD])) < 0)
      )
        continue;
      for (const tri of [
        [square[0], square[1], square[2]],
        [square[2], square[3], square[0]],
      ]) {
        if (tri.some((v) => v[HARD] > 0 && v[D] < 0.1)) {
          // Asphalt between the straight edges and the rounded corner. The
          // slit between two carriageways can cross the whole triangle.
          const lap = tri.some((v) => v[HARD] === slit) ? 0.9 : 0.25;
          const fill = clip(
            clip(tri, (v) => 0.02 - v[D]),
            (v) => v[HARD] + lap,
          );
          face(fill, () => -0.012, "road");
        }
        trail?.triangle(node(tri[0]), node(tri[1]), node(tri[2]));
        if (tri.some((v) => beyond(v) < 0)) {
          const soil = [
            (v: Vertex) => v[D] - 0.02,
            (v: Vertex) => v[OTHER] - 0.05,
            (v: Vertex) => -beyond(v),
            (v: Vertex) => verge + beyond(v),
            (v: Vertex) => 7.4 - v[D],
          ].reduce(clip, tri);
          if (soil.length > 2) face(soil, bank, "soil");
        }
        const open = limits.reduce(clip, tri);
        if (open.length < 3) continue;
        if (near < 0) {
          face(
            clip(
              clip(open, (v) => -v[D]),
              (v) => v[D] + 0.18,
            ),
            () => 0.03,
            "gutter",
          );
          let line = level(tri, (v) => v[D]);
          for (const limit of limits) line = cut(line, limit);
          wall(line, 0, edge, "kerb");
        }
        if (near < kerbWidth)
          face(
            clip(
              clip(open, (v) => v[D]),
              (v) => kerbWidth - v[D],
            ),
            edge,
            "kerb",
          );
        const slab = clip(open, (v) => v[D] - kerbWidth);
        face(slab, top, "slab");
        if (tri.some((v) => v[U] < 1.6) && near < 1)
          face(
            clip(
              clip(slab, (v) => 1.6 - v[U]),
              (v) => 1.02 - v[D],
            ),
            (v) => top(v) + 0.007,
            "tactile",
          );
        // Side of the paving above the lower ground.
        for (const [k, limit] of limits.entries()) {
          let line = level(tri, limit);
          line = cut(line, (v) => v[D]);
          for (const other of limits)
            if (other !== limit) line = cut(line, other);
          wall(line, k ? -0.72 : -0.03, top, "skirt");
        }
      }
    }
    north = south;
    // The caller may continue in another frame.
    if (j % 5 === 4) yield;
  }
}
