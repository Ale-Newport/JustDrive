import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { commercialStreet } from "../apps/web/boulevard.ts";
import { net } from "./network-fixture.ts";
import plan from "../apps/web/mall.json";
import { Batch } from "../apps/web/world.ts";
import {
  shell,
  columnFinish,
  curtain,
  entrance,
  shopDoors,
  shopSill,
  entranceMat,
} from "../apps/web/mall.ts";
import {
  walkBack,
  arcadePanel,
  onShopWalk,
  shopClearance,
} from "../apps/web/shop-walk.ts";
import { frame, at } from "../core/light-frame.ts";
import { boulevards } from "../core/mall.ts";
import {
  frontage,
  balconyTrim,
  railGarden,
  balconyScreen,
  balconyShade,
  treeWell,
  sidewalk,
  wallGap,
  entranceStations,
} from "../apps/web/hoya.ts";
import { homeSite, lowLip } from "../core/home.ts";
import type { Barrier } from "../apps/web/road-furniture.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { vehicleContact, resolveContact } from "../core/contact.ts";

test("Felo · la acera llega hasta las puertas, alineadas con los pasillos y libres de pilares", (t) => {
  const totals = [0, 0];
  let rays = 0,
    sign = false;
  for (const [index, plot] of plan.plots.entries()) {
    const south = index === 1;
    const ground = south
      ? net.height(45195.9, 12144.8)
      : net.height(45255.1, 11999);
    const low = ground - (south ? 6 : 3.1),
      high = ground + (south ? plot.height - 11.7 : 4.86);
    for (const wall of shell(new Batch(), plot.outline, low, high, 0, 0)) {
      const { w, nx, f, dx, dz } = wall;
      if (south ? w < 1.6 || nx <= 0.62 : w <= 2.7 || nx <= 0.25) continue;
      const doors = shopDoors(wall, net, low, high, south);
      const batch = new Batch();
      curtain(batch, wall, low, high, true, south, net);
      if (!south || w < 30)
        entrance(
          batch,
          net,
          wall,
          high - (south ? 0.74 : 0.87),
          south ? 2.67 : 2.77,
          true,
        );
      assert.ok(batch.xyz.every(Number.isFinite));
      const mesh = batch.mesh();
      mesh.material.side = T.DoubleSide;
      const ray = new T.Raycaster();
      const direction = new T.Vector3(-nx, 0, -wall.nz);
      for (const { u, floor } of doors) {
        totals[index]++;
        const mat = new Batch();
        entranceMat(mat, f, u, floor, net);
        const [X, , Z] = f(u, 0, 0);
        const distances = [];
        for (let i = 0; i < mat.xyz.length; i += 3) {
          const x = mat.xyz[i],
            h = mat.xyz[i + 1],
            z = mat.xyz[i + 2];
          const across = (x - X) * dx + (z - Z) * dz;
          const depth = (x - X) * nx + (z - Z) * wall.nz;
          const base = net.height(x, z) + 0.14;
          assert.ok(Math.abs(across) < 1.02 && h >= base + 0.008);
          if (depth > 0.86) assert.ok(h < base + 0.014);
          distances.push(depth);
        }
        assert.ok(Math.abs(Math.min(...distances) - 0.375) < 1e-6);
        assert.ok(Math.abs(Math.max(...distances) - 1.287) < 1e-6);
        if (!south && nx > 0.84 && w > 38 && Math.abs(u - 11.25) < 0.2)
          sign = true;
        const [x, , z] = f(u, 0, 0.071);
        const { u: station, q } = frame({ x, z }, boulevards[2 * index]);
        assert.ok(walkBack(2 * index, station) >= q);
        // The midline of the physical door must coincide with the
        // empty aisle behind the glass, including quantised wall angles.
        const angle = Math.round(Math.atan2(dz, dx) * 4800) / 4800;
        const along =
          (x - 45200) * Math.cos(angle) + (z - 11920) * Math.sin(angle);
        assert.ok(Math.abs(along / 8.5 - Math.floor(along / 8.5) - 0.5) < 1e-6);
        for (const y of [0.5, 1.22, 1.9, 2.1])
          for (const offset of [-0.82, -0.23, 0.23, 0.82]) {
            ray.set(new T.Vector3(...f(u + offset, floor + y, 3.2)), direction);
            const hit = ray.intersectObject(mesh)[0];
            assert.ok(
              hit && Math.abs(hit.distance - (3.2 - 0.071)) < 0.006,
              JSON.stringify({
                index,
                i: wall.i,
                u,
                y,
                offset,
                hit: hit?.distance,
              }),
            );
            rays++;
          }
      }
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
  assert.deepEqual(totals, [8, 5]);
  assert.ok(sign);
  t.diagnostic(JSON.stringify({ totals, rays }));
});

test("Felo · la protección del vidrio sigue la rasante y deja libres las trece entradas", (t) => {
  let passages = 0,
    pieces = 0,
    sloped = 0;
  for (const [index, plot] of plan.plots.entries()) {
    const south = index === 1;
    const ground = south
      ? net.height(45195.9, 12144.8)
      : net.height(45255.1, 11999);
    const low = ground - (south ? 6 : 3.1),
      high = ground + (south ? plot.height - 11.7 : 4.86);
    for (const wall of shell(new Batch(), plot.outline, 130, 180, 0, 0)) {
      const { w, nx, nz, dx, dz, f } = wall;
      if (south ? w < 1.6 || nx <= 0.62 : w <= 2.7 || nx <= 0.25) continue;
      const doors = shopDoors(wall, net, low, high, south);
      passages += doors.length;
      const n = Math.max(1, Math.round(w / 2.16));
      for (let j = 0; j < n; j++) {
        const a = (w * j) / n,
          d = (w * (j + 1)) / n;
        const door = doors.find((q) => q.u + 1.07 > a && q.u - 1.07 < d);
        if (!onShopWalk(south, wall.i) || (south && !door && j % 10 > 6))
          continue;
        const b = new Batch();
        shopSill(b, f, net, a, d, door?.u);
        const [X, , Z] = f(0, 0, 0);
        for (let i = 0; i < b.xyz.length; i += 3) {
          const x = b.xyz[i] - X,
            z = b.xyz[i + 2] - Z,
            u = x * dx + z * dz;
          assert.ok(!door || Math.abs(u - door.u) >= 1.07 - 1e-8);
          assert.ok(x * nx + z * nz <= 0.165001);
        }
        for (let i = 0; i < b.xyz.length; i += 18 * 7) {
          pieces++;
          const y = b.xyz[i + 1],
            Y = b.xyz[i + 4];
          if (Math.abs(y - Y) > 0.01) sloped++;
          for (const j of [i, i + 3]) {
            const u = (b.xyz[j] - X) * dx + (b.xyz[j + 2] - Z) * dz;
            const [x, , z] = f(u, 0, 0.154);
            assert.ok(
              Math.abs(b.xyz[j + 1] - (net.height(x, z) - 0.01)) < 1e-7,
            );
          }
        }
      }
    }
  }
  assert.equal(passages, 13);
  assert.ok(sloped > 0);
  t.diagnostic(JSON.stringify({ passages, pieces, sloped }));
});

test("Felo · la cota interior de cada local es continua hasta la siguiente partición y coincide con su puerta", (t) => {
  const stats = [];
  for (const detail of [true, false]) {
    let panels = 0,
      broken = 0,
      windows = 0,
      highest = 0,
      split = 0,
      shortest = Infinity,
      worstDoor = 0,
      doorsSeen = 0;
    for (const [index, plot] of plan.plots.entries()) {
      const south = index === 1;
      const ground = south
        ? net.height(45195.9, 12144.8)
        : net.height(45255.1, 11999);
      const low = ground - (south ? 6 : 3.1),
        high = ground + (south ? plot.height - 11.7 : 4.86);
      for (const wall of shell(new Batch(), plot.outline, low, high, 0, 0)) {
        const { w, nx, f, dx, dz } = wall;
        if (south ? w < 1.6 || nx <= 0.62 : w <= 2.7 || nx <= 0.25) continue;
        const batch = new Batch();
        curtain(batch, wall, low, high, detail, south, net);
        const mesh = batch.mesh();
        const pane = mesh.geometry.getAttribute("pane");
        const doors = shopDoors(wall, net, low, high, south);
        const floors = new Map<number, number>();
        for (let j = 0; pane && j < pane.count; j += 6) {
          if (pane.getZ(j) < 0.005) continue;
          const heading = (Math.round(pane.getZ(j) * 32767) - 16000) / 4800;
          const coord = (k: number) =>
            (batch.xyz[k * 3] - 45200) * Math.cos(heading) +
            (batch.xyz[k * 3 + 2] - 11920) * Math.sin(heading);
          const start = coord(j),
            end = coord(j + 1);
          shortest = Math.min(shortest, end - start);
          const key = Math.floor((start + end) / (2 * 8.5));
          const floor =
            batch.xyz[3 * j + 1] -
            (Math.round(Math.abs(pane.getX(j)) * 32767) - 16385) / 100;
          const top =
            batch.xyz[3 * (j + 2) + 1] -
            (Math.round(Math.abs(pane.getY(j)) * 32767) - 16385) / 100;
          assert.ok(Math.abs(floor - top) < 0.010001);
          if (
            Math.floor((start + 0.0001) / 8.5) !==
            Math.floor((end - 0.0001) / 8.5)
          )
            split++;
          if (floors.has(key)) {
            const gap = Math.abs(floor - floors.get(key)!);
            highest = Math.max(highest, gap);
            if (gap > 0.001) broken++;
          } else floors.set(key, floor);
          panels++;
        }
        for (const door of doors) {
          const [x, , z] = f(door.u, 0, 0.071);
          const heading = Math.round(Math.atan2(dz, dx) * 4800) / 4800;
          const key = Math.floor(
            ((x - 45200) * Math.cos(heading) +
              (z - 11920) * Math.sin(heading)) /
              8.5,
          );
          const floor = floors.get(key);
          assert.ok(floor !== undefined);
          worstDoor = Math.max(worstDoor, Math.abs(door.floor - floor));
          doorsSeen++;
        }
        windows += floors.size;
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
    stats.push({
      detail,
      panels,
      windows,
      split,
      broken,
      shortest,
      highest,
      worstDoor,
      doorsSeen,
    });
  }
  for (const row of stats) {
    assert.equal(row.split, 0);
    assert.equal(row.broken, 0);
    assert.equal(row.highest, 0);
    assert.ok(row.shortest > 0.015 && row.worstDoor <= 0.005);
    assert.equal(row.doorsSeen, 13);
  }
  t.diagnostic(JSON.stringify(stats));
});

test("Hoya · las jardineras quedan dentro del balcón, sin cambiar al repetir la vista", () => {
  const sample = (side: number, seed: number) => {
    const b = new Batch();
    balconyTrim(b, (x, h, d) => [x, h, d], 0, 0, side, seed, 2, 1);
    return b.xyz;
  };
  let plants = 0;
  for (let i = 0; i < 64; i++) {
    const a = sample(1, i),
      b = sample(-1, i);
    assert.deepEqual(a, sample(1, i));
    assert.equal(a.length, b.length);
    if (a.length > 36) plants++;
    assert.ok(a.length / 9 <= 102);
    for (let j = 36; j < a.length; j += 3) {
      assert.ok(
        Math.abs(a[j]) < 0.95 &&
          a[j + 1] >= 0 &&
          a[j + 1] < 0.85 &&
          a[j + 2] > 0.05 &&
          a[j + 2] < 0.62,
      );
      assert.ok(b[j + 2] < -0.05 && b[j + 2] > -0.62);
    }
  }
  assert.ok(plants > 9 && plants < 32);
});

test("Hoya · la pantalla interior se conserva al alejarse y deja libres las jardineras", () => {
  let fitted = 0;
  for (let i = 0; i < 64; i++) {
    const p = (u: number, h: number, d: number) =>
      [u, h, d] as [number, number, number];
    const trim = new Batch();
    balconyTrim(trim, p, 0, 0, 1, i, 2, 1);
    const low = new Batch();
    balconyScreen(low, p, 0, 0, 1, i, 2, 1, false);
    for (const side of [-1, 1]) {
      const high = new Batch();
      balconyScreen(high, p, 0, 0, side, i, 2, 1, true);
      if (!low.xyz.length) {
        assert.equal(high.xyz.length, 0);
        continue;
      }
      if (side === 1) {
        fitted++;
        assert.deepEqual(high.xyz.slice(0, 18), low.xyz);
        assert.deepEqual(high.rgb.slice(0, 18), low.rgb);
      }
      assert.equal(trim.xyz.length, 36);
      assert.ok(high.xyz.length <= 112 * 9);
      for (let j = 0; j < high.xyz.length; j += 3) {
        const d = high.xyz[j + 2] * side;
        assert.ok(d > 0.27 && d < 0.71 && Math.abs(high.xyz[j]) < 0.98);
        assert.ok(high.xyz[j + 1] >= 0.15 && high.xyz[j + 1] < 0.84);
      }
    }
  }
  assert.ok(fitted > 12 && fitted < 28);
});

test("Alcorques · la tornillería sigue el plano inclinado sin ensanchar el marco", () => {
  const b = new Batch();
  const x = 45280,
    z = 11879;
  treeWell(b, net, x, z, false, 1, 0, 0.41, (d) => 0.08 * d);
  for (let i = 0; i < b.xyz.length; i += 3) {
    const X = b.xyz[i],
      h = b.xyz[i + 1],
      Z = b.xyz[i + 2];
    const level = h - net.height(X, Z) - 0.08 * (X - x);
    assert.ok(Math.abs(X - x) < 0.371 && Math.abs(Z - z) < 0.761);
    assert.ok(level > 0.146 && level < 0.171);
  }
});
test("Pintor Felo · el perfil plegado, la tapa exterior y los cuatro pernos quedan dentro de la zapata", () => {
  for (const [nx, nz] of [
    [0.92, 0.24],
    [-0.75, 0.41],
    [0.24, -0.81],
    [0, 1],
  ]) {
    const b = new Batch(),
      x = 45200,
      z = 12120,
      y = 160;
    columnFinish(b, x, z, y, y + 3.4, nx, nz);
    const heads = new Set<string>();
    let screws = 0,
      vertices = b.xyz.length / 3;
    for (let i = 0; i < b.xyz.length; i += 3) {
      const dx = b.xyz[i] - x,
        dz = b.xyz[i + 2] - z,
        h = b.xyz[i + 1] - y;
      const d =
        Math.abs(nx) > Math.abs(nz) ? Math.sign(nx) * dx : Math.sign(nz) * dz;
      const extent = Math.max(Math.abs(dx), Math.abs(dz));
      assert.ok(extent <= 0.171);
      if (
        Math.abs(h - 0.251) < 1e-8 &&
        Math.abs(Math.abs(dx) - 0.153) < 1e-7 &&
        Math.abs(Math.abs(dz) - 0.153) < 1e-7
      )
        heads.add(Math.sign(dx) + "/" + Math.sign(dz));
      if (Math.abs(d - 0.139) < 1e-7 && h > 0.4 && h < 0.8) screws++;
      if (h >= 1) assert.ok(extent <= 0.12001);
    }
    assert.ok(vertices <= 450);
    assert.equal(screws, 24);
    assert.equal(heads.size, 4);
  }
});

test("Pintor Felo · zapatas, colisiones y sombras se corresponden en ambas calidades", (t) => {
  let total = 0;
  for (const [index, plot] of plan.plots.entries()) {
    const axis = boulevards[2 * index];
    for (const wall of shell(new Batch(), plot.outline, 130, 180, 0, 0)) {
      if (!onShopWalk(index === 1, wall.i) || (index && wall.w >= 30)) continue;
      const posts: Barrier[] = [];
      const depth = index ? 2.67 : 2.77;
      const b = new Batch();
      entrance(b, net, wall, 160, depth, true, posts);
      const low: Barrier[] = [];
      entrance(new Batch(), net, wall, 160, depth, false, low);
      assert.deepEqual(posts, low);
      assert.ok(posts.length >= 2);
      const pos = wall.f(wall.w * 0.5, 0);
      const mid = frame({ x: pos[0], z: pos[2] }, axis);
      assert.ok(shopClearance(2 * index, mid.u, mid.q) < 1e-8);
      for (const post of posts) {
        total++;
        assert.equal(post.fixture, "column");
        assert.ok(Math.abs(net.height(post.x, post.z) - post.y) < 1e-9);
        let corners = 0;
        for (let i = 0; i < b.xyz.length; i += 3) {
          if (
            Math.abs(Math.abs(b.xyz[i] - post.x) - 0.18) < 1e-7 &&
            Math.abs(Math.abs(b.xyz[i + 2] - post.z) - 0.18) < 1e-7 &&
            Math.abs(b.xyz[i + 1] - post.y - 0.388) < 1e-7
          )
            corners++;
        }
        assert.ok(corners >= 4);
        const { u, q } = frame(post, axis);
        const strip = new Batch();
        const point = (s: number, d: number): [number, number, number] => {
          const p = at(s, d, axis);
          return [p.x, post.y, p.z];
        };
        strip.quad(
          point(u - 0.25, q - 0.25),
          point(u + 0.25, q - 0.25),
          point(u + 0.25, q + 0.25),
          point(u - 0.25, q + 0.25),
          0xffffff,
        );
        arcadePanel(
          strip,
          index * 2,
          u - 0.25,
          u + 0.25,
          q - 0.25,
          q - 0.25,
          q + 0.25,
          q + 0.25,
        );
        const mesh = strip.mesh();
        const attr = mesh.geometry.getAttribute("pavingType");
        for (let k = 0; k < 6; k++) {
          assert.ok(attr.getX(k) >= 12 && attr.getX(k) <= 18);
          assert.ok(Math.abs(strip.xyz[3 * k] - attr.getY(k) - post.x) < 1e-6);
          assert.ok(
            Math.abs(strip.xyz[3 * k + 2] - attr.getZ(k) - post.z) < 1e-6,
          );
        }
        mesh.geometry.dispose();
        mesh.material.dispose();
        for (const [i, s] of cars.entries()) {
          const centre = (0.5 - s.staticFront) * s.base;
          const c = vehicle(i, {
            x: post.x - centre - s.length / 2 - 0.2,
            z: post.z,
            yaw: 0,
          });
          c.v = 2;
          assert.equal(vehicleContact(c, post, post), undefined);
          c.x += 0.04;
          const hit = vehicleContact(c, post, post);
          assert.ok(hit && Math.abs(hit.depth - 0.02) < 1e-6);
          assert.ok(resolveContact(c, hit, c) > 1.9);
          assert.ok(c.v < 0.01);
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({ total, checks: total * cars.length }));
  assert.ok(total > 30);
});

test("Hoya · la cara interior del bordillo enlaza con las losas en los dos sentidos y rebajes", () => {
  for (const side of [-1, 1])
    for (const start of [false, true])
      for (const end of [false, true]) {
        const b = new Batch();
        const f = (
          u: number,
          d: number,
          h: number,
        ): [number, number, number] => [u, h, d];
        sidewalk(b, f, 0, 1, 5.33 * side, start, end, 4.85, true);
        for (const [u, low] of [
          [0, start],
          [1, end],
        ] as const) {
          const heights = new Set<number>();
          for (let k = 0; k < b.xyz.length; k += 3)
            if (b.xyz[k] === u && Math.abs(b.xyz[k + 2] - side * 5.62) < 1e-7)
              heights.add(b.xyz[k + 1]);
          if (low) assert.deepEqual([...heights], [lowLip]);
          else {
            assert.ok(heights.has(0.126) && heights.has(0.137));
            // Two triangles share the seam between both heights.
            assert.equal(
              b.xyz.filter(
                (n, k) =>
                  k % 3 === 0 &&
                  n === u &&
                  Math.abs(b.xyz[k + 2] - side * 5.62) < 1e-7,
              ).length,
              6,
            );
          }
        }
      }
  // The actual wall returns at the three projecting bays lie closer
  // to the street than the recessed doorways.
  assert.deepEqual(
    entranceStations.map((u) => +u.toFixed(2)),
    [30.26, 77.54, 125.03],
  );
  for (const station of entranceStations) {
    const gap = (u: number) => {
      const a = at(u, -9, homeSite);
      return wallGap(a.x, a.z);
    };
    assert.ok(gap(station) > 1.15 && gap(station - 8) < 0.45);
  }
});

test("Hoya · la piedra queda fuera del paso y se oscurece bajo el dintel en ambas orientaciones", () => {
  const width = 12;
  for (const sign of [-1, 1]) {
    const site = at(entranceStations[1], -10, homeSite);
    const base = net.height(site.x, site.z);
    const local = (
      u: number,
      h: number,
      d: number,
    ): [number, number, number] => [site.x + u - width / 2, h, site.z + d];
    for (const detail of [true, false]) {
      const b = new Batch();
      frontage(b, local, width, sign, base + 9.45, base, true, net, detail);
      assert.equal(b.xyz.length, b.rgb.length);
      const n = [0, 0],
        top = [0, 0];
      const jambs = [new Set<number>(), new Set<number>()];
      for (let j = 0; j < b.xyz.length; j += 18) {
        const a = b.xyz[j] - site.x,
          c = b.xyz[j + 3] - site.x;
        const h = b.xyz[j + 1],
          y = b.xyz[j + 7];
        if (
          Math.abs(Math.abs(a) - 1.03) > 1e-6 ||
          Math.abs(Math.abs(c) - 1.33) > 1e-6 ||
          Math.abs((b.xyz[j + 2] - site.z) * sign - 0.17) > 1e-6 ||
          y - h < 0.25 ||
          y - h > 0.6
        )
          continue;
        const k = a < 0 ? 0 : 1;
        n[k]++;
        assert.ok(a * c > 0);
        jambs[k].add(b.rgb[j + 6]);
        if (Math.abs(y - base - 2.541) < 1e-6) {
          top[k]++;
          assert.ok(b.rgb[j + 6] < 0.6 * b.rgb[j]);
          assert.equal(b.rgb[j], b.rgb[j + 15]);
          assert.equal(b.rgb[j + 6], b.rgb[j + 12]);
        }
      }
      if (detail) {
        assert.ok(n[0] >= 4 && n[0] === n[1]);
        assert.deepEqual(top, [1, 1]);
        assert.ok(jambs.every((tones) => tones.size >= 4));
      } else assert.deepEqual(n, [0, 0]);
    }
  }
});

test("Hoya · los toldos conservan su proyección al cambiar de detalle y dejan libres las entradas", (t) => {
  let shades = 0;
  for (let seed = 0; seed < 64; seed++)
    for (const row of [0, 1, 2])
      for (const side of [-1, 1]) {
        const reach = [];
        for (const detail of [true, false]) {
          const b = new Batch();
          balconyShade(
            b,
            (x, h, d) => [x, h, d],
            0,
            0,
            side,
            seed,
            4,
            row,
            detail,
          );
          if (row === 2) assert.equal(b.xyz.length, 0);
          let end = 0;
          for (let j = 0; j < b.xyz.length; j += 3) {
            const x = b.xyz[j],
              h = b.xyz[j + 1],
              d = side * b.xyz[j + 2];
            assert.ok(
              Math.abs(x) < 1.02 && h > 1 && h < 2.1 && d > -0.07 && d < 1.01,
            );
            end = Math.max(d, end);
          }
          reach.push(end);
        }
        assert.ok(Math.abs(reach[0] - reach[1]) < 0.003);
        if (reach[0]) shades++;
      }
  assert.ok(shades > 45 && shades < 112);
  t.diagnostic(JSON.stringify({ shades }));
});

test("Hoya y Felo · las juntas mantienen la estación al doblar el bisel y bajar al asfalto", (t) => {
  const hoya = new Batch(),
    mall = new Batch();
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      sidewalk(
        hoya,
        (x, d, h) => [x, h, d],
        i,
        i + 1,
        5.33 * s,
        i === 1 || i === 2,
        i === 0 || i === 1,
        4.85,
        true,
      );
  // Bus placards require a canvas. Omit only their anchor points.
  const stops = boulevards.flatMap((r) => r.stops.map((s) => at(s.u, 0, r)));
  commercialStreet(
    new T.Group(),
    mall,
    new Batch(),
    net,
    (x, z) => !stops.some((p) => p.x === x && p.z === z),
    new Batch(),
    0x343b40,
  );
  for (const b of [hoya, mall]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(b.xyz, 3));
    assert.ok(b.pavement.bind(g));
    const a = g.getAttribute("pavingType"),
      p = g.getAttribute("position");
    let faces = 0;
    const points = new Map<string, number>();
    for (let i = 0; i < a.count; i++) {
      if (a.getX(i) !== 19) continue;
      faces++;
      const station = a.getY(i),
        section = a.getZ(i);
      if (b === hoya) assert.equal(station, p.getX(i));
      assert.ok(section >= -0.6 && section < 0.3);
      // The two directions can meet at the ends. Compare joints
      // within one strip by station, width and road orientation.
      const k = [p.getX(i), p.getY(i), p.getZ(i)].join("/");
      if (points.has(k))
        assert.ok(Math.abs(points.get(k)! - station) < 0.01, k);
      points.set(k, station);
    }
    t.diagnostic(JSON.stringify({ vertices: faces, locations: points.size }));
    assert.ok(faces > 200 && points.size < 0.6 * faces);
    g.dispose();
  }
});

test("Hoya · las jardineras de barandilla se apoyan a ambos lados, sin invadir el vidrio ni coincidir con una pantalla", () => {
  const f = (u: number, h: number, d: number): [number, number, number] => [
    u,
    h,
    d,
  ];
  let total = 0;
  for (let seed = 0; seed < 128; seed++) {
    const garden = (side: number, detail: boolean) => {
      const b = new Batch();
      railGarden(b, f, 0, 0, side, seed, 2, 1, detail);
      return b.xyz;
    };
    const full = garden(1, true),
      reverse = garden(-1, true),
      small = garden(1, false);
    assert.equal(full.length, reverse.length);
    assert.equal(full.length === 0, small.length === 0);
    if (!full.length) continue;
    const screen = new Batch();
    balconyScreen(screen, f, 0, 0, 1, seed, 2, 1, true);
    assert.equal(screen.xyz.length, 0);
    assert.ok(full.length / 9 <= 150 && small.length / 9 <= 84);
    for (let i = 0; i < full.length; i += 3) {
      const [u, h, d] = full.slice(i, i + 3);
      assert.ok(
        Math.abs(u) < 0.79 && h > 0.27 && h < 1.19 && d >= 0.63 && d < 1.08,
      );
      assert.equal(reverse[i], u);
      assert.equal(reverse[i + 1], h);
      assert.equal(reverse[i + 2], -d);
    }
    assert.deepEqual(full.slice(0, 72), small.slice(0, 72));
    total++;
  }
  assert.ok(total > 16 && total < 32);
});
