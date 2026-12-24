// node --import tsx tools/barry-flow.mjs [--full] [--queue | --moving | --shared | --brake | --coach | --convoy [--repeat] [--opposing | --tandem]]
import assert from "node:assert/strict";
import { busBody } from "../core/bus-body.ts";
import { physicalDriver } from "./barry-brake.mjs";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { barryCars, barryGap, barryWalks } from "../core/barry.ts";
import { barryRoute } from "../core/barry-lanes.ts";
import { plazaPoint } from "../core/barranco.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullDistance } from "../core/contact.ts";
const watch = { ...plazaPoint(-274, -27), index: 10, v: 0 };
import { follow, convoyStats } from "./barry-convoy.mjs";
const repeat = process.argv.includes("--repeat"),
  tandem = process.argv.includes("--tandem"),
  opposing = tandem || process.argv.includes("--opposing");
const convoy = repeat || opposing || process.argv.includes("--convoy");
const brake = convoy || process.argv.includes("--brake");
const coach = process.argv.includes("--coach");
const shared = brake || coach || process.argv.includes("--shared");
const moving = shared || process.argv.includes("--moving");
const queue = moving || process.argv.includes("--queue");
// Prescribe a through movement for the player's body centre. The
// opposing trip includes the whole curve before entering the junction.
function crossingDriver({ pass, delay, speed }, index) {
  const approach =
    pass === "ES" ? [89703] : [-228912, -228911, -228910, -228909];
  const exit = pass === "ES" ? [228909, 228910, 228911, 228912] : [-89703];
  const leg = (edge) => ({
    edge,
    length: net.len(edge),
    position: (t) => net.point(edge, t, true),
  });
  const legs = [
    ...approach.map(leg),
    ...barryRoute(net, pass).edges,
    ...exit.map(leg),
  ];
  const player = {
    ...legs[0].position(0),
    v: 0,
    ...(coach ? { bus: -1, indicator: 0 } : { index }),
  };
  // Eastbound and westbound paths meet the same zebra at opposite
  // ends of the route. Stop with the body clear of both the crossing
  // and the waiting person's safety envelope.
  const stripe =
    pass === "ES"
      ? legs[0].length - 0.88
      : legs.slice(0, -1).reduce((s, e) => s + e.length, 0) + 0.12;
  let l = 0,
    s = 0,
    travelled = 0;
  return (time, requested) => {
    if (l === legs.length) return;
    if (time >= delay) {
      const remaining =
        stripe - travelled - (coach ? busBody : cars[index]).length / 2 - 4.85;
      const limit =
        requested && remaining > -0.5
          ? Math.sqrt(4.5 * Math.max(0, remaining))
          : speed;
      player.v = Math.max(
        player.v - 2.8 / 30,
        Math.min(speed, limit, player.v + 1.6 / 30),
      );
      travelled += player.v / 30;
      s += player.v / 30;
      while (l < legs.length && s >= legs[l].length) s -= legs[l++].length;
      if (l === legs.length) return;
      Object.assign(player, legs[l].position(s / legs[l].length));
    }
    if (coach) player.edge = legs[l].edge;
    return { player, edge: legs[l].edge };
  };
}
const full = process.argv.includes("--full"),
  trace = process.argv.includes("--trace");
const actor = (turn, edge, d, slot) => {
  const t = 1 - d / net.len(edge);
  assert(t >= 0 && t < 1);
  return {
    ...net.point(edge, t, true),
    turn,
    edge,
    t,
    next: 0,
    v: edge === -57015 ? 6.6 : 4,
    slot,
    target: 0.91,
    done: false,
    braking: false,
    wait: 0,
    indicator: 0,
  };
};
const model = (a) => cars[trafficModel(a.slot)];
const state = (a) => [
  a.turn,
  a.edge,
  +a.t.toFixed(2),
  +a.v.toFixed(2),
  +a.wait.toFixed(2),
  a.done,
];
const climates = process.argv.includes("--dry-only")
  ? [false]
  : process.argv.includes("--wet-only")
    ? [true]
    : [false, true];
for (const wet of climates) {
  const stats = {
    wet,
    ...(convoy ? convoyStats() : {}),
    ...(repeat ? { secondEntry: 100, secondDistance: 0 } : {}),
    ...(opposing ? { oncoming: 0, met: 0 } : {}),
    ...(tandem ? { secondMet: 0, pairGap: 100 } : {}),
    cases: 0,
    departures: 0,
    stops: 0,
    walks: [0, 0],
    margin: 100,
    dwell: 100,
    parked: 100,
    foot: 100,
    traffic: 100,
    maxTime: 0,
    ...(brake
      ? {
          brakes: 0,
          restarts: 0,
          abs: 0,
          entry: 100,
          pitch: 0,
          distance: 0,
          front: 0,
          pathError: 0,
        }
      : {}),
    ...(moving ? { player: 100 } : {}),
    ...(shared ? { playerFoot: 100, concurrent: 0, yielded: 0 } : {}),
  };
  const failed = [];
  function run(i, turns, offset, walk, lag, crossing) {
    const tr = new Traffic(net, 0, 527, wet);
    const a = actor(turns[0], -57015, offset, i);
    const b = queue
      ? actor(turns[1], -57015, offset + lag, i + 1)
      : actor(turns[1], 89703, 18, i + 1);
    const c = queue
      ? actor(turns[2], -57015, offset + 2 * lag, i + 2)
      : actor(turns[2], -228912, 7, i + 2);
    const drive =
      crossing &&
      (brake
        ? physicalDriver(crossing, i, wet, stats)
        : crossingDriver(crossing, i));
    const people = new Set();
    let concurrent = false,
      met = false,
      metAgain = false,
      yielded = false;
    tr.agents.push(a, b, c);
    const opposite = opposing
      ? crossing.pass === "ES"
        ? actor("SE", -228912, 7.5, i + 3)
        : actor("ES", 89703, 18, i + 3)
      : undefined;
    if (opposite) tr.agents.push(opposite);
    // Stagger the following driver by 13 metres along the same route.
    const follower = tandem
      ? crossing.pass === "ES"
        ? actor(
            "SE",
            -228914,
            7.5 + 13 - net.len(-228912) - net.len(-228913),
            i + 4,
          )
        : actor("ES", 89702, 18 + 13 - net.len(89703), i + 4)
      : undefined;
    if (follower) tr.agents.push(follower);
    if (walk) tr.school.tick(-3, watch, [], []);
    stats.cases++;
    const stopped = new Set(),
      dwell = new Map();
    const sample = convoy && follow(tr, crossing.pass, stats);
    const timeout = (convoy ? 100 : queue ? 70 : 50) * 30;
    for (let n = 0; n < timeout; n++) {
      const time = n / 30;
      for (const agent of tr.agents) {
        if (agent === follower && agent.edge === -228913) agent.next = -228912;
        const lane = barryRoute(net, agent.turn);
        if (agent.edge === lane.edges[0].edge && !agent.lane) agent.lane = lane;
      }
      const through = drive?.(
        time,
        shared && tr.school.requested.has(barryWalks[0].node),
      );
      // Prescribed coach on the same road, independent of the regular
      // bus service. Supply the real envelope to traffic and walkers.
      const vehicle = coach ? watch : (through?.player ?? watch);
      if (coach)
        tr.service.runs = through
          ? [
              {
                actor: through.player,
                tick() {},
                path: { junctions: new Map() },
              },
            ]
          : [];
      if (walk) tr.school.tick(time, vehicle, tr.agents, tr.service.actors);
      tr.tick(1 / 30, time, vehicle, coach ? 0 : (through?.edge ?? 0));
      if (trace && n % 15 === 0)
        console.log(
          n,
          tr.agents.map(state),
          [...tr.school.requested],
          through?.edge,
          through?.player.v,
          tr.service.runs.map((r) => [r.actor.edge, r.actor.travel, r.actor.v]),
        );
      const fail = (why, value) => {
        failed.push({
          wet,
          i,
          turns,
          offset,
          lag,
          crossing,
          walk,
          n,
          why,
          value,
          state: tr.agents.map(state),
        });
      };
      if (sample) {
        const issue = sample(through);
        if (issue) return fail(...issue);
      }
      for (const w of tr.school.walkers) {
        if (w.walking) people.add(w.crossingNode);
        if (!shared || !through) continue;
        const p = through.player;
        const gap = hullDistance(
          through.centre ?? p,
          coach ? busBody : cars[p.index],
          w,
          {
            length: 0.58,
            width: 0.58,
          },
        );
        stats.playerFoot = Math.min(stats.playerFoot, gap);
        if (gap < 0.48) return fail("playerFoot", gap);
        if (w.walking && tr.agents.length && p.v > 0.22) concurrent = true;
        if (
          w.walking &&
          w.crossingNode === barryWalks[0].node &&
          gap < 8 &&
          p.v < 0.03 &&
          time > crossing.delay
        )
          yielded = true;
      }
      for (const agent of [...tr.agents]) {
        const spec = model(agent);
        if (agent.edge === -57013 && !stopped.has(agent)) {
          const gap = barryGap(agent, spec.length, spec.width);
          stats.margin = Math.min(stats.margin, gap);
          if (agent.v < 0.06 && gap <= 1.17)
            dwell.set(agent, (dwell.get(agent) ?? 0) + 1);
          if (agent.done) {
            stopped.add(agent);
            stats.stops++;
            stats.dwell = Math.min(stats.dwell, (dwell.get(agent) ?? 0) / 30);
          }
        }
        if (through) {
          const gap = hullDistance(
            agent,
            spec,
            through.centre ?? through.player,
            coach ? busBody : cars[through.player.index],
          );
          if (
            agent === opposite &&
            gap < 6 &&
            agent.v > 0.25 &&
            through.player.v > 0.25
          )
            met = true;
          if (
            agent === follower &&
            gap < 6 &&
            agent.v > 0.25 &&
            through.player.v > 0.25
          )
            metAgain = true;
          stats.player = Math.min(stats.player, gap);
          if (gap < 0.15) return fail("player", gap);
        }
        for (const other of tr.agents)
          if (agent !== other) {
            const gap = hullDistance(agent, spec, other, model(other));
            if (agent === opposite && other === follower)
              stats.pairGap = Math.min(stats.pairGap, gap);
            stats.traffic = Math.min(stats.traffic, gap);
            if (gap < 0.15) return fail("traffic", gap);
          }
        for (const w of tr.school.walkers) {
          const gap = hullDistance(agent, spec, w, {
            length: 0.58,
            width: 0.58,
          });
          stats.foot = Math.min(stats.foot, gap);
          if (gap < 0.48) return fail("walker", gap);
        }
        for (const p of barryCars) {
          const gap = hullDistance(agent, spec, p, cars[p.index]);
          stats.parked = Math.min(stats.parked, gap);
          if (gap < 0.26) return fail("parked", gap);
        }
        // Remove after clearing the second crossing or entering the southern bend.
        if (
          (agent.edge === 57015 && agent.t * net.len(agent.edge) > 16) ||
          (agent.edge === -89703 && agent.t > 0.8) ||
          agent.edge === 228911
        ) {
          if (agent === opposite || agent === follower) stats.oncoming++;
          else if ((queue || agent === a) && !stopped.has(agent))
            return fail("stop", dwell.get(agent));
          tr.agents.splice(tr.agents.indexOf(agent), 1);
          stats.departures++;
        }
      }
      if (
        !tr.agents.length &&
        (!shared || !through) &&
        (!convoy || !tr.service.runs.length)
      ) {
        if (met) stats.met++;
        if (metAgain) stats.secondMet++;
        if (concurrent) stats.concurrent++;
        if (yielded) stats.yielded++;
        stats.maxTime = Math.max(stats.maxTime, time);
        for (const [j, w] of barryWalks.entries())
          if (people.has(w.node)) stats.walks[j]++;
        return;
      }
      if (n === timeout - 1) return fail("timeout", time);
    }
  }
  if (queue) {
    const paths = [
      ["WE", "WE", "WE"],
      ["WS", "WS", "WS"],
      ["WS", "WE", "WS"],
      ["WE", "WS", "WE"],
    ];
    if (coach) {
      for (const i of full ? [0, 2, 4, 6] : [1])
        for (const pass of ["ES", "SE"])
          for (const delay of full
            ? [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12, 15, 18, 21]
            : [0, 3, 6, 10, 15])
            for (const speed of [3.2, 4.65])
              for (const turns of paths)
                run(i, turns, 16, true, 10, { pass, delay, speed });
    } else if (convoy) {
      for (const i of full ? cars.keys() : [0, 6])
        for (const pass of ["ES", "SE"])
          for (const delay of full ? [0, 3.5, 6.5, 9, 13] : [0, 6.5])
            for (const offset of [2.4, 6.2])
              for (const turns of paths)
                run(i, turns, 16, true, 10, {
                  pass,
                  delay,
                  speed: offset === 2.4 ? 4.65 : 5.7,
                  offset,
                  wait: 12,
                  repeat,
                });
    } else if (brake) {
      for (const i of full ? cars.keys() : [0, 6, 9])
        for (const pass of ["ES", "SE"])
          for (const delay of full ? [0, 3.5, 6.5, 9, 13] : [0, 6.5])
            for (const offset of [2.4, 6.2])
              for (const turns of paths)
                run(i, turns, 16, true, 10, {
                  pass,
                  delay,
                  speed: offset === 2.4 ? 4.65 : 5.7,
                  offset,
                });
    } else if (moving) {
      const sweep = (models, delays, speeds) => {
        for (const i of models)
          for (const pass of ["ES", "SE"])
            for (const delay of delays)
              for (const speed of speeds)
                for (const turns of paths)
                  run(i, turns, 16, shared, 10, { pass, delay, speed });
      };
      if (full) {
        sweep([0, 6, 9, 10], [0, 2, 4, 6, 9, 12, 15, 18], [3.2, 4.35]);
        sweep(
          [0, 1, 6, 9],
          [1, 3, 4.5, 5, 5.5, 6.5, 7, 8, 11, 14, 16, 20],
          [2.6, 4.65, 5.7],
        );
      } else {
        sweep([6], [2, 4], [3.2, 4.35]);
        sweep([1], [5.5, 6.5], [5.7]);
      }
    } else {
      for (let i = 0; i < (full ? 8 : 1); i++)
        for (const d of [16, 25])
          for (const lag of [9, 13, 16])
            for (const walk of [false, true])
              for (const turns of paths) run(i, turns, d, walk, lag);
    }
  } else {
    for (let i = 0; i < (full ? 8 : 1); i++)
      for (const w of ["WS", "WE"])
        for (const e of ["ES", "EW"])
          for (const s of ["SW", "SE"])
            for (const d of [16, 25, 32])
              for (const walk of [false, true]) run(i, [w, e, s], d, walk);
  }
  console.log(
    JSON.stringify({
      stats,
      failures: failed.length,
      examples: failed.slice(0, 5),
    }),
  );
  assert.equal(failed.length, 0);
  assert.equal(stats.departures, stats.cases * (tandem ? 5 : opposing ? 4 : 3));
  if (opposing)
    assert.ok(
      stats.oncoming === stats.cases * (tandem ? 2 : 1) && stats.met > 0,
    );
  if (tandem)
    assert.ok(
      stats.secondMet > 0 && stats.pairGap >= 0.15 && stats.pairGap < 10,
    );
  assert.equal(stats.stops, stats.cases * (queue ? 3 : 1));
  assert.ok(stats.margin > 0.13 && stats.dwell >= 1.46);
  if (convoy) {
    assert.equal(stats.busTrips, stats.cases);
    assert.ok(stats.busRestart > 0 && stats.busHold > 7);
    assert.ok(stats.busRack <= 0.901 && stats.busBrake <= 4.751);
  }
  if (coach) assert.ok(stats.player > 0.45);
  if (brake) {
    assert.equal(stats.restarts, stats.cases);
    assert.equal(stats.brakes, stats.cases * (repeat ? 2 : 1));
    if (repeat) assert.ok(stats.secondEntry > 1 && stats.secondDistance > 0);
    assert.ok(
      stats.entry > 4 &&
        stats.distance > 0 &&
        stats.distance < 3.6 &&
        stats.front < 1 &&
        stats.abs > 0 &&
        stats.player > 0.29,
    );
  }
  if (moving) assert.ok(stats.player < 100 && stats.player > 0.15);
  else assert.ok(stats.walks.every((n) => n > 0));
  if (shared) {
    assert.ok(stats.walks.every((n) => n === stats.cases));
    assert.ok(
      stats.concurrent > 0 && stats.yielded > 0 && stats.playerFoot < 100,
    );
  }
}
