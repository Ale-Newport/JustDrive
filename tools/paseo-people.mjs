// Sample full circuits from different signal phases. Keep the observer off
// the carriageways. The free traffic suite tests visits with vehicles.
import assert from "node:assert/strict";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { paseoPoint, paseoFrame } from "../core/paseo.ts";
import { loopLength } from "../core/paseo-walk.ts";
import { progress, traverse, feloWest } from "../core/lights.ts";
import { distance } from "../core/network.ts";
const busy = process.argv.includes("--busy");
const watch = paseoPoint(0, 22);
for (const shift of [0, 5, 11, 15, 22, 32, 40, 43, 59, 80]) {
  const walk = new AvenueCrossings();
  if (busy) walk.promenadeCount = 23;
  let minimum = Infinity,
    toSignal = Infinity,
    along = Infinity;
  let pauses = 0,
    stopped = 0,
    previous = [],
    samples = 0,
    first;
  for (let i = 0; i < 30 * (busy ? 680 : 620); i++) {
    const t = shift + i / 30;
    walk.tick(t, watch, [], []);
    const people = walk.walkers.filter((w) => w.route === "paseo");
    const others = walk.walkers.filter((w) => !w.route);
    assert.equal(people.length, busy ? 23 : 11);
    const k = progress(feloWest, t),
      signal = k === null ? undefined : traverse(feloWest, k);
    first ??= people;
    for (const [j, p] of people.entries()) {
      samples++;
      if (!p.walking) {
        if (previous[j]?.walking) pauses++;
        stopped++;
      }
      if (previous[j])
        assert.ok(distance(p, previous[j]) < (busy ? 1.451 / 30 : 0.04134));
      assert.ok(Math.abs(paseoFrame(p).q) < 0.921);
      for (let b = 0; b < j; b++)
        along = Math.min(along, distance(p, people[b]));
      for (const c of others) minimum = Math.min(minimum, distance(p, c));
      if (signal) toSignal = Math.min(toSignal, distance(p, signal));
    }
    previous = people;
  }
  const circuits = previous.map(
    (p, j) => (p.distanceWalked - first[j].distanceWalked) / loopLength,
  );
  const shortest = Math.min(...circuits);
  console.log(
    JSON.stringify({
      shift,
      samples,
      minimum,
      toSignal,
      along,
      pauses,
      stopped,
      shortest,
    }),
  );
  assert.ok(
    minimum > 1 &&
      toSignal > 1 &&
      along > (busy ? 1.2 : 1.8) &&
      shortest > 1 &&
      pauses > 0,
  );
}
