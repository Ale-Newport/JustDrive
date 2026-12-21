import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  Network,
  angle,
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
const start = 20021;
function driveTo(goal) {
  const [, x, z] = net.data.places.find((a) => a[0] === goal);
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
  let peak = 0;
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
    if (j === route.length - 1 && d < 2) break;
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
    const adaptive = process.argv.includes("--adaptive");
    const target = aim(
        adaptive
          ? clamp(3.55 + c.v * 0.52 - 1.6 * bend, 3.8, 12)
          : 4.2 + c.v * 0.55,
      ),
      far = aim(16 + c.v * 1.1);
    const turn = angle(Math.atan2(target.z - c.z, target.x - c.x) - c.yaw);
    const steering = Math.atan(
      (2 * spec.base * Math.sin(turn)) / Math.max(1.7, distance(c, target)),
    );
    const dx = 1.5 * Math.cos(c.yaw),
      dz = 1.5 * Math.sin(c.yaw);
    const grade = clamp(
      (net.height(c.x + dx, c.z + dz) - net.height(c.x - dx, c.z - dz)) / 3,
      -0.32,
      0.32,
    );
    const speed = Math.min(
      (way[7] || 30) / 3.6,
      adaptive ? Math.max(3, 14 / (1 + 3.1 * bend)) : 14,
      3.8 + 10 / (1 + Math.abs(angle(far.yaw - c.yaw)) * 6),
      Math.sqrt((2.4 * spec.base) / Math.max(0.01, Math.abs(steering))),
    );
    const command = (speed - c.v) * 0.7 + grade * 9.81;
    const controls = {
      gas: clamp(0.07 + command / 3.5, 0, 1),
      brake: clamp(-command / 7, 0, 1),
      clutch: 0,
      steer: clamp((steering * (1 + 0.012 * c.v * c.v)) / spec.steer, -1, 1),
      hand: false,
    };
    for (let n = 0; n < 6; n++) advance(c, controls, grade);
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
      });
      if (j === route.length - 1) break;
      c = spawn(++j);
      last = 0;
      stuck = 0;
    }
  }
  const summary = {
    goal,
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
const results = [
  "Maspalomas",
  "Telde",
  "Tejeda",
  "Agaete",
  "Teror",
  "Arucas",
  "La Aldea de San Nicolás",
].map(driveTo);
writeFileSync(".cache/drive-audit.json", JSON.stringify(results, null, 2));
