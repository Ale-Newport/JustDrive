import * as T from "three";
import type { Ghost } from "../../core/fleet.ts";
import { DistantRoad } from "./distant-road.ts";
import { indexRigid } from "./pack-panels.ts";
import { carGlass } from "./glass-faces.ts";
import {
  joinTrafficTrim,
  trafficTrimShader,
  trimName,
} from "./traffic-trim.ts";
import { trafficVisibility } from "./traffic-visibility.ts";
import { trafficModel } from "../../core/contact.ts";
import type { Network, Point, Pose } from "../../core/network.ts";
import type { Participant } from "../../core/traffic.ts";
import type { StreetCar } from "../../core/pavements.ts";
import { cars } from "../../core/vehicle.ts";
import { cabinInsert } from "./cabin-insert.ts";
import { registration, trafficColor, vehicleMesh } from "./car.ts";

// Everything that identifies one car follows from its number.
const serial = (slot: number) => slot + 1000;
const variant = (slot: number) =>
  Math.abs(31 * serial(slot) + 73 * trafficModel(slot));
export const trafficPaint = (slot: number) =>
  trafficColor(trafficModel(slot), variant(slot));

export const trafficCapacity = 36;

// Detailed cars near the player. Cars of the same model share their
// geometry. Each one keeps its own paint, plate, driver and lamps.
export class TrafficCars {
  private templates = new Map<number, T.Group>();
  private occupants = new Map<number, T.BufferGeometry>();
  // Cars outside the detailed radius stay detached. Merely anticipating a
  // car must never affect its visibility, its lights or the LOD hysteresis.
  private pending = new Map<number, T.Group>();
  private rolling: boolean;
  private finish: (car: T.Group) => void;
  constructor(rolling: boolean, finish: (car: T.Group) => void) {
    this.rolling = rolling;
    this.finish = finish;
  }
  private template(slot: number) {
    const index = trafficModel(slot);
    let body = this.templates.get(index);
    if (!body) {
      body = vehicleMesh(
        index,
        true,
        this.rolling,
        serial(slot),
        undefined,
        true,
      );
      joinTrafficTrim(body);
      // Only the rigid parts shared between every instance of a model.
      // Keep the seat and belt geometry private to each passenger.
      body.traverse((o) => {
        if (!(o instanceof T.Mesh) || o.name === "occupied") return;
        // The mould also supplies the parked fleet. Its original vertex
        // order is the address space of parked-detail.bin. Replacing it
        // in place invalidates earlier instances and merges an indexed
        // trim as if every three consecutive vertices made a triangle.
        const source = o.geometry;
        if (!source.index && source.attributes.position.count >= 96) {
          const packed = source.clone();
          indexRigid(packed);
          if (packed.index) o.geometry = packed;
        }
      });
      carGlass(body);
      this.templates.set(index, body);
      const insert = body.getObjectByName("occupied") as T.Mesh;
      this.occupants.set(slot % 24, insert.geometry);
    }
    return body;
  }
  // Body indices repeat every eight slots. The occupant's clothing and
  // skin repeat every eight variants, hair every three. After 24 slots
  // both the model and all colours match. Plates and paint remain unique.
  private occupant(slot: number) {
    const key = slot % 24;
    let geometry = this.occupants.get(key);
    if (!geometry) {
      geometry = cabinInsert(trafficModel(slot), true, variant(slot)).geometry;
      this.occupants.set(key, geometry);
    }
    return geometry;
  }
  async prepare(pause: () => Promise<void>) {
    for (let i = 0; i < 8; i++) {
      if (
        this.occupants.has(i) &&
        this.occupants.has(i + 8) &&
        this.occupants.has(i + 16)
      )
        continue;
      this.template(i);
      for (let slot = i; slot < 24; slot += 8) this.occupant(slot);
      await pause();
    }
  }
  async anticipate(
    player: Pose,
    candidates: readonly Participant[],
    forecast: (slot: number, seconds: number) => Point,
    shown: ReadonlyMap<number, number>,
    upload: (plate: T.Texture) => void,
    pause: () => Promise<void>,
  ) {
    const limit = Math.min(10, trafficCapacity - shown.size);
    if (limit <= this.pending.size) return;
    // Look along the actual circuits, including bends, during a gentle
    // start at 5 m/s. This only ranks loading candidates. The traffic model
    // remains responsible for every pose that reaches the screen.
    const dx = 5 * Math.cos(player.yaw),
      dz = 5 * Math.sin(player.yaw);
    const scores = new Map<number, number>();
    for (const p of candidates) {
      if (
        p.bus !== undefined ||
        p.leg === undefined ||
        p.slot === undefined ||
        shown.has(p.slot) ||
        this.pending.has(p.slot)
      )
        continue;
      const now = Math.hypot(p.x - player.x, p.z - player.z);
      let closest = now;
      for (let seconds = 5; seconds <= 15; seconds += 5) {
        const q = forecast(p.slot, seconds);
        closest = Math.min(
          closest,
          Math.hypot(
            q.x - player.x - seconds * dx,
            q.z - player.z - seconds * dz,
          ),
        );
      }
      if (closest <= 230) scores.set(p.slot, closest + 0.15 * now);
    }
    const order = [...scores].sort((a, b) => a[1] - b[1]);
    let batch = 0;
    for (const [slot] of order) {
      if (this.pending.size >= limit) break;
      this.pending.set(slot, this.create(slot, upload));
      if (++batch % 4 === 0) await pause();
    }
  }
  take(slot: number) {
    const ready = this.pending.get(slot);
    if (!ready) return this.create(slot);
    this.pending.delete(slot);
    return ready;
  }
  // Release the least likely encounters first, before evicting any car
  // seen on the road. Passing zero also cleans up on scene destruction.
  trim(free: number) {
    if (this.pending.size <= free) return;
    for (const [slot, car] of [...this.pending].reverse()) {
      if (this.pending.size <= free) break;
      this.pending.delete(slot);
      this.discard(car);
    }
  }
  create(slot: number, upload?: (plate: T.Texture) => void) {
    const index = trafficModel(slot);
    const car = this.template(slot).clone(),
      own = new Map<T.Material, T.Material>();
    car.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      // The belt draw range and disposal belong to the individual car.
      if (o.name === "occupied") o.geometry = this.occupant(slot).clone();
      let m = own.get(o.material);
      if (!m) {
        m = (o.material as T.Material).clone();
        if (m instanceof T.MeshStandardMaterial) {
          if (m.name === trimName) trafficTrimShader(m);
          if (m.name === "paint") m.color.set(trafficPaint(slot));
          if (m.name === "registration") {
            m.map = registration(index, true, variant(slot));
            upload?.(m.map);
          }
        }
        own.set(o.material, m);
      }
      o.material = m;
    });
    this.finish(car);
    return car;
  }
  // The geometry belongs to the model, except for the people inside.
  discard(car: T.Group) {
    car.removeFromParent();
    car.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      if (o.name === "occupied") o.geometry.dispose();
      const m = o.material as T.MeshStandardMaterial;
      if (m.name === "registration") m.map?.dispose();
      m.dispose();
    });
  }
}

// Merge the vertices that fall in the same cell. At a distance the outline,
// the windows and the lamps are enough.
const cell = [0.13, 0.085, 0.17],
  coarse = [0.3, 0.19, 0.42];
const kinds: Record<string, number> = { head: 1, brake: 2, stop: 2 };
// Simplifying a model takes longer than a frame. It is done once, while the
// drive loads, and shared by the parked cars and the distant ones.
const outlines = new Map<string, T.BufferGeometry>();
function outline(index: number, cell: number[]) {
  const key = index + ":" + cell;
  let g = outlines.get(key);
  if (!g) outlines.set(key, (g = simplify(index, cell)));
  return g;
}
export async function prepareOutlines(pause: () => Promise<void>) {
  for (const index of cars.keys())
    for (const size of [cell, coarse]) {
      if (outlines.has(index + ":" + size)) continue;
      outline(index, size);
      await pause();
    }
}
function simplify(index: number, cell: number[]) {
  const g = vehicleMesh(index, true, false, 0, undefined, true),
    found = new Map<string, number>(),
    position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    kind: number[] = [],
    triangles: number[] = [],
    seen = new Set<string>();
  g.updateMatrixWorld(true);
  const p = new T.Vector3(),
    n = new T.Vector3();
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    if (["registration", "reflector", "fog", "upholstery"].includes(m.name))
      return;
    const pos = o.geometry.getAttribute("position"),
      nor = o.geometry.getAttribute("normal"),
      rgb = o.geometry.getAttribute("color");
    const paint = m.name === "paint",
      type = kinds[m.name] ?? 0;
    const order = o.geometry.index;
    const count = order?.count ?? pos.count;
    const corner = (j: number) => {
      const i = order ? order.getX(j) : j;
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      n.fromBufferAttribute(nor, i).transformDirection(o.matrixWorld);
      const c = m.name === "glazing" ? new T.Color(0x0c1216) : m.color,
        key = [
          Math.round(p.x / cell[0]),
          Math.round(p.y / cell[1]),
          Math.round(p.z / cell[2]),
          paint ? "p" : type || m.name === "glazing" ? m.name : c.getHex(),
        ].join();
      let v = found.get(key);
      if (v === undefined) {
        v = position.length / 3;
        found.set(key, v);
        position.push(p.x, p.y, p.z);
        normal.push(0, 0, 0);
        if (paint) color.push(1, 1, 1);
        else if (rgb) color.push(rgb.getX(i), rgb.getY(i), rgb.getZ(i));
        else color.push(c.r, c.g, c.b);
        kind.push(paint ? 3 : type);
      }
      normal[3 * v] += n.x;
      normal[3 * v + 1] += n.y;
      normal[3 * v + 2] += n.z;
      return v;
    };
    for (let j = 0; j < count; j += 3) {
      const t = [corner(j), corner(j + 1), corner(j + 2)];
      if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue;
      const key = [...t].sort((a, b) => a - b).join();
      if (seen.has(key)) continue;
      seen.add(key);
      triangles.push(...t);
    }
  });
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.geometry.dispose();
    o.material.map?.dispose();
    o.material.dispose();
  });
  const res = new T.BufferGeometry();
  res.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  res.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  res.normalizeNormals();
  res.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  res.setAttribute("kind", new T.Float32BufferAttribute(kind, 1));
  res.setIndex(triangles);
  return res;
}

// One draw call for all the cars of a model. `kind` separates the paint,
// which belongs to each car, from the trim and the lamps.
function instances(
  index: number,
  capacity: number,
  lamps: { value: number },
  size = cell,
) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.42,
    roughness: 0.34,
    side: T.DoubleSide,
  });
  material.name = "distant";
  material.customProgramCacheKey = () => "distant-cars";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.carLamps = lamps;
    shader.vertexShader =
      "attribute float kind; varying float carKind;\n" +
      shader.vertexShader.replace(
        "#include <color_vertex>",
        `#include <color_vertex>
         carKind=kind;
         #ifdef USE_INSTANCING_COLOR
           vColor.rgb=kind>2.5?instanceColor.rgb:color.rgb;
         #endif`,
      );
    shader.fragmentShader =
      "uniform float carLamps; varying float carKind;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         if(carKind>.5&&carKind<1.5)totalEmissiveRadiance+=vec3(1.,.96,.88)*2.6*carLamps;
         if(carKind>1.5&&carKind<2.5)totalEmissiveRadiance+=vec3(1.,.03,.01)*.6*carLamps;`,
      );
  };
  const mesh = new T.InstancedMesh(outline(index, size), material, capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0, new T.Color());
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.count = 0;
  return mesh;
}

// Cars parked along the streets. The nearest ones keep every detail.
const detailed = 27,
  rowReach = 135;
export class StreetRows {
  readonly root = new T.Group();
  private tiers: Map<number, T.InstancedMesh>[] = [new Map(), new Map()];
  private close = new Map<StreetCar, T.Group>();
  private matrices = new WeakMap<StreetCar, T.Matrix4>();
  private paints = new WeakMap<StreetCar, T.Color>();
  private off = { value: 0 };
  private at = { x: Infinity, z: Infinity, version: -1 };
  constructor() {
    this.root.name = "Coches aparcados en la calle";
  }
  update(
    world: { net: Network; rowsVersion: number; parkedNear: ParkedNear },
    p: Point,
    create: (car: StreetCar) => T.Group,
    discard: (car: T.Group) => void,
  ) {
    const { at } = this;
    if (
      at.version === world.rowsVersion &&
      Math.hypot(p.x - at.x, p.z - at.z) < 4
    )
      return;
    this.at = { x: p.x, z: p.z, version: world.rowsVersion };
    for (const tier of this.tiers)
      for (const mesh of tier.values()) mesh.count = 0;
    const list = world
      .parkedNear(p, rowReach)
      .map((car) => ({ car, d: Math.hypot(car.x - p.x, car.z - p.z) }))
      .sort((a, b) => a.d - b.d);
    const keep = new Set<StreetCar>();
    for (const [n, { car, d }] of list.entries()) {
      if (d > rowReach) break;
      if (n < 14 && d < detailed + (this.close.has(car) ? 4 : 0)) {
        keep.add(car);
        if (!this.close.has(car)) {
          const model = create(car);
          this.close.set(car, model);
          this.root.add(model);
        }
        continue;
      }
      const far = Number(d > 62),
        tier = this.tiers[far];
      let mesh = tier.get(car.index);
      if (!mesh) {
        mesh = instances(car.index, 90, this.off, far ? coarse : cell);
        mesh.castShadow = !far;
        tier.set(car.index, mesh);
        this.root.add(mesh);
      }
      if (mesh.count === 90) continue;
      let matrix = this.matrices.get(car);
      if (!matrix) {
        const o = new T.Object3D(),
          plane = world.net.contactPlane(car, 0, {
            ...cars[car.index],
            staticFront: 0.5,
          });
        o.position.set(car.x, world.net.roadHeight(car, 0) + 0.021, car.z);
        o.rotation.set(
          Math.atan(plane.grade),
          -car.yaw - Math.PI / 2,
          Math.atan(plane.bank),
          "YXZ",
        );
        o.updateMatrix();
        this.matrices.set(car, (matrix = o.matrix));
        const serial = Math.round(car.x * 11 + car.z * 23);
        this.paints.set(
          car,
          new T.Color(
            trafficColor(car.index, Math.abs(31 * serial + 73 * car.index)),
          ),
        );
      }
      mesh.setMatrixAt(mesh.count, matrix);
      mesh.setColorAt(mesh.count++, this.paints.get(car)!);
    }
    for (const [car, model] of this.close)
      if (!keep.has(car)) {
        discard(model);
        this.close.delete(car);
      }
    for (const tier of this.tiers)
      for (const mesh of tier.values()) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
  }
}
type ParkedNear = (p: Point, reach: number) => StreetCar[];

const capacity = 48;
// Cars out of reach of the detailed models: one draw call for each model.
export class DistantCars {
  private road = new DistantRoad();
  readonly root = new T.Group();
  private meshes = new Map<number, T.InstancedMesh>();
  private store = new Map<T.InstancedMesh, () => void>();
  private lamps = { value: 0 };
  private dummy = new T.Object3D();
  private paint = new T.Color();
  private paints = new Map<number, string>();
  // Two pairs of lamps stay visible at night when the car is a few pixels.
  private glow: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  constructor() {
    this.root.name = "Coches lejanos";
    this.dummy.rotation.order = "YXZ";
    const g = new T.BufferGeometry(),
      total = capacity * 8 * 4;
    for (const [name, size] of [
      ["position", 3],
      ["facing", 3],
      ["tail", 1],
    ] as const)
      g.setAttribute(
        name,
        new T.BufferAttribute(new Float32Array(total * size), size).setUsage(
          T.DynamicDrawUsage,
        ),
      );
    this.glow = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { reach: { value: 900 }, scale: { value: 1 } },
        vertexShader: `
          attribute vec3 facing; attribute float tail;
          uniform float scale; varying vec3 shade;
          void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            vec3 f=normalize((modelViewMatrix*vec4(facing,0.)).xyz);
            float d=length(p.xyz), aim=max(0.,dot(f,-p.xyz/d));
            float power=tail>.5?.36*smoothstep(0.,.35,aim):1.5*pow(aim,3.);
            shade=(tail>.5?vec3(1.,.05,.02):vec3(1.,.95,.84))*power
              *smoothstep(45.,130.,d)*(1.-smoothstep(650.,900.,d));
            gl_PointSize=scale*clamp((tail>.5?210.:390.)/d,1.5,5.);
            gl_Position=projectionMatrix*p;
          }`,
        fragmentShader: `
          varying vec3 shade;
          void main(){
            float r=length(gl_PointCoord-.5)*2.;
            if(r>1.)discard;
            gl_FragColor=vec4(shade*pow(1.-r,1.4),1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.glow.frustumCulled = false;
    this.glow.name = "Luces de los coches lejanos";
    this.root.add(this.glow);
  }
  private mesh(index: number) {
    let mesh = this.meshes.get(index);
    if (mesh) return mesh;
    mesh = instances(index, capacity, this.lamps);
    this.store.set(mesh, trafficVisibility(mesh));
    this.meshes.set(index, mesh);
    this.root.add(mesh);
    return mesh;
  }
  // Compile and upload before the first frame.
  prepare() {
    for (let slot = 0; slot < 8; slot++) this.mesh(trafficModel(slot));
  }
  update(
    net: Network,
    list: Ghost[],
    eye: Point,
    timetable: number,
    lights: boolean,
    scale: number,
  ) {
    this.lamps.value = lights ? 1 : 0;
    this.glow.visible = lights;
    this.glow.material.uniforms.scale.value = scale;
    for (const mesh of this.meshes.values()) mesh.count = 0;
    const { dummy } = this,
      g = this.glow.geometry,
      at = g.getAttribute("position") as T.BufferAttribute,
      facing = g.getAttribute("facing") as T.BufferAttribute,
      tail = g.getAttribute("tail") as T.BufferAttribute;
    let points = 0;
    this.road.begin(net);
    for (let j = 0; j < list.length; j++) {
      const p = list[j];
      const index = trafficModel(p.slot),
        mesh = this.mesh(index),
        s = cars[index],
        i = mesh.count;
      if (i === capacity) continue;
      this.road.place(p, eye, j < timetable);
      const { grade, height } = this.road;
      dummy.position.set(p.x, height + 0.021, p.z);
      dummy.rotation.set(Math.atan(grade), -p.yaw - Math.PI / 2, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      let paint = this.paints.get(p.slot);
      if (!paint)
        this.paints.set(p.slot, (paint = String(trafficPaint(p.slot))));
      mesh.setColorAt(i, this.paint.set(paint));
      mesh.count = i + 1;
      if (!lights) continue;
      const cos = Math.cos(p.yaw),
        sin = Math.sin(p.yaw);
      for (const end of [1, -1])
        for (const side of [-1, 1]) {
          const u = (end * s.length) / 2 + 0.05 * end,
            v = side * s.width * 0.37;
          at.setXYZ(
            points,
            p.x + u * cos - v * sin,
            dummy.position.y + 0.68 + grade * u,
            p.z + u * sin + v * cos,
          );
          facing.setXYZ(points, end * cos, 0, end * sin);
          tail.setX(points++, end < 0 ? 1 : 0);
        }
    }
    g.setDrawRange(0, points);
    if (points) for (const a of [at, facing, tail]) a.needsUpdate = true;
    for (const mesh of this.meshes.values()) {
      mesh.visible = mesh.count > 0;
      this.store.get(mesh)!();
    }
  }
}
