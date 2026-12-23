import * as T from "three";
import type { V } from "./world.ts";

// Above the 24 RGB bits only while building a triangle. Use the spare
// range of linear red to carry the tag in the existing vertex buffer.
// The vertex shader unpacks it before the albedo enters any lighting code.
const tag = 0x1000000;
export const streetLens = (rgb: number) => tag + rgb;
export const tunnelLens = (rgb: number) => 2 * tag + rgb;
export function lensChannel(rgb: number, red: number) {
  return red + 2 * (rgb >>> 24);
}

export function streetPower(altitude: number) {
  return 1 - T.MathUtils.smoothstep(altitude, -3, 5);
}

// Five 160 m sectors per side. One header texel per 8 m square,
// followed by contiguous lists of light positions and mounting heights.
// Every cell intersecting the footprint gets the same source, including
// across sector boundaries. Neither the order nor the number of sources
// is a shader variant. No per-frame texture upload as the observer moves.
// A dynamic fragment loop caused frequent 50 ms frames on Apple Silicon.
// Evaluate a fixed sequence of guarded fetches. Keep the highest priority
// beams first in unusually dense cells, regardless of sector arrival order.
export const cellBudget = 8;
const cell = 8,
  side = 100,
  headers = side * side,
  stride = 256;
function texture(height: number) {
  const t = new T.DataTexture(
    new Float32Array(stride * height * 4),
    stride,
    height,
    T.RGBAFormat,
    T.FloatType,
  );
  t.needsUpdate = true;
  return t;
}
export class StreetLighting extends Map<string, V[]> {
  readonly power = new T.Uniform(0);
  readonly origin = new T.Uniform(new T.Vector2());
  readonly grid = new T.Uniform(texture(64));
  peak = 0;
  overBudget = 0;
  private dirty = true;
  private readonly counts = new Uint32Array(headers);
  override set(key: string, value: V[]) {
    this.dirty = true;
    return super.set(key, value);
  }
  override delete(key: string) {
    const removed = super.delete(key);
    if (removed) this.dirty = true;
    return removed;
  }
  override clear() {
    this.dirty = true;
    super.clear();
  }
  update(x: number, z: number, ground: (x: number, z: number) => number) {
    if (this.power.value <= 0) return;
    const ox = (Math.floor(x / 160) - 2) * 160;
    const oz = (Math.floor(z / 160) - 2) * 160;
    const origin = this.origin.value;
    if (!this.dirty && origin.x === ox && origin.y === oz) return;
    origin.set(ox, oz);
    this.dirty = false;
    const counts = this.counts;
    counts.fill(0);
    const lights: { p: V; h: number; indices: number[] }[] = [];
    let need = headers;
    for (const sector of this.values()) {
      for (const p of sector) {
        const [u, y, v] = p;
        const a = u - ox,
          b = v - oz;
        if (a < -24 || a > side * cell + 24 || b < -24 || b > side * cell + 24)
          continue;
        const h = Math.max(3, Math.min(12, y - ground(u, v)));
        const radius = 2 * h;
        const indices: number[] = [];
        for (
          let j = Math.max(0, Math.floor((b - radius) / cell));
          j <= Math.min(side - 1, Math.floor((b + radius) / cell));
          j++
        )
          for (
            let i = Math.max(0, Math.floor((a - radius) / cell));
            i <= Math.min(side - 1, Math.floor((a + radius) / cell));
            i++
          ) {
            const dx = Math.max(0, Math.abs(a - (i + 0.5) * cell) - cell * 0.5);
            const dz = Math.max(0, Math.abs(b - (j + 0.5) * cell) - cell * 0.5);
            if (dx * dx + dz * dz > radius * radius) continue;
            const index = i + side * j;
            counts[index]++;
            indices.push(index);
          }
        need += indices.length;
        lights.push({ p, h, indices });
      }
    }
    const grid = this.grid;
    if (need > grid.value.image.width * grid.value.image.height) {
      grid.value.dispose();
      grid.value = texture(
        T.MathUtils.ceilPowerOfTwo(Math.ceil(need / stride)),
      );
    }
    const data = grid.value.image.data as Float32Array;
    const dense: number[] = [];
    this.peak = 0;
    let offset = headers;
    for (let i = 0; i < headers; i++) {
      const n = counts[i];
      this.peak = Math.max(this.peak, n);
      if (n > cellBudget) dense.push(i);
      data[i * 4] = offset;
      data[i * 4 + 1] = n;
      counts[i] = offset;
      offset += n;
    }
    for (const { p, h, indices } of lights) {
      for (const i of indices) {
        const base = 4 * counts[i]++;
        data[base] = p[0];
        data[base + 1] = p[1];
        data[base + 2] = p[2];
        data[base + 3] = h;
      }
    }
    this.overBudget = dense.length;
    for (const i of dense) {
      const centreX = ox + ((i % side) + 0.5) * cell;
      const centreZ = oz + (Math.floor(i / side) + 0.5) * cell;
      const start = 4 * data[4 * i];
      const beams = Array.from({ length: data[4 * i + 1] }, (_, j) => {
        const at = start + 4 * j;
        const beam = data.slice(at, at + 4);
        const score =
          ((beam[0] - centreX) ** 2 + (beam[2] - centreZ) ** 2) / beam[3] ** 2;
        return { beam, score };
      });
      beams.sort(
        (a, b) =>
          a.score - b.score ||
          a.beam[0] - b.beam[0] ||
          a.beam[2] - b.beam[2] ||
          a.beam[1] - b.beam[1],
      );
      beams.forEach(({ beam }, j) => data.set(beam, start + 4 * j));
    }
    grid.value.needsUpdate = true;
  }
  dispose() {
    this.clear();
    this.grid.value.dispose();
  }
}

export const streetUniforms = `
uniform float gcDusk;
uniform vec2 gcLightOrigin;
uniform highp sampler2D gcLightGrid;
vec4 gcReadLight(int i) {
 return texelFetch(gcLightGrid,ivec2(i % ${stride},i / ${stride}),0);
}
`;

// Evaluate diffuse irradiance at the actual surface height, with a
// soft cutoff below the lower deck. The wet highlight is in world space
// and follows the observer, including the mirror and reflection cameras.
export const streetContribution = `
if(gcDusk>0. && gcLuminaire<.5) {
  ivec2 square=ivec2(floor((gcPosition.xz-gcLightOrigin)/${cell}.));
  if(all(greaterThanEqual(square,ivec2(0))) && all(lessThan(square,ivec2(${side})))) {
    vec2 record=gcReadLight(square.x+square.y*${side}).xy;
    if(record.y>0.) {
      vec3 n=normal*mat3(viewMatrix);
      float light=0.;
      #ifdef WET_STREET
        float shine=0.;
        bool bitumen=gcPaving.x<3.5 && distance(vColor.rgb,vec3(.034,.044,.051))<.009;
        vec3 eyeDir=normalize(vViewPosition)*mat3(viewMatrix);
      #endif
      ${Array.from(
        { length: cellBudget },
        (_, i) => `
      if(record.y>${i}.) {
        vec4 lamp=gcReadLight(int(record.x)+${i});
        vec3 d=lamp.xyz-gcPosition;
        float r2=dot(d.xz,d.xz);
        float h=lamp.w;
        if(d.y>0. && d.y<h+3. && r2<4.*h*h) {
          float len2=max(dot(d,d),.01);
          vec3 dir=d*inversesqrt(len2);
          float incidence=max(dot(n,dir),0.);
          float cone=smoothstep(.32,.68,dir.y)*(1.-smoothstep(2.1,4.,r2/(h*h)));
          float deck=1.-smoothstep(h+.85,h+3.,d.y);
          float flux=cone*deck*34./(len2+9.);
          light+=min(1.1,flux*incidence);
          #ifdef WET_STREET
            if(bitumen && n.y>.78 && incidence>.0) {
              vec3 halfway=normalize(dir+eyeDir);
              float peak=max(0.,dot(n,halfway));
              shine+=flux*pow(peak,86.+grain*65.);
            }
          #endif
        }
      }
`,
      ).join("")}
      vec3 tint=vec3(1.,.771,.502)*gcDusk;
      outgoingLight+=tint*light*diffuseColor.rgb;
      #ifdef WET_STREET
        outgoingLight+=tint*shine*clamp(gcFilm*.43,0.,1.)*(.13+.73*grain);
      #endif
    }
  }
}
`;
