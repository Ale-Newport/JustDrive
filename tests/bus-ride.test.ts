import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { bodyCenter, hullDistance } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { angle } from "../core/network.ts";
import { avenuePaths, busPaths, Bus, busBody } from "../core/transit.ts";

const remote = { x: 0, z: 0, yaw: 0 };

test("Las guaguas sueltan el freno progresivamente y mantienen las ruedas quietas durante el servicio", (t) => {
  const dt = 1 / 30;
  for (const path of [...busPaths(net), ...avenuePaths(net)]) {
    for (const wet of [false, true]) {
      const run = new Bus(path),
        a = run.actor;
      let previous = 0,
        patched = 0,
        jerk = 0,
        brake = 0,
        rack = 0,
        roll = 0,
        rotation = 0;
      const visits = new Set<number>();
      for (let j = 0; j < 12000; j++) {
        const before = { ...a };
        run.tick(dt, net, remote, 0, [], [], () => false, wet);
        const acceleration = (a.v - before.v) / dt;
        jerk = Math.max(jerk, Math.abs(acceleration - previous) / dt);
        previous = acceleration;
        brake = Math.max(brake, -acceleration);
        rack = Math.max(rack, Math.abs(a.steer - before.steer) / dt);
        roll = Math.max(roll, Math.abs(a.roll));
        assert.ok(a.chassis && a.chassis.rotation.length === 4);
        if (a.lifts) {
          assert.ok(a.lifts.length === 4 && a.lifts.every(Number.isFinite));
          patched++;
        }
        assert.ok(Math.abs(a.steer) <= busBody.steer);
        if (a.doors > 0) {
          assert.equal(a.v, 0);
          assert.equal(a.steer, before.steer);
          assert.deepEqual(a.chassis.rotation, before.chassis?.rotation);
          assert.equal(a.travel, path.stops[run.next].station);
          visits.add(a.platform!);
        }
        if (before.chassis && Math.abs(angle(a.yaw - before.yaw)) > 0.005) {
          const [, , left, right] = a.chassis.rotation.map((r, i) =>
            angle(r - before.chassis!.rotation[i]),
          );
          const turn = angle(a.yaw - before.yaw);
          assert.ok(left > 0 && right > 0 && (left - right) * turn > 0);
          rotation = Math.max(rotation, Math.abs(left - right));
        }
        if (a.travel >= path.terminus - 1e-6 && a.v === 0) break;
      }
      t.diagnostic(
        JSON.stringify({
          direction: path.direction,
          wet,
          jerk,
          brake,
          rack,
          roll,
          rotation,
        }),
      );
      assert.ok(a.travel >= path.terminus - 1e-6 && a.v === 0);
      assert.ok(patched > 100);
      assert.deepEqual(
        [...visits],
        path.stops.map((s) => s.ref),
      );
      assert.ok(jerk <= 3.201 && brake < 2.2 && rack <= 0.901);
      if (path.stops.length === 5) assert.ok(rotation > 0.01 && roll > 0.02);
    }
  }
});

test("Albahaca · margen continuo al alcanzar una cola parada en puntos intermedios del barrido", (t) => {
  let min = Infinity,
    max = 0,
    brake = 0,
    runs = 0;
  for (const path of busPaths(net))
    for (const wet of [false, true])
      for (const hz of [30, 120])
        for (const delta of [0, 0.14, 0.28, 0.42, 0.56]) {
          const target =
            path.stops.find((s) => s.ref === 663 || s.ref === 670)!.station -
            32 +
            delta;
          const stop = path.at(target);
          const lead = vehicle(0, stop);
          const run = new Bus(path, target - 38 - delta, 7.5);
          for (let i = 0; i < 16 * hz; i++) {
            const before = run.actor.v;
            run.tick(1 / hz, net, lead, stop.edge, [], [], () => false, wet);
            brake = Math.max(brake, (before - run.actor.v) * hz);
          }
          assert.equal(run.actor.v, 0);
          const gap = hullDistance(
            run.actor,
            busBody,
            bodyCenter(lead, cars[0]),
            cars[0],
          );
          min = Math.min(min, gap);
          max = Math.max(max, gap);
          assert.ok(run.actor.braking);
          for (let j = 0; j < hz * 2; j++)
            run.tick(1 / hz, net, remote, 0, [], [], () => false, wet);
          assert.ok(run.actor.v > 1);
          runs++;
        }
  t.diagnostic(JSON.stringify({ runs, min, max, brake }));
  assert.ok(min > 1.92 && max < 2.22 && max - min < 0.08 && brake < 4.751);
});
test("En 637 y 700 la lluvia adelanta la frenada final sin mover el punto de embarque", (t) => {
  for (const path of avenuePaths(net)) {
    const station = path.stops[0].station;
    for (const hz of [30, 120]) {
      const distances = [false, true].map((wet) => {
        const run = new Bus(path, station - 20, 4.35);
        const a = run.actor;
        let start = 0;
        for (let j = 0; j < 12 * hz && !a.doors; j++) {
          run.tick(1 / hz, net, remote, 0, [], [], () => false, wet);
          if (run.accel < -0.15 && !start) start = station - a.travel;
        }
        assert.equal(a.travel, station);
        assert.equal(a.v, 0);
        assert.ok(a.doors > 0 && start > 5);
        return start;
      });
      assert.ok(distances[1] > distances[0] + 0.75);
      t.diagnostic(JSON.stringify({ stop: path.stops[0].ref, hz, distances }));
    }
  }
});
