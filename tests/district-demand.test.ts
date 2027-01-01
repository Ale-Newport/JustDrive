import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { net } from "./network-fixture.ts";
import { activity, departures, footfall } from "../core/district-demand.ts";
import { Fleet } from "../core/fleet.ts";
import { Loops } from "../core/loops.ts";
import { distance } from "../core/network.ts";
import { districtMergeGap, setback } from "../core/crossroads.ts";
import {
  followingPace,
  manner,
  mergeReserve,
  takeUp,
} from "../core/manners.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { paseoPoint } from "../core/paseo.ts";
import { progress, traverse, feloWest } from "../core/lights.ts";
import { Traffic } from "../core/traffic.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import {
  transferShares,
  trafficLimits,
  trafficRide,
  restingRide,
} from "../core/traffic-ride.ts";
import { trafficModel, hullContact, hullDistance } from "../core/contact.ts";
import type { RoadPlane } from "../core/network.ts";

const loops = new Loops(
  net,
  gunzipSync(readFileSync("public/fleet/loops.bin")),
);

test("Refuerzos · diez sentidos de cuatro zonas, cada uno en su circuito, a su hora y con identidad propia", () => {
  assert.equal(departures(loops.count, 1, undefined, 42).size, 0);
  assert.equal(departures(loops.count, 0, 18, 42).size, 0);
  assert.equal(departures(loops.count, 1, 3, 42).size, 0);
  assert.equal(activity("mall", 8), 1);
  assert.equal(activity("hoya", 8), 3);
  assert.equal(footfall({ x: 46405, z: 11765 }, 18), 0);
  assert.equal(footfall({ x: 45811, z: 11409 }, 18), 3);
  for (const seed of [0, 1, 2, 42, 1973]) {
    const all = departures(loops.count, 1, 18, seed);
    assert.equal(all.size, 30);
    assert.equal(new Set([...all.values()].map((d) => d.edge)).size, 10);
    const f = new Fleet(net, loops, 3, seed, 18);
    f.near({ x: 45820, z: 11408 }, new Set());
    for (const run of all.values()) {
      assert.ok(run.slot >= loops.count);
      assert.ok(loops.edges(run.route).includes(run.edge));
      const first = f.pose(run.slot, run.eta);
      assert.equal(first.edge, run.edge);
      assert.ok(Math.abs(first.t - 0.5) < 1e-8);
      f.release(first, 200);
      assert.ok(distance(first, f.pose(run.slot, 200)) < 1e-6);
    }
    const half = departures(loops.count, 0.6, 18, seed);
    f.fill(0.6);
    assert.equal(half.size, 20);
    for (const [id, d] of half) {
      assert.deepEqual(all.get(id), d);
      assert.ok(f.includes(id));
    }
    f.fill(0);
    assert.deepEqual([...f.ids()], []);
    for (const id of all.keys()) assert.ok(!f.includes(id));
  }
});
test("Perfiles · al acercarse a una cola, el previsor levanta antes el pie y los cuatro reservan más espacio en mojado", () => {
  const styles = new Map<string, ReturnType<typeof manner>>();
  for (let i = 0; i < 500; i++) styles.set(manner(i).profile, manner(i));
  assert.equal(styles.size, 4);
  for (const driver of styles.values()) {
    const gap = driver.headway * 9 + driver.room;
    assert.ok(Math.abs(followingPace(driver, false, gap, 9, 9) - 9) < 1e-10);
    assert.ok(followingPace(driver, true, gap, 9, 9) < 9);
    assert.equal(followingPace(driver, false, driver.room, 4, 0), 0);
    assert.ok(
      followingPace(driver, false, gap + 8, 9, 4) >
        followingPace(driver, false, gap, 9, 4),
    );
  }
  const free = (name: string) => {
    const d = styles.get(name)!;
    return followingPace(d, false, 20 + d.room + d.headway * 8, 8, 2);
  };
  assert.ok(free("previsor") < free("regular"));
  assert.ok(free("regular") < free("decidido"));
});
test("Peatones · el paseo permite pasear sin coches y mantiene las prácticas", () => {
  const free = new Traffic(net, 0, 42, false, 18);
  const p = { ...paseoPoint(0, 20), yaw: 0 };
  free.walkerShare(1);
  free.tick(1 / 30, 8, p);
  assert.equal(
    free.avenue.walkers.filter((w) => w.route === "paseo").length,
    23,
  );
  assert.equal(free.agents.length, 0);
  free.walkerShare(0);
  free.tick(1 / 30, 8.1, p);
  assert.equal(
    free.avenue.walkers.filter((w) => w.route === "paseo").length,
    0,
  );
  const old = new Traffic(net, 3, 42);
  assert.equal(old.avenue.promenadeCount, undefined);
});
test("Paseo de Felo · a distintas velocidades, miran al cruce, frenan, esperan y reanudan la marcha sin solaparse", () => {
  const w = new AvenueCrossings();
  w.promenadeCount = 23;
  const p = paseoPoint(0, 20);
  let waits = 0,
    turned = 0,
    min = Infinity,
    neighbours = Infinity,
    prev: number[] = [];
  const speeds = new Set<number>();
  for (let k = 0; k < 30 * 360; k++) {
    const t = k / 30;
    w.tick(t, p, [], []);
    const people = w.walkers.filter((a) => a.route === "paseo");
    assert.equal(people.length, 23);
    const visitors = w.walkers.filter((a) => !a.route);
    const u = progress(feloWest, t),
      signal = u === null ? undefined : traverse(feloWest, u);
    if (signal) visitors.push({ ...signal, walking: true, progress: u! });
    for (const [i, a] of people.entries()) {
      if (!a.walking) waits++;
      if (Math.abs(a.gaze ?? 0) > 0.2) turned++;
      const s = a.distanceWalked!;
      if (k) {
        const speed = 30 * (s - prev[i]);
        assert.ok(speed >= 0 && speed < 1.46);
        if (k === 1) speeds.add(Math.round(speed * 100));
      }
      prev[i] = s;
      for (const b of visitors) min = Math.min(min, distance(a, b));
      for (let j = 0; j < i; j++)
        neighbours = Math.min(neighbours, distance(a, people[j]));
    }
  }
  assert.ok(
    speeds.size >= 10 && waits > 0 && turned > 0,
    JSON.stringify({ speeds: speeds.size, waits, turned }),
  );
  assert.ok(min > 1.1 && neighbours > 1.2, JSON.stringify({ min, neighbours }));
});

test("Cuatro apoyos del tráfico · la frenada carga el eje delantero y el giro a la derecha carga las ruedas izquierdas", () => {
  const plane: RoadPlane = { grade: 0, bank: 0, twist: 0 };
  const paint = (index: number) => ({
    ...plane,
    patches: [0, 1, 2, 3].map((i) => ({
      height: 0,
      material: i === index ? ("paint" as const) : ("asphalt" as const),
    })),
  });
  for (const s of cars) {
    const level = transferShares(s, 9.81, 0, 0);
    assert.ok(Math.abs(level[0] + level[1] - s.staticFront) < 1e-8);
    const a = transferShares(s, 9.81, -3, 2);
    assert.ok(a[0] > a[1] && a[2] > a[3] && a[0] + a[1] > s.staticFront);
    for (const x of [-10, -3, 0, 3, 10])
      for (const y of [-12, 0, 12]) {
        const b = transferShares(s, 9.81, x, y);
        assert.ok(
          b.every((k) => k >= 0) &&
            Math.abs(b.reduce((c, d) => c + d) - 1) < 1e-10,
        );
      }
    const limits = (p: RoadPlane, w: number[]) =>
      trafficLimits(s, p, true, 2, false, w).plan;
    assert.ok(limits(paint(0), a) < limits(paint(1), a));
    assert.ok(limits(paint(0), a) < limits(paint(0), level));
    assert.ok(Math.abs(limits(plane, a) - limits(plane, level)) < 1e-9);
    const state = restingRide(),
      p = { x: 0, z: 0, yaw: 0, v: 10 };
    trafficRide(s, plane, state, p, { ...p, x: 0.33, v: 9.9 }, 1 / 30);
    assert.ok(state.loads && state.loads[0] > level[0]);
  }
});
test("Guillermo · la flota anticipa la cola oculta tras la curva en mojado", () => {
  const player = { x: 46482, z: 10207, yaw: 0, v: 0 };
  const traffic = new Traffic(net, 3, 17, true, 18);
  traffic.fleet = new Fleet(net, loops, 3, 17, 18);
  traffic.populate(player);
  let danger = 0,
    braked = false,
    closest = Infinity;
  for (let k = 0; k < 30 * 49; k++) {
    if (k && k % 30 === 0) traffic.populate(player, k / 30);
    traffic.tick(1 / 30, k / 30, player, 0);
    const a = traffic.agents.find((a) => a.slot === 5057),
      b = traffic.agents.find((a) => a.slot === loops.count + 20);
    if (!a || !b || distance(a, b) > 46) continue;
    danger++;
    if (b.braking && b.edge <= -76368) braked = true;
    const first = cars[trafficModel(a.slot!)],
      second = cars[trafficModel(b.slot!)];
    closest = Math.min(
      closest,
      distance(a, b) - 0.5 * (first.length + second.length),
    );
    assert.ok(!hullContact(a, first, b, second));
  }
  assert.ok(
    braked && danger > 100 && closest > 0.6,
    JSON.stringify({ braked, danger, closest }),
  );
});

test("Escaleritas · en el ramal, cambia la espera con el perfil y la lluvia sin variar quién tiene preferencia", () => {
  const into = 238419,
    prior = 84821,
    out = 84822;
  const a = {
    car: net.point(into, 0.05, true),
    into,
    out,
    id: 0,
    v: 2,
    d: net.len(into) * 0.95,
    held: 0,
  };
  const b = {
    car: net.point(prior, 0.15, true),
    into: prior,
    out,
    id: 1,
    v: 6,
    d: 0,
    held: 0,
  };
  const approaches = new Map([[net.to(into), [a, b]]]);
  const gap = (id: number, wet: boolean) =>
    districtMergeGap(
      net,
      approaches,
      a.car,
      into,
      mergeReserve(manner(id), wet),
    );
  const ids = [2, 1, 6, 8];
  assert.deepEqual(
    ids.map((i) => manner(i).profile),
    ["decidido", "regular", "previsor", "prudente"],
  );
  const first = (id: number, wet: boolean) => {
    for (let d = 15; d < net.len(prior); d += 0.05) {
      b.d = d;
      b.car = net.point(prior, 1 - d / net.len(prior), true);
      if (gap(id, wet) === undefined) return d;
    }
    assert.fail("El ramal no se libera");
  };
  const dry = ids.map((id) => first(id, false)),
    rain = ids.map((id) => first(id, true));
  for (let i = 0; i < ids.length; i++) {
    assert.ok(dry[i] > 25);
    assert.ok(
      Math.abs((rain[i] - dry[i]) / b.v - manner(ids[i]).rainGap) < 0.01,
    );
    if (i > 0) assert.ok(dry[i] > dry[i - 1] && rain[i] > rain[i - 1]);
  }
  b.d = dry[0];
  b.car = net.point(prior, 1 - b.d / net.len(prior), true);
  assert.equal(gap(8, true), a.d - setback(net, into));
  // Once committed, finish the turn even if a more cautious driver
  // would have waited at the line.
  a.d = 3;
  a.car = net.point(into, 1 - a.d / net.len(into), true);
  assert.equal(gap(8, true), gap(2, false));
  assert.equal(gap(8, true), undefined);
});

for (const [seed, priority, feeder, out, seconds] of [
  [113, 3002, 3299, 84822, 29],
  [3141, 4832, 9019, 26576, 55],
]) {
  test(`Hoya · la incorporación hacia ${net.way(out)[1]} cede antes del conflicto y sale detrás`, () => {
    const player = vehicle(0, net.point(20021, 0.23, true));
    const traffic = new Traffic(net, 3, seed, true, 17 + 40 / 60);
    traffic.fleet = new Fleet(net, loops, 3, seed, 17 + 40 / 60);
    traffic.populate(player);
    let travel = 0,
      stopped = 0,
      first = false,
      arrived = false,
      min = Infinity;
    for (let k = 0; k < seconds * 30; k++) {
      const now = k / 30,
        u = now % 25;
      player.v = Math.max(0, Math.min(2.5, (u - 8) * 1.5, (20 - u) * 1.5));
      travel += player.v / 30;
      Object.assign(
        player,
        net.point(20021, 0.23 + travel / net.len(20021), true),
      );
      if (k && k % 30 === 0) traffic.populate(player, now);
      traffic.tick(1 / 30, now, player, 20021);
      const main = traffic.agents.find((c) => c.slot === priority),
        turning = traffic.agents.find((c) => c.slot === feeder);
      if (!main || !turning) continue;
      min = Math.min(
        min,
        hullDistance(
          main,
          cars[trafficModel(priority)],
          turning,
          cars[trafficModel(feeder)],
        ),
      );
      if (
        turning.v === 0 &&
        turning.braking &&
        distance(turning, net.node(net.from(out))) < 16
      )
        stopped++;
      if (main.edge === out && turning.edge !== out && !arrived) first = true;
      if (turning.edge === out && turning.v > 1) {
        assert.ok(first);
        arrived = true;
      }
    }
    assert.ok(
      min > 2 && arrived && stopped > 0,
      JSON.stringify({ seed, min, first, stopped, arrived }),
    );
  });
}
test("Felo · la fila permanece frenada hasta la reacción del conductor", () => {
  const seed = 17;
  const player = vehicle(0, net.point(19416, 0.5, true));
  const traffic = new Traffic(net, 3, seed, true, 17 + 40 / 60);
  traffic.fleet = new Fleet(net, loops, 3, seed, 17 + 40 / 60);
  traffic.populate(player);
  let held = 0,
    restart = 0,
    offset = 0;
  for (let k = 0; k < 30 * 36; k++) {
    const now = k / 30;
    const u = now % 25;
    player.v = Math.max(0, Math.min(2.5, (u - 8) * 1.5, (20 - u) * 1.5));
    offset += player.v / 30;
    const past = offset - net.len(19416) * 0.5;
    const edge = past < 0 ? 19416 : 19417;
    Object.assign(
      player,
      net.point(edge, (past < 0 ? 1 : 0) + past / net.len(edge), true),
    );
    if (k && k % 30 === 0) traffic.populate(player, now);
    traffic.tick(1 / 30, now, player, edge);
    const tail = traffic.agents.find((a) => a.slot === 1741);
    if (!tail || (now < 33 && distance(tail, player) > 8)) continue;
    if (now >= 20 && now < 33 && tail.v < 0.05) {
      assert.ok(tail.braking);
      if (tail.v === 0) held++;
    }
    if (now >= 33 && tail.v > 0.05 && !restart) restart = now;
  }
  assert.ok(
    held > 30 && restart >= 33 + manner(1741).reaction && restart < 36,
    JSON.stringify({ held, restart }),
  );
});

function escaleritasRun(seed: number) {
  const links = [...net.gc23.byEdge].filter(([, s]) => s.end[1] > s.start[1]);
  function pos(z: number) {
    const [edge, s] = links.find(([, s]) => s.start[1] <= z && z <= s.end[1])!;
    return {
      ...net.point(edge, (z - s.start[1]) / (s.end[1] - s.start[1]), true),
      edge,
    };
  }
  const hour = 22 + 38 / 60;
  const traffic = new Traffic(net, 3, seed, true, hour);
  traffic.fleet = new Fleet(net, loops, 3, seed, hour);
  const player = vehicle(0, pos(11128));
  traffic.populate(player);
  function next(k: number) {
    const t = k / 30,
      p = pos(11128 + (t < 6 ? (t * t * 14) / 12 : 14 * (t - 3)));
    Object.assign(player, p, { v: Math.min(14, (t * 14) / 6) });
    if (k % 30 === 1) traffic.populate(player, t - 0.025);
    traffic.tick(1 / 30, t, player, p.edge);
  }
  return { traffic, next };
}

test("GC-23 · el primer fotograma de los coches que ya están girando respeta la curva y el hueco", () => {
  for (const [seed, slot] of [
    [113, 7169],
    [8, 3710],
  ]) {
    const { traffic, next } = escaleritasRun(seed);
    const a = traffic.agents.find((c) => c.slot === slot)!;
    assert.equal(a.edge, 188713);
    assert.ok(distance(a, net.point(a.edge, a.t, true)) > 2);
    const start = { ...a };
    assert.ok(traffic.agents.every((b) => b === a || distance(a, b) >= 7));
    next(1);
    const first = { ...a };
    next(2);
    assert.ok(distance(first, start) < 0.04);
    assert.ok(distance(a, first) < 0.05);
    assert.ok(a.v > 2 && a.next === 56719);
  }
});

test("Perfiles · la salida de la cola es progresiva, más suave en mojado y conserva el límite de cada conductor", () => {
  const samples = new Map<string, number[]>();
  for (let id = 0; id < 500; id++) {
    const driver = manner(id);
    const profile = driver.profile;
    const initial = takeUp(driver, true, 0);
    if (!samples.has(profile)) samples.set(profile, []);
    samples.get(profile)!.push(initial);
    const full = Math.min(1, driver.power);
    let last = initial;
    for (let i = 0; i <= 72; i++) {
      const v = i / 100;
      const current = takeUp(driver, true, v);
      assert.ok(current >= last && current <= full);
      if (i < 72) assert.ok(takeUp(driver, false, v) > current);
      last = current;
    }
    assert.equal(last, full);
    assert.equal(takeUp(driver, true, 10), full);
  }
  const range = ["prudente", "previsor", "regular", "decidido"].map((k) =>
    samples.get(k)!,
  );
  for (let i = 1; i < range.length; i++)
    assert.ok(Math.max(...range[i - 1]) < Math.min(...range[i]));
});
