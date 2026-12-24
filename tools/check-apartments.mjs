import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 808 },
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><body></body>',
    }),
  );

  await page.goto(url);
  const output = await page.evaluate(async () => {
    const { load } = await import("/core/network.ts");
    const { Batch, building } = await import("/apps/web/world.ts");
    const { StreetLighting } = await import("/apps/web/street-lighting.ts");
    const { partyWalls } = await import("/apps/web/party-walls.ts");
    const { default: homes } = await import("/core/homes.json");
    const {
      WebGLRenderer,
      OrthographicCamera,
      Vector3,
      HemisphereLight,
      Scene,
      ShapeUtils,
      Vector2,
    } = await import("/node_modules/.vite/deps/three.js");
    const net = await load();
    await net.loadSurface();
    const scene = new Scene(),
      lights = new StreetLighting(),
      renderer = new WebGLRenderer({ preserveDrawingBuffer: true });
    const size = 480;
    renderer.setSize(size, size);
    document.body.appendChild(renderer.domElement);
    scene.add(new HemisphereLight(0x7794ad, 0x414241, 0.14));
    const copy = Object.assign(document.createElement("canvas"), {
      width: size,
      height: size,
    }).getContext("2d", { willReadFrequently: true });
    const results = [];
    const sample = (raw, area, shared) => {
      const pair = [false, true].map((near) => {
        const b = new Batch(undefined, lights);
        b.architecture = true;
        building(b, raw, net, near, shared);
        return b.mesh();
      });
      const [lo, hi] = pair.map((x) => x.geometry);
      const front = lo.getAttribute("front"),
        pos = lo.getAttribute("position"),
        pane = hi.getAttribute("pane"),
        glass = hi.getAttribute("position");
      const point = (attr, index) =>
        new Vector3().fromBufferAttribute(attr, index);
      const corners = [];
      for (let i = 1; i < raw.length; i += 2)
        corners.push(new Vector2(raw[i], raw[i + 1]));
      const sign = ShapeUtils.isClockWise(corners) ? -1 : 1;
      if (front && pane)
        for (let j = 0; j < front.count; j += 3) {
          // A footprint can start with an odd number of roof triangles.
          // Look for the first triangle of a wall to face it from the street.
          if (front.getX(j) >= 32768) continue;
          const w = front.getZ(j) * 0.01;
          if (w < 6) continue;
          const seed = (front.getX(j) & 32767) >> 5;
          const a = point(pos, j),
            b = point(pos, j + 1),
            top = point(pos, j + 2);
          const middle = a.clone().lerp(top, 0.5),
            axis = b.clone().sub(a).normalize();
          const outward = new Vector3(axis.z, 0, -axis.x).multiplyScalar(sign);
          const side = Math.max(top.y - a.y, w) * 0.53;
          const camera = new OrthographicCamera(
            -side,
            side,
            side,
            -side,
            18.3,
            20.7,
          );
          camera.position.copy(middle).addScaledVector(outward, 20);
          camera.lookAt(middle);
          camera.updateMatrixWorld();
          const pixels = [];
          for (let i = 0; i < pane.count; i += 3) {
            if (pane.getX(i) >= 0) continue;
            if (
              pane.getZ(i) < 0.005 ||
              Math.round(Math.abs(pane.getX(i)) * 32767) - 1 !== seed
            )
              continue;
            const p = point(glass, i)
              .lerp(point(glass, i + 2), 0.5)
              .project(camera);
            if (Math.max(Math.abs(p.z), Math.abs(p.y), Math.abs(p.x)) < 0.97)
              pixels.push([
                Math.round(size * 0.5 * (1 + p.x)),
                Math.round(size * 0.5 * (1 - p.y)),
              ]);
          }
          if (!pixels.length) continue;
          const runs = pair.map((mesh) => {
            scene.add(mesh);
            const images = [0, 1].map((power) => {
              lights.power.value = power;
              renderer.render(scene, camera);
              copy.drawImage(renderer.domElement, 0, 0);
              return copy.getImageData(0, 0, size, size).data;
            });
            scene.remove(mesh);
            const step = size / (2 * side);
            return pixels.map(([x, y]) => {
              let delta = 0;
              for (let i = -Math.floor(0.46 * step); i <= 0.46 * step; i++)
                for (let k = -Math.floor(0.52 * step); k <= 0.62 * step; k++) {
                  const n = ((k + y) * size + x + i) * 4;
                  delta = Math.max(delta, images[1][n] - images[0][n]);
                }
              return delta;
            });
          });
          results.push({
            area,
            seed,
            n: pixels.length,
            low: runs[0],
            high: runs[1],
          });
        }
      for (const m of pair) {
        m.material.dispose();
        m.geometry.dispose();
      }
    };
    for (const { ring } of homes.homes) sample(ring, "Hoya");
    const city = net.palmas.city.additions;
    for (let x = 284; x < 288; x++)
      for (let z = 61; z < 64; z++) {
        const key = x * 512 + z;
        for (const raw of city[key] ?? [])
          if (
            [457593, 457580, 457772, 457725, 457922, 457826, 457953].includes(
              raw[1],
            )
          )
            sample(raw, "Mimosa", partyWalls(city, key).get(raw));
      }
    renderer.dispose();
    return results;
  });
  for (const area of ["Hoya", "Mimosa"]) {
    const rows = output.filter((x) => x.area === area);
    const stats = {
      area,
      walls: rows.length,
      panes: 0,
      lit: 0,
      detailed: 0,
      mismatch: 0,
    };
    for (const row of rows)
      for (let i = 0; i < row.n; i++) {
        const a = row.low[i] > 25,
          b = row.high[i] > 25;
        stats.panes++;
        stats.lit += +a;
        stats.detailed += +b;
        if (a !== b) {
          stats.mismatch++;
          console.log(row.seed, i, row.low[i], row.high[i]);
        }
      }
    console.log(JSON.stringify(stats));
    assert.ok(
      stats.panes > 200 && stats.lit > 35 && stats.lit < 0.5 * stats.panes,
    );
    assert.equal(stats.mismatch, 0);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
