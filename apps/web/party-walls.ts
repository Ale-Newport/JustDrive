import type { Stretch } from "./house.ts";

// The source grid is in decimetres. Keep all geometry on the recorded
// outline, even where an intermediate survey vertex was rounded off a line.
type City = Record<string, number[][]>;
type Run = { from: number; to: number };
type Side = {
  raw: number[];
  side: number;
  x: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  winding: number;
};
export class PartySides extends Set<number> {
  readonly partial = new Map<number, Run[]>();
}
type Shared = Map<number[], PartySides>;
const byCity = new WeakMap<City, Map<number, Shared>>();
const byTile = new WeakMap<number[][], City>();
const byRing = new WeakMap<number[], Side[]>();
function sides(raw: number[]) {
  const saved = byRing.get(raw);
  if (saved) return saved;
  const list: Side[] = [];
  let area = 0;
  for (let i = 1; i < raw.length; i += 2) {
    const j = i + 2 < raw.length ? i + 2 : 1;
    const x = raw[i],
      z = raw[i + 1],
      dx = raw[j] - x,
      dz = raw[j + 1] - z;
    area += x * dz - z * dx;
    const length = Math.hypot(dx, dz);
    if (length)
      list.push({
        raw,
        side: (i - 1) / 2,
        x,
        z,
        dx: dx / length,
        dz: dz / length,
        length,
        winding: 0,
      });
  }
  if (!area) list.length = 0;
  for (const s of list) s.winding = Math.sign(area);
  byRing.set(raw, list);
  return list;
}
function index(tile: number[][]) {
  const found = byTile.get(tile);
  if (found) return found;
  const city: City = {};
  for (const raw of tile) {
    const sector = Math.floor(raw[1] / 1600) * 512 + Math.floor(raw[2] / 1600);
    (city[sector] ??= []).push(raw);
  }
  byTile.set(tile, city);
  return city;
}

// Return intervals in the original direction. An adjacent building has
// its interior on the other side. Require the entire overlap to lie
// within 6 cm, so an alley, crossing edge or corner never seals a window.
function overlap(a: Side, b: Side): Run | undefined {
  const dot = a.dx * b.dx + a.dz * b.dz;
  if (dot * a.winding * b.winding > -0.9997 || a.raw === b.raw) return;
  const x = b.x - a.x,
    z = b.z - a.z;
  const start = x * a.dx + z * a.dz,
    end = start + dot * b.length;
  const from = Math.max(0, Math.min(start, end)),
    to = Math.min(a.length, Math.max(start, end));
  if (to - from < 0.001) return;
  const offset = a.dx * z - a.dz * x,
    slope = (a.dx * b.dz - a.dz * b.dx) / dot;
  const error = Math.max(
    Math.abs(offset + (from - start) * slope),
    Math.abs(offset + (to - start) * slope),
  );
  if (error > 0.6 || (to - from < 5 && error > 1e-6)) return;
  return { from: from / 10, to: to / 10 };
}

export function partyWalls(
  city: City,
  sector: number,
  tiles: readonly number[][][] = [],
) {
  let cache = byCity.get(city);
  if (!cache) byCity.set(city, (cache = new Map()));
  if (!tiles.length && cache.has(sector)) return cache.get(sector)!;
  const sources = [city, ...tiles.map(index)];
  const result: Shared = new Map();
  if (!tiles.length) cache.set(sector, result);
  if (!sources.some((c) => c[sector]?.length)) return result;

  // Index only the local sides. Neighbours are read but never modified.
  const buckets = new Map<number, Side[]>();
  const visit = (a: Side, add: boolean) => {
    const x = a.x + a.dx * a.length,
      z = a.z + a.dz * a.length;
    const right = Math.floor((Math.max(x, a.x) + 1) / 120),
      bottom = Math.floor((Math.max(z, a.z) + 1) / 120);
    const left = Math.floor((Math.min(x, a.x) - 1) / 120),
      top = Math.floor((Math.min(z, a.z) - 1) / 120);
    for (let i = left; i <= right; i++)
      for (let j = top; j <= bottom; j++) {
        const k = i * 65536 + j;
        if (add) {
          const list = buckets.get(k) ?? [];
          list.push(a);
          buckets.set(k, list);
        } else {
          const list = buckets.get(k);
          if (!list) continue;
          for (const target of list) {
            const hit = overlap(target, a);
            if (!hit) continue;
            let shared = result.get(target.raw);
            if (!shared) result.set(target.raw, (shared = new PartySides()));
            const runs = shared.partial.get(target.side) ?? [];
            runs.push(hit);
            shared.partial.set(target.side, runs);
          }
        }
      }
  };
  for (const source of sources)
    for (const raw of source[sector] ?? [])
      for (const s of sides(raw)) visit(s, true);
  for (const source of sources)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const raw of source[sector + i * 512 + j] ?? [])
          for (const s of sides(raw)) visit(s, false);
  for (const [raw, shared] of result)
    for (const [id, runs] of shared.partial) {
      runs.sort((a, b) => a.from - b.from);
      const union: Run[] = [];
      for (const run of runs) {
        const last = union.at(-1);
        if (last && run.from <= last.to + 0.001)
          last.to = Math.max(last.to, run.to);
        else union.push(run);
      }
      const length = sides(raw).find((s) => s.side === id)!.length / 10;
      if (
        union.length === 1 &&
        union[0].from < 0.001 &&
        union[0].to > length - 0.001
      ) {
        shared.add(id);
        shared.partial.delete(id);
      } else shared.partial.set(id, union);
    }
  return result;
}

export type WallPart = Stretch & { solid?: boolean };
export function divideWall(stretch: Stretch, runs: readonly Run[]): WallPart[] {
  const parts: WallPart[] = [];
  let from = stretch.from;
  const add = (to: number, solid: boolean) => {
    if (to > from + 0.0001) parts.push({ ...stretch, from, to, solid });
    from = to;
  };
  for (const r of runs) {
    if (r.to <= from) continue;
    if (r.from >= stretch.to) break;
    if (r.from > from) add(r.from, false);
    add(Math.min(r.to, stretch.to), true);
  }
  if (from < stretch.to) add(stretch.to, false);
  return parts;
}
