import * as T from "three";

// Install only after filling the permanent geometry and instance transforms.
// The scene is rebased while driving. Transform the local boxes on each query,
// including the shadow, mirror and reflection cameras, without allocating.
export function streetBounds(mesh: T.Mesh, windMargin = 0) {
  const { geometry } = mesh;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const base = geometry.boundingBox!;
  if (base.isEmpty()) return;
  const boxes: T.Box3[] = [];
  if (mesh instanceof T.InstancedMesh) {
    // Separate groups of crowns across a tile. A mirror can look through a
    // gap between two rows without seeing either, even inside their sphere.
    const areas = new Map<string, T.Box3>();
    const instance = new T.Matrix4(),
      local = new T.Box3();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, instance);
      const e = instance.elements;
      const key = Math.floor(e[12] / 40) + "," + Math.floor(e[14] / 40);
      let area = areas.get(key);
      if (!area) {
        area = new T.Box3();
        areas.set(key, area);
      }
      area.union(local.copy(base).applyMatrix4(instance));
    }
    for (const area of areas.values())
      boxes.push(area.expandByScalar(windMargin));
  } else boxes.push(base.clone().expandByScalar(windMargin));
  const world = new T.Box3();
  mesh.intersectsFrustum = function (frustum) {
    // The default sphere excludes vertex motion, so use it only on fixed meshes.
    if (!windMargin && !frustum.intersectsObject(this)) return false;
    for (const box of boxes)
      if (frustum.intersectsBox(world.copy(box).applyMatrix4(this.matrixWorld)))
        return true;
    return false;
  };
}
