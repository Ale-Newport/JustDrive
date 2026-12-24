import { Bus, busBody, busPaths } from "../core/transit.ts";
import { nardoRims, nardoPaint } from "../core/nardo.ts";
import { acaciaRims } from "../core/acacia.ts";
import { ojedaPoint, ojedaRims } from "../core/ojeda.ts";
import { mimosaRims } from "../core/mimosa.ts";
import type { TestContext } from "node:test";
import { nardoEntries } from "../core/violeta-lanes.ts";
import { hortensiaWalk } from "../core/nardo.ts";
import hortensia from "../core/hortensia.json";
import { net, binary } from "./network-fixture.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { at, frame } from "../core/light-frame.ts";
import { angle, clamp, distance, width } from "../core/network.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import { Traffic } from "../core/traffic.ts";
import {
  mimosaAxis,
  mimosaPavement,
  mimosaPoint,
  mimosaTrim,
} from "../core/mimosa.ts";
import { violetaWalk, violetaRims, violetaPaint } from "../core/violeta.ts";
import {
  violetaEntries,
  violetaRoute,
  onVioleta,
} from "../core/violeta-lanes.ts";
import { insideBuilding } from "../core/archivero-blocks.ts";
import { approach } from "../core/venues.ts";
import survey from "../core/violeta.json";

test("Violeta · cinco ejes emparejados, una línea en Gardenia y cuatro uniones con la red", (t) => {
  const start = approach(net, "Violeta · Cruce con Gardenia")!;
  assert.equal(start.edge, 30849);
  assert.equal(net.controls.get(net.to(30850))![1], violetaWalk.node);
  assert.deepEqual(
    survey.flights.map((f) => f.stripes.length),
    [5, 5, 0],
  );
  const [ma, prior, old] = survey.flights;
  const drift = Math.max(
    ...ma.stripes.map(([q], i) => Math.abs(q - prior.stripes[i][0])),
  );
  assert.ok(drift < 0.19 && Math.abs(ma.bar[0] - old.bar[0]) < 0.14);
  assert.equal(violetaPaint.length, 6);
  for (const mark of violetaPaint)
    for (const p of [mark.a, mark.b])
      assert.ok(mimosaPavement(mimosaPoint(...p)));
  const ends = violetaRims.flatMap((r) => [
    mimosaPoint(...r[0]),
    mimosaPoint(...r.at(-1)!),
  ]);
  for (const i of [30849, 30851, 56956, 56957]) {
    const len = net.len(i),
      { start, end } = mimosaTrim(i, len)!;
    for (const side of [-1, 1]) {
      const p = at(
        0,
        side * width(net.way(i)) * 0.5,
        net.point(i, (start || end) / len),
      );
      assert.ok(ends.some((q) => distance(q, p) < 0.001));
    }
  }
  const blocks: number[][] = [
    ...JSON.parse(new TextDecoder().decode(binary("tiles/45_10"))),
    ...JSON.parse(new TextDecoder().decode(binary("tiles/45_9"))),
  ];
  for (let x = 285; x <= 286; x++)
    for (let z = 61; z < 63; z++)
      blocks.push(...(net.palmas!.city.additions[x * 512 + z] ?? []));
  let hit = 0;
  for (const row of violetaRims)
    for (const v of row) {
      const p = mimosaPoint(...v);
      if (blocks.some((b) => insideBuilding(b, p.x, p.z))) hit++;
    }
  t.diagnostic(
    JSON.stringify({ drift, kerbs: violetaRims.flat().length, hit }),
  );
  assert.equal(hit, 0);
});

function supportSweep(t: TestContext, entries: number[]) {
  const raw: typeof net = Object.create(net);
  raw.height = raw.groundHeight;
  const terrain = { grade: 0, bank: 0, twist: 0, change: 0 };
  let count = 0,
    routes = 0,
    grade = 0,
    bank = 0,
    twist = 0,
    change = 0,
    radius = Infinity,
    rim = 0,
    heading = 0;
  for (const edge of entries)
    for (const dest of net.choices(edge)) {
      routes++;
      const { violeta: g } = violetaRoute(net, edge, dest)!;
      const end = net.point(dest, g.exit / net.len(dest), true);
      assert.ok(distance(g.position(0), net.point(edge, 0, true)) < 0.001);
      assert.ok(distance(g.position(g.length), end) < 0.001);
      heading = Math.max(
        heading,
        Math.abs(angle(g.position(g.length).yaw - end.yaw)),
      );
      for (const spec of cars) {
        let prev: number | undefined, previousRaw: number | undefined;
        for (let s = g.hold - 8; s < g.length; s += 0.1) {
          const p = g.position(s),
            sample = net.contactPlane(p, edge, spec);
          const direct = raw.contactPlane(p, edge, spec);
          terrain.grade = Math.max(terrain.grade, Math.abs(direct.grade));
          terrain.bank = Math.max(terrain.bank, Math.abs(direct.bank));
          terrain.twist = Math.max(terrain.twist, Math.abs(direct.twist));
          if (previousRaw !== undefined)
            terrain.change = Math.max(
              terrain.change,
              Math.abs(direct.grade - previousRaw),
            );
          previousRaw = direct.grade;
          grade = Math.max(grade, Math.abs(sample.grade));
          bank = Math.max(bank, Math.abs(sample.bank));
          twist = Math.max(twist, Math.abs(sample.twist));
          if (prev !== undefined)
            change = Math.max(change, Math.abs(sample.grade - prev));
          prev = sample.grade;
          count++;
        }
      }
      for (let s = g.hold - 5; s < g.length - 0.05; s += 0.1) {
        const rate =
          Math.abs(angle(g.position(s + 0.05).yaw - g.position(s - 0.05).yaw)) /
          0.1;
        radius = Math.min(radius, 1 / rate);
        assert.ok(g.pace(s, true) <= g.pace(s, false));
        for (const sign of [-1, 1])
          for (let h = -1; h <= 1; h += 0.125) {
            const p = at(h * 2.475, sign * 0.99, g.position(s));
            if (!mimosaPavement(p)) rim++;
          }
      }
    }
  t.diagnostic(
    JSON.stringify({
      count,
      terrain,
      routes,
      grade,
      bank,
      twist,
      change,
      radius,
      rim,
      heading,
    }),
  );
  return { routes, grade, terrain, bank, twist, change, rim, radius, heading };
}
test("Nardo · apoyo y continuidad en siete trayectorias entre Violeta, Nardo y Hortensia", (t) => {
  const { routes, terrain, grade, bank, twist, change, rim, radius, heading } =
    supportSweep(t, nardoEntries);
  assert.equal(routes, 7);
  assert.ok(
    rim === 0 &&
      radius > 5.5 &&
      heading < 0.001 &&
      grade < terrain.grade &&
      bank < 0.017 &&
      bank < terrain.bank &&
      change < 0.00075 &&
      change < terrain.change &&
      twist < 0.0053 &&
      twist < terrain.twist,
  );
});
test("Violeta · cinco recorridos dirigidos, apoyo de doce coches y continuidad al entrar en Gardenia", (t) => {
  const { routes, terrain, grade, bank, twist, change, rim, radius, heading } =
    supportSweep(t, violetaEntries);
  assert.ok(
    routes === 5 &&
      grade < terrain.grade &&
      bank < terrain.bank &&
      twist < terrain.twist &&
      change < terrain.change &&
      rim === 0 &&
      radius > 4.5 &&
      heading < 0.001 &&
      twist < 0.0055 &&
      bank < 0.04 &&
      grade < 0.063 &&
      change < 0.00072,
  );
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
const observer = { ...at(76, -63, mimosaAxis), index: 0, v: 0 };
function run(
  wet: boolean,
  reverse: boolean,
  variant: number,
  blocked: boolean,
) {
  const traffic = new Traffic(net, 0, 85, wet);
  const carsIn = [
    driver(30849, variant & 1 ? 56957 : 30850, 1, 29),
    driver(-56957, 30850, 2, 27),
    driver(56956, variant & 2 ? 56957 : 30850, 3, 26),
    driver(30849, variant & 1 ? 30850 : 56957, 4, 40),
    driver(56956, variant & 2 ? 30850 : 56957, 5, 37),
  ];
  traffic.agents.push(...(reverse ? carsIn.reverse() : carsIn));
  let clear = Infinity,
    people = Infinity,
    rate = 0,
    lateral = 0,
    held = 0,
    turns = 0,
    finished = 0,
    sec = 0,
    violations = 0,
    jump = 0;
  const signals = new Set<number>();
  for (let i = 0; i < 30 * 90; i++) {
    sec = i / 30;
    const closed = blocked && sec < 18;
    const player = closed
      ? { ...net.point(30850, 0.012, true), v: 0, index: 0 }
      : observer;
    const before = traffic.agents.map((d) => ({ ...d }));
    traffic.school.tick(sec, player, traffic.agents, []);
    traffic.tick(1 / 30, sec, player);
    for (const a of traffic.agents) {
      const spec = cars[trafficModel(a.slot!)];
      const prev = before.find((d) => a.slot === d.slot)!;
      const omega = 30 * Math.abs(angle(a.yaw - prev.yaw));
      rate = Math.max(rate, omega);
      lateral = Math.max(lateral, omega * a.v);
      // The render pose eases into motion during the initial 0.6 s.
      if (i > 18) jump = Math.max(jump, Math.abs(distance(prev, a) - a.v / 30));
      if (a.indicator) signals.add(a.slot!);
      if (a.v < 0.1) held++;
      for (const b of traffic.agents)
        if (a.slot! < b.slot!)
          clear = Math.min(
            clear,
            hullDistance(a, spec, b, cars[trafficModel(b.slot!)]),
          );
      if (closed) {
        clear = Math.min(clear, hullDistance(a, spec, player, cars[0]));
        if (
          !onVioleta(a.lane) ||
          a.lane.violeta.hold - a.t * a.lane.violeta.length < -0.22
        )
          violations++;
      }
      for (const b of traffic.school.walkers)
        if (b.crossingNode && b.progress > 0 && b.progress < 1)
          people = Math.min(
            people,
            hullDistance(a, spec, b, { width: 0.55, length: 0.55 }),
          );
      if (onVioleta(prev.lane) && !onVioleta(a.lane)) turns++;
    }
    traffic.agents = traffic.agents.filter((a) => {
      if (onVioleta(a.lane) || a.t * net.len(a.edge) < 21) return true;
      finished++;
      return false;
    });
    if (finished === 5) break;
  }
  return {
    wet,
    reverse,
    variant,
    blocked,
    finished,
    turns,
    held,
    clear,
    people,
    lateral,
    rate,
    jump,
    violations,
    signals: signals.size,
    sec,
    stuck: traffic.agents.map((a) => [
      a.slot,
      a.edge,
      a.v,
      frame(a, mimosaAxis),
    ]),
  };
}
test("Violeta · tres colas, cinco coches y un jugador ocupando el centro del cruce", (t) => {
  const runs = [];
  for (const wet of [false, true])
    for (const reverse of [false, true])
      for (let i = 0; i < 4; i++)
        for (const blocked of [false, true]) {
          const r = run(wet, reverse, i, blocked);
          runs.push(r);
          if (
            r.finished !== 5 ||
            r.clear < 0.6 ||
            r.rate > 1 ||
            r.violations ||
            r.jump > 0.04
          )
            t.diagnostic(JSON.stringify(r));
        }
  const result = {
    runs: runs.length,
    min: Math.min(...runs.map((r) => r.clear)),
    sec: Math.max(...runs.map((r) => r.sec)),
    jump: Math.max(...runs.map((r) => r.jump)),
    lateral: Math.max(...runs.map((r) => r.lateral)),
    rate: Math.max(...runs.map((r) => r.rate)),
  };
  t.diagnostic(JSON.stringify(result));
  assert.ok(
    runs.every(
      (r) =>
        r.finished === 5 &&
        r.turns === 5 &&
        r.held &&
        r.clear > 0.6 &&
        r.violations === 0 &&
        r.signals === 3 &&
        r.jump < 0.04 &&
        r.rate < 0.7 &&
        r.lateral < 2.2 &&
        r.sec < 55,
    ),
  );
});
function driveToCrossing(t: TestContext, nardo: boolean, service = false) {
  let nearestBus = Infinity,
    nearestCar = Infinity,
    nearestWalker = Infinity,
    maxWait = 0,
    passed = 0;
  const crossing = nardo ? hortensiaWalk : violetaWalk;
  const dest = nardo ? 159651 : 30850;
  let min = Infinity,
    max = 0,
    error = 0,
    load = Infinity,
    runs = 0,
    touched = 0,
    maxRoll = 0;
  for (const edge of service ? [30851] : nardo ? nardoEntries : violetaEntries)
    for (const wet of [false, true])
      for (const [index, spec] of cars.entries()) {
        const guide = violetaRoute(net, edge, dest)!.violeta;
        const path = (s: number) =>
          nardo && s >= guide.length - guide.exit + net.len(dest)
            ? net.point(
                159652,
                (s - guide.length + guide.exit - net.len(dest)) /
                  net.len(159652),
                true,
              )
            : s < guide.length
              ? guide.position(s)
              : net.point(
                  dest,
                  (s - guide.length + guide.exit) / net.len(dest),
                  true,
                );
        const departure = guide.hold - (nardo ? 10 : 5);
        const c = vehicle(index, path(departure));
        const traffic = service ? new Traffic(net, 0, 85, wet) : undefined;
        if (traffic) {
          traffic.service.runs = lines.map(
            (p, j) =>
              new Bus(p, p.junctions.get(net.to(edge))! - (j ? 34 : 31), 4),
          );
          traffic.agents.push(
            driver(30851, -229030, 2, 34),
            driver(30851, 159648, 5, 45),
          );
        }
        let holding = service,
          waited = 0;
        const waitAt = net.len(edge) - 7;
        c.gear = 1;
        const u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 };
        let pos = departure - spec.base * spec.staticFront,
          restart = false,
          crossed = false,
          stopped = 0,
          peak = 0,
          rim = 0,
          margin = 0,
          paint = 0;
        for (let n = 0; n < (service ? 80 : 29) / step; n++) {
          const rear = at(-spec.staticFront * spec.base, 0, c);
          pos += frame(rear, path(pos)).u;
          const target = path(pos + 3.45);
          const diff = angle(
            Math.atan2(target.z - rear.z, target.x - rear.x) - c.yaw,
          );
          const command =
            (Math.atan2(
              2 * spec.base * Math.sin(diff),
              distance(target, rear),
            ) *
              (1 + 0.012 * c.v * c.v)) /
            spec.steer;
          u.steer += clamp(
            clamp(command, -1, 1) - u.steer,
            -step * 2.6,
            step * 2.6,
          );
          if (traffic && n % 4 === 0) {
            traffic.school.tick(
              n * step,
              c,
              traffic.agents,
              traffic.service.actors,
            );
            traffic.tick(
              4 * step,
              n * step,
              c,
              pos < guide.length
                ? edge
                : pos < guide.length - guide.exit + net.len(dest)
                  ? dest
                  : 159652,
            );
            const centre = bodyCenter(c, spec);
            for (const b of traffic.service.actors)
              nearestBus = Math.min(
                nearestBus,
                hullDistance(centre, spec, b, busBody),
              );
            for (const a of traffic.agents)
              nearestCar = Math.min(
                nearestCar,
                hullDistance(centre, spec, a, cars[trafficModel(a.slot!)]),
              );
            for (const w of traffic.school.walkers)
              if (
                w.crossingNode === crossing.node &&
                w.progress > 0 &&
                w.progress < 1
              )
                nearestWalker = Math.min(
                  nearestWalker,
                  hullDistance(centre, spec, w, { width: 0.55, length: 0.55 }),
                );
            if (
              holding &&
              waited > 120 &&
              traffic.service.runs.every(
                (b) =>
                  b.actor.travel - b.path.junctions.get(net.to(edge))! > 13,
              )
            ) {
              holding = false;
              maxWait = Math.max(maxWait, waited * step);
              passed += 2;
            }
          }
          const left = holding
            ? waitAt - pos - (spec.base + spec.length) / 2
            : restart
              ? Infinity
              : guide.length -
                guide.exit +
                net.len(dest) -
                crossing.setback -
                pos -
                (spec.base + spec.length) / 2;
          const speed = Math.min(
            pos < guide.length ? (wet ? 3.05 : 3.47) : wet ? 5.4 : 5.95,
            Math.sqrt(Math.max(0, 3.8 * (left - 1.6))),
          );
          const input = speed - c.v;
          u.gas = clamp(0.06 + input * 0.38, 0, 0.49);
          u.brake = left < 1.78 ? 0.65 : clamp(-input * 0.42, 0, 0.55);
          if (u.brake > 0) u.gas = 0;
          const plane = net.contactPlane(
            c,
            pos < guide.length
              ? edge
              : nardo && pos >= guide.length - guide.exit + net.len(dest)
                ? 159652
                : dest,
            spec,
          );
          advance(c, u, plane, wet, true, false, undefined, wet ? 3 : 0);
          peak = Math.max(peak, c.v);
          const centre = bodyCenter(c, spec);
          error = Math.max(error, Math.abs(frame(rear, path(pos)).q));
          if (n % 4 === 0)
            for (const h of [-1, 1])
              for (const l of [-1, 1]) {
                const p = at(
                  (h * spec.length) / 2,
                  (l * spec.width) / 2,
                  centre,
                );
                if (!mimosaPavement(p)) rim++;
              }
          for (const [w, p] of plane.patches!.entries()) {
            if ((p.paintShare ?? 0) > 0.1) paint++;
            if (n > 50) load = Math.min(load, c.tyres[w].load);
          }
          if (holding) {
            if (left < 2.1 && Math.abs(c.v) < 0.04) waited++;
            continue;
          }
          if (restart) {
            if (frame(centre, crossing.axis).u > 10) {
              crossed = true;
              break;
            }
            continue;
          }
          const yaw = angle(c.yaw - crossing.axis.yaw);
          margin =
            -frame(centre, crossing.axis).u -
            (nardo
              ? hortensia.flights[0].bar![0] +
                0.32 +
                hortensia.flights[0].bar![1] * 0.5
              : survey.flights[0].stripes.at(-1)![3] - 42.4) -
            0.5 *
              (Math.abs(Math.cos(yaw)) * spec.length +
                Math.abs(Math.sin(yaw)) * spec.width);
          stopped = left < 2.1 && Math.abs(c.v) < 0.04 ? stopped + 1 : 0;
          if (stopped >= 120) {
            if (!nardo) break;
            assert.equal(paint, 0);
            restart = true;
          }
        }
        min = Math.min(min, margin);
        max = Math.max(max, margin);
        if (paint) touched++;
        assert.ok(
          stopped >= 120 &&
            peak >= (nardo ? 2.8 : 5) &&
            !rim &&
            margin >= (nardo ? 1.1 : 2.45) &&
            (!nardo || (crossed && paint > 0)) &&
            (edge !== 56956 || paint > 0),
          JSON.stringify({
            edge,
            wet,
            index,
            rim,
            margin,
            peak,
            stopped,
            paint,
          }),
        );
        maxRoll = Math.max(maxRoll, rim);
        runs++;
      }
  t.diagnostic(
    JSON.stringify({ runs, min, max, error, load, touched, maxRoll }),
  );

  if (service) {
    const summary = { nearestBus, nearestCar, nearestWalker, maxWait, passed };
    t.diagnostic(JSON.stringify(summary));
    assert.ok(
      passed === 48 &&
        nearestBus > 1.5 &&
        nearestCar > 0.5 &&
        nearestWalker > 1 &&
        maxWait > 2,
    );
  }
  return { runs, touched, error, load, maxRoll, min, max };
}
test("Hortensia · frenada después del giro en los doce coches, con suelo seco y mojado", (t) => {
  const { runs, touched, error, load, maxRoll, min, max } = driveToCrossing(
    t,
    true,
  );
  assert.ok(
    runs === 72 &&
      touched === 72 &&
      error < 0.28 &&
      load > 700 &&
      maxRoll === 0 &&
      min > 1.1 &&
      max < 1.6,
  );
});
test("Violeta · doce vehículos desde cada ramal frenan antes del paso cuesta abajo en seco y con agua", (t) => {
  const { runs, touched, error, load, maxRoll, min, max } = driveToCrossing(
    t,
    false,
  );
  assert.ok(
    runs === 72 &&
      touched === 24 &&
      error < 0.32 &&
      load > 650 &&
      maxRoll === 0 &&
      min > 2.45 &&
      max < 2.8,
  );
});
test("Violeta · tres turismos esperan la salida de un peatón en la bajada y reanudan la marcha", (t) => {
  for (const wet of [false, true])
    for (const offset of [2, 6]) {
      const traffic = new Traffic(net, 0, 85, wet);
      const viewer = { ...at(-12, 6, violetaWalk.axis), v: 0, index: 0 };
      const fleet = [0, 1, 2].map((j) => driver(30850, 30851, j, 26 + j * 10));
      traffic.agents.push(...fleet);
      let min = Infinity,
        margin = Infinity,
        person = Infinity,
        stops = 0,
        finished = 0,
        active = false;
      for (let n = 0; n < 1500; n++) {
        const sec = n / 30;
        traffic.school.tick(sec, viewer, traffic.agents, []);
        if (sec < offset) continue;
        traffic.tick(1 / 30, sec, viewer);
        const p = traffic.school.walkers.find(
          (p) => p.crossingNode === violetaWalk.node,
        );
        for (const a of traffic.agents) {
          const spec = cars[trafficModel(a.slot!)];
          for (const b of traffic.agents)
            if (a.slot! < b.slot!)
              min = Math.min(
                min,
                hullDistance(a, spec, b, cars[trafficModel(b.slot!)]),
              );
          if (p && p.progress > 0 && p.progress < 1) {
            active = true;
            person = Math.min(
              person,
              hullDistance(a, spec, p, { length: 0.55, width: 0.55 }),
            );
            const remaining =
              -frame(a, violetaWalk.axis).u - spec.length / 2 - 2.487;
            if (a.v < 0.07) stops++;
            if (remaining > -5) margin = Math.min(margin, remaining);
          }
        }
        traffic.agents = traffic.agents.filter((a) => {
          if (a.edge === 30850 || a.t * net.len(30851) < 10) return true;
          finished++;
          return false;
        });
        if (finished === 3) break;
      }
      t.diagnostic(
        JSON.stringify({ wet, offset, person, min, margin, stops, finished }),
      );
      assert.ok(
        active &&
          person > 1 &&
          min > 0.45 &&
          margin > 0.6 &&
          stops &&
          finished === 3,
      );
    }
});

test("Nardo · cuatro brazos enlazados, seis franjas, barra y cinco discontinuas", (t) => {
  const entry = approach(net, "Violeta · Cruce con Nardo")!;
  assert.ok(entry.edge === 30851 && entry.d < 0.01);
  assert.equal(net.controls.get(net.to(159651))![1], hortensiaWalk.node);
  assert.deepEqual(
    hortensia.flights.map((f) => [f.stripes.length, f.divider.length]),
    [
      [4, 5],
      [6, 0],
      [6, 15],
    ],
  );
  const [ma, f21, f18] = hortensia.flights;
  const drift = (f: typeof ma) =>
    Math.max(
      ...f.stripes.map(([k, t]) =>
        Math.abs(t - f21.stripes.find((r) => r[0] === k)![1]),
      ),
    );
  assert.ok(drift(f18) < 0.075 && drift(ma) < 0.21);
  assert.ok(Math.abs(f21.bar![0] - ma.bar![0]) < 0.15);
  assert.equal(nardoPaint.length, 12);
  const arms = [...mimosaRims, ...violetaRims]
    .flat()
    .map((x) => mimosaPoint(...x));
  arms.push(...ojedaRims.flat().map((x) => ojedaPoint(...x)));
  arms.push(...acaciaRims.flat().map((x) => mimosaPoint(...x)));
  let n = 0;
  const buildings: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_9")),
  );
  for (let x = 285; x <= 287; x++)
    for (let z = 61; z <= 62; z++)
      buildings.push(...(net.palmas!.city.additions[x * 512 + z] ?? []));
  for (const row of nardoRims) {
    for (const end of [row[0], row.at(-1)!])
      assert.ok(arms.some((p) => distance(p, mimosaPoint(...end)) < 0.001));
    for (let j = 1; j < row.length; j++) {
      const p = mimosaPoint(...row[j - 1]),
        q = mimosaPoint(...row[j]);
      const v = {
        x: 0.5 * (p.x + q.x),
        z: 0.5 * (p.z + q.z),
        yaw: Math.atan2(q.z - p.z, q.x - p.x),
      };
      assert.ok(!buildings.some((b) => insideBuilding(b, v.x, v.z)));
      assert.ok(
        mimosaPavement(at(0, 0.1, v)) && !mimosaPavement(at(0, -0.1, v)),
        JSON.stringify(v),
      );
      n++;
    }
  }
  for (const { a, b } of nardoPaint)
    for (const p of [a, b]) assert.ok(mimosaPavement(mimosaPoint(...p)));
  const left = net.point(159651, 1, true),
    right = net.point(159652, 0, true);
  assert.ok(
    distance(left, right) < 1e-5 && Math.abs(left.yaw - right.yaw) < 1e-5,
  );
  t.diagnostic(JSON.stringify({ n, drift18: drift(f18), driftMA: drift(ma) }));
});
const lines = busPaths(net);
function runNardo(
  wet: boolean,
  reverse: boolean,
  k: number,
  withBuses: boolean,
) {
  const traffic = new Traffic(net, 0, 85, wet);
  const buses = lines.map(
    (path, j) =>
      new Bus(path, path.junctions.get(net.to(30851))! - (j ? 49 : 46), 4),
  );
  if (withBuses)
    traffic.service.runs = reverse ? buses.slice().reverse() : buses;
  const exits = [159651, 159648, -229030];
  const fleet = [
    driver(30851, exits[k % 3], 1, 25),
    driver(30851, exits[(k + 1) % 3], 4, 36),
    driver(30851, exits[(k + 2) % 3], 3, 47),
    driver(-159648, k & 1 ? 159651 : -229030, 2, 23),
    driver(229030, k & 2 ? 159651 : 159648, 5, 24),
  ];
  traffic.agents.push(...(reverse ? fleet.slice().reverse() : fleet));
  const observer = { ...at(-35, -43, mimosaAxis), index: 0, v: 0 };
  let sec = 0,
    clear = Infinity,
    coach = Infinity,
    bus = Infinity,
    person = Infinity,
    held = 0,
    finished = 0,
    turn = 0,
    lateral = 0,
    walk = 0;
  for (let j = 0; j < 90 * 30; j++) {
    sec = j / 30;
    traffic.school.tick(sec, observer, traffic.agents, traffic.service.actors);
    const before = fleet.map((a) => a.yaw);
    traffic.tick(1 / 30, sec, observer);
    if (withBuses)
      coach = Math.min(
        coach,
        hullDistance(buses[0].actor, busBody, buses[1].actor, busBody),
      );
    for (const a of traffic.agents) {
      const spec = cars[trafficModel(a.slot!)];
      const rate =
        30 *
        Math.abs(
          angle(a.yaw - before[fleet.findIndex((b) => b.slot === a.slot)]),
        );
      turn = Math.max(turn, rate);
      lateral = Math.max(lateral, rate * a.v);
      for (const b of traffic.agents)
        if (a.slot! < b.slot!)
          clear = Math.min(
            clear,
            hullDistance(a, spec, b, cars[trafficModel(b.slot!)]),
          );
      for (const b of traffic.service.actors)
        bus = Math.min(bus, hullDistance(a, spec, b, busBody));
      for (const b of traffic.school.walkers)
        if (
          b.crossingNode === hortensiaWalk.node &&
          b.progress > 0 &&
          b.progress < 1
        ) {
          walk++;
          person = Math.min(
            person,
            hullDistance(a, spec, b, { length: 0.55, width: 0.55 }),
          );
        }
      if (a.v < 0.1) held++;
    }
    traffic.agents = traffic.agents.filter((a) => {
      if (
        onVioleta(a.lane) ||
        a.edge === 159651 ||
        a.t * net.len(a.edge) < (a.edge === 159652 ? 9 : 20)
      )
        return true;
      finished++;
      return false;
    });
    if (
      finished === 5 &&
      (!withBuses ||
        buses.every(
          (b) => b.actor.travel > b.path.junctions.get(net.to(30851))! + 19,
        ))
    )
      break;
  }
  return {
    wet,
    reverse,
    k,
    withBuses,
    clear,
    coach,
    bus,
    person,
    held,
    finished,
    turn,
    lateral,
    walk,
    sec,
    stuck: traffic.agents.map((a) => [
      a.slot,
      a.edge,
      frame(a, mimosaAxis),
      a.v,
    ]),
    pos: withBuses
      ? buses.map((b) => b.actor.travel - b.path.junctions.get(net.to(30851))!)
      : [],
  };
}
test("Nardo · tráfico cruzado, peatón en Hortensia y encuentro con las dos guaguas de la línea 35", (t) => {
  const runs: ReturnType<typeof runNardo>[] = [];
  for (const wet of [false, true])
    for (const reverse of [false, true])
      for (let k = 0; k < 4; k++)
        for (const service of [false, true]) {
          const r = runNardo(wet, reverse, k, service);
          runs.push(r);
        }
  const fields = [
    "clear",
    "coach",
    "bus",
    "person",
    "sec",
    "turn",
    "lateral",
  ] as const;
  t.diagnostic(
    JSON.stringify({
      runs: runs.length,
      ...Object.fromEntries(
        fields.map((key, i) => [
          key,
          (i < 4 ? Math.min : Math.max)(...runs.map((r) => r[key])),
        ]),
      ),
    }),
  );
  for (const r of runs)
    assert.ok(
      r.finished === 5 &&
        r.clear > 1.2 &&
        r.bus > 0.5 &&
        r.turn < 0.65 &&
        r.person > 3 &&
        r.coach > 0.5 &&
        r.sec < 50 &&
        r.lateral < 2.2 &&
        r.walk > 0 &&
        r.held > 0,
      JSON.stringify(r),
    );
});
test("Nardo · el jugador espera a las dos guaguas con dos coches detrás y vuelve a frenar en Hortensia", (t) => {
  const { runs, touched } = driveToCrossing(t, true, true);
  assert.equal(runs, 24);
  assert.equal(touched, runs);
});
