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
  // Most street meshes share only a translation. Transform their bounds
  // once per floating origin, not again for each mirror, sun, headlight
  // or cube face. Preserve the general path for rotated and scaled props.
  const projected = boxes.map(() => new T.Box3());
  const last = new T.Matrix4();
  const shift = new T.Vector3();
  let ready = false;
  mesh.intersectsFrustum = function (frustum) {
    // The default sphere excludes vertex motion, so use it only on fixed meshes.
    if (!windMargin && !frustum.intersectsObject(this)) return false;
    const m = this.matrixWorld;
    if (!ready || !last.equals(m)) {
      last.copy(m);
      ready = true;
      const e = m.elements;
      const translated =
        e[0] === 1 &&
        e[5] === 1 &&
        e[10] === 1 &&
        e[1] === 0 &&
        e[2] === 0 &&
        e[4] === 0 &&
        e[6] === 0 &&
        e[8] === 0 &&
        e[9] === 0;
      if (translated) shift.setFromMatrixPosition(m);
      for (let j = 0; j < boxes.length; j++) {
        const w = projected[j].copy(boxes[j]);
        if (translated) w.translate(shift);
        else w.applyMatrix4(m);
      }
    }
    for (let j = 0; j < projected.length; j++)
      if (frustum.intersectsBox(projected[j])) return true;
    return false;
  };
}

// A batch of railings, furniture and paths can cover hundreds of metres.
// Split only the index list. Attributes remain shared until the whole batch
// is retired. Each triangle belongs to one cell and expands that cell to
// include all its vertices, including long diagonals across cell borders.
export function divideStreet(mesh: T.Mesh, span = 72) {
  const g = mesh.geometry,
    p = g.getAttribute("position");
  const index = g.index?.array,
    count = index?.length ?? p.count;
  if (g.groups.length || count < 90000) return;
  const cells = new Map<number, { ids: number[]; box: T.Box3 }>();
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  for (let i = 0; i < count; i += 3) {
    const ia = index ? index[i] : i,
      ib = index ? index[i + 1] : i + 1,
      ic = index ? index[i + 2] : i + 2;
    a.fromBufferAttribute(p, ia);
    b.fromBufferAttribute(p, ib);
    c.fromBufferAttribute(p, ic);
    const x = Math.floor((a.x + b.x + c.x) / (3 * span)),
      z = Math.floor((a.z + b.z + c.z) / (3 * span));
    const key = x * 65536 + z;
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = { ids: [], box: new T.Box3() }));
    cell.ids.push(ia, ib, ic);
    cell.box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
  }
  if (cells.size < 2) return;
  // Avoid a draw for every isolated bin of signs or guardrail ends.
  const chunks = [...cells.values()].sort(
    (a, b) => b.ids.length - a.ids.length,
  );
  const centre = new T.Vector3();
  while (chunks.length > 1 && chunks.at(-1)!.ids.length < 5400) {
    const small = chunks.pop()!;
    small.box.getCenter(centre);
    let next = chunks[0],
      distance = Infinity;
    for (const chunk of chunks) {
      const d = chunk.box.distanceToPoint(centre);
      if (d < distance) {
        distance = d;
        next = chunk;
      }
    }
    for (const id of small.ids) next.ids.push(id);
    next.box.union(small.box);
  }
  if (chunks.length < 2) return;
  for (let i = 0; i < chunks.length; i++) {
    const { ids, box } = chunks[i];
    const part = i ? new T.BufferGeometry() : g;
    if (i)
      for (const [key, attr] of Object.entries(g.attributes))
        part.setAttribute(key, attr);
    part.setIndex(ids);
    part.boundingBox = box.expandByScalar(0.01);
    part.boundingSphere = box.getBoundingSphere(new T.Sphere());
    const node = i ? new T.Mesh(part, mesh.material) : mesh;
    if (i) {
      node.name = mesh.name;
      node.castShadow = mesh.castShadow;
      node.receiveShadow = mesh.receiveShadow;
      node.layers.mask = mesh.layers.mask;
      node.renderOrder = mesh.renderOrder;
      // Children share the same static attributes and distance shader.
      // Keep them distinct from the original warm-up candidate.
      if (mesh.userData.streetBatch) {
        node.userData.streetPart = true;
        node.userData.streetFade = mesh.userData.streetFade;
      }
      mesh.add(node);
    }
    streetBounds(node);
  }
}
