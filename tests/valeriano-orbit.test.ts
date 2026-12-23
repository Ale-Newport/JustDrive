import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, distance } from "../core/network.ts";
import { outerWalks, cornerEdges, avenuePavement } from "../core/avenue.ts";
import { Traffic } from "../core/traffic.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { offset, avenueCurb } from "../core/parking.ts";
import { patchGrip } from "../core/surface.ts";
import { ringTracks } from "../apps/web/valeriano.ts";
import { driverYield, valerianoLinks } from "../core/valeriano-lanes.ts";
import {
  canCross,
  planOrbit,
  orbitAdvance,
  orbitPose,
  steerOrbit,
  innerLane,
  lap,
  destinations,
  independent,
} from "../core/valeriano-orbit.ts";
import {
  laneRadius,
  marginArcs,
  outer,
  ringPoint,
  radius,
  ringWays,
  valeriano,
} from "../core/valeriano.ts";
const links = valerianoLinks(net);
const approaches = [...links].filter(([, l]) => l.entry);
const observer = { x: valeriano.x, z: valeriano.z, yaw: 0 };
test("La cesión al conductor cubre ambos carriles incluso cuando el grafo elige la tangente", () => {
  for (const [, l] of approaches) {
    const p = (s: number, r = laneRadius) =>
      ringPoint(l.merge + s / laneRadius, r);
    for (const r of [innerLane, laneRadius]) {
      near(driverYield(l, 0, p(36, r), 5, true), l.hold + 3.1);
      near(driverYield(l, l.hold / l.length, p(0, r), 0, false), 3.1);
      assert.equal(driverYield(l, 0, p(-9, r), 7, true), Infinity);
      assert.equal(driverYield(l, 0, p(72, r), 5, true), Infinity);
      assert.equal(driverYield(l, 1, p(0, r), 4, true), Infinity);
    }
    for (const r of [17, 34])
      assert.equal(driverYield(l, 0, p(0, r), 5, true), Infinity);
    const margin = l.back + 8 + 5 * (l.back / l.limit! + 2.55);
    assert.equal(driverYield(l, 0, p(margin), 5, false), Infinity);
    near(driverYield(l, 0, p(margin), 5, true), l.hold + 3.1);
  }
});
const picks = [0.15, 0.42, 0.8, 0.96];
const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Al frenar entre carriles cuenta la proyección del morro hacia el carril contiguo en los cuatro accesos", () => {
  assert.equal(approaches.length, 4);
  for (const [, l] of approaches)
    for (const out of [false, true]) {
      const current = out ? innerLane : laneRadius,
        other = out ? laneRadius : innerLane;
      const start = ringPoint(l.merge, current + (out ? 1.2 : -1.2));
      const turn = out ? 0.252 : -0.252;
      const following = { ...ringPoint(l.merge + 0.5, other), v: 5 };
      const merging = { ...ringPoint(l.merge + 0.5, current), v: 5 };
      for (const [heading, overlap] of [
        [turn, true],
        [0, false],
        [-turn, false],
        [turn * 0.04, false],
      ] as const) {
        const stopped = { ...start, yaw: start.yaw + heading, v: 0, side: 0 };
        assert.equal(independent(following, stopped), !overlap);
        assert.equal(independent(stopped, following), !overlap);
        assert.equal(canCross(merging, [stopped], out), !overlap);
      }
      const tangent = { ...ringPoint(l.merge, current), v: 0, side: 0 };
      assert.ok(independent(following, tangent));
    }
});

test("Siete arcos de margen emparejados en dos o más vuelos comparten la pintura con la huella", () => {
  assert.equal(marginArcs.length, 7);
  assert.equal(
    marginArcs.reduce((n, a) => n + a.rays, 0),
    143,
  );
  for (const a of marginArcs) {
    assert.ok(a.flights.filter((x) => x.count > 0).length >= 2);
    assert.ok(a.flights.reduce((n, f) => n + f.count, 0) >= 2 * a.rays);
    const p = ringPoint(((a.start + a.end) * Math.PI) / 360, a.radius);
    const edge = net.nearest(p, 10).edge;
    assert.ok(avenuePavement(net.way(edge)[0], p));
    for (const [i, s] of cars.entries()) {
      const c = vehicle(
        i,
        offset(p, -s.base * (1 - s.staticFront), s.track * 0.5),
      );
      const patch = net.contactPlane(c, edge, s).patches![0];
      assert.ok(patch.paintShare! > 0.6);
      assert.ok(patchGrip(patch, true) < patchGrip(patch, false));
    }
  }
});
test("Las cuatro aceras curvas cierran los huecos sin invadir el carril exterior", () => {
  assert.equal(outerWalks.length, 4);
  assert.equal(cornerEdges.length, 67);
  for (const w of outerWalks) {
    for (let i = 0; i <= w.count; i++) {
      const t = i / w.count;
      near(radius(w.section(t, 0)), outer, 0.026);
      let prior = outer - 0.03;
      for (let j = 0; j <= 8; j++) {
        const r = radius(w.section(t, (w.width * j) / 8));
        assert.ok(r > prior);
        prior = r;
      }
    }
    for (const e of w.edges) {
      const mid = {
        x: e.x + e.tx * e.length * 0.5,
        z: e.z + e.tz * e.length * 0.5,
        yaw: Math.atan2(e.tz, e.tx),
      };
      assert.ok(
        (valeriano.x - mid.x) * e.nx + (valeriano.z - mid.z) * e.nz > 30,
      );
      for (const [index, s] of cars.entries()) {
        // Place a front wheel on the kerb, pointing away from the nearer
        // arm with the rear axle clear of competing contacts at a joint.
        const hit = [0, Math.PI].some((turn) => {
          const c = vehicle(
            index,
            offset(
              { ...mid, yaw: mid.yaw + turn },
              -s.base * (1 - s.staticFront),
              s.track * 0.5 * (turn ? -1 : 1),
            ),
          );
          const contact = avenueCurb(c, 1325863151);
          return contact && contact.nx * e.nx + contact.nz * e.nz > 0.97;
        });
        assert.ok(hit, `cara ${w.edges.indexOf(e)} coche ${index}`);
      }
    }
  }
});
test("La espiral conserva distancia, tangente y sentido de circulación en los dos cambios y el cierre angular", () => {
  const tracks = ringTracks(net);
  assert.ok(tracks.length > 1000);
  assert.equal(tracks, ringTracks(net));
  for (const [entry, link] of approaches) {
    const first = net.choices(entry)[0];
    const o = planOrbit(net, first, 0.93)!;
    let s = 0,
      total = 0,
      steps = 0;
    const point = (x: number) =>
      orbitPose(o, ringPoint(link.merge - x / laneRadius, laneRadius), x);
    const car = { ...point(0), v: 5, orbit: o };
    while (s < o.station) {
      const signal = steerOrbit(car, o, s, []);
      const p = point(s);
      const ds = orbitAdvance(o, s, 0.15);
      const q = point(s + ds);
      near(distance(p, q), 0.15, 0.00001);
      near(angle(Math.atan2(q.z - p.z, q.x - p.x) - p.yaw), 0, 0.007);
      if (o.phase === "in") assert.equal(signal, -1);
      if (o.phase === "out") assert.equal(signal, 1);
      if (o.phase === "inside") near(radius(p), innerLane);
      total += distance(p, q);
      steps++;
      s += ds;
      Object.assign(car, q);
    }
    assert.equal(o.phase, "outside");
    near(radius(car), laneRadius);
    assert.ok(total < o.station - 6);
    near(total, steps * 0.15, 0.002);
  }
});

test("El cambio reserva ambos carriles y respeta el alcance por detrás, objetos apartados y la longitud de una guagua", () => {
  const pos = (d: number, r: number, v: number) => ({
    ...ringPoint(-Math.PI + 0.02 - d / r, r),
    v,
  });
  const a = pos(0, innerLane, 5);
  const next = pos(0, laneRadius, 5);
  assert.ok(independent(a, next));
  assert.ok(!canCross(a, [next], true));
  assert.ok(!canCross(a, [pos(-19, laneRadius, 10)], true));
  assert.ok(!canCross(a, [pos(21, laneRadius, 0)], true));
  assert.ok(canCross(a, [pos(11, laneRadius, 6)], true));
  assert.ok(!canCross(a, [{ ...pos(11, laneRadius, 6), bus: 26 }], true));
  assert.ok(canCross(a, [pos(-19, laneRadius, 4), pos(0, 18, 0)], true));
  assert.ok(!canCross(next, [a], false));
  const o = planOrbit(net, net.choices(approaches[0][0])[0], 0.95)!;
  const car = { ...next, orbit: o };
  assert.equal(steerOrbit(car, o, 8, [a]), 0);
  assert.equal(o.phase, "outside");
});

test("La deriva del conductor puede ocupar el otro carril antes que el centro de la carrocería", () => {
  for (const sign of [-1, 1]) {
    const from = sign > 0 ? innerLane : laneRadius,
      to = sign > 0 ? laneRadius : innerLane;
    for (const t of [-Math.PI + 0.002, -1.3, 1.81, Math.PI - 0.002]) {
      const driver = { ...ringPoint(t, from), v: 6, side: 0 };
      const neighbour = { ...ringPoint(t, to), v: 5 };
      assert.ok(independent(driver, neighbour));
      driver.side = 1.1 * sign;
      assert.ok(!independent(neighbour, driver));
      assert.ok(!independent(driver, neighbour));
      assert.ok(!canCross({ ...driver }, [{ ...driver }], sign > 0));
      driver.side = -1.1 * sign;
      assert.ok(independent(neighbour, driver));
      driver.yaw += sign * 0.18;
      assert.ok(independent(neighbour, driver));
      driver.side = 0;
      assert.ok(!independent(neighbour, driver));
    }
  }
});
function simulate(entry: number, pick: number, wet: boolean, blocked = false) {
  const tr = new Traffic(net, 0, 9, wet);
  const l = links.get(entry)!;
  const first = net.choices(entry)[0],
    dest = destinations(net, first)[pick];
  const start = 0.01;
  const a: Traffic["agents"][number] = {
    ...l.position(start),
    t: start,
    v: 3,
    slot: pick,
    edge: entry,
    indicator: 0,
    next: 0,
    target: 1,
    braking: false,
    wait: 0,
    done: false,
  };
  tr.agents = [a];
  tr.random = () => picks[pick];
  let inside = false,
    missed = 0,
    entered = false,
    left = false,
    sweep = 0;
  for (let n = 0; n < 2700; n++) {
    const before = Math.atan2(a.z - observer.z, a.x - observer.x);
    const on = ringWays.has(net.way(a.edge)[0]);
    const s = (a.orbit?.base ?? 0) + links.get(a.edge)!.length * a.t;
    const other =
      blocked && inside && !missed
        ? { ...ringPoint(l.merge - s / laneRadius, laneRadius), v: a.v }
        : observer;
    tr.tick(1 / 30, n / 30, other, 0);
    if (on) {
      sweep -= angle(Math.atan2(a.z - observer.z, a.x - observer.x) - before);
      assert.ok(radius(a) > innerLane - 0.02 && radius(a) < laneRadius + 0.02);
      assert.ok(a.chassis && a.chassis.rotation.every(Number.isFinite));
      if (a.orbit) {
        assert.equal(a.orbit.exit, dest.exit);
        if (a.orbit.phase === "inside") {
          inside = true;
          near(radius(a), innerLane, 0.03);
        }
        if (a.orbit.phase === "in") {
          assert.equal(a.indicator, -1);
          entered = true;
        }
        if (a.orbit.phase === "out") {
          assert.equal(a.indicator, 1);
          left = true;
        }
        missed = Math.max(missed, a.orbit.missed);
        if (a.next === dest.exit) near(radius(a), laneRadius, 0.015);
        if (missed && a.orbit.phase === "inside") assert.ok(a.v > 3);
      } else {
        assert.equal(a.edge, dest.exit);
        near(radius(a), laneRadius, 0.04);
        assert.equal(a.indicator, 1);
        near(sweep * laneRadius, dest.station + missed * lap, 0.5);
        assert.equal(left, entered);
        assert.equal(inside, entered);
        return { missed, inside };
      }
    }
  }
  throw Error(`No salió de ${entry} a ${dest.exit}`);
}
test("Los 16 recorridos conservan el destino y salen por el exterior en seco y mojado", () => {
  for (const wet of [false, true]) {
    let inner = 0;
    for (const [entry] of approaches) {
      assert.equal(
        new Set(destinations(net, net.choices(entry)[0]).map((d) => d.exit))
          .size,
        4,
      );
      for (const pick of picks.keys()) {
        const run = simulate(entry, pick, wet);
        if (run.inside) inner++;
        if (pick <= 1) assert.ok(!run.inside);
        assert.equal(run.missed, 0);
      }
    }
    assert.equal(inner, 7);
  }
});
test("El jugador en paralelo impide cortar la salida, el turismo completa otra vuelta y vuelve a intentarlo", () => {
  for (const wet of [false, true])
    for (const [entry] of approaches) {
      const run = simulate(entry, 3, wet, true);
      assert.deepEqual(run, { inside: true, missed: 1 });
    }
  near(lap, 2 * Math.PI * laneRadius);
});
test("Al perder la salida se busca hueco antes, manteniendo el destino y la reserva del carril exterior", () => {
  for (const [entry, link] of approaches) {
    const o = planOrbit(net, net.choices(entry)[0], 0.93)!;
    const exit = o.exit,
      station = o.station;
    o.phase = "inside";
    const pose = (s: number, r: number) => ({
      ...ringPoint(link.merge - s / laneRadius, r),
      v: 5,
    });
    const a = { ...pose(station - 64, innerLane), orbit: o };
    assert.equal(steerOrbit(a, o, station - 64, []), 0);
    assert.equal(o.phase, "inside");
    const late = station - 41;
    Object.assign(a, pose(late, innerLane));
    steerOrbit(a, o, late, []);
    assert.equal(o.station, station + lap);
    assert.equal(o.missed, 1);
    const early = o.station - 64;
    Object.assign(a, pose(early, innerLane));
    assert.equal(steerOrbit(a, o, early, [pose(early, laneRadius)]), 1);
    assert.equal(o.phase, "inside");
    Object.assign(a, pose(early + 0.25, innerLane));
    assert.equal(steerOrbit(a, o, early + 0.25, []), 1);
    assert.equal(o.phase, "out");
    assert.equal(o.begin, early + 0.25);
    assert.equal(o.exit, exit);
    assert.equal(o.missed, 1);
  }
});

test("Al repetir dos veces la vuelta se mantiene el destino y se espera un hueco incluso a 87 m", () => {
  for (const [entry, link] of approaches) {
    const o = planOrbit(net, net.choices(entry)[0], 0.93)!;
    const exit = o.exit;
    o.phase = "inside";
    const pose = (s: number, r: number) => ({
      ...ringPoint(link.merge - s / laneRadius, r),
      v: 5,
    });
    const car = { ...pose(0, innerLane), orbit: o };
    for (let i = 0; i < 2; i++) {
      const early = o.station - 85;
      Object.assign(car, pose(early, innerLane));
      steerOrbit(car, o, early, []);
      assert.equal(o.phase, "inside");
      const late = o.station - 41;
      Object.assign(car, pose(late, innerLane));
      steerOrbit(car, o, late, []);
      assert.equal(o.missed, i + 1);
    }
    const s = o.station - 87;
    Object.assign(car, pose(s, innerLane));
    assert.equal(steerOrbit(car, o, s, [pose(s, laneRadius)]), 1);
    assert.equal(o.phase, "inside");
    Object.assign(car, pose(s + 0.2, innerLane));
    assert.equal(steerOrbit(car, o, s + 0.2, []), 1);
    assert.equal(o.phase, "out");
    assert.equal(o.begin, s + 0.2);
    assert.equal(o.exit, exit);
  }
});
