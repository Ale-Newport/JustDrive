import * as T from "three";
import type { Network, Point } from "../../core/network.ts";
import {
  groundSample,
  groundUniforms,
  type GroundPhoto,
} from "./ground-photo.ts";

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
        range: { value: haze ? 1250 : 5150 },
        start: { value: (quality === 2 ? 390 : 200) * (haze ? 0.45 : 0.6) },
        photo: { value: ortho },
        ...ground.uniforms,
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
        ${groundUniforms}${groundSample}
        uniform vec3 sky,sun;
        uniform float day,range,start;uniform sampler2D photo;
        void main(){
          vec2 gcAcross=dFdx(plan),gcAlong=dFdy(plan);
          if(dist<start)discard;
          vec3 slope=normalize(n);
          float lit=.48+.68*max(0.,dot(slope,normalize(sun)));
          vec3 colour=.008+pow(max(gcGroundColour(plan,gcAcross,gcAlong),vec3(.001)),vec3(.88));
          vec3 land=mix(vec3(.032,.16,.245),colour,smoothstep(-9.,-5.,altitude));
          float border=min(min(uvGC.x,1.-uvGC.x),min(uvGC.y,1.-uvGC.y));
          vec3 aerial=texture2D(photo,vec2(uvGC.x,1.-uvGC.y)).rgb;
          land=mix(land,.035+pow(max(aerial,vec3(.001)),vec3(.75)),smoothstep(0.,.04,border)*.94);
          // Limit the haze at 4.55 km, where the more distant skyline
          // begins. Preserve some contrast in the intervening valley.
          float air=.05+.8*(1.-exp(-dist*.95/range));
          float backlight=pow(max(0.,dot(normalize(sun),normalize(sight))),4.);
          air+=.11*backlight*(1.-air);
          gl_FragColor=vec4(mix(land*lit*day,sky,air),1.);
          #include <colorspace_fragment>
        }`,
      side: T.DoubleSide,
    });
    this.mesh = new T.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }
  update(p: Point) {
    const cx = Math.round(p.x / 250) * 250,
      cz = Math.round(p.z / 250) * 250;
    if (this.x === cx && this.z === cz) return;
    this.x = cx;
    this.z = cz;
    const g = this.mesh.geometry,
      points = g.getAttribute("position");
    const offset = (v: number) =>
      Math.sign(v) *
      (Math.min(Math.abs(v), 40) * 25 + Math.max(0, Math.abs(v) - 40) * 100);
    for (let j = 0; j <= 160; j++)
      for (let i = 0; i <= 160; i++) {
        const x = cx + offset(i - 80),
          z = cz + offset(j - 80);
        const h = this.net.groundHeight(x, z);
        points.setXYZ(
          j * 161 + i,
          x,
          h - (x > 44000 && x < 47200 && z > 9600 && z < 12800 ? 3.75 : 9),
          z,
        );
      }
    points.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
}

import { ridge } from "../../core/horizon.ts";
// Three mountain ranges beyond the street-level terrain mesh. Recompute
// consecutive bearings over several frames, then swap complete panoramas.
export class Ranges {
  private size = 1024;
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
    const last = first ? this.size : Math.min(this.size, this.cursor + 32);
    const bounds = [4550, 9000, 17000, 80000];
    for (; this.cursor < last; this.cursor++) {
      const a = ((this.cursor + 0.5) * Math.PI * 2) / this.size;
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
        this.buffer[this.cursor * 4 + j] = T.DataUtils.toHalfFloat(r.slope);
      }
    }
    if (this.cursor === this.size) {
      this.first.set(this.buffer);
      this.map.needsUpdate = true;
    }
  }
}
