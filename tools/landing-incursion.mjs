// Compare identical scripted paths with the original fixed timetable
// and the decision made at the kerb. These trajectories deliberately
// ignore collision response so the input remains identical on each run.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic, landingPair } from "../core/traffic.ts";
import { hoyaLanding } from "../core/hoya-landing.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { hullDistance, bodyCenter, hullContact } from "../core/contact.ts";
const foot = { length: 0.39, width: 0.46 };
const hour = 17 + 40 / 60;
function run(edge, reverse, repeat, speed, offset, index) {
  const node = net.to(edge),
    r = hoyaLanding(net, node),
    sign = reverse ? -1 : 1;
  const start =
    (node === 27325 ? 16 : 34) + repeat * (node === 27325 ? 35 : 41);
  const duration = r.span / (node === 27325 ? 1.39 : 1.19);
  const at =
    start +
    duration * (0.5 + ((repeat ? 1 : -1) * sign * 1.52) / r.span) +
    offset;
  const traffic = new Traffic(net, 0, 42, true, hour);
  const spec = cars[index];
  const p = vehicle(index, {
    ...r.world(0, sign * 1.52),
    yaw: r.yaw + (reverse ? Math.PI : 0),
  });
  const base = bodyCenter(p, spec);
  const x = p.x - base.x,
    z = p.z - base.z;
  function stats() {
    return { gap: Infinity, hits: 0, walk: 0, finish: 0 };
  }
  const before = stats(),
    after = stats();
  p.v = speed;
  let k = 0;
  for (; k < 26 * 120; k++) {
    const now = start - 2 + k / 120;
    const pos = r.world(sign * (now - at) * speed, sign * 1.52);
    p.x = pos.x + x;
    p.z = pos.z + z;
    if (k % 4 === 0) traffic.tick(1 / 30, now, p, edge);
    const center = bodyCenter(p, spec);
    for (const data of [before, after]) {
      const clock = data === before ? now : traffic.walkTime(edge, now);
      const people = landingPair(net, edge, clock, hour, 3);
      assert.equal(people.length, 2);
      if (!data.walk && people[0].walking) data.walk = now;
      if (data.walk && !data.finish && !people[0].walking) data.finish = now;
      for (const person of people) {
        data.gap = Math.min(data.gap, hullDistance(center, spec, person, foot));
        if (hullContact(center, spec, person, foot)) data.hits++;
      }
    }
    if (after.finish && before.finish) break;
  }
  const result = {
    node,
    reverse,
    repeat,
    speed,
    offset,
    index,
    start,
    at,
    before,
    after,
    delay: traffic.landingDelay[node - 27324],
  };
  assert.ok(
    after.finish && !after.hits && after.gap > 1.5 && after.walk >= before.walk,
    JSON.stringify(result),
  );
  assert.ok(Math.abs(after.finish - after.walk - duration) < 0.02);
  console.log(JSON.stringify(result));
}
for (const edge of [26555, 26556])
  for (const reverse of [false, true])
    for (const repeat of [0, 1])
      for (const speed of [4, 8, 12])
        for (const offset of [-0.5, 0, 0.5])
          for (const index of [0, 6, 11])
            run(edge, reverse, repeat, speed, offset, index);
