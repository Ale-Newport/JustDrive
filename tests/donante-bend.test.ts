import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import { bodyCenter, hullDistance } from "../core/contact.ts";
import { cars, vehicle, advance, gearRPM, shift } from "../core/vehicle.ts";
import { pilarCars } from "../core/pilar.ts";
import { sackCurb } from "../core/parking.ts";

// Build an arc-length ruler from the fitted guides. The test driver
// projects its current rear axle onto this ruler. Neither vehicle is
// placed on the guide again once the first physics tick has run.
function guide(first: number) {
  const chain: (ReturnType<typeof net.point> & { s: number; id: number })[] =
    [];
  let length = 0;
  let corner = 0;
  for (let id = first; id <= first + 2; id++) {
    const n = Math.ceil(net.len(id) * 50);
    for (let j = chain.length ? 1 : 0; j <= n; j++) {
      const p = net.point(id, j / n, true);
      if (chain.length) length += distance(p, chain[chain.length - 1]);
      chain.push({ ...p, s: length, id });
    }
    if (id === first + 1) corner = length;
  }
  function point(s: number, dir: number) {
    let lo = 0,
      hi = chain.length - 1;
    while (lo < hi) {
      const k = (lo + hi) >> 1;
      if (chain[k].s < s) lo = k + 1;
      else hi = k;
    }
    const p = chain[lo];
    return { ...p, yaw: angle(p.yaw + (dir < 0 ? Math.PI : 0)) };
  }
  return { point, corner };
}

test("Donante · encuentro en las curvas y retirada por el mismo pasillo sin recolocar la furgoneta", (t) => {
  const index = cars.findIndex((s) => s.name === "Furgoneta ligera");
  assert.ok(index >= 0);
  assert.ok(cars.every((s) => Math.hypot(s.length, s.width) < 7));
  const results = [];
  for (const first of [56628, 188708]) {
    const { point, corner } = guide(first);
    for (const wet of [false, true])
      for (const dir of [-1, 1]) {
        function spawn(model: number, sign: number, s: number) {
          const spec = cars[model];
          const p = point(s, sign);
          const car = vehicle(model, at(spec.staticFront * spec.base, 0, p));
          car.v = 1.65;
          car.gear = 1;
          car.rpm = gearRPM(car, 1);
          for (const wheel of car.tyres) wheel.omega = car.v / spec.wheel;
          return { car, sign, s, spec };
        }
        const a = spawn(index, dir, corner - 3 * dir);
        const b = spawn(2, -dir, corner + 15 * dir);
        let held = 0,
          stop = false,
          reverse = Infinity,
          atStop = 0,
          back = 0;
        let gap = Infinity,
          parked = Infinity,
          load = Infinity,
          peak = 0,
          yaw = 0,
          turn = 0,
          angleAtStop = 0;
        const context = () =>
          JSON.stringify({
            first,
            wet,
            dir,
            held,
            back,
            gap,
            parked,
            load,
            peak,
            yaw,
            turn,
            sa: a.s - corner,
            sb: b.s - corner,
          });
        function step({ car, sign, s, spec }: typeof a, target: number) {
          const reverse = car.gear < 0;
          const rear = at(-spec.staticFront * spec.base, 0, car);
          const current = point(s, sign);
          s += sign * frame(rear, current).u;
          assert.ok(s > 0.8 && s < corner + 20);
          const centre = point(s, sign);
          const err = angle(car.yaw - centre.yaw);
          const lateral = frame(rear, centre).q;
          const ahead = point(s + sign * 0.8, sign);
          const behind = point(s - sign * 0.8, sign);
          const k = angle(ahead.yaw - behind.yaw) / 1.6;
          const demand =
            Math.atan(spec.base * k) -
            0.52 * lateral -
            (reverse ? -1 : 1) * 2.21 * err;
          const plane = net.contactPlane(car, sign * centre.id, spec);
          const drive =
            (target - (reverse ? -car.v : car.v)) * 1.6 +
            (reverse ? -1 : 1) * plane.grade * 9.81;
          advance(
            car,
            {
              gas: target ? clamp(0.05 + drive / 3.5, 0, 0.45) : 0,
              brake: target ? clamp(-drive / 6, 0, 1) : 0.55,
              steer: clamp(demand / spec.steer, -1, 1),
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
          peak = Math.max(peak, Math.abs(lateral));
          yaw = Math.max(yaw, Math.abs(err));
          for (const tyre of car.tyres) load = Math.min(load, tyre.load);
          const p = bodyCenter(car, spec);
          for (const q of pilarCars) {
            // The sum of both bounding radii is less than seven metres.
            if (
              Math.abs(q.x - p.x) > parked + 7 ||
              Math.abs(q.z - p.z) > parked + 7
            )
              continue;
            parked = Math.min(parked, hullDistance(p, spec, q, cars[q.index]));
          }
          assert.ok(!sackCurb(car, net.way(centre.id)[0]), context());
          return s;
        }
        let i = 0;
        for (; i < 2400; i++) {
          if (gap < 5) stop = true;
          if (
            stop &&
            i < reverse &&
            Math.abs(a.car.v) < 0.005 &&
            Math.abs(b.car.v) < 0.005 &&
            ++held === 180
          ) {
            assert.ok(shift(a.car, -1, 1, true));
            reverse = i;
            atStop = a.s;
            angleAtStop = a.car.yaw;
          }
          a.s = step(
            a,
            !stop ? 1.65 : i >= reverse + 30 && back < 5.7 ? 1.23 : 0,
          );
          b.s = step(b, !stop ? 1.65 : 0);
          gap = Math.min(
            gap,
            hullDistance(
              bodyCenter(a.car, a.spec),
              a.spec,
              bodyCenter(b.car, b.spec),
              b.spec,
            ),
          );
          if (i >= reverse) {
            back = dir * (atStop - a.s);
            turn = Math.max(turn, Math.abs(angle(a.car.yaw - angleAtStop)));
            assert.ok(Math.abs(b.car.v) < 0.01, context());
            if (back >= 5.7 && Math.abs(a.car.v) < 0.005) break;
          }
        }
        results.push(JSON.parse(context()));
        assert.ok(
          i < 2400 &&
            held === 180 &&
            back > 5.7 &&
            back < 6.2 &&
            load > 0 &&
            gap > 3.7 &&
            Number.isFinite(parked) &&
            parked > 1.3 &&
            turn > 0.4 &&
            peak < 0.09 &&
            yaw < 0.06,
          context(),
        );
      }
  }
  t.diagnostic(JSON.stringify(results));
  assert.equal(results.length, 8);
});
