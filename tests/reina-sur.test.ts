import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { frame, at } from "../core/light-frame.ts";
import { angle, distance } from "../core/network.ts";
import {
  southWalk,
  southMarks,
  southPoint,
  southSetback,
} from "../core/reina-sur.ts";
import { pilarContact, pilarPoint, pilarLocal } from "../core/pilar.ts";
import { plazaCars } from "../core/barranco.ts";
import { approach, venues } from "../core/venues.ts";
import { hullDistance, bodyCenter, trafficModel } from "../core/contact.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { sackCurb } from "../core/parking.ts";
import type { Patch } from "../core/surface.ts";
import survey from "../core/reina-sur.json";

test("Profesor Reina · el paso 480987896 conserva el nodo y las franjas resueltas en el vuelo reciente", () => {
  const [ma, previous, archive] = survey.flights;
  assert.equal(southMarks.length, 33);
  assert.deepEqual(
    survey.flights.map((f) => f.stripes.filter(Boolean).length),
    [15, 14, 13],
  );
  for (const [j, m] of ma.stripes.slice(0, 14).entries()) {
    const [q, w, [a, b]] = m as [number, number, number[]];
    assert.ok(b - a > 4.5 && b - a < 5 && w > 0.4 && w < 0.7);
    const matches = [previous, archive].filter(
      (f) => f.stripes[j] && Math.abs((f.stripes[j]![0] as number) - q) < 0.2,
    );
    assert.ok(matches.length > 0, String(j));
    const ink: Patch = { height: 0, material: "asphalt" };
    const p = pilarPoint(...southPoint(0, q));
    pilarContact(p, southWalk.axis.yaw, ink, 0.12);
    assert.equal(ink.material, "paint");
  }
  const last: Patch = { height: 0, material: "asphalt" };
  pilarContact(pilarPoint(...southPoint(0, 4.14)), 0, last, 0.11);
  assert.equal(last.material, "asphalt");
  for (const edge of [25535, -25536]) {
    assert.equal(applies(net, edge)?.[1], southWalk.node);
    assert.ok(
      distance(net.point(edge, 1), pilarPoint(...southPoint(0, 0))) < 0.002,
    );
    assert.ok(southSetback(edge) > 3.3);
  }
  for (const [k, [u, q, a]] of ma.bands.filter((r) => r[0] > 0).entries()) {
    const stripe = southMarks[18 + k];
    const mid = pilarPoint(
      (stripe.a[0] + stripe.b[0]) / 2,
      (stripe.a[1] + stripe.b[1]) / 2,
    );
    assert.ok(distance(mid, pilarPoint(...southPoint(u, q))) < 0.001);
    assert.ok(
      Math.abs(
        angle(
          Math.atan2(stripe.b[1] - stripe.a[1], stripe.b[0] - stripe.a[0]) - a,
        ),
      ) < 0.001,
    );
    for (const dir of [-1, 1]) {
      const spec = cars[0],
        yaw = a + (dir * Math.PI) / 2;
      const p = at(-(1 - spec.staticFront) * spec.base, spec.track / 2, {
        ...mid,
        yaw,
      });
      assert.equal(
        net.contactPlane(p, dir * 25537, spec).patches?.[0].material,
        "paint",
      );
    }
  }
});

test("Profesor Reina · ambos inicios despejados y la vía identificada en la curva", () => {
  const departures = venues.filter(
    (v) =>
      v.name.startsWith("Profesor Reina") &&
      v.name.toLowerCase().includes("paso sur"),
  );
  assert.equal(departures.length, 2);
  for (const [j, v] of departures.entries()) {
    const { edge, t } = approach(net, v.name)!;
    assert.equal(edge, j ? -25537 : 25535);
    const p = net.point(edge, t, true);
    for (const [index, s] of cars.entries()) {
      const c = vehicle(index, p);
      assert.equal(sackCurb(c, v.way), undefined);
      for (const parked of plazaCars)
        assert.ok(
          hullDistance(bodyCenter(c, s), s, parked, cars[parked.index]) > 0.48,
        );
    }
  }
  for (let i = 25535; i <= 25537; i++)
    for (const edge of [i, -i])
      for (let n = 1; n < 80; n++) {
        const p = net.point(edge, n / 80, true);
        const near = net.nearest(p, 14, false, edge);
        assert.equal(
          near.edge,
          i,
          JSON.stringify({ edge, n, near, loc: pilarLocal(p) }),
        );
        assert.ok(Math.abs(near.t - (edge > 0 ? n / 80 : 1 - n / 80)) < 0.002);
      }
});

test("Profesor Reina · ambas filas paran antes de las barras y arrancan tras liberar el paso", (t) => {
  let min = Infinity,
    margin = Infinity,
    held = Infinity,
    scenarios = 0;
  const observer = { ...pilarPoint(-267, 157), index: 10, v: 0 };
  for (const wet of [false, true])
    for (let i = 0; i < 8; i++)
      for (const speed of [3.2, 4.2, 5.1]) {
        const tr = new Traffic(net, 0, 527, wet);
        tr.school.tick(-3, observer, [], []);
        for (const [edge, d] of [
          [25535, 15],
          [-25536, 18],
        ]) {
          const t = 1 - d / net.len(edge);
          tr.agents.push({
            ...net.point(edge, t, true),
            edge,
            t,
            next: edge + 1,
            v: speed,
            slot: i + tr.agents.length,
            target: 0.91,
            indicator: 0,
            braking: false,
            wait: 0,
            done: false,
          });
        }
        let frames = 0,
          clear = false,
          departed = false;
        for (let n = 0; n < 720; n++) {
          tr.school.tick(n / 30, observer, tr.agents, []);
          tr.tick(1 / 30, n / 30, observer);
          const person = tr.school.walkers.find(
            (p) => p.crossingNode === southWalk.node,
          );
          if (person?.walking) {
            assert.ok(tr.school.reinaOccupied.has(southWalk.node));
            for (const actor of tr.agents) {
              const spec = cars[trafficModel(actor.slot!)];
              min = Math.min(
                min,
                hullDistance(actor, spec, person, {
                  length: 0.58,
                  width: 0.58,
                }),
              );
              const theta = actor.yaw - southWalk.axis.yaw;
              const extent =
                (spec.length * Math.abs(Math.cos(theta)) +
                  spec.width * Math.abs(Math.sin(theta))) *
                0.5;
              margin = Math.min(
                margin,
                Math.abs(frame(actor, southWalk.axis).u) -
                  extent -
                  southSetback(actor.edge),
              );
            }
            if (tr.agents.every((a) => a.v < 0.07)) frames++;
            clear ||= person.progress === 1;
          } else if (clear && tr.agents.every((a) => a.v > 1)) {
            departed = true;
            break;
          }
        }
        assert.ok(
          departed && frames > 180,
          JSON.stringify({ wet, i, speed, frames, clear }),
        );
        held = Math.min(held, frames / 30);
        scenarios++;
      }
  t.diagnostic(JSON.stringify({ scenarios, min, margin, held }));
  assert.ok(margin > 0.05 && min > 2);
});
