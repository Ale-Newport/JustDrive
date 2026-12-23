import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, distance } from "../core/network.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { frame } from "../core/light-frame.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import {
  terracePoint,
  terraceCars,
  terraceCentre,
  terraceAxis,
  terraceLane,
  terraceEnd,
} from "../core/alferez-terrace.ts";
import {
  serviceStraight,
  planMeeting,
  meetingDriver,
  pullInPose,
  retreats,
  type PullIn,
} from "../core/terrace-meeting.ts";
import { Traffic } from "../core/traffic.ts";
import { trafficLimits } from "../core/traffic-ride.ts";
import { venues, approach } from "../core/venues.ts";

test("Retirada · el arco corto cabe en ambos extremos de cada hueco con las ocho carrocerías", () => {
  for (const dir of [-1, 1])
    for (const centre of [65.5, 110.5])
      for (const shift of [-10, -5, 0, 3, 6])
        for (let slot = 0; slot < 8; slot++) {
          const stop = centre + dir * shift,
            s = cars[trafficModel(slot)];
          const a = {
            ...terraceLane(stop, dir),
            edge: -dir * serviceStraight,
            indicator: 0,
            t: 0,
            v: 0,
            pullIn: { stop, depart: 0, retreat: { ready: 2, parked: false } },
          };
          let total = 0,
            previous;
          for (let j = 0; j <= 290; j++) {
            const u = stop + dir * (14.5 - 0.05 * j);
            a.t = dir > 0 ? u / terraceEnd : 1 - u / terraceEnd;
            const p = pullInPose(a, s.base) ?? terraceLane(u, dir);
            const yaw = p.yaw - terraceAxis.yaw;
            const q = frame(p, terraceAxis).q;
            const side =
              (Math.abs(Math.cos(yaw)) * s.width +
                Math.abs(Math.sin(yaw)) * s.length) /
              2;
            assert.ok(q - side > -3.05 && q + side < 1.85);
            if (j === 0) assert.ok(distance(p, terraceLane(u, dir)) < 0.00001);
            if (j === 290) assert.ok(Math.abs(q - 0.63) < 0.00001);
            for (const b of terraceCars)
              if (Math.abs(b.z - p.z) < 7)
                assert.ok(hullDistance(p, s, b, cars[b.index]) > 0.4);
            if (previous) {
              const chord = distance(previous, p);
              total += chord;
              assert.ok(
                Math.abs(angle(previous.yaw - p.yaw)) < 0.008 && chord < 0.056,
              );
            }
            previous = p;
          }
          assert.ok(total > 14.75 && total < 14.88);
        }
});
test("Retirada · espera y vuelve a comprobar la parte trasera antes de moverse, también si el paso se ocupa durante el giro", () => {
  for (const [j, m] of retreats.entries())
    for (const wet of [false, true]) {
      const start = approach(net, venues[57 + j].name)!;
      const tr = new Traffic(net, 1, 37, wet);
      const a = meetingDriver(net, start)!;
      tr.agents.push(a);
      const actor = tr.agents[0],
        player = vehicle(0, net.point(start.edge, start.t, true));
      assert.ok(actor.bus === undefined);
      const dir = Math.sign(m.edge);
      let now = 0;
      function tick() {
        tr.tick(1 / 30, now, player, start.edge);
        now += 1 / 30;
      }
      while (!actor.pullIn && now < 9) tick();
      assert.ok(actor.pullIn?.retreat && actor.v === 0);
      const stop = actor.pullIn.stop;
      const block = () => {
        const u = stop + dir * 1.1;
        tr.agents.push({
          ...terraceLane(u, dir),
          v: 0,
          slot: 3,
          braking: true,
          indicator: 0,
          target: 0,
          edge: actor.edge,
          next: 0,
          t: dir > 0 ? u / terraceEnd : 1 - u / terraceEnd,
          wait: 0,
          done: false,
        });
      };
      block();
      for (let i = 0; i < 78; i++) {
        tick();
        assert.ok(!actor.reversing && !actor.v && actor.braking);
      }
      tr.agents.pop();
      let warned = 0;
      for (let i = 0; i < 130; i++) {
        tick();
        if (actor.reversing && !actor.v) warned++;
      }
      assert.ok(warned >= 28 && actor.v < -1.2 && actor.indicator === dir);
      block();
      const point = { ...actor };
      for (let i = 0; i < 72; i++) tick();
      assert.ok(
        actor.v === 0 && actor.braking && distance(point, actor) < 0.51,
      );
      tr.agents.pop();
      for (let i = 0; i < 42; i++) {
        tick();
        assert.equal(actor.v, 0);
      }
      const last = [...actor.chassis!.rotation];
      for (let i = 0; i < 43; i++) {
        tick();
        const r = actor.chassis!.rotation;
        for (let k = 0; k < 4; k++) {
          assert.ok(angle(r[k] - last[k]) <= 1e-5);
          last[k] = r[k];
        }
      }
      for (let i = 0; i < 405; i++) tick();
      assert.ok(
        actor.pullIn.retreat.parked &&
          actor.v === 0 &&
          !actor.reversing &&
          actor.braking,
      );
      assert.ok(Math.abs(frame(actor, terraceAxis).q - 0.63) < 0.001);
      Object.assign(player, terraceLane(stop, -dir));
      for (let i = 0; i < 69; i++) {
        tick();
        assert.equal(actor.v, 0);
      }
      Object.assign(player, terraceLane(stop - dir * 10, -dir));
      tick();
      assert.equal(actor.indicator, -dir);
      for (let i = 0; i < 285; i++) tick();
      assert.ok(!actor.pullIn && actor.v > 2);
      assert.ok(Math.abs(frame(actor, terraceAxis).q - terraceCentre) < 0.01);
    }
});
test("Retirada · si ya cedió el jugador o no cabe el arco se mantiene la marcha normal", () => {
  const a = {
    ...terraceLane(84, 1),
    v: 0,
    t: 84 / terraceEnd,
    edge: -serviceStraight,
    indicator: 0,
    pullIn: undefined as PullIn | undefined,
  };
  const p = terraceLane(90, -1);
  const check = (player: typeof p) =>
    planMeeting(a, player, serviceStraight, false, 1 / 30);
  for (const player of [
    terraceLane(90, 1),
    terracePoint(90, 4),
    { ...p, v: 1 },
  ])
    assert.equal(check(player), undefined);
  assert.ok(check(p)?.reverse === 0);
  assert.equal(check(terraceLane(96, -1)), undefined);
  assert.ok(!a.pullIn);
  for (const u of [34, 58, 87, 99, 141]) {
    a.t = u / terraceEnd;
    Object.assign(a, terraceLane(u, 1));
    assert.equal(check(terraceLane(u + 6, -1)), undefined);
  }
});
test("Retirada · la gravedad invierte su efecto sobre la distancia de frenado", () => {
  const s = cars[4];
  const plane = {
    ...net.contactPlane(terraceLane(72, 1), -serviceStraight, s),
    grade: 0.14,
  };
  const up = trafficLimits(s, plane, true, 0.3),
    down = trafficLimits(s, plane, true, 0.3, true);
  assert.ok(down.plan < up.plan && down.brake < up.brake);
  assert.deepEqual(
    down,
    trafficLimits(s, { ...plane, grade: -plane.grade }, true, 0.3),
  );
});
