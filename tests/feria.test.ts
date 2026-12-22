import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  approaches,
  feria,
  feriaPaint,
  feriaPavement,
  feriaRing,
  radial,
  armFrame,
  kerb,
  ramp,
  acrossFeria,
  feriaClip,
} from "../core/feria.ts";
import { chooseFeria, feriaSite } from "../core/feria-lanes.ts";
import { YieldLesson } from "../core/yield-lesson.ts";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import { offset, feriaCurb } from "../core/parking.ts";
import { angle, distance } from "../core/network.ts";
import { constrainIsland } from "../core/roundabout.ts";
import { busPaths, busBody } from "../core/transit.ts";
import { vehicleContact, hullContact } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import { schoolLot } from "../apps/web/feria-grounds.ts";

const entries = [20013, -20014, 30857, -222415];

test("Hoya y La Feria conservan los cuatro pasos, su material y las uniones con la red", () => {
  assert.ok(
    Math.abs(feria.x - 45903.2) < 0.3 && Math.abs(feria.z - 10931.4) < 0.3,
  );
  assert.ok(feria.kerb > 6.1 && feria.kerb < 6.5);
  let stripes = 0;
  for (const [i, a] of approaches.entries()) {
    const edge = entries[i];
    assert.equal(net.way(edge)[0], a.way);
    assert.equal(net.controls.get(net.from(edge))?.[1], a.node);
    assert.ok(
      distance(radial(a, a.origin, a.axis), net.point(edge, 0)) < 0.005,
    );
    assert.ok(feriaClip(a.way, radial(a, a.end - 0.5, a.axis)));
    assert.ok(!feriaClip(a.way, radial(a, a.end + 0.5, a.axis)));
    assert.ok(ramp(a, a.station) < 0.04);
    assert.ok(ramp(a, a.station + 4) > 0.12);
    assert.equal(a.stripes.length, Math.round(a.last - a.first) + 1);
    for (const [j, { q }] of a.stripes.entries()) {
      stripes++;
      const p = radial(a, a.station, q);
      assert.ok(feriaPaint(p));
      const next = a.stripes[j + 1]?.q ?? q + 1;
      assert.ok(!feriaPaint(radial(a, a.station, (q + next) / 2)));
      const pose = { ...p, yaw: a.yaw };
      const wheel = net.contactPlane(offset(pose, -1, 1), edge, {
        track: 2,
        base: 2,
        staticFront: 0.5,
      }).patches![0];
      assert.equal(wheel.material, "paint");
    }
    const cross = acrossFeria(a.node, net.point(edge, 0), 0.5)!;
    const { u, q } = armFrame(a, cross);
    assert.ok(
      Math.abs(u - a.station) < 1e-6 &&
        Math.abs(q - (a.first + a.last) / 2) < 1e-6,
    );
  }
  assert.equal(stripes, 40);
});
test("Dieciséis itinerarios de tráfico, incluidos los retornos, rodean la isleta sin cortar la acera", () => {
  for (const [i, entry] of entries.entries())
    for (let j = 0; j < 4; j++) {
      let n = 0;
      const { edges } = chooseFeria(net, entry, net.choices(entry)[0], () =>
        ++n > j ? 0 : 1,
      )!;
      const exit = -entries[(i + 3 - j) % 4];
      assert.equal(edges.at(-1)!.edge, exit);
      for (const segment of edges.slice(1, -1))
        assert.ok(feriaRing.has(net.way(segment.edge)[0]));
      for (const [k, s] of edges.entries()) {
        const prev = edges[k - 1];
        if (prev) {
          assert.ok(net.choices(prev.edge).includes(s.edge));
          assert.ok(distance(prev.position(1), s.position(0)) < 0.001);
          assert.ok(
            Math.abs(angle(prev.position(1).yaw - s.position(0).yaw)) < 0.005,
          );
        }
        for (let d = 0; d < s.length; d += 0.22) {
          const p = s.position(d / s.length);
          for (const u of [-2, 0, 2])
            for (const q of [-1, 1])
              assert.ok(
                feriaPavement(feria.ring[0], offset(p, u, q)),
                [entry, exit, s.edge, d, u, q].join(" "),
              );
        }
      }
    }
});
test("La guagua 35 deja espacio en los dos sentidos con los voladizos y los dos ejes", () => {
  for (const path of busPaths(net)) {
    let samples = 0;
    for (let d = 0; d < path.length; d += 0.15) {
      const p = path.at(d);
      if (distance(p, feria) > 34) continue;
      samples++;
      for (const x of [
        -busBody.length / 2,
        -busBody.base / 2,
        0,
        busBody.base / 2,
        busBody.length / 2,
      ])
        for (const q of [-busBody.width / 2, busBody.width / 2])
          assert.ok(feriaPavement(feria.ring[0], offset(p, x, q)));
    }
    assert.ok(samples > 350);
  }
});
test("Contacto de rueda contra la isleta, las dos aceras y los rebajes de cada ramal", () => {
  for (const [index, s] of cars.entries()) {
    const c = vehicle(index, {
      x: feria.x + feria.kerb + 1,
      z: feria.z,
      yaw: Math.PI,
    });
    c.x = feria.x + feria.kerb + (1 - s.staticFront) * s.base + 0.06;
    c.v = 3;
    assert.ok(constrainIsland(c)! > 0);
  }
  const s = cars[0];
  for (const a of approaches)
    for (const sign of [-1, 1]) {
      const at = (u: number) =>
        vehicle(0, {
          ...radial(
            a,
            u,
            kerb(a, u, sign) - sign * ((1 - s.staticFront) * s.base + 0.11),
          ),
          yaw: a.yaw + (sign * Math.PI) / 2,
        });
      assert.ok(feriaCurb(at(a.station + 3.45))?.depth);
      assert.equal(feriaCurb(at(a.station)), undefined);
    }
});
test("Las treinta parcelas y las plazas del recinto privado conservan su separación", () => {
  assert.equal(feria.beds.length, 30);
  const lot = schoolLot();
  assert.equal(feria.lot.ticks.length, 14);
  assert.ok(lot.length >= 15);
  for (const [j, p] of lot.entries()) {
    assert.ok(!feriaPavement(feria.ring[0], p));
    for (const b of lot.slice(j + 1))
      assert.equal(hullContact(p, cars[p.index], b, cars[b.index]), undefined);
  }
});
test("Cesión ante un turismo en La Feria en seco y mojado, parada, salida sin indicar y entrada prematura", () => {
  const start = feriaSite(net)!;
  assert.equal(start.edge, -20015);
  const loc = approach(net, venues[13].name)!;
  assert.ok(start.edge === loc.edge && Math.abs(start.t - loc.t) < 0.001);
  for (const mode of ["dry", "wet", "rush", "signal", "touch"]) {
    const l = new YieldLesson(),
      c = vehicle(0, net.point(start.edge, start.t, true)),
      u = { gas: 0, brake: 0, hand: false, clutch: 0, steer: 0 };
    let edge = start.edge;
    for (let n = 1; n < 30 / step && !l.attempt.done && !l.attempt.error; n++) {
      const turn = l.drive(c, u, n * step);
      if (mode === "rush") {
        u.gas = 1;
        u.brake = 0;
      }
      if (n % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
      l.move(c);
      advance(c, u, net.contactPlane(c, edge, cars[0]), mode === "wet");
      const hit =
        feriaCurb(c) ||
        constrainIsland(c) !== undefined ||
        vehicleContact(c, l.actor, cars[1]);
      l.check(c, mode === "signal" ? 0 : turn, !!hit || mode === "touch");
    }
    if (mode === "rush") assert.match(l.attempt.error, /Entrada antes/);
    else if (mode === "signal") assert.match(l.attempt.error, /Faltó indicar/);
    else if (mode === "touch") assert.match(l.attempt.error, /Contacto/);
    else {
      assert.ok(l.attempt.done, l.attempt.error);
      assert.ok(
        l.attempt.waiting > 4 &&
          l.attempt.entrySpeed! < 12 &&
          l.attempt.stop! > 2 &&
          l.attempt.stop! < 4,
      );
    }
  }
});
