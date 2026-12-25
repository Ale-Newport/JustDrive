import assert from "node:assert/strict";
import { test } from "node:test";
import { ahead, pathAhead } from "../core/ahead.ts";
import { Coach } from "../core/coach.ts";
import { result, grade, rules } from "../core/exam.ts";
import { Examiner, examRoute, variety } from "../core/examiner.ts";
import { turnBetween, turnSpeed } from "../core/crossroads.ts";
import { applies, controlled, signalPhase } from "../core/traffic.ts";
import { Watch, type Fault, type Sample } from "../core/watch.ts";
import { zoneRoute, zones, zoneAt } from "../core/zones.ts";
import { net } from "./network-fixture.ts";

type Style = {
  haste?: number;
  stops?: boolean;
  blinks?: boolean;
  lights?: boolean;
  others?: Sample["others"];
};
// Follow the lanes of a route at the pace of somebody who knows the rules.
function* follow(route: number[], style: Style = {}): Generator<Sample> {
  const { haste = 1, stops = true, blinks = true, lights = true } = style;
  let k = 0,
    s = 2,
    v = 0,
    waited = 0,
    turn = 0,
    cancel = 0;
  const dt = 0.1;
  for (let t = 0; k < route.length - 1 && t < 1500; t += dt) {
    const i = route[k],
      at = Math.min(1, s / net.len(i)),
      cues = ahead(net, pathAhead(net, i, route, k, 280).path, at, 260);
    const limit = (e: number) =>
      (net.way(e)[7] || (net.way(e)[3] < 5 ? 40 : 28)) / 3.6;
    let want = limit(i) * haste - 0.6;
    for (
      let u = k, d = net.len(i) - s;
      u < route.length - 1 && d < 120;
      d += net.len(route[++u])
    ) {
      const j = route[u + 1],
        bend = turnBetween(net, route[u], j);
      want = Math.min(
        want,
        Math.sqrt((limit(j) * haste) ** 2 + 3 * Math.max(0, d - 8)) - 0.6,
        haste > 1.2
          ? Infinity
          : Math.sqrt(
              turnSpeed(bend.radius, false) ** 2 +
                3 * Math.max(0, d - bend.before),
            ),
      );
      const c = applies(net, route[u]);
      const red = controlled(c) && signalPhase(net, route[u], t) !== "green";
      const stop = c?.[2] === "stop" && !(u === k && waited > 1.5);
      if (stops && (stop || red))
        want = Math.min(want, Math.sqrt(4 * Math.max(0, d - 3.2)));
    }
    // Which way to signal, some seconds before.
    const next = cues.find((c) =>
      ["turn", "ring", "exit", "merge"].includes(c.kind),
    );
    turn = 0;
    if (blinks) {
      if (next?.kind === "turn" && next.d < Math.max(30, v * 5))
        turn = next.side!;
      if (net.way(i)[9]) {
        let d = net.len(i) - s,
          u = k;
        while (u < route.length - 1 && net.way(route[u + 1])[9])
          d += net.len(route[++u]);
        if (d < 25) turn = 1;
      }
      if (cancel > t && !turn) turn = 0;
    }
    v = Math.max(0, v + Math.max(-3.5 * dt, Math.min(2 * dt, want - v)));
    if (v < 0.1 && applies(net, i)?.[2] === "stop") waited += dt;
    s += v * dt;
    while (s >= net.len(route[k]) && k < route.length - 1) {
      s -= net.len(route[k++]);
      waited = 0;
    }
    const e = route[k],
      place = Math.min(1, s / net.len(e)),
      pose = net.point(e, place, true);
    yield {
      t,
      car: pose,
      v,
      edge: e,
      at: place,
      turn,
      lights,
      high: false,
      wiper: false,
      hand: false,
      brake: 0,
      gear: 2,
      rpm: 2000,
      redline: 6000,
      auto: true,
      outside: false,
      kerb: true,
      dark: false,
      murk: false,
      rain: false,
      // Somebody to see the signals, on the other side of a wall.
      others: style.others ?? [
        { ...pose, x: pose.x + 60, z: pose.z + 40, v: 0 },
      ],
      people: [],
      signal: controlled(applies(net, e)) ? signalPhase(net, e, t) : undefined,
      cues,
    };
  }
}
const drive = (route: number[], style?: Style) => {
  const watch = new Watch(net),
    faults: (Fault & { edge: number })[] = [];
  for (const s of follow(route, style))
    for (const f of watch.tick(s)) faults.push({ ...f, edge: s.edge });
  return faults;
};

test("quien cumple las normas no suma faltas graves en rutas de cinco zonas", () => {
  for (const id of ["puerto", "isleta", "telde", "arucas", "maspalomas"]) {
    const zone = zones.find((z) => z.id === id)!,
      { route } = zoneRoute(net, zone, 3500)!;
    const faults = drive(route),
      count = result(
        faults.map((f) => ({ grade: grade(f.kind, { verified: true }) })),
      );
    assert.equal(count.fail, false, id + " " + JSON.stringify(faults));
    assert.ok(faults.length < 3, id + " " + JSON.stringify(faults));
  }
});
test("quien no para, no señaliza y corre suspende con los epígrafes de la DGT", () => {
  const { route } = zoneRoute(
    net,
    zones.find((z) => z.id === "isleta")!,
  )!;
  const faults = drive(route, { haste: 1.9, stops: false, blinks: false }),
    kinds = new Set(faults.map((f) => f.kind));
  assert.ok(kinds.has("halt"), [...kinds].join());
  assert.ok(kinds.has("signal"));
  assert.ok(
    [...kinds].some((k) => /^(speed|generic)/.test(k)),
    [...kinds].join(),
  );
  assert.ok(
    result(faults.map((f) => ({ grade: grade(f.kind, { verified: true }) })))
      .fail,
  );
  for (const f of faults)
    assert.match(rules.events[f.kind][0], /^\d+(\.\d+)+$/);
});
test("cada zona tiene una salida y un recorrido conectado", () => {
  for (const z of zones) {
    const r = zoneRoute(net, z);
    assert.ok(r, z.id);
    assert.ok(r.route.reduce((s, i) => s + net.len(i), 0) > 900, z.id);
    for (let k = 1; k < r.route.length; k++)
      assert.equal(net.to(r.route[k - 1]), net.from(r.route[k]), z.id);
    if (z.via)
      assert.ok(
        r.route.some((i) => net.way(i)[2] === z.via![2]),
        z.id,
      );
  }
  assert.equal(zoneAt({ x: 49285, z: 11721 })?.id, "vegueta");
});
test("el recorrido de examen reúne más casos que uno al azar", () => {
  const mean = (r: number[][]) =>
    r.reduce((s, p) => s + variety(net, p), 0) / r.length;
  const seeds = [1, 2, 3, 4, 5];
  const chosen = mean(seeds.map((n) => examRoute(net, 20021, n, 9000, 1))),
    random = mean(seeds.map((n) => net.practice(20021, n, 9000, 1)));
  assert.ok(chosen > random + 0.5, chosen + " " + random);
});
test("el examinador pregunta, deja conducir, dirige y termina con la parada", () => {
  const route = examRoute(net, 20021, 7, 9000, 1),
    e = new Examiner(net, 420, 7, route),
    said: string[] = [],
    faults: string[] = [],
    phases = new Set<string>();
  let last: Sample | undefined;
  const tick = (s: Sample, k: number) => {
    const r = e.tick(s, route, k, true);
    said.push(...r.lines.map((l) => l.text));
    faults.push(...r.faults.map((f) => f.kind));
    phases.add(e.phase);
    e.lost = false;
  };
  for (const s of follow(route)) {
    last = s;
    if (s.t > 3 && s.t < 4) {
      if (e.check.control) e.operate(e.check.control);
      else e.answer(e.answers.indexOf(e.check.answers![0]));
    }
    tick(s.t < 4 ? { ...s, v: 0 } : s, Math.max(0, route.indexOf(s.edge)));
    if (e.phase === "stop") break;
  }
  assert.deepEqual([...phases], ["checks", "alone", "guided", "stop"]);
  assert.ok(
    said.some((l) => /intersección|glorieta/i.test(l)),
    said.join("\n"),
  );
  for (let n = 0; n < 200 && e.phase === "stop"; n++)
    tick({ ...last!, t: last!.t + n / 10, v: 0, hand: true, turn: 1 }, 0);
  assert.equal(e.phase, "over");
  assert.ok(
    !faults.includes("checks") && !faults.includes("parkBrake"),
    faults.join(),
  );
});
test("el profesor avisa antes de cada caso y explica los errores", () => {
  const { route } = zoneRoute(
    net,
    zones.find((z) => z.id === "isleta")!,
  )!;
  const coach = new Coach(2),
    said: string[] = [];
  let early = 0;
  for (const s of follow(route)) {
    const words = coach.tick(s, []);
    if (!words) continue;
    said.push(words);
    if (coach.card?.d !== undefined && coach.card.d > 12) early++;
  }
  assert.ok(said.some((w) => w.includes("STOP")));
  assert.ok(said.some((w) => w.includes("La Isleta")));
  assert.ok(early > 6, early + " " + said.join("\n"));
  coach.tick({ ...[...follow(route.slice(0, 3))][1] }, [
    { kind: "halt", note: "" },
  ]);
  assert.equal(coach.card?.tone, "wrong");
  assert.match(coach.card!.norm!, /11\.4/);
});
