import { bankCover } from "../apps/web/reina-bank.ts";
import type { V } from "../apps/web/world.ts";
import {
  hillWalk,
  hillPoint,
  hillStripes,
  hillBars,
  hillBands,
  hillSetback,
} from "../core/reina-talud.ts";
import hillSurvey from "../core/reina-talud.json";
import {
  straightWalk,
  straightBands,
  straightStripes,
  straightBars,
  straightPoint,
  straightSetback,
} from "../core/reina-recta.ts";
import recta from "../core/reina-recta.json";
import { patchGrip } from "../core/surface.ts";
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

for (const [walk, approaches, observer, setback] of [
  [
    southWalk,
    [
      [25535, 15],
      [-25536, 18],
    ],
    pilarPoint(-267, 157),
    southSetback,
  ],
  [
    straightWalk,
    [
      [25532, 15],
      [-25533, 18],
    ],
    pilarPoint(-334, 238),
    straightSetback,
  ],
  [
    hillWalk,
    [
      [25530, 16],
      [-25531, 17.4],
    ],
    pilarPoint(-380, 286),
    hillSetback,
  ],
] as const)
  test(
    "Profesor Reina · dos filas ante el paso " +
      walk.node +
      " y salida tras quedar libre",
    (t) => {
      let min = Infinity,
        margin = Infinity,
        held = Infinity,
        scenarios = 0;
      const player = { ...observer, index: 10, v: 0 };
      for (const wet of [false, true])
        for (let i = 0; i < 8; i++)
          for (const speed of [3.2, 4.2, 5.1]) {
            const tr = new Traffic(net, 0, 527, wet);
            tr.school.tick(-3, player, [], []);
            for (const [edge, d] of approaches) {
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
            // Setbacks are measured from the road node, not from the offset centre of the wider deck.
            const origin = {
              ...net.point(approaches[0][0], 1),
              yaw: walk.axis.yaw,
            };
            let frames = 0,
              clear = false,
              departed = false;
            for (let n = 0; n < 720; n++) {
              tr.school.tick(n / 30, player, tr.agents, []);
              tr.tick(1 / 30, n / 30, player);
              const person = tr.school.walkers.find(
                (p) => p.crossingNode === walk.node,
              );
              if (person?.walking) {
                assert.ok(tr.school.reinaOccupied.has(walk.node));
                for (const actor of tr.agents) {
                  const spec = cars[trafficModel(actor.slot!)];
                  min = Math.min(
                    min,
                    hullDistance(actor, spec, person, {
                      length: 0.58,
                      width: 0.58,
                    }),
                  );
                  const theta = actor.yaw - walk.axis.yaw;
                  const extent =
                    (spec.length * Math.abs(Math.cos(theta)) +
                      spec.width * Math.abs(Math.sin(theta))) *
                    0.5;
                  margin = Math.min(
                    margin,
                    Math.abs(frame(actor, origin).u) -
                      extent -
                      setback(actor.edge),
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
    },
  );

test("Recta de Profesor Reina · dos sentidos, cuatro barras y doce bandas sin inventar un resalto", (t) => {
  const [ma, old] = recta.flights;
  assert.deepEqual(
    recta.flights.map((f) => [
      f.stripes.filter(Boolean).length,
      f.bands.length,
    ]),
    [
      [11, 4],
      [8, 0],
      [11, 0],
    ],
  );
  assert.equal(ma.stripes[2], null);
  assert.ok(old.stripes[2]);
  assert.equal(straightStripes.length, 14);
  assert.equal(straightBars.length, 2);
  assert.equal(straightBands.length, 4);
  assert.deepEqual(
    hillSurvey.flights.map((f) => [
      f.stripes.filter(Boolean).length,
      f.bands.length,
    ]),
    [
      [12, 8],
      [12, 0],
      [11, 0],
    ],
  );
  for (const edge of [25530, -25531]) {
    assert.equal(applies(net, edge)?.[1], hillWalk.node);
    assert.ok(
      distance(net.point(edge, 1), pilarPoint(...hillPoint(0, 0))) < 1e-6,
    );
    assert.ok(hillSetback(edge) > 4);
  }
  for (const edge of [25532, -25533]) {
    assert.equal(applies(net, edge)?.[1], straightWalk.node);
    assert.ok(
      distance(net.point(edge, 1), pilarPoint(...straightPoint(0, 0))) < 1e-6,
    );
    assert.ok(straightSetback(edge) > 3);
  }
  let checks = 0;
  const base = { material: "asphalt" as const, height: 0 };
  for (const { a, b } of [
    ...straightStripes,
    ...straightBars,
    ...straightBands,
    ...hillStripes,
    ...hillBars,
    ...hillBands,
  ]) {
    const mid = pilarPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (const [index, s] of cars.entries())
      for (const dir of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const yaw = straightWalk.axis.yaw + (dir === 1 ? 0 : Math.PI);
          const point = at(
            (s.staticFront - Number(i < 2)) * s.base,
            (i % 2 ? -0.5 : 0.5) * s.track,
            { ...mid, yaw },
          );
          const p = net.contactPlane(
            vehicle(index, point),
            dir * net.nearest(mid, 12).edge,
            s,
          ).patches![i];
          assert.equal(p.material, "paint");
          assert.ok(
            p.paintShare! > 0.98 &&
              p.height <= 0.00101 &&
              patchGrip(p, true) < patchGrip(base, true),
          );
          checks++;
        }
  }
  for (const q of [-5.075, -4.099]) {
    const p = { ...base };
    pilarContact(
      pilarPoint(...straightPoint(0.23, q)),
      straightWalk.axis.yaw,
      p,
    );
    assert.equal(p.material, "asphalt");
  }
  t.diagnostic(JSON.stringify({ checks }));
});
test("Recta de Profesor Reina · cuatro salidas entre la glorieta y la urbanización", () => {
  const starts = venues.filter((v) =>
    /^Profesor Reina · (Recta|Paso desde la glorieta|Ocho bandas)/.test(v.name),
  );
  assert.equal(starts.length, 4);
  for (const [j, v] of starts.entries()) {
    const { edge, t } = approach(net, v.name)!;
    assert.equal(edge, [25530, -25532, 25532, -25533][j]);
    const p = net.point(edge, t, true);
    for (const [i, s] of cars.entries()) {
      const c = vehicle(i, p);
      assert.equal(sackCurb(c, v.way), undefined);
      for (const parked of plazaCars)
        assert.ok(
          hullDistance(bodyCenter(c, s), s, parked, cars[parked.index]) > 0.5,
        );
    }
  }
});

test("Recta desde la urbanización · la tangente inicial deja la fila de estacionados libre hasta el paso", (t) => {
  const { edge, t: fraction } = approach(
    net,
    "Profesor Reina · Recta desde la urbanización",
  )!;
  const p = net.point(edge, fraction, true);
  const length = frame(p, straightWalk.axis).u;
  assert.ok(length > 40 && length < 43);
  assert.ok(Math.abs(angle(p.yaw - straightWalk.axis.yaw - Math.PI)) < 0.001);
  const nearby = plazaCars.filter((q) => distance(q, p) < 55);
  let minimum = Infinity;
  for (const [i, s] of cars.entries()) {
    for (let j = 0; j <= 210; j++) {
      const pose = at((j / 210) * length, 0, p),
        c = bodyCenter(vehicle(i, pose), s);
      for (const parked of nearby) {
        if (distance(c, parked) > 8) continue;
        minimum = Math.min(
          minimum,
          hullDistance(c, s, parked, cars[parked.index]),
        );
      }
    }
  }
  assert.ok(minimum > 0.75 && Number.isFinite(minimum));
  t.diagnostic(JSON.stringify({ length, minimum }));
});

test("Talud de Profesor Reina · cada celda mantiene su relieve y su forma al dividir la ventana en sectores", (t) => {
  const cells = survey.scrub;
  assert.equal(cells.length, 4514);
  assert.deepEqual(
    [1, 2, 4].map((bit) => cells.filter((c) => c[3] & bit).length),
    [1973, 1027, 65],
  );
  const terrain = (x: number, z: number): V => [x, net.height(x, z) - 0.48, z];
  const all = () => true;
  function run(
    level: number,
    inside: (x: number, z: number) => boolean,
    subset = cells,
  ) {
    let count = 0,
      minArea = Infinity,
      checksum = 0;
    bankCover(
      {
        tri(a, b, c, col) {
          const u = b[0] - a[0],
            v = b[1] - a[1],
            w = b[2] - a[2];
          const x = c[0] - a[0],
            y = c[1] - a[1],
            z = c[2] - a[2];
          minArea = Math.min(
            minArea,
            0.5 * Math.hypot(u * y - v * x, v * z - w * y, w * x - u * z),
          );
          checksum =
            (checksum + col + Math.round(1000 * (a[0] + b[1] + c[2]))) >>> 0;
          count++;
        },
      },
      inside,
      terrain,
      level,
      subset,
    );
    return { count, minArea, checksum };
  }
  const full = run(2, all),
    low = run(0, all);
  assert.ok(full.minArea > 1e-8 && low.minArea > 1e-8);
  assert.deepEqual(run(2, all, cells.slice().reverse()), full);
  for (const level of [0, 2]) {
    let parts = 0,
      sum = 0;
    for (const i of [287, 288])
      for (const j of [63, 64, 65]) {
        const cut = run(
          level,
          (x, z) => Math.floor(x / 160) === i && Math.floor(z / 160) === j,
        );
        parts += cut.count;
        sum = (sum + cut.checksum) >>> 0;
      }
    assert.equal(parts, level ? full.count : low.count);
    assert.equal(sum, level ? full.checksum : low.checksum);
  }
  t.diagnostic(JSON.stringify({ low, full }));
  assert.ok(low.count < full.count / 5 && full.count < 120000);
});
