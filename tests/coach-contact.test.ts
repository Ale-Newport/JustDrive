import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  busBody as s,
  Bus,
  busPaths,
  avenuePaths,
  paradaPaths,
} from "../core/transit.ts";
import { coachLoads, coachPlane } from "../core/coach-contact.ts";
import { trafficLimits } from "../core/traffic-ride.ts";
import { offset } from "../core/parking.ts";
import { type RoadPlane } from "../core/network.ts";
import { net } from "./network-fixture.ts";
import { CoachWheel, seatCoach } from "../apps/web/coach-wheel.ts";
import { dispose } from "../apps/web/car.ts";
const near = (x: number, y: number, tol = 1e-10) =>
  assert.ok(Math.abs(x - y) < tol, JSON.stringify({ x, y }));
test("Guagua · las cargas por rueda conservan la normal y los momentos longitudinal y transversal", () => {
  for (const grade of [-0.11, 0, 0.11])
    for (const bank of [-0.07, 0, 0.07])
      for (const twist of [-0.045, -0.012, 0, 0.012, 0.045])
        for (const accel of [-4.75, 0, 1.22])
          for (const lateral of [-5, 0, 5]) {
            const p = { grade, bank, twist };
            const ratios = coachLoads(p, accel, lateral);
            const [fl, fr, rl, rr] = ratios;
            const normal = 9.81 / Math.hypot(1, grade, bank);
            const total = (4 * normal) / 9.81;
            assert.ok(ratios.every((x) => Number.isFinite(x) && x >= 0));
            near(fl + fr + rl + rr, total);
            near(
              (fl + fr) / total,
              0.5 - ((accel / normal + grade) * s.cg) / s.base,
            );
            near(
              (fl + rl) / total,
              0.5 + ((lateral / normal + bank) * s.cg) / s.track,
            );
          }
  const level = { grade: 0, bank: 0, twist: 0 };
  assert.deepEqual(coachLoads(level, 0, 0), [1, 1, 1, 1]);
  const [a, b, c, d] = coachLoads({ ...level, twist: 0.02 }, 0, 0);
  assert.ok(a > b && d > c);
  near(a, d);
  near(b, c);
});
test("Guagua · una misma franja mojada limita más la frenada bajo el eje cargado", () => {
  const front: RoadPlane = {
    grade: 0,
    bank: 0,
    twist: 0,
    patches: [1, 1, 0, 0].map((paintShare) => ({
      material: paintShare ? "paint" : "asphalt",
      height: 0,
      paintShare,
    })),
  };
  const rear = { ...front, patches: front.patches!.slice().reverse() };
  const braking = coachLoads(front, -4.5, 2);
  const a = trafficLimits(s, front, true, 2, false, braking);
  const b = trafficLimits(s, rear, true, 2, false, braking);
  assert.ok(a.plan < b.plan && a.brake < b.brake);
  near(
    trafficLimits(s, front, true, 2).plan,
    trafficLimits(s, rear, true, 2).plan,
  );
  near(
    trafficLimits(
      s,
      front,
      true,
      2,
      false,
      braking.map((x) => x * 0.9),
    ).brake,
    a.brake,
  );
  const path = avenuePaths(net)[0];
  const actor = new Bus(path).actor;
  // Find mixed tread contact along Pintor Felo Monzón. The location
  // of the marking stays fixed while the front contact length varies.
  let changes = 0;
  for (let m = 10; m < path.terminus - 10; m += 0.13) {
    Object.assign(actor, path.at(m));
    const query = (scale: number) =>
      coachPlane(net, { ...actor, loadRatios: [scale, scale, 1, 1] });
    const p = query(0.49),
      q = query(1.69);
    for (let i = 0; i < 4; i++) {
      const delta = Math.abs(
        (p.patches?.[i].paintShare ?? 0) - (q.patches?.[i].paintShare ?? 0),
      );
      if (i < 2 && delta > 1e-4) changes++;
      if (i >= 2) near(delta, 0);
    }
  }
  assert.ok(changes > 20, String(changes));
});
test("Guaguas 24, 26 y 35 · la malla de caucho se apoya en el plano de cada neumático durante la frenada y la espera", (t) => {
  const model = new T.Group();
  const wheels = [0, 1, 2, 3].map((i) => {
    const wheel = new CoachWheel(new T.Group());
    wheel.position.set(
      (i % 2 ? 0.5 : -0.5) * s.track,
      s.wheel,
      (i < 2 ? -0.5 : 0.5) * s.base,
    );
    model.add(wheel);
    return wheel;
  });
  const point = new T.Vector3(),
    origin = new T.Vector3(),
    normal = new T.Vector3();
  let poses = 0,
    max = 0,
    minDepth = Infinity,
    maxDepth = 0,
    braking = 0,
    kneeling = 0,
    curves = 0;
  const paths = [...busPaths(net), ...avenuePaths(net), ...paradaPaths(net)];
  assert.equal(paths.length, 5);
  for (const path of paths)
    for (const wet of [false, true]) {
      const run = new Bus(path),
        a = run.actor;
      let last = -1;
      for (let j = 0; j < 12500; j++) {
        run.tick(
          1 / 30,
          net,
          { x: 0, z: 0, yaw: 0 },
          0,
          [],
          [],
          () => false,
          wet,
        );
        assert.ok(
          a.loadRatios?.length === 4 &&
            a.loadRatios.every((r) => r >= 0 && Number.isFinite(r)),
        );
        if (a.travel >= path.terminus - 1e-6 && a.v === 0) break;
        if (
          j % 45 !== 0 &&
          !(a.braking && Math.abs(a.steer) > 0.08 && j % 9 === 0)
        )
          continue;
        if (last === a.travel && a.kneel < 0.9) continue;
        last = a.travel;
        const p = seatCoach(model, wheels, net, a);
        model.updateMatrixWorld(true);
        poses++;
        if (a.braking && a.v > 1) {
          braking++;
          if (Math.abs(a.steer) > 0.08) curves++;
        }
        if (a.kneel > 0.9) kneeling++;
        const c = Math.cos(a.yaw),
          d = Math.sin(a.yaw);
        for (const [i, w] of wheels.entries()) {
          const { x, z } = offset(a, -w.position.z, w.position.x);
          const patch = p.patches?.[i];
          const grade = p.grade + (patch?.grade ?? 0),
            bank = p.bank + (patch?.bank ?? 0);
          normal
            .set(-grade * c + bank * d, 1, -grade * d - bank * c)
            .normalize();
          origin.set(
            x,
            net.roadHeight({ x, z }, a.edge) + (patch?.height ?? 0),
            z,
          );
          const pos = w.casing.geometry.getAttribute("position");
          let gap = Infinity;
          for (let k = 0; k < pos.count; k++) {
            point
              .fromBufferAttribute(pos, k)
              .applyMatrix4(w.casing.matrixWorld);
            gap = Math.min(gap, point.sub(origin).dot(normal));
          }
          max = Math.max(max, Math.abs(gap));
          minDepth = Math.min(minDepth, w.casing.depth);
          maxDepth = Math.max(maxDepth, w.casing.depth);
          near(w.rim.rotation.x, -a.chassis!.rotation[i]);
          near(
            w.casing.material.map!.offset.x,
            w.rim.rotation.x / (2 * Math.PI),
          );
          assert.ok(
            Math.abs(gap) < 1e-6,
            JSON.stringify({ path: path.direction, i, j, gap, edge: a.edge }),
          );
        }
      }
      assert.ok(a.travel >= path.terminus - 1e-6 && a.v === 0);
    }
  dispose(model);
  t.diagnostic(
    JSON.stringify({
      poses,
      braking,
      kneeling,
      curves,
      max,
      minDepth,
      maxDepth,
    }),
  );
  assert.ok(
    braking > 40 && curves > 10 && kneeling > 10 && maxDepth - minDepth > 0.002,
  );
});
