import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, clamp, distance } from "../core/network.ts";
import {
  diaz,
  diazRing,
  diazKerbs,
  diazUpper,
  diazPavement,
  diazPaint,
  diazArea,
  diazMarks,
  diazBeds,
  diazPost,
} from "../core/diaz.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { offset, diazCurb } from "../core/parking.ts";
import { hullDistance, overlapsLevel, trafficModel } from "../core/contact.ts";
import { venues, approach } from "../core/venues.ts";
import { Traffic } from "../core/traffic.ts";
import { homeSite } from "../core/home.ts";
import { patchGrip } from "../core/surface.ts";
import { outer, start } from "../core/ramal.ts";

const sweep = !!process.env.DIAZ_SWEEP;
const van = cars[10];
const entries = [56471, 211564, 229152, 209521, 64198];
const exits = [64216, 56473, 229179, 84844];
const way = (i: number) => net.way(i)[0];
const road = way(56483);
const curve = (i: number) => net.diaz.get(i)!;

test("La Ballena · cinco entradas, cuatro salidas y dos ramales comparten cotas y tangentes", () => {
  const venue = venues.find((v) => v.name.startsWith("Rotonda Doctor Juan"))!;
  assert.equal(approach(net, venue.name)?.edge, 64197);
  assert.equal(net.diaz.size, 49);
  assert.equal(diazBeds.length, 4);
  assert.equal(
    [...net.diaz.keys()].filter((i) => diazRing.has(way(i))).length,
    28,
  );
  let maxBank = 0,
    maxGrade = 0,
    minRadius = 1000,
    travel = 0;
  for (const [i, lane] of net.diaz) {
    assert.equal(net.way(i)[8], 0);
    travel += lane.length;
    for (const j of net.choices(i)) {
      const a = lane.position(1),
        b = net.point(j, 0, true);
      assert.ok(distance(a, b) < 0.0002);
      assert.ok(Math.abs(angle(a.yaw - b.yaw)) < 0.0004);
      assert.ok(Math.abs(net.roadHeight(a, i) - net.roadHeight(b, j)) < 0.001);
    }
    for (let k = 1; k < 80; k++) {
      const p = net.point(i, k / 80, true),
        q = lane.position((k + 1) / 80);
      assert.ok(diazPavement(way(i), p), "Borde de " + i);
      assert.ok(Math.abs((80 * distance(p, q)) / lane.length - 1) < 0.002);
      minRadius = Math.min(
        minRadius,
        distance(p, q) / Math.abs(angle(p.yaw - q.yaw)),
      );
      const edge = net.nearest(p, 14, false, i).edge;
      assert.ok(edge && !net.way(edge)[8] && !net.gc23.byEdge.has(edge));
      assert.equal(diazCurb(vehicle(10, p), way(i)), undefined);
      const patch = net.contactPlane(p, i, van);
      maxBank = Math.max(maxBank, Math.abs(patch.bank));
      maxGrade = Math.max(maxGrade, Math.abs(patch.grade));
    }
  }
  if (sweep) console.log({ maxBank, maxGrade, minRadius, travel });
  assert.ok(
    maxBank < 0.07 && maxGrade < 0.07 && minRadius > 5.25 && travel > 420,
  );
  for (const id of [11221206454, 2132236656, 447597884])
    assert.ok(!diazPavement(road, diazPost(id)!));
});

test("El borde, las bandas y la huella de cada neumático quedan aislados de la GC-23", () => {
  let bars = 0,
    under = 0;
  for (const m of diazMarks) {
    const yaw = Math.atan2(m.b[1] - m.a[1], m.b[0] - m.a[0]);
    const p = {
      x: diaz.x + (m.a[0] + m.b[0]) / 2,
      z: diaz.z + (m.a[1] + m.b[1]) / 2,
      yaw,
    };
    assert.ok(diazPaint(p));
    assert.ok(diazPavement(road, p), String(bars));
    bars++;
    if (m.width !== 0.17) continue;
    const w = offset(p, 0, m.width * 0.5);
    assert.ok(Math.abs(diazArea(w, yaw, 0.195) - 0.5) < 0.004);
    const c = vehicle(
      10,
      offset(w, -(1 - van.staticFront) * van.base, van.track / 2),
    );
    const plane = net.contactPlane(c, 56483, van);
    const patch = plane.patches![0];
    assert.ok(Math.abs(patch.paintShare! - 0.5) < 0.004);
    assert.ok(
      patchGrip(patch, true) <
        patchGrip({ material: "asphalt", height: 0 }, true),
    );
    for (const i of [208466, 208423]) {
      if (net.project(p, i).d > 4.8) continue;
      assert.ok(net.roadHeight(p, 56483) - net.roadHeight(p, i) > 5.5);
      assert.ok(!overlapsLevel(net, p, 56483, p, i));
      assert.ok(!diazUpper(way(i), p));
      assert.ok(
        !net.contactPlane(c, i, van).patches?.some((l) => l.paintShare),
      );
      assert.equal(diazCurb(c, way(i)), undefined);
      assert.equal(net.nearest(p, 30, false, i).edge, i);
      under++;
    }
  }
  assert.ok(bars > 280 && under > 15);
  const e = diazKerbs[0],
    p = {
      x: e.x + e.tx * e.length * 0.5,
      z: e.z + e.tz * e.length * 0.5,
      yaw: Math.atan2(e.tz, e.tx),
    };
  const car = vehicle(
    10,
    offset(p, -(1 - van.staticFront) * van.base, -van.track / 2 - 0.06),
  );
  const hit = diazCurb(car, road);
  assert.ok(hit && hit.nx * e.nx + hit.nz * e.nz > 0.97);
  assert.ok(!diazCurb(car, way(208466)));
  // Same wet stripe on both sides of the simulated seam with the ramp.
  for (const z of [start - 0.06, start, start + 0.06]) {
    const w = { x: outer(z), z, yaw: 1.63 };
    const u = vehicle(
      0,
      offset(w, -(1 - cars[0].staticFront) * cars[0].base, cars[0].track / 2),
    );
    for (const i of [56473, 56474])
      assert.ok(net.contactPlane(u, i, cars[0]).patches![0].paintShare! > 0.83);
  }
});

function drive(entry: number, exit: number, index: number, wet: boolean) {
  let i = entry,
    total = 0;
  const lanes: (ReturnType<typeof curve> & { i: number; start: number })[] = [];
  for (let k = 0; k < 40; k++) {
    const lane = curve(i);
    lanes.push({ i, start: total, ...lane });
    total += lane.length;
    if (i === exit) break;
    const choices = net.choices(i);
    i = choices.includes(exit)
      ? exit
      : (choices.find((j) => diazRing.has(way(j))) ?? choices[0]);
  }
  assert.equal(i, exit);
  let j = 0;
  function sample(s: number) {
    let k = j;
    while (k + 1 < lanes.length && s >= lanes[k + 1].start) k++;
    const l = lanes[k];
    const p = l.position((s - l.start) / l.length);
    return s > total ? offset(p, s - total, 0) : p;
  }
  const spec = cars[index],
    c = vehicle(index, sample(0));
  c.v = 3.45;
  c.gear = 1;
  for (const tyre of c.tyres) tyre.omega = c.v / spec.wheel;
  let d = 0,
    err = 0,
    lateral = 0,
    lock = 0;
  for (
    let tick = 0;
    tick < (total / 2.5 + 3) / step && d < total - 0.25;
    tick++
  ) {
    const p = sample(d);
    d += (c.x - p.x) * Math.cos(p.yaw) + (c.z - p.z) * Math.sin(p.yaw);
    while (j + 1 < lanes.length && d >= lanes[j + 1].start) j++;
    const target = sample(d + 1.9),
      rear = offset(c, -spec.staticFront * spec.base, 0);
    const x = target.x - rear.x,
      z = target.z - rear.z;
    const steer =
      (Math.atan(
        (2 * spec.base * (z * Math.cos(c.yaw) - x * Math.sin(c.yaw))) /
          (x * x + z * z),
      ) /
        spec.steer) *
      (1 + 0.012 * c.v ** 2);
    const v = 3.52 - c.v;
    const edge = lanes[j].i;
    advance(
      c,
      {
        gas: clamp(0.17 + 0.85 * v, 0, 1),
        brake: clamp(-0.4 * v - 0.065, 0, 1),
        steer: clamp(steer, -1, 1),
        clutch: 0,
        hand: false,
      },
      net.contactPlane(c, edge, spec),
      wet,
      true,
      false,
      undefined,
      wet ? 2 : 0,
    );
    err = Math.max(err, distance(c, sample(d)));
    lateral = Math.max(lateral, Math.abs(c.ay));
    lock = Math.max(lock, Math.abs(c.wheel) / spec.steer);
    assert.equal(
      diazCurb(c, way(edge)),
      undefined,
      [entry, exit, index, edge, d].join(),
    );
  }
  assert.ok(d >= total - 0.25);
  return { err, lateral, lock, total };
}
test("Díaz Rodríguez · recorridos con dirección y cuatro apoyos a 120 Hz", () => {
  let runs = 0,
    maxError = 0,
    maxLat = 0,
    maxSteer = 0,
    metres = 0;
  const movements = sweep
    ? entries.flatMap((i) => exits.map((j) => [i, j]))
    : [
        [64198, 56473],
        [56471, 64216],
        [209521, 84844],
      ];
  for (const [i, j] of movements)
    for (const model of sweep ? [0, 5, 10] : [10])
      for (const rain of [false, true]) {
        const { err, lateral, lock, total } = drive(i, j, model, rain);
        runs++;
        maxError = Math.max(maxError, err);
        maxLat = Math.max(maxLat, lateral);
        maxSteer = Math.max(maxSteer, lock);
        metres += total;
      }
  if (sweep) console.log({ runs, maxError, maxLat, maxSteer, metres });
  assert.ok(
    maxError < 0.45 && maxLat < 3.6 && maxSteer < 0.94,
    JSON.stringify({ maxError, maxLat, maxSteer }),
  );
});

test("Siete furgonetas en los cinco accesos y dos enlaces laterales esperan y despejan la glorieta", () => {
  let clearance = 100,
    lateral = 0,
    seconds = 0,
    stops = 0;
  const runs = sweep ? 128 : 4;
  for (let trial = 0; trial < runs; trial++) {
    const w = new Traffic(net, 0, 736 + trial, !!(trial % 2));
    let actors = [56471, 211564, 229152, 209521, 64197, 84831, 99922].map(
      (edge, j) => {
        const t = edge === 64197 ? 0.747 : 0;
        const slot = 5 + 8 * j;
        assert.equal(cars[trafficModel(slot)], van);
        return {
          ...net.point(edge, t, true),
          edge,
          start: edge,
          t,
          slot,
          dest: exits[(trial >> ((j * 2) % 7)) % 4],
          v: [1.2, 2.4, 3.8, 1.9][(trial + j * 3) % 4],
          next: 0,
          target: 0.88,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
        };
      },
    );
    const stop = actors[0];
    let stationary = 0;
    if (trial % 4 > 1) actors.reverse();
    for (let k = 0; k < 30 * 118 && actors.length; k++) {
      // Force only the planned exit. Traffic controls speed, waits and progression.
      for (const a of actors)
        if (diazRing.has(way(a.edge))) {
          const choices = net.choices(a.edge);
          a.next = choices.includes(a.dest)
            ? a.dest
            : choices.find((j) => diazRing.has(way(j)))!;
        }
      w.agents = actors;
      const prev = actors.map((a) => ({
        x: a.x,
        z: a.z,
        yaw: a.yaw,
        edge: a.edge,
      }));
      w.tick(1 / 30, 2 + k / 30, homeSite, 20021);
      if (stop.edge === 56471 && stop.v < 0.1) stationary++;
      for (const [j, a] of actors.entries()) {
        const b = prev[j];
        if (net.diaz.has(a.edge) && net.diaz.has(b.edge))
          lateral = Math.max(
            lateral,
            Math.abs(angle(a.yaw - b.yaw)) * 900 * distance(a, b),
          );
        for (let n = 0; n < j; n++)
          if (distance(a, actors[n]) < 12)
            clearance = Math.min(
              clearance,
              hullDistance(a, van, actors[n], van),
            );
      }
      actors = actors.filter((a) => net.diaz.has(a.edge) || a.edge === 64197);
      seconds = Math.max(seconds, k / 30);
    }
    assert.equal(actors.length, 0, "Sin salida en la combinación " + trial);
    if (stationary >= 30) stops++;
  }
  if (sweep) console.log({ runs, clearance, lateral, seconds, stops });
  assert.equal(stops, runs);
  assert.ok(clearance > 0.65 && lateral < 3.05);
});

test("La misma posición del jugador retiene la entrada norte solo si circula arriba", () => {
  const block = vehicle(0, net.point(56481, 0.35, true));
  assert.ok(net.project(block, 208466).d < 4);
  for (const level of [56481, 208466]) {
    const w = new Traffic(net, 0, 736, true);
    const car = {
      ...net.point(211564, 0, true),
      edge: 211564,
      t: 0,
      v: 1,
      slot: 5,
      next: 0,
      target: 0.88,
      braking: false,
      wait: 0,
      indicator: 0,
      done: false,
    };
    w.agents = [car];
    for (let j = 0; j < 180; j++) w.tick(1 / 30, 2 + j / 30, block, level);
    if (level === 56481) {
      assert.equal(car.edge, 211564);
      assert.equal(car.v, 0);
      assert.ok(distance(block, car) > 6);
    } else {
      assert.ok(diazRing.has(way(car.edge)));
      assert.ok(car.v > 4);
    }
    for (let j = 0; j < 210; j++) w.tick(1 / 30, 8 + j / 30, homeSite, 20021);
    assert.ok(diazRing.has(way(car.edge)) && car.v > 4);
  }
});
