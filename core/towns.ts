import { strFromU8 } from "fflate";
import { type Point, read } from "./network.ts";
import type { Palmas } from "./palmas.ts";

type Index = { files: Record<string, string> };
export type TownPiece = {
  additions: Record<string, number[][]>;
  heights: Record<string, number>;
  // Buildings of the map that stood on a street, by their first corners, and
  // what is left of each one.
  cut?: Record<string, number[][]>;
};
const reach = 620;

// Cadastral buildings outside Las Palmas, in pieces of one kilometre. Once
// read they belong to the same layer as those of the city.
export class Towns {
  private done = new Set<string>();
  private pending = new Map<string, Promise<void>>();
  private cut = new Map<string, number[][]>();
  constructor(
    readonly index: Index,
    private city: Palmas["city"],
  ) {}
  has(key: string) {
    return !!this.index.files[key + ".bin"];
  }
  install(key: string, piece: TownPiece) {
    if (this.done.has(key)) return;
    this.done.add(key);
    for (const [sector, rows] of Object.entries(piece.additions))
      (this.city.additions[sector] ??= []).push(...rows);
    Object.assign(this.city.heights, piece.heights);
    for (const [corners, rows] of Object.entries(piece.cut ?? {}))
      this.cut.set(corners, rows);
  }
  // The buildings of the map without what they had on the carriageway.
  trim(rows: number[][]) {
    if (!this.cut.size) return rows;
    return rows.flatMap((row) => {
      const corners = row.slice(1, 5).join(","),
        rest = this.cut.get(corners);
      if (!rest) return [row];
      const h = row[0] || this.city.heights[corners] || 0;
      return rest.map((part) => (part[0] || !h ? part : [h, ...part.slice(1)]));
    });
  }
  async load(key: string) {
    if (this.done.has(key) || !this.has(key)) return;
    let task = this.pending.get(key);
    if (!task) {
      task = read(key + ".bin", this.index, "towns/")
        .then((data) => this.install(key, JSON.parse(strFromU8(data))))
        .finally(() => this.pending.delete(key));
      this.pending.set(key, task);
    }
    return task;
  }
  // Everything that a sector around this place can show or lean on.
  async prepare(p: Point) {
    const jobs: Promise<void>[] = [];
    for (
      let x = Math.floor((p.x - reach) / 1000);
      x <= (p.x + reach) / 1000;
      x++
    )
      for (
        let z = Math.floor((p.z - reach) / 1000);
        z <= (p.z + reach) / 1000;
        z++
      )
        jobs.push(this.load(x + "_" + z));
    await Promise.all(jobs);
  }
}
