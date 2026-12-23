import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { angle, distance } from "../core/network.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { offset, schoolCurb } from "../core/parking.ts";
import { hullDistance } from "../core/contact.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { approach, venues } from "../core/venues.ts";
import { albahaca, schoolArea, schoolContact } from "../core/saramago.ts";
import {
  forkSite,
  forkArm,
  forkSurvey,
  forkPoint,
  forkLane,
  forkCars,
  forkMarks,
  forkGrates,
  forkStop,
  stopWidth,
  spurPoint,
  forkRims,
  forkStart,
  forkEnd,
  forkPavement,
} from "../core/pirez-fork.ts";
import { riseRims } from "../core/pirez-rise.ts";
import { palmRims } from "../core/palm-crossing.ts";
import { Traffic, forkConflict } from "../core/traffic.ts";
const near = (x: number, y: number, d = 0.00001) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Confluencia · las tres ortofotos conservan rectas independientes y dos posiciones distintas del STOP", () => {
  const flights = forkSurvey.flights;
  assert.deepEqual(
    flights.map((f) => f.hatch.filter((s) => s.fit).length),
    [18, 19, 19],
  );
  assert.deepEqual(
    flights.map((f) => f.parking.filter(Boolean).length),
    [8, 12, 14],
  );
  assert.deepEqual(
    flights.map((f) => f.east.filter(([, q]) => q !== null).length),
    [0, 49, 49],
  );
  assert.deepEqual(
    flights.map((f) => f.stop.filter(Boolean).length),
    [0, 6, 6],
  );
  assert.deepEqual(
    flights.map((f) => f.lettering[0]),
    [27.1, 24.15, 24.2],
  );
  assert.deepEqual(
    flights.map((f) => f.spur_arrow.filter(Boolean).length),
    [8, 9, 9],
  );
  assert.deepEqual(
    flights.map((f) => f.main_arrow.filter(Boolean).length),
    [0, 9, 9],
  );
  for (const rows of ["spur_arrow", "main_arrow"] as const) {
    const base = rows === "spur_arrow" ? forkArm : forkSite;
    for (const i of [3, 5, 6]) {
      const [t, a, b] = flights[1][rows][i]!;
      const p = at(t, (a + b) / 2, base);
      assert.ok(schoolArea(p, p.yaw, 0.16) > 0.85);
    }
  }
  near(forkStop, 25.39333);
  near(stopWidth, 0.44367);
  assert.equal(forkMarks.length, 81);
  for (const [i, h] of flights[0].hatch.entries()) {
    const [u, m, w] = h.fit ?? flights[1].hatch[i].fit!;
    for (const survey of flights) {
      const row = survey.hatch[i];
      if (row.fit) {
        near(row.fit[0], u, 0.21);
        assert.ok(row.samples.length >= 3);
      }
    }
    const mark = forkMarks[5 + i];
    near(mark.width, w);
    for (const v of [mark.a, mark.b]) {
      const p = frame(at(...v, albahaca), forkSite);
      near(p.u, u + m * p.q);
    }
  }
});

test("Confluencia · el STOP y las ocho rejillas alcanzan el plano de contacto de la rueda", () => {
  const s = cars[0];
  for (const d of [-1, 0, 1]) {
    const p = spurPoint(forkStop + (d * stopWidth) / 2, 2.52);
    near(schoolArea(p, p.yaw + 0.37, 0.19), d ? 0.5 : 1);
    const c = vehicle(0, offset(p, (s.staticFront - 1) * s.base, s.track / 2));
    near(net.contactPlane(c, 56663, s).patches![0].paintShare!, d ? 0.5 : 1);
  }
  assert.equal(forkGrates.length, 8);
  for (const { a, b, width } of forkGrates) {
    const p = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, albahaca);
    p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const side of [-1, 0, 1]) {
      const t: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, (side * width) / 2), p.yaw, t, 0.19, 0.3);
      near(t.drainShare!, side ? 0.5 : 1);
      near(t.rise!, side ? -0.004 : -0.008);
      assert.ok(patchGrip(t, true) < patchGrip(undefined, true));
    }
    const c = vehicle(0, offset(p, (s.staticFront - 1) * s.base, s.track / 2));
    near(
      net.contactPlane(c, net.nearest(p, 14).edge, s).patches![0].drainShare!,
      1,
    );
  }
});

test("Confluencia · tres salidas, diez empalmes de carril y cuatro encuentros de bordillos", () => {
  assert.deepEqual(
    venues.slice(41, 44).map((p) => approach(net, p.name)?.edge),
    [56661, 56416, -56418],
  );
  for (const [a, b] of [
    [56416, 56417],
    [56417, 56418],
    [56418, 56419],
    [56662, 56663],
    [56663, 56418],
  ])
    for (const [e, g] of [
      [a, b],
      [-b, -a],
    ]) {
      const start = net.point(g, 0, true),
        end = net.point(e, 1, true);
      assert.ok(net.choices(e).includes(g));
      near(distance(start, end), 0);
      near(angle(start.yaw - end.yaw), 0);
    }
  for (const [i, r] of [
    palmRims[0],
    riseRims[1],
    palmRims[1],
    riseRims[0],
  ].entries())
    assert.deepEqual(forkRims[i][0], r.at(-1));
  assert.deepEqual(forkRims[2].at(-1)!.edge, forkRims[3].at(-1)!.edge);
  assert.deepEqual(forkRims[2].at(-1)!.back, forkRims[3].at(-1)!.back);
});

test("Confluencia · el seguimiento no salta al otro brazo en la subida ni en el descenso", () => {
  for (const way of [158805039, 158895468]) {
    assert.ok(!forkPavement(way, forkPoint(-19, 5.58)));
    assert.ok(forkPavement(way, forkPoint(-19, 4.55)));
    assert.ok(forkPavement(way, forkPoint(-19, 8.35)));
  }
  for (const e of [56417, -56417, 56418, -56418, 56663, -56663]) {
    let prev = Math.abs(e);
    for (let n = 0; n <= 500; n++) {
      const p = net.point(e, n / 500, true);
      if (Math.abs(e) === 56417 && frame(p, forkSite).u < forkStart) continue;
      const hit = net.nearest(p, 12, false, prev);
      assert.equal(hit.edge, Math.abs(e), `${e} a ${n}/500`);
      prev = hit.edge;
    }
  }
  for (const d of [-1, 1])
    for (const q of [-0.11, 0, 0.11]) {
      let prev = d > 0 ? 56417 : 56418;
      for (let n = -160; n <= 160; n++) {
        const u = d * n * 0.083,
          p = offset(forkLane(u, d), 0, q);
        assert.ok(forkPavement(158805039, p));
        prev = net.nearest(p, 14, false, prev).edge;
        assert.equal(
          prev === 56417 || prev === 56418,
          true,
          `${prev} en ${u}, ${q}`,
        );
        if (Math.abs(u) > 0.25) assert.equal(prev, u < 0 ? 56417 : 56418);
      }
    }
});

test("Confluencia · seis sentidos, doce carrocerías y apoyo entre el paso y el aparcamiento", () => {
  let margin = Infinity;
  for (const e of [56417, -56417, 56418, -56418, 56663, -56663]) {
    const [grade, bank, twist] =
      e === 56663
        ? [0.167, 0.027, 0.0043]
        : e === -56663
          ? [0.169, 0.034, 0.014]
          : Math.abs(e) === 56417
            ? [0.081, 0.018, 0.0007]
            : [0.114, 0.022, 0.006];
    for (let n = 0; n <= 500; n++) {
      const p = net.point(e, n / 500, true);
      for (const [i, s] of cars.entries()) {
        const c = vehicle(i, offset(p, (s.staticFront - 0.5) * s.base, 0));
        const g = net.contactPlane(c, e, s);
        assert.ok(
          Math.abs(g.grade) < grade &&
            Math.abs(g.bank) < bank &&
            Math.abs(g.twist) < twist,
          `${e} / ${n} / ${i}`,
        );
        assert.ok(!schoolCurb(c));
        for (const a of forkCars)
          if (Math.abs(a.z - p.z) < 7)
            margin = Math.min(margin, hullDistance(p, s, a, cars[a.index]));
      }
    }
  }
  assert.ok(margin > 0.97 && margin < 0.99);
});

test("Confluencia · la espera en pendiente se prolonga hasta que el jugador libera la salida", () => {
  assert.ok(forkConflict({ ...forkPoint(-31, 2.2), v: 7 }));
  assert.ok(!forkConflict({ ...forkPoint(-31, 2.2), v: 2 }));
  assert.ok(!forkConflict(forkLane(-7, -1)));
  const tr = new Traffic(net, 1, 37, true);
  const a = {
    ...net.point(56663, 0.24, true),
    edge: 56663,
    t: 0.24,
    next: 56418,
    slot: 0,
    v: 5.5,
    target: 0.81,
    indicator: 0,
    braking: false,
    wait: 0,
    done: false,
  };
  tr.agents.push(a);
  for (let n = 0; n < 240; n++) tr.tick(1 / 30, n / 30, forkLane(7, 1), 56418);
  assert.ok(a.wait > 2 && !a.done && a.v === 0);
  assert.ok(frame(a, forkArm).u < forkStop - 2);
  for (let n = 240; n < 720 && a.edge !== 56418; n++)
    tr.tick(1 / 30, n / 30, forkLane(forkEnd, 1), 56418);
  assert.equal(a.edge, 56418);
  assert.ok(a.v > 1);
});
