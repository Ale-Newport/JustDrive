import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  parkingWalks,
  parkingRamps,
  parkingWalk,
  linkLift,
  parkingStrokes,
  bayCars,
  bendCars,
  eastWalk,
  eastCars,
  eastDividers,
  eastPaint,
  bayKerbs,
  bayPaint,
} from "../core/guillermo-parking.ts";
import {
  pilarPoint,
  pilarTrim,
  pilarContact,
  pilarCars,
} from "../core/pilar.ts";
import { reinaSetback } from "../core/reina.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { at, frame } from "../core/light-frame.ts";
import { applies } from "../core/traffic.ts";
import { bodyCenter, hullDistance } from "../core/contact.ts";
import { sackCurb } from "../core/parking.ts";
import { cars, advance, vehicle, step, gearRPM } from "../core/vehicle.ts";
import { clamp, width, distance, angle } from "../core/network.ts";
import type { Walker } from "../core/crossing.ts";
import { crossingGround } from "../apps/web/street-gait.ts";

test("Guillermo · los dos pasos del aparcamiento conservan los nodos y la pintura de cada pasillo", () => {
  assert.equal(parkingStrokes.length, 11);
  for (const [j, { axis: s, node }] of parkingWalks.entries()) {
    const id = s.edge;
    assert.equal(applies(net, id)?.[1], node);
    assert.deepEqual(net.node(net.to(id)), { x: s.x, z: s.z });
    assert.equal(net.from(id + 1), net.to(id));
    for (const edge of [id, id + 1]) {
      const { start, end } = pilarTrim(edge, net.len(edge))!;
      assert.ok(start >= 0 && end > start && end <= net.len(edge));
      assert.equal(width(net.way(edge)), 3.9);
    }
    assert.equal(reinaSetback(node, id), -s.bar[2]);
    assert.equal(s.bands.length, 5 - j);
    assert.deepEqual(s.inferred, j ? [0] : []);
    for (const [i, [lo, hi, q]] of s.bands.entries()) {
      const sample = (d: number) => {
        const patch: Patch = { height: 0, material: "asphalt" };
        pilarContact(at((lo + hi) / 2, d, s), s.yaw, patch);
        return patch.material;
      };
      assert.equal(sample(q), "paint");
      if (i) assert.equal(sample((q + s.bands[i - 1][2]) / 2), "asphalt");
    }
    for (const spec of cars) {
      for (const axle of [0, 1]) {
        const d = (1 - axle - spec.staticFront) * spec.base;
        const p = at(s.bar[2] - d, 0, s);
        const patches = net.contactPlane(p, id, spec).patches!;
        for (const i of [axle * 2, axle * 2 + 1]) {
          assert.ok(patches[i].paintShare! > 0.99);
          assert.equal(patches[i].material, "paint");
          assert.ok(patchGrip(patches[i], true) < patchGrip(patches[i], false));
        }
      }
    }
  }
});

test("Guillermo · la acera interior une los cuatro cortes de la calzada y deja sitio a las doce carrocerías", (t) => {
  const { rim, walk } = parkingRamps[1];
  const edge = walk.axis.edge;
  for (const [index, k, d] of [
    [4, edge, 0],
    [5, edge, net.len(edge) - walk.before],
    [-5, edge + 1, walk.after],
    [-4, edge + 1, net.len(edge + 1)],
  ]) {
    assert.ok(
      distance(pilarPoint(...rim.at(index)!), at(d, -1.95, net.point(k, 0))) <
        0.001,
    );
  }
  let checks = 0;
  for (const road of parkingWalks)
    for (const edge of road === walk
      ? Array.from({ length: 9 }, (_, i) => 188699 + i)
      : [road.axis.edge, road.axis.edge + 1]) {
      const way = net.way(edge)[0];
      for (let j = 0; j <= 32; j++)
        for (const [index] of cars.entries()) {
          const pose = net.point(edge, j / 32);
          const car = vehicle(index, pose);
          const hit = sackCurb(car, way);
          assert.equal(hit, undefined, JSON.stringify({ edge, j, index, hit }));
          checks++;
        }
    }
  t.diagnostic(JSON.stringify({ checks }));
});

test("Guillermo · los cuatro neumáticos atraviesan la línea y recuperan el asfalto en seco y mojado", (t) => {
  const gaps: number[] = [],
    maxima: number[] = [];
  for (const { axis: s } of parkingWalks)
    for (const wet of [false, true])
      for (const [i, spec] of cars.entries()) {
        const car = vehicle(i, at(s.bar[2] - 2.45, 0, s));
        car.v = 1.9;
        car.gear = 1;
        car.rpm = gearRPM(car, 1);
        for (const tyre of car.tyres) tyre.omega = car.v / spec.wheel;
        const best = [0, 0, 0, 0],
          first = [-1, -1, -1, -1],
          clear = [false, false, false, false];
        let complete = false;
        for (let j = 0; j < 7 / step; j++) {
          const { u, q } = frame(car, s);
          const edge = s.edge + Number(u >= 0);
          assert.ok(Math.abs(q) < 0.48);
          assert.equal(sackCurb(car, net.way(edge)[0]), undefined);
          const plane = net.contactPlane(car, edge, spec);
          for (const [k, patch] of plane.patches!.entries()) {
            const share = patch.paintShare ?? 0;
            const d =
              u + ((k < 2 ? 1 : 0) - spec.staticFront) * spec.base - s.bar[2];
            if (Math.abs(d) < 0.46) {
              if (share > 0.5 && first[k] === -1) first[k] = j;
              best[k] = Math.max(best[k], share);
            }
            if (d > 0.48 && d < 0.7 && !share) clear[k] = true;
          }
          if (u > 1.3) {
            complete = true;
            break;
          }
          const drive = 1.6 * (1.9 - car.v) + plane.grade * 9.81;
          advance(
            car,
            {
              gas: clamp(0.05 + drive / 3.5, 0, 0.4),
              brake: clamp(-drive / 6, 0, 1),
              steer: 0,
              clutch: 0,
              hand: false,
            },
            plane,
            wet,
            true,
            false,
            undefined,
            wet ? 3 : 0,
          );
        }
        assert.ok(
          complete && clear.every(Boolean) && first.every((n) => n > 0),
        );
        maxima.push(...best);
        for (const side of [0, 1])
          gaps.push((first[side + 2] - first[side]) * step);
      }
  t.diagnostic(
    JSON.stringify({
      wheels: maxima.length,
      minimum: Math.min(...maxima),
      delay: [Math.min(...gaps), Math.max(...gaps)],
    }),
  );
  assert.ok(
    Math.min(...maxima) > 0.95 &&
      Math.min(...gaps) > 0.65 &&
      Math.max(...gaps) < 2.5,
  );
});

test("Guillermo · los peatones esperan al vehículo y cruzan sin invadir las plazas", () => {
  for (const { node, axis, u, centre, half } of parkingWalks) {
    const crossings = new SchoolCrossings();
    const player = at(13, 0, axis);
    const blocking = at(u, centre, axis);
    const seen = new Set<number>();
    for (let i = 0; i < 30 * 30; i++) {
      const blocked = i < 12 * 30;
      crossings.tick(i / 30, player, blocked ? [blocking] : [], []);
      const person = crossings.walkers.find((p) => p.crossingNode === node);
      if (blocked) assert.ok(!crossings.reinaOccupied.has(node));
      if (!person?.walking) continue;
      const pos = frame(person, axis);
      assert.ok(Math.abs(pos.u - u) < 1e-5);
      for (const parked of bayCars)
        assert.ok(
          hullDistance(
            person,
            { length: 0.52, width: 0.55 },
            parked,
            cars[parked.index],
          ) > 0.4,
        );
      if (Math.abs(pos.q - centre) < half) {
        assert.ok(crossings.reinaOccupied.has(node));
        seen.add(Math.round(pos.q - centre));
      }
    }
    for (const q of [-1, 0, 1]) assert.ok(seen.has(q));
  }
});

test("Guillermo · la misma persona cruza ambos pasillos y cede en el segundo sin reservar el primero", (t) => {
  const times: number[] = [],
    levels: number[] = [],
    lengths: number[] = [];
  let gap = Infinity,
    largestStep = 0;
  for (const first of parkingWalks)
    for (const obstacle of ["car", "player", "bus"]) {
      const second = parkingWalks.find((row) => row !== first)!;
      const sim = new SchoolCrossings();
      const here = at(13, 0, first.axis);
      const block = at(second.u, second.centre, second.axis);
      let progress = 0,
        waiting = 0,
        link = 0;
      let previous: Walker | undefined;
      const h = (x: number, z: number) => net.height(x, z);
      for (let n = 0; n < 31 * 30; n++) {
        const blocked = n < 21 * 30;
        // Keep the first approach for activation. A vehicle reaches the
        // other end of the link before the pedestrian reaches that kerb.
        const arrival = blocked && n >= 7 * 30;
        sim.tick(
          n / 30,
          arrival && obstacle === "player" ? block : here,
          arrival && obstacle === "car" ? [block] : [],
          arrival && obstacle === "bus" ? [{ ...block, bus: 35 }] : [],
        );
        const people = sim.walkers.filter((p) =>
          parkingWalk(p.crossingNode ?? p.leg?.footway),
        );
        assert.equal(people.length, n < 4 * 30 ? 0 : 1);
        const person = people[0];
        if (!person) continue;
        if (previous) {
          assert.equal(person.style, previous.style);
          const delta = distance(person, previous);
          assert.ok(delta <= 1.31 / 30 + 1e-8);
          largestStep = Math.max(largestStep, delta);
          if (previous.progress === 1)
            assert.ok(
              Math.abs(angle(previous.yaw + previous.leg!.turn - person.yaw)) <
                1e-8,
            );
        } else {
          levels.push(h(person.x, person.z) + person.elevation!);
        }
        const support = crossingGround(person, h, h(person.x, person.z))!;
        assert.ok(Math.abs(support(0, 0) - person.elevation!) < 1e-6);
        for (const parked of bayCars) {
          gap = Math.min(
            gap,
            hullDistance(
              person,
              { length: 0.52, width: 0.55 },
              parked,
              cars[parked.index],
            ),
          );
        }
        const claims = [...sim.requested].filter((id) => parkingWalk(id));
        const occupied = [...sim.reinaOccupied].filter((id) => parkingWalk(id));
        if (person.leg?.footway) {
          assert.equal(progress, 1);
          assert.deepEqual(claims, []);
          assert.deepEqual(occupied, []);
          assert.equal(person.elevation, linkLift);
          assert.ok(person.walking);
          link++;
        } else {
          const current = progress ? second : first;
          assert.deepEqual(claims, [current.node]);
          if (progress && blocked) {
            assert.ok(!person.walking && person.progress === 0);
            waiting++;
          }
          assert.deepEqual(occupied, person.walking ? [current.node] : []);
          if (person.progress === 1) {
            progress++;
            if (progress === 2) {
              levels.push(h(person.x, person.z) + person.elevation!);
              lengths.push(person.leg!.length);
              times.push(n / 30);
              break;
            }
          }
        }
        if (person.progress === 1) lengths.push(person.leg!.length);
        previous = person;
      }
      assert.equal(progress, 2);
      assert.ok(link >= 95 && waiting > 180);
    }
  assert.ok(gap > 0.4);
  t.diagnostic(
    JSON.stringify({
      times,
      lengths: lengths.slice(0, 3),
      levels: [Math.min(...levels), Math.max(...levels)],
      gap,
      largestStep,
    }),
  );
});

test("Guillermo · un coche en marcha alcanza el segundo paso mientras la persona cruza el enlace", (t) => {
  let lateMargin = Infinity,
    lateCount = 0,
    parkedGap = Infinity,
    minimum = Infinity,
    slowest = Infinity,
    waitMin = Infinity,
    waitMax = 0,
    longest = 0,
    count = 0,
    stopMin = Infinity,
    stopMax = -Infinity,
    clearance = Infinity,
    yieldingGap = Infinity;
  for (const start of [0, 7.6, 8.25])
    for (const first of parkingWalks)
      for (const wet of [false, true])
        for (const [i, spec] of cars.entries()) {
          const yieldWay = start > 0;
          const second = parkingWalks.find((w) => w !== first)!;
          const axis = second.axis;
          const observer = at(13, 0, first.axis);
          const sim = new SchoolCrossings();
          const approach = net.point(axis.edge, 0),
            exit = net.point(axis.edge + 1, 1);
          const begin = frame(approach, axis).u,
            end = frame(exit, axis).u;
          const turn = approach.yaw - axis.yaw;
          const position = yieldWay ? -start : second.u - 5.65;
          const car = vehicle(
            i,
            yieldWay
              ? at(position / Math.cos(turn), 0, { ...axis, yaw: approach.yaw })
              : at(position, 0, axis),
          );
          car.v = 1.85;
          car.gear = 1;
          car.rpm = gearRPM(car, 1);
          for (const tyre of car.tyres) tyre.omega = car.v / spec.wheel;
          let elapsed = 0,
            margin = Infinity,
            active = false,
            passed = false,
            waiting = 0,
            done = false;
          for (let n = 0; n < 26 * 30; n++) {
            const centre = bodyCenter(car, spec);
            const u = frame(centre, axis).u - second.u;
            // Observe the second aisle from the other side. The approaching
            // car enters on the link and leaves after its tail clears the crossing.
            sim.tick(
              n / 30,
              observer,
              active && u <= 5.45 ? [{ ...centre, v: car.v }] : [],
              [],
            );
            const person = sim.walkers.find((p) =>
              parkingWalk(p.crossingNode ?? p.leg?.footway),
            );
            if (!person) continue;
            if (person.leg?.footway && person.progress > 0.05) active = true;
            if (!active) continue;
            const gap = hullDistance(
              person,
              { length: 0.52, width: 0.55 },
              centre,
              spec,
            );
            minimum = Math.min(minimum, gap);
            const yaw = centre.yaw - axis.yaw;
            const nose =
              u +
              spec.length * 0.5 * Math.cos(yaw) +
              spec.width * 0.5 * Math.abs(Math.sin(yaw));
            if (u <= 5.45)
              for (const parked of bayCars)
                parkedGap = Math.min(
                  parkedGap,
                  hullDistance(centre, spec, parked, cars[parked.index]),
                );
            assert.ok(!sim.reinaOccupied.has(first.node));
            if (!yieldWay && !passed && nose >= 0) {
              assert.equal(person.leg?.footway, second.node);
              passed = true;
            }
            if (person.crossingNode === second.node) {
              assert.ok(sim.requested.has(second.node));
              if (yieldWay) {
                assert.ok(
                  Math.abs(car.v) < 0.01,
                  JSON.stringify({ i, v: car.v, u }),
                );
                stopMin = Math.min(stopMin, u);
                stopMax = Math.max(stopMax, u);
                margin = Math.min(
                  margin,
                  axis.bar[2] - second.u - nose - axis.bar[3] / 2,
                );
                yieldingGap = Math.min(yieldingGap, gap);
                if (person.progress === 1) {
                  done = true;
                  break;
                }
                if (person.walking)
                  assert.ok(sim.reinaOccupied.has(second.node));
              } else if (u < 4.7) {
                assert.ok(
                  !sim.reinaOccupied.has(second.node) && person.progress === 0,
                );
                waiting++;
              } else if (person.progress === 1) {
                done = true;
                longest = Math.max(longest, n / 30);
                break;
              }
            }
            if (u > 5.45) continue;
            for (let j = 0; j < 1 / (30 * step); j++) {
              const station = frame(car, axis).u;
              const edge =
                axis.edge +
                (station < begin
                  ? -1
                  : station < 0
                    ? 0
                    : station < end
                      ? 1
                      : 2);
              const plane = net.contactPlane(car, edge, spec);
              const drive = 1.6 * (1.9 - car.v) + plane.grade * 9.81;
              const stop = yieldWay && elapsed >= 0.31;
              elapsed += step;
              advance(
                car,
                {
                  gas: stop ? 0 : clamp(0.05 + drive / 3.5, 0, 0.4),
                  brake: stop ? 0.57 : clamp(-drive / 6, 0, 1),
                  steer: 0,
                  clutch: 0,
                  hand: false,
                },
                plane,
                wet,
                true,
                false,
                undefined,
                wet ? 3 : 0,
              );
              assert.equal(sackCurb(car, net.way(edge)[0]), undefined);
              if (!yieldWay) slowest = Math.min(slowest, car.v);
            }
          }
          assert.ok(
            done && (yieldWay || (passed && waiting > 0)),
            JSON.stringify({ i, wet, passed, done, waiting }),
          );
          if (start === 7.6) {
            lateMargin = Math.min(lateMargin, margin);
            if (margin < 0) lateCount++;
          } else if (yieldWay) clearance = Math.min(clearance, margin);
          count++;
          if (!yieldWay) waitMin = Math.min(waitMin, waiting / 30);
          waitMax = Math.max(waitMax, waiting / 30);
        }
  t.diagnostic(
    JSON.stringify({
      minimum,
      slowest,
      count,
      waitMin,
      waitMax,
      longest,
      stopMin,
      stopMax,
      clearance,
      yieldingGap,
      parkedGap,
      lateMargin,
      lateCount,
    }),
  );
  assert.ok(
    minimum > 1.5 && slowest > 1.5 && yieldingGap > 3 && clearance > 0.25,
  );
  assert.ok(parkedGap > 0.25 && lateMargin > -0.25 && lateMargin < clearance);
  assert.equal(count, 144);
});

// Enter on the preceding link, aiming the rear axle through the corner.
// The driver sees the pedestrian on the first link and reacts with a delay.
// No change of pose, tyre speed or steering angle after the start.
test("Guillermo · frenada con volante desde las curvas de los dos pasillos", (t) => {
  const reports = [];
  const neighbours = [...bayCars, ...bendCars, ...eastCars];
  for (const delay of [0.25, 0.78])
    for (const second of parkingWalks) {
      const first = parkingWalks.find((w) => w !== second)!;
      const { axis } = second;
      const inbound = net.point(axis.edge - 1, 1);
      const approach = net.point(axis.edge, 0);
      const observer = at(13, 0, first.axis);
      const begin = frame(inbound, axis).u;
      const turn = inbound.yaw - axis.yaw;
      let count = 0,
        line = Infinity,
        people = Infinity,
        parked = Infinity,
        over = 0,
        maxWheel = 0,
        minWheel = Infinity,
        slowest = Infinity;
      for (const [index, spec] of cars.entries())
        for (const wet of [false, true])
          for (const offset of [-0.3, 0.3]) {
            const u =
              (-11.2 - begin + offset * Math.sin(turn)) / Math.cos(turn);
            assert.ok(u < 0 && u >= -net.len(axis.edge - 1));
            const car = vehicle(index, at(u, offset, inbound));
            const sim = new SchoolCrossings();
            car.v = 1.85;
            car.gear = 1;
            car.rpm = gearRPM(car, 1);
            for (const tyre of car.tyres) tyre.omega = car.v / spec.wheel;
            let active = false,
              done = false,
              reacted = 0,
              margin = Infinity,
              peak = 0;
            for (let n = 0; n < 26 * 30; n++) {
              const centre = bodyCenter(car, spec);
              sim.tick(
                n / 30,
                observer,
                active ? [{ ...centre, v: car.v }] : [],
                [],
              );
              const person = sim.walkers.find((p) =>
                parkingWalk(p.crossingNode ?? p.leg?.footway),
              );
              if (!person) continue;
              if (person.leg?.footway && person.progress > 0.05) active = true;
              if (!active) continue;
              people = Math.min(
                people,
                hullDistance(
                  person,
                  { length: 0.52, width: 0.55 },
                  centre,
                  spec,
                ),
              );
              for (const other of neighbours) {
                if (
                  Math.abs(other.x - car.x) > 9 ||
                  Math.abs(other.z - car.z) > 9
                )
                  continue;
                parked = Math.min(
                  parked,
                  hullDistance(centre, spec, other, cars[other.index]),
                );
              }
              const yaw = centre.yaw - axis.yaw;
              const nose =
                frame(centre, axis).u +
                spec.length * 0.5 * Math.cos(yaw) +
                spec.width * 0.5 * Math.abs(Math.sin(yaw));
              margin = Math.min(margin, axis.bar[2] - axis.bar[3] / 2 - nose);
              if (person.crossingNode === second.node && person.walking) {
                assert.ok(sim.reinaOccupied.has(second.node));
                assert.ok(
                  Math.abs(car.v) < 0.01,
                  JSON.stringify({
                    index,
                    delay,
                    offset,
                    wet,
                    v: car.v,
                    station: frame(car, axis).u,
                  }),
                );
              }
              if (
                person.crossingNode === second.node &&
                person.progress === 1
              ) {
                done = true;
                break;
              }
              for (let j = 0; j < 1 / (step * 30); j++) {
                const station = frame(car, axis).u;
                const edge = axis.edge - (station < begin ? 1 : 0);
                const plane = net.contactPlane(car, edge, spec);
                const rear = at(-spec.staticFront * spec.base, 0, car);
                const ahead = frame(rear, inbound).u + 3.1;
                const target = at(ahead, 0, ahead < 0 ? inbound : approach);
                const d = frame(target, rear);
                const steer = clamp(
                  Math.atan2(2 * spec.base * d.q, d.u * d.u + d.q * d.q) /
                    spec.steer,
                  -1,
                  1,
                );
                if (station >= -8.6) reacted += step;
                const stop = reacted >= delay;
                const drive = 1.6 * (1.9 - car.v) + plane.grade * 9.81;
                if (!stop) slowest = Math.min(slowest, car.v);
                advance(
                  car,
                  {
                    gas: stop ? 0 : clamp(0.05 + drive / 3.5, 0, 0.4),
                    brake: stop ? 0.57 : clamp(-drive / 6, 0, 1),
                    steer,
                    clutch: 0,
                    hand: false,
                  },
                  plane,
                  wet,
                  true,
                  false,
                  undefined,
                  wet ? 3 : 0,
                );
                peak = Math.max(peak, Math.abs(car.wheel));
                const hit = sackCurb(car, net.way(edge)[0]);
                assert.equal(
                  hit,
                  undefined,
                  JSON.stringify({
                    index,
                    wet,
                    offset,
                    edge,
                    delay,
                    station,
                    hit,
                  }),
                );
              }
            }
            assert.ok(
              done && reacted > delay,
              JSON.stringify({ index, delay, wet, offset, done, reacted }),
            );
            minWheel = Math.min(peak, minWheel);
            maxWheel = Math.max(peak, maxWheel);
            if (margin < 0) over++;
            line = Math.min(line, margin);
            count++;
          }
      reports.push({
        edge: axis.edge - 1,
        delay,
        count,
        over,
        line,
        people,
        parked,
        minWheel,
        maxWheel,
        slowest,
      });
    }
  t.diagnostic(JSON.stringify(reports));
  for (const r of reports) {
    assert.equal(r.count, 48);
    assert.ok(
      r.people > 3.5 && r.parked > 0.8 && r.minWheel > 0.1 && r.slowest > 1.5,
    );
    if (r.delay < 0.5) assert.ok(r.over === 0 && r.line > 0.8);
    else assert.ok(r.over <= 4 && r.line > -0.05);
  }
});

test("Guillermo · contacto del neumático en los separadores de las plazas bajo las palmeras", () => {
  assert.equal(eastDividers.length, 20);
  assert.equal(eastDividers.filter((p) => p.support >= 10).length, 13);
  assert.equal(eastPaint.length, 40);
  for (const p of eastDividers) {
    const patch: Patch = { height: 0, material: "asphalt" };
    const clean: Patch = { height: 0, material: "asphalt" };
    pilarContact(at(2.6, 0, p), p.yaw, patch);
    pilarContact(at(2.6, 0.24, p), p.yaw, clean);
    assert.ok(Math.abs(patch.paintShare! - 0.11 / 0.196) < 0.001);
    assert.equal(clean.paintShare, undefined);
    assert.ok(patchGrip(patch, true) < patchGrip(clean, true));
    assert.ok(patchGrip(patch, true) < patchGrip(patch, false));
  }
  assert.deepEqual(eastWalk.at(-1), eastWalk[0]);
  for (const j of [9, 40, 75, 97]) {
    const a = pilarPoint(...eastWalk[j]),
      b = pilarPoint(...eastWalk[j + 1]);
    const axis = {
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      yaw: Math.atan2(b.z - a.z, b.x - a.x),
    };
    for (const [index, spec] of cars.entries()) {
      const car = vehicle(
        index,
        at(-(1 - spec.staticFront) * spec.base, spec.track / 2 + 0.03, axis),
      );
      const hit = sackCurb(car, net.way(56621)[0]);
      assert.ok(hit && hit.depth > 0);
      assert.ok(
        hit.nz * Math.cos(axis.yaw) - hit.nx * Math.sin(axis.yaw) > 0.99,
      );
    }
  }
});

test("Guillermo · el final de la fila central y la fila exterior dejan libres las dos curvas y la calle", (t) => {
  assert.equal(eastCars.length, 10);
  assert.equal(bendCars.length, 3);
  const links = [
    188698, 188699, 188700, 188701, 188702, 56618, 56619, 56620, 56621, 56622,
    56623, 76367, 76368, 76369, 76370, 76371, 76372,
  ];
  let gap = Infinity,
    lane = Infinity,
    checks = 0;
  for (const v of [...bendCars, ...eastCars]) {
    assert.ok(pilarCars.includes(v));
    for (const other of pilarCars)
      if (other !== v)
        gap = Math.min(
          gap,
          hullDistance(v, cars[v.index], other, cars[other.index]),
        );
    for (const i of links)
      lane = Math.min(
        lane,
        hullDistance(v, cars[v.index], net.point(i, 0.5), {
          length: net.len(i),
          width: width(net.way(i)),
        }),
      );
  }
  for (const i of links) {
    const n = Math.ceil(net.len(i) / 0.3);
    for (let j = 0; j <= n; j++)
      for (const [index] of cars.entries()) {
        const car = vehicle(index, net.point(i, j / n));
        const hit = sackCurb(car, net.way(i)[0]);
        assert.equal(hit, undefined, JSON.stringify({ i, j, index, hit }));
        checks++;
      }
  }
  t.diagnostic(JSON.stringify({ gap, lane, checks }));
  assert.ok(lane > 0.4 && gap > 0.6);
});

test("Guillermo · los coches respetan ambos pasillos y las dos caras de cada bordillo tienen contacto", (t) => {
  assert.equal(bayPaint.length, 54);
  assert.equal(bayCars.length, 14);
  let gap = Infinity,
    lane = Infinity;
  for (const v of bayCars) {
    assert.ok(pilarCars.includes(v));
    for (const other of pilarCars)
      if (other !== v)
        gap = Math.min(
          gap,
          hullDistance(v, cars[v.index], other, cars[other.index]),
        );
    for (const first of [56620, 188700, 224648])
      for (let i = first; i <= first + (first === 224648 ? 0 : 8); i++) {
        lane = Math.min(
          lane,
          hullDistance(v, cars[v.index], net.point(i, 0.5), {
            length: net.len(i),
            width: width(net.way(i)),
          }),
        );
      }
  }
  t.diagnostic(JSON.stringify({ gap, lane }));
  assert.ok(lane > 0.14 && gap > 0.68);
  for (const loop of bayKerbs) {
    const n = loop.length - 1;
    for (const j of [7, n - 9]) {
      const a = pilarPoint(...loop[j]),
        b = pilarPoint(...loop[j + 1]);
      const axis = {
        x: (a.x + b.x) / 2,
        z: (a.z + b.z) / 2,
        yaw: Math.atan2(b.z - a.z, b.x - a.x),
      };
      for (const [index, spec] of cars.entries()) {
        const car = vehicle(
          index,
          at(-(1 - spec.staticFront) * spec.base, spec.track / 2 + 0.03, axis),
        );
        const hit = sackCurb(car, net.way(188703)[0]);
        assert.ok(hit && hit.depth > 0);
        assert.ok(
          hit.nz * Math.cos(axis.yaw) - hit.nx * Math.sin(axis.yaw) > 0.99,
        );
      }
    }
  }
});
