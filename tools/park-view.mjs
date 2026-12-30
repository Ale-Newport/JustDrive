// Run from the repository root with node --import tsx tools/park-view.mjs.
// Use the high-detail mesh itself, including its collision supports.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  frameScene,
  bankZ,
  pathStart,
  pathEnd,
  pathWidth,
  byLastRoof,
  apron,
} from "../apps/web/pilar-park.ts";

const east = 456365.48,
  north = 3109871.4;
const manifest = JSON.parse(readFileSync("geo/north.json", "utf8"));
const flights = ["", "21", "18"].map((suffix) =>
  ["diego-palmas", "guillermo-east"].map((name) => {
    const file = name + suffix + ".jpg";
    const [url, sha] = manifest[file];
    const bytes = readFileSync(".cache/" + file);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), sha, file);
    const params = new URL(url).searchParams;
    assert.equal(params.get("CRS"), "EPSG:4083");
    const [x, z, X, Z] = params.get("BBOX").split(",").map(Number);
    assert.equal(X - x, Number(params.get("WIDTH")) / 10);
    assert.equal(Z - z, Number(params.get("HEIGHT")) / 10);
    return {
      x: x - east,
      z: north - Z,
      w: X - x,
      h: Z - z,
      url,
      src: "data:image/jpeg;base64," + bytes.toString("base64"),
    };
  }),
);
const slats = [],
  posts = [];
frameScene(
  {
    quad(...args) {
      const face = args.slice(0, 4);
      if (face.every((p) => p[1] > 3.25 && p[1] === face[0][1]))
        slats.push(
          face.map(([x, , z]) => [x + 410000 - east, z - 3120000 + north]),
        );
    },
  },
  () => true,
  (x, z, h = 0) => [x, h, z],
  ([x, , z]) => posts.push([x, z]),
  2,
);
assert.equal(posts.length, 24);
assert.equal(slats.length, 4 * 56);
const path = [-1, 1].flatMap((s) =>
  (s < 0 ? [pathStart, pathEnd] : [pathEnd, pathStart]).map((x) => [
    x,
    bankZ(x) + (s * pathWidth) / 2,
  ]),
);
const borders = apron.map((q) => [-9.8, 17].map((t) => byLastRoof(t, q)));
const samples = JSON.parse(readFileSync("core/guillermo.json", "utf8")).images;
const payload = { east, north, flights, slats, posts, path, borders, samples };
const html = readFileSync("tools/park-view.html", "utf8");
assert.ok(html.includes("PARK_DATA"));
writeFileSync(
  process.argv[2] || ".cache/parque.html",
  html.replace("PARK_DATA", () => JSON.stringify(payload)),
);
