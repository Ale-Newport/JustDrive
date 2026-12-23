// node --import tsx tools/diego-traffic.mjs [seeds] [--parada | --mini | --doble | --giro | --penichet]
import assert from "node:assert/strict";
import { net } from "./load-network.mjs";
import { Traffic } from "../core/traffic.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { cars } from "../core/vehicle.ts";
import {
  diegoFrame,
  diegoPoint,
  diegoCars,
  diegoNode,
  diegoWay,
} from "../core/diego.ts";

import { paradaNode, paradaRow, paradaCars } from "../core/parada.ts";
import { line24, busBody } from "../core/transit.ts";
import { miniRow, miniNode, miniCars } from "../core/mini.ts";
import {
  doblePoint,
  dobleFrame,
  dobleCars,
  paso76,
  main,
  aisle,
} from "../core/diego-norte.ts";
import {
  penichetRow,
  penichetCars,
  westCars,
  penichetFrame,
  penichetPoint,
} from "../core/penichet.ts";
const penichet = process.argv.includes("--penichet");
const junctionCars = [...penichetCars, ...westCars];
const junctionRow = {
  ...penichetRow,
  u: dobleFrame(penichetPoint(penichetRow.u, 0)).u,
};
const giro = process.argv.includes("--giro");
const doble = penichet || giro || process.argv.includes("--doble");
const local = doble ? dobleFrame : diegoFrame;
const mini = process.argv.includes("--mini");
const parada = mini || process.argv.includes("--parada");
const origin = mini ? miniRow.u : parada ? paradaRow.u : 0;
const shape = (a) =>
  a.bus === undefined ? cars[trafficModel(a.slot)] : busBody;
const seeds = Number(
  process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? 16,
);
assert.ok(Number.isInteger(seeds) && seeds > 0);
const issues = [];
for (const wet of [false, true]) {
  let walkers = 0,
    stops = 0,
    seen = 0,
    passed = 0,
    checks = 0;
  let board = 0,
    left = 0,
    busChecks = 0;
  let watch = doble
    ? doblePoint(256, -24)
    : diegoPoint(mini ? 130 : origin, mini ? -27 : -18);
  for (let seed = 0; seed < seeds; seed++) {
    if (penichet) watch = doblePoint(462, seed % 2 === 0 ? -8 : 36);
    else if (giro) watch = doblePoint(351, seed % 2 === 0 ? -17 : 17);
    else if (doble) watch = doblePoint(256, seed % 2 === 0 ? -24 : 16);
    const t = new Traffic(net, (seed % 3) + 1, seed, wet);
    let served = false,
      departed = false;
    const known = new Set(),
      waiting = new Set(),
      done = new Set(),
      reported = new Set();
    for (let n = 0; n < 2700; n++) {
      if (n % 30 === 0) t.populate(watch);
      t.tick(1 / 30, n / 30, watch, 0);
      const guagua = t.service.actors.find((a) => a.bus === line24);
      if (giro && guagua) {
        if (guagua.doors === 1 && guagua.platform === 76) served = true;
        if (served && dobleFrame(guagua).u < 326) departed = true;
      }
      if (parada && guagua) {
        if (guagua.doors === 1 && guagua.platform === 74) served = true;
        if (served && diegoFrame(guagua).u < 39) departed = true;
      }
      const nearby = t.participants.filter((a) => {
        const { u, q } = local(a);
        if (penichet) return u > 415.7 && u < 507.2 && q > -11 && q < 34;
        if (giro) return u > 284 && u < 408 && q > -23 && q < 18;
        if (doble) return u > 162 && u < 296 && q > -22 && q < 18;
        return mini
          ? u > 109 && u < 164 && Math.abs(q) < 22
          : (parada ? u > 39 && u < 114 : u > -50 && u < 40) &&
              Math.abs(q) < 12.5;
      });
      const people = t.school.walkers.filter((w) =>
        penichet
          ? Math.abs(penichetFrame(w).u - penichetRow.u) < 0.2
          : doble
            ? Math.abs(local(w).u - (giro ? paso76.u : 256.5)) < 1
            : Math.abs(diegoFrame(w).u - origin) < 0.1,
      );
      for (const p of people) if (p.progress === 1) walkers++;
      const issue = (a, b, kind) => {
        const key = [a.edge, b.edge, kind].join("-");
        if (reported.has(key)) return;
        reported.add(key);
        const info = (p) => [
          p.edge,
          p.next,
          ...Object.values(local(p)).map((x) => +x.toFixed(2)),
          p.v,
        ];
        issues.push({ wet, seed, n, kind, a: info(a), b: info(b) });
      };
      for (const [i, a] of nearby.entries()) {
        const s = shape(a),
          { u, q } = local(a);
        const row = penichet
          ? junctionRow
          : giro
            ? paso76
            : q < -5.5
              ? aisle
              : main;
        if (
          net.way(a.edge)[0] === diegoWay ||
          (doble && net.way(a.edge)[0] === 158895487)
        ) {
          known.add(a);
          if (
            (doble && row === aisle ? -1 : Math.sign(a.edge)) *
              (u - (doble ? row.u : origin)) >=
            6
          )
            done.add(a);
          if (
            t.school.requested.has(
              doble
                ? row.node
                : mini
                  ? miniNode
                  : parada
                    ? paradaNode
                    : diegoNode,
            ) &&
            a.v < 0.1 &&
            Math.abs(u - (doble ? row.u : origin)) < 16
          )
            waiting.add(a);
        }
        for (const b of people) {
          checks++;
          if (a === guagua) busChecks++;
          if (hullContact(a, s, b, { length: 0.54, width: 0.54 }))
            issue(a, b, "walker");
        }
        for (const b of penichet
          ? junctionCars
          : doble
            ? dobleCars
            : mini
              ? miniCars
              : parada
                ? paradaCars
                : diegoCars)
          if (Math.abs(b.z - a.z) < 7 && hullContact(a, s, b, cars[b.index]))
            issue(a, b, "parked");
        for (let k = 0; k < i; k++) {
          const b = nearby[k];
          if (hullContact(a, s, b, shape(b))) issue(a, b, "vehicle");
        }
      }
    }
    if (served) board++;
    if (departed) left++;
    seen += known.size;
    stops += waiting.size;
    passed += done.size;
  }
  if (doble) assert.ok(walkers >= seeds && checks > 0);
  if (parada || giro) {
    assert.equal(board, seeds);
    assert.equal(left, seeds);
    assert.ok(busChecks > 0);
  }
  console.log({
    wet,
    seeds,
    walkers,
    stops,
    seen,
    passed,
    checks,
    ...(parada || giro
      ? { board, left, busChecks }
      : doble
        ? { busChecks }
        : {}),
  });
}
console.log(issues.length, JSON.stringify(issues.slice(0, 12)));
assert.equal(issues.length, 0);
