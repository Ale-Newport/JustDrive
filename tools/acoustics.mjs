import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  const result = await page.evaluate(async () => {
    const { Engine } = await import("/apps/web/sound.ts");
    const { vehicle } = await import("/core/vehicle.ts");
    const Native = window.AudioContext;
    try {
      window.AudioContext = class extends OfflineAudioContext {
        constructor() {
          super(2, 48000, 48000);
        }
      };
      async function scenario(
        index,
        rpm,
        velocity,
        gas,
        wet,
        cabin,
        passing = false,
        wind,
      ) {
        const engine = new Engine(true, index);
        const car = vehicle(index, { x: 0, z: 0, yaw: 0 });
        car.rpm = rpm;
        car.v = velocity;
        car.on = rpm > 0;
        engine.tick(
          car,
          { gas, clutch: 0, brake: 0, hand: false, steer: 0 },
          wet,
          cabin,
          passing === "doors" || passing === "bus"
            ? [
                {
                  x: 0,
                  z: -5,
                  yaw: 0,
                  bus: 0,
                  v: 0,
                  doors: passing === "doors" ? 0.5 : 0,
                },
              ]
            : passing && passing !== "sensorLeft"
              ? [{ x: 0, z: 3, yaw: 0 }]
              : [],
          passing === "sensorLeft"
            ? {
                nearest: 0.21,
                pan: -1,
                distances: [0.21, Infinity, Infinity, Infinity],
              }
            : undefined,
          wind,
        );
        const data = await engine.ctx.startRendering();
        const rms = [];
        let peak = 0;
        for (let k = 0; k < 2; k++) {
          let sum = 0;
          for (const v of data.getChannelData(k).subarray(16000)) {
            sum += v * v;
            peak = Math.max(peak, Math.abs(v));
          }
          rms.push(Math.sqrt(sum / 32000));
        }
        return { rms, peak };
      }
      return {
        leftWind: await scenario(0, 0, 0, 0, false, false, false, {
          x: 0,
          z: 16,
        }),
        rightWind: await scenario(0, 0, 0, 0, false, false, false, {
          x: 0,
          z: -16,
        }),
        tail: await scenario(0, 0, 16, 0, false, false, false, { x: 16, z: 0 }),
        against: await scenario(0, 0, 16, 0, false, false, false, {
          x: -16,
          z: 0,
        }),
        stopped: await scenario(0, 0, 0, 0, false, false),
        idle: await scenario(0, 850, 0, 0, false, false),
        load: await scenario(0, 3700, 18, 1, false, false),
        ev: await scenario(8, 3700, 18, 1, false, false),
        rain: await scenario(0, 3700, 18, 1, true, false),
        cabin: await scenario(0, 3700, 18, 1, true, true),
        bus: await scenario(0, 0, 0, 0, false, false, "bus"),
        doors: await scenario(0, 0, 0, 0, false, false, "doors"),
        sensorLeft: await scenario(0, 0, 0, 0, false, false, "sensorLeft"),
        right: await scenario(0, 0, 0, 0, false, false, true),
      };
    } finally {
      window.AudioContext = Native;
    }
  });
  console.log(result);
  for (const sample of Object.values(result))
    assert.ok(Number.isFinite(sample.peak) && sample.peak < 1);
  assert.ok(result.leftWind.rms[0] > 2 * result.leftWind.rms[1]);
  assert.ok(result.rightWind.rms[1] > 2 * result.rightWind.rms[0]);
  assert.ok(result.against.rms[0] > result.tail.rms[0]);
  assert.equal(result.stopped.peak, 0);
  assert.ok(result.load.rms[0] > result.idle.rms[0] && result.idle.rms[0] > 0);
  assert.ok(result.rain.rms[0] > result.load.rms[0]);
  assert.ok(result.cabin.rms[0] < result.rain.rms[0]);
  assert.ok(result.ev.rms[0] > 0 && result.ev.rms[0] !== result.load.rms[0]);
  assert.ok(
    result.doors.rms[0] > result.bus.rms[0] &&
      result.bus.rms[0] > result.bus.rms[1],
  );
  assert.ok(result.sensorLeft.rms[0] > result.sensorLeft.rms[1]);
  assert.ok(result.right.rms[0] < result.right.rms[1]);
} finally {
  await browser.close();
}
