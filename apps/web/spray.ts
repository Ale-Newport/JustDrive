import * as T from "three";
import {
  clamp,
  rng,
  type Network,
  type Point,
  type Pose,
} from "../../core/network.ts";
import { cars, type Vehicle } from "../../core/vehicle.ts";
import { pond } from "../../core/water.ts";

// The tyres release droplets into the world. Once emitted they drift in
// the air independently of steering, camera movement and actor recycling.
const count = 1792;
type Drop = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  density: number;
};
export class Spray {
  private free = 0;
  private clock = -1;
  private buckets = 0;
  private random = rng(212);
  private buffer: Drop[] = Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 1,
    life: 0,
    scale: 0,
    density: 0,
  }));
  private xyz = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  private sizes = new T.BufferAttribute(
    new Float32Array(count * 2),
    2,
  ).setUsage(T.DynamicDrawUsage);
  readonly mesh = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { height: { value: 1 }, light: { value: 1 } },
      vertexShader: `
    uniform float height;
    attribute vec2 mist;
    varying float density;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      density=mist.y*smoothstep(.72,2.,-p.z)*(1.-smoothstep(26.,56.,-p.z));
      gl_PointSize=clamp(height*projectionMatrix[1][1]*.5*mist.x/max(1.,-p.z),1.,63.);
    }`,
      fragmentShader: `
    varying float density;
    uniform float light;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(.71,.81,.89)*light,density*(1.-smoothstep(.06,.5,r)));
      #include <colorspace_fragment>
    }`,
    }),
  );
  constructor() {
    const g = this.mesh.geometry;
    g.setAttribute("position", this.xyz);
    g.setAttribute("mist", this.sizes);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    g.setDrawRange(0, 0);
  }
  begin(t: number, wind: Point, height: number, light: number) {
    const dt = this.clock < 0 ? 0 : t - this.clock;
    this.clock = t;
    this.buckets = Math.max(
      0,
      Math.min(6, Math.floor(t * 40) - Math.floor((t - dt) * 40)),
    );
    const u = this.mesh.material.uniforms;
    u.height.value = height;
    u.light.value = light;
    if (dt < 0 || dt > 0.7) {
      for (const drop of this.buffer) drop.life = 0;
      this.buckets = 0;
      return;
    }
    const drag = 1 - Math.exp(-dt * 2.35);
    for (const d of this.buffer) {
      if (d.life <= d.age) continue;
      d.age += dt;
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      d.y += dt * (d.vy - 4.905 * dt);
      d.vy -= 9.81 * dt;
      d.vx += drag * (wind.x - d.vx);
      d.vz += drag * (wind.z - d.vz);
    }
  }
  emit(
    net: Network,
    center: Pose,
    edge: number,
    index: number,
    speed: number,
    mm: number,
    tyres?: Vehicle["tyres"],
  ) {
    if (
      !this.buckets ||
      Math.abs(speed) < 2.6 ||
      (edge && net.way(edge)[8] < 0)
    )
      return;
    const c = Math.cos(center.yaw),
      s = Math.sin(center.yaw),
      spec = cars[index],
      rand = this.random,
      speedScale = clamp((Math.abs(speed) - 2.6) / 16, 0, 1);
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const along = (i < 2 ? 0.5 : -0.5) * spec.base,
        across = side * (spec.track / 2 + 0.065);
      const x = center.x + c * along - s * across,
        z = center.z + s * along + c * across;
      const h = net.roadHeight({ x, z }, edge);
      const level = tyres?.[i].film ?? mm * (0.51 + 0.49 * pond(x, z));
      if (tyres && tyres[i].hub - tyres[i].roadRise > 0.025) continue;
      const weight = (0.42 + 0.71 * level) * speedScale;
      const n = this.buckets * (2 + 3 * weight) * (tyres ? 1 : 0.4);
      const total = Math.floor(n + rand());
      for (let j = 0; j < total; j++) {
        const d = this.buffer[this.free++ % count];
        const fine = rand() < 0.52;
        const lag = rand() * 0.025 * this.buckets;
        const u = speed * (rand() * 0.52 - 0.11),
          v = side * (0.4 + rand() * (0.65 + speedScale * 1.53));
        const vy = 0.45 + rand() * (0.73 + speedScale * 1.76);
        d.vy = vy - lag * 9.81;
        d.vx = c * u - s * v;
        d.vz = s * u + c * v;
        d.x = x + lag * (d.vx - speed * c) + 0.07 * (rand() - 0.5);
        d.z = z + lag * (d.vz - speed * s) + 0.07 * (rand() - 0.5);
        d.y = h + 0.051 + lag * (vy - lag * 4.905);
        d.age = lag;
        d.life = (2 * vy) / 9.81;
        d.scale = fine ? 0.012 + rand() * 0.029 : 0.12 + rand() * 0.28;
        d.density = (fine ? 0.51 : 0.106) * Math.min(1, weight);
      }
    }
  }
  end(prepare = false) {
    let n = 0;
    for (const d of this.buffer) {
      if (d.age >= d.life) continue;
      const t = d.age / d.life;
      this.xyz.setXYZ(n, d.x, d.y, d.z);
      this.sizes.setXY(n++, d.scale * (1 + t), d.density * (1 - t * t));
    }
    this.mesh.geometry.setDrawRange(0, n);
    // A visible, zero-count draw links the program for each camera
    // target without creating droplets or consuming random numbers.
    this.mesh.visible = n > 0 || prepare;
    if (n) {
      this.xyz.needsUpdate = this.sizes.needsUpdate = true;
    }
    return n;
  }
}
