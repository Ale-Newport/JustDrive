// Accelerate just after a person starts walking at a ramp. Run the same
// 120 Hz vehicle path against both walk clocks without collision response.
import assert from "node:assert/strict";
import { rng } from "../core/network.ts";
import { net } from "./load-network.mjs";
import { Traffic, landingPair, resident } from "../core/traffic.ts";
import { hoyaLanding } from "../core/hoya-landing.ts";
import {
  landingClock,
  landingStance,
  landingTurn,
} from "../core/landing-watch.ts";
import { vehicle, drivingSpec, shift, advance } from "../core/vehicle.ts";
import { bodyCenter, hullContact, hullDistance } from "../core/contact.ts";

const foot = { length: 0.39, width: 0.46 };
function start(edge, index, range, wet, after, turn, pair, gas) {
  const node = net.to(edge),
    r = hoyaLanding(net, node),
    slot = node - 27324;
  const origin = node === 27324 ? 34 + 41 * turn : 16 + 35 * turn;
  const car = vehicle(index, net.point(edge, 1 - range / net.len(edge), true));
  const model = drivingSpec(car);
  if (!model.auto) assert.ok(shift(car, 1, 1));
  const sim = new Traffic(net, 0, 42, wet, 18);
  const input = {
    gas: 0,
    brake: 1,
    clutch: 1,
    steer: 0,
    direct: true,
    hand: false,
  };
  const result = { node, index, range, wet, after, turn, pair, gas };
  const measure = () => ({
    gap: Infinity,
    hit: false,
    walked: false,
    finish: 0,
  });
  const before = measure(),
    current = measure();
  let peakStep = 0,
    back = 0,
    prior,
    paused = 0,
    lip = Infinity,
    atLine,
    stoppedChanges = 0,
    minRate = 1,
    maxRate = 1,
    peakChange = 0,
    previousRate = 1;
  let tickClock,
    replay = 0;
  for (let k = -120; k < 2700; k++) {
    const t = origin + k / 120;
    if (k >= after) {
      input.brake = 0;
      input.gas = gas;
      // Use the physical clutch. A stalled car may keep rolling on a grade.
      if (!model.auto) input.clutch = Math.max(0, 1 - (k - after) / 97);
    }
    if (car.dist < range + 14)
      advance(
        car,
        input,
        net.contactPlane(car, car.dist <= range ? edge : edge + 1, model),
        wet,
        false,
        false,
        undefined,
        wet ? 3 : 0,
      );
    else {
      car.v = 0;
      car.ax = 0;
    }
    const center = bodyCenter(car, model);
    if (atLine === undefined && car.dist >= range) atLine = k / 120;
    if (k % 4 === 0) {
      sim.tick(1 / 30, t, car, edge);
      const rate = sim.landingSteps[slot]?.rate ?? 1;
      minRate = Math.min(minRate, rate);
      maxRate = Math.max(maxRate, rate);
      peakChange = Math.max(peakChange, Math.abs(rate - previousRate));
      previousRate = rate;
      tickClock = {
        delay: [...sim.landingDelay],
        steps: JSON.parse(JSON.stringify(sim.landingSteps)),
      };
    }
    for (const a of [before, current]) {
      const clock = a === before ? t : sim.walkTime(edge, t);
      if (
        a === current &&
        Math.abs(
          landingClock(node, t, tickClock.delay, tickClock.steps) - clock,
        ) > 1e-8
      )
        replay++;
      const people = pair
        ? landingPair(net, edge, clock, 18, 3)
        : [resident(net, edge, clock, () => 0)];
      if (!people[0]?.walking) {
        if (a.walked && !a.finish) a.finish = k / 120;
        continue;
      }
      a.walked = true;
      for (const person of people) {
        if (hullContact(center, model, person, foot)) a.hit = true;
        a.gap = Math.min(a.gap, hullDistance(center, model, person, foot));
      }
      if (a === current) {
        const person = landingStance(people[0], sim.landingSteps);
        const q = person.distanceWalked;
        if (prior !== undefined) {
          const du = q - prior;
          peakStep = Math.max(peakStep, du);
          back = Math.max(back, -du);
          if (!person.walking) {
            paused++;
            if (Math.abs(du) > 1e-7 && sim.landingSteps[slot]?.at !== t)
              stoppedChanges++;
            for (const w of people)
              lip = Math.min(lip, Math.abs(r.local(w).q) - 5.25);
          }
        }
        prior = q;
      }
    }
    if (current.finish && before.finish && atLine !== undefined) break;
  }
  return {
    ...result,
    atLine,
    ...(fleet ? { stalled: !car.on } : {}),
    before,
    current,
    peakStep,
    // Pair members are offset by ±0.19 sin²(π f). Include its maximum slope
    // and the 6% easing at the two kerbs when bounding their displacement.
    peakStrideFactor: pair ? (1 + (0.19 * Math.PI) / r.span) / 0.94 : 1,
    peakSpeed: (maxRate * r.span) / landingTurn(r, node, origin).duration,
    minRate,
    maxRate,
    peakChange,
    back,
    paused,
    stoppedChanges,
    replay,
    lip: Number.isFinite(lip) ? lip : null,
    delay: sim.landingDelay[slot],
  };
}

// Exercise a different limit once a walker can no longer stop on the
// pavement. Count any remaining contacts and reject newly created ones.
const later = process.argv.includes("--later");
const sweep = process.argv.includes("--sweep");
const mixed = process.argv.includes("--mixed");
const fleet = process.argv.includes("--fleet") || mixed;
const committed = process.argv.includes("--committed") || sweep || fleet;
const models = fleet ? Array.from({ length: 12 }, (_, i) => i) : [0, 6, 8];

function verify(row) {
  console.log(JSON.stringify(row));
  assert.ok(
    (row.atLine > 0 || (fleet && row.stalled && row.atLine === undefined)) &&
      row.current.finish &&
      (committed
        ? (!row.current.hit || row.before.hit) &&
          row.paused === 0 &&
          row.minRate >= 0.15 &&
          row.peakSpeed <= 3.04 + 1e-9 &&
          row.peakChange <= 2.16 / 30 + 1e-9
        : !row.current.hit && row.current.gap > 1.5 && row.paused > 0) &&
      row.before.finish &&
      row.back < 1e-7 &&
      row.peakStep <
        (committed
          ? (row.peakSpeed * row.peakStrideFactor) / 120 + 1e-8
          : 0.015) &&
      row.stoppedChanges === 0 &&
      row.replay === 0 &&
      (row.lip === null || row.lip > (later ? -1.33 : 0.3)),
    JSON.stringify(row),
  );
}

if (mixed) {
  // Independent of the original fixed distances and onset times. Keep
  // each combination of side, weather, direction and party size balanced.
  const arg = process.argv[process.argv.indexOf("--mixed") + 1];
  const seed = !arg || arg.startsWith("--") ? 734275 : Number(arg);
  assert.ok(
    Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff,
    "Semilla de 32 bits",
  );
  const random = rng(seed);
  const pick = (n) => Math.floor(n * random());
  for (let id = 0; id < 2304; id++) {
    const slot = Math.floor(id / 12);
    const row = start(
      slot & 1 ? 26556 : -26556,
      id % 12,
      (550 + pick(301)) / 100,
      !!(slot & 2),
      237 + pick(381),
      (slot >> 2) & 1,
      !!(slot & 8),
      (46 + pick(55)) / 100,
    );
    verify({ ...row, seed, id });
  }
} else
  for (const edge of [26556, -26556])
    for (const index of models)
      for (const gas of fleet ? [0.48, 0.99] : sweep ? [0.5, 0.93] : [0.72])
        for (const range of fleet
          ? [6, 12, 17]
          : sweep
            ? [6.5, 10, 16.5]
            : [7, 11, 15])
          for (const wet of [false, true])
            for (const after of fleet
              ? [260, 375, 470, 545]
              : sweep
                ? [252, 330, 390, 450, 528, 609]
                : committed
                  ? [240, 300, 360]
                  : later
                    ? [60, 90, 120]
                    : [12, 26, 38])
              for (const turn of [0, 1])
                for (const pair of [true, false]) {
                  const row = start(
                    edge,
                    index,
                    range,
                    wet,
                    after,
                    turn,
                    pair,
                    gas,
                  );
                  verify(row);
                }
