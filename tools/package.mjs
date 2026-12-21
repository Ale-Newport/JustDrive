// Bundle Electron's official archives on a Mac. Keep ZIP permissions and symlinks.
import { downloadArtifact } from "@electron/get";
import { createRequire } from "node:module";
import {
  mkdirSync,
  writeFileSync,
  cpSync,
  renameSync,
  mkdtempSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { execFileSync as exec } from "node:child_process";
const require = createRequire(import.meta.url),
  app = require("../package.json");
mkdirSync("release", { recursive: true });
const builds = process.argv.slice(2);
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
  const tmp = mkdtempSync(resolve("release/build-")),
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
    cpSync(src, join(dest, src), { recursive: true });
  const { version, main, productName, description } = app;
  writeFileSync(
    join(dest, "package.json"),
    JSON.stringify({
      name: "justdrive",
      version,
      main,
      productName,
      description,
    }),
  );
  if (mac) {
    for (const [k, v] of Object.entries({
      CFBundleDisplayName: "JustDrive",
      CFBundleName: "JustDrive",
      CFBundleIdentifier: "org.justdrive.gc",
      CFBundleShortVersionString: version,
    }))
      exec("plutil", ["-replace", k, "-string", v, info]);
    exec("codesign", ["--force", "--deep", "--sign", "-", bundle]);
    exec("codesign", ["--verify", "--deep", bundle]);
  }
  const out = resolve("release/JustDrive-" + version + "-" + name + ".zip");
  exec("ditto", ["-c", "-k", "--norsrc", "--keepParent", base, out]);
  console.log(out, bundle);
}
