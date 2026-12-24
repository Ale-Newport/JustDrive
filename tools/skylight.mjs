import { cityBlocks, ramblasPart } from "../core/ramblas.ts";
import { archContours } from "../core/archivero-blocks.ts";
// Derive a street-level ambient light atlas from map-261220 + lp-1.
// No illumination values are measured. Run node --import tsx tools/skylight.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { net } from "./load-network.mjs";
import { atlas } from "../apps/web/skylight.ts";
import { expandUpperBlock } from "../apps/web/hoya-alta.ts";
import { buildingHeight } from "../apps/web/skyline.ts";
import { canopyShade } from "../apps/web/streets.ts";
import { venueId } from "../apps/web/venues.ts";

if (net.meta.stamp !== atlas.stamp)
  throw Error("Revisar el ajuste de la malla de luz con la nueva cartografía");
const { width, depth, pitch } = atlas;
const pad = 48,
  n = width / pitch,
  rows = depth / pitch,
  side = n + 2 * pad,
  count = side * (rows + 2 * pad);
const x0 = atlas.x + (0.5 - pad) * pitch,
  z0 = atlas.z + (0.5 - pad) * pitch;
// Use the original sampling origin for footprint intersections. Shifting
// a floating-point scanline when extending the atlas can round a vertex
// on a cell boundary in the opposite direction and shade a different cell.
const scanZ = 9920 + (0.5 - pad) * pitch;
const first = (z0 - scanZ) / pitch;
if (!Number.isInteger(first))
  throw Error("El margen corta una fila de la malla de luz");
const ground = new Float32Array(count),
  top = new Float32Array(count);
for (let z = 0; z < rows + pad * 2; z++)
  for (let x = 0; x < side; x++) {
    const k = z * side + x;
    top[k] = ground[k] = net.residentHeight(x0 + x * pitch, z0 + z * pitch);
  }
let buildings = 0;
function add(row) {
  if (!expandUpperBlock(row, net, raster)) raster(row);
}
function raster(row, override) {
  // Sports outlines cover open fields inside the stands. Don't fill them.
  if (
    venueId(row) ||
    row[1] < 10 * (x0 - 260) ||
    row[1] > 10 * (x0 + side * pitch + 260) ||
    row[2] < 10 * (z0 - 260) ||
    row[2] > 10 * (z0 + (rows + pad * 2) * pitch + 260)
  )
    return;
  const points = [];
  let floor = 0,
    lo = rows + pad * 2 + first,
    hi = first;
  for (let i = 1; i < row.length; i += 2) {
    const x = row[i] / 10,
      z = row[i + 1] / 10;
    const j = (z - scanZ) / pitch;
    lo = Math.min(lo, j);
    hi = Math.max(hi, j);
    floor = Math.max(floor, net.residentHeight(x, z));
    points.push([(x - x0) / pitch, j]);
  }
  const contours = archContours(row, points, (x, z) => [
    (x - x0) / pitch,
    (z - scanZ) / pitch,
  ]);
  const roof =
    override ?? ramblasPart(row)?.top ?? floor + buildingHeight(row, net);
  let used = false;
  for (
    let j = Math.max(first, Math.ceil(lo));
    j < Math.min(rows + pad * 2 + first, hi);
    j++
  ) {
    const cuts = [];
    for (const points of contours)
      for (let i = 0, k = points.length - 1; i < points.length; k = i++) {
        const [x, z] = points[k],
          [X, Z] = points[i];
        if (z > j !== Z > j) cuts.push(x + ((j - z) * (X - x)) / (Z - z));
      }
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i += 2)
      for (
        let x = Math.max(0, Math.ceil(cuts[i - 1]));
        x < Math.min(side, cuts[i]);
        x++
      ) {
        const k = (j - first) * side + x;
        used = true;
        top[k] = Math.max(top[k], roof);
      }
  }
  if (used) buildings++;
}
for (
  let x = Math.floor((x0 - 260) / 1000);
  x <= Math.floor((atlas.x + width + pad * pitch + 260) / 1000);
  x++
)
  for (
    let z = Math.floor((z0 - 260) / 1000);
    z <= Math.floor((atlas.z + depth + pad * pitch + 260) / 1000);
    z++
  ) {
    const rows = JSON.parse(
      gunzipSync(readFileSync("public/world/tiles/" + x + "_" + z + ".bin")),
    );
    cityBlocks(rows).forEach(add);
  }
Object.values(net.palmas.city.additions).forEach((parts) => parts.forEach(add));
// The projected solid angle below an elevation alpha is sin²(alpha)
// for a horizontal receiver. Take the highest obstacle in each azimuth.
const rays = Array.from({ length: 32 }, (_, i) => {
  const a = (i * Math.PI) / 16,
    ray = [];
  for (let j = 1; j <= 44; j += j < 12 ? 1 : j < 23 ? 2 : 3) {
    const u = Math.round(Math.cos(a) * j),
      v = Math.round(Math.sin(a) * j);
    ray.push({ offset: v * side + u, inv: 1 / (pitch * Math.hypot(u, v)) });
  }
  return ray;
});
const occlusion = new Float32Array(count);
for (let j = pad - 2; j < pad + rows + 2; j++)
  for (let i = pad - 2; i < pad + n + 2; i++) {
    const k = j * side + i,
      eye = ground[k] + 0.55;
    let sum = 0;
    for (const ray of rays) {
      let h = 0;
      for (const { offset, inv } of ray)
        h = Math.max(h, (top[k + offset] - eye) * inv);
      sum += (h * h) / (1 + h * h);
    }
    occlusion[k] = Math.min(0.73, sum / rays.length);
  }
const data = new Uint8Array(n * rows * 2),
  sectors = new Map();
let low = Infinity,
  high = -Infinity,
  total = 0;
for (let j = 0; j < rows; j++)
  for (let i = 0; i < n; i++) {
    const k = (j + pad) * side + i + pad,
      out = (j * n + i) * 2;
    const x = x0 + (i + pad) * pitch,
      z = z0 + (j + pad) * pitch;
    const cx = Math.floor(x / 160),
      cz = Math.floor(z / 160),
      key = cx * 512 + cz;
    if (!sectors.has(key)) sectors.set(key, canopyShade(net, cx, cz));
    const trees = sectors.get(key);
    const leaves = trees
      ? trees.map.image.data[
          Math.floor(z - trees.origin.y) * 256 + Math.floor(x - trees.origin.x)
        ] / 255
      : 0;
    let sum = 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        sum +=
          occlusion[k + a + b * side] * (a === 0 ? 2 : 1) * (b === 0 ? 2 : 1);
    // Retain a share of the diffuse illumination for interreflections.
    const shade = 1 - (1 - (0.77 * sum) / 16) * (1 - leaves);
    data[out] = Math.round(shade * 127) * 2;
    data[out + 1] = Math.round(ground[k]);
    low = Math.min(low, ground[k]);
    high = Math.max(high, ground[k]);
    total += shade;
  }
if (!(low >= 0 && high <= 255))
  throw Error(`Revisar el rango vertical de ${low} a ${high} m`);
const packed = gzipSync(data, { level: 9 });
console.log({
  buildings,
  low,
  high,
  mean: total / n / rows,
  columns: n,
  rows,
  bytes: packed.length,
});
const file = "apps/web/street-sky.bin";
if (process.argv.includes("--check")) {
  // Compare decoded channels across Node versions and gzip encoders.
  if (!gunzipSync(readFileSync(file)).equals(data))
    throw Error("La malla de luz está desactualizada");
} else writeFileSync(file, packed);
