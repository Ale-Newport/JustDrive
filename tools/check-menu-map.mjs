// Run alongside the Vite development server. Test a real browser canvas,
// including the two map layout modes and both sides of their breakpoint.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
try {
  const url = "http://127.0.0.1:5173/";
  for (const ratio of [1, 2]) {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 808 },
      deviceScaleFactor: ratio,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(url, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<link rel="icon" href="data:,"><body style="margin:0"><canvas style="height:760px;width:1360px"></canvas><div id="pin"></div><div id="scale"></div></body>',
      }),
    );
    await page.goto(url);
    const rows = await page.evaluate(async () => {
      const { albahacaWalk, albahacaBars, albahacaStripes, albahacaBands } =
        await import("/core/albahaca-norte.ts");
      const { archCrossings: archWalks } = await import("/core/archivero.ts");
      const { juanRoads, juanPoint } = await import("/core/juan-carlos.ts");
      const { mimosaCentre: mimosa, districtWalks: mimosaWalks } =
        await import("/core/mimosa.ts");
      const { ojeda, ojedaWalks } = await import("/core/ojeda.ts");
      const { gregorio, gregorioWalks } = await import("/core/gregorio.ts");
      const { profesorGive } = await import("/core/profesor-road.ts");
      const { profesorRing, profesorArcs } =
        await import("/core/profesor-ring.ts");
      const { Island } = await import("/apps/web/map.ts");
      const { load } = await import("/core/network.ts");
      const { pilarPoint } = await import("/core/pilar.ts");
      const { mercedesMarks, mercedesWalks } =
        await import("/core/mercedes.ts");
      const { hillStripes, hillWalk, bendPoint, hillBands } =
        await import("/core/reina-talud.ts");
      const { straightStripes, straightWalk, straightPoint, straightBands } =
        await import("/core/reina-recta.ts");
      const { southMarks, southPoint } = await import("/core/reina-sur.ts");
      const net = await load();
      const canvas = document.querySelector("canvas");
      let reads = 0;
      for (const key of ["clientWidth", "clientHeight"]) {
        const get = Object.getOwnPropertyDescriptor(Element.prototype, key).get;
        Object.defineProperty(canvas, key, {
          get() {
            reads++;
            return get.call(this);
          },
        });
      }
      const map = new Island(canvas, net);
      const starts = [
        "Paso sur hacia la plaza",
        "Bandas antes del paso sur",
        "STOP del acceso norte",
        "STOP del acceso sur",
        "Bandas de Reina Mercedes",
        "Recta bajo los árboles",
        "Recta desde la urbanización",
        "Paso desde la glorieta",
        "Ocho bandas junto al talud",
        "Albahaca · Glorieta de Profesor Reina",
        "Cuatro bandas hacia Aulaga",
        "Bajada hacia la glorieta",
        "Subida junto al paseo",
        "Bajada desde Gregorio Toledo",
        "Subida hacia Gregorio Toledo",
        "Entrada desde Juan Carlos I",
        "Entrada desde Pintor Felo Monzón",
        "Camelia y parada 403",
        "Las Ramblas y parada 404",
        "Torres de Juan Carlos I",
        "Domingo Rodríguez Ojeda · Desde Las Ramblas",
        "Domingo Rodríguez Ojeda · Desde Nardo",
        "Domingo Rodríguez Ojeda · Desde Juan Carlos I norte",
        "Mimosa · Hacia la parada 454",
        "Mimosa · Hacia la parada 506",
        "Gardenia · Cruce con Mimosa",
        "Violeta · Cruce con Gardenia",
        "Violeta · Cruce con Nardo",
        "Hortensia · Cruce con Acacia",
        "Acacia · STOP hacia Hortensia",
        "Hortensia · Isleta y sus dos STOP",
        "Gómez Bosch · Desvío hacia Cocotero",
      ].map((q) => map.search(q)[0]?.edge);
      const rows = [];
      for (const width of [1360, 761, 760, 390]) {
        canvas.style.width = width + "px";
        map.fit();
        reads = 0;
        const t = performance.now();
        map.draw();
        const elapsed = performance.now() - t,
          layout = reads;
        const pixel = [width * 0.41, 258],
          before = map.world(...pixel);
        reads = 0;
        map.zoom(2.4, ...pixel);
        const zoomReads = reads;
        const after = map.world(...pixel);
        const drift = Math.hypot(after.x - before.x, after.z - before.z);
        map.start = { edge: 25535, t: 0.54 };
        map.focus(pilarPoint(...southPoint(0, -2.85)), 12);
        const ctx = canvas.getContext("2d");
        let data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const ink = ([u, v]) => {
          const { x, z } = pilarPoint(u, v);
          const i = Math.floor(
            (map.cx + (x - map.center.x) * map.scale) * devicePixelRatio,
          );
          const j = Math.floor(
            (map.cy + (z - map.center.z) * map.scale) * devicePixelRatio,
          );
          const k = (i + j * canvas.width) * 4;
          return data[k] > 235 && data[k + 1] > 229 && data[k + 2] > 202;
        };
        // A control and a venue share the road node. Sample away
        // from their dots on the long strokes and centrally on fragments.
        const count = southMarks.slice(0, 16).filter(({ a, b }, index) => {
          const fraction = index < 14 ? 0.31 : 0.5;
          return ink([
            a[0] + (b[0] - a[0]) * fraction,
            a[1] + (b[1] - a[1]) * fraction,
          ]);
        }).length;
        const gap = ink(southPoint(0, 4.14));
        let stripe = 0;
        for (const [j, w] of mercedesWalks.entries()) {
          map.focus(w.axis, 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const start = [0, 10, 15][j],
            end = [10, 15, 21][j];
          for (const { a, b } of mercedesMarks.slice(start, end)) {
            if (
              [0.26, 0.5, 0.74].some((t) =>
                ink([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]),
              )
            )
              stripe++;
          }
        }
        const printed = (marks) =>
          marks.filter(({ a, b }) =>
            [0.26, 0.5, 0.74].some((t) =>
              ink([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]),
            ),
          ).length;
        map.focus(straightWalk.axis, 12);
        data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const recta = printed(straightStripes);
        map.focus(pilarPoint(...straightPoint(26, 0)), 12);
        data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const bands = printed(straightBands);
        map.focus(hillWalk.axis, 12);
        data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const talud = printed(hillStripes);
        let hillTotal = 0;
        for (const [j, u] of [6, 23].entries()) {
          map.focus(pilarPoint(...bendPoint(u, 0)), 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          hillTotal += printed(hillBands.slice(j * 4, j * 4 + 4));
        }
        // The complete circle is wider than the narrowest viewport.
        // Centre each half at max zoom, allowing for the higher mobile pin.
        let divider = 0;
        for (const half of [-1, 1]) {
          map.focus(
            { x: profesorRing.x + half * 10, z: profesorRing.z - 5 },
            12,
          );
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { lo, hi, radius } of profesorArcs) {
            if (Math.sign(Math.cos((lo + hi) * 0.5)) !== half) continue;
            if (
              [0.25, 0.5, 0.75].some((f) => {
                const a = lo + f * (hi - lo);
                return ink([
                  profesorRing.x + radius * Math.cos(a) - 46365.48,
                  profesorRing.z + radius * Math.sin(a) - 10128.6,
                ]);
              })
            )
              divider++;
          }
        }
        let give = 0;
        for (const lines of profesorGive) {
          const [u, v] = lines[Math.floor(lines.length / 2)].a;
          map.focus({ x: profesorRing.x + u, z: profesorRing.z + v }, 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { a, b } of lines) {
            if (
              [0.28, 0.5, 0.72].some((t) =>
                ink([
                  profesorRing.x + a[0] + (b[0] - a[0]) * t - 46365.48,
                  profesorRing.z + a[1] + (b[1] - a[1]) * t - 10128.6,
                ]),
              )
            )
              give++;
          }
        }
        const marks = [...albahacaBars, ...albahacaStripes, ...albahacaBands];
        let albahaca = 0,
          archivero = 0;
        for (const [j, set] of [
          marks.slice(0, 14),
          marks.slice(14),
          ...archWalks.map((w) => [...w.bars, ...w.marks]),
        ].entries()) {
          const [u, v] = set[0].a;
          map.focus(
            j
              ? { x: profesorRing.x + u, z: profesorRing.z + v }
              : albahacaWalk.axis,
            12,
          );
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { a, b } of set)
            if (
              [0.31, 0.5, 0.69].some((t) =>
                ink([
                  profesorRing.x + a[0] + (b[0] - a[0]) * t - 46365.48,
                  profesorRing.z + a[1] + (b[1] - a[1]) * t - 10128.6,
                ]),
              )
            )
              j < 2 ? albahaca++ : archivero++;
            else
              throw new Error(JSON.stringify({ j, a, b, centre: map.center }));
        }
        let juanPaint = 0;
        for (const road of juanRoads) {
          map.focus(juanPoint(road, road.mid, 0), 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { a, b } of road.marks.slice(0, 11)) {
            if (
              ![0.35, 0.55, 0.72].some((t) => {
                const p = juanPoint(
                  road,
                  a[0] + t * (b[0] - a[0]),
                  a[1] + t * (b[1] - a[1]),
                );
                return ink([p.x - 46365.48, p.z - 10128.6]);
              })
            )
              throw Error(JSON.stringify({ road: road.ref, a, b }));
            juanPaint++;
          }
        }
        let mimosaPaint = 0;
        for (const w of mimosaWalks) {
          map.focus(w.axis, 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { a, b } of [...w.marks, ...w.stops]) {
            if (
              [0.31, 0.5, 0.69].some((t) =>
                ink([
                  mimosa.x + a[0] + (b[0] - a[0]) * t - 46365.48,
                  mimosa.z + a[1] + (b[1] - a[1]) * t - 10128.6,
                ]),
              )
            )
              mimosaPaint++;
            else
              throw new Error(
                JSON.stringify({ w: w.node, a, b, centre: map.center }),
              );
          }
        }
        let ojedaPaint = 0;
        for (const w of ojedaWalks) {
          map.focus(w.axis, 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { a, b } of [...w.marks, ...w.stops]) {
            if (
              [0.31, 0.5, 0.69].some((t) =>
                ink([
                  ojeda.x + a[0] + (b[0] - a[0]) * t - 46365.48,
                  ojeda.z + a[1] + (b[1] - a[1]) * t - 10128.6,
                ]),
              )
            )
              ojedaPaint++;
            else
              throw new Error(
                JSON.stringify({ w: w.node, a, b, centre: map.center }),
              );
          }
        }
        let gregorioPaint = 0;
        for (const w of gregorioWalks) {
          map.focus(w.axis, 12);
          data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (const { a, b } of [...w.marks, ...w.stops]) {
            if (
              [0.31, 0.5, 0.69].some((t) =>
                ink([
                  gregorio.x + a[0] + (b[0] - a[0]) * t - 46365.48,
                  gregorio.z + a[1] + (b[1] - a[1]) * t - 10128.6,
                ]),
              )
            )
              gregorioPaint++;
            else
              throw new Error(
                JSON.stringify({ w: w.node, a, b, centre: map.center }),
              );
          }
        }
        // In the six-storey block the central courtyard cuts through
        // the coloured roof. Sample both on the same scanline.
        const centre = { x: 45757.9, z: 10366.3 };
        map.focus(centre, 12);
        const tiled = (dx, color = [174, 106, 86]) => {
          const px = ctx.getImageData(
            Math.floor((map.cx + map.scale * dx) * devicePixelRatio),
            Math.floor(map.cy * devicePixelRatio),
            1,
            1,
          ).data;
          return color.every((v, i) => px[i] === v);
        };
        const building = tiled(-6) && tiled(5) && !tiled(0);
        // North courtyard in the four-storey block at stop 403.
        map.focus({ x: 45780.6, z: 10166.5 }, 12);
        const tile403 = (x) => tiled(x, [183, 150, 118]);
        const patio403 = tile403(-5) && tile403(5) && !tile403(0);
        const tower = [168, 96, 73],
          shop = [180, 151, 124],
          roof = [120, 154, 159];
        const lasRamblas = [
          [-60, 23, tower],
          [20, 20, shop],
          [20, 29, roof],
          [37, 38, null],
          [80, 22, null],
        ].every(([u, q, color]) => {
          map.focus(juanPoint(juanRoads[1], u, q), 12);
          return color
            ? tiled(0, color)
            : ![tower, shop, roof].some((c) => tiled(0, c));
        });
        rows.push({
          lasRamblas,
          juanPaint,
          patio403,
          mimosaPaint,
          ojedaPaint,
          gregorioPaint,
          building,
          albahaca,
          archivero,
          give,
          divider,
          recta,
          bands,
          talud,
          hillTotal,
          width,
          starts,
          layout,
          zoomReads,
          drift,
          count,
          stripe,
          gap,
          elapsed,
        });
      }
      return rows;
    });
    for (const r of rows) {
      console.log(JSON.stringify({ ratio, ...r }));
      assert.deepEqual(
        r.starts,
        [
          25535, -25537, -224676, 188756, 25534, 25532, -25533, 25530, -25532,
          30840, -30840, 20884, 20889, 20883, 20889, 19390, 56575, 19387,
          100014, 100012, 100015, 159648, 19377, 56859, -56863, 56957, 30849,
          30851, 159652, 56949, 159655, 63206,
        ],
      );
      assert.equal(r.divider, 19);
      assert.equal(r.give, 19);
      assert.equal(r.albahaca, 18);
      assert.equal(r.archivero, 47);
      assert.equal(r.gregorioPaint, 72);
      assert.equal(r.mimosaPaint, 71);
      assert.equal(r.ojedaPaint, 60);
      assert.equal(r.juanPaint, 22);
      assert.equal(r.patio403, true);
      assert.equal(r.lasRamblas, true);
      assert.equal(r.building, true);
      assert.equal(r.talud, 12);
      assert.equal(r.hillTotal, 8);
      assert.equal(r.recta, 14);
      assert.equal(r.bands, 4);
      assert.equal(r.stripe, 21);
      assert.ok(r.layout <= 2 && r.zoomReads <= 4);
      assert.ok(r.drift < 1e-8);
      assert.equal(r.count, 16);
      assert.equal(r.gap, false);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
