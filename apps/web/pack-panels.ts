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
