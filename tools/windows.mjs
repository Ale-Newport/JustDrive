import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const version = JSON.parse(readFileSync("package.json")).version;
const folder = resolve(process.argv[2]);
const dest = resolve("release/JustDrive-" + version + "-setup-x64.exe");
const manifest = resolve(".cache/uninstall.nsh");
const files = [],
  dirs = [];
function record(root, sub = "") {
  for (const ent of readdirSync(root, { withFileTypes: true })) {
    if (!/^[a-zA-Z0-9 ._@()\-]+$/.test(ent.name))
      throw Error("Ruta no permitida " + ent.name);
    const name = sub + "\\" + ent.name;
    if (ent.isDirectory()) {
      record(join(root, ent.name), name);
      dirs.push('RMDir "$INSTDIR' + name + '"');
    } else if (ent.isFile()) files.push('Delete "$INSTDIR' + name + '"');
    else throw Error("Entrada no admitida " + ent.name);
  }
}
record(folder);
if (!files.includes('Delete "$INSTDIR\\JustDrive.exe"'))
  throw Error("Falta ejecutable");
writeFileSync(manifest, [...files, ...dirs].join("\n") + "\n");
execFileSync(
  process.env.MAKENSIS || "makensis",
  [
    "-V2",
    "-DROOT=" + folder,
    "-DVERSION=" + version,
    "-DMANIFEST=" + manifest,
    "-DOUTPUT=" + dest,
    "tools/justdrive.nsi",
  ],
  // Without a UTF-8 locale makensis stops with std::bad_alloc on macOS.
  { stdio: "inherit", env: { ...process.env, LC_ALL: "en_US.UTF-8" } },
);
console.log(dest, files.length, "archivos");
