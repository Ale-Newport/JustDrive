import data from "./signs.json";
import { hullContact } from "./contact.ts";
import { angle, clamp, type Network, type Pose, width } from "./network.ts";
import { measured } from "./pavements.ts";

// Equipment of the open road. The destinations, exit numbers, kilometre posts,
// speed cameras and some guard rails come from OpenStreetMap. The rest is an
// estimate from the shape of the road: rails where the ground falls away,
// marker posts, panels in the sharp bends and signs where the limit changes.

export type Row = {
  // Angle of the way out, positive to the right.
  turn: number;
  to: readonly string[];
  refs: readonly string[];
};
export type Sign = Pose & {
  edge: number;
} & (
    | { kind: "way"; rows: Row[]; exit: string; fast: boolean; gantry: boolean }
    | { kind: "limit"; limit: number }
    | { kind: "km"; km: number; ref: string }
    | { kind: "camera" }
  );
export type Rail = { from: number; to: number; side: 1 | -1; ends: number };
export type Panel = {
  d: number;
  side: 1 | -1;
  // Direction of the traffic that reads it, and that of the bend for it.
  way: 1 | -1;
  turn: 1 | -1;
};
export type Equipment = {
  rails: Rail[];
  // Whether the rail is a low wall of masonry.
  wall: boolean;
  posts: { d: number; side: 1 | -1 }[];
  panels: Panel[];
  // Warning before a sharp bend.
  warnings: Panel[];
};

const exits = data.exits as unknown as Record<
  string,
  [string, [number, string[], string[]][]]
>;
const cell = 160;
const keyOf = (x: number, z: number) =>
  Math.floor(x / cell) + "_" + Math.floor(z / cell);
// Main roads and their links. The rest are streets, tracks and driveways.
const open = (kind: number) => kind <= 5 || (kind >= 9 && kind <= 13);
// Metres that the ground must fall beside each kind of road.
const fall = (kind: number) => (kind < 2 ? 1.5 : kind < 4 ? 2 : 2.8);
// Distance from the edge of the roadway to the rail and to the posts.
export const setback = 0.52;
// Radians in 24 m of the bends that have panels.
const sharp = 0.8;
// Body of a car with some room at each side.
const usual = { length: 4.7, width: 2 };

export class Roadside {
  private signs = new Map<string, Sign[]>();
  private known = new Map<number, Equipment>();
  private stations = new Map<number, number>();
  // Signed edges that arrive at each point, in either direction.
  private arriving = new Map<number, number[]>();
  constructor(readonly net: Network) {
    for (let i = 1; i < net.edges.length / 3; i++) {
      const r = net.way(i);
      if (!open(r[3])) continue;
      for (const k of r[4] ? [i] : [i, -i]) {
        const v = net.to(k),
          list = this.arriving.get(v);
        if (list) list.push(k);
        else this.arriving.set(v, [k]);
      }
    }
    this.directions();
    for (const [x, z, km] of data.posts) {
      const p = { x: x / 10, z: z / 10 },
        near = net.nearest(p, 25);
      if (!near || near.d > 25 || net.way(near.edge)[3] > 5) continue;
      this.stand(near.edge, near.t * net.len(near.edge), 0.75, {
        kind: "km",
        km,
        ref: net.way(near.edge)[2].split(";")[0],
      });
    }
    for (const [x, z] of data.cameras) {
      const near = net.nearest({ x: x / 10, z: z / 10 }, 25);
      if (near && near.d <= 25)
        this.stand(near.edge, near.t * net.len(near.edge), 1.3, {
          kind: "camera",
        });
    }
  }
  within(cx: number, cz: number): readonly Sign[] {
    return this.signs.get(cx + "_" + cz) ?? [];
  }
  *all() {
    for (const list of this.signs.values()) yield* list;
  }
  private into(k: number) {
    return this.arriving.get(this.net.from(k)) ?? [];
  }
  // The place at a distance along a street, over the edges that follow.
  locate(i: number, d: number): [edge: number, d: number] {
    const { net } = this,
      way = net.way(i);
    for (let k = 0; k < 40; k++) {
      const l = net.len(i);
      if (d < 0) {
        const j = i - 1;
        if (j < 1 || net.way(j) !== way || net.to(j) !== net.from(i))
          return [i, 0];
        d += net.len(j);
        i = j;
      } else if (d > l) {
        const j = i + 1;
        if (
          j >= net.edges.length / 3 ||
          net.way(j) !== way ||
          net.from(j) !== net.to(i)
        )
          return [i, l];
        d -= l;
        i = j;
      } else break;
    }
    return [i, d];
  }
  // Metres from the first point of the street to the start of an edge.
  station(i: number) {
    const known = this.stations.get(i);
    if (known !== undefined) return known;
    const { net } = this,
      list = [];
    let j = i;
    while (
      j > 1 &&
      !this.stations.has(j) &&
      net.way(j - 1) === net.way(j) &&
      net.to(j - 1) === net.from(j)
    )
      list.push(j--);
    let sum = this.stations.get(j) ?? 0;
    this.stations.set(j, sum);
    for (const k of list.reverse()) {
      sum += net.len(k - 1);
      this.stations.set(k, sum);
    }
    return sum;
  }
  // Radians that the street turns to the right in 24 m.
  bend(i: number, d: number) {
    const { net } = this,
      [a] = this.locate(i, d - 12),
      [b] = this.locate(i, d + 12);
    return angle(net.segment(b).yaw - net.segment(a).yaw);
  }
  private at(i: number, d: number, q: number) {
    const { a, yaw } = this.net.segment(i),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    return { x: a.x + d * c - q * s, z: a.z + d * s + q * c };
  }
  // Whether another street, or the other half of this one, passes here.
  free(i: number, x: number, z: number, margin: number) {
    const { net } = this,
      way = net.way(i);
    for (const j of net.near(x, z, 14)) {
      if (j === i || (net.way(j) === way && Math.abs(j - i) < 4)) continue;
      const r = net.way(j),
        half = width(r) / 2;
      if (net.project({ x, z }, j).d > half + margin) continue;
      if (
        (r[8] || way[8]) &&
        Math.abs(net.roadHeight({ x, z }, j) - net.roadHeight({ x, z }, i)) > 2
      )
        continue;
      return false;
    }
    return true;
  }
  // Metres that the ground falls beside the road.
  private drop(i: number, d: number, side: number) {
    const { net } = this,
      [e, at] = this.locate(i, d),
      half = width(net.way(e)) / 2,
      p = this.at(e, at, 0),
      h = net.roadHeight(p, e);
    let low = h;
    for (const q of [3.4, 6]) {
      const { x, z } = this.at(e, at, side * (half + q));
      low = Math.min(low, net.height(x, z));
    }
    return h - low;
  }
  // Whether a barrier would touch a car that keeps to its lane, on this street
  // or on another at the same height.
  obstructs(i: number, at: Pose, length: number, thick: number) {
    const { net } = this,
      y = net.roadHeight(at, i),
      size = { length, width: thick };
    for (const j of net.near(at.x, at.z, 9)) {
      const r = net.way(j),
        l = net.len(j);
      if (r[3] > 13 || l < 0.5) continue;
      const { t, d } = net.project(at, j);
      if (d > width(r) / 2 + length / 2 + 1) continue;
      if (Math.abs(net.roadHeight(at, j) - y) > 1.8) continue;
      for (const k of r[4] ? [j] : [j, -j])
        for (const o of [-2.5, 0, 2.5]) {
          const s = clamp(t + o / l, 0, 1);
          if (
            hullContact(net.point(k, k > 0 ? s : 1 - s, true), usual, at, size)
          )
            return true;
        }
    }
    return false;
  }
  private railed(i: number, d: number, side: number, size: number) {
    const { net } = this,
      [e, at] = this.locate(i, d),
      r = net.way(e);
    // Bridges and motorways have their own barrier.
    if (r[8] || r[3] === 0 || net.levels?.spans.has(e)) return false;
    const { x, z } = this.at(e, at, side * (width(r) / 2 + setback));
    if (!this.free(e, x, z, 0.75)) return false;
    // The outer side of a sharp bend needs it sooner.
    const outer = -Math.sign(side) * this.bend(e, at) > 0.35 ? 0.7 : 1;
    if (
      ![-7, 0, 7].some((o) => this.drop(e, at + o, side) > fall(r[3]) * outer)
    )
      return false;
    return !this.obstructs(e, { x, z, yaw: net.segment(e).yaw }, size, 0.24);
  }
  equipment(i: number): Equipment {
    const known = this.known.get(i);
    if (known) return known;
    const res: Equipment = {
      rails: [],
      wall: false,
      posts: [],
      panels: [],
      warnings: [],
    };
    this.known.set(i, res);
    if (this.known.size > 6000)
      this.known.delete(this.known.keys().next().value!);
    const { net } = this,
      r = net.way(i),
      l = net.len(i);
    if (l < 0.8 || !open(r[3]) || r[9] || measured(net.point(i, 0.5)))
      return res;
    // Old mountain roads keep their masonry walls.
    res.wall = (r[3] === 4 || r[3] === 5) && r[0] % 5 < 2;
    const n = Math.max(1, Math.round(l / 4)),
      size = l / n;
    for (const side of [-1, 1] as const) {
      // Whether each piece has a rail, with those before and after the edge.
      const has = Array.from({ length: n + 2 }, (_, k) => {
        const d = (k - 0.5) * size;
        return !this.last(i, d) && this.railed(i, d, side, size);
      });
      for (let k = 0; k < n; k++)
        if (has[k + 1])
          res.rails.push({
            from: k * size,
            to: (k + 1) * size,
            side,
            ends: (has[k] ? 0 : 1) + (has[k + 2] ? 0 : 2),
          });
    }
    if (r[8] || r[3] > 3) return this.bends(i, res);
    const from = this.station(i),
      step = 50;
    for (let at = Math.ceil(from / step) * step; at < from + l; at += step)
      for (const side of [-1, 1] as const) {
        const d = at - from,
          { x, z } = this.at(i, d, side * (width(r) / 2 + setback));
        if (this.free(i, x, z, 0.9)) res.posts.push({ d, side });
      }
    return this.bends(i, res);
  }
  // The street ends before that distance.
  private last(i: number, d: number) {
    const l = this.net.len(i);
    return d < 0
      ? this.locate(i, -0.01)[0] === i
      : d > l && this.locate(i, l + 0.01)[0] === i;
  }
  private bends(i: number, res: Equipment) {
    const { net } = this,
      r = net.way(i),
      l = net.len(i),
      from = this.station(i);
    if (r[8] || r[3] > 4 || r[3] < 1 || (r[7] && r[7] < 40)) return res;
    const step = 10;
    for (let at = Math.ceil(from / step) * step; at < from + l; at += step) {
      const d = at - from,
        turn = this.bend(i, d);
      if (Math.abs(turn) > sharp) {
        // On the outer side, one for each direction in turns.
        const side = turn > 0 ? -1 : 1,
          way = r[4] || (at / step) % 2 === 0 ? 1 : -1,
          { x, z } = this.at(i, d, side * (width(r) / 2 + setback + 0.75));
        if (this.free(i, x, z, 1.1))
          res.panels.push({ d, side, way, turn: turn * way > 0 ? 1 : -1 });
        continue;
      }
      if (r[3] > 3) continue;
      for (const way of r[4] ? ([1] as const) : ([1, -1] as const)) {
        const ahead = this.bend(i, d + way * 75);
        if (Math.abs(ahead) <= sharp) continue;
        // Only before the first one.
        let first = true;
        for (let s = -60; s < 70 && first; s += 10)
          first = Math.abs(this.bend(i, d + way * s)) <= sharp;
        if (!first) continue;
        const { x, z } = this.at(i, d, way * (width(r) / 2 + setback + 0.6));
        if (this.free(i, x, z, 0.9))
          res.warnings.push({
            d,
            side: way,
            way,
            turn: ahead * way > 0 ? 1 : -1,
          });
      }
    }
    return res;
  }
  // Signs where the limit changes, for both directions of an edge.
  limits(i: number): (Pose & { limit: number })[] {
    const { net } = this,
      r = net.way(i),
      res: (Pose & { limit: number })[] = [];
    if (!r[7] || !open(r[3]) || r[8] || r[9]) return res;
    for (const k of r[4] ? [i] : [i, -i]) {
      const { yaw } = net.segment(k);
      let best = 0.7,
        before = 0;
      for (const j of this.into(k)) {
        const turn = Math.abs(angle(net.segment(j).yaw - yaw));
        if (turn < best && net.way(j) !== r) {
          best = turn;
          before = net.way(j)[7] || -1;
        }
      }
      if (before <= 0 || before === r[7]) continue;
      // Not between two short pieces of the same junction.
      let long = 0,
        e = k;
      for (let n = 0; n < 12 && long < 60; n++) {
        long += net.len(e);
        const next = net.choices(e).find((j) => net.way(j)[7] === r[7]);
        if (!next) break;
        e = next;
      }
      if (long < 60) continue;
      const place = this.beside(k, Math.min(4, net.len(k) / 2), 0.7);
      if (place && !measured(place)) res.push({ ...place, limit: r[7] });
    }
    return res;
  }
  // A place on the right of the road for the traffic of a signed edge.
  private beside(k: number, d: number, extra: number): Pose | undefined {
    const { net } = this,
      i = Math.abs(k),
      { yaw } = net.segment(k),
      half = width(net.way(i)) / 2,
      { x, z } = this.at(
        i,
        k > 0 ? d : net.len(i) - d,
        Math.sign(k) * (half + extra),
      );
    return this.free(i, x, z, 0.5) ? { x, z, yaw } : undefined;
  }
  private stand(
    k: number,
    d: number,
    extra: number,
    sign:
      | { kind: "km"; km: number; ref: string }
      | { kind: "camera" }
      | Omit<Extract<Sign, { kind: "way" }>, keyof Pose | "edge">,
  ) {
    const place = this.beside(k, d, extra);
    if (!place) return false;
    const full = { ...place, ...sign, edge: Math.abs(k) } as Sign,
      key = keyOf(place.x, place.z),
      list = this.signs.get(key);
    if (list) list.push(full);
    else this.signs.set(key, [full]);
    return true;
  }
  // One sign before each junction, with a row for each way out that has a
  // known destination.
  private directions() {
    const { net } = this,
      groups = new Map<number, (Row & { exit: string; link: boolean })[]>();
    for (let i = 1; i < net.edges.length / 3; i++) {
      const r = net.way(i),
        known = exits[r[0]];
      if (!known) continue;
      for (const [way, to, refs] of known[1]) {
        const k = i * way,
          j = i - way;
        if (
          j > 0 &&
          j < net.edges.length / 3 &&
          net.way(j) === r &&
          net.to(j * way) === net.from(k)
        )
          continue;
        if (r[4] && way < 0) continue;
        for (const a of this.into(k)) {
          if (net.way(a) === r) continue;
          const ways = net.choices(a);
          if (ways.length < 2 || !ways.includes(k)) continue;
          const list = groups.get(a) ?? [],
            turn = angle(net.segment(this.ahead(k)).yaw - net.segment(a).yaw);
          // The way back is not announced.
          if (Math.abs(turn) > 2.3) continue;
          list.push({
            turn,
            to,
            refs,
            exit: known[0] || this.number(net.node(net.from(k))),
            link: r[3] >= 9 && r[3] <= 13,
          });
          groups.set(a, list);
        }
      }
    }
    for (const [a, list] of groups) {
      const r = net.way(a),
        fast = r[3] <= 1 || r[3] === 9;
      if (measured(net.node(net.to(a)))) continue;
      const rows = list
        .sort((p, q) => p.turn - q.turn)
        .slice(0, 4)
        .map(({ turn, to, refs, link }) => ({
          // The way out of a motorway starts almost straight.
          turn: !link
            ? turn
            : turn < -0.12
              ? Math.min(turn, -0.5)
              : Math.max(turn, 0.5),
          to: to.map(tidy),
          refs,
        }));
      const exit = list.find((o) => o.exit && o.link)?.exit ?? "";
      for (const back of fast ? [70, 45, 25, 100, 12] : [16, 24, 9, 34, 4]) {
        const place = this.behind(a, back);
        if (!place) continue;
        const [k, d] = place;
        if (net.way(k)[8] < 0) continue;
        const lanes = net.way(k)[5] || 2;
        if (
          this.stand(k, d, fast ? 1.5 : 1.05, {
            kind: "way",
            rows,
            exit,
            fast,
            gantry: r[3] <= 1 && lanes >= 3,
          })
        )
          break;
      }
    }
  }
  // An edge some metres after the junction, where the way out has turned.
  private ahead(k: number) {
    const { net } = this;
    let sum = net.len(k);
    for (let n = 0; n < 8 && sum < 14; n++) {
      const next = net.choices(k).find((j) => net.way(j) === net.way(k));
      if (!next) break;
      k = next;
      sum += net.len(k);
    }
    return k;
  }
  // The place some metres before the end of a signed edge, along the street
  // that leads straight to it.
  private behind(k: number, metres: number): [number, number] | undefined {
    const { net } = this;
    for (let n = 0; n < 24; n++) {
      const l = net.len(k);
      if (metres <= l) return [k, l - metres];
      metres -= l;
      const { yaw } = net.segment(k);
      let best = 0.5,
        next = 0;
      for (const j of this.into(k)) {
        const turn = Math.abs(angle(net.segment(j).yaw - yaw));
        if (turn < best && net.way(j)[3] === net.way(k)[3]) {
          best = turn;
          next = j;
        }
      }
      if (!next) return;
      k = next;
    }
    return;
  }
  private number({ x, z }: { x: number; z: number }) {
    for (const [a, b, n] of data.numbers as [number, number, string][])
      if (Math.hypot(a / 10 - x, b / 10 - z) < 20) return n;
    return "";
  }
}

// The names of the map come in capitals or in lower case at times.
function tidy(name: string) {
  if (name !== name.toUpperCase() && name !== name.toLowerCase()) return name;
  return name
    .toLowerCase()
    .replace(
      /(^|[\s(/-])(\p{L})/gu,
      (_, a: string, b: string) => a + b.toUpperCase(),
    )
    .replace(/ (De|Del|La|Las|El|Los|Y) (?=\S)/g, (s) => s.toLowerCase());
}
