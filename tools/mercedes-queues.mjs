// node --import tsx tools/mercedes-queues.mjs [--full]
// Two cars at each estate exit, a player stationary in one merge and
// overlapping pedestrian requests. Check every frame until all four clear.
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { estateTurns } from "../core/mercedes-lanes.ts";
import { mercedesWalks } from "../core/mercedes.ts";
import { frame } from "../core/light-frame.ts";
const full = process.argv.includes("--full");
const foot = { length: 0.58, width: 0.58 };
const [north, south] = mercedesWalks;
const axis = net.point(25534, 1);
function run(turns, side, release, wet, flip, index, start) {
  const actors = turns.map((k, j) => {
    const edge = [-224676, -224676, 188757, 188756][j];
    const t = [0.55, 0.006, 0.18, 0.27][j];
    const a = {
      ...net.point(edge, t, true),
      edge,
      t,
      slot: (j + index) % 8,
      v: 0,
      indicator: 0,
      target: 0.93,
      braking: true,
      wait: 0,
      done: false,
      next: 0,
    };
    return {
      a,
      turn: estateTurns[k],
      spec: cars[trafficModel(a.slot)],
      stopped: false,
      clear: false,
    };
  });
  const sim = new Traffic(net, 0, 85, wet);
  sim.agents.push(...actors.map((r) => r.a));
  if (flip) sim.agents.reverse();
  let gap = Infinity,
    ped = Infinity,
    block = 0,
    both = 0,
    depart = Infinity,
    why,
    footAt;
  const passed = new Set();
  let distance = 0,
    speed = 0,
    braked = false;
  const playerPath = () => {
    let rest = (side === 1 ? 6.2 : 11.2) + distance;
    for (const edge of side === 1
      ? [25534, 25535, 25536, 25537, 25538, 25539, 25540, 25541, 25542]
      : [-25534, -25533, -25532, -25531, -25530]) {
      if (rest <= net.len(edge))
        return {
          ...net.point(edge, rest / net.len(edge), true),
          index,
          v: speed,
          edge,
        };
      rest -= net.len(edge);
    }
    throw Error("El jugador sale del área de la prueba");
  };
  sim.school.tick(start, playerPath(), [], []);
  let n = 0;
  for (; n <= 55 * 30; n++) {
    const t = n / 30,
      player = playerPath();
    for (const {
      a,
      turn: [e, next],
    } of actors) {
      if (!a.lane && a.edge === e) a.next = next;
      if (!a.lane && a.edge === 25534) a.next = 25535;
    }
    sim.school.tick(t, player, sim.agents, []);
    sim.tick(1 / 30, t, player, player.edge);
    if (
      sim.school.reinaOccupied.has(north.node) &&
      sim.school.reinaOccupied.has(south.node)
    )
      both++;
    const bodies = [
      ...actors.map(({ a, spec }) => [a, spec]),
      [bodyCenter(player, cars[index]), cars[index]],
    ];
    for (const [j, [a, s]] of bodies.entries()) {
      if (j < 4) {
        const r = actors[j];
        if (
          a.done &&
          a.v < 0.07 &&
          a.wait >= 1.45 &&
          a.edge === (j < 2 ? -224676 : 188757)
        )
          r.stopped = true;
        if (
          j === (side > 0 ? 2 : 0) &&
          a.edge !== (side > 0 ? 188757 : -224676)
        )
          depart = Math.min(depart, t);
        if ((a.edge === r.turn[1] && a.t > 0.18) || a.edge === r.turn[2])
          r.clear = true;
      }
      for (const [b, z] of bodies.slice(0, j)) {
        const d = hullDistance(a, s, b, z);
        if (d < gap) {
          gap = d;
          why = [t, j, bodies.findIndex(([p]) => p === b), a.edge, b.edge];
        }
      }
      for (const p of sim.school.walkers) {
        if (p.progress === 1) passed.add(p.crossingNode);
        const d = hullDistance(a, s, p, foot);
        if (d < ped) {
          ped = d;
          footAt = [t, j, p.crossingNode, a.edge, p.progress];
        }
      }
    }
    if (
      t < release &&
      actors.every((r) => r.a.v < 0.08) &&
      actors.every((r) => !r.clear)
    )
      block++;
    if (process.argv.includes("--trace") && !(n % 30))
      console.log(
        t,
        ...actors.map(({ a }) => [
          a.edge,
          +a.t.toFixed(2),
          +a.v.toFixed(2),
          a.done,
        ]),
        +frame(player, axis).u.toFixed(2),
        +gap.toFixed(2),
        +ped.toFixed(2),
      );
    // The scripted driver must also follow cars that subsequently
    // stop for the next crossing, even once the junction is clear.
    if (t >= release) {
      let target = 4.68;
      for (const { a, spec } of actors) {
        const { u, q } = frame(a, player);
        if (
          u > 0 &&
          u < 25 &&
          Math.abs(q) < 1.9 &&
          Math.cos(a.yaw - player.yaw) > 0.6
        ) {
          const free = u - (cars[index].length + spec.length) / 2 - 2;
          target = Math.min(target, Math.max(0, free / 1.3));
        }
      }
      const next = Math.max(
        speed - 2.8 / 30,
        Math.min(speed + 1.56 / 30, target),
      );
      if (next < speed - 1e-6) braked = true;
      distance += (speed + next) / 60;
      speed = next;
    }
    if (
      actors.every((r) => r.clear) &&
      passed.has(north.node) &&
      passed.has(south.node)
    )
      break;
  }
  return {
    turns,
    start,
    braked,
    distance,
    side,
    release,
    wet,
    flip,
    index,
    seconds: n / 30,
    both: both / 30,
    block: block / 30,
    depart,
    gap,
    ped,
    why,
    footAt,
    stopped: actors.filter((r) => r.stopped).length,
    clear: actors.filter((r) => r.clear).length,
    walk: passed.has(north.node) && passed.has(south.node),
  };
}
const data = [];
for (const start of [-6, -4])
  for (const turns of [
    [3, 3, 4, 4],
    [2, 3, 5, 4],
    [3, 2, 4, 5],
    [2, 2, 5, 5],
  ])
    for (const side of [1, -1])
      for (const wet of [false, true])
        for (const flip of [false, true])
          for (const index of full ? cars.map((_, j) => j) : [0])
            for (const release of full ? [16, 21] : [16]) {
              const r = run(turns, side, release, wet, flip, index, start);
              data.push(r);
              if (process.argv.includes("--trace")) {
                console.log(r);
                process.exit(0);
              }
            }
const errors = data.filter(
  (r) =>
    r.seconds > 54 ||
    r.stopped !== 4 ||
    r.clear !== 4 ||
    !r.walk ||
    r.both < 1 ||
    r.block < (r.start === -6 ? 1 : 0.9) ||
    !isFinite(r.depart) ||
    r.distance < 15 ||
    r.depart < r.release ||
    r.gap < 0.24 ||
    r.ped < 0.48,
);
const stats = Object.fromEntries(
  ["seconds", "gap", "ped", "both", "block"].map((k) => [
    k,
    [Math.min(...data.map((r) => r[k])), Math.max(...data.map((r) => r[k]))],
  ]),
);
console.log(
  JSON.stringify({
    cases: data.length,
    braked: data.filter((r) => r.braked).length,
    earlyBlock: Math.min(
      ...data.filter((r) => r.start === -6).map((r) => r.block),
    ),
    stats,
    errors: errors.length,
    examples: errors.slice(0, 5),
  }),
);
assert.equal(errors.length, 0);
