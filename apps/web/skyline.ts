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
    const holes = wells(row);
    const ring: T.Vector2[] = [];
    for (let i = 1; i < row.length; i += 2) {
      const u = row[i] / 10,
        v = row[i + 1] / 10;
      const prev = ring.at(-1);
      if (
        roof !== undefined ||
        holes.length ||
        !prev ||
        (prev.x - u) ** 2 + (prev.y - v) ** 2 > 1
      )
        ring.push(new T.Vector2(u, v));
    }
    const h = buildingHeight(row, net);
    if (
      ring.length < 3 ||
      (roof === undefined &&
        Math.abs(T.ShapeUtils.area(ring)) < (h < 8 ? 62 : 28))
    )
      return;
    const faces = T.ShapeUtils.triangulateShape(ring, holes);
    if (!faces.length) return;
    const offset = vertices.length / 3,
      seed = (row[1] + row[2]) % 8;
    let low = Infinity,
      high = -Infinity;
    for (const v of ring) {
      const elevation = net.groundHeight(v.x, v.y);
      low = Math.min(low, elevation);
      high = Math.max(high, elevation);
    }
    const top = (roof ?? high + h) - 0.13;
    for (const contour of [ring, ...holes]) {
      const first = vertices.length / 3;
      for (const [j, v] of contour.entries()) {
        vertices.push(v.x, top, v.y, v.x, low - 12, v.y);
        attributes.push(seed, 0, seed, top - low + 12);
        const a = first + 2 * j,
          c = first + 2 * ((j + 1) % contour.length);
        indices.push(a, a + 1, c, c, a + 1, c + 1);
      }
    }
    for (const [a, b, c] of faces)
      indices.push(offset + 2 * a, offset + 2 * b, offset + 2 * c);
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
  geo.setAttribute("building", new T.Float32BufferAttribute(attributes, 2));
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
        attribute vec2 building;
        varying vec2 info;
        varying vec3 pos;
        varying float dist;
        void main(){
          info=building;
          pos=position;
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
        varying vec2 info;
        float random(vec2 v){vec3 a=fract(vec3(v.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        void main(){
          vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
          float alpha=smoothstep(.72*start,start,dist)*(1.-smoothstep(.92*distanceLimit,distanceLimit,dist));
          float coverage=gcCoverage(alpha);
          vec3 base=mix(vec3(.69,.61,.49),vec3(.77,.74,.71),step(.5,mod(info.x,2.)));
          if(info.x>6.5)base=vec3(.65,.37,.21);
          float lit=.44+.45*max(0.,dot(n,normalize(sun)));
          if(n.y>.9)base=vec3(.54,.44,.38);
          vec3 rgb=base*lit*day;
          if(abs(n.y)<.2){
            vec2 uv=vec2(dot(pos.xz,vec2(-n.z,n.x)),info.y)/3.12;
            vec2 pane=abs(fract(uv)-.5);
            // Integrate undersampled windows towards their floor-average
            // area. This also suppresses flashing lights on grazing walls.
            vec2 footprint=fwidth(uv);
            float unresolved=smoothstep(.22,.85,max(footprint.x,footprint.y));
            float window=mix(1.-smoothstep(.205,.325,max(pane.x,pane.y)),.281,unresolved)*(1.-smoothstep(430.,1050.,dist));
            float band=mix(1.-smoothstep(.0,.09,abs(pane.y-.42)),.18,smoothstep(.07,.38,footprint.y));
            rgb*=1.-.117*band*(1.-smoothstep(355.,750.,dist));
            float lamp=mix(step(.73,random(floor(uv))),.27,unresolved)*(1.-smoothstep(.026,.38,day));
            rgb=mix(rgb,vec3(.04,.08,.105)*day+vec3(1.,.72,.35)*lamp,window*.8);
          }
          gl_FragColor=vec4(mix(rgb,sky,.1+.7*pow(dist/distanceLimit,1.3)),coverage);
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
        if (!hasFile && !(x >= 38 && x < 54 && z >= 0 && z < 18)) continue;
        this.wanted.add(k);
        if (this.active.has(k) || this.requested.has(k)) continue;
        this.requested.add(k);
        // Optional distant blocks cannot hold up the first drivable frame.
        const source = hasFile ? load(k) : Promise.resolve([]);
        source
          .then(
            (rows) =>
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
