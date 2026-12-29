// Start Vite, then node tools/wheel-wake.mjs [--night] [--medium].
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const night = process.argv.includes("--night");
const quality = process.argv.includes("--medium") ? 1 : 2;
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  for (const [name, edge] of [
    ["hoya", 20018],
    ["felo", 19417],
  ]) {
    const issues = [];
    const page = await browser.newPage({
      viewport:
        quality === 1
          ? { width: 1280, height: 720 }
          : { width: 1920, height: 1080 },
    });
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text().slice(-800));
    });
    const url = "http://127.0.0.1:5173/";
    await page.route(url, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
      }),
    );
    await page.goto(url);
    const { jpeg, ...sample } = await page.evaluate(
      async ({ quality, night, edge }) => {
        const { load } = await import("/core/network.ts");
        const { vehicle, cars } = await import("/core/vehicle.ts");
        const { WheelWake } = await import("/core/wheel-wake.ts");
        const { at } = await import("/core/light-frame.ts");
        const { View } = await import("/apps/web/view.ts");
        const { settings } = await import("/apps/web/state.ts");
        const net = await load();
        await net.loadSurface();
        const p = net.point(edge, edge === 20018 ? 0.19 : 0.65, true),
          car = vehicle(0, p);
        const view = new View(
          net,
          {
            ...settings,
            quality,
            car: 0,
            seat: 6,
            weather: 2,
            water: 3,
            solarDate: "2026-07-12",
            hour: night ? 22 : 14,
            minute: 12,
            mirrorHud: 0,
          },
          car,
        );
        const { world, cam, scene, renderer, root } = view;
        view.mode = 1;
        view.wiping = true;
        view.edge = edge;
        await world.update(car);
        const wet = world.reflection;
        const wake = new WheelWake();
        const plane = net.contactPlane(car, edge, cars[0]);
        let leader;
        for (let i = 0; i <= 36; i++) {
          leader = { ...at(i / 3, 0, p), v: 10, edge, slot: 0, braking: false };
          wake.step(net, car, edge, plane, 10 + i / 30, [leader]);
          // A virtual second deck in the same footprint, four metres up.
          for (const side of [-1, 1]) {
            const mark = at(i / 3, side * 0.77, p);
            wake.stamp(
              800 + side,
              mark.x,
              mark.z,
              net.roadHeight(mark, edge) + 4,
              0.23,
              10,
              0.5,
              1,
            );
          }
        }
        wet.wake = wake;
        view.render(car, [leader], 11.2, true, { x: 0, z: 0 });
        const canvas = renderer.domElement;
        const jpeg = canvas.toDataURL("image/jpeg", 0.94);
        // Keep view, lights, reflection and vehicle positions frozen. Only
        // change the deposited film, leaving the glass out of the comparison.
        view.glass.visible =
          view.rain.visible =
          view.spray.mesh.visible =
            false;
        const w = canvas.width,
          h = canvas.height;
        const ctx = new OffscreenCanvas(w, h).getContext("2d", {
          willReadFrequently: true,
        });
        const read = () => {
          renderer.render(scene, cam);
          ctx.drawImage(canvas, 0, 0);
          return ctx.getImageData(0, 0, w, h).data;
        };
        wet.aggregate.update(undefined, root.position);
        renderer.shadowMap.autoUpdate = false;
        read();
        const baseline = read();
        function delta() {
          wet.aggregate.update(wake, root.position);
          const data = read();
          let pixels = 0,
            dark = 0,
            total = 0;
          for (let j = 1; j < data.length; j += 4) {
            const d = baseline[j] - data[j];
            // Ignore +/- two levels of 8-bit rounding when regenerating mipmaps.
            if (Math.abs(d) < 3) continue;
            pixels++;
            if (d > 0) dark += d;
            total += Math.abs(d);
          }
          return { pixels, dark, total };
        }
        const fresh = delta();
        // Translate the encoded surface only. A second road four metres
        // above these tracks should not display them.
        wet.aggregate.origin.value.z += 4;
        const deck = delta();
        wet.aggregate.origin.value.z -= 8;
        const upper = delta();
        wet.aggregate.origin.value.z += 4;
        const layers = wet.aggregate.origin.value.w;
        const age = (seconds) => {
          const end = wake.time + seconds;
          while (wake.time < end - 1e-6)
            wake.begin(wake.time + 0.25, p.x, p.z, wake.height);
          return delta();
        };
        const after2 = age(2),
          after6 = age(4),
          after9 = age(3);
        return {
          jpeg,
          w,
          h,
          fresh,
          deck,
          upper,
          layers,
          after2,
          after6,
          after9,
        };
      },
      { quality, night, edge },
    );
    await page.close();
    writeFileSync(
      `.cache/wake-${name}-${quality}-${night ? "night" : "day"}.jpg`,
      Buffer.from(jpeg.split(",")[1], "base64"),
    );
    console.log(JSON.stringify({ name, night, ...sample }));
    assert.deepEqual(issues, []);
    const { fresh, deck, after2, after6, after9 } = sample;
    assert.ok(fresh.pixels > 200 && fresh.dark > fresh.total * 0.5);
    assert.equal(deck.total, 0);
    assert.equal(sample.layers, 2);
    assert.ok(sample.upper.pixels > 100 && sample.upper.total < fresh.total);
    assert.ok(after2.total < fresh.total * 0.6 && after2.total > 0);
    assert.ok(after6.total < after2.total * 0.4);
    assert.equal(after9.total, 0);
  }
} finally {
  await browser.close();
}
