import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { hullContact } from "../core/contact.ts";
import { width } from "../core/network.ts";
import { Cover, isTree, plantsIn } from "../core/plants.ts";
import { Roadside, setback } from "../core/roadside.ts";
import { net } from "./network-fixture.ts";

const side = new Roadside(net),
  free = () => false;

test("Los carteles de destino están a la derecha y fuera de la calzada", () => {
  let ways = 0,
    exits = 0;
  for (const sign of side.all()) {
    if (sign.kind === "way") {
      ways++;
      if (sign.exit) exits++;
      assert.ok(sign.rows.length > 0 && sign.rows.length <= 4);
      for (const r of sign.rows)
        assert.ok(r.to.length + r.refs.length > 0, "fila vacía");
    }
    const p = net.project(sign, sign.edge),
      half = width(net.way(sign.edge)) / 2;
    assert.ok(p.d > half && p.d < half + 2, `${sign.kind} a ${p.d} m`);
    const at = net.point(sign.edge, p.t),
      right =
        (sign.z - at.z) * Math.cos(sign.yaw) -
        (sign.x - at.x) * Math.sin(sign.yaw);
    assert.ok(right > 0, "a la derecha de quien lo lee");
  }
  assert.ok(ways > 250, String(ways));
  assert.ok(exits > 60, String(exits));
});

test("Los quitamiedos y los hitos no invaden ninguna calzada", () => {
  let rails = 0,
    posts = 0,
    panels = 0;
  for (let i = 7; i < net.edges.length / 3; i += 23) {
    const kit = side.equipment(i);
    if (!kit.rails.length && !kit.posts.length && !kit.panels.length) continue;
    const { a, yaw } = net.segment(i),
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      half = width(net.way(i)) / 2;
    const clear = (d: number, q: number) => {
      const x = a.x + d * c - q * s,
        z = a.z + d * s + q * c;
      for (const j of net.near(x, z, 12)) {
        const r = net.way(j);
        if (net.way(i) === r && Math.abs(i - j) < 4) continue;
        if (net.project({ x, z }, j).d >= width(r) / 2) continue;
        // Another street may pass above or below.
        assert.ok(
          Math.abs(net.roadHeight({ x, z }, j) - net.roadHeight({ x, z }, i)) >
            1.9,
          `${i} sobre ${j}`,
        );
      }
    };
    for (const r of kit.rails) {
      rails++;
      assert.ok(r.to > r.from && r.to <= net.len(i) + 1e-6);
      clear((r.from + r.to) / 2, r.side * (half + setback));
    }
    for (const p of kit.posts) {
      posts++;
      clear(p.d, p.side * (half + setback));
    }
    for (const p of kit.panels) {
      panels++;
      clear(p.d, p.side * (half + setback + 0.75));
      // The panel points where the bend goes.
      assert.equal(Math.sign(side.bend(i, p.d) * p.way), p.turn);
    }
  }
  assert.ok(rails > 1000 && posts > 500 && panels > 80);
});

test("Ninguna barrera roza a un coche que va por su carril", () => {
  const car = { length: 4.6, width: 1.86 };
  let count = 0;
  for (let i = 5; i < net.edges.length / 3; i += 17) {
    const { a, yaw } = net.segment(i),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (const r of side.equipment(i).rails) {
      count++;
      const d = (r.from + r.to) / 2,
        q = r.side * (width(net.way(i)) / 2 + setback),
        rail = { x: a.x + d * c - q * s, z: a.z + d * s + q * c, yaw },
        y = net.roadHeight(rail, i);
      for (const j of net.near(rail.x, rail.z, 9)) {
        const l = net.len(j);
        if (net.way(j)[3] > 13 || l < 0.5) continue;
        if (Math.abs(net.roadHeight(rail, j) - y) > 1.4) continue;
        const { t } = net.project(rail, j);
        for (const k of net.way(j)[4] ? [j] : [j, -j])
          assert.equal(
            hullContact(net.point(k, k > 0 ? t : 1 - t, true), car, rail, {
              length: r.to - r.from,
              width: 0.24,
            }),
            undefined,
            `${i} ${j}`,
          );
      }
    }
  }
  assert.ok(count > 1500, String(count));
});

test("Una señal de velocidad dice el límite de su calle", () => {
  let found = 0;
  for (let i = 1; i < net.edges.length / 3; i++)
    for (const o of side.limits(i)) {
      found++;
      assert.equal(o.limit, net.way(i)[7]);
    }
  assert.ok(found > 150, String(found));
});

const dir = "public/aerial/",
  index = JSON.parse(readFileSync(dir + "manifest.json", "utf8"));
test("La foto aérea publicada está completa", () => {
  const files = Object.entries(index.files) as [string, string][];
  assert.ok(files.length > 500);
  for (const [file, hash] of files)
    assert.equal(
      createHash("sha256")
        .update(readFileSync(dir + file))
        .digest("hex"),
      hash,
      file,
    );
});

const cover = new Cover();
for (let i = 0; i < 24; i++)
  for (let j = 0; j < 24; j++) {
    const file = `${dir}${i}_${j}.bin`;
    cover.install(
      i + "_" + j,
      existsSync(file) ? new Uint8Array(gunzipSync(readFileSync(file))) : null,
    );
  }
test("Cada planta nace siempre en el mismo sitio y fuera de la calzada", () => {
  let trees = 0,
    low = 0;
  // San Mateo, Temisas, Mogán and Teror.
  for (const [x, z] of [
    [31358, 22025],
    [40805, 32892],
    [19738, 34128],
    [38486, 14792],
  ])
    for (const layer of ["trees", "bushes", "grass"] as const)
      for (let u = -1; u < 2; u++) {
        const cx = Math.floor(x / 80) + u,
          cz = Math.floor(z / 80),
          list = plantsIn(net, cover, cx, cz, layer, free);
        assert.deepEqual(plantsIn(net, cover, cx, cz, layer, free), list);
        for (const p of list) {
          if (isTree(p.kind)) trees++;
          else low++;
          assert.ok(p.size > 0.05 && p.size < 32, String(p.size));
          for (const i of net.near(p.x, p.z, 12))
            if (!net.way(i)[8])
              assert.ok(
                net.project(p, i).d > width(net.way(i)) / 2 + 0.3,
                `${p.x},${p.z}`,
              );
        }
      }
  assert.ok(trees > 60 && low > 400, `${trees} ${low}`);
});
