import * as T from "three";
import { gunzipSync } from "fflate";
import { cars } from "../../core/vehicle.ts";

// Only references to the original vertices travel in the asset. The glass,
// registration, contact shadow and the complete near model stay in place.
type Selection = {
  count: number;
  indices: Uint16Array;
  full: Uint16Array;
  first: Uint16Array;
};
export type RowDetail = Selection[][];
const surfaces = 6; // skin, fixed trim, front left/right, rear left/right
export function decodeDetail(source: Uint8Array): RowDetail {
  const bytes = gunzipSync(source);
  const data = new Uint16Array(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength / 2,
  );
  let cursor = 0;
  const invalid = () => {
    throw Error("Datos de detalle del aparcamiento incompatibles");
  };
  if (
    bytes.byteLength % 2 ||
    data[cursor++] !== 2 ||
    data[cursor++] !== cars.length
  )
    invalid();
  const out = cars.map(() =>
    Array.from({ length: surfaces }, () => {
      const count = data[cursor++],
        n = data[cursor++];
      if (!count || !n || n % 3 !== 0 || n > count || cursor + n > data.length)
        invalid();
      const indices = data.subarray(cursor, cursor + n);
      for (const id of indices) if (id >= count) invalid();
      cursor += n;
      if (count % 3 || cursor + count > data.length) invalid();
      const full = data.subarray(cursor, cursor + count);
      cursor += count;
      // The first appearance of each new id is always in increasing order.
      // Keep that source position for a single linear gather per model.
      const first = new Uint16Array(count);
      let next = 0,
        previous = 0;
      for (let j = 0; j < count; j++) {
        const id = (previous + full[j]) & 65535;
        if (id > next) invalid();
        if (id === next) first[next++] = j;
        previous = full[j] = id;
      }
      return { count, indices, full, first: first.slice(0, next) };
    }),
  );
  if (cursor !== data.length) invalid();
  return out;
}

let resource: Promise<RowDetail | undefined> | undefined;
export function loadDetail() {
  return (resource ??= fetch(new URL("./parked-detail.bin", import.meta.url))
    .then(async (r) => {
      if (!r.ok) throw Error(String(r.status));
      return decodeDetail(new Uint8Array(await r.arrayBuffer()));
    })
    .catch((error) => {
      console.warn("Se mantienen los coches completos a distancia", error);
      return undefined;
    }));
}

export function surfacesOf(body: T.Group) {
  const find = (name: string) =>
    body.children.find(
      (o) => o instanceof T.Mesh && o.material.name === name,
    ) as T.Mesh;
  return [
    find("paint"),
    find("parked"),
    ...Array.from(
      { length: 4 },
      (_, j) =>
        body.getObjectByName("tyre" + j)!.children[0].children[0]
          .children[0] as T.Mesh,
    ),
  ];
}

// Share vertices only when every attribute is identical, including the
// normal at a crease, the colour of the trim and the metallic finish.
// Leave the source untouched. It also supplies the moving fleet and the
// simplified wheel selections, whose ids refer to the unindexed mesh.
function fullModel(src: T.BufferGeometry, selection: Selection) {
  const dst = new T.BufferGeometry();
  const { first, full } = selection;
  for (const [key, a] of Object.entries(src.attributes)) {
    const array = a.array,
      n = a.itemSize;
    const compact = new (array.constructor as T.TypedArrayConstructor)(
      first.length * n,
    );
    for (let i = 0; i < first.length; i++) {
      const offset = first[i] * n;
      for (let k = 0; k < n; k++) compact[i * n + k] = array[offset + k];
    }
    dst.setAttribute(key, new T.BufferAttribute(compact, n, a.normalized));
  }
  dst.setIndex(new T.BufferAttribute(full, 1));
  return dst;
}

// The same four wheel centres and suspension travel as the detailed car.
// Bake the static wheel finishes with the trim. Keep enamel separate so
// that reflections, droplets and the paint variation keep working.
function geometry(
  car: T.Group,
  parts: T.Mesh[],
  pick: Selection[],
  full: T.BufferGeometry[],
) {
  const skin = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(full[0].attributes))
    skin.setAttribute(name, attr);
  skin.setIndex(
    new T.BufferAttribute(
      pick[0].indices.map((id) => pick[0].full[id]),
      1,
    ),
  );
  const points: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    finish: number[] = [],
    indices: number[] = [],
    offsets: number[] = [];
  const v = new T.Vector3(),
    matrix = new T.Matrix4(),
    normal = new T.Matrix3();
  car.updateMatrixWorld(true);
  const inv = car.matrixWorld.clone().invert();
  for (let i = 1; i < surfaces; i++) {
    const node = parts[i],
      g = node.geometry;
    const { position: p, normal: n, color, finish: f } = g.attributes;
    matrix.multiplyMatrices(inv, node.matrixWorld);
    if (i >= 2) {
      const tyre = car.getObjectByName("tyre" + (i - 2))!;
      matrix.elements[13] -= tyre.position.y - tyre.userData.rest;
      offsets.push(points.length / 3);
    }
    normal.getNormalMatrix(matrix);
    const remap = new Int32Array(p.count).fill(-1);
    for (const id of pick[i].indices) {
      if (remap[id] < 0) {
        remap[id] = points.length / 3;
        v.fromBufferAttribute(p, id)
          .applyMatrix4(matrix)
          .toArray(points, points.length);
        v.fromBufferAttribute(n, id)
          .applyNormalMatrix(normal)
          .toArray(normals, normals.length);
        colors.push(color.getX(id), color.getY(id), color.getZ(id));
        const m = node.material as T.MeshStandardMaterial;
        finish.push(
          Math.round(255 * (f ? f.getX(id) : m.metalness)),
          Math.round(255 * (f ? f.getY(id) : m.roughness)),
        );
      }
      indices.push(remap[id]);
    }
  }
  offsets.push(points.length / 3);
  const attr = {
    normal: new T.Float32BufferAttribute(normals, 3),
    color: new T.Float32BufferAttribute(colors, 3),
    finish: new T.Uint8BufferAttribute(finish, 2, true),
  };
  const index = new T.Uint16BufferAttribute(indices, 1),
    base = new Float32Array(points);
  return {
    skin,
    trim: (travel: readonly number[]) => {
      const trim = new T.BufferGeometry(),
        position = base.slice();
      for (let j = 0; j < 4; j++)
        for (let k = offsets[j]; k < offsets[j + 1]; k++)
          position[3 * k + 1] += travel[j];
      trim.setAttribute("position", new T.BufferAttribute(position, 3));
      for (const [name, a] of Object.entries(attr)) trim.setAttribute(name, a);
      trim.setIndex(index);
      return trim;
    },
  };
}

export class RowModels {
  private templates = new Map<number, ReturnType<typeof geometry>>();
  private indexed = new Map<number, T.BufferGeometry[]>();
  private cars = new Map<T.Group, { full: T.Object3D[]; reduced: T.Group }>();
  constructor(private detail: RowDetail) {}
  private prepare(parts: T.Mesh[], index: number) {
    const pick = this.detail[index];
    if (
      !pick ||
      parts.some(
        (o, j) =>
          !o ||
          o.geometry.index ||
          o.geometry.attributes.position.count !== pick[j].count,
      )
    )
      return;
    let full = this.indexed.get(index);
    if (!full) {
      full = parts.map((o, j) => fullModel(o.geometry, pick[j]));
      this.indexed.set(index, full);
    }
    return full;
  }
  // Procedural rows have their own distant instances. Never retain the
  // groups as they leave the short-range street cache.
  closeOnly(car: T.Group, index: number) {
    const parts = surfacesOf(car);
    const full = this.prepare(parts, index);
    if (full) parts.forEach((o, j) => (o.geometry = full[j]));
  }
  attach(car: T.Group, index: number) {
    if (this.cars.has(car)) return;
    const parts = surfacesOf(car);
    const packed = this.prepare(parts, index);
    if (!packed) return;
    const travel = Array.from({ length: 4 }, (_, j) => {
      const tyre = car.getObjectByName("tyre" + j)!;
      return tyre.position.y - tyre.userData.rest;
    });
    const pick = this.detail[index];
    let cached = this.templates.get(index);
    if (!cached) {
      cached = geometry(car, parts, pick, packed);
      this.templates.set(index, cached);
    }
    parts.forEach((o, j) => (o.geometry = packed[j]));
    const reduced = new T.Group();
    reduced.name = "Fila de aparcamiento";
    for (const [i, g] of [cached.skin, cached.trim(travel)].entries()) {
      const mesh = new T.Mesh(g, parts[i].material);
      mesh.castShadow = mesh.receiveShadow = true;
      reduced.add(mesh);
    }
    const full = car.children.filter(
      (o) => o === parts[0] || o === parts[1] || o.name.startsWith("tyre"),
    );
    reduced.visible = false;
    car.add(reduced);
    this.cars.set(car, { full, reduced });
  }
  private restore: { full: T.Object3D[]; reduced: T.Group }[] = [];
  // Auxiliary draws render several times fewer pixels per car. Reuse the
  // same selection and return to the exact previous hysteresis state.
  preview(x: number, z: number) {
    for (const [car, entry] of this.cars) {
      if (
        !car.visible ||
        entry.reduced.visible ||
        (car.position.x - x) ** 2 + (car.position.z - z) ** 2 < 12 ** 2
      )
        continue;
      this.restore.push(entry);
      entry.reduced.visible = true;
      for (const node of entry.full) node.visible = false;
    }
  }
  finishPreview() {
    for (const entry of this.restore) {
      entry.reduced.visible = false;
      for (const node of entry.full) node.visible = true;
    }
    this.restore.length = 0;
  }
  update(x: number, z: number, eye: T.Vector3) {
    for (const [car, { full, reduced }] of this.cars) {
      if (!car.visible) continue;
      const dx = car.position.x - x,
        dz = car.position.z - z;
      // Keep the full geometry for a close orbit and when the driver looks
      // through the mirror. A six metre hysteresis band avoids flutter.
      const limit = reduced.visible ? 32 : 38;
      const low =
        Math.min(dx * dx + dz * dz, (dx - eye.x) ** 2 + (dz - eye.z) ** 2) >
        limit * limit;
      if (low === reduced.visible) continue;
      reduced.visible = low;
      for (const node of full) node.visible = !low;
    }
  }
}
