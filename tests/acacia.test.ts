import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { advance, cars, step, vehicle } from "../core/vehicle.ts";
import { insideBuilding } from "../core/archivero-blocks.ts";
import { Traffic } from "../core/traffic.ts";
import { approach } from "../core/venues.ts";
import { nardoRims } from "../core/nardo.ts";
import {
  mimosaPavement,
  mimosaPoint,
  mimosaSlab,
  mimosaTrim,
} from "../core/mimosa.ts";
import {
  AcaciaStop,
  acaciaAxis,
  acaciaBacks,
  acaciaBar,
  acaciaCars,
  acaciaClearance,
  acaciaEntrances,
  acaciaHold,
  acaciaLane,
  acaciaPaint,
  acaciaPosts,
  acaciaRims,
  acaciaWalks,
} from "../core/acacia.ts";
import { acaciaRoute } from "../core/acacia-lanes.ts";
import { onVioleta } from "../core/violeta-lanes.ts";
import survey from "../core/acacia.json";

const guide = acaciaRoute(net, 56949, 159655)!.violeta;
const chain = [159651, 159652, 159653, 159654, 159655, 159656];
const lengths = chain.map((i) => net.len(i));
const total = lengths.reduce((a, b) => a + b);
function along(s: number) {
  let i = 0;
  while (i < chain.length - 1 && s > lengths[i]) s -= lengths[i++];
  return { edge: chain[i], ...net.point(chain[i], s / lengths[i], true) };
}

test("Acacia · doce franjas, tres barras y el STOP coinciden entre los vuelos", (t) => {
  const main = approach(net, "Hortensia · Cruce con Acacia")!,
    side = approach(net, "Acacia · STOP hacia Hortensia")!;
  assert.deepEqual([main.edge, side.edge], [159652, 56949]);
  assert.ok(main.d < 0.01 && side.d < 0.01);
  for (const [i, w] of acaciaWalks.entries()) {
    assert.equal(net.controls.get(net.to([159652, 159655][i]))?.[1], w.node);
    assert.equal(w.marks.length, 6);
    assert.equal(w.stops.length, 1);
    assert.equal(survey.sites[i][0], w.node);
  }
  // Compare the axis of every stripe that two flights share.
  let shared = 0,
    drift = 0;
  for (const i of [0, 1])
    for (const [k, f] of survey.flights.entries())
      for (const g of survey.flights.slice(k + 1))
        for (const a of f.walks[i].stripes) {
          const b = g.walks[i].stripes.find((r) => r[0] === a[0]);
          if (!b) continue;
          drift = Math.max(drift, Math.abs(a[1] - b[1]));
          shared++;
        }
  const bars = survey.flights.map((f) => f.stop.bar[0]);
  const spread = Math.max(...bars) - Math.min(...bars);
  t.diagnostic(JSON.stringify({ shared, drift, spread, bar: acaciaBar }));
  assert.ok(shared >= 24 && drift < 0.3 && spread < 0.3);
  for (const { a, b } of acaciaPaint)
    for (const p of [a, b]) assert.ok(mimosaPavement(mimosaPoint(...p)));
});

test("Acacia · bordillos continuos con Nardo, fuera de los edificios y con las tres uniones cerradas", (t) => {
  const close = (a: [number, number], b: { x: number; z: number }) =>
    assert.ok(distance(mimosaPoint(...a), b) < 0.001);
  close(acaciaRims[0][0], mimosaPoint(...nardoRims[2].at(-1)!));
  close(acaciaRims[2].at(-1)!, mimosaPoint(...nardoRims[1][0]));
  for (const [i, half, ends] of [
    [159656, 1.56, [acaciaRims[1].at(-1)!, acaciaRims[2][0]]],
    [56949, 3.12, [acaciaRims[1][0], acaciaRims[0].at(-1)!]],
  ] as const) {
    const l = net.len(i),
      { start, end } = mimosaTrim(i, l)!;
    const p = net.point(i, (i === 56949 ? end : start) / l);
    close(ends[0], at(0, -half, p));
    close(ends[1], at(0, half, p));
  }
  const buildings: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_9")),
  );
  for (let x = 286; x <= 287; x++)
    for (let z = 60; z <= 62; z++)
      buildings.push(...(net.palmas!.city.additions[x * 512 + z] ?? []));
  const free = (p: { x: number; z: number }) =>
    !buildings.some((b) => insideBuilding(b, p.x, p.z));
  let n = 0,
    narrow = Infinity;
  for (const [k, row] of acaciaRims.entries())
    for (let j = 1; j < row.length; j++) {
      const p = mimosaPoint(...row[j - 1]),
        q = mimosaPoint(...row[j]);
      const v = {
        x: (p.x + q.x) / 2,
        z: (p.z + q.z) / 2,
        yaw: Math.atan2(q.z - p.z, q.x - p.x),
      };
      assert.ok(free(v));
      assert.ok(mimosaPavement(at(0, 0.1, v)), JSON.stringify(v));
      assert.ok(!mimosaPavement(at(0, -0.1, v)), JSON.stringify(v));
      const back = mimosaPoint(...acaciaBacks[k][j]);
      assert.ok(!mimosaPavement(back));
      narrow = Math.min(narrow, distance(q, back));
      n++;
    }
  t.diagnostic(JSON.stringify({ n, narrow }));
  assert.ok(narrow > 1.2);
});

test("Acacia · los coches aparcados caben en las bahías y dejan libres pasos, vados y giro", (t) => {
  let min = Infinity,
    lane = Infinity;
  for (const [i, c] of acaciaCars.entries()) {
    const spec = cars[c.index],
      body = bodyCenter(c, spec);
    for (const h of [-1, 1])
      for (const l of [-1, 1])
        assert.ok(
          mimosaPavement(at((h * spec.length) / 2, (l * spec.width) / 2, body)),
          JSON.stringify({ i, index: c.index }),
        );
    for (const d of acaciaCars.slice(i + 1))
      min = Math.min(
        min,
        hullDistance(body, spec, bodyCenter(d, cars[d.index]), cars[d.index]),
      );
    for (const w of acaciaWalks)
      assert.ok(Math.abs(frame(body, w.axis).u) - spec.length / 2 > 3);
    const { u, q } = frame(body, acaciaAxis);
    if (q > 0)
      for (const e of acaciaEntrances)
        assert.ok(Math.abs(u - e.u) - spec.length / 2 > e.reach);
    // A van of 2 m must pass every parked car without leaving its lane.
    const van = { length: 5.4, width: 2.02 };
    for (let s = 0; s < total; s += 0.4)
      lane = Math.min(lane, hullDistance(along(s), van, body, spec));
    for (let s = 5; s < guide.length; s += 0.4)
      lane = Math.min(lane, hullDistance(guide.position(s), van, body, spec));
  }
  t.diagnostic(JSON.stringify({ n: acaciaCars.length, min, lane }));
  assert.ok(min > 0.5 && lane > 0.3);
  // The posts stand on the pavement, clear of ramps and parked cars.
  for (const [x, z] of acaciaPosts) {
    const p = mimosaPoint(x, z);
    assert.ok(!mimosaPavement(p));
    const { u } = frame(p, acaciaAxis);
    if (Math.abs(frame(p, acaciaLane).u) < 60 && u > 11 && u < 14) continue;
    for (const e of acaciaEntrances) assert.ok(Math.abs(u - e.u) > e.reach + 1);
    for (const w of acaciaWalks) assert.ok(Math.abs(frame(p, w.axis).u) > 5);
  }
});

test("Acacia · doce coches apoyados sobre las dos calles, sin saltos en el carril", (t) => {
  const raw: typeof net = Object.create(net);
  raw.height = raw.groundHeight;
  const probe = (
    n: typeof net,
    end: number,
    path: (s: number) => { x: number; z: number; yaw: number; edge?: number },
  ) => {
    let grade = 0,
      bank = 0,
      twist = 0,
      change = 0;
    for (const spec of cars) {
      let before: number | undefined;
      for (let s = 3; s < end - 3; s += 0.2) {
        const p = path(s),
          c = n.contactPlane(p, p.edge ?? 56949, spec);
        grade = Math.max(grade, Math.abs(c.grade));
        bank = Math.max(bank, Math.abs(c.bank));
        twist = Math.max(twist, Math.abs(c.twist));
        if (before !== undefined)
          change = Math.max(change, Math.abs(c.grade - before));
        before = c.grade;
      }
    }
    return { grade, bank, twist, change };
  };
  for (const [name, end, path] of [
    ["Hortensia", total, along],
    ["Acacia", guide.length, guide.position],
  ] as const) {
    const now = probe(net, end, path),
      terrain = probe(raw, end, path);
    t.diagnostic(JSON.stringify({ name, now, terrain }));
    for (const k of ["grade", "bank", "twist", "change"] as const)
      assert.ok(now[k] < terrain[k], name + " " + k);
  }
  let jump = 0,
    rate = 0,
    rim = 0,
    radius = Infinity;
  for (let s = 0.05; s < total; s += 0.05) {
    const p = along(s - 0.05),
      q = along(s);
    jump = Math.max(jump, Math.abs(distance(p, q) - 0.05));
    rate = Math.max(rate, Math.abs(angle(p.yaw - q.yaw)));
  }
  for (let s = guide.hold - 34; s < guide.length - 0.05; s += 0.1) {
    const turn = angle(
      guide.position(s + 0.05).yaw - guide.position(s - 0.05).yaw,
    );
    radius = Math.min(radius, 0.1 / Math.abs(turn));
    for (const side of [-1, 1])
      for (let h = -1; h <= 1; h += 0.25)
        if (!mimosaPavement(at(h * 2.475, side * 0.99, guide.position(s))))
          rim++;
  }
  const end = net.point(159655, guide.exit / net.len(159655), true),
    last = guide.position(guide.length);
  t.diagnostic(JSON.stringify({ jump, rate, rim, radius }));
  assert.ok(jump < 0.001 && rate < 0.003 && rim === 0 && radius > 4.6);
  assert.ok(distance(guide.position(0), net.point(56949, 0, true)) < 0.001);
  assert.ok(distance(last, end) < 0.001);
  assert.ok(Math.abs(angle(last.yaw - end.yaw)) < 0.001);
});

test("Hortensia · el terreno detrás de las aceras conserva su cota", (t) => {
  let max = 0,
    step = 0;
  for (let u = -70; u <= 60; u += 1.5) {
    let before: number | undefined;
    for (let q = 4; q <= 16; q += 0.25) {
      const p = at(u, q, acaciaAxis),
        h = net.height(p.x, p.z) - net.groundHeight(p.x, p.z);
      if (q > 11.1) max = Math.max(max, Math.abs(h));
      if (before !== undefined) step = Math.max(step, Math.abs(h - before));
      before = h;
    }
  }
  t.diagnostic(JSON.stringify({ max, step }));
  assert.ok(max < 0.01 && step < 0.06);
});

test("Hortensia · los pasos y los tres vados rebajan el bordillo sin escalón entre sí", (t) => {
  const lip = (u: number, side: number) => {
    const row = side < 0 ? [acaciaRims[0], acaciaRims[1]] : [acaciaRims[2]];
    const p = row
      .flat()
      .map((v) => ({ v, u: frame(mimosaPoint(...v), acaciaAxis).u }))
      .filter(({ v }) => {
        const { q } = frame(mimosaPoint(...v), acaciaAxis);
        return Math.sign(q) === side;
      })
      .sort((a, b) => Math.abs(a.u - u) - Math.abs(b.u - u))[0];
    return mimosaSlab(...p.v, 0);
  };
  for (const w of acaciaWalks) {
    const { u } = frame(w.axis, acaciaAxis);
    for (const side of [-1, 1]) {
      assert.ok(lip(u, side) < 0.03);
      if (side < 0) assert.ok(lip(u + 4.6, side) > 0.14);
    }
  }
  for (const e of acaciaEntrances) assert.ok(lip(e.u, 1) < 0.03);
  // Look for steps along the whole southern kerb.
  let gap = 0;
  const row = acaciaRims[2];
  for (let j = 1; j < row.length; j++) {
    const run = Math.hypot(
      row[j][0] - row[j - 1][0],
      row[j][1] - row[j - 1][1],
    );
    gap = Math.max(
      gap,
      Math.abs(mimosaSlab(...row[j], 0) - mimosaSlab(...row[j - 1], 0)) / run,
    );
  }
  t.diagnostic(JSON.stringify({ gap }));
  assert.ok(gap < 0.2);
});

function run(t: TestContext, mode: "stop" | "roll" | "main") {
  let runs = 0,
    min = Infinity,
    max = 0,
    error = 0,
    load = Infinity,
    logs = 0,
    margin2 = Infinity;
  const crossing = acaciaWalks[mode === "main" ? 0 : 1];
  for (const wet of [false, true])
    for (const [index, spec] of cars.entries()) {
      const check = new AcaciaStop();
      const site = lengths[0] + lengths[1];
      const path = (s: number) =>
        mode === "main"
          ? along(s)
          : s < guide.length
            ? { ...guide.position(s), edge: 56949 }
            : along(
                site + lengths[2] + lengths[3] + guide.exit + s - guide.length,
              );
      const goal =
        mode === "main"
          ? site - crossing.setback
          : guide.length - guide.exit + lengths[4] - crossing.setback;
      let pos = mode === "main" ? 62 : 12;
      const c = vehicle(index, path(pos));
      c.gear = 1;
      pos -= spec.base * spec.staticFront;
      const u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 };
      let wait = mode === "stop",
        still = 0,
        rim = 0,
        first = 0,
        done = false;
      for (let n = 0; n < 45 / step; n++) {
        const rear = at(-spec.staticFront * spec.base, 0, c);
        pos += frame(rear, path(pos)).u;
        const target = path(pos + 3.3);
        const diff = angle(
          Math.atan2(target.z - rear.z, target.x - rear.x) - c.yaw,
        );
        const command =
          (Math.atan2(2 * spec.base * Math.sin(diff), distance(target, rear)) *
            (1 + 0.012 * c.v * c.v)) /
          spec.steer;
        u.steer += clamp(
          clamp(command, -1, 1) - u.steer,
          -step * 2.6,
          step * 2.6,
        );
        const nose = pos + (spec.base + spec.length) / 2;
        const bar = net.len(56949) + acaciaBar.s - acaciaBar.width / 2;
        const left = (wait ? bar : goal) - nose;
        const turning = mode !== "main" && pos < guide.length + 2;
        const speed = Math.min(
          turning ? (wet ? 2.9 : 3.3) : wet ? 6 : 7,
          Math.sqrt(Math.max(0, 3.6 * (left - (wait ? 0.7 : 1.2)))),
        );
        const input = speed - c.v;
        u.gas = clamp(0.06 + input * 0.38, 0, 0.49);
        u.brake =
          left < (wait ? 0.95 : 1.45) ? 0.65 : clamp(-input * 0.42, 0, 0.6);
        if (u.brake > 0) u.gas = 0;
        const { edge } = path(pos + spec.base / 2);
        const plane = net.contactPlane(c, edge, spec);
        advance(c, u, plane, wet, true, false, undefined, wet ? 3 : 0);
        const body = bodyCenter(c, spec);
        error = Math.max(error, Math.abs(frame(rear, path(pos)).q));
        if (n > 50)
          for (const tyre of c.tyres) load = Math.min(load, tyre.load);
        if (n % 12 === 0) {
          if (
            check.check(
              pos + spec.base / 2 < net.len(56949) && mode !== "main"
                ? 56949
                : 159655,
              body,
              spec.length,
              spec.width,
              Math.abs(c.v) * 3.6,
            )
          )
            logs++;
          for (const h of [-1, 1])
            for (const l of [-1, 1])
              if (
                !mimosaPavement(
                  at((h * spec.length) / 2, (l * spec.width) / 2, body),
                )
              )
                rim++;
        }
        still = Math.abs(c.v) < 0.04 && left < 2.2 ? still + 1 : 0;
        if (still < 120) continue;
        if (wait) {
          first = acaciaClearance(body, spec.length, spec.width);
          assert.ok(
            first > 0.2 && first < 1.66,
            JSON.stringify({ index, wet, first }),
          );
          margin2 = Math.min(margin2, first);
          wait = false;
          still = 0;
          continue;
        }
        const yaw = angle(c.yaw - crossing.axis.yaw);
        const m =
          -frame(body, crossing.axis).u -
          crossing.setback -
          0.5 *
            (Math.cos(yaw) * spec.length +
              Math.abs(Math.sin(yaw)) * spec.width);
        min = Math.min(min, m);
        max = Math.max(max, m);
        done = true;
        break;
      }
      assert.ok(done && !rim, JSON.stringify({ index, wet, rim, pos, v: c.v }));
      runs++;
    }
  t.diagnostic(
    JSON.stringify({ mode, runs, min, max, error, load, logs, margin2 }),
  );
  assert.ok(
    runs === 24 && min > 0.5 && max < 2.2 && error < 0.45 && load > 500,
  );
  return logs;
}
test("Acacia · doce coches paran en la línea, giran a Hortensia y frenan ante el segundo paso", (t) => {
  assert.equal(run(t, "stop"), 0);
});
test("Acacia · cruzar la línea sin parar registra una sola falta por coche", (t) => {
  assert.equal(run(t, "roll"), 24);
});
test("Hortensia · doce coches bajan desde Nardo y frenan antes del primer paso", (t) => {
  assert.equal(run(t, "main"), 0);
});

function driver(edge: number, next: number, slot: number, remaining: number) {
  const t = 1 - remaining / net.len(edge);
  return {
    ...net.point(edge, t, true),
    v: 4.65,
    t,
    edge,
    next,
    slot,
    braking: false,
    wait: 0,
    target: 0.89,
    done: false,
    indicator: 0,
  };
}
test("Acacia · tres coches esperan en el STOP a los que bajan por Hortensia y a los peatones", (t) => {
  const seen = { gap: Infinity, person: Infinity, dwell: Infinity, sec: 0 };
  for (const wet of [false, true])
    for (const reverse of [false, true])
      for (const phase of [0, 4, 9]) {
        const traffic = new Traffic(net, 0, 85, wet);
        const fleet = [
          driver(56949, 159655, 1, 16),
          driver(56949, 159655, 2, 26),
          driver(56949, 159655, 3, 37),
          driver(159652, 159653, 4, 22 + phase),
          driver(159652, 159653, 5, 36 + phase),
          driver(159652, 159653, 0, 52 + phase),
        ];
        traffic.agents.push(...(reverse ? fleet.reverse() : fleet));
        const viewer = { ...at(-30, 12, acaciaAxis), v: 0, index: 0 };
        const still = new Map<number, number>(),
          held = new Map<number, number>();
        let finished = 0,
          sec = 0,
          jump = 0,
          lateral = 0,
          cut = 0;
        for (let n = 0; n < 120 * 30 && finished < 6; n++) {
          sec = n / 30;
          traffic.school.tick(sec, viewer, traffic.agents, []);
          const before = new Map(
            traffic.agents.map((a) => [a.slot!, { ...a }]),
          );
          traffic.tick(1 / 30, sec, viewer);
          for (const a of traffic.agents) {
            const spec = cars[trafficModel(a.slot!)],
              old = before.get(a.slot!)!;
            // The garage on the second link has no guided entrance.
            if (![...chain, 56949].includes(a.edge)) continue;
            const turn = 30 * Math.abs(angle(a.yaw - old.yaw));
            lateral = Math.max(lateral, turn * a.v);
            if (n > 18)
              jump = Math.max(jump, Math.abs(distance(a, old) - a.v / 30));
            for (const b of traffic.agents)
              if (a.slot! < b.slot!)
                seen.gap = Math.min(
                  seen.gap,
                  hullDistance(a, spec, b, cars[trafficModel(b.slot!)]),
                );
            for (const w of traffic.school.walkers)
              if (w.crossingNode && w.progress > 0 && w.progress < 1)
                seen.person = Math.min(
                  seen.person,
                  hullDistance(a, spec, w, { length: 0.55, width: 0.55 }),
                );
            if (onVioleta(a.lane) && a.lane.violeta.acacia) {
              const room = a.lane.violeta.hold - a.t * a.lane.violeta.length;
              if (a.v < 0.07 && room < 0.6 && room > -0.2)
                still.set(a.slot!, (still.get(a.slot!) ?? 0) + 1 / 30);
              if (room < -0.2 && !held.has(a.slot!)) {
                held.set(a.slot!, still.get(a.slot!) ?? 0);
                // Nobody from the main street should have to brake for it.
                for (const b of traffic.agents) {
                  const { u, q } = frame(b, acaciaAxis);
                  if (b !== a && Math.abs(q + 0.9) < 1 && u > -8 && u < 12)
                    if (b.v > 1) cut++;
                }
              }
            }
          }
          traffic.agents = traffic.agents.filter((a) => {
            if (
              [...chain.slice(0, 5), 56949].includes(a.edge) ||
              (a.edge === 159656 && a.t * net.len(159656) < 8)
            )
              return true;
            finished++;
            return false;
          });
        }
        const result = {
          wet,
          reverse,
          phase,
          finished,
          sec,
          jump,
          lateral,
          cut,
          held: [...held.values()],
          stuck: traffic.agents.map((a) => [
            a.slot,
            a.edge,
            a.v,
            frame(a, acaciaAxis),
          ]),
        };
        assert.ok(
          finished === 6 &&
            held.size === 3 &&
            result.held.every((s) => s >= 1.4) &&
            jump < 0.05 &&
            lateral < 2.4 &&
            cut === 0,
          JSON.stringify(result),
        );
        seen.dwell = Math.min(seen.dwell, ...result.held);
        seen.sec = Math.max(seen.sec, sec);
      }
  t.diagnostic(JSON.stringify(seen));
  assert.ok(seen.gap > 0.5 && seen.person > 1);
});

test("Acacia · el tráfico de Hortensia no entra en contra de la flecha", () => {
  assert.ok(net.choices(159654).includes(-56949));
  const traffic = new Traffic(net, 0, 85, false);
  const viewer = { ...at(-30, 12, acaciaAxis), v: 0, index: 0 };
  let n = 0;
  for (let j = 0; j < 40; j++) {
    traffic.agents = [driver(159653, 159654, j % 6, 3)];
    for (let i = 0; i < 30 * 8; i++) {
      traffic.tick(1 / 30, j * 9 + i / 30, viewer);
      const [a] = traffic.agents;
      if (!a) break;
      assert.notEqual(a.edge, -56949);
      if (a.edge === 159655) {
        n++;
        break;
      }
    }
  }
  assert.equal(n, 40);
});

test("Hortensia · los peatones de los dos pasos pisan la acera y esperan su turno", (t) => {
  const traffic = new Traffic(net, 0, 85, false);
  const viewer = { ...at(32, 12, acaciaAxis), v: 0, index: 0 };
  const crossed = new Set<number>();
  let gap = 0;
  for (let n = 0; n < 90 * 30; n++) {
    traffic.school.tick(n / 30, viewer, [], []);
    for (const w of traffic.school.walkers) {
      const walk = acaciaWalks.find((v) => v.node === w.crossingNode);
      if (!walk) continue;
      if (w.progress > 0.4 && w.progress < 0.6) crossed.add(walk.node);
      const { u, q } = frame(w, walk.axis);
      assert.ok(Math.abs(u) < 2.4 && Math.abs(q) < walk.half + 2.2);
      gap = Math.max(gap, Math.abs(q) - walk.half);
    }
  }
  t.diagnostic(JSON.stringify({ gap }));
  assert.equal(crossed.size, 2);
});

test("Acacia · la guía espera medio metro antes de la línea", () => {
  const p = guide.position(guide.hold);
  assert.ok(Math.abs(frame(p, acaciaLane).u - acaciaHold) < 0.02);
  const c = acaciaClearance(p, 4.95, 1.98);
  assert.ok(c > 0.45 && c < 0.65);
});
