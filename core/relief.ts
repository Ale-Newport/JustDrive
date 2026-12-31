import { type Point, read } from "./network.ts";
import quays from "./quays.json";

type Index = { version: string; files: Record<string, string> };
const size = 1001;
const cellX = (x: number) => Math.floor((x - 8002.5) / 5000);
const cellZ = (z: number) => Math.floor((z - 2.5) / 5000);

export class Relief {
  private generation = 0;
  // Changes when there is new ground.
  revision = 0;
  private tiles = new Map<string, Int16Array>();
  // Successive tyre, shadow and terrain samples usually hit the same tile.
  private lastX = NaN;
  private lastZ = NaN;
  private lastTile?: Int16Array;
  private pending = new Map<string, Promise<void>>();
  constructor(readonly index: Index) {
    if (index.version !== "gc-mdt-1")
      throw Error("Versión de terreno incompatible");
  }
  install(key: string, bytes: Uint8Array) {
    if (bytes.byteLength !== size * size * 2)
      throw Error("Sector de relieve incompleto");
    const values = new Int16Array(bytes.buffer, bytes.byteOffset, size * size);
    for (let i = 0; i < values.length; i += size)
      for (let j = i + 1; j < i + size; j++) values[j] += values[j - 1];
    // Quays of the port that the model still has as sea, by geo/quays.py.
    for (const [first, ...run] of (quays as Record<string, number[][]>)[key] ??
      [])
      values.set(run, first);
    this.tiles.set(key, values);
    this.lastX = NaN;
    this.lastTile = undefined;
    this.revision++;
  }
  async prepare(p: Point) {
    const generation = ++this.generation;
    const tasks: Promise<void>[] = [];
    const retain = new Set<string>();
    for (let j = cellZ(p.z - 2400); j <= cellZ(p.z + 2400); j++)
      for (let i = cellX(p.x - 2400); i <= cellX(p.x + 2400); i++) {
        const key = i + "-" + j + ".bin";
        if (!this.index.files[key]) continue;
        retain.add(key);
        if (this.tiles.has(key)) continue;
        let task = this.pending.get(key);
        if (!task) {
          task = read(key, this.index, "relief/")
            .then((bytes) => this.install(key, bytes))
            .finally(() => this.pending.delete(key));
          this.pending.set(key, task);
        }
        tasks.push(task);
      }
    await Promise.all(tasks);
    if (generation !== this.generation) return false;
    for (const key of this.tiles.keys())
      if (!retain.has(key)) {
        this.tiles.delete(key);
        this.lastX = NaN;
        this.lastTile = undefined;
      }
    return tasks.length > 0;
  }
  height(x: number, z: number) {
    const i = cellX(x),
      j = cellZ(z);
    if (this.lastX !== i || this.lastZ !== j) {
      this.lastX = i;
      this.lastZ = j;
      this.lastTile = this.tiles.get(i + "-" + j + ".bin");
    }
    const data = this.lastTile;
    if (!data) return;
    const u = (x - 8002.5) / 5 - i * 1000,
      v = (z - 2.5) / 5 - j * 1000;
    const col = Math.floor(u),
      row = Math.floor(v),
      k = row * size + col,
      a = u - col,
      b = v - row;
    return (
      ((data[k] * (1 - a) + data[k + 1] * a) * (1 - b) +
        (data[k + size] * (1 - a) + data[k + size + 1] * a) * b) /
      10
    );
  }
}
