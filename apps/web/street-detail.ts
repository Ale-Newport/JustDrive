import * as T from "three";

// Auxiliary cameras see the same blocks as the driver. Choose by distance
// to the actual block bounds, never the town origin or a sector centroid.
// An LOD updates before its children enter each camera's render list.
export class StreetDetail extends T.LOD {
  private readonly eye = new T.Vector3();
  private readonly box: T.Box3;
  constructor(
    readonly full: T.Mesh,
    readonly compact: T.Mesh,
  ) {
    super();
    this.addLevel(full, 0);
    this.addLevel(compact, 42);
    compact.visible = false;
    if (!full.geometry.boundingBox) full.geometry.computeBoundingBox();
    this.box = full.geometry.boundingBox!;
  }
  private distant = false;
  override update(camera: T.Camera) {
    const overview = camera.userData.streetOverview;
    const distance = this.box.distanceToPoint(
      this.eye
        .setFromMatrixPosition(camera.matrixWorld)
        .sub(this.offset.setFromMatrixPosition(this.matrixWorld)),
    );
    // A zoomed camera needs the full openings further away. Only the
    // main view advances its hysteresis, independently of mirror updates.
    if (!overview)
      this.distant =
        distance >
        (this.distant ? 151 : 173) *
          Math.max(
            1,
            camera instanceof T.PerspectiveCamera
              ? camera.projectionMatrix.elements[5] / 1.54
              : 1,
          );
    const reduce = overview ? distance > overview : this.distant;
    this.full.visible = !reduce;
    this.compact.visible = reduce;
  }
  // The only transform of a static block is the floating origin.
  private readonly offset = new T.Vector3();
}

// A crown card has a curved surface. Keep the four corners and a raised
// centre for small reflections, using the same atlas, bend and instances.
// The main camera and daylight shadows retain the original curved grid.
export function crownDetail(mesh: T.InstancedMesh, steps: number) {
  const g = mesh.geometry;
  const full = g.index!;
  const side = steps + 1,
    last = side * side - 1;
  let centre = last / 2;
  if (steps % 2) {
    centre = last + 1;
    for (const [name, values] of [
      ["position", [0, 0, 0.115]],
      ["normal", [0, 0, 1]],
      ["uv", [0.5, 0.5]],
    ] as const) {
      const attr = g.getAttribute(name);
      const data = new Float32Array(attr.array.length + attr.itemSize);
      data.set(attr.array);
      data.set(values, attr.array.length);
      g.setAttribute(name, new T.BufferAttribute(data, attr.itemSize));
    }
  }
  const corner = [0, last - steps, last, steps];
  const indices = new Uint16Array(full.count + 12);
  indices.set(full.array);
  corner.forEach((v, i) =>
    indices.set([v, corner[(i + 1) % 4], centre], full.count + 3 * i),
  );
  g.setIndex(new T.BufferAttribute(indices, 1));
  g.setDrawRange(0, full.count);
  mesh.onBeforeRender = (_gl, _scene, camera) => {
    if (camera.userData.streetOverview) g.setDrawRange(full.count, 12);
  };
  mesh.onAfterRender = () => g.setDrawRange(0, full.count);
  // Headlamps see the foliage through small perspective shadow maps.
  // Keep the solar shadow on the full grid, especially at low sun angles.
  mesh.onBeforeShadow = (_renderer, _object, _camera, light) => {
    if (light instanceof T.PerspectiveCamera) g.setDrawRange(full.count, 12);
  };
  mesh.onAfterShadow = () => g.setDrawRange(0, full.count);
}
