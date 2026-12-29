// Bundle Electron's official archives on a Mac. Keep ZIP permissions and symlinks.
import { downloadArtifact } from "@electron/get";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  cpSync,
  renameSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { basename, resolve, join } from "node:path";
import { execFileSync as exec } from "node:child_process";
import { setIcon } from "./pe-icon.mjs";
const require = createRequire(import.meta.url),
  app = require("../package.json");
mkdirSync("release", { recursive: true });
mkdirSync(".cache", { recursive: true });
const preview = process.argv.includes("--preview");
const candidate = process.argv.includes("--candidate");
const builds = process.argv
  .slice(2)
  .filter((a) => a !== "--preview" && a !== "--candidate");
if (candidate && preview)
  throw Error("Elige previsualización o paquetes de prueba");
if (
  candidate &&
  builds.some(
    (name) => !["darwin-x64", "darwin-arm64", "win32-x64"].includes(name),
  )
)
  throw Error("Plataforma no admitida");
if (preview && (builds.length !== 1 || !builds[0].startsWith("darwin-")))
  throw Error("La previsualización requiere una única arquitectura Mac");
for (const name of builds.length ? builds : ["darwin-arm64", "win32-x64"]) {
  const [platform, arch] = name.split("-"),
    mac = platform === "darwin";
  const zip = await downloadArtifact({
    version: require("electron/package.json").version,
    artifactName: "electron",
    platform,
    arch,
    checksums: require("electron/checksums.json"),
  });
  // Spotlight does not look into hidden folders. Unpacked builds stay there.
  const tmp = mkdtempSync(resolve(".cache/build-")),
    base = join(tmp, "JustDrive");
  mkdirSync(base);
  exec("ditto", ["-x", "-k", zip, base]);
  const bundle = join(base, "JustDrive.app"),
    info = join(bundle, "Contents/Info.plist");
  renameSync(
    join(base, mac ? "Electron.app" : "electron.exe"),
    mac ? bundle : join(base, "JustDrive.exe"),
  );
  const resources = mac
    ? join(bundle, "Contents/Resources")
    : join(base, "resources");
  renameSync(
    join(resources, "default_app.asar"),
    join(tmp, "default_app.asar"),
  );
  const dest = join(resources, "app");
  mkdirSync(dest);
  for (const src of ["dist", "apps/desktop"])
    cpSync(src, join(dest, src), {
      recursive: true,
      // Finder may write metadata in dist after the web build.
      filter(file) {
        const name = basename(file);
        return name !== ".DS_Store" && !name.startsWith("._");
      },
    });
  const { main, productName, description } = app;
  const revision = createHash("sha256")
    .update(readFileSync(join(dest, "dist/index.html")))
    .digest("hex")
    .slice(0, 10);
  const version =
    preview || candidate ? app.version + "-dev." + revision : app.version;
  const output = resolve("release", candidate ? version : ".");
  mkdirSync(output, { recursive: true });
  // Electron derives its profile from the application name. Keep the
  // development installation separate without migrating a driver's data.
  const title = candidate ? "JustDrive Pruebas" : productName;
  writeFileSync(
    join(dest, "package.json"),
    JSON.stringify({
      name: candidate ? "justdrive-pruebas" : "justdrive",
      version,
      main,
      productName: title,
      description,
    }),
  );
  if (!mac) {
    const file = join(base, "JustDrive.exe");
    writeFileSync(
      file,
      setIcon(readFileSync(file), readFileSync("apps/desktop/icon.ico")),
    );
  }
  if (mac) {
    cpSync("apps/desktop/icon.icns", join(resources, "electron.icns"));
    for (const [k, v] of Object.entries({
      CFBundleDisplayName: title,
      CFBundleName: title,
      CFBundleIdentifier: candidate
        ? "org.justdrive.gc.pruebas"
        : "org.justdrive.gc",
      CFBundleShortVersionString: version,
    }))
      exec("plutil", ["-replace", k, "-string", v, info]);
    exec("codesign", ["--force", "--deep", "--sign", "-", bundle]);
    exec("codesign", ["--verify", "--deep", bundle]);
  }
  // One copy to open on this computer. It replaces the previous one.
  if (!candidate && mac && (preview || arch === process.arch)) {
    const target = resolve("release/JustDrive.app");
    rmSync(target, { recursive: true, force: true });
    exec("ditto", [bundle, target]);
    console.log(target);
  }
  if (preview) continue;
  const out = join(output, "JustDrive-" + version + "-" + name + ".zip");
  exec("ditto", ["-c", "-k", "--norsrc", "--keepParent", base, out]);
  console.log(out, base);
  if (candidate && !mac)
    exec(process.execPath, ["tools/windows.mjs", base, "--candidate"], {
      stdio: "inherit",
    });
}
