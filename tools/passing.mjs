import { Traffic } from "../core/traffic.ts";
import { net } from "./load-network.mjs";
import { vehicle, cars } from "../core/vehicle.ts";
import { vehicleContact, hullContact, trafficModel } from "../core/contact.ts";
import { changeSite, station, frame, length, lane } from "../core/fondos.ts";
import { rng, angle, distance } from "../core/network.ts";
import assert from "node:assert/strict";
// A short queue is released behind a stopped or crawling vehicle. Vary order,
// speed, headway, vehicle footprint and the time step of the traffic solver.
const { edge } = changeSite(net);
const r = rng(56546);
let contacts = 0,
  stopped = 0,
  returned = 0,
  left = 0,
  active = 0,
  peakYaw = 0,
  peakSpeed = 0;
for (let seed = 0; seed < 96; seed++) {
  const u = 123 + r() * 13;
  const player = vehicle(seed % 12, station(u, 1.71));
  player.v = seed % 2 === 0 ? 0 : 1 + r() * 1.27;
  const world = new Traffic(net.withPassingCourse(), 0, seed);
  const step = 1 / [24, 30, 60][seed % 3];
  let d = 8;
  for (let i = 0; i < 3; i++) {
    world.agents.push({
      ...station(d, 1.71),
      edge,
      next: 0,
      t: d / length,
      indicator: 0,
      braking: false,
      v: 5 + r() * 4,
      wait: 0,
      target: 0.68 + 0.26 * r(),
      done: false,
    });
    d += 16 + r() * 9;
  }
  if (seed % 4 < 2) world.agents.reverse();
  const entered = new Set(),
    merged = new Set();
  const previous = world.agents.map((a) => ({ ...a }));
  for (let n = 0; n < 45 / step; n++) {
    Object.assign(player, station(u + player.v * n * step, 1.71));
    world.tick(step, n * step, player, edge);
    for (const [i, a] of world.agents.entries()) {
      const { u: p, q } = frame(a);
      if (a.edge !== edge) continue;
      const spec = cars[trafficModel(i)];
      peakSpeed = Math.max(peakSpeed, distance(previous[i], a) / step);
      peakYaw = Math.max(
        peakYaw,
        Math.abs(angle(a.yaw - previous[i].yaw)) / step,
      );
      if (vehicleContact(player, a, spec)) contacts++;
      for (const [j, b] of world.agents.entries()) {
        if (i < j && hullContact(a, spec, b, cars[trafficModel(j)])) contacts++;
      }
      if (q < -1.23) entered.add(i);
      if (q > 1.45 && entered.has(i) && !a.passing && p > frame(player).u)
        merged.add(i);
      Object.assign(previous[i], a);
    }
  }
  left += entered.size;
  returned += merged.size;
  stopped += world.agents.filter((a) => a.edge === edge && a.v < 0.1).length;
  active += world.agents.filter((a) => a.edge === edge && a.passing).length;
}
console.log({ contacts, stopped, left, returned, active, peakSpeed, peakYaw });
assert.equal(contacts, 0);
assert.ok(peakSpeed < 11 && peakYaw < 0.74);
assert.equal(stopped, 0);
assert.equal(left, 288);
assert.equal(left, returned);
assert.equal(active, 0);
