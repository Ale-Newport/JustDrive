// From the project root, after caching the verified PNOA frame.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { cars } from "../core/vehicle.ts";
import { departure, origin } from "./guillermo-turn.mjs";
import {
  bayCars,
  parkingLink,
  parkingStrokes,
  bayKerbs,
  bayPaint,
} from "../core/guillermo-parking.ts";
import { paseoMarks } from "../core/guillermo.ts";
import {
  entryEdge,
  entryIsland,
  parkEdge,
  outerEdge,
} from "../core/donante.ts";
import { pilarPoint } from "../core/pilar.ts";
import { frame } from "../core/light-frame.ts";
const file = "guillermo-acceso.jpg";
const [url, sha] = JSON.parse(readFileSync("geo/north.json", "utf8"))[file];
const photo = readFileSync(".cache/" + file);
assert.equal(createHash("sha256").update(photo).digest("hex"), sha, file);
const params = new URL(url).searchParams;
assert.equal(params.get("CRS"), "EPSG:4083");
const [west, south, east, north] = params.get("BBOX").split(",").map(Number);
const image = {
  url,
  x: west - (410000 + origin.x),
  y: 3120000 - origin.z - north,
  w: east - west,
  h: north - south,
  angle: (-origin.yaw * 180) / Math.PI,
  src: "data:image/jpeg;base64," + photo.toString("base64"),
};
function point(pair) {
  const { u, q } = frame(pilarPoint(...pair), origin);
  return [u, q];
}
const runs = [];
const specs = cars.map(
  ({ name, length, width, base, track, wheel, tread, auto }, index) => {
    for (const right of [false, true])
      for (const wet of [false, true])
        runs.push(departure(index, wet, right, true));
    return { name, length, width, base, track, wheel, tread, auto };
  },
);
const payload = JSON.stringify(
  {
    image,
    specs,
    runs,
    link: parkingLink.map(point),
    parked: bayCars.map((p) => {
      const { u, q } = frame(p, origin);
      return [u, q, ((p.yaw - origin.yaw) * 180) / Math.PI, p.index];
    }),
    marks: [...paseoMarks, ...parkingStrokes, ...bayPaint].map(
      ({ a, b, width }) => [point(a), point(b), width],
    ),
    kerbs: [entryEdge, entryIsland, parkEdge, outerEdge, ...bayKerbs].map((k) =>
      k.map(point),
    ),
  },
  (_, v) => (typeof v === "number" ? +v.toFixed(5) : v),
);
const template = readFileSync("tools/guillermo-turn.html", "utf8");
assert.ok(template.includes("TURN_DATA"));
writeFileSync(
  process.argv[2] || ".cache/giros.html",
  template.replace("TURN_DATA", () => payload),
);
console.log(runs.length, "maniobras");
