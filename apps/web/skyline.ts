import { ramblasPart } from "../../core/ramblas.ts";
import { archPart } from "../../core/archivero-blocks.ts";
import { distantWalls } from "./distant-walls.ts";
import { expandUpperBlock } from "./hoya-alta.ts";
import { wells } from "./segura.ts";
import { mallIndex } from "./mall.ts";
import { silhouette } from "./ballena.ts";
import { isWest, cemeteryRow } from "./matias.ts";
import { gardenBuilding } from "./ponds.ts";
import * as T from "three";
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
  const append = (row: number[], roof?: number) => {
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
    const ring: T.Vector2[] = [];
    for (let i = 1; i < row.length; i += 2) {
      const u = row[i] / 10,
        v = row[i + 1] / 10;
      const prev = ring.at(-1);
      if (
        roof !== undefined ||
        precise ||
        holes.length ||
        !prev ||
        (prev.x - u) ** 2 + (prev.y - v) ** 2 > 1
      )
        ring.push(new T.Vector2(u, v));
    }
    const h = buildingHeight(row, net);
    if (
      ring.length < 3 ||
      (!precise &&
        roof === undefined &&
        Math.abs(T.ShapeUtils.area(ring)) < (h < 8 ? 62 : 28))
    )
      return;
    const faces = T.ShapeUtils.triangulateShape(ring, holes);
    if (!faces.length) return;
    const seed = (Math.imul(row[1], 31) + Math.imul(row[2], 71)) & 4095;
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
        const span = v.distanceTo(next),
          first = vertices.length / 3;
        // Split the two uprights at each corner. Both triangles of a
        // facade have the same span, including the last edge of a patio.
        vertices.push(
          v.x,
          top,
          v.y,
          v.x,
          bottom,
          v.y,
          next.x,
          top,
          next.y,
          next.x,
          bottom,
          next.y,
        );
        attributes.push(
          seed,
          0,
          0,
          span,
          seed,
          drop,
          0,
          span,
          seed,
          0,
          span,
          span,
          seed,
          drop,
          span,
          span,
        );
        roofCorners.push(first);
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
  setDaylight(day: number) {
    this.material.uniforms.day.value = day;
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
  update(p: Point, load: (key: string) => Promise<number[][]>) {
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
        if (d > limit) continue;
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
