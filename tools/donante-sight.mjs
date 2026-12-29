// Start Vite, then node tools/donante-sight.mjs [--night] [--low].
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:5173/";
const night = process.argv.includes("--night");
const panes = process.argv.includes("--panes");
const quality = process.argv.includes("--low")
  ? 0
  : process.argv.includes("--medium")
    ? 1
    : 2;
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const issues = [];
  for (const index of panes ? [0] : [0, 6, 10]) {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 808 },
    });
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text().slice(0, 200));
    });
    await page.route(url, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
      }),
    );
    await page.goto(url);
    const capture = await page.evaluateHandle(
      async ({ index, quality, night, panes }) => {
        const { load } = await import("/core/network.ts");
        const { pilarAccess } = await import("/core/pilar-lanes.ts");
        const { pilarCars, pilarPoint, donanteStop } =
          await import("/core/pilar.ts");
        const { at, frame } = await import("/core/light-frame.ts");
        const { busBody } = await import("/core/bus-body.ts");
        const { vehicle, cars } = await import("/core/vehicle.ts");
        const { trafficModel, hullDistance } = await import("/core/contact.ts");
        const { Bus, busPaths } = await import("/core/transit.ts");
        const { View } = await import("/apps/web/view.ts");
        const { settings } = await import("/apps/web/state.ts");
        const { crossVisibility } =
          await import("/tools/check-cross-traffic.mjs");
        const net = await load();
        await net.loadSurface();
        const lane = pilarAccess(56669, 56670).edges[0];
        const stop = pilarPoint(donanteStop.x, donanteStop.z);
        const spec = cars[0];
        // Signed longitudinal distance from the front bumper plane to the
        // mapped stop node. The line and the driver's distance are estimates.
        function centerAt(margin) {
          let lo = 0,
            hi = 1;
          for (let i = 0; i < 24; i++) {
            const mid = (hi + lo) / 2;
            const center = lane.position(mid);
            if (frame(stop, center).u > margin + spec.length / 2) lo = mid;
            else hi = mid;
          }
          const center = lane.position(lo);
          if (Math.abs(frame(stop, center).u - spec.length / 2 - margin) > 1e-5)
            throw Error("STOP fuera del tramo");
          return center;
        }
        const view = new View(
          net,
          {
            ...settings,
            quality,
            mirrorHud: 0,
            solarDate: "2026-07-12",
            hour: night ? 22 : 14,
            minute: 12,
            weather: night || panes ? 2 : 0,
            water: night || panes ? 3 : 0,
          },
          centerAt(3),
        );
        const parked = view.world.parked;
        const slot = parked.findIndex(
          (p) =>
            Math.hypot(p.x - pilarCars[26].x, p.z - pilarCars[26].z) < 0.001,
        );
        if (slot < 0) throw Error("Falta coche junto a la esquina");
        const near = (parked[slot] = { ...parked[slot], index });
        const coach = new Bus(busPaths(net)[0]).actor;
        const edge = 56607;
        view.edge = 56669;
        view.mode = 1;
        view.look = -0.92;
        view.wiping = night || panes;
        const { checkDoorRain } = await import("/tools/check-door-rain.mjs");
        const time = 4;
        return async ({ margin, bus, seatBack, t, look }) => {
          view.look = look ?? -0.92;
          const target = {
            ...net.point(edge, t, true),
            edge,
            t,
            slot: 0,
            v: 0,
            indicator: 0,
            braking: false,
          };
          const center = centerAt(margin);
          const car = vehicle(
            0,
            at((spec.staticFront - 0.5) * spec.base, 0, center),
          );
          const size = bus ? busBody : cars[trafficModel(0)];
          const a = bus ? { ...coach, ...target, bus: -1 } : target;
          view.s.seatBack = seatBack;
          await view.world.update(car);
          const gap = Math.min(
            hullDistance(center, spec, a, size),
            ...parked.map((p) => hullDistance(p, cars[p.index], a, size)),
            ...parked
              .filter((p) => p !== near)
              .map((p) => hullDistance(p, cars[p.index], near, cars[index])),
            ...parked.map((p) => hullDistance(p, cars[p.index], center, spec)),
          );
          if (
            view.world.blocked(near, cars[index].width, cars[index].length) ||
            view.world.blocked(a, size.width, size.length)
          )
            throw Error("Intersección con edificio");
          for (let i = 3; i > 0; i--)
            view.render(car, [a], time - i / 60, night);
          const result = [];
          let origin, initial;
          for (const peek of [false, true]) {
            for (let i = 0; i < 60; i++) view.reach.update(peek, 1 / 60, true);
            view.render(car, [a], time, night);
            const actor = bus ? view.buses.get(-1).model : view.actors[0];
            if (panes) {
              result.push({
                quality,
                night,
                peek,
                look,
                ...checkDoorRain(view),
              });
              view.render(car, [a], time, night);
              await window.saveScene({
                image: view.renderer.domElement.toDataURL("image/jpeg", 0.96),
                peek,
                bus,
                margin,
                t: "glass-" + quality + "-" + look,
              });
              continue;
            }
            const sight = crossVisibility(view, actor);
            origin ??= view.cabin.matrixWorld.clone();
            initial ??= view.cam.position.clone();
            const drift = Math.max(
              ...origin.elements.map((n, i) =>
                Math.abs(view.cabin.matrixWorld.elements[i] - n),
              ),
            );
            const shift = initial.distanceTo(view.cam.position);
            view.cabin.visible = false;
            const open = crossVisibility(view, actor);
            view.cabin.visible = true;
            view.render(car, [a], time, night);
            result.push({
              quality,
              t,
              night,
              index,
              margin,
              bus,
              seatBack,
              peek,
              gap,
              drift,
              shift,
              ...sight,
              open: open.ratio,
            });
            if (
              (margin === 0.15 || margin === 3) &&
              seatBack === 0 &&
              quality === 2
            ) {
              const image = view.renderer.domElement.toDataURL(
                "image/jpeg",
                0.96,
              );
              await window.saveScene({ image, peek, bus, margin, t });
            }
          }
          return result;
        };
      },
      { index, night, quality, panes },
    );
    await page.exposeFunction(
      "saveScene",
      ({ image, peek, bus, margin, t }) => {
        writeFileSync(
          ".cache/sight-" +
            [Number(night), index, margin, Number(bus), Number(peek), t].join(
              "-",
            ) +
            ".jpg",
          Buffer.from(image.split(",")[1], "base64"),
        );
      },
    );
    if (panes) {
      for (const look of [-0.92, 0.92, -1.45, 1.45]) {
        const rows = await capture.evaluate((fn, args) => fn(args), {
          margin: 0.15,
          bus: false,
          t: 0.35,
          seatBack: 0,
          look,
        });
        for (const r of rows) {
          console.log(JSON.stringify(r));
          assert.ok(r.inside > 8000 && r.drops > 150 && r.mean > 0.04);
          assert.ok(r.outside < r.drops * 0.025 + 3);
        }
      }
      await page.close();
      continue;
    }
    for (const bus of [false, true])
      for (const t of index === 0 ? [0.35, 0.72, 0.84] : [0.35])
        for (const margin of [3, 2, 1.3, 0.8, 0.4, 0.15])
          for (const seatBack of margin === 0.15 ? [0, -12, 18] : [0]) {
            const rows = await capture.evaluate((fn, args) => fn(args), {
              bus,
              margin,
              t,
              seatBack,
            });
            if (t === 0.35 && margin === 0.15 && !bus) {
              assert.ok(rows[1].ratio > rows[0].ratio + 0.008);
              assert.ok(rows[0].ratio > (index === 0 ? 0.35 : 0.18));
            }
            // The change in occlusion should reverse as the target moves
            // from one edge of the A pillar to the other.
            if (!bus && t === 0.72 && margin === 0.8) {
              assert.ok(rows.every((r) => r.open > 0.98));
              assert.ok(rows[0].ratio > rows[1].ratio + 0.1);
            }
            if (!bus && t === 0.84 && margin === 3)
              assert.ok(rows[1].ratio > rows[0].ratio + 0.1);
            if (t === 0.35 && index === 10 && !bus && margin === 3)
              assert.ok(rows.every((r) => r.ratio < 0.005));
            for (const r of rows) {
              console.log(JSON.stringify(r));
              assert.ok(r.gap > 0 && r.drift < 1e-6);
              assert.ok(r.ratio <= r.open + 0.001);
              assert.ok(
                r.peek ? r.shift > 0.1 && r.shift < 0.21 : r.shift === 0,
              );
            }
          }
    await page.close();
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
