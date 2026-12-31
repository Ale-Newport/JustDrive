import * as T from "three";
import {
  clamp,
  type Network,
  type Pose,
  type RoadPlane,
} from "../../core/network.ts";
import { footprintScale } from "../../core/paint-area.ts";
import { cars, tyreClearance, type Vehicle } from "../../core/vehicle.ts";

type Spec = Pick<(typeof cars)[number], "wheel" | "tread" | "staticFront"> & {
  mass?: number;
};
const tau = Math.PI * 2;

// The tyre's free radius also remains the effective rolling radius used
// in the transmission. The loaded radius is a separate geometric length.
// The chord has the same length as the patch sampled across road markings.
// Continue towards zero at lift-off, below the map sampler's lower bound.
export function flatten(s: Spec, load: number, nominal: number) {
  if (!(load > 0) || !(nominal > 0)) return 0;
  const scale =
    load < 0.49 * nominal
      ? Math.sqrt(load / nominal)
      : footprintScale(load, nominal);
  const half = 0.35 * s.tread * scale;
  return s.wheel - Math.sqrt(s.wheel ** 2 - half ** 2);
}

// Cross section in fractions of tread width and free radius. Model the
// bead, convex sidewalls, rounded shoulders and four recessed water channels.
const side = [
  [0.058, 1],
  [0.064, 0.996],
  [0.07, 0.978],
  [0.094, 0.978],
  [0.1, 0.997],
  [0.106, 1],
  [0.287, 1],
  [0.293, 0.996],
  [0.3, 0.978],
  [0.323, 0.978],
  [0.33, 0.996],
  [0.337, 1],
  [0.457, 1],
  [0.489, 0.998],
  [0.516, 0.989],
  [0.538, 0.969],
  [0.551, 0.939],
  [0.56, 0.89],
  [0.56, 0.846],
  [0.552, 0.804],
  [0.535, 0.751],
  [0.522, 0.74],
  [0.51, 0.721],
  [0.47, 0.714],
];
const section = [
  ...side
    .slice()
    .reverse()
    .map(([x, r]) => [-x, r]),
  ...side,
];
const rings = 80;
const stride = section.length;
const textureWidth = 1024,
  textureHeight = 192;
let mould: T.DataTexture | undefined;
function rubberMap() {
  if (!mould) {
    // Deterministic tread cuts and moulded rings. Wrapping the UVs allows
    // the rubber to rotate through a contact shape fixed to the knuckle.
    const pixel = new Uint8Array(textureWidth * textureHeight * 4);
    for (let i = 0; i < textureHeight; i++) {
      const t = (i + 0.5) / textureHeight,
        s = Math.abs(2 * t - 1);
      const k = Math.min(stride - 2, Math.floor(t * (stride - 1)));
      const x = Math.abs(
        T.MathUtils.lerp(
          section[k][0],
          section[k + 1][0],
          t * (stride - 1) - k,
        ),
      );
      for (let j = 0; j < textureWidth; j++) {
        const a = j / textureWidth;
        const hash =
          ((Math.imul(i + 197, 2654435761) ^ Math.imul(j + 13, 2137218329)) >>>
            24) /
          255;
        const h = Math.abs(
          ((a * 64 +
            (t < 0.5 ? 0.24 : 0.63) +
            x * 1.25 +
            0.11 * Math.sin(16 * x)) %
            1) -
            0.5,
        );
        let shade = 33 + hash * 6;
        if (s < 0.65) {
          if ((x > 0.065 && x < 0.101) || (x > 0.29 && x < 0.33)) shade *= 0.36;
          if (x > 0.11 && h < (x > 0.33 ? 0.088 : 0.05)) shade *= 0.39;
          else if (x > 0.11 && h < 0.11) shade *= 1.24;
          if (x < 0.28 && Math.abs(h - 0.36) < 0.021) shade *= 0.67;
        } else {
          shade *= 0.79;
          if (s < 0.7 && h < 0.088) shade *= 0.58;
          if (Math.abs(s - 0.72) < 0.009 || Math.abs(s - 0.87) < 0.01)
            shade *= 1.36;
          if (
            s > 0.747 &&
            s < 0.848 &&
            (a * 8) % 1 < 0.265 &&
            (a * 192) % 1 < 0.52
          )
            shade *= 1.24;
        }
        pixel.set(
          [shade, shade + 1, shade + 3, 255],
          (i * textureWidth + j) * 4,
        );
      }
    }
    mould = new T.DataTexture(pixel, textureWidth, textureHeight);
    mould.wrapS = T.RepeatWrapping;
    mould.magFilter = T.LinearFilter;
    mould.minFilter = T.LinearMipMapLinearFilter;
    mould.generateMipmaps = true;
    mould.anisotropy = 4;
    mould.colorSpace = T.SRGBColorSpace;
  }
  const tex = mould.clone();
  tex.needsUpdate = true;
  return tex;
}

// Only the contact arc needs updates. Use actual vertices for the silhouette,
// the depth prepass and all shadow views. The rim and rotor stay circular.
type Sector = { start: number; c: number; s: number; flat: number };
export class Casing extends T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> {
  depth = 0;
  private readonly radius: number;
  private readonly width: number;
  private readonly nominal: number;
  private readonly spec: Spec;
  private readonly sectors: Sector[] = [];
  private readonly cross: {
    x: number;
    r: number;
    nx: number;
    nr: number;
    wall: number;
    face: number;
  }[] = [];
  constructor(spec: Spec, front: boolean, beadRadius?: number) {
    const geom = new T.BufferGeometry();
    super(
      geom,
      new T.MeshStandardMaterial({
        map: rubberMap(),
        metalness: 0.012,
        roughness: 0.84,
      }),
    );
    this.name = "casing";
    this.spec = spec;
    // Coaches expose load ratios, avoiding a fictitious passenger mass.
    this.nominal =
      spec.mass === undefined
        ? 1
        : (spec.mass *
            9.81 *
            (front ? spec.staticFront : 1 - spec.staticFront)) /
          2;
    this.castShadow = this.receiveShadow = true;
    this.width = spec.tread;
    this.radius = spec.wheel;
    // Match the bead to the pressed-steel rim. Only the inner sidewall
    // changes. The five tread ribs keep their free rolling radius.
    const profile =
      beadRadius === undefined
        ? section
        : section.map(([x, r]) => [
            x,
            r +
              Math.max(0, (0.846 - r) / (0.846 - 0.714)) *
                (beadRadius / spec.wheel - 0.714),
          ]);
    this.cross = profile.map(([x, r], j) => {
      const [a, b] = profile[Math.max(0, j - 1)],
        [u, v] = profile[Math.min(stride - 1, j + 1)];
      const dx = (u - a) * this.width,
        dr = (v - b) * this.radius;
      const len = Math.hypot(dx, dr);
      const face = clamp((r - 0.77) / 0.204, 0, 1);
      return {
        x: x * this.width,
        r: r * this.radius,
        nx: -dr / len,
        nr: dx / len,
        wall: Math.sign(x) * Math.sin(face * Math.PI),
        face,
      };
    });
    const pos = new T.BufferAttribute(
      new Float32Array((rings + 1) * stride * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
    const normals = new T.BufferAttribute(
      new Float32Array(pos.array.length),
      3,
    ).setUsage(T.DynamicDrawUsage);
    const uv = new T.BufferAttribute(
      new Float32Array((rings + 1) * stride * 2),
      2,
    );
    const ids: number[] = [];
    geom.setAttribute("position", pos);
    geom.setAttribute("normal", normals);
    geom.setAttribute("uv", uv);
    for (let i = 0; i <= rings; i++) {
      // More angular samples near the footprint. Put the UV seam at the top.
      const a = tau * (i / rings - 0.5);
      const angle = a - 0.64 * Math.sin(a);
      const row = {
        start: i * stride,
        c: Math.cos(angle),
        s: Math.sin(angle),
        flat: -1,
      };
      if (row.c > 0.7) this.sectors.push(row);
      this.shapeRow(row);
      for (let j = 0; j < stride; j++) {
        const k = i * stride + j;
        uv.setXY(k, angle / tau + 0.5, j / (stride - 1));
        if (j && i)
          ids.push(k - stride - 1, k - stride, k, k, k - 1, k - stride - 1);
      }
    }
    geom.setIndex(ids);
    geom.computeBoundingSphere();
  }
  private shapeRow(row: Sector) {
    const { start, c, s } = row;
    const inset = this.depth - this.radius * (1 - c);
    const bulge = this.depth * 0.38 * Math.max(0, (c - 0.7) / 0.3) ** 2;
    const lift = Math.max(0, inset);
    const pos = this.geometry.attributes.position.array;
    for (let j = 0, k = start * 3; j < stride; j++, k += 3) {
      const { x, r, wall, face } = this.cross[j];
      pos[k] = x + wall * bulge;
      pos[k + 1] = -c * r + lift * face;
      pos[k + 2] = s * r;
    }
    // Outside the 4 mm transition from the arc to the contact patch,
    // a change of wheel load moves the sidewall but leaves the normal
    // of every vertex on this row unchanged.
    const flat = clamp(0.5 + inset / 0.004, 0, 1);
    if (row.flat === flat) return false;
    row.flat = flat;
    const normals = this.geometry.attributes.normal.array;
    for (let j = 0, k = start * 3; j < stride; j++, k += 3) {
      const { nx, nr, face } = this.cross[j];
      const ny = -nr * (c + (1 - c) * face * flat),
        nz = nr * s * (1 - flat * face);
      const den = 1 / Math.hypot(nx, ny, nz);
      normals[k] = nx * den;
      normals[k + 1] = ny * den;
      normals[k + 2] = nz * den;
    }
    return true;
  }
  roll(angle: number, load: number) {
    this.material.map!.offset.x = -angle / tau;
    const depth = flatten(this.spec, load, this.nominal);
    if (Math.abs(depth - this.depth) < 1e-6) return;
    this.depth = depth;
    let first = Infinity,
      last = -1;
    for (const row of this.sectors)
      if (this.shapeRow(row)) {
        first = Math.min(first, row.start);
        last = row.start + stride;
      }
    const position = this.geometry.attributes.position as T.BufferAttribute;
    position.clearUpdateRanges();
    position.addUpdateRange(
      this.sectors[0].start * 3,
      this.sectors.length * stride * 3,
    );
    position.needsUpdate = true;
    if (last < 0) return;
    const normal = this.geometry.attributes.normal as T.BufferAttribute;
    let low = first * 3,
      high = last * 3;
    // The car may have been outside the frustum on previous frames.
    // Include all pending rows until the renderer consumes the range.
    for (const range of normal.updateRanges) {
      low = Math.min(low, range.start);
      high = Math.max(high, range.start + range.count);
    }
    normal.clearUpdateRanges();
    normal.addUpdateRange(low, high - low);
    normal.needsUpdate = true;
  }
}

// Solve the height along the suspension axis, with the road normal
// expressed in the pitched and rolled frame. The axle locations and
// roadHeight queries stay in the same horizontal frame as contactPlane.
export function wheelSeat(model: T.Group) {
  const vertical = new T.Vector3(0, 1, 0),
    up = new T.Vector3(),
    normal = new T.Vector3();
  const inv = new T.Quaternion().setFromEuler(
    new T.Euler(-model.rotation.x, 0, -model.rotation.z, "ZXY"),
  );
  const orient = new T.Quaternion();
  return (
    knuckle: T.Object3D,
    u: number,
    v: number,
    grade: number,
    bank: number,
    road: number,
    radius: number,
    steer: number,
  ) => {
    up.set(-bank, 1, grade).normalize();
    normal.copy(up).applyQuaternion(inv);
    orient.setFromUnitVectors(vertical, normal);
    const distance =
      up.y * (model.position.y - road + grade * u + bank * v) +
      normal.x * v -
      normal.z * u;
    knuckle.rotation.set(0, -steer, 0);
    knuckle.quaternion.premultiply(orient);
    return (radius - distance) / normal.y;
  };
}

export function seatWheels(
  model: T.Group,
  net: Network,
  car: Vehicle,
  center: Pose,
  edge: number,
  plane: RoadPlane,
) {
  const s = cars[car.index],
    cos = Math.cos(car.yaw),
    sin = Math.sin(car.yaw);
  const seat = wheelSeat(model);
  for (const node of model.children) {
    if (!node.name.startsWith("tyre")) continue;
    const j = Number(node.name[4]);
    const t = car.tyres?.[j];
    const knuckle = node.children[0];
    const casing = knuckle.children[1] as Casing;
    const u = (j < 2 ? 0.5 : -0.5) * s.base,
      v = (j % 2 ? 0.5 : -0.5) * s.track;
    const point = {
      x: center.x + cos * u - sin * v,
      z: center.z + sin * u + cos * v,
    };
    const patch = plane.patches?.[j];
    const grade = plane.grade + (patch?.grade ?? 0),
      bank = plane.bank + (patch?.bank ?? 0);
    const road =
      net.roadHeight(point, edge) + (patch?.height ?? t?.profile ?? 0);
    const gap = t ? tyreClearance(t) : 0;
    const height = seat(
      knuckle,
      u,
      v,
      grade,
      bank,
      road,
      s.wheel - casing.depth + gap,
      t?.steer ?? 0,
    );
    const rest = node.userData.rest * model.scale.y;
    node.position.y =
      (rest + clamp(height - rest, -0.115, 0.115)) / model.scale.y;
  }
}
