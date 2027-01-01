import * as T from "three";
import { DrawSpan, terrainSpan } from "./draw-span.ts";
import type { Network, Point } from "../../core/network.ts";
import {
  groundSample,
  groundUniforms,
  type GroundPhoto,
} from "./ground-photo.ts";
import { sea, seaShader, seaUniforms } from "./sea.ts";

// A plane's indices run across one strip at a time. Accumulate the
// unnormalised face normals in index order, just as computeVertexNormals
// does. Only the last row still needs contributions from the next strip.
function shadeRows(grid: T.PlaneGeometry, first: number, end: number) {
  const width = grid.parameters.widthSegments + 1;
  const index = grid.index!.array;
  const p = grid.attributes.position.array;
  const n = grid.attributes.normal.array;
  n.fill(0, first * width * 3, end * width * 3);
  const from = Math.max(0, first - 1);
  const stride = 6 * (width - 1);
  for (let i = from * stride; i < (end - 1) * stride; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2];
    const ax = p[a] - p[b],
      ay = p[a + 1] - p[b + 1],
      az = p[a + 2] - p[b + 2];
    const cx = p[c] - p[b],
      cy = p[c + 1] - p[b + 1],
      cz = p[c + 2] - p[b + 2];
    const x = cy * az - cz * ay,
      y = cz * ax - cx * az,
      z = cx * ay - cy * ax;
    for (let j = i; j < i + 3; j++) {
      const k = 3 * index[j];
      n[k] += x;
      n[k + 1] += y;
      n[k + 2] += z;
    }
  }
  const stop = end > grid.parameters.heightSegments ? end : end - 1;
  const v = new T.Vector3();
  for (let k = from * width * 3; k < stop * width * 3; k += 3)
    v.fromArray(n, k).normalize().toArray(n, k);
}

// Reuse the resident island surface beyond the streaming district. A denser
// first kilometre avoids a uniform grid of hundreds of thousands of vertices.
export class Horizon {
  readonly mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private x = -1;
  private z = -1;
  constructor(
    private net: Network,
    sky: T.Color,
    sun: T.Vector3,
    day: number,
    haze: boolean,
    ortho: T.Texture,
    ground: GroundPhoto,
    quality: number,
  ) {
    const geometry = new T.PlaneGeometry(1, 1, 160, 160);
    const material = new T.ShaderMaterial({
      uniforms: {
        sky: { value: sky },
        sun: { value: sun },
        day: { value: day },
        range: { value: haze ? 1250 : 6400 },
        start: { value: (quality === 2 ? 390 : 200) * (haze ? 0.45 : 0.6) },
        photo: { value: ortho },
        ...ground.uniforms,
        ...sea,
      },
      vertexShader: `
        varying vec3 n, sight; varying vec2 uvGC,plan;
        varying float dist,altitude;
        void main(){
          plan=position.xz;
          sight=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
          n=normal;uvGC=(position.xz-vec2(44000.,9600.))/3200.;
          altitude=position.y;
          vec4 mv=modelViewMatrix*vec4(position,1.);
          dist=length(mv.xyz);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `
        varying vec3 n, sight; varying vec2 uvGC,plan;
        varying float dist,altitude;
        ${groundUniforms}${groundSample}${seaUniforms}${seaShader}
        uniform vec3 sky,sun;
        uniform float day,range,start;uniform sampler2D photo;
        float gcHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float gcCloud(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(gcHash(i),gcHash(i+vec2(1,0)),f.x),mix(gcHash(i+vec2(0,1)),gcHash(i+vec2(1,1)),f.x),f.y);
        }
        // Ravines, ledges and boulders that the coarse mesh does not have.
        // Each size disappears when it is no longer larger than a pixel.
        float gcRelief(vec2 p,vec3 seen){
          return 9.*seen.x*gcCloud(p*.021)+3.6*seen.y*gcCloud(p*.07+7.)+1.1*seen.z*gcCloud(p*.27+3.);
        }
        void main(){
          vec2 gcAcross=dFdx(plan),gcAlong=dFdy(plan);
          if(dist<start)discard;
          float pixel=max(length(gcAcross),length(gcAlong));
          vec3 seen=1.-smoothstep(vec3(9.,2.8,.7),vec3(42.,13.,3.4),vec3(pixel));
          vec3 slope=normalize(n);
          if(slope.y<0.)slope=-slope;
          float steep=1.-slope.y;
          float here=gcRelief(plan,seen),rugged=.35+1.5*smoothstep(.02,.4,steep);
          vec2 bump=vec2(gcRelief(plan+vec2(1.5,0.),seen),gcRelief(plan+vec2(0.,1.5),seen))-here;
          vec3 facet=normalize(slope-rugged*.42*vec3(bump.x,0.,bump.y));
          float lit=.40+.86*max(0.,dot(facet,normalize(sun)));
          vec3 colour=.004+pow(max(gcGroundColour(plan,gcAcross,gcAlong),vec3(.001)),vec3(.95));
          // Bare rock in level beds on the cliffs, and scattered bushes on
          // the slopes that hold some earth.
          float bed=gcCloud(vec2(altitude*.16+2.*gcCloud(plan*.011),dot(plan,vec2(.006,.004))));
          float cliff=smoothstep(.16,.42,steep+.12*(bed-.5))*seen.x;
          colour=mix(colour,colour*mix(vec3(.6,.56,.54),vec3(1.22,1.12,1.02),bed),.75*cliff);
          float cover=.6*gcCloud(plan*.017+11.)+.4*gcCloud(plan*.06);
          float bushes=smoothstep(.56,.74,gcCloud(plan*.31)*.6+gcCloud(plan*.13+5.)*.4+.3*(cover-.5));
          colour=mix(colour,vec3(.036,.05,.022)+.22*colour,bushes*seen.z*(1.-cliff)*.8);
          colour=mix(colour,colour*vec3(.62,.72,.5),smoothstep(.45,.75,cover)*(1.-cliff)*.5*seen.x);
          colour*=.86+.3*gcCloud(plan*.045+19.)*seen.y+.12*(1.-seen.y);
          float shore=smoothstep(-8.96,-8.3,altitude);
          vec3 land=mix(vec3(.032,.16,.245),colour,shore);
          float border=min(min(uvGC.x,1.-uvGC.x),min(uvGC.y,1.-uvGC.y));
          vec3 aerial=texture2D(photo,uvGC).rgb;
          land=mix(land,.035+pow(max(aerial,vec3(.001)),vec3(.75)),smoothstep(0.,.04,border)*.94);
          // Limit the haze at 4.55 km, where the more distant skyline
          // begins. Preserve some contrast in the intervening valley.
          float air=.05+.8*(1.-exp(-dist*.95/range));
          float backlight=pow(max(0.,dot(normalize(sun),normalize(sight))),4.);
          air+=.11*backlight*(1.-air);
          vec3 shine=land*lit*day;
          if(shore<1.)shine=mix(gcSea(plan,-normalize(sight),pixel,0.),shine,shore);
          gl_FragColor=vec4(mix(shine,sky,air),1.);
          #include <colorspace_fragment>
        }`,
      side: T.DoubleSide,
    });
    this.mesh = new T.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.span.bind(this.mesh);
  }
  // Build rows on a CPU-only copy. Do not send partially updated
  // mountains to the mirrors or the main camera. Keep the same grid
  // and vertex normals for both a cold start and an ordinary crossing.
  private span = new DrawSpan();
  private staged: ReturnType<typeof terrainSpan> = [];
  private next?: T.PlaneGeometry;
  private nx = NaN;
  private nz = NaN;
  private revision = -1;
  private row = 0;
  update(p: Point) {
    const cx = Math.round(p.x / 250) * 250,
      cz = Math.round(p.z / 250) * 250;
    const crossing = this.x !== cx || this.z !== cz;
    const dx = p.x - cx,
      dz = p.z - cz;
    if (!crossing && Math.max(Math.abs(dx), Math.abs(dz)) < 81) return;
    const alongX = Math.abs(dx) > Math.abs(dz);
    const targetX = crossing || !alongX ? cx : cx + 250 * Math.sign(dx);
    const targetZ = crossing || alongX ? cz : cz + 250 * Math.sign(dz);
    const version = this.net.relief?.revision ?? 0;
    const next = (this.next ??= new T.PlaneGeometry(1, 1, 160, 160));
    if (
      this.nx !== targetX ||
      this.nz !== targetZ ||
      version !== this.revision
    ) {
      this.row = 0;
      this.nx = targetX;
      this.nz = targetZ;
      this.revision = version;
    }
    const points = next.getAttribute("position");
    if (this.row <= 160) {
      const offset = (v: number) =>
        Math.sign(v) *
        (Math.min(Math.abs(v), 40) * 25 + Math.max(Math.abs(v) - 40, 0) * 100);
      const first = this.row;
      const end = crossing ? 161 : Math.min(161, first + 5);
      for (; this.row < end; this.row++) {
        const z = targetZ + offset(this.row - 80);
        for (let i = 0; i <= 160; i++) {
          const x = targetX + offset(i - 80);
          const h = this.net.groundHeight(x, z);
          points.setXYZ(
            this.row * 161 + i,
            x,
            h - (x > 44000 && x < 47200 && z > 9600 && z < 12800 ? 3.75 : 9),
            z,
          );
        }
      }
      shadeRows(next, first, end);
      if (!crossing) return;
    }
    if (this.row === 161) {
      this.staged = terrainSpan(next);
      next.computeBoundingSphere();
      this.row++;
    }
    if (!crossing) return;
    const g = this.mesh.geometry;
    for (const key of ["position", "normal"]) {
      const attribute = g.getAttribute(key);
      attribute.array.set(next.getAttribute(key).array);
      attribute.needsUpdate = true;
    }
    (g.boundingSphere ??= new T.Sphere()).copy(next.boundingSphere!);
    this.span.strips = this.staged;
    this.x = cx;
    this.z = cz;
  }
}

import { ridge } from "../../core/horizon.ts";
// Three mountain ranges beyond the street-level terrain mesh. Recompute
// bearings over several frames, then swap complete panoramas.
export class Ranges {
  private readonly size = 1024;
  private readonly batch = 32;
  private first = new Uint16Array(this.size * 4);
  private buffer = new Uint16Array(this.first.length);
  private origin = { x: 0, z: 0 };
  private height = 0;
  private cursor = this.size;
  readonly map = new T.DataTexture(
    this.first,
    this.size,
    1,
    T.RGBAFormat,
    T.HalfFloatType,
  );
  constructor(private net: Network) {
    this.map.wrapS = T.RepeatWrapping;
    this.map.magFilter = this.map.minFilter = T.LinearFilter;
  }
  update(p: Point, h: number) {
    const first = this.map.version === 0;
    if (this.cursor === this.size) {
      if (
        !first &&
        Math.hypot(this.origin.x - p.x, this.origin.z - p.z) < 38 &&
        Math.abs(h - this.height) < 4
      )
        return;
      this.origin = { x: p.x, z: p.z };
      this.height = h;
      this.cursor = 0;
    }
    const last = first
      ? this.size
      : Math.min(this.size, this.cursor + this.batch);
    const bounds = [4550, 9000, 17000, 80000];
    for (; this.cursor < last; this.cursor++) {
      // From Las Palmas a ray to the west crosses nearly the whole island.
      // Mix long and short rays in each batch, keeping the texture order.
      const bearing = first
        ? this.cursor
        : (this.cursor % this.batch) * (this.size / this.batch) +
          Math.floor(this.cursor / this.batch);
      const a = ((bearing + 0.5) * Math.PI * 2) / this.size;
      const x = Math.cos(a),
        z = Math.sin(a);
      for (let j = 0; j < 3; j++) {
        const r = ridge(
          this.net,
          this.origin,
          this.height,
          x,
          z,
          bounds[j],
          bounds[j + 1],
        );
        this.buffer[bearing * 4 + j] = T.DataUtils.toHalfFloat(r.slope);
      }
    }
    if (this.cursor === this.size) {
      this.first.set(this.buffer);
      this.map.needsUpdate = true;
    }
  }
}
