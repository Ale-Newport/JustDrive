import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Alignment } from "../core/alignment.ts";
import { Network } from "../core/network.ts";
import { Palmas } from "../core/palmas.ts";
const binary = (key: string) =>
  new Uint8Array(gunzipSync(readFileSync("public/world/" + key + ".bin")))
    .buffer;
const net = new Network(
  JSON.parse(readFileSync("public/world/manifest.json", "utf-8")),
  JSON.parse(new TextDecoder().decode(binary("network"))),
  new Int32Array(binary("positions")),
  new Uint32Array(binary("edges")),
);
net.heights = new Uint16Array(binary("height"));
const layer = (file: string) =>
  new Uint8Array(gunzipSync(readFileSync("public/palmas/" + file + ".bin")));
const beforePalmas = net.height(29514, 30512);
net.palmas = new Palmas(layer("mdt"), layer("detail"), layer("city"));
// The tools that prepare the heights start from the plain ground.
if (!process.env.JD_PLAIN)
  net.alignment = new Alignment(
    net,
    new Uint8Array(gunzipSync(readFileSync("public/roads/alignment.bin"))),
  );
net.profileStructures();
export { binary, net, beforePalmas };
