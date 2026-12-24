import { net } from "../tests/network-fixture.ts";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import {
  gardenRoute,
  gardenEntries,
  gardenExits,
  onGarden,
} from "../core/gardenia.ts";
import { mimosaPavement, mimosaWalks, mimosaAxis } from "../core/mimosa.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { frame, at } from "../core/light-frame.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { schoolSetback } from "../core/saramago.ts";
import { venues, approach } from "../core/venues.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Bus, busBody, busPaths, Service } from "../core/transit.ts";
import { Traffic } from "../core/traffic.ts";
const paths = busPaths(net);

test("Mimosa · los tres arranques incorporan la 35 sin solapar al jugador", (t) => {
  let checked = 0,
    min = Infinity;
  for (const v of venues.filter((v) => v.name.includes("Mimosa"))) {
    const n = approach(net, v.name)!;
    assert.ok([56859, -56863, 56957].includes(n.edge));
    for (const [index, s] of cars.entries()) {
      const p = vehicle(index, net.point(n.edge, n.t, true)),
        service = new Service(net);
      service.populate(p, []);
      assert.deepEqual(
        service.actors.map((x) => x.bus),
        [0, 1],
      );
      for (const a of service.actors) {
        const d = hullDistance(bodyCenter(p, s), s, a, busBody);
        assert.ok(d > 10);
        min = Math.min(min, d);
      }
      checked++;
    }
  }
  assert.equal(checked, 36);
  t.diagnostic(JSON.stringify({ checked, min }));
});

test("Mimosa · la carrocería más holgada sigue dentro del firme hasta el estrechamiento", (t) => {
  let checked = 0;
  for (const sign of [-1, 1])
    for (let n = 56859; n <= 56863; n++)
      for (let j = 0; j <= 250; j++) {
        const p = net.point(n * sign, j / 250, true);
        for (const q of [-1.13, 1.13])
          for (const u of [-2.475, 0, 2.475]) {
            const v = at(u, q, p),
              station = frame(v, mimosaAxis).u;
            if (station < 0 || station > 153.7) continue;
            assert.ok(mimosaPavement(v));
            checked++;
          }
      }
  t.diagnostic(JSON.stringify({ checked }));
  assert.ok(checked > 13000);
});

test("Gardenia · las doce trayectorias enlazan las calles sin escalón y mantienen el apoyo", (t) => {
  let count = 0,
    routes = 0,
    grade = 0,
    bank = 0,
    twist = 0,
    change = 0,
    radius = Infinity;
  for (const [i, edge] of gardenEntries.entries())
    for (const [j, dest] of gardenExits.entries()) {
      if (i === j) continue;
      const { garden: g, edges } = gardenRoute(net, edge, dest);
      routes++;
      const incoming = net.point(
        [56860, -56863, 56957, 202571][i],
        i === 2 ? 0 : 1,
        true,
      );
      const outgoing = net.point([-56860, 56863, -56957, -202571][j], 0, true);
      for (const [s, p] of [
        [0, incoming],
        [g.length, outgoing],
      ] as const) {
        const a = g.position(s);
        assert.ok(
          distance(a, p) < 0.001 && Math.abs(angle(a.yaw - p.yaw)) < 0.08,
        );
      }
      for (const [k, e] of edges.entries()) {
        if (!k) continue;
        assert.ok(net.choices(edges[k - 1].edge).includes(e.edge));
        assert.ok(distance(edges[k - 1].position(1), e.position(0)) < 0.0001);
      }
      for (const spec of cars) {
        let prev: number | undefined;
        const support = { ...spec, staticFront: 0.5 };
        for (let s = 0; s < g.length; s += 0.1) {
          const p = g.position(s),
            sample = net.contactPlane(p, edge, support);
          grade = Math.max(grade, Math.abs(sample.grade));
          bank = Math.max(bank, Math.abs(sample.bank));
          twist = Math.max(twist, Math.abs(sample.twist));
          if (prev !== undefined)
            change = Math.max(change, Math.abs(sample.grade - prev));
          prev = sample.grade;
          count++;
        }
      }
      for (let s = 0.05; s < g.length - 0.05; s += 0.1) {
        const rate =
          Math.abs(angle(g.position(s + 0.05).yaw - g.position(s - 0.05).yaw)) /
          0.1;
        radius = Math.min(radius, 1 / rate);
        assert.ok(g.pace(s, true) <= g.pace(s, false));
        for (const sign of [-1, 1])
          for (let h = -1; h <= 1; h += 0.125) {
            const p = at(h * 2.475, sign * 0.99, g.position(s)),
              { q } = frame(p, mimosaAxis);
            if (q >= -12.8 && q <= 7.6) assert.ok(mimosaPavement(p));
          }
      }
    }
  t.diagnostic(
    JSON.stringify({ count, routes, grade, bank, twist, change, radius }),
  );
  assert.ok(
    routes === 12 &&
      grade < 0.06 &&
      bank < 0.061 &&
      twist < 0.0081 &&
      change < 0.0019 &&
      radius > 5.1,
  );
});

test("Gardenia · los doce coches giran desde parado y frenan antes de ambas cebras", (t) => {
  let count = 0,
    min = Infinity,
    max = 0,
    clearance = Infinity,
    worst = 0,
    load = Infinity;
  const start = approach(net, "Gardenia · Cruce con Mimosa")!;
  for (const [index, spec] of cars.entries())
    for (const [j, dest] of gardenExits.slice(0, 2).entries())
      for (const wet of [false, true]) {
        const guide = gardenRoute(net, start.edge, dest).garden;
        const crossing = mimosaWalks[j + 1];
        const setback = schoolSetback(crossing.node, dest);
        const c = vehicle(index, net.point(start.edge, start.t, true));
        c.gear = 1;
        const u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 };
        let pos = start.t * net.len(start.edge) - spec.base * spec.staticFront,
          peak = 0,
          paint = 0,
          rim = 0,
          err = 0,
          margin = 0,
          minLoad = 1e6,
          stopped = 0,
          heading = 0;
        for (let n = 0; n < 28 / step; n++) {
          const rear = at(-spec.staticFront * spec.base, 0, c);
          pos += frame(rear, guide.position(pos)).u;
          const target = guide.position(pos + 3.45);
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
          const left =
            guide.length - setback - pos - (spec.base + spec.length) / 2;
          const speed = Math.min(
            wet ? 3.2 : 3.6,
            Math.sqrt(Math.max(0, 3.8 * (left - 1.6))),
          );
          const input = speed - c.v;
          u.gas = clamp(0.06 + input * 0.38, 0, 0.49);
          u.brake = left < 1.78 ? 0.65 : clamp(-input * 0.42, 0, 0.55);
          if (u.brake > 0) u.gas = 0;
          const edge =
            pos < guide.yieldAt ? start.edge : pos < guide.split ? 56958 : dest;
          const plane = net.contactPlane(c, edge, spec);
          advance(c, u, plane, wet, true, false, undefined, wet ? 3 : 0);
          peak = Math.max(peak, c.v);
          const centre = bodyCenter(c, spec);
          err = Math.max(err, Math.abs(frame(rear, guide.position(pos)).q));
          if (n % 4 === 0)
            for (const h of [-1, 1])
              for (const l of [-1, 1]) {
                const p = at(
                  (h * spec.length) / 2,
                  (l * spec.width) / 2,
                  centre,
                );
                const { q } = frame(p, mimosaAxis);
                if (q >= -12.8 && q <= 7.6 && !mimosaPavement(p)) rim++;
              }
          for (const [w, p] of plane.patches!.entries()) {
            if ((p.paintShare ?? 0) > 0.1) paint++;
            if (n > 50) minLoad = Math.min(minLoad, c.tyres[w].load);
          }
          heading = angle(c.yaw - crossing.axis.yaw - (j ? 0 : Math.PI));
          margin =
            (j ? -1 : 1) * frame(centre, crossing.axis).u -
            setback -
            0.5 *
              (Math.abs(Math.cos(heading)) * spec.length +
                Math.abs(Math.sin(heading)) * spec.width);
          stopped = left < 2.1 && Math.abs(c.v) < 0.04 ? stopped + 1 : 0;
          if (stopped >= 120) break;
        }

        const side = Math.min(
          ...[-1, 1].flatMap((h) =>
            [-1, 1].map((l) => {
              const p = at(
                (h * spec.length) / 2,
                (l * spec.width) / 2,
                bodyCenter(c, spec),
              );
              const { u, q } = frame(p, mimosaAxis);
              return (q - 0.5 - 0.0061 * u) * (j ? 1 : -1);
            }),
          ),
        );
        count++;
        min = Math.min(min, margin);
        max = Math.max(max, margin);
        clearance = Math.min(clearance, side);
        worst = Math.max(worst, err);
        load = Math.min(load, minLoad);
        assert.ok(
          peak > 3 &&
            peak < 3.8 &&
            stopped >= 120 &&
            !rim &&
            Math.abs(heading) < 0.36,
        );
        if (j) assert.ok(paint > 0);
      }
  t.diagnostic(JSON.stringify({ count, min, max, clearance, worst, load }));
  assert.ok(
    count === 48 &&
      min > 1.2 &&
      max < 1.6 &&
      worst < 0.18 &&
      clearance > 0.13 &&
      load > 800,
  );
});

function driver(edge: number, dest: number, slot: number, offset: number) {
  const lane = gardenRoute(net, edge, dest),
    t = offset / lane.edges[0].length;
  return {
    ...lane.edges[0].position(t),
    slot,
    t,
    lane,
    edge,
    next: 0,
    v: 3,
    braking: false,
    wait: 0,
    target: 0.89,
    done: false,
    indicator: 0,
  };
}
const observer = { ...at(75, -12, mimosaAxis), index: 0, v: 0 };
function run(
  wet: boolean,
  reverse: boolean,
  shift: number,
  variant = 0,
  lead = 154,
) {
  const traffic = new Traffic(net, 0, 85, wet);
  const [x, y] = paths.map(
    (path, j) =>
      new Bus(path, path.junctions.get(57835)! - (j ? shift : lead), 4),
  );
  if (shift) traffic.service.runs = reverse ? [y, x] : [x, y];
  const drivers = [2, 4, 0, 5].map((slot, i) =>
    variant
      ? driver(
          gardenEntries[i],
          gardenExits[(i + variant) % 4],
          slot,
          i === 2 ? net.len(56957) * 0.7 : 0,
        )
      : driver(
          56957,
          (i + Number(reverse)) % 2 ? -56861 : 56862,
          slot,
          net.len(56957) - 7 - i * 8.6,
        ),
  );
  traffic.agents.push(...(variant && reverse ? drivers.reverse() : drivers));
  let bus = Infinity,
    car = Infinity,
    person = Infinity,
    coach = Infinity,
    turn = 0,
    lateral = 0,
    held = 0,
    finished = 0,
    sec = 0;
  const walks = new Set<number>(),
    signals = new Set<number>();
  for (let n = 0; n < 30 * 68; n++) {
    sec = n / 30;
    traffic.school.tick(sec, observer, traffic.agents, traffic.service.actors);
    const before = drivers.map((a) => a.yaw);
    traffic.tick(1 / 30, sec, observer);
    if (shift)
      coach = Math.min(coach, hullDistance(x.actor, busBody, y.actor, busBody));
    for (const a of traffic.agents) {
      assert.ok(a.slot !== undefined);
      const i = drivers.findIndex((d) => d.slot === a.slot),
        spec = cars[trafficModel(a.slot)];
      if (a.indicator) signals.add(a.slot);
      if (a.v < 0.1) held++;
      const rate = Math.abs(angle(a.yaw - before[i])) * 30;
      turn = Math.max(turn, rate);
      lateral = Math.max(lateral, rate * a.v);
      for (const b of traffic.service.actors)
        bus = Math.min(bus, hullDistance(a, spec, b, busBody));
      for (const b of traffic.agents)
        if (b.slot !== undefined && a.slot < b.slot)
          car = Math.min(
            car,
            hullDistance(a, spec, b, cars[trafficModel(b.slot)]),
          );
      for (const b of traffic.school.walkers)
        if (b.crossingNode && b.progress > 0 && b.progress < 1) {
          walks.add(b.crossingNode);
          person = Math.min(
            person,
            hullDistance(a, spec, b, { width: 0.55, length: 0.55 }),
          );
        }
    }
    traffic.agents = traffic.agents.filter((a) => {
      if (onGarden(a.lane)) return true;
      finished++;
      return false;
    });
    if (
      finished === 4 &&
      (variant ||
        (x.actor.travel > x.path.junctions.get(57835)! + 30 &&
          y.actor.travel > y.path.nardo!.clear + 5))
    )
      break;
  }
  const result = {
    wet,
    reverse,
    shift,
    lead,
    variant,
    sec,
    bus,
    car,
    person,
    coach,
    turn,
    lateral,
    held,
    finished,
    walks: walks.size,
    signals: signals.size,
  };
  assert.ok(
    finished === 4 &&
      walks.size === 3 &&
      walks.has(4278485237) &&
      held &&
      sec < 65 &&
      bus > 1.1 &&
      coach > 0.4 &&
      person > 2 &&
      car > 0.65 &&
      turn < 0.9 &&
      lateral < 3.6,
    JSON.stringify(result),
  );
  if (!variant)
    assert.ok(signals.size === 4 && car > 2.9 && lateral < 2.25 && turn < 0.65);
  return result;
}
test("Mimosa · cuatro coches en cola desde Gardenia y dos guaguas pasan por Nardo con peatones", (t) => {
  for (const wet of [false, true])
    for (const shift of [13, 21, 40, 92])
      for (const reverse of [false, true])
        t.diagnostic(JSON.stringify(run(wet, reverse, shift)));
});
test("Gardenia · entradas simultáneas desde los cuatro brazos y llegadas de ambas guaguas", (t) => {
  for (const wet of [false, true])
    for (const variant of [1, 2, 3])
      for (const reverse of [false, true]) {
        t.diagnostic(JSON.stringify(run(wet, reverse, 0, variant)));
        t.diagnostic(
          JSON.stringify(
            run(wet, reverse, reverse ? 69 : 27, variant, reverse ? 50 : 30),
          ),
        );
      }
});
test("Gardenia · las dos salidas de Mimosa bloqueadas a la vez con peatones y las dos guaguas", (t) => {
  const pause = 190;
  for (const reverse of [false, true])
    for (const wet of [false, true]) {
      const traffic = new Traffic(net, 0, 85, wet);
      const buses = paths.map(
        (path, j) =>
          new Bus(path, path.junctions.get(57835)! - (j ? 36 : 89), 4),
      );
      traffic.service.runs = reverse ? buses.slice().reverse() : buses;
      const blockers = [-56860, 56863].map((edge, i) => {
        const t = 0.002;
        return {
          ...net.point(edge, t, true),
          slot: 7 + i,
          edge,
          t,
          next: 0,
          v: 0,
          braking: true,
          wait: 0,
          target: 0,
          done: false,
          indicator: 0,
        };
      });
      const queued = [1, 4, 0].map((slot, j) =>
        driver(
          56957,
          (j + Number(reverse)) % 2 ? -56861 : 56862,
          slot,
          net.len(56957) - 16 - j * 9,
        ),
      );
      traffic.agents.push(...blockers, ...queued);
      let min = Infinity,
        coach = Infinity,
        margin = Infinity,
        person = Infinity,
        completed = 0,
        sec = 0,
        held = 0;
      const crossed = new Set<number>(),
        waiting = new Set<number>();
      for (let n = 0; n < 30 * (pause + 110); n++) {
        sec = n / 30;
        for (const [j, b] of blockers.entries())
          if (sec >= pause + 6 * Number(!!j === reverse)) b.target = 0.86;
        traffic.school.tick(
          sec,
          observer,
          traffic.agents,
          traffic.service.actors,
        );
        traffic.tick(1 / 30, sec, observer);
        for (const person of traffic.school.walkers) {
          if (!mimosaWalks.slice(1).some((w) => w.node === person.crossingNode))
            continue;
          if (sec < pause && person.progress > 0) throw Error("paso ocupado");
          if (sec < pause) waiting.add(person.crossingNode!);
          if (person.progress === 1) crossed.add(person.crossingNode!);
        }
        for (const a of traffic.agents) {
          const s = cars[trafficModel(a.slot!)];
          if (a.slot! < 7 && sec < pause) {
            if (a.v < 0.1) held++;
            margin = Math.min(
              margin,
              -frame(a, mimosaAxis).q - s.length * 0.5 - 4.8,
            );
          }
          for (const bus of traffic.service.actors)
            coach = Math.min(coach, hullDistance(a, s, bus, busBody));
          for (const b of traffic.agents)
            if (a.slot! < b.slot!)
              min = Math.min(
                min,
                hullDistance(a, s, b, cars[trafficModel(b.slot!)]),
              );
          for (const w of traffic.school.walkers)
            if (w.crossingNode && w.progress > 0 && w.progress < 1)
              person = Math.min(
                person,
                hullDistance(a, s, w, { width: 0.55, length: 0.55 }),
              );
        }
        traffic.agents = traffic.agents.filter((a) => {
          if (a.slot! >= 7) return a.t * net.len(a.edge) < 10;
          if (onGarden(a.lane)) return true;
          completed++;
          return false;
        });
        if (completed === 3 && crossed.size === 2) break;
      }
      const r = {
        wet,
        reverse,
        sec,
        min,
        margin,
        coach,
        person,
        held,
        completed,
        walks: crossed.size,
        waiting: waiting.size,
        stuck: traffic.agents.map((a) => [
          a.edge,
          a.slot,
          a.v,
          frame(a, mimosaAxis),
        ]),
      };
      t.diagnostic(JSON.stringify(r));
      assert.ok(
        completed === 3 &&
          crossed.size === 2 &&
          waiting.size === 2 &&
          sec < 230 &&
          held > 16000,
      );
      assert.ok(margin > 2.3 && min > 3 && coach > 1.8 && person > 2.8);
    }
});
