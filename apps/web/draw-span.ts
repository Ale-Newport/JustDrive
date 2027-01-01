import * as T from "three";

// Clip only the two ends of a continuous draw. All surviving triangles
// keep their exact source order, indices, normals, materials and UVs.
// The boxes refer to object coordinates, including the floating origin.
export type Strip = { start: number; end: number; boxes: T.Box3[] };
const margin = 0.25;
export class DrawSpan {
  private view = new T.Matrix4();
  private clip = new T.Matrix4();
  private bounds = new T.Frustum();
  private depth = new T.Plane();
  private eye = new T.Vector3();

  constructor(public strips: Strip[] = []) {}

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
    if (!rows.length) return;
    const mv = this.view.multiplyMatrices(camera.matrixWorldInverse, world);
    this.bounds.setFromProjectionMatrix(
      this.clip.multiplyMatrices(camera.projectionMatrix, mv),
      camera.coordinateSystem,
      camera.reversedDepth,
    );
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
    mesh.onBeforeRender = (_gl, scene, camera) => {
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
    };
    mesh.onAfterRender = reset;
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
  triangleSpan(mesh, mesh.userData.streetFade ? 64 : 128, false);
  mesh.userData.sectorSpan = true;
}

// The park and sports complex live outside the sector table. Their
// split meshes use the same positions and material as their parent.
export function clipComplex(root: T.Mesh) {
  root.traverse((node) => {
    if (node instanceof T.Mesh) sectorSpan(node);
  });
}

function triangleSpan(mesh: T.Mesh, triangles: number, landmark: boolean) {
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
