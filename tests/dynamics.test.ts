import { test } from "node:test";
import assert from "node:assert/strict";
import { cars, vehicle, advance, shift, type Input } from "../core/vehicle.ts";
import { readControl, hShift, type Binding } from "../core/hardware.ts";
const p = { x: 0, z: 0, yaw: 0 },
  idle: Input = { gas: 0, brake: 0, clutch: 0, steer: 0, hand: false };
test("Las doce configuraciones arrancan, giran y frenan con fuerzas físicamente limitadas", () => {
  const results = new Set<number>();
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, p);
    c.gear = 1;
    let abs = false;
    for (let n = 0; n < 1500; n++) {
      const gas = +(n < 600),
        steer = n >= 600 && n < 750 ? 0.29 : 0,
        brake = +(n >= 750);
      advance(c, { ...idle, gas, steer, brake }, 0, true, true);
      abs ||= c.abs;
      const weight = c.tyres.reduce((a, t) => a + t.load, 0);
      assert.ok(Math.abs(weight - s.mass * 9.81) < 1e-6);
      for (const wheel of c.tyres) {
        assert.ok(wheel.load > 0 && Number.isFinite(wheel.omega));
        assert.ok(
          Math.hypot(wheel.force, wheel.lateral) <= 0.61 * wheel.load + 1e-5,
        );
        assert.ok(Math.abs(wheel.compression) < 0.12);
      }
      if (n === 599) {
        assert.ok(c.v > 8);
        results.add(Math.round(c.v * 360));
      }
      if (n === 724) {
        const [fl, fr, rl, rr] = c.tyres;
        assert.ok(
          fl.load > fr.load && rl.load > rr.load && fr.steer > fl.steer,
        );
        assert.ok(fl.omega > fr.omega && c.roll > 0);
      }
    }
    assert.ok(abs);
    assert.equal(c.v, 0);
    assert.ok(c.energy <= s.tank && c.energy > 0);
  }
  assert.equal(results.size, 12);
});
test("Salida manual en rampa y sujeción por freno", () => {
  const c = vehicle(1, p);
  shift(c, 1, 1);
  for (let i = 0; i < 600; i++) {
    const clutch = Math.max(0, 1 - Math.max(0, i - 75) / 190);
    advance(
      c,
      { ...idle, clutch, gas: i > 60 ? 0.76 : 0, hand: i < 148 },
      0.075,
    );
    if (i < 148) assert.equal(c.dist, 0);
  }
  assert.ok(c.on && c.x > 8 && c.v > 3);
});
test("Regeneración limitada y freno de estacionamiento", () => {
  const c = vehicle(8, p);
  c.energy -= 5;
  c.v = 16;
  const e = c.energy;
  for (let i = 0; i < 90; i++) advance(c, idle, 0);
  assert.ok(c.energy > e && c.energy < e + 0.1 && c.v < 16);
  c.park = true;
  advance(c, { ...idle, gas: 1 }, 0.2);
  assert.equal(c.v, 0);
  assert.ok(c.tyres.every((w) => w.omega === 0));
});
test("Calibración invertida, desconexión y palanca independiente", () => {
  const b: Binding = {
    device: "pedal",
    axis: true,
    input: 0,
    rest: 1,
    end: -1,
    dead: 0.05,
    curve: 1,
  };
  const devices = [
    { id: "pedal", axes: [-1], buttons: [] },
    {
      id: "palanca",
      axes: [],
      buttons: [{ value: 1, pressed: true, touched: true }],
    },
  ];
  assert.equal(readControl(b, devices), 1);
  devices[0].axes[0] = 0.97;
  assert.equal(readControl(b, devices), 0);
  assert.equal(readControl(b, []), 0);
  const gear = { ...b, device: "palanca", axis: false, rest: 0, end: 1 };
  assert.equal(hShift({ gear3: gear }, devices), 3);
  assert.equal(hShift({ gear3: gear, gear2: gear }, devices), 0);
  assert.equal(hShift({ reverse: gear }, devices), -1);
  assert.equal(hShift({ gear3: gear }, []), undefined);
});
