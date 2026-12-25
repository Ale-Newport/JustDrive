// Photograph any place of the island with the current traffic.
// Usage: node tools/place.mjs [--out=dir] [--low] [--rain] [--night] [--time=s]
//        [--warm=s] [--pick=u,v] name:x,z[,mode[,height,back[,turn]]] ...
// Coordinates are metres of the map. The car goes to the nearest road. With
// a height the camera flies behind it, turned by some degrees. The option
// --pick tells which triangles are behind a pixel of the picture.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? value;
const pick = option("pick", "").split(",").filter(Boolean).map(Number);
const flag = (name) => process.argv.includes("--" + name);
const out = option("out", ".cache/places");
mkdirSync(out, { recursive: true });
const shots = process.argv
  .slice(2)
  .filter((a) => !a.startsWith("--"))
  .map((a) => {
    const [name, values] = a.split(":");
    return [name, ...values.split(",").map(Number)];
  });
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
    if (m.type() === "error") issues.push(m.text().slice(0, 300));
  });
  const url = option("url", "http://127.0.0.1:5173/");
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const draw = await page.evaluateHandle(
    async ({ low, rain, night, time, warm }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { Traffic } = await import("/core/traffic.ts");
      const { Fleet } = await import("/core/fleet.ts");
      const { loadLoops } = await import("/core/loops.ts");
      const net = await load();
      await net.loadSurface();
      const loops = await loadLoops(net);
      const view = new View(net, {
        ...settings,
        quality: low ? 0 : 2,
        density: 3,
        weather: rain ? 2 : 0,
        water: rain ? 3 : 0,
        solarDate: "2026-12-21",
        hour: night ? 20 : 13,
      });
      const T = await import("/node_modules/.vite/deps/three.js");
      window.pickPixel = (u, v) => {
        const ray = new T.Raycaster();
        ray.layers.enableAll();
        ray.setFromCamera(
          new T.Vector2((2 * u) / innerWidth - 1, 1 - (2 * v) / innerHeight),
          view.cam,
        );
        return ray
          .intersectObject(view.scene, true)
          .filter(({ object, distance }) => {
            for (let o = object; o; o = o.parent)
              if (!o.visible || o === view.cabin) return false;
            return object.isMesh && distance > 0.6;
          })
          .slice(0, 6)
          .map(({ object, distance, face, faceIndex }) => {
            const g = object.geometry,
              p = g.getAttribute("position"),
              c = g.getAttribute("color"),
              at = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
            const corners = face
              ? [face.a, face.b, face.c].map((i) =>
                  at(p, i).map((n) => +n.toFixed(2)),
                )
              : [];
            return JSON.stringify({
              name: object.name || object.parent?.name || object.type,
              distance: +distance.toFixed(2),
              color:
                c &&
                face &&
                at(c, face.a)
                  .map((n) => +n.toFixed(3))
                  .join(),
              faceIndex,
              corners,
            });
          })
          .join("\n");
      };
      return async (x, z, mode = 0, height = 0, back = 22, turn = 0) => {
        const near = net.nearest({ x, z }, 400, true);
        if (!near) return { error: "Sin calle cercana" };
        const c = vehicle(0, net.point(near.edge, near.t, true));
        view.world.crowdLevel = 3;
        view.mode = height ? 2 : mode;
        view.edge = near.edge;
        await view.world.update(c);
        const traffic = new Traffic(net, 3, 42, rain);
        traffic.fleet = new Fleet(net, loops, 3);
        const from = time - warm;
        traffic.populate(c, from);
        for (let k = 1; k <= warm * 30; k++) {
          if (k % 30 === 0) traffic.populate(c, from + k / 30);
          traffic.tick(1 / 30, from + k / 30, c, near.edge);
        }
        let ms = 0;
        // The plants and the photograph of the ground arrive on their own.
        const settled = () => {
          const { vegetation, world } = view;
          return (
            vegetation.at &&
            !vegetation.pending &&
            !vegetation.queue.length &&
            !world.photo.loading &&
            !world.photo.queue.length
          );
        };
        view.renderer.info.autoReset = false;
        for (let j = 0; j < 9 || (j < 240 && !settled()); j++) {
          const t = time + j / 60;
          view.distant = traffic.distant(c, t);
          const { world } = view;
          world.riders = traffic.cycles.riders;
          world.arenaWalker = traffic.cycles.person;
          world.resting = traffic.resting();
          world.avenueWalkers = [
            ...traffic.avenue.walkers,
            ...traffic.commercial.walkers,
            ...traffic.school.walkers,
            traffic.cycles.outer.person,
            traffic.stadium?.person,
          ].filter(Boolean);
          const a = performance.now();
          view.renderer.info.reset();
          view.render(c, traffic.participants, t, night || rain);
          ms = performance.now() - a;
          await new Promise((r) => requestAnimationFrame(r));
        }
        if (height) {
          const yaw = c.yaw + (turn * Math.PI) / 180,
            dx = Math.cos(yaw),
            dz = Math.sin(yaw);
          view.cam.position.set(-back * dx, height, -back * dz);
          view.cam.lookAt(back * dx, 0, back * dz);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        }
        const r = net.way(near.edge);
        return {
          street: r[1] || r[2] || net.meta.types[r[3]],
          edge: near.edge,
          x: Math.round(c.x),
          z: Math.round(c.z),
          cars: traffic.agents.length,
          far: view.distant.length,
          people: view.world.pedestrians(time, c, 172).length,
          calls: view.renderer.info.render.calls,
          triangles: view.renderer.info.render.triangles,
          ms: +ms.toFixed(1),
        };
      };
    },
    {
      low: flag("low"),
      rain: flag("rain"),
      night: flag("night"),
      time: Number(option("time", 600)),
      warm: Number(option("warm", 20)),
    },
  );
  for (const [name, ...args] of shots) {
    const data = await draw.evaluate((f, args) => f(...args), args);
    if (pick.length)
      console.log(
        await page.evaluate(([u, v]) => window.pickPixel(u, v), pick),
      );
    console.log(name, JSON.stringify(data));
    if (!data.error)
      await page.screenshot({
        path: out + "/" + name + ".jpg",
        quality: 82,
        type: "jpeg",
      });
  }
} finally {
  if (issues.length) console.log(issues.slice(0, 5));
  await browser.close();
}
