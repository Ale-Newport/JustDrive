import test from "node:test";
import assert from "node:assert/strict";
import {
  shift,
  vehicle,
  advance,
  cars,
  type Vehicle,
} from "../core/vehicle.ts";
import { type RoadPlane } from "../core/network.ts";
import { relativeAir } from "../core/wind.ts";

const lever = { hand: true, steer: 0, gas: 0, brake: 0, clutch: 1 };
function neutral(i = 0) {
  const c = vehicle(i, { x: 0, z: 0, yaw: 0 });
  assert.ok(shift(c, 0, 1));
  return c;
}
function slope(grade: number, count = 0, bank = 0): RoadPlane {
  return {
    grade,
    bank,
    twist: 0,
    patches: [0, 1, 2, 3].map((j) => ({
      material: j >= 4 - count ? "paint" : "asphalt",
      height: 0,
    })),
  };
}
function checkBalance(c: Vehicle, p: RoadPlane, wind = { x: 0, z: 0 }) {
  const s = cars[c.index],
    normal = 9.81 / Math.hypot(1, p.grade, p.bank);
  const a = relativeAir(c, wind),
    pressure = 0.61 * Math.hypot(a.along, a.across);
  const right = 0.61 * pressure * s.length * s.height * a.across;
  let fx = pressure * s.drag * a.along - s.mass * normal * p.grade,
    fy = right - s.mass * normal * p.bank,
    yaw = right * 0.074 * s.length;
  for (const [j, t] of c.tyres.entries()) {
    const patch = p.patches?.[j];
    const F =
      Math.cos(t.steer) * t.force -
      Math.sin(t.steer) * t.lateral -
      t.load * (patch?.grade ?? 0);
    const Y =
      Math.sin(t.steer) * t.force +
      Math.cos(t.steer) * t.lateral -
      t.load * (patch?.bank ?? 0);
    fx += F;
    fy += Y;
    yaw +=
      s.base * ((j < 2 ? 1 : 0) - s.staticFront) * Y -
      (j % 2 ? 0.5 : -0.5) * s.track * F;
    assert.ok(Math.hypot(t.force, t.lateral) <= t.load * t.grip + 1e-6);
    assert.equal(t.brakePower, 0);
    assert.equal(t.omega, 0);
  }
  assert.ok(Math.hypot(fx, fy) < 0.00001);
  assert.ok(Math.abs(yaw) < 0.004);
  assert.equal(c.dist, 0);
}
test("en punto muerto solo el eje trasero retiene la cuesta sin pedal", () => {
  for (const index of cars.keys())
    for (const grade of [-0.105, 0.105]) {
      const c = neutral(index),
        p = slope(grade);
      for (let n = 0; n < 240; n++) advance(c, lever, p, true);
      checkBalance(c, p);
      for (const w of c.tyres.slice(0, 2)) assert.ok(Math.abs(w.force) < 1e-8);
      for (const w of c.tyres.slice(2)) assert.ok(w.force * grade > 0);
      for (let n = 0; n < 120; n++)
        advance(c, { ...lever, hand: false }, p, true);
      assert.ok(c.v * grade < -0.05);
    }
});
test("la transferencia de carga, la pintura mojada y la presión del pedal cambian la retención", () => {
  for (const [grade, paint, wet, brake, held] of [
    [-0.19, 2, false, 0, true],
    [-0.19, 2, true, 0, false],
    [0.19, 2, true, 0, true],
    [-0.19, 0, true, 0, true],
    [-0.19, 2, true, 1, true],
    [-0.255, 0, true, 0, false],
  ] as const) {
    const c = neutral(),
      p = slope(grade, paint);
    for (let n = 0; n < 360; n++) advance(c, { ...lever, brake }, p, wet);
    if (held) checkBalance(c, p);
    else {
      assert.ok(c.x > 2 && c.v > 1);
      assert.ok(c.tyres[0].omega > 2);
      assert.equal(c.tyres[2].omega, 0);
    }
    if (brake) {
      assert.ok(c.tyres[0].force < -100);
      for (let n = 0; n < 360; n++) advance(c, lever, p, wet);
      assert.ok(c.x > 1);
      for (let n = 0; n < 240; n++) advance(c, { ...lever, brake: 1 }, p, wet);
      assert.equal(c.v, 0);
    }
  }
});
test("peso, viento y momento se equilibran con una rueda sobre pintura, volante girado y rampas locales", () => {
  const wind = { x: 8, z: -12 };
  for (const i of cars.keys())
    for (const steer of [-0.8, 0, 0.7]) {
      const c = neutral(i),
        p = slope(-0.08, 1, 0.05);
      p.twist = 0.006;
      p.patches![1].bank = 0.026;
      p.patches![3].grade = -0.014;
      for (let n = 0; n < 120; n++)
        advance(
          c,
          { ...lever, steer, direct: true },
          p,
          true,
          false,
          false,
          wind,
        );
      checkBalance(c, p, wind);
      assert.ok(Math.abs(c.tyres[2].force) > Math.abs(c.tyres[3].force));
      assert.ok(Math.abs(c.tyres[0].force) < 1e-8);
    }
});
test("el peralte consume la reserva de adherencia del eje retenido", () => {
  for (const bank of [0, 0.25]) {
    const c = neutral(),
      p = slope(-0.15, 2, bank);
    for (let n = 0; n < 180; n++) advance(c, lever, p, true);
    if (bank) assert.ok(c.x > 0.04);
    else checkBalance(c, p);
  }
});
test("el inicio del deslizamiento no alterna entre bloqueo y movimiento en cada paso", () => {
  const c = neutral(6),
    p = slope(-0.19, 2);
  for (let j = 0; j < 360; j++) {
    advance(c, lever, p, true);
    assert.ok(c.v > 0);
  }
  assert.ok(c.x > 0.5);
});

test("El pedal equilibra los cuatro apoyos con carga desigual, dirección, peralte y viento", () => {
  const wind = { x: -9, z: 14 };
  for (const index of cars.keys())
    for (const grade of [-0.14, 0.14]) {
      const c = neutral(index),
        p = slope(grade, 1, -0.04);
      p.patches![1].bank = 0.019;
      p.patches![3].grade = -0.026;
      c.pressure = 1;
      for (let n = 0; n < 120; n++)
        advance(
          c,
          { ...lever, hand: false, brake: 1, steer: 0.64, direct: true },
          p,
          true,
          false,
          false,
          wind,
        );
      checkBalance(c, p, wind);
      for (const t of c.tyres) assert.ok(Math.abs(t.force) > 1);
    }
});

test("Al perder eficacia térmica el pedal deja de sostener la pendiente y recupera la parada con más presión", () => {
  for (const index of cars.keys())
    for (const direction of [-1, 1]) {
      const p = slope(0.155 * direction),
        pedal = { ...lever, hand: false, brake: 1.9 / cars[index].brake };
      for (const hot of [false, true]) {
        const c = neutral(index);
        c.pressure = pedal.brake;
        if (hot) for (const w of c.tyres) w.brakeTemp = 620;
        for (let n = 0; n < 240; n++) advance(c, pedal, p);
        if (!hot) checkBalance(c, p);
        else {
          assert.ok(-direction * c.v > 0.25, String(index) + " " + c.v);
          assert.ok(-direction * c.x > 0.25);
          for (let n = 0; n < 240; n++) advance(c, { ...pedal, brake: 1 }, p);
          assert.equal(c.v, 0);
          const x = c.x;
          for (let n = 0; n < 90; n++) advance(c, { ...pedal, brake: 1 }, p);
          assert.equal(c.x, x);
        }
      }
    }
});

test("en un derrape con el freno de mano la fuerza de cada rueda bloqueada se opone al deslizamiento local", () => {
  for (const [i, s] of cars.entries())
    for (const direction of [-1, 1])
      for (const side of [-1, 1])
        for (const wet of [false, true]) {
          const c = neutral(i);
          const v = (c.v = 8 * direction);
          const across = (c.side = 4 * side);
          const spin = (c.spin = side * 0.38);
          c.dist = 25;
          for (const t of c.tyres.slice(0, 2)) t.omega = v / s.wheel;
          // Prior force from a turn in the opposite direction must not
          // push a locked wheel into the skid.
          for (const t of c.tyres.slice(2)) t.lateral = side * 1400;
          advance(c, lever, slope(0), wet);
          for (const j of [2, 3]) {
            const t = c.tyres[j];
            const vx = v - spin * (j === 2 ? -0.5 : 0.5) * s.track;
            const vy = across - spin * s.base * s.staticFront;
            assert.equal(Math.abs(t.omega), 0);
            assert.ok(t.load > 0 && t.force * vx + t.lateral * vy < 0);
            assert.ok(Math.abs(t.force * vy - t.lateral * vx) < 1e-6);
            assert.ok(
              Math.abs(Math.hypot(t.force, t.lateral) - 0.8 * t.grip * t.load) <
                1e-6,
            );
            assert.equal(t.brakePower, 0);
          }
        }
});

test("el cable frena con par finito, bloquea y deja volver a girar las dos ruedas traseras", () => {
  for (const [i, s] of cars.entries())
    for (const direction of [1, -1])
      for (const wet of [false, true]) {
        const c = neutral(i);
        c.v = direction * 14;
        c.dist = 5;
        for (const t of c.tyres) t.omega = c.v / s.wheel;
        let n = 0;
        for (; n < 90; n++) {
          advance(c, lever, slope(0), wet);
          for (const [j, t] of c.tyres.entries()) {
            assert.ok(Math.hypot(t.force, t.lateral) <= t.grip * t.load + 1e-6);
            if (j < 2) {
              assert.equal(t.appliedBrake, 0);
              continue;
            }
            assert.ok(
              direction * t.omega >= 0 && t.appliedBrake <= s.mass * 3 + 1e-6,
            );
            if (n === 0)
              assert.ok(
                direction * t.omega > 0 &&
                  Math.abs(t.omega) * s.wheel < 14 &&
                  t.brakePower > 0,
              );
          }
          if (c.tyres[2].omega === 0 && c.tyres[3].omega === 0) break;
        }
        // In reverse, dry tarmac and load transfer can keep a rear
        // wheel turning against the cable. Add the hydraulic brake.
        const combined = { ...lever, brake: 0.65 };
        const both = n === 90;
        if (both) {
          assert.ok(!wet && direction < 0);
          for (const t of c.tyres.slice(2))
            assert.ok(t.brakePower > 0 && t.omega < 0);
          for (; n < 135; n++) {
            advance(c, combined, slope(0), wet);
            if (!c.tyres[2].omega && !c.tyres[3].omega) break;
          }
        }
        assert.ok(n > 1 && n < 135, s.name + " " + n);
        advance(c, both ? combined : lever, slope(0), wet);
        for (const t of c.tyres.slice(2)) {
          assert.equal(t.omega + 0, 0);
          assert.equal(t.brakePower, 0);
        }
        for (let k = 0; k < 12; k++)
          advance(c, { ...lever, hand: false }, slope(0), wet);
        for (const t of c.tyres.slice(2))
          assert.ok(
            t.omega * direction > 0 && (!both || t.appliedBrake < s.mass),
          );
      }
});

test("sin apoyo, el trabajo del freno de mano coincide con la pérdida de energía de rotación", () => {
  for (const [i, s] of cars.entries())
    for (const direction of [-1, 1]) {
      const c = neutral(i);
      c.v = 14 * direction;
      c.dist = 5;
      for (const t of c.tyres) t.omega = c.v / s.wheel;
      const t = c.tyres[2];
      t.sprung = t.hub = 0.052;
      const rim = t.omega * s.wheel;
      advance(c, lever, 0);
      assert.ok(!t.load && !t.force && !t.lateral);
      const end = t.omega * s.wheel;
      const work = 0.5 * (15 + s.mass * 0.0019) * (rim ** 2 - end ** 2);
      assert.ok(work > 0 && Math.abs(t.brakePower / 120 - work) < 1e-7);
      assert.ok(Math.abs(t.angle * s.wheel - (rim + end) / 240) < 1e-7);
    }
});

test("una rueda en vuelo se detiene a mitad del paso y no gira ni disipa durante la retención", () => {
  for (const [i, s] of cars.entries())
    for (const direction of [-1, 1])
      for (const fraction of [0.07, 0.5, 0.93]) {
        const c = neutral(i);
        c.v = 7 * direction;
        c.dist = 5;
        const t = c.tyres[2];
        t.sprung = t.hub = 0.065;
        const mass = 15 + s.mass * 0.0019;
        const force = s.mass * 3;
        const seconds = fraction / 120;
        const rim = (direction * seconds * force) / mass;
        t.omega = rim / s.wheel;
        advance(c, lever, 0);
        assert.ok(!t.load && !t.force && !t.omega);
        const angle = (0.5 * rim * seconds) / s.wheel;
        assert.ok(Math.abs(t.angle - angle) < 1e-10);
        assert.ok(Math.abs(t.appliedBrake - force * fraction) < 1e-7);
        assert.ok(Math.abs(t.brakePower / 120 - 0.5 * mass * rim ** 2) < 1e-7);
        advance(c, lever, 0);
        assert.ok(!t.load && !t.omega && !t.brakePower);
        assert.ok(Math.abs(t.angle - angle) < 1e-10);
      }
});
