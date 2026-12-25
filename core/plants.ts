import {
  clamp,
  fetchWorld,
  read,
  rng,
  width,
  type Network,
  type Point,
} from "./network.ts";

// Wild plants of the island. The official orthophoto says how much of every
// 20 m square is under trees, lawn or bushes; geo/aerial.py wrote it down.
// The species follow the altitude and the side of the island. The place and
// the size of each plant are an estimate, but always the same one.
export const kinds = [
  "pine",
  "palm",
  "broadleaf",
  "cardon",
  "tabaiba",
  "broom",
  "agave",
  "grass",
] as const;
export type Kind = (typeof kinds)[number];
export const isTree = (kind: number) => kind < 3;
export type Plant = {
  kind: number;
  x: number;
  y: number;
  z: number;
  // Height in metres, a turn, and how light its colour is.
  size: number;
  yaw: number;
  tone: number;
};
const square = 20,
  side = 2560,
  count = side / square;
// Plants are laid in patches of this many metres.
export const patch = 80;
type Index = { files: Record<string, string> };
let index: Promise<Index> | undefined;
export const aerialIndex = () =>
  (index ??= fetchWorld("aerial/manifest.json").then((data) =>
    JSON.parse(new TextDecoder().decode(data)),
  ));

export class Cover {
  private tiles = new Map<string, Uint8Array | null>();
  install(key: string, data: Uint8Array | null) {
    this.tiles.set(key, data);
  }
  async load(i: number, j: number) {
    const key = i + "_" + j;
    if (this.tiles.has(key)) return;
    const index = await aerialIndex();
    this.install(
      key,
      index.files[key + ".bin"]
        ? await read(key + ".bin", index, "aerial/")
        : null,
    );
  }
  async prepare(p: Point, reach: number) {
    const jobs: Promise<void>[] = [];
    for (
      let i = Math.floor((p.x - reach) / side);
      i <= (p.x + reach) / side;
      i++
    )
      for (
        let j = Math.floor((p.z - reach) / side);
        j <= (p.z + reach) / side;
        j++
      )
        jobs.push(this.load(i, j));
    await Promise.all(jobs);
  }
  has(x: number, z: number) {
    return this.tiles.has(Math.floor(x / side) + "_" + Math.floor(z / side));
  }
  at(x: number, z: number) {
    const i = Math.floor(x / side),
      j = Math.floor(z / side),
      data = this.tiles.get(i + "_" + j);
    if (!data) return { trees: 0, lawn: 0, bushes: 0 };
    const v =
      data[
        Math.floor((z - j * side) / square) * count +
          Math.floor((x - i * side) / square)
      ];
    return {
      trees: (v >> 4) / 15,
      lawn: ((v >> 2) & 3) / 3,
      bushes: (v & 3) / 3,
    };
  }
}

// From 1 on the side of the trade winds to 0 on the dry one.
export const humidity = (x: number, z: number, h: number) =>
  clamp((25500 - z) / 6000, 0, 1) *
  clamp((x - 15500) / 5000, 0, 1) *
  clamp(1.25 - Math.max(0, x - 42000) / 9000, 0.25, 1) *
  clamp((h + 60) / 300, 0.2, 1);

function treeKind(wet: number, h: number, u: number) {
  const pine = clamp((h - 620 - 420 * wet) / 320, 0, 1) * (0.93 - 0.25 * wet),
    palm = (1 - pine) * (h < 850 ? 0.62 - 0.45 * wet : 0.05);
  return u < pine ? 0 : u < pine + palm ? 1 : 2;
}
function bushKind(wet: number, h: number, steep: number, u: number) {
  const cardon = h < 750 ? 0.17 * clamp(steep / 0.45, 0.15, 1) * (1 - wet) : 0,
    agave = h > 120 && h < 1200 ? 0.05 : 0.012,
    spurge =
      (1 - cardon - agave) * clamp((1150 - h) / 350, 0, 1) * (1 - 0.75 * wet);
  return u < cardon
    ? 3
    : u < cardon + agave
      ? 6
      : u < cardon + agave + spurge
        ? 4
        : 5;
}
const sizes: readonly (readonly [number, number])[] = [
  [8.5, 19],
  [5.5, 12],
  [4, 9],
  [1, 2.6],
  [0.55, 1.5],
  [0.8, 2.1],
  [0.8, 1.6],
  [0.14, 0.42],
];

// Metres that a plant keeps from the edge of a carriageway.
const clearing = [3.4, 1.5, 0.75];
// Whether a street, its pavement or a building takes this place.
export function taken(
  net: Network,
  x: number,
  z: number,
  room: 0 | 1 | 2,
  roads: Iterable<number>,
  built: (x: number, z: number, margin: number) => boolean,
) {
  for (const i of roads) {
    const r = net.way(i);
    // Over a bored tunnel the hill keeps its plants.
    if (r[8] < 0 && !net.levels?.touches(x, z)) continue;
    const town = r[3] === 6 || r[3] === 7,
      far =
        width(r) / 2 +
        clearing[room] +
        // Pavement and parked cars.
        (town && !room ? 2.4 : 0);
    if (net.project({ x, z }, i).d < far) return true;
  }
  return built(x, z, [2.6, 0.9, 0.35][room]);
}

const seed = (i: number, j: number, k: number) => {
  let s =
    Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791);
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
  return (s ^ (s >>> 16)) >>> 0;
};
export type Layer = "trees" | "bushes" | "grass";
// Plants of one patch. Low ones are asked for only near the car.
export function plantsIn(
  net: Network,
  cover: Cover,
  cx: number,
  cz: number,
  layer: Layer,
  built: (x: number, z: number, margin: number) => boolean = () => false,
) {
  const res: Plant[] = [],
    room = layer === "trees" ? 0 : layer === "bushes" ? 1 : 2,
    x0 = cx * patch,
    z0 = cz * patch;
  // The surveyed streets of Siete Palmas have their own gardens.
  if (x0 + patch > 44000 && x0 < 47200 && z0 + patch > 9600 && z0 < 12800)
    return res;
  const roads = [...net.near(x0 + patch / 2, z0 + patch / 2, patch / 2 + 25)];
  for (let i = 0; i < patch / square; i++)
    for (let j = 0; j < patch / square; j++) {
      const x1 = x0 + i * square,
        z1 = z0 + j * square,
        { trees, lawn, bushes } = cover.at(x1 + 1, z1 + 1);
      if (!cover.has(x1 + 1, z1 + 1)) continue;
      const ground = net.groundHeight(x1 + 10, z1 + 10);
      if (ground < 1.5) continue;
      const wet = humidity(x1, z1, ground),
        steep =
          Math.hypot(
            net.groundHeight(x1 + 20, z1 + 10) - net.groundHeight(x1, z1 + 10),
            net.groundHeight(x1 + 10, z1 + 20) - net.groundHeight(x1 + 10, z1),
          ) / 20;
      const rand = rng(seed(x1, z1, room));
      let n: number;
      if (room === 0)
        // Pines stand close together. In the north the dark green is also
        // that of the brambles between the trees.
        n = trees < 0.14 ? 0 : trees * (ground > 850 ? 3.6 : 2.9 - 1.1 * wet);
      else if (room === 1)
        n =
          (2.2 + 5.5 * bushes + 7 * trees) *
          (1 - 0.85 * lawn) *
          (ground < 160 && z1 > 38000 ? 0.45 : 1);
      else n = 210 * (0.22 + 0.78 * Math.max(wet, trees, lawn));
      const total = Math.floor(n + rand());
      for (let k = 0; k < total; k++) {
        const x = x1 + square * rand(),
          z = z1 + square * rand(),
          u = rand(),
          v = rand(),
          yaw = 6.2832 * rand(),
          tone = rand();
        if (steep > (room ? 1.6 : 1.05)) continue;
        if (taken(net, x, z, room as 0 | 1 | 2, roads, built)) continue;
        const kind =
            room === 0
              ? treeKind(wet, ground, u)
              : room === 1
                ? bushKind(wet, ground, steep, u)
                : 7,
          [low, high] = sizes[kind];
        res.push({
          kind,
          x,
          y: net.height(x, z),
          z,
          size: low + (high - low) * v * (0.55 + 0.45 * v),
          yaw,
          tone,
        });
      }
    }
  return res;
}
