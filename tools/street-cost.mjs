// Count actual draw calls and triangles submitted to WebGL for a fixed pose.
// Use the same sequence of cameras for every run. No GPU timing via readback.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { startName } from "./venue-input.mjs";
const url = "http://127.0.0.1:5173/";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: process.argv.includes("--reflection-pressure")
      ? { width: 1920, height: 1080 }
      : { width: 1360, height: 808 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  // Disable just the spatial split in the control. Keep the same Vite
  // modules for the rest of the scene, including wind, time and actors.
  const control = process.argv.includes("--whole-canopy");
  let replaced = false;
  if (control)
    await page.route(/\/apps\/web\/canopy-batches\.ts(?:\?.*)?$/, (route) => {
      replaced = true;
      return route.fulfill({
        contentType: "application/javascript",
        body: "export function canopyBatches() { return undefined }",
      });
    });
  await page.goto(url);
  const opts = {
    name:
      startName ??
      (process.argv.includes("--mall")
        ? "Centro Comercial Siete Palmas"
        : process.argv.includes("--tunnel")
          ? "GC-23 · Paso inferior de Escaleritas"
          : "Hoya del Enamorado · Frente al IES Los Tarahales"),
    night: process.argv.includes("--night"),
    rain: process.argv.includes("--rain"),
    low: process.argv.includes("--low"),
    canopyGPU: process.argv.includes("--canopy-gpu"),
    wetGPU: process.argv.includes("--wet-gpu"),
    blocksGPU:
      process.argv.includes("--street-tree") ||
      process.argv.includes("--tree-gpu") ||
      process.argv.includes("--blocks-gpu") ||
      process.argv.includes("--coverage-gpu"),
    coverageGPU: process.argv.includes("--coverage-gpu"),
    tree: process.argv.includes("--tree-gpu")
      ? "measure"
      : process.argv.includes("--street-tree")
        ? "pixels"
        : undefined,
    pairs:
      process.argv.includes("--walk-pairs") || process.argv.includes("--hurry"),
    hurry: process.argv.includes("--hurry"),
    lot: process.argv.includes("--north-lot"),
    pressure: process.argv.includes("--reflection-pressure"),
    checkMall:
      process.argv.includes("--shop-steps") ||
      process.argv.includes("--gallery"),
    gallery: process.argv.includes("--gallery"),
    pavers: process.argv.includes("--pavers"),
    beam: process.argv.includes("--beam-edge"),
    full: process.argv.includes("--full-projector"),
  };
  const data = await page.evaluate(
    async ({
      name,
      night,
      rain,
      low,
      canopyGPU,
      wetGPU,
      blocksGPU,
      coverageGPU,
      tree,
      pavers,
      beam,
      full,
      pairs,
      hurry,
      lot,
      pressure,
      checkMall,
      gallery,
    }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle, cars, advance } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { approach, venues } = await import("/core/venues.ts");
      const { Traffic } = await import("/core/traffic.ts");
      const net = await load();
      await net.loadSurface();
      const venue = venues.find((v) => v.name.includes(name));
      const { edge, t } = approach(net, venue.name);
      const start = net.point(edge, pairs ? 1 - 15 / net.len(edge) : t, true);
      const c = vehicle(0, start);
      const view = new View(net, {
        ...settings,
        quality: low ? 0 : 2,
        weather: rain ? 2 : 0,
        water: rain ? 3 : 0,
        solarDate: "2026-07-12",
        hour: night ? 22 : 14,
        minute: 38,
        seed: 42,
      });
      view.mode = 1;
      view.edge = edge;
      if (pairs || gallery) {
        view.world.districtHour = 17 + 40 / 60;
        view.world.crowdLevel = 3;
      }
      await view.world.update(c);
      const optics = beam ? await import("/tools/beam-edge.mjs") : undefined;
      if (full) optics.fullProjector();
      if (pavers || beam) {
        view.mode = 2;
        view.look = 0.73;
        view.tilt = -0.17;
      }
      const study = pavers
        ? (await import("/tools/paving-cost.mjs")).pavingStudy(view)
        : undefined;
      if (!view.rows) {
        const { loadDetail } = await import("/apps/web/row-models.ts");
        if (!(await loadDetail()))
          throw Error("Faltan los índices del aparcamiento");
      }
      advance(
        c,
        { gas: 0, brake: 1, hand: false, clutch: 1, steer: 0 },
        net.contactPlane(c, edge, cars[0]),
        rain,
      );
      const tr = new Traffic(net, 3, 42, rain);
      tr.populate(c);
      c.v = 3.6;
      const gl = view.renderer;
      const categories = new Map();
      const measure = () => {
        const total = {},
          parts = {},
          roadReflection = {},
          shared = {},
          passes = {},
          byView = {},
          rearObjects = {};
        function add(o, k, n) {
          const p = (o[k] ??= { calls: 0, triangles: 0 });
          p.calls++;
          p.triangles += n;
        }
        const render = gl.renderBufferDirect;
        gl.renderBufferDirect = function (
          camera,
          scene,
          geometry,
          mat,
          object,
          ...tail
        ) {
          const n = gl.info.render.triangles,
            d = gl.info.render.calls;
          render.call(gl, camera, scene, geometry, mat, object, ...tail);
          const count = gl.info.render.triangles - n;
          if (gl.info.render.calls === d) return;
          if (gl.info.render.calls !== d + 1)
            throw Error("Envío múltiple no contabilizado");
          const k = categories.get(object) ?? "other";
          const pass = mat.isMeshDepthMaterial
            ? view.headlights.lamps.some(
                (light) => light.shadow.camera === camera,
              )
              ? "headlight"
              : camera === view.light.shadow.camera
                ? "sun"
                : "shadow"
            : gl.getRenderTarget() === view.world.reflection?.target
              ? "roadReflection"
              : camera === view.cam
                ? "main"
                : camera === view.rear || camera === view.sideCamera
                  ? "mirror"
                  : gl.getRenderTarget()?.isWebGLCubeRenderTarget
                    ? "cube"
                    : "other";
          add(total, k, count);
          add(passes, pass, count);
          const eye = camera === view.rear ? "rear" : pass;
          add((byView[eye] ??= {}), k, count);
          if (eye === "rear" && pass === "mirror") {
            let name = object.name || mat.name;
            for (let p = object.parent; p && !name; p = p.parent) name = p.name;
            const key =
              k +
              "/" +
              (name || Object.keys(geometry.attributes).join("+")) +
              (geometry.index ? "/i" : "/v") +
              (object.userData.sectorSpan ? "/span" : "");
            add(rearObjects, key, count);
          }
          if (pass === "roadReflection") {
            add(roadReflection, k, count);
            if (k === "other") {
              let name = object.name || mat.name;
              for (let p = object.parent; p && !name; p = p.parent)
                name = p.name;
              add(
                shared,
                name || Object.keys(geometry.attributes).join("+"),
                count,
              );
            }
          }
          if (k === "parked")
            add(parts, object.material.name || object.name || "axles", count);
        };
        return {
          total,
          parts,
          passes,
          roadReflection,
          shared,
          byView,
          rearObjects,
        };
      };
      const draw = (i) =>
        view.render(c, tr.participants, 1 + i / 30, night || rain);
      for (let i = 0; i < 6; i++) draw(i);
      const registered = (group, tag) =>
        group.traverse((o) => categories.set(o, tag));
      for (const sector of view.world.sectors.values()) {
        sector.traverse((o) => {
          if (!o.geometry) return;
          const key = o.material.customProgramCacheKey?.() || "";
          categories.set(
            o,
            o.name === "street-ground"
              ? "road"
              : o.geometry.getAttribute("pane")
                ? "facade"
                : key.includes("walls")
                  ? "walls"
                  : "props",
          );
        });
      }
      for (const g of view.parked.values()) registered(g, "parked");
      for (const g of view.actors) if (g) registered(g, "actors");
      view.world.root.traverse((o) => {
        if (o.name.startsWith("Horizonte ")) categories.set(o, "horizon");
        else if (o.name.endsWith("-palms")) categories.set(o, "palms");
        else if (o.geometry?.getAttribute("gcCrown"))
          categories.set(o, "crowns");
      });
      const submit = gl.renderBufferDirect;
      const cost = measure();
      // Independently rebuild each local transform using Three.js, including
      // hidden LOD children. Check every component against the fast path.
      const layout = { sectors: 0, nodes: 0, copies: 0, checked: 0, wood: 0 };
      const identity = view.root.matrix.clone().identity();
      const local = identity.clone();
      const result = identity.clone();
      for (let i = 6; i < 12; i++) {
        draw(i);
        for (const sector of view.world.sectors.values()) {
          if (!sector.visible) continue;
          if (i === 6) layout.sectors++;
          sector.traverse((node) => {
            if (node === sector) return;
            local.compose(node.position, node.quaternion, node.scale);
            result.multiplyMatrices(node.parent.matrixWorld, local);
            if (!result.equals(node.matrixWorld))
              throw Error("Transformación distinta en " + node.name);
            layout.checked++;
            if (i !== 6) return;
            layout.nodes++;
            if (local.equals(identity)) layout.copies++;
            if (node.geometry?.getAttribute("color")?.itemSize === 3) {
              const colour = node.geometry.getAttribute("color");
              for (let k = 0; k < colour.count; k++)
                if (colour.getZ(k) < 0) {
                  layout.wood++;
                  break;
                }
            }
          });
        }
      }
      gl.renderBufferDirect = submit;
      const schedule = pressure
        ? (await import("/tools/reflection-pressure.mjs")).pressureCheck(
            view,
            c,
            tr.participants,
            night || rain,
            measure,
          )
        : undefined;
      const comparison = canopyGPU
        ? await (await import("/tools/canopy-cost.mjs")).compareCanopies(view)
        : undefined;
      const span =
        wetGPU || blocksGPU
          ? await (
              await import("/tools/span-cost.mjs")
            ).compareSpans(view, blocksGPU, coverageGPU, tree)
          : undefined;
      const paving = await study?.();
      if (study) draw(12);
      const nearBeam = optics?.beamEdge(view, c, tr.participants);
      const pairData = pairs
        ? (await import("/tools/landing-people.mjs")).checkLanding(view, edge)
        : undefined;
      if (hurry)
        pairData.hurrying = (
          await import("/tools/landing-people.mjs")
        ).showHurry(view, c, edge, rain, night);
      else if (pairs)
        view.render(c, tr.participants, edge > 0 ? 20.5 : 39.5, night || rain);
      if (lot) {
        if (edge !== 26556) throw Error("Usa --solar-north con --north-lot");
        const { FreeCamera } = await import("/apps/web/free-camera.ts");
        const { at } = await import("/core/light-frame.ts");
        const eye = at(220, 6.58, net.point(26556, 0));
        view.mode = 2;
        view.free = Object.assign(new FreeCamera(eye.yaw + 0.77), {
          x: eye.x - c.x,
          z: eye.z - c.z,
          height: 1.68,
          pitch: -0.089,
        });
        view.render(c, tr.participants, 20.5, night || rain);
      }
      // Load all 13 thresholds, including the two ends of the frontage.
      if (checkMall)
        await view.world.update((await import("/core/mall.ts")).mallOrigin);
      const shops = checkMall
        ? (await import("/tools/check-thresholds.mjs")).checkShops(view.world)
        : undefined;
      return {
        ...(pairData
          ? {
              pairData: {
                ...pairData,
                shadows: view.world.shoeShade.mesh.count,
              },
            }
          : {}),
        shops,
        visitors: gallery
          ? (await import("/tools/gallery-people.mjs")).checkGallery(
              view,
              c,
              tr.participants,
              night,
              rain,
            )
          : undefined,
        nearBeam,
        paving,
        comparison,
        schedule,
        span,
        name: venue.name,
        edge,
        parked: view.parked.size,
        prepared: [...view.parked.values()].filter((g) =>
          g.getObjectByName("Fila de aparcamiento"),
        ).length,
        reduced: [...view.parked.values()].filter(
          (g) => g.getObjectByName("Fila de aparcamiento")?.visible,
        ).length,
        frames: 6,
        layout,
        sun: view.light.intensity,
        ...cost,
      };
    },
    opts,
  );
  assert.equal(replaced, control);
  if (opts.wetGPU)
    assert.ok(
      data.span?.front.above === 0 && data.span.reflection.above === 0,
      JSON.stringify(data.span),
    );
  if (opts.canopyGPU)
    assert.ok(data.comparison?.above <= 5, JSON.stringify(data.comparison));
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  if (opts.beam) {
    const p = data.nearBeam;
    assert.ok(p.lit > 300, JSON.stringify(p));
    if (!opts.full) assert.equal(p.bright, 0, JSON.stringify(p));
  }
  if (opts.pavers) {
    assert.ok(
      data.paving.depth > 0 && data.paving.damp.above > 250,
      JSON.stringify(data.paving),
    );
    assert.ok(data.paving.empty.above < 6, JSON.stringify(data.paving.empty));
  }
  if (opts.tree) {
    for (const k of ["reflection", "front", "mirror"]) {
      const { before, after } = data.span.submitted;
      assert.ok(
        after[k].triangles <= before[k].triangles &&
          (after[k].calls - before[k].calls) * 1536 <=
            before[k].triangles - after[k].triangles,
        JSON.stringify({ before, after }),
      );
    }
  }
  if (opts.blocksGPU)
    for (const k of ["reflection", "front", "mirror"]) {
      const stable = data.span.stable[k];
      const { w, h } = data.span[k];
      assert.equal(stable.changed, 0, k);
      assert.ok(stable.varying <= w * h * 0.00005, JSON.stringify(stable));
    }
  if (opts.pairs) {
    const p = data.pairData;
    assert.deepEqual(p.counts, p.node === 27324 ? [1, 1, 2, 1] : [1, 2, 2, 1]);
    assert.ok(
      p.shadows >= 4 &&
        p.styles === 2 &&
        p.gap > 0.45 &&
        p.clearance > 0.6 &&
        !p.blocked &&
        p.steps > 7000 &&
        p.chat &&
        p.look,
      JSON.stringify(p),
    );
    assert.ok(p.min > -0.012 && p.max < 0.012, JSON.stringify(p.peak));
  }
  if (opts.gallery) {
    const { counts, rows, posts } = data.visitors;
    assert.deepEqual(counts, [0, 2, 5, 15, 0]);
    assert.equal(rows.length, 11);
    assert.ok(data.visitors.supports > 0);
    assert.equal(posts, 95);
    for (const r of rows)
      assert.ok(
        r.posts > 0.1 &&
          Number.isFinite(r.posts) &&
          r.people > 0.65 &&
          r.walk > 0 &&
          r.stand > 0 &&
          r.feet > 800 &&
          Number.isFinite(r.error) &&
          r.error < 0.02 &&
          !r.blocked,
        JSON.stringify(r),
      );
  }
  if (opts.checkMall) {
    assert.equal(data.shops.length, 13);
    for (const shop of data.shops)
      assert.ok(
        shop.min > 0.12 &&
          shop.max < 0.16 &&
          shop.gaps.every((g) => g > 0.01 && g < 0.18),
        JSON.stringify(shop),
      );
  }
  if (!data.sun) assert.equal(data.passes.sun, undefined);
  if (data.sun > 0 && !opts.low) assert.ok(data.passes.sun?.calls > 0);
  assert.ok(data.passes.main.calls > 0);
  assert.ok(data.layout.copies > 0 && data.layout.checked >= data.layout.nodes);
  if (data.parked) {
    assert.ok(data.total.parked.calls > 0);
    assert.equal(data.prepared, data.parked);
    assert.ok(
      Math.abs(
        data.total.parked.triangles - Math.round(data.total.parked.triangles),
      ) < 1e-5,
    );
  }
  if (!opts.canopyGPU && !opts.wetGPU && !opts.blocksGPU && !opts.pressure)
    await page.screenshot({
      path:
        ".cache/cost-" +
        data.edge +
        (opts.gallery ? "-gallery" : "") +
        (opts.pairs ? "-pairs" : "") +
        (opts.hurry ? "-hurry" : "") +
        (opts.lot ? "-lot" : "") +
        (opts.pavers ? "-pavers" : "") +
        (opts.beam ? (opts.full ? "-full" : "-edge") : "") +
        (opts.night ? "-night" : "") +
        (opts.rain ? "-rain" : "") +
        (opts.low ? "-low" : "") +
        (control ? "-whole" : "") +
        ".png",
    });
} finally {
  await browser.close();
}
