import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
for (const dir of [
  "public/world/",
  "public/palmas/",
  "public/relief/",
  "public/towns/",
  "public/aerial/",
]) {
  const meta = JSON.parse(readFileSync(dir + "manifest.json"));
  for (const [file, expected] of Object.entries(meta.files)) {
    const path = dir + file,
      bin = path.replace(/\.gz$/, ".bin");
    if (path !== bin && existsSync(path)) renameSync(path, bin);
    const actual = createHash("sha256").update(readFileSync(bin)).digest("hex");
    if (actual !== expected) throw Error("Integrity error: " + file);
  }
}
