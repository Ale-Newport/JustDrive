import * as T from "three";

// Batch emits A B C / C D A. Share the diagonal only where every
// attribute agrees, including the receiver normal, panes and plaster.
// Process the permanent batches once, before upload and spatial division.
export function packPanels(g: T.BufferGeometry) {
  const count = g.attributes.position.count;
  if (g.index || count < 900 || count % 3) return;
  const attributes = Object.entries(g.attributes);
  const join = new Uint8Array(count / 3);
  join.fill(1, 1);
  // Compare the numbers without quantization. The two triangles of a
  // vertical wall often produce opposite signs for a zero normal component.
  for (const [, a] of attributes) {
    if (!(a instanceof T.BufferAttribute) || a.count !== count) return;
    const { array: data, itemSize: n } = a;
    let remaining = 0;
    for (let t = 1, j = 3 * n; t < join.length; t++, j += 3 * n) {
      if (!join[t]) continue;
      for (let k = j; k < j + n; k++) {
        if (data[k] !== data[k - n] || data[k + 2 * n] !== data[k - 3 * n]) {
          join[t] = 0;
          break;
        }
      }
      remaining += join[t];
    }
    // With few shared corners the extra index would cost more than it saves.
    if (remaining * 10 < count) return;
  }
  let size = 0;
  for (let t = 0; t < join.length; t++) {
    size += join[t] ? 1 : 3;
    if (join[t] && t + 1 < join.length) join[t + 1] = 0;
  }
  if ((count - size) * 5 < count) return;
  const ids = size < 65536 ? new Uint16Array(count) : new Uint32Array(count);
  for (let t = 0, j = 0, k = 0; t < join.length; t++, j += 3) {
    if (join[t]) {
      ids[j] = k - 1;
      ids[j + 1] = k;
      ids[j + 2] = k - 3;
      k++;
    } else {
      ids[j] = k++;
      ids[j + 1] = k++;
      ids[j + 2] = k++;
    }
  }
  for (const [name, a] of attributes) {
    const { array, itemSize: n } = a;
    const packed = new (array.constructor as T.TypedArrayConstructor)(size * n);
    for (let j = 0, k = 0; j < count; j++) {
      if (ids[j] !== k) continue;
      for (let v = 0; v < n; v++) packed[k * n + v] = array[j * n + v];
      k++;
    }
    g.setAttribute(name, new T.BufferAttribute(packed, n, a.normalized));
  }
  g.setIndex(new T.BufferAttribute(ids, 1));
}

// Preserve exact Float32 words for the moving car and crowd templates.
// In particular, a shared position with a different normal, lamp colour,
// UV, or joint identity still needs a separate vertex. The original order
// of triangles is significant for glazing and draw ranges.
export function indexRigid(g: T.BufferGeometry) {
  const count = g.attributes.position?.count ?? 0;
  if (
    g.index ||
    count < 96 ||
    count % 3 ||
    Object.keys(g.morphAttributes).length
  )
    return;
  const attributes = Object.entries(g.attributes);
  const fields: { data: Uint32Array; width: number }[] = [];
  for (const [, a] of attributes) {
    if (
      !(a instanceof T.BufferAttribute) ||
      a.count !== count ||
      !(a.array instanceof Float32Array) ||
      a.usage !== T.StaticDrawUsage ||
      a instanceof T.InstancedBufferAttribute
    )
      return;
    fields.push({
      data: new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length),
      width: a.itemSize,
    });
  }
  let capacity = 256;
  while (capacity < 2 * count) capacity *= 2;
  const mask = capacity - 1;
  const table = new Int32Array(capacity).fill(-1);
  const ids = count < 65536 ? new Uint16Array(count) : new Uint32Array(count);
  let size = 0;
  for (let i = 0; i < count; i++) {
    let h = 0;
    for (const { data, width } of fields)
      for (let k = i * width; k < (i + 1) * width; k++)
        h = Math.imul(h ^ data[k], 0x9e3779b1);
    let at = (h ^ (h >>> 16)) & mask;
    search: while (table[at] !== -1) {
      const other = table[at];
      for (const { data, width } of fields)
        for (let j = 0; j < width; j++) {
          if (data[other * width + j] !== data[i * width + j]) {
            at = (at + 1) & mask;
            continue search;
          }
        }
      break;
    }
    if (table[at] === -1) {
      table[at] = i;
      ids[i] = size++;
    } else ids[i] = ids[table[at]];
  }
  if (size > 0.85 * count) return;
  for (const [name, a] of attributes) {
    const n = a.itemSize;
    const packed = new Float32Array(size * n);
    for (let i = 0, k = 0; i < count; i++) {
      if (ids[i] !== k) continue;
      for (let j = 0; j < n; j++) packed[k * n + j] = a.array[i * n + j];
      k++;
    }
    g.setAttribute(name, new T.BufferAttribute(packed, n, a.normalized));
  }
  g.setIndex(new T.BufferAttribute(ids, 1));
}
