import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// @ts-expect-error The packaging tools are plain JavaScript.
import { setIcon } from "../tools/pe-icon.mjs";

// The smallest executable with one icon of 16 px in its resources.
function sample(room: number) {
  const exe = Buffer.alloc(0x400 + room),
    raw = 0x200,
    virtual = 0x1000;
  exe.writeUInt32LE(0x40, 0x3c);
  exe.write("PE\0\0", 0x40, "latin1");
  exe.writeUInt16LE(1, 0x46);
  exe.write(".rsrc", 0x58, "latin1");
  exe.writeUInt32LE(virtual, 0x58 + 12);
  exe.writeUInt32LE(raw, 0x58 + 20);
  const folder = (at: number, list: [number, number][]) => {
    exe.writeUInt16LE(list.length, raw + at + 14);
    list.forEach(([id, to], k) => {
      exe.writeUInt32LE(id, raw + at + 16 + 8 * k);
      exe.writeUInt32LE(to, raw + at + 20 + 8 * k);
    });
  };
  const down = 0x80000000;
  folder(0, [
    [3, down + 0x20],
    [14, down + 0x38],
  ]);
  folder(0x20, [[1, down + 0x50]]);
  folder(0x38, [[1, down + 0x68]]);
  folder(0x50, [[0, 0x80]]);
  folder(0x68, [[0, 0x90]]);
  const leaf = (at: number, data: number, size: number) => {
    exe.writeUInt32LE(virtual + data, raw + at);
    exe.writeUInt32LE(size, raw + at + 4);
  };
  leaf(0x80, 0x200, room);
  leaf(0x90, 0xa0, 20);
  const group = raw + 0xa0;
  exe.writeUInt16LE(1, group + 4);
  exe[group + 6] = exe[group + 7] = 16;
  exe.writeUInt16LE(1, group + 6 + 12);
  return exe;
}
const ico = readFileSync("apps/desktop/icon.ico");

test("el icono propio entra en el ejecutable de Windows sin moverlo", () => {
  const before = sample(4096),
    after = setIcon(before, ico);
  assert.equal(after.length, before.length);
  assert.ok(before.subarray(0x400).every((v) => v === 0));
  const size = after.readUInt32LE(0x284),
    picture = after.subarray(0x400, 0x400 + size);
  assert.equal(picture.toString("latin1", 1, 4), "PNG");
  assert.equal(picture.readUInt32BE(16), 16);
  assert.equal(after.readUInt32LE(0x200 + 0xa0 + 6 + 8), size);
});
test("un icono que no cabe o un archivo ajeno se rechazan", () => {
  assert.throws(() => setIcon(sample(64), ico), /no cabe/);
  assert.throws(() => setIcon(Buffer.alloc(512), ico), /no es un ejecutable/i);
});
