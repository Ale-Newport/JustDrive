import { checkRamp, rampEntry } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { at, frame } from "../core/light-frame.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { schoolCurb } from "../core/parking.ts";
import { schoolArea, schoolContact, albahaca } from "../core/saramago.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import data from "../core/terrace-parking.json";
import {
  terracePoint,
  terraceAxis,
  terraceGates,
  terraceRims,
  terraceWidth,
  terraceSlab,
  terraceMarks,
  terraceCars,
  terraceCentre,
  terraceLane,
  terraceEnd,
} from "../core/alferez-terrace.ts";
import {
  meetingDriver,
  meetings,
  pullInPose,
  planMeeting,
  serviceStraight,
} from "../core/terrace-meeting.ts";
import { Traffic } from "../core/traffic.ts";
import { approach, venues } from "../core/venues.ts";

const near = (x: number, y: number, d = 1e-5) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Lateral · las tres pasadas de ortofoto distinguen el cambio de margen y los huecos en la pintura", () => {
  assert.deepEqual(
    data.flights.map((f) => f.rows.map((row) => row.length)),
    [
      [9, 54, 6],
      [6, 41, 3],
      [8, 43, 7],
    ],
  );
  assert.deepEqual(
    data.paint.map((row) => row.filter((d) => d[3]).length),
    [9, 53, 6],
  );
  for (const [j, row] of data.paint.entries()) {
    let end = 0;
    for (const dash of row) {
      const [u, q, length] = dash.map(Number);
      assert.ok(u - length / 2 > end + 0.5);
      assert.ok(j === 1 ? q > -0.6 : q < -0.8);
      end = u + length / 2;
      if (dash[3])
        assert.ok(
          data.flights[0].rows[j].some(
            ([x, r, w]) => x === u && r === q && w === length,
          ),
        );
    }
  }
  assert.equal(terraceMarks.length, 86);
  assert.deepEqual(
    terraceCars.map((c) => Math.sign(frame(c, terraceAxis).q)),
    [-1, -1, ...Array(9).fill(1), -1, -1],
  );
  for (let i = 0; i < terraceCars.length; i++) {
    const a = terraceCars[i];
    for (const b of terraceCars.slice(i + 1))
      assert.ok(hullDistance(a, cars[a.index], b, cars[b.index]) > 0.9);
  }
});
test("Lateral · la pintura comparte contorno en el pavimento y en la huella de la rueda", () => {
  for (const { a, b, width } of terraceMarks) {
    const p = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, albahaca);
    const { u, q } = frame(p, terraceAxis);
    for (const sign of [-1, 1]) {
      const yaw = terraceAxis.yaw + (sign < 0 ? Math.PI : 0);
      near(schoolArea(terracePoint(u, q + (sign * width) / 2), yaw, 0.19), 0.5);
      const area = schoolArea(p, yaw, 0.19);
      assert.ok(area > 0.5 && area < 1);
      assert.ok(
        patchGrip({ material: "paint", height: 0, paintShare: area }, true) <
          patchGrip(undefined, true),
      );
    }
  }
});
test("Lateral · seis rebajes se alinean con los paños de fachada del mapa publicado", () => {
  const rows = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  ) as number[][];
  assert.equal(terraceGates.length, 6);
  for (const gate of terraceGates) {
    const [x, z] = gate.start,
      [b, w] = gate.end;
    const facade = rows.find((row) =>
      row.some(
        (v, i) =>
          v === x && row[i + 1] === z && row[i + 2] === b && row[i + 3] === w,
      ),
    );
    assert.ok(facade && facade[0] === 31);
    const p = terracePoint(gate.u, gate.q);
    const edge = { x: x / 10, z: z / 10, yaw: Math.atan2(w - z, b - x) };
    near(frame(p, edge).q, 0, 0.001);
    for (const delta of [-2.53, -1.72, 1.72, 2.53]) {
      const cut = terraceRims[0].find(
        (r) => Math.abs(r.station - gate.u - delta) < 0.0001,
      );
      assert.ok(cut);
      near(cut.height, Math.abs(delta) > 2 ? 0.144 : 0.027);
    }
  }
  for (const [i, r] of terraceRims[0].entries()) {
    near(terraceRims[1][i].station, r.station);
    near(terraceRims[1][i].height, 0.144);
    if (i) assert.ok(r.station > terraceRims[0][i - 1].station + 0.13);
  }
});
test("Lateral · las ruedas delanteras se apoyan en la rampa y siguen chocando con el bordillo alto", () => {
  for (const { u } of terraceGates) {
    for (const d of [0, 0.24, 0.54, 0.84]) {
      const p = terracePoint(u, -terraceWidth(u) - d);
      const patch: Patch = { height: 0, material: "asphalt" };
      schoolContact(p, p.yaw - Math.PI / 2, patch, 0.2, 0.3);
      checkRamp(
        patch.rise!,
        (q, du) => {
          const t = d - q + terraceWidth(u) - terraceWidth(u + du);
          return terraceSlab(u + du, t) * rampEntry(t);
        },
        -Math.PI / 2 + 0.3,
        0.2,
        1,
        0.00085,
      );
      near(patch.pavingShare!, d ? 1 : 0.5);
      if (d === 0.54) assert.ok(patch.grade! > 0.2);
    }
    for (const [i, s] of cars.entries()) {
      const across = (u: number) => {
        const p = terracePoint(
          u,
          -terraceWidth(u) + (1 - s.staticFront) * s.base,
        );
        return vehicle(i, { ...p, yaw: p.yaw - Math.PI / 2 });
      };
      const c = across(u);
      assert.ok(!schoolCurb(c));
      const plane = net.contactPlane(c, serviceStraight, s);
      for (const patch of plane.patches!.slice(0, 2)) {
        near(patch.rise!, 0.0135);
        near(patch.pavingShare!, 0.5);
      }
      assert.ok(schoolCurb(across(89)));
    }
  }
});
test("Lateral · las dos salidas concretas crean un único encuentro con sentido opuesto", () => {
  for (const [i, m] of meetings.entries()) {
    const start = approach(net, venues[52 + i].name)!;
    assert.equal(start.edge, m.edge);
    const a = meetingDriver(net, start)!;
    assert.equal(a.edge, -start.edge);
    const player = net.point(start.edge, start.t, true);
    assert.ok(
      distance(a, player) > 52 && Math.cos(a.yaw - player.yaw) < -0.999,
    );
    assert.equal(
      meetingDriver(net, { ...start, t: start.t + 0.01 }),
      undefined,
    );
  }
});
test("Lateral · cada hueco admite las ocho carrocerías del tráfico sin barrer la acera ni los coches", () => {
  for (const edge of [serviceStraight, -serviceStraight])
    for (const centre of [65.5, 110.5])
      for (let slot = 0; slot < 8; slot++) {
        const dir = -Math.sign(edge),
          stop = centre + dir * 3;
        const spec = cars[trafficModel(slot)];
        const a = {
          ...terraceLane(stop - dir * 19, dir),
          edge,
          t: 0,
          indicator: 0,
          v: 3,
          pullIn: { stop, depart: 0 },
        };
        let prev,
          travel = 0;
        for (let j = 0; j <= 750; j++) {
          const u = stop + dir * (j / 20 - 18.5);
          a.t = dir > 0 ? u / terraceEnd : 1 - u / terraceEnd;
          const p = pullInPose(a, spec.base) ?? terraceLane(u, dir);
          if (prev) {
            const step = distance(prev, p);
            travel += step;
            assert.ok(
              step < 0.053 && Math.abs(angle(p.yaw - prev.yaw)) < 0.003,
            );
          }
          if (j === 0 || j === 750) near(distance(p, terraceLane(u, dir)), 0);
          const yaw = p.yaw - terraceAxis.yaw,
            q = frame(p, terraceAxis).q;
          const width =
            (Math.abs(Math.cos(yaw)) * spec.width +
              Math.abs(Math.sin(yaw)) * spec.length) /
            2;
          assert.ok(
            q - width > -terraceWidth(u) + 0.085 && q + width < 1.95 - 0.085,
          );
          for (const b of terraceCars)
            if (Math.abs(b.z - p.z) < 7)
              assert.ok(hullDistance(p, spec, b, cars[b.index]) > 0.31);
          prev = p;
        }
        assert.ok(travel > 37.5 && travel < 38.3);
      }
});
test("Lateral · espera en el hueco mientras el jugador siga delante o a la par y señaliza el regreso", () => {
  for (const edge of [serviceStraight, -serviceStraight])
    for (const wet of [false, true]) {
      const tr = new Traffic(net, 1, 37, wet),
        dir = -Math.sign(edge);
      const a = meetingDriver(net, {
        edge: -edge,
        t: (edge > 0 ? 74 : terraceEnd - 102) / terraceEnd,
      })!;
      a.v = 5.5;
      tr.agents.push(a);
      let returning = 0;
      for (let j = 0; j < 870; j++) {
        const s = dir === 1 ? 68.5 : 107.5;
        const player =
          j < 390
            ? net.point(-edge, 0.5, true)
            : terraceLane(j < 540 ? s : s - dir * 11, -dir);
        tr.tick(1 / 30, j / 30, player, -edge);
        if (j === 0) assert.equal(a.indicator, dir);
        if (j >= 389 && j < 540) {
          near(a.v, 0);
          near(frame(a, terraceAxis).q, 0.63, 0.001);
          assert.equal(a.indicator, 0);
          assert.ok(a.braking);
        }
        if (a.indicator === -dir && !a.v) returning++;
      }
      assert.ok(returning >= 29 && a.v > 3);
      near(frame(a, terraceAxis).q, terraceCentre, 0.01);
    }
});
test("Lateral · evita entrar tarde, confundir la calzada inferior o apartarse de un vehículo que le sigue", () => {
  const a = {
    ...net.point(-serviceStraight, 0.28, true),
    edge: -serviceStraight,
    t: 0.28,
    v: 4,
    indicator: 0,
  };
  for (const [p, edge] of [
    [terraceLane(65, -1), serviceStraight],
    [terraceLane(88, 1), serviceStraight],
    [terraceLane(88, -1), 56416],
    [terracePoint(88, 9), 0],
  ] as const)
    assert.equal(planMeeting(a, p, edge, true, 1 / 30), undefined);
  a.t = 0.38;
  assert.equal(
    planMeeting(a, terraceLane(88, -1), serviceStraight, true, 1 / 30),
    undefined,
  );
});
