import couples from "./couples.json";
import data from "./paint.json";
import { begin, finish, tails, type Mends } from "./mends.ts";
import { forkLetters } from "./stop-letters.ts";
import { width, type Control, type Network, type Way } from "./network.ts";

// Road markings read on the PNOA orthophotos (CC BY 4.0 scne.es) by
// tools under geo/paint. The map knows where most crossings and STOP lines
// are, with an error of some metres. Their nodes move along the street to the
// place seen in the photograph, so traffic, walkers and paint agree. What the
// map lacks gets a node of its own in the middle of an existing edge.
type Insert = [edge: number, x: number, z: number, kind: number, dir: number];
export type Paint = {
  // Edges and nodes of the map these data belong to.
  total: number;
  // Triples with a node and its place in decimetres.
  moved: number[];
  inserts: number[][];
  // Row of the way and measured width in decimetres.
  widths: number[];
  // Row of the way, its centre line and its edge lines: 1 none, 2 broken and
  // 3 continuous.
  axes: number[];
  // Node and kind of the signs that the map confuses.
  signs: number[];
  // Nodes in the middle of a junction whose traffic light the map means for
  // every street that arrives. Each street has its own among the inserts.
  cleared: number[];
  // Crossing: node, heading in degrees of these measures, depth, first and
  // last side, skew in hundredths and the distance of the stop bars before it
  // in each direction, in decimetres.
  zebras: number[][];
  // Signed edge that ends at a line: distance of the line before the node,
  // symbol, its distance before the line, skew in hundredths and sides.
  lines: number[][];
};
export type Zebra = {
  yaw: number;
  depth: number;
  from: number;
  to: number;
  skew: number;
  bars: [number, number];
};
export type Line = {
  before: number;
  symbol: number;
  back: number;
  skew: number;
  from: number;
  to: number;
};
// Los Almendros, La Lechucilla and Avenida 8 de Marzo.
const joined: [node: number, into: number][] = [
  [33207, 33208],
  [176900, 77586],
  [196250, 84374],
];
const kinds = ["crossing", "stop", "give_way", "traffic_signals"];
export const seen = data as Paint;

// Applied once while the network is built. Existing edges keep their number:
// the new half of a divided edge goes to the end of the list.
export function survey(
  net: Network,
  pos: Int32Array,
  edges: Uint32Array,
  paint = seen,
  mends?: Mends,
): [Int32Array, Uint32Array] {
  if (edges.length / 3 !== paint.total) return [pos, edges];
  edges = edges.slice();
  const copies = begin(net, edges);
  const list = paint.inserts as Insert[],
    nodes = pos.length / 2,
    p = new Int32Array(pos.length + 2 * list.length),
    e = new Uint32Array(edges.length + 3 * list.length);
  p.set(pos);
  e.set(edges);
  for (let k = 0; k < paint.moved.length; k += 3) {
    const n = paint.moved[k];
    net.shifted.set(`${pos[2 * n]},${pos[2 * n + 1]}`, n);
    p.set(paint.moved.slice(k + 1, k + 3), 2 * n);
  }
  // Ends of streets that the map draws on top of another without joining them.
  const welds = new Map(joined);
  for (let k = 0; k < edges.length; k++)
    if (k % 3 < 2) e[k] = welds.get(e[k]) ?? e[k];
  for (const [k, [edge, x, z, kind, dir]] of list.entries()) {
    const n = nodes + k,
      at = 3 * (edge - 1);
    p.set([x, z], 2 * n);
    e.set([n, e[at + 1], e[at + 2]], edges.length + 3 * k);
    e[at + 1] = n;
    const way = dir ? (dir > 0 ? "forward" : "backward") : "";
    const control: Control = [n, -1 - k, kinds[kind], "", way, "", ""];
    net.controls.set(n, control);
  }
  for (const n of paint.cleared) net.controls.delete(n);
  // The map keeps its own list, so a second network starts from it again.
  const signs = new Map<number, string>();
  for (let k = 0; k < paint.signs.length; k += 2)
    signs.set(paint.signs[k], kinds[paint.signs[k + 1]]);
  for (const [n, kind] of signs) {
    const c = net.controls.get(n);
    if (c) net.controls.set(n, [c[0], c[1], kind, c[3], c[4], c[5], c[6]]);
  }
  for (let k = 0; k < paint.widths.length; k += 2) {
    const row = net.data.roads[paint.widths[k]];
    if (!row[6]) row[6] = paint.widths[k + 1];
    // Wide enough for two cars, whatever the map says.
    if (!row[4] && row[5] === 1 && row[6] >= 48) row[5] = 2;
  }
  // Both sides of a divided street fit between their axes, by
  // tools/couples.mjs.
  for (let k = 0; k < couples.widths.length; k += 2) {
    const row = net.data.roads[couples.widths[k]];
    net.wide.set(couples.widths[k], row[6]);
    row[6] = couples.widths[k + 1];
  }
  for (let k = 0; k < paint.axes.length; k += 3)
    net.data.roads[paint.axes[k]][12].lines =
      `${paint.axes[k + 1]}${paint.axes[k + 2]}`;
  return finish(net, p, e, copies, mends);
}

const cache = new WeakMap<Paint, [Map<number, Zebra>, Map<number, Line>]>();
function index(paint: Paint) {
  let maps = cache.get(paint);
  if (!maps) {
    const far = tails(paint.total + paint.inserts.length);
    maps = [
      new Map(
        paint.zebras.map(([n, yaw, depth, from, to, skew, a, b]) => [
          n,
          {
            yaw: (yaw * Math.PI) / 180,
            depth: depth / 10,
            from: from / 10,
            to: to / 10,
            skew: skew / 100,
            bars: [a / 10, b / 10],
          },
        ]),
      ),
      new Map(
        paint.lines.map(([i, before, symbol, back, skew, from, to]) => [
          far.get(i) ?? i,
          {
            before: before / 10,
            symbol,
            back: back / 10,
            skew: skew / 100,
            from: from / 10,
            to: to / 10,
          },
        ]),
      ),
    ];
    cache.set(paint, maps);
  }
  return maps;
}
// Shape of a crossing in the axes of a street with this heading.
export function zebraAt(node: number, yaw: number): Zebra | undefined {
  const z = index(seen)[0].get(node);
  if (!z || Math.cos(z.yaw - yaw) >= 0) return z;
  return { ...z, from: -z.to, to: -z.from, bars: [z.bars[1], z.bars[0]] };
}
export const lineAt = (signed: number) => index(seen)[1].get(signed);

// Line in the middle of a street and at its edges. Where the photographs do
// not settle it, what is usual on that kind of street.
export function longLines(
  r: Way,
  urban: boolean,
): [centre: number, edge: number] {
  const [centre, edge] = r[12].lines ?? "00",
    main = r[3] < 5 || r[3] > 8;
  return [
    Number(centre) || (main ? 2 : 1),
    // Out of town the main roads always have it. Where the map draws them
    // aside, the photograph was read in the wrong place.
    (Number(edge) || 1) > 1
      ? Number(edge)
      : main && !urban && (!Number(edge) || r[3] < 4 || r[3] > 8)
        ? 3
        : 1,
  ];
}

export type Quad = [number, number][];
// Shapes on the road: metres before the line and metres to the right of the
// middle of the lane, as the driver who arrives sees them.
const tall = 1.6,
  letter = 0.42,
  gap = 0.15,
  stroke = 0.12;
export function stopWord(): Quad[] {
  const res: Quad[] = [],
    total = 4 * letter + 3 * gap;
  for (const [n, word] of forkLetters.entries()) {
    const left = n * (letter + gap) - total / 2;
    const at = (c: string): [number, number] => [
      (Number(c[1]) / 4) * tall - tall / 2,
      left + (Number(c[0]) / 2) * letter,
    ];
    const points = word.split(" ").map(at);
    for (let k = 1; k < points.length; k++) {
      const [a, b] = [points[k - 1], points[k]];
      if (a[1] === b[1]) {
        const [lo, hi] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
        res.push([
          [lo - 0.1, a[1] - stroke / 2],
          [hi + 0.1, a[1] - stroke / 2],
          [hi + 0.1, a[1] + stroke / 2],
          [lo - 0.1, a[1] + stroke / 2],
        ]);
      } else
        res.push([
          [a[0] - 0.1, a[1]],
          [a[0] + 0.1, a[1]],
          [b[0] + 0.1, b[1]],
          [b[0] - 0.1, b[1]],
        ]);
    }
  }
  return res;
}
// Hollow triangle that points at the driver.
export function yieldTriangle(long = 3.2, wide = 1.3): Quad[] {
  const apex: [number, number] = [long / 2, 0],
    l: [number, number] = [-long / 2, -wide / 2],
    r: [number, number] = [-long / 2, wide / 2],
    inner = (p: [number, number]): [number, number] => {
      const c = -long / 6;
      return [c + (p[0] - c) * 0.62, p[1] * 0.62];
    };
  return [
    [apex, l, inner(l), inner(apex)],
    [l, r, inner(r), inner(l)],
    [r, apex, inner(apex), inner(r)],
  ];
}

// Long lines never run over the carriageway of another street. The edge line
// of the more important road goes on, broken, across the mouth of the lesser.
export const shown = 0,
  broken = 1,
  hidden = 2;
const order = (r: Way) =>
  r[9] ? -1 : r[3] < 9 ? r[3] : r[3] < 14 ? r[3] - 8.5 : r[3];
export function lineOver(net: Network, i: number) {
  const r = net.way(i),
    l = net.len(i),
    { a, yaw } = net.segment(i),
    [cos, sin] = [Math.cos(yaw), Math.sin(yaw)],
    own = new Set([i]);
  // The same street before and after this edge, also where it bends.
  for (const start of [i, -i]) {
    let at = start,
      left = 16;
    while (left > 0) {
      const { yaw: from } = net.segment(at);
      let next = 0,
        best = 0.6;
      for (const j of net.levels?.around(net.to(at)) ?? []) {
        if (own.has(Math.abs(j))) continue;
        const turn = Math.cos(net.segment(j).yaw - from);
        if (turn > best) {
          best = turn;
          next = j;
        }
      }
      if (!next) break;
      own.add(Math.abs(next));
      left -= net.len(next);
      at = next;
    }
  }
  const others = [
    ...net.near(a.x + (cos * l) / 2, a.z + (sin * l) / 2, l / 2 + 12),
  ].filter((j) => {
    const o = net.way(j);
    if (own.has(j) || o[3] === 8 || o[3] > 13 || net.len(j) < 0.1) return false;
    // The two halves of a divided street keep the line between them.
    return !(r[4] && o[4] && Math.cos(net.segment(j).yaw - yaw) < -0.9);
  });
  if (!others.length) return undefined;
  const mine = order(r);
  return (s: number, q: number, edge: boolean) => {
    const p = { x: a.x + cos * s - sin * q, z: a.z + sin * s + cos * q };
    let state = shown;
    for (const j of others) {
      const o = net.segment(j),
        dx = o.b.x - o.a.x,
        dz = o.b.z - o.a.z,
        n = net.len(j),
        t = ((p.x - o.a.x) * dx + (p.z - o.a.z) * dz) / n ** 2;
      if (t < 0 || t > 1) continue;
      const off = Math.abs((p.x - o.a.x) * dz - (p.z - o.a.z) * dx) / n;
      if (off > width(net.way(j)) / 2 - 0.3) continue;
      const theirs = order(net.way(j)),
        now = theirs > mine ? (!edge ? shown : r[9] ? hidden : broken) : hidden;
      if (
        now > state &&
        Math.abs(net.roadHeight(p, j) - net.roadHeight(p, i)) < 1.2
      )
        state = now;
    }
    return state;
  };
}
