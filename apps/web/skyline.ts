import { ramblasPart } from "../../core/ramblas.ts";
import { archPart } from "../../core/archivero-blocks.ts";
import { measured } from "../../core/pavements.ts";
import { distantWalls } from "./distant-walls.ts";
import { frontages, paintIndex, paintSeed } from "./house.ts";
import { expandUpperBlock } from "./hoya-alta.ts";
import { wells } from "./segura.ts";
import { mallIndex } from "./mall.ts";
import { silhouette } from "./ballena.ts";
import { isWest, cemeteryRow } from "./matias.ts";
import { gardenBuilding } from "./ponds.ts";
import * as T from "three";
import type { DepartureWindow } from "./sector-queue.ts";
import type { Network, Point } from "../../core/network.ts";
import { venueId } from "./venues.ts";
import { distanceCoverage, distanceShader } from "./distance-coverage.ts";

// Share the same floor count and pseudo-random fallback as the street facade.
export function buildingHeight(raw: number[], net: Network) {
  if (cemeteryRow(raw)) return 3.32;
  return (
    raw[0] / 10 ||
    (net.palmas?.floors(raw) || 0) * 3.1 ||
    3.2 * (((raw[1] + raw[2]) % 4) + 1)
  );
}

// Pieces of a footprint at one side of a line. The arms of a U or the wings
// around a yard come out as separate pieces.
function half(
  ring: number[][],
  [cx, cz]: number[],
  [gx, gz]: number[],
  at: number,
  keep: number,
): number[][][] {
  const side = ring.map(([x, z]) => {
    const d = keep * ((x - cx) * gx + (z - cz) * gz - at);
    return Math.abs(d) < 1e-6 ? 1e-6 : d;
  });
  const chains: number[][][] = [],
    crossings: { u: number; chain: number; enter: boolean }[] = [],
    n = ring.length,
    start = side.findIndex((d, i) => d < 0 && side[(i + 1) % n] > 0);
  if (start < 0) return side[0] > 0 ? [ring] : [];
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n,
      j = (i + 1) % n;
    if (side[i] > 0) chains.at(-1)!.push(ring[i]);
    if (side[i] > 0 === side[j] > 0) continue;
    const t = side[i] / (side[i] - side[j]),
      p = [0, 1].map((m) => ring[i][m] + (ring[j][m] - ring[i][m]) * t),
      u = p[1] * gx - p[0] * gz,
      enter = side[j] > 0;
    if (enter) chains.push([p]);
    else chains.at(-1)!.push(p);
    crossings.push({ u, chain: chains.length - 1, enter });
  }
  // Along the line, the inside of the building lies between each pair.
  crossings.sort((p, q) => p.u - q.u);
  const following = new Map<number, number>();
  for (let k = 0; k + 1 < crossings.length; k += 2) {
    const [p, q] = [crossings[k], crossings[k + 1]];
    if (p.enter === q.enter) return [ring];
    following.set((p.enter ? q : p).chain, (p.enter ? p : q).chain);
  }
  const res: number[][][] = [],
    done = new Set<number>();
  for (let first = 0; first < chains.length; first++) {
    if (done.has(first)) continue;
    const piece: number[][] = [];
    for (let k = first; !done.has(k); k = following.get(k)!) {
      done.add(k);
      piece.push(...chains[k]);
    }
    res.push(piece);
  }
  return res;
}

// A block that covers more of a hillside than its own height is built in
// steps. Cut the footprint across the slope. A single roof would turn four
// storeys on a cliff into a wall of a hundred metres.
export function terraces(raw: number[], net: Network): number[][] {
  if (raw.length < 7) return [raw];
  const pts: [number, number, number][] = [];
  let low = Infinity,
    high = -Infinity;
  for (let j = 1; j < raw.length; j += 2) {
    const x = raw[j] / 10,
      z = raw[j + 1] / 10,
      y = net.height(x, z);
    pts.push([x, z, y]);
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  const relief = high - low;
  if (relief < 5) return [raw];
  const h = buildingHeight(raw, net);
  if (relief <= 0.75 * h) return [raw];
  // Direction of the slope: least squares plane through the corners.
  const n = pts.length,
    c = [0, 1, 2].map((i) => pts.reduce((a, p) => a + p[i], 0) / n);
  let xx = 1e-6,
    zz = 1e-6,
    xz = 0,
    xy = 0,
    zy = 0;
  for (const [x, z, y] of pts) {
    const u = x - c[0],
      v = z - c[1],
      w = y - c[2];
    xx += u * u;
    zz += v * v;
    xz += u * v;
    xy += u * w;
    zy += v * w;
  }
  const det = xx * zz - xz * xz;
  let gx = (xy * zz - zy * xz) / det,
    gz = (zy * xx - xy * xz) / det;
  const slope = Math.hypot(gx, gz);
  if (!(slope > 0.02) || det < 1e-3) return [raw];
  gx /= slope;
  gz /= slope;
  const along = pts.map(([x, z]) => (x - c[0]) * gx + (z - c[1]) * gz);
  const from = Math.min(...along),
    span = Math.max(...along) - from;
  const count = Math.min(
    16,
    Math.floor(span / 3.4),
    Math.ceil(relief / Math.max(3, 0.5 * h)),
  );
  if (count < 2) return [raw];
  const rows: number[][] = [];
  for (let k = 0; k < count; k++) {
    let rings: number[][][] = [pts.map(([x, z]) => [x, z])];
    if (k)
      rings = rings.flatMap((r) =>
        half(r, c, [gx, gz], from + (span * k) / count, 1),
      );
    if (k < count - 1)
      rings = rings.flatMap((r) =>
        half(r, c, [gx, gz], from + (span * (k + 1)) / count, -1),
      );
    for (let ring of rings) {
      const row = [Math.round(h * 10)];
      let area = 0;
      ring = ring.filter((p, i) => {
        const q = ring[(i + 1) % ring.length];
        return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.12;
      });
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        area += (p[0] * q[1] - q[0] * p[1]) / 2;
        row.push(Math.round(p[0] * 10), Math.round(p[1] * 10));
      });
      if (ring.length > 2 && Math.abs(area) > 3) rows.push(row);
    }
  }
  return rows.length ? rows : [raw];
}

// The street mesh can contain thousands of window, railing and door triangles.
// For the next kilometre retain only the original footprint and the roof line.
export function skylineGeometry(
  net: Network,
  rows: number[][],
  x: number,
  z: number,
) {
  const vertices: number[] = [],
    attributes: number[] = [],
    indices: number[] = [];
  let buildings = 0;
  // A step of a building on a slope carries the seed of the building.
  const append = (row: number[], roof?: number, step?: number) => {
    if (expandUpperBlock(row, net, append)) return;
    if (
      row.length < 7 ||
      mallIndex(row) >= 0 ||
      venueId(row) ||
      gardenBuilding(row) ||
      isWest(row)
    )
      return;
    const holes = wells(row),
      part = ramblasPart(row),
      precise = !!archPart(row) || !!part;
    // What was surveyed on site stays as it is.
    const ordinary =
      !precise &&
      !holes.length &&
      roof === undefined &&
      !measured({ x: row[1] / 10, z: row[2] / 10 });
    if (ordinary && step === undefined) {
      const parts = terraces(row, net);
      if (parts.length > 1) {
        for (const p of parts) append(p, undefined, paintSeed(row));
        return;
      }
    }
    const h = buildingHeight(row, net);
    const house = step ?? paintSeed(row);
    const whole: T.Vector2[] = [];
    for (let i = 1; i < row.length; i += 2)
      whole.push(new T.Vector2(row[i] / 10, row[i + 1] / 10));
    const stretches = ordinary ? frontages(whole, h, house) : [];
    const split = stretches.length > whole.length;
    const ring: T.Vector2[] = [];
    for (let i = 1; i < row.length; i += 2) {
      const u = row[i] / 10,
        v = row[i + 1] / 10;
      const prev = ring.at(-1);
      if (
        roof !== undefined ||
        precise ||
        split ||
        holes.length ||
        !prev ||
        (prev.x - u) ** 2 + (prev.y - v) ** 2 > 1
      )
        ring.push(new T.Vector2(u, v));
    }
    if (
      ring.length < 3 ||
      (!precise &&
        roof === undefined &&
        step === undefined &&
        Math.abs(T.ShapeUtils.area(ring)) < (h < 8 ? 62 : 28))
    )
      return;
    const faces = T.ShapeUtils.triangulateShape(ring, holes);
    if (!faces.length) return;
    const place = Math.imul(row[1], 31) + Math.imul(row[2], 71);
    // The last five bits name the paint that the house has from the street.
    const seedOf = (home: number) =>
      ((place + (home === house ? 0 : Math.imul(home, 97))) & 4064) |
      paintIndex(home);
    let low = Infinity,
      high = -Infinity;
    for (const v of ring) {
      const elevation = net.groundHeight(v.x, v.y);
      low = Math.min(low, elevation);
      high = Math.max(high, elevation);
    }
    const top = (roof ?? part?.top ?? high + h) - 0.13;
    const bottom = part?.floors === 0 ? top - 0.26 : low - 12;
    const drop = top - bottom;
    const roofCorners: number[] = [];
    for (const contour of [ring, ...holes]) {
      for (const [j, v] of contour.entries()) {
        const next = contour[(j + 1) % contour.length];
        const length = v.distanceTo(next);
        roofCorners.push(vertices.length / 3);
        for (const s of split
          ? stretches.filter((s) => s.side === j)
          : [{ from: 0, to: length, house }]) {
          const first = vertices.length / 3,
            span = s.to - s.from,
            seed = seedOf(s.house),
            a = s.from ? v.clone().lerp(next, s.from / length) : v,
            d = s.to < length ? v.clone().lerp(next, s.to / length) : next;
          // Split the two uprights at each corner. Both triangles of a
          // facade have the same span, including the last edge of a patio.
          vertices.push(a.x, top, a.y, a.x, bottom, a.y);
          vertices.push(d.x, top, d.y, d.x, bottom, d.y);
          attributes.push(seed, 0, 0, span, seed, drop, 0, span);
          attributes.push(seed, 0, span, span, seed, drop, span, span);
          if (span > 0.001)
            indices.push(
              first,
              first + 1,
              first + 2,
              first + 2,
              first + 1,
              first + 3,
            );
        }
      }
    }
    for (const [a, b, c] of faces)
      indices.push(roofCorners[a], roofCorners[b], roofCorners[c]);
    buildings++;
  };
  for (const row of rows) append(row);
  if (x === 46 && z === 10) for (const row of silhouette) append(row);
  if (net.palmas) {
    for (let i = Math.floor((x * 1000) / 160); i * 160 < (x + 1) * 1000; i++)
      for (let j = Math.floor((z * 1000) / 160); j * 160 < (z + 1) * 1000; j++)
        for (const row of net.palmas.city.additions[i * 512 + j] || [])
          if (
            Math.floor(row[1] / 10000) === x &&
            Math.floor(row[2] / 10000) === z
          )
            append(row);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("building", new T.Float32BufferAttribute(attributes, 4));
  geo.setIndex(indices);
  geo.userData.buildings = buildings;
  return geo;
}

export class Skyline {
  private material: T.ShaderMaterial;
  // The same light as the buildings of the street, which a standard material
  // divides by pi.
  setDaylight(
    day: number,
    sun: T.Light,
    sky: T.HemisphereLight,
    probe: number,
  ) {
    const u = this.material.uniforms;
    u.day.value = day;
    u.sunLight.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
    u.skyLight.value
      .copy(sky.color)
      .multiplyScalar(sky.intensity / Math.PI + 0.62 * probe);
    u.groundLight.value
      .copy(sky.groundColor)
      .multiplyScalar(sky.intensity / Math.PI + 0.42 * probe);
  }
  private active = new Map<string, T.Mesh>();
  private requested = new Set<string>();
  private wanted = new Set<string>();
  constructor(
    private net: Network,
    private root: T.Group,
    quality: number,
    sky: T.Color,
    sun: T.Vector3,
    day: number,
    haze: boolean,
  ) {
    this.material = new T.ShaderMaterial({
      uniforms: {
        sky: { value: sky },
        sun: { value: sun },
        day: { value: day },
        sunLight: { value: new T.Color(0) },
        skyLight: { value: new T.Color(0) },
        groundLight: { value: new T.Color(0) },
        distanceLimit: {
          value: (quality === 2 ? 1100 : 800) * (haze ? 0.65 : 1),
        },
        start: { value: quality === 2 ? 220 : 109 },
      },
      vertexShader: `
        attribute vec4 building;
        varying vec4 info;
        varying vec3 pos;
        varying float dist;
        void main(){
          info=building;
          pos=position-vec3(45500.,0.,11000.);
          vec4 mv=modelViewMatrix*vec4(position,1.);
          dist=length(mv.xyz);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `
        ${distanceShader}
        uniform float day,distanceLimit,start;
        uniform vec3 sky,sun;
        varying vec3 pos;
        varying float dist;
        varying vec4 info;
        ${distantWalls}
        void main(){
          vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
          float alpha=smoothstep(.72*start,start,dist)*(1.-smoothstep(.92*distanceLimit,distanceLimit,dist));
          float coverage=gcCoverage(alpha);
          vec3 rgb=blockColour(info,n,dist,sky,normalize(sun),day);
          gl_FragColor=vec4(mix(rgb,sky,.06+.16*dist/distanceLimit),coverage);
          #include <colorspace_fragment>
        }`,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 3,
    });
    this.material.uniforms.gcMultisample = distanceCoverage(this.material);
  }
  update(
    p: Point,
    load: (key: string) => Promise<number[][]>,
    departure?: DepartureWindow,
  ) {
    const limit = this.material.uniforms.distanceLimit.value + 155;
    const cx = Math.floor(p.x / 1000),
      cz = Math.floor(p.z / 1000);
    this.wanted.clear();
    for (let x = cx - 2; x <= cx + 2; x++)
      for (let z = cz - 2; z <= cz + 2; z++) {
        const d = Math.hypot(
          Math.max(0, Math.abs(p.x - 1000 * x - 500) - 500),
          Math.max(0, Math.abs(p.z - 1000 * z - 500) - 500),
        );
        if (d > limit && !departure?.nearTile(x, z, limit)) continue;
        const k = x + "_" + z;
        const hasFile = this.net.meta.files["tiles/" + k + ".gz"];
        const city = x >= 38 && x < 54 && z >= 0 && z < 18;
        if (!hasFile && !city && !this.net.blocks?.has(k)) continue;
        this.wanted.add(k);
        if (this.active.has(k) || this.requested.has(k)) continue;
        this.requested.add(k);
        // Optional distant blocks cannot hold up the first drivable frame.
        const source = hasFile ? load(k) : Promise.resolve([]);
        Promise.all([source, this.net.blocks?.load(k)])
          .then(
            ([rows]) =>
              new Promise<void>((resolve, reject) =>
                setTimeout(() => {
                  try {
                    if (this.wanted.has(k)) {
                      const geo = skylineGeometry(this.net, rows, x, z);
                      const mesh = new T.Mesh(geo, this.material);
                      mesh.name = "Horizonte " + k;
                      mesh.visible = geo.userData.buildings > 0;
                      this.active.set(k, mesh);
                      this.root.add(mesh);
                    }
                    resolve();
                  } catch (e) {
                    reject(e);
                  }
                }, 0),
              ),
          )
          .catch((err) => console.warn("Horizonte", k, err))
          .finally(() => this.requested.delete(k));
      }
    for (const [k, mesh] of this.active)
      if (!this.wanted.has(k)) {
        this.root.remove(mesh);
        mesh.geometry.dispose();
        this.active.delete(k);
      }
  }
  dispose() {
    this.wanted.clear();
    for (const mesh of this.active.values()) {
      this.root.remove(mesh);
      mesh.geometry.dispose();
    }
    this.active.clear();
    this.material.dispose();
  }
}
