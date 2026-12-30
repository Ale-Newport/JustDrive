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
import { hullDistance } from "../core/contact.ts";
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
    [0, edge, 0],
    [1, edge, net.len(edge) - walk.before],
    [-2, edge + 1, walk.after],
    [-1, edge + 1, net.len(edge + 1)],
  ]) {
    assert.ok(
      distance(pilarPoint(...rim.at(index)!), at(d, -1.95, net.point(k, 0))) <
        0.001,
    );
  }
  let checks = 0;
  for (const road of parkingWalks)
    for (const edge of [road.axis.edge, road.axis.edge + 1]) {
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

test("Guillermo · los coches respetan ambos pasillos y las dos caras de cada bordillo tienen contacto", (t) => {
  assert.equal(bayPaint.length, 44);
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
