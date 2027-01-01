import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { beginPressure, hostUsage } from "./thermal-observer.mjs";

test("Cadencia · anota los cambios de estado térmico y quita solo sus propios observadores", () => {
  let state = "nominal",
    battery = false;
  const power = Object.assign(new EventEmitter(), {
    getCurrentThermalState: () => state,
    isOnBatteryPower: () => battery,
  });
  let unrelated = 0;
  power.on("speed-limit-change", () => unrelated++);
  const finish = beginPressure({ powerMonitor: power });
  state = "fair";
  power.emit("thermal-state-change", { state });
  power.emit("speed-limit-change", { limit: 87 });
  battery = true;
  power.emit("on-battery");
  const sample = finish();
  power.emit("on-ac");
  power.emit("speed-limit-change", { limit: 100 });
  assert.equal(unrelated, 2);
  assert.deepEqual(power.eventNames(), ["speed-limit-change"]);
  assert.deepEqual(sample.start, { state: "nominal", battery: false });
  assert.deepEqual(sample.end, { state: "fair", battery: true });
  assert.deepEqual(
    sample.events.map(({ ms, ...event }) => event),
    [{ state: "fair" }, { limit: 87 }, { battery: true }],
  );
  assert.ok(sample.events.every((e) => e.ms >= 0 && e.ms <= sample.ms));
});

test("Cadencia · la carga total pondera los tiempos de cada núcleo y descarta contadores discontinuos", () => {
  const core = (user, idle, sys = 0, irq = 0, nice = 0) => ({
    times: { user, idle, sys, irq, nice },
  });
  const a = [core(101, 301), core(33, 112)];
  const b = [core(129, 367, 4, 1, 1), core(53, 142)];
  assert.equal(hostUsage(a, b), 36);
  assert.equal(hostUsage(a, a), null);
  assert.equal(hostUsage(b, a), null);
  assert.equal(hostUsage(a, b.slice(0, 1)), null);
  assert.equal(hostUsage([], []), null);
  assert.equal(hostUsage([core(0, 0)], [core(0, 80)]), 0);
  assert.equal(hostUsage([core(20, 0)], [core(100, 0)]), 100);
});
