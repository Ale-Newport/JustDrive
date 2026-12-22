import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Relief } from "../core/relief.ts";

// Offline diagnostics drive through all sectors without waiting for fetch().
export function loadRelief() {
  const dir = "public/relief/";
  const model = new Relief(JSON.parse(readFileSync(dir + "manifest.json")));
  for (const key of Object.keys(model.index.files))
    model.install(key, new Uint8Array(gunzipSync(readFileSync(dir + key))));
  return model;
}
