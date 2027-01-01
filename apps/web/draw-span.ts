import * as T from "three";

// Clip the ends of each draw and long hidden runs of street. Triangles
// keep their exact source order, indices, normals, materials and UVs.
// The boxes refer to object coordinates, including the floating origin.
export type Strip = { start: number; end: number; boxes: T.Box3[] };
const margin = 0.25;
// The first and last visible triangles of a street can be separated by
// whole blocks of pavement. A single box around a bend may cross the
// view even when both branches are outside. Descend to fine-grained
// boxes at each end and use coarser blocks to skip gaps in the middle.
class StreetRange {
  private levels: Float32Array[] = [];
  private box = new T.Box3();
  private count: number;
  constructor(g: T.BufferGeometry) {
    const p = g.attributes.position,
      ids = g.index?.array;
    this.count = ids?.length ?? p.count;
    if (this.count >= 3 * 4096)
      for (let i = 0; i < this.count; i += 3 * 1536)
        this.runs.push({ start: 0, count: 0, materialIndex: 0 });
    let data = new Float32Array(6 * Math.ceil(this.count / 24));
    const point = new T.Vector3(),
      box = this.box;
    for (let i = 0, j = 0; i < this.count; i += 24, j += 6) {
      box.makeEmpty();
      const end = Math.min(this.count, i + 24);
      for (let k = i; k < end; k++)
        box.expandByPoint(point.fromBufferAttribute(p, ids ? ids[k] : k));
      // Include a little more than the standard margin for Float32
      // rounding at the island's largest projected coordinates.
      box.expandByScalar(margin + 0.01);
      box.min.toArray(data, j);
      box.max.toArray(data, j + 3);
    }
    this.levels.push(data);
    while (data.length > 48) {
      const parent = new Float32Array(6 * Math.ceil(data.length / 48));
      for (let i = 0, j = 0; i < data.length; i += 48, j += 6) {
        box.makeEmpty();
        const end = Math.min(data.length, i + 48);
        for (let k = i; k < end; k += 6) {
          box.min.min(point.fromArray(data, k));
          box.max.max(point.fromArray(data, k + 3));
        }
        box.min.toArray(parent, j);
        box.max.toArray(parent, j + 3);
      }
      this.levels.push(parent);
      data = parent;
    }
  }

  // Keep the first run in the ordinary draw. Additional calls only
  // pay off for long invisible stretches in the middle of a sector.
  // Never split a shadow pass or a wet-road capture.
  runs: T.GeometryGroup[] = [];
  extra = 0;
  split(
    g: T.BufferGeometry,
    bounds: T.Frustum,
    eye: T.Vector3,
    radius: number,
  ) {
    const { start, count } = g.drawRange;
    if (count < 3 * 4096) return;
    const blocks = this.levels[2];
    if (!blocks) return;
    const stride = 3 * 512,
      end = start + count;
    let at = Math.floor(start / stride) + 1,
      last = Math.floor((end - 1) / stride);
    let next = start;
    while (at < last) {
      if (this.hits(blocks, at, bounds, eye, radius)) {
        at++;
        continue;
      }
      const from = at++;
      while (at < last && !this.hits(blocks, at, bounds, eye, radius)) at++;
      if (at - from < 3) continue;
      if (next === start) g.setDrawRange(start, from * stride - start);
      else this.runs[this.extra - 1].count = from * stride - next;
      next = at * stride;
      const run = this.runs[this.extra++];
      run.start = next;
      run.count = end - next;
    }
  }

  private hits(
    level: Float32Array,
    n: number,
    bounds: T.Frustum,
    eye: T.Vector3,
    radius: number,
  ) {
    const box = this.box;
    box.min.fromArray(level, 6 * n);
    box.max.fromArray(level, 6 * n + 3);
    return (
      bounds.intersectsBox(box) &&
      (!Number.isFinite(radius) || box.distanceToPoint(eye) <= radius)
    );
  }
  select(
    g: T.BufferGeometry,
    bounds: T.Frustum,
    eye: T.Vector3,
    radius: number,
  ) {
    let lo = 0,
      hi = Infinity;
    for (let i = this.levels.length - 1; i >= 0; i--) {
      const level = this.levels[i];
      lo *= 8;
      hi = Math.min(level.length / 6, hi * 8);
      while (lo < hi && !this.hits(level, lo, bounds, eye, radius)) lo++;
      if (lo === hi) {
        g.setDrawRange(0, 0);
        return;
      }
      while (hi > lo + 1 && !this.hits(level, hi - 1, bounds, eye, radius))
        hi--;
    }
    g.setDrawRange(24 * lo, Math.min(this.count, 24 * hi) - 24 * lo);
  }
}

export class DrawSpan {
  private view = new T.Matrix4();
  private clip = new T.Matrix4();
  private bounds = new T.Frustum();
  private depth = new T.Plane();
  private eye = new T.Vector3();

  constructor(
    public strips: Strip[] = [],
    private street?: StreetRange,
  ) {}

  // A landmark fades by vFogDepth = -mvPosition.z, not by radial length.
  // The fragment shader discards the entire shape past the end of fog.
  // Shadows must never inherit that test from an eye camera.
  select(
    g: T.BufferGeometry,
    camera: T.Camera,
    world: T.Matrix4,
    far = Infinity,
    radius = Infinity,
  ) {
    const rows = this.strips;
    if (!rows.length && !this.street) return;
    const mv = this.view.multiplyMatrices(camera.matrixWorldInverse, world);
    this.bounds.setFromProjectionMatrix(
      this.clip.multiplyMatrices(camera.projectionMatrix, mv),
      camera.coordinateSystem,
      camera.reversedDepth,
    );
    if (this.street)
      return this.street.select(g, this.bounds, this.eye, radius);
    if (Number.isFinite(far)) {
      const e = mv.elements;
      this.depth.setComponents(e[2], e[6], e[10], e[14] + far);
    }
    let first = 0,
      last = rows.length - 1;
    while (first <= last && !this.intersects(rows[first], far, radius)) first++;
    while (last > first && !this.intersects(rows[last], far, radius)) last--;
    if (first > last) g.setDrawRange(0, 0);
    else g.setDrawRange(rows[first].start, rows[last].end - rows[first].start);
  }

  private intersects(row: Strip, far: number, radius: number) {
    for (const box of row.boxes) {
      if (Number.isFinite(far)) {
        const n = this.depth.normal,
          b = box.max,
          a = box.min;
        if (
          n.x * (n.x > 0 ? b.x : a.x) +
            n.y * (n.y > 0 ? b.y : a.y) +
            n.z * (n.z > 0 ? b.z : a.z) +
            this.depth.constant <
          0
        )
          continue;
      }
      if (
        this.bounds.intersectsBox(box) &&
        (!Number.isFinite(radius) || box.distanceToPoint(this.eye) <= radius)
      )
        return true;
    }
    return false;
  }

  bind(mesh: T.Mesh, landmark = false) {
    const g = mesh.geometry;
    const { start, count } = g.drawRange;
    const reset = () => g.setDrawRange(start, count);
    const street = this.street;
    mesh.onBeforeRender = (gl, scene, camera) => {
      if (street) street.extra = 0;
      // The wet-road camera already clips at the plane of the road.
      // Scanning the local blocks there costs more than the small
      // reduction in submitted geometry on the dense approaches.
      if (mesh.userData.sectorSpan && camera.userData.wetRoad) return;
      const fog = scene.fog;
      let radius = Infinity;
      // gcCoverage discards every fragment beyond fogFar for ordinary
      // sectors. Test radial distance on the translated local box, never
      // on its centre. Projected landmarks and shadow casters use their
      // own visibility rules.
      if (
        mesh.userData.streetFade &&
        fog instanceof T.Fog &&
        !scene.overrideMaterial &&
        !Array.isArray(mesh.material) &&
        "fog" in mesh.material &&
        mesh.material.fog &&
        g.boundingBox
      ) {
        const m = mesh.matrixWorld.elements;
        if (
          m[0] === 1 &&
          m[5] === 1 &&
          m[10] === 1 &&
          !m[1] &&
          !m[2] &&
          !m[4] &&
          !m[6] &&
          !m[8] &&
          !m[9]
        ) {
          const e = camera.matrixWorld.elements;
          this.eye.set(e[12] - m[12], e[13] - m[13], e[14] - m[14]);
          radius = fog.far + margin;
          if (g.boundingBox.distanceToPoint(this.eye) > radius) {
            g.setDrawRange(0, 0);
            return;
          }
        }
      }
      const end =
        landmark && fog instanceof T.Fog
          ? fog.far * (fog.far < 100 ? 1 : 2.15)
          : Infinity;
      this.select(g, camera, mesh.matrixWorld, end, radius);
      if (
        street &&
        typeof gl.renderBufferDirect === "function" &&
        !scene.overrideMaterial &&
        !Array.isArray(mesh.material) &&
        !mesh.material.transparent
      )
        street.split(g, this.bounds, this.eye, radius);
    };
    mesh.onAfterRender = street
      ? (gl, scene, camera, geometry, material) => {
          // The renderer still has the same camera and model-view matrices.
          // Reset before the extra calls so intersecting the group with the
          // draw range does not clip it back to the first piece.
          reset();
          const n = street.extra;
          street.extra = 0;
          for (let i = 0; i < n; i++)
            gl.renderBufferDirect(
              camera,
              scene,
              geometry,
              material,
              mesh,
              street.runs[i],
            );
        }
      : reset;
    if (mesh.castShadow) {
      mesh.onBeforeShadow = (_gl, _object, _camera, light) =>
        this.select(g, light, mesh.matrixWorld);
      mesh.onAfterShadow = reset;
    }
  }
}

// The shopping centre is generated in frontage order. Keep the two
// buildings, arcades and all their glazing in the same submission.
export function shopSpan(mesh: T.Mesh) {
  triangleSpan(mesh, 768, true);
}

// Near streets, pavements and building fronts are emitted in order.
// Keep that order for depth ties, texture coordinates and shadows.
// Do not take over a mesh with an existing LOD or partial draw.
export function sectorSpan(mesh: T.Mesh) {
  const g = mesh.geometry;
  if (
    (!mesh.userData.streetBatch && !mesh.userData.streetPart) ||
    g.groups.length ||
    g.drawRange.start ||
    Number.isFinite(g.drawRange.count) ||
    mesh.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
    mesh.onBeforeShadow !== T.Object3D.prototype.onBeforeShadow ||
    mesh.onAfterRender !== T.Object3D.prototype.onAfterRender ||
    mesh.onAfterShadow !== T.Object3D.prototype.onAfterShadow
  )
    return;
  const n = g.index?.count ?? g.attributes.position.count;
  if (n < 3 * 1536) return;
  if (mesh.userData.streetFade) new DrawSpan([], new StreetRange(g)).bind(mesh);
  else triangleSpan(mesh, 128, false);
  mesh.userData.sectorSpan = true;
}

// The park and sports complex live outside the sector table. Their
// split meshes use the same positions and material as their parent.
export function clipComplex(root: T.Mesh) {
  root.traverse((node) => {
    if (node instanceof T.Mesh) sectorSpan(node);
  });
}

export function triangleSpan(
  mesh: T.Mesh,
  triangles: number,
  landmark: boolean,
) {
  const ranges = new DrawSpan();
  const g = mesh.geometry,
    p = g.getAttribute("position"),
    ids = g.index?.array;
  const count = ids?.length ?? p.count;
  const point = new T.Vector3();
  for (let start = 0; start < count; start += 3 * triangles) {
    const box = new T.Box3(),
      end = Math.min(start + 3 * triangles, count);
    for (let i = start; i < end; i++)
      box.expandByPoint(point.fromBufferAttribute(p, ids ? ids[i] : i));
    ranges.strips.push({ start, end, boxes: [box.expandByScalar(margin)] });
  }
  ranges.bind(mesh, landmark);
}

// The terrain is stored in row order. Split each strip into smaller boxes
// for visibility only. Include the last row/column shared by adjacent
// tiles, including at the transition from 25 to 100 metre spacing.
export function terrainSpan(grid: T.PlaneGeometry) {
  const side = grid.parameters.widthSegments,
    height = grid.parameters.heightSegments;
  const p = grid.attributes.position;
  const strips: Strip[] = [];
  const point = new T.Vector3();
  for (let y = 0; y < height; y += 10) {
    const end = Math.min(height, y + 10);
    const boxes: T.Box3[] = [];
    for (let x = 0; x < side; x += 10) {
      const box = new T.Box3();
      for (let j = y; j <= end; j++) {
        const row = j * (side + 1);
        for (let i = x; i <= Math.min(x + 10, side); i++)
          box.expandByPoint(point.fromBufferAttribute(p, row + i));
      }
      boxes.push(box.expandByScalar(margin));
    }
    strips.push({ start: 6 * y * side, end: 6 * end * side, boxes });
  }
  return strips;
}
