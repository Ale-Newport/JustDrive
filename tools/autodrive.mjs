import { loadRelief } from "./load-relief.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  Network,
  angle,
  normalize,
  clamp,
  distance,
  nameOf,
  width,
} from "../core/network.ts";
import { advance, vehicle, step, cars } from "../core/vehicle.ts";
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
const start = 20021;
const wet = process.argv.includes("--wet");
const classic = process.argv.includes("--classic");
function driveTo(goal) {
  const [, x, z] = net.data.places.find(
    (a) => normalize(a[0]) === normalize(goal),
  );
  const route = net.route(
    start,
    net.nearest({ x: x / 10, z: z / 10 }, 2200, true).edge,
  );
  if (!route.length) throw Error("Ruta desconocida");
  const spawn = (idx) =>
    vehicle(0, net.point(route[idx], idx ? 0 : 0.23, true));
  let c = spawn(0),
    j = 0,
    stuck = 0,
    last = 0,
    dist = 0,
    clock = 0;
  const stops = [],
    spec = cars[0],
    dt = step * 6;
  let peak = 0,
    arrived = false;
  while (clock < 36000) {
    let best = Infinity,
      index = j,
      t = 0;
    for (let a = j; a < Math.min(route.length, j + 5); a++) {
      const i = route[a],
        p = net.project(c, i),
        point = net.point(i, p.t, true);
      const error =
        distance(point, c) + Math.abs(angle(c.yaw - point.yaw)) * 0.6;
      if (error < best) {
        best = error;
        index = a;
        t = p.t;
      }
    }
    j = index;
    peak = Math.max(peak, best);
    const i = route[j],
      way = net.way(i),
      d = net.len(i) * (1 - t);
    if (j === route.length - 1 && d < 2) {
      arrived = true;
      break;
    }
    const aim = (metres) => {
      let left = metres - d,
        k = j;
      while (left > 0 && k + 1 < route.length) left -= net.len(route[++k]);
      return net.point(
        route[k],
        clamp(1 + left / net.len(route[k]), 0, 1),
        true,
      );
    };
    const bend = Math.abs(angle(aim(11).yaw - c.yaw));
    const adaptive = !classic;
    const target = aim(
        adaptive
          ? clamp(4.05 + c.v * 0.46 + 0.77 * bend, 4.65, 10)
          : 4.2 + c.v * 0.55,
      ),
      far = aim(16 + c.v * 1.1);
    const origin = c;
    const turn = angle(
      Math.atan2(target.z - origin.z, target.x - origin.x) - c.yaw,
    );
    const steering = Math.atan(
      (2 * spec.base * Math.sin(turn)) /
        Math.max(1.7, distance(origin, target)),
    );
    const { grade } = net.contactPlane(c, i, spec);
    // Limit entry speed before a bend. Integrate braking distance back from
    // each upcoming change in tangent, using the same lateral acceleration target.
    let entry = 14;
    if (!classic) {
      let prev = aim(0);
      for (let look = 5; look < 55; look += 5) {
        const ahead = aim(look);
        const curvature = Math.abs(angle(ahead.yaw - prev.yaw)) / 5;
        if (curvature > 0.004)
          entry = Math.min(
            entry,
            Math.sqrt(
              Math.max(6, 1.95 / curvature) + 4.2 * Math.max(0, look - 10),
            ),
          );
        prev = ahead;
      }
    }
    const speed = Math.min(
      entry,
      (way[7] || 30) / 3.6,
      adaptive ? Math.max(3, 14 / (1 + 3.1 * bend)) : 14,
      3.8 + 10 / (1 + Math.abs(angle(far.yaw - c.yaw)) * 6),
      Math.sqrt((2.4 * spec.base) / Math.max(0.01, Math.abs(steering))),
    );
    const command = (speed - c.v) * (classic ? 0.7 : 1.55) + grade * 9.81;
    const controls = {
      gas: clamp(0.07 + command / 3.5, 0, 1),
      brake: clamp(-command / 7, 0, 1),
      clutch: 0,
      steer: clamp((steering * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1),
      hand: false,
    };
    for (let n = 0; n < 6; n++)
      advance(c, controls, net.contactPlane(c, i, spec), wet);
    if (!Number.isFinite(c.x)) throw Error("Divergencia física");
    clock += dt;
    dist += c.dist - last;
    last = c.dist;
    stuck = c.v < 0.5 ? stuck + dt : 0;
    if (best > Math.max(5, width(way) / 2 + 1.6) || stuck > 6 || c.v < -1.5) {
      stops.push({
        edge: i,
        way: way[0],
        name: nameOf(way),
        x: c.x,
        z: c.z,
        cause: best > 5 ? "desviación" : "velocidad",
        grade,
        error: best,
        speed: c.v,
        steering,
        turn,
        target,
        j,
        edges: route.slice(Math.max(0, j - 2), j + 4),
      });
      if (j === route.length - 1) break;
      c = spawn(++j);
      last = 0;
      stuck = 0;
    }
  }
  const summary = {
    goal,
    arrived,
    wet,
    segments: route.length,
    clock: Math.round(clock),
    drivenKm: +(dist / 1000).toFixed(2),
    resets: stops.length,
    lastIndex: j,
    peak: +peak.toFixed(2),
  };
  console.log(summary);
  return { ...summary, stops };
}
const standard = [
  "Maspalomas",
  "Telde",
  "Tejeda",
  "Agaete",
  "Teror",
  "Arucas",
  "La Aldea de San Nicolás",
];
const island = process.argv.includes("--island");
const results = (island ? Object.keys(meta.municipalities) : standard).map(
  driveTo,
);
mkdirSync(".cache", { recursive: true });
writeFileSync(
  ".cache/" +
    (island ? "island" : "drive") +
    "-audit" +
    (wet ? "-wet" : "") +
    ".json",
  JSON.stringify(results, null, 2),
);
if (
  !classic &&
  results.some(
    (r) => !r.arrived || r.resets > 0 || r.lastIndex !== r.segments - 1,
  )
) {
  console.error("Hay recorridos incompletos o con recolocaciones.");
  process.exitCode = 1;
}
