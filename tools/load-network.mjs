import { Shelter, shelterTiles } from "../core/shelter.ts";
import { loadRelief } from "./load-relief.mjs";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Network } from "../core/network.ts";
const binary = (k) =>
  new Uint8Array(gunzipSync(readFileSync("public/world/" + k + ".bin"))).buffer;
const meta = JSON.parse(readFileSync("public/world/manifest.json"));
const net = new Network(
  meta,
  JSON.parse(new TextDecoder().decode(binary("network"))),
  new Int32Array(binary("positions")),
  new Uint32Array(binary("edges")),
);
net.heights = new Uint16Array(binary("height"));
const { Palmas } = await import("../core/palmas.ts");
const layer = (k) =>
  new Uint8Array(gunzipSync(readFileSync("public/palmas/" + k + ".bin")));
net.palmas = new Palmas(layer("mdt"), layer("detail"), layer("city"));
net.relief = loadRelief();
net.profileStructures();
export function loadShelter() {
  return (net.shelter ??= new Shelter(
    net,
    shelterTiles.map((k) =>
      JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
    ),
  ));
}
export { net, meta };
