import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 750));
  });
  const url = process.argv[2] || "http://127.0.0.1:5173/";
  // Use the development modules unchanged, with the three fields the instruments read.
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const wet = process.argv.includes("--rain");
  const setup = await page.evaluateHandle(async (wet) => {
    const { load } = await import("/core/network.ts");
    const { vehicle } = await import("/core/vehicle.ts");
    const { View } = await import("/apps/web/view.ts");
    const { settings } = await import("/apps/web/state.ts");
    const net = await load();
    await net.loadSurface();
    await net.loadShelter();
    const edge = 20021;
    const c = vehicle(0, net.point(edge, 0.23, true));
    await net.prepareTerrain(c);
    const view = new View(
      net,
      {
        ...settings,
        solarDate: "2026-12-21",
        hour: 16,
        minute: 30,
        quality: 2,
        wind: 4,
        weather: wet ? 2 : 0,
        solarRate: 3,
      },
      c,
    );
    view.edge = edge;
    view.mode = 2;
    view.look = wet ? 0.03 : 0.58;
    await view.world.update(c);
    // Check actual draw calls. Compiling materials without binding the
    // two half-float targets misses the first-use cost on some drivers.
    const haloPasses = { extract: 0, blur: 0 };
    if (view.lighting?.halo) {
      const { halo, quad } = view.lighting;
      quad.onAfterRender = (
        _renderer,
        _scene,
        _camera,
        _geometry,
        material,
      ) => {
        if (material === halo.extract) haloPasses.extract++;
        if (material === halo.blur) haloPasses.blur++;
      };
    }
    return { net, view, c, edge, haloPasses };
  }, wet);
  assert.deepEqual(await page.locator("#view").boundingBox(), {
    x: 0,
    y: 0,
    width: 1280,
    height: 720,
  });
  // One renderer throughout, both sides of twilight, midnight, sunrise,
  // then replay an instant from the previous day.
  const rows = [];
  for (const time of [
    0, 30, 57, 73, 81, 87, 100, 150, 510, 905, 930, 958, 1005, 54, 55, 56, 57,
    58, 73, 0,
  ]) {
    const data = await setup.evaluate(
      async ({ view, net, c, edge, haloPasses }, time) => {
        haloPasses.extract = haloPasses.blur = 0;
        const point = net.point(
          edge,
          time >= 54 && time <= 58 ? 0.23 : 0.23 + 0.001 * Math.min(time, 135),
          true,
        );
        Object.assign(c, point);
        const others = [{ ...net.point(-edge, 0.61, true), edge: -edge, v: 5 }];
        for (let j = 0; j < 3; j++) {
          view.render(c, others, time, time >= 80 && time <= 930);
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        const s = view.solar;
        return {
          time,
          clock: s.hour * 60 + s.minute,
          date: s.date,
          altitude: +s.altitude.toFixed(2),
          night: !!view.night,
          streetPower: view.world.lamps.power.value,
          streetPeak: Math.max(
            0,
            ...view.street.street.map((p) => p.intensity),
          ),
          crest: +view.ridge.angle.toFixed(3),
          distance: Math.round(view.ridge.distance),
          visible: +view.ridge.visible.toFixed(3),
          glare: +view.glare.toFixed(4),
          layers: view.ranges?.map.version,
          light: +view.light.intensity.toFixed(3),
          env: +view.scene.environmentIntensity.toFixed(4),
          active: view.scene.children.filter(
            (c) => c.isSpotLight && c.visible && c.intensity > 0,
          ).length,
          total: view.scene.children.filter((c) => c.isSpotLight).length,
          shadows: view.light.castShadow,
          glow: view.lighting?.bloom ?? null,
          passes: { ...haloPasses },
          sky: view.sky.material.uniforms.dayLight.value,
          horizon: view.horizon.mesh.material.uniforms.day.value,
          wet: view.glass?.material.uniforms.light.value,
          blocked: view.world.blocked(c, 1.96, 4.84),
        };
      },
      time,
    );
    if (data.glow !== null) {
      const draws = data.night ? 3 : rows.length === 0 ? 1 : 0;
      assert.deepEqual(data.passes, { extract: draws, blur: draws * 2 });
    }
    delete data.passes;
    rows.push(data);
    console.log(JSON.stringify(data));
    await page.screenshot({
      path: ".cache/twilight-" + (wet ? "rain-" : "") + time + ".png",
    });
    assert.equal(data.clock, (990 + time) % 1440);
    assert.equal(data.date, time >= 450 ? "2026-12-22" : "2026-12-21");
    assert.equal(data.horizon, data.sky);
    assert.equal(data.night, data.altitude < 5);
    if (data.altitude >= 5) assert.equal(data.streetPower, 0);
    else if (data.altitude <= -3) assert.equal(data.streetPower, 1);
    else assert.ok(data.streetPower > 0 && data.streetPower < 1);
    assert.ok(data.streetPeak <= 33 * data.streetPower);
    if (data.night) assert.ok(data.streetPeak > 0);
    if (data.glow !== null) assert.equal(data.glow, data.night);
    if (wet) assert.equal(data.wet, 0.15 + 0.85 * data.sky);
    assert.equal(data.blocked, false);
  }
  assert.deepEqual(rows[0], rows.at(-1));
  assert.ok(rows.some((r) => r.streetPower > 0 && r.streetPower < 1));
  assert.deepEqual(rows[3], rows.at(-2));
  const [before, first, last, rim, after] = rows.slice(13, 18);
  assert.equal(before.visible, 1);
  assert.ok(
    first.visible > last.visible && last.visible > 0 && first.visible < 1,
  );
  // At 17:27 the upper rim can still be visible above the local ridge.
  assert.ok(rim.visible >= 0 && rim.visible < last.visible);
  assert.equal(after.visible, 0);
  assert.ok(
    before.light > first.light &&
      first.light > last.light &&
      last.light > rim.light &&
      rim.light >= after.light,
  );
  assert.ok(before.glare > 0 && after.glare === 0 && after.altitude > 7);
  assert.ok(after.distance > 180 && after.distance < 205 && after.layers >= 1);
  assert.equal(rows[7].light, 0);
  assert.equal(rows.at(-1).active, 0);
  assert.ok(
    rows[7].active >= 5 &&
      rows.every((r) => r.total === rows[0].total && r.shadows),
  );
  assert.ok(
    rows[7].env < rows[0].env * 0.2 && rows[0].light > (wet ? 0.68 : 2.9),
  );
  assert.deepEqual(issues, []);
  console.log("OK", wet ? "rain" : "clear", rows.length);
} finally {
  await browser.close();
}
