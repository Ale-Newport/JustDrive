import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { net } from "./load-network.mjs";
import { Fleet } from "../core/fleet.ts";
import { Loops } from "../core/loops.ts";
import { Traffic } from "../core/traffic.ts";
import { distance } from "../core/network.ts";
import { hullContact, overlapsLevel, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import { manner } from "../core/manners.ts";
const loops = new Loops(
  net,
  gunzipSync(readFileSync("public/fleet/loops.bin")),
);
const sites = {
  Hoya: [45820, 11408],
  Felo: [45269, 11906],
  Paseo: [45513, 11270],
  Guillermo: [46482, 10207],
  GC23: [46405, 11765],
};
const seconds = Number(process.argv[2] ?? 30);
const seed = Number(process.argv[3] ?? 42);
const hour = Number(process.argv[4] ?? 18);
const density = Number(process.argv[5] ?? 3);
const active = !process.argv.includes("--control");
const wet = !process.argv.includes("--dry");
const selected = process.argv.find((s) => s.startsWith("--site="))?.slice(7);
assert.ok(
  Number.isInteger(seconds) && seconds >= 2,
  "Se necesitan al menos dos segundos",
);
assert.ok(Number.isSafeInteger(seed), "Semilla entera");
assert.ok(hour >= 0 && hour < 24, "Hora entre 0 y 24");
assert.ok([0, 1, 2, 3].includes(density), "Densidad de 0 a 3");
if (selected !== undefined)
  assert.ok(Object.hasOwn(sites, selected), "Punto de observación desconocido");
const summary = (t) => {
  t.sort((a, b) => a - b);
  return [0.5, 0.95, 0.99, 1].map(
    (k) => +t[Math.ceil(k * t.length) - 1].toFixed(4),
  );
};
for (const [site, [x, z]] of Object.entries(sites)) {
  if (selected && site !== selected) continue;
  const player = { x, z, yaw: 0, v: 0 };
  const t = new Traffic(net, density, seed, wet, active ? hour : undefined);
  const f = (t.fleet = new Fleet(
    net,
    loops,
    density,
    seed,
    active ? hour : undefined,
  ));
  t.populate(player);
  const seen = new Set(),
    styles = new Set(),
    contacts = new Set(),
    stops = new Set(),
    extra = new Set(),
    frames = [],
    updates = [],
    populate = [],
    models = new Set(),
    road = [],
    people = [];
  const ghosts = [];
  let maxDepth = 0,
    prev = new Set(),
    spawn = 0;
  const trace = new Set(
    (process.argv.find((s) => s.startsWith("--trace="))?.slice(8) ?? "")
      .split(",")
      .map(Number),
  );
  const traceCar = ({ slot, x, z, yaw, edge, t, v, braking, next }) => [
    slot,
    edge,
    next,
    ...[x, z, yaw, t, v].map((q) => +q.toFixed(3)),
    +braking,
  ];
  const start = t.agents.length;
  for (let k = 0; k < seconds * 30; k++) {
    const now = k / 30;
    if (k && k % 30 === 0) {
      let a = performance.now();
      t.populate(player, now);
      populate.push(performance.now() - a);
    }
    const before = performance.now();
    t.tick(1 / 30, now, player, 0);
    updates.push(performance.now() - before);
    for (let j = 0; j < 4; j++) {
      const at = performance.now();
      t.distant(player, now + j / 120, ghosts);
      frames.push(performance.now() - at);
    }
    const all = t.agents;
    if (trace.size > 1 && k % 6 === 0) {
      const target = all.filter((a) => trace.has(a.slot));
      if (target.length > 1 && distance(target[0], target[1]) < 35)
        console.error(now.toFixed(2), JSON.stringify(target.map(traceCar)));
    }
    let inside = 0;
    for (let j = 0; j < all.length; j++) {
      const a = all[j];
      assert.ok(Number.isFinite(a.x + a.z + a.v));
      if (distance(a, player) > 180) continue;
      inside++;
      seen.add(a.slot);
      models.add(trafficModel(a.slot));
      if (active && !a.lane && a.slot !== undefined)
        styles.add(manner(a.slot).profile);
      if (a.slot >= loops.count) extra.add(a.slot);
      if (a.v < 0.1) stops.add(a.slot);
      if (k && !prev.has(a.slot)) spawn++;
      for (let h = j + 1; h < all.length; h++) {
        const b = all[h];
        if (Math.abs(b.x - a.x) > 6 || Math.abs(b.z - a.z) > 6) continue;
        const hit = hullContact(
          a,
          cars[trafficModel(a.slot)],
          b,
          cars[trafficModel(b.slot)],
        );
        if (hit && overlapsLevel(net, a, a.edge, b, b.edge)) {
          const key = [a.slot, b.slot].sort((a, b) => a - b).join("/");
          if (!contacts.has(key))
            console.error(
              "Contacto",
              now,
              JSON.stringify([a, b].map(traceCar)),
            );
          contacts.add(key);
          maxDepth = Math.max(maxDepth, hit.depth);
        }
      }
    }
    prev = new Set(all.map((a) => a.slot));
    road.push(inside);
    people.push(
      t.avenue.walkers.filter(
        (w) => w.route === "paseo" && distance(w, player) < 180,
      ).length,
    );
  }
  console.log(
    JSON.stringify({
      site,
      seconds,
      seed,
      hour,
      wet,
      density,
      active,
      start,
      seen: seen.size,
      extra: [...extra],
      models: models.size,
      styles: [...styles],
      stopped: stops.size,
      activeCars: summary(road),
      promenade: summary(people),
      spawn,
      contacts: [...contacts],
      maxDepth: +maxDepth.toFixed(3),
      tickMs: summary(updates),
      distantMs: summary(frames),
      populateMs: summary(populate),
    }),
  );
}
