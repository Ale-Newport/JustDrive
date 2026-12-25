// Replace the pictures of the icon of a Windows executable. Every picture of
// the new icon takes the place of the one of its size, which is larger, so
// the file keeps its layout.
export function setIcon(source, ico) {
  const exe = Buffer.from(source),
    pictures = new Map();
  for (let k = 0; k < ico.readUInt16LE(4); k++) {
    const row = 6 + 16 * k,
      at = ico.readUInt32LE(row + 12);
    pictures.set(
      ico[row] || 256,
      ico.subarray(at, at + ico.readUInt32LE(row + 8)),
    );
  }
  const pe = exe.readUInt32LE(0x3c);
  if (exe.toString("latin1", pe, pe + 4) !== "PE\0\0")
    throw Error("No es un ejecutable de Windows");
  const sections = pe + 24 + exe.readUInt16LE(pe + 20);
  let table;
  for (let k = 0; k < exe.readUInt16LE(pe + 6); k++) {
    const at = sections + 40 * k;
    if (exe.toString("latin1", at, at + 5) === ".rsrc")
      table = {
        virtual: exe.readUInt32LE(at + 12),
        raw: exe.readUInt32LE(at + 20),
      };
  }
  if (!table) throw Error("El ejecutable no tiene recursos");
  // Entries of one directory of the resource tree.
  const entries = (offset) => {
    const at = table.raw + offset,
      count = exe.readUInt16LE(at + 12) + exe.readUInt16LE(at + 14);
    return Array.from({ length: count }, (_, k) => ({
      id: exe.readUInt32LE(at + 16 + 8 * k),
      offset: exe.readUInt32LE(at + 20 + 8 * k) & 0x7fffffff,
    }));
  };
  // Position of the data of one resource, in its first language.
  const data = ({ offset }) => {
    const leaf = table.raw + entries(offset)[0].offset,
      at = exe.readUInt32LE(leaf) - table.virtual + table.raw;
    return { leaf, at, size: exe.readUInt32LE(leaf + 4) };
  };
  const kind = (id) => {
    const found = entries(0).find((e) => e.id === id);
    if (!found) throw Error("El ejecutable no tiene icono");
    return entries(found.offset);
  };
  const icons = new Map(kind(3).map((e) => [e.id, data(e)]));
  let changed = 0;
  for (const group of kind(14)) {
    const { at } = data(group);
    for (let k = 0; k < exe.readUInt16LE(at + 4); k++) {
      const row = at + 6 + 14 * k,
        picture = pictures.get(exe[row] || 256),
        slot = icons.get(exe.readUInt16LE(row + 12));
      if (!picture || !slot) throw Error("Tamaño de icono no previsto");
      if (picture.length > slot.size) throw Error("El icono nuevo no cabe");
      exe.fill(0, slot.at, slot.at + slot.size);
      picture.copy(exe, slot.at);
      exe.writeUInt32LE(picture.length, slot.leaf + 4);
      exe[row + 2] = 0;
      exe.writeUInt16LE(1, row + 4);
      exe.writeUInt16LE(32, row + 6);
      exe.writeUInt32LE(picture.length, row + 8);
      changed++;
    }
  }
  if (!changed) throw Error("El ejecutable no tiene icono");
  return exe;
}
