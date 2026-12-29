import * as T from "three";
import {
  clamp,
  rng,
  type Network,
  type Point,
  type Pose,
  type RoadPlane,
} from "../../core/network.ts";
import { cars, tyreClearance, type Vehicle } from "../../core/vehicle.ts";
import type { WheelWake } from "../../core/wheel-wake.ts";
import { filmSetting, wheelFilm } from "../../core/water.ts";
import { coachPlane } from "../../core/coach-contact.ts";
import { footprintScale } from "../../core/paint-area.ts";
import { busBody } from "../../core/bus-body.ts";
import { tyrePath } from "../../core/traffic-ride.ts";
import type { Coach } from "../../core/transit.ts";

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
// Fine suspended water outlasts the large ballistic drops. Keep a
// bounded trail in world space so a turn, lane change or stopped bus
// never teleports its plume onto a following windscreen.
type Parcel = {
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  start: number;
  amount: number;
};
const linger = 2.4,
  damping = 2.35;
// Under piecewise constant air velocity w, dv/dt = damping*(w-v).
// Keep terminal velocity between frames so a gust cannot instantaneously
// reverse old droplets. The same integral applies to a partial birth frame.
function advect(
  p: Pick<Parcel, "x" | "z" | "vx" | "vz">,
  wind: Point,
  dt: number,
  drag = -Math.expm1(-damping * dt),
) {
  p.x += wind.x * dt + ((p.vx - wind.x) * drag) / damping;
  p.z += wind.z * dt + ((p.vz - wind.z) * drag) / damping;
  p.vx += drag * (wind.x - p.vx);
  p.vz += drag * (wind.z - p.vz);
}

export class Spray {
  wake?: WheelWake;
  private free = 0;
  private clock = -1;
  private air: Point = { x: 0, z: 0 };
  private plume: Parcel[] = [];
  private lastParcel = 0;
  // A glass sampler at bonnet height. Intensity is a visual approximation,
  // not a water depth or a visibility distance used by the traffic rules.
  exposure(x: number, z: number, ground: number) {
    let sum = 0;
    for (const p of this.plume) {
      const t = this.clock - p.start;
      if (t < 0 || t >= linger || Math.abs(ground - p.y) > 2) continue;
      const dx = x - p.x,
        dz = z - p.z;
      const radius = 0.49 + 0.94 * t;
      const d2 = (dx * dx + dz * dz) / (radius * radius);
      if (d2 > 12) continue;
      sum +=
        (p.amount *
          Math.exp(-0.5 * d2) *
          (1 - t / linger) *
          Math.min(1, t / 0.42)) /
        radius;
    }
    // Independent encounters overlap. Keep contrast between two dense
    // trails instead of clipping the whole glass at one deposition unit.
    return -Math.expm1(-sum);
  }
  private buckets = 0;
  private birthWindow = 0;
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
    this.air = wind;
    this.buckets = Math.max(
      0,
      Math.min(
        6,
        Math.floor(t * 40) - Math.floor((this.clock < 0 ? t : this.clock) * 40),
      ),
    );
    this.clock = t;
    this.birthWindow = Math.min(dt, this.buckets * 0.025);
    const u = this.mesh.material.uniforms;
    u.height.value = height;
    u.light.value = light;
    if (dt < 0 || dt > 0.7) {
      for (const drop of this.buffer) drop.life = 0;
      this.buckets = 0;
      this.plume.length = this.lastParcel = 0;
      return;
    }
    // Integrate linear drag exactly, even when frames are irregular.
    const drag = -Math.expm1(-dt * damping);
    if (dt > 0)
      for (const p of this.plume)
        if (t - p.start < linger) advect(p, wind, dt, drag);
    for (const d of this.buffer) {
      if (d.life <= d.age) continue;
      d.age += dt;
      advect(d, wind, dt, drag);
      d.y += dt * (d.vy - 4.905 * dt);
      d.vy -= 9.81 * dt;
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
    steer = 0,
    plane?: RoadPlane,
  ) {
    this.release(
      net,
      center,
      edge,
      cars[index],
      speed,
      mm,
      steer,
      tyres,
      plane,
    );
  }
  emitCoach(net: Network, actor: Coach, mm: number, plane?: RoadPlane) {
    if (!this.buckets || Math.abs(actor.v) < 2.6 || !filmSetting(mm)) return;
    this.release(
      net,
      actor,
      actor.edge,
      busBody,
      actor.v,
      mm,
      actor.steer,
      undefined,
      plane ?? coachPlane(net, actor),
      actor.loadRatios,
    );
  }
  private release(
    net: Network,
    center: Pose,
    edge: number,
    spec: typeof busBody,
    speed: number,
    mm: number,
    steer: number,
    tyres?: Vehicle["tyres"],
    plane?: RoadPlane,
    ratios?: readonly number[],
  ) {
    if (!this.buckets || Math.abs(speed) < 2.6 || !filmSetting(mm)) return;
    const c = Math.cos(center.yaw),
      s = Math.sin(center.yaw),
      rand = this.random;
    // The actor transform is midway between axles. contactPlane normally
    // receives a car's centre of mass, so centre the axle offsets too.
    const curvature = Math.tan(steer) / spec.base;
    const wheels = Array.from({ length: 4 }, (_, j) =>
      tyrePath(spec, j, curvature),
    );
    const road =
      plane ??
      net.contactPlane({ ...center, tyres: wheels }, edge, {
        ...spec,
        staticFront: 0.5,
      });
    for (let i = 0; i < 4; i++) {
      const tyre = tyres?.[i];
      const ratio = ratios?.[i] ?? 1;
      if (ratio <= 0) continue;
      if (tyre && (tyreClearance(tyre) > 0 || tyre.load <= 0)) continue;
      const side = i % 2 ? 1 : -1;
      const along = (i < 2 ? 0.5 : -0.5) * spec.base,
        across = (side * spec.track) / 2;
      const x = center.x + c * along - s * across,
        z = center.z + s * along + c * across;
      const patch = road.patches?.[i];
      const yaw = center.yaw + (tyre?.steer ?? wheels[i].steer);
      let level =
        tyre?.film ??
        wheelFilm(
          mm,
          patch,
          road.grade,
          road.bank,
          x,
          z,
          yaw,
          spec.tread,
          footprintScale(ratio, 1),
        );
      if (!(level > 0)) continue;
      const h = net.roadHeight({ x, z }, edge) + (patch?.rise ?? 0);
      if (!tyre && this.wake)
        level *= this.wake.remaining(
          x,
          z,
          yaw,
          spec.tread,
          footprintScale(ratio, 1),
          h,
        );
      const dx = Math.cos(yaw),
        dz = Math.sin(yaw);
      const rolling =
        (speed * wheels[i].scale) / Math.hypot(1, (curvature * spec.base) / 2);
      if (i >= 2 && spec === busBody && rolling > 4) {
        const rate = clamp((rolling - 4) / 8, 0, 1) * clamp(level / 1.7, 0, 1);
        for (let j = 0; j < this.buckets; j++) {
          const start = (Math.floor(this.clock * 40) - j) / 40,
            lag = this.clock - start;
          const amount = (rate * rolling) / 40;
          const parcel = {
            x: x - c * rolling * lag,
            z: z - s * rolling * lag,
            y: h,
            vx: dx * rolling * 0.14,
            vz: dz * rolling * 0.14,
            start,
            amount,
          };
          advect(parcel, this.air, lag);
          this.plume[this.lastParcel++ % 768] = parcel;
        }
      }
      const speedScale = clamp((Math.abs(rolling) - 2.6) / 16, 0, 1);
      const weight = (0.42 + 0.71 * level) * speedScale;
      const n =
        this.buckets *
        (2 + 3 * weight) *
        (tyres ? 1 : spec === busBody ? 0.78 : 0.4);
      const total = Math.floor(n + rand());
      for (let j = 0; j < total; j++) {
        const d = this.buffer[this.free++ % count];
        const fine = rand() < 0.52;
        const lag = rand() * this.birthWindow;
        const u = rolling * (rand() * 0.52 - 0.11),
          v = side * (0.4 + rand() * (0.65 + speedScale * 1.53));
        const vy = 0.45 + rand() * (0.73 + speedScale * 1.76);
        // Release at the outer shoulder behind the rotating contact patch.
        const lateral = side * spec.tread * (0.27 + rand() * 0.23);
        const back = Math.sign(rolling) * spec.wheel * 0.34;
        d.vx = dx * u - dz * v;
        d.vz = dz * u + dx * v;
        const ox = -lag * rolling * dx - dz * lateral - dx * back;
        const oz = -lag * rolling * dz + dx * lateral - dz * back;
        const gx = c * road.grade - s * road.bank,
          gz = s * road.grade + c * road.bank;
        d.vy = vy + gx * d.vx + gz * d.vz;
        d.x = x + ox;
        d.z = z + oz;
        d.y = h + 0.051 + ox * gx + oz * gz + lag * (d.vy - lag * 4.905);
        d.vy -= lag * 9.81;
        advect(d, this.air, lag);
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
