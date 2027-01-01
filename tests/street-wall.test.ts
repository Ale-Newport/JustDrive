import { frame } from "../core/light-frame.ts";
import { mimosaAxis } from "../core/mimosa-grid.ts";
import { entranceTypes, entranceType } from "../apps/web/entrance.ts";
import { aggregateTile, roadAggregate } from "../apps/web/aggregate.ts";
import { violetaScene } from "../apps/web/mimosa.ts";
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Batch, building } from "../apps/web/world.ts";
import {
  StreetWalls,
  wallLayout,
  frontageSeed,
} from "../apps/web/street-wall.ts";
import { buildingHeight } from "../apps/web/skyline.ts";
import { divideWall, partyWalls } from "../apps/web/party-walls.ts";
import { hoyaBlock } from "../apps/web/hoya.ts";
import { blindSlats } from "../apps/web/facade.ts";
import { net, binary } from "./network-fixture.ts";

test("Fachadas · los vértices comparten el mismo origen, sin triángulos duplicados ni pintar la cubierta", () => {
  const b = new Batch();
  b.architecture = true;
  b.quad([0, 5, 0], [12, 5, 0], [12, 5, 3], [0, 5, 3], 0xe9dab6);
  b.quad([0, -1, 0], [12, -1, 0], [12, 5, 0], [0, 5, 0], 0xe9dab6);
  b.walls.add(18, 36, 12, 6, 4.7, 5.1);
  const mesh = b.mesh(),
    geometry = mesh.geometry;
  const walls = geometry.getAttribute("front"),
    xyz = geometry.getAttribute("position");
  assert.equal(xyz.count, 12);
  assert.ok(
    walls.array instanceof Uint16Array &&
      walls.array.byteLength === 8 * xyz.count,
  );
  for (let i = 0; i < 6; i++) assert.equal(walls.getZ(i), 0);
  for (let i = 6; i < 12; i++) {
    const encoded = walls.getX(i);
    assert.equal(encoded & 31, 2);
    assert.equal(
      (encoded >>> 15) * walls.getZ(i),
      Math.round(100 * xyz.getX(i)),
    );
    assert.equal(walls.getY(i), Math.round(100 * (5 - xyz.getY(i))));
    assert.equal(walls.getZ(i), 1200);
    assert.equal(walls.getW(i), 47 * 32 + 2);
  }
  const blank = new StreetWalls();
  for (const [end, w, h] of [
    [9, 6, 3],
    [36, 9, 3],
    [18, 3000, 6],
    [18, 5, 300],
    [18, 2, 0],
  ])
    blank.add(0, end, w, 12, h, h);
  assert.equal(blank.bind(new T.BufferGeometry()), false);
  const shader = {
    ...T.ShaderLib.lambert,
    uniforms: {},
  } as T.WebGLProgramParametersWithUniforms;
  mesh.material.onBeforeCompile(shader, {} as T.WebGLRenderer);
  assert.ok(shader.vertexShader.includes("attribute vec4 front"));
  assert.ok(
    shader.fragmentShader.indexOf("outgoingLight+=gcInterior;") >
      shader.fragmentShader.indexOf("vec3 outgoingLight"),
  );
  assert.match(mesh.material.customProgramCacheKey(), /street-walls/);
  const plain = new Batch();
  plain.architecture = true;
  plain.quad([0, 5, 0], [12, 5, 0], [12, 5, 3], [0, 5, 3], 0xe9dab6);
  const plainMesh = plain.mesh();
  assert.equal(plainMesh.geometry.getAttribute("front"), undefined);
  assert.notEqual(
    plainMesh.material.customProgramCacheKey(),
    mesh.material.customProgramCacheKey(),
  );
});
test("Fachadas · huecos completos y zócalos en la muestra de edificios de Mimosa y Hoya", (t) => {
  const layouts = new Set<number>();
  let count = 0,
    minSill = Infinity,
    low = Infinity;
  for (let x = 284; x < 290; x++)
    for (let z = 61; z < 69; z++) {
      const rows = net.palmas!.city.additions[x * 512 + z] ?? [];
      for (const raw of rows) {
        const nominal = buildingHeight(raw, net);
        for (let i = 1; i < raw.length; i += 2) {
          const j = i + 2 < raw.length ? i + 2 : 1,
            w = Math.hypot(raw[i] - raw[j], raw[i + 1] - raw[j + 1]) * 0.1;
          const { bays, height, pitch, rows, sill } = wallLayout(
            w,
            nominal,
            nominal + 0.25,
          );
          if (w < 2.8 || nominal < 2.7) continue;
          assert.ok(rows >= 1 && bays > 0 && bays <= 22 && w / bays > 2.799);
          const last = height - sill - (rows - 1) * pitch;
          minSill = Math.min(minSill, last);
          low = Math.min(low, sill - 1.6);
          assert.ok(last > 0.54 && sill >= 2.14 && height <= nominal + 0.00001);
          layouts.add(rows);
          count++;
        }
      }
    }
  t.diagnostic(JSON.stringify({ count, types: layouts.size, minSill, low }));
  assert.ok(count > 1000 && layouts.size >= 6);
  assert.equal(wallLayout(2.72, 12, 12).bays, 0);
  assert.equal(wallLayout(9, 12, 2.4).entrance, false);
  assert.equal(wallLayout(9, 2, 2).rows, 0);
});
test("Medianeras · reconoce el borde completo entre sectores, aunque cambie el sentido del contorno", () => {
  const a = [62, 0, 0, 90, 0, 90, 80, 0, 80],
    b = [93, 90, 0, 90, 80, 150, 80, 150, 0],
    same = [31, 0, 80, 90, 80, 90, 0, 0, 0],
    partial = [31, 50, 80, 85, 80, 85, 105, 50, 105];
  const rows = { 1: [a], 513: [b] };
  assert.deepEqual([...partyWalls(rows, 1).get(a)!], [1]);
  assert.deepEqual([...partyWalls(rows, 513).get(b)!], [0]);
  assert.equal(partyWalls({ 1: [a, same] }, 1).size, 0);
  const joined = partyWalls({ 1: [a, partial] }, 1);
  assert.deepEqual(joined.get(a)?.partial.get(2), [{ from: 0.5, to: 4 }]);
  assert.ok(joined.get(partial)?.has(0));
  assert.equal(partyWalls(rows, 1), partyWalls(rows, 1));
  assert.equal(frontageSeed(0, 0, 9, 0), frontageSeed(9, 0, 0, 0));
  assert.notEqual(frontageSeed(0, 0, 9, 0), frontageSeed(9, 0, 18, 0));
});

test("Medianeras · unión de vecinos, aberturas en ambos extremos y rechazo de callejones y esquinas", () => {
  const a = [96, 0, 0, 220, 0, 220, 95, 0, 95];
  const b = [40, 50, 95, 95, 95, 95, 160, 50, 160],
    c = [80, 95, 95, 167, 95, 167, 145, 95, 145],
    gap = [96, 0, 96, 220, 96, 220, 120, 0, 120],
    angle = [96, 0, 95, 100, 103, 100, 160, 0, 160],
    corner = [96, 220, 95, 300, 95, 300, 130, 220, 130];
  const city = { 0: [a] };
  for (const other of [gap, angle, corner])
    assert.equal(partyWalls(city, 0, [[other]]).size, 0);
  const m = partyWalls(city, 0, [[b, c]]);
  assert.ok(m.get(b)?.has(0) && m.get(c)?.has(0));
  const wall = m.get(a)!;
  const runs = wall.partial.get(2)!;
  assert.deepEqual(runs, [{ from: 5.3, to: 17 }]);
  assert.deepEqual(
    divideWall({ side: 2, house: 12, from: 3, to: 20 }, runs).map((p) => [
      p.from,
      p.to,
      p.solid,
    ]),
    [
      [3, 5.3, false],
      [5.3, 17, true],
      [17, 20, false],
    ],
  );
  assert.equal(partyWalls(city, 0).size, 0);
});
test("Medianeras · las franjas ciegas conservan la superficie en ambas mallas y el vidrio respeta los dos extremos", () => {
  const a = [
      93, 457000, 110000, 457220, 110000, 457220, 110095, 457000, 110095,
    ],
    b = [62, 457060, 110095, 457160, 110095, 457160, 110160, 457060, 110160];
  const shared = partyWalls({ 1: [a, b] }, 1).get(a)!;
  assert.deepEqual(shared.partial.get(2), [{ from: 6, to: 16 }]);
  for (const near of [false, true]) {
    const g = geometry(a, near, shared),
      v = g.getAttribute("position");
    let blank = 0,
      left = 0,
      right = 0;
    const attr = g.getAttribute(near ? "pane" : "front");
    for (let i = 0; i < v.count; i += 3) {
      if (v.getZ(i) < 11009.49 || v.getZ(i + 1) < 11009.49) continue;
      const min = Math.min(v.getX(i), v.getX(i + 1)),
        max = Math.max(v.getX(i), v.getX(i + 1));
      if (Math.abs(max - min - 10) < 0.005 && Math.abs(min - 45706) < 0.005)
        blank++;
      if (!attr.getZ(i)) continue;
      assert.ok(max <= 45706 || min >= 45716);
      if (max <= 45706) left++;
      else right++;
    }
    assert.equal(blank, 2);
    assert.ok(left && right);
  }
});

function geometry(raw: number[], near: boolean, shared?: ReadonlySet<number>) {
  const batch = new Batch();
  batch.architecture = true;
  building(batch, raw, net, near, shared);
  return batch.mesh().geometry;
}
test("Medianeras · se mantiene el cerramiento sin acristalar dentro del edificio adyacente", (t) => {
  const city = net.palmas!.city.additions;
  let sides = 0,
    houses = 0,
    all = 0,
    saved = 0,
    untouched = 0,
    removed = 0;
  for (let x = 284; x < 290; x++)
    for (let z = 61; z < 69; z++) {
      const k = x * 512 + z,
        shared = partyWalls(city, k);
      all += city[k]?.length ?? 0;
      for (const [raw, indices] of shared) {
        // Compare identical vertex layouts for the full edges only.
        if (!indices.size) continue;
        houses++;
        sides += indices.size;
        const before = geometry(raw, false),
          after = geometry(raw, false, new Set(indices));
        assert.deepEqual(
          before.getAttribute("position").array,
          after.getAttribute("position").array,
        );
        const front = before.getAttribute("front"),
          filtered = after.getAttribute("front");
        if (!front) continue;
        for (let i = 0; i < front.count; i += 3) {
          if (!front.getZ(i) || front.getX(i) >= 32768) continue;
          if (filtered?.getZ(i)) untouched++;
          else removed++;
        }
        const a = geometry(raw, true).getAttribute("position").count,
          b = geometry(raw, true, new Set(indices)).getAttribute(
            "position",
          ).count;
        assert.ok(a >= b);
        saved += a - b;
      }
    }
  t.diagnostic(
    JSON.stringify({ sides, houses, all, removed, untouched, saved }),
  );
  assert.ok(
    houses > 300 &&
      sides > 1200 &&
      removed > 600 &&
      untouched > 300 &&
      saved > 45000,
  );
});
test("Mimosa · el vidrio detallado conserva el edificio, la fila y el vano del nivel compacto", (t) => {
  const city = net.palmas!.city.additions;
  let panes = 0,
    houses = 0,
    facades = 0;
  for (const k of [285 * 512 + 62, 286 * 512 + 62]) {
    const shared = partyWalls(city, k);
    for (const raw of city[k] ?? []) {
      const lo = geometry(raw, false, shared.get(raw)),
        hi = geometry(raw, true, shared.get(raw));
      const front = lo.getAttribute("front"),
        pane = hi.getAttribute("pane");
      if (!front || !pane) continue;
      const keys = new Set<number>();
      for (let i = 0; i < front.count; i += 3) {
        const w = front.getZ(i) * 0.01;
        if (!w || front.getX(i) >= 32768) continue;
        const seed = front.getX(i) >> 5;
        const h = Math.floor(front.getW(i) / 32) * 0.1;
        const grid = wallLayout(w, h, h);
        for (let bay = 0; bay < grid.bays; bay++)
          for (let row = 0; row < grid.rows; row++)
            keys.add(seed + 1024 * (32 * row + bay));
        facades++;
      }
      let n = 0;
      for (let i = 0; i < pane.count; i += 3) {
        if (pane.getZ(i) < 0.005 || pane.getX(i) >= 0 || pane.getX(i) === -1)
          continue;
        const seed = Math.round(-32767 * pane.getX(i)) - 1;
        const code = Math.round(-32767 * pane.getY(i)) - 1;
        assert.ok(
          keys.has(seed + 1024 * code),
          JSON.stringify({ seed, code, wall: raw.slice(0, 3) }),
        );
        n++;
      }
      if (n) houses++;
      panes += n;
      hi.dispose();
      lo.dispose();
    }
  }
  t.diagnostic(JSON.stringify({ houses, facades, panes }));
  assert.ok(panes > 1000 && houses > 32);
});

test("Hoya · los dos niveles mantienen los mismos huecos por planta y la posición de las persianas", (t) => {
  const rows: number[][] = JSON.parse(
      new TextDecoder().decode(binary("tiles/45_11")),
    ),
    blocks = rows.filter(hoyaBlock);
  assert.equal(blocks.length, 3);
  const shutters = new Set<number>(),
    patterns = new Set<string>();
  const records = (geometry: T.BufferGeometry) => {
    const pane = geometry.getAttribute("pane"),
      v = geometry.getAttribute("position"),
      color = geometry.getAttribute("color");
    const glass = [],
      slabs = [];
    const slab = new T.Color(0xd6c6b1);
    for (let i = 0; i < v.count; i += 3) {
      const p = [v.getX(i), v.getY(i), v.getZ(i)];
      // Courtyard windows use the anonymous key. The outward-facing
      // penthouses now carry a fourth-storey room ID at both distances.
      if (
        pane?.getX(i) < 0 &&
        pane.getZ(i) > 0.005 &&
        Math.round(-32767 * pane.getY(i)) >= 97
      )
        glass.push([...p, pane.getX(i), pane.getY(i)]);
      if (
        Math.abs(color.getX(i) - slab.r) +
          Math.abs(color.getY(i) - slab.g) +
          Math.abs(color.getZ(i) - slab.b) <
        0.00001
      )
        slabs.push(p);
    }
    return { glass, slabs };
  };
  const hems = [0x48594e, 0x8e6e4f, 0x53656e].map((c) => new T.Color(c));
  // The near fabric is pleated. Its two hem corners must still agree
  // with the silhouette visible from the far side of the street.
  function tips(g: T.BufferGeometry) {
    const c = g.getAttribute("color"),
      v = g.getAttribute("position");
    let count = 0;
    const points = new Set<string>();
    for (let i = 0; i < v.count; i++)
      if (
        hems.some(
          (a) =>
            Math.abs(c.getX(i) - a.r) +
              Math.abs(c.getY(i) - a.g) +
              Math.abs(c.getZ(i) - a.b) <
            0.00001,
        )
      ) {
        count++;
        points.add([v.getX(i), v.getY(i), v.getZ(i)].join("/"));
      }
    return { count, points };
  }
  let shades = 0;
  let windows = 0,
    upper = 0,
    balconies = 0;
  for (const raw of blocks) {
    const lo = geometry(raw, false),
      hi = geometry(raw, true);
    const a = lo.getAttribute("front"),
      pane = hi.getAttribute("pane"),
      v = hi.getAttribute("position");
    const outline = tips(lo),
      folds = tips(hi);
    for (const corner of outline.points) assert.ok(folds.points.has(corner));
    assert.equal(folds.count, outline.count * 5);
    shades += outline.count / 6;
    const structural = records(lo);
    assert.deepEqual(structural, records(hi));
    upper += structural.glass.length;
    balconies += structural.slabs.length / 2;
    const expected: number[] = [],
      found: number[] = [];
    for (let i = 0; i < a.count; i += 3) {
      if (!a.getZ(i) || a.getX(i) >= 32768) continue;
      assert.ok(a.getY(i) >= 32768);
      const w = a.getZ(i) * 0.01,
        seed = a.getX(i) >> 5;
      const bays = Math.min(22, Math.floor((w + 0.002) / 2.8));
      const pattern: number[] = [];
      for (let bay = 0; bay < bays; bay++)
        for (let row = 0; row < 3; row++) {
          if (
            w > 9 &&
            row === 2 &&
            Math.abs(((bay + 0.5) * w) / bays - w / 2) - 0.97 < 1.66
          )
            continue;
          expected.push(seed + 1024 * (32 * row + bay));
          pattern.push(blindSlats(seed, bay, row));
        }
      if (pattern.length >= 3) patterns.add(pattern.join(","));
    }
    for (let i = 0; i < pane.count; i += 3) {
      if (pane.getZ(i) < 0.005 || pane.getX(i) >= 0 || pane.getX(i) === -1)
        continue;
      const seed = Math.round(-32767 * pane.getX(i)) - 1,
        code = Math.round(-32767 * pane.getY(i)) - 1;
      if (code >= 96) {
        assert.ok(code < 128);
        continue;
      }
      found.push(seed + 1024 * code);
      // Distance along the normal to the original footprint, independent
      // of the shader and the moving origin. Check all 294 balcony panes.
      const centre = new T.Vector2(
        (v.getX(i) + v.getX(i + 1)) / 2,
        (v.getZ(i) + v.getZ(i + 1)) / 2,
      );
      let recess = Infinity;
      for (let k = 1; k < raw.length; k += 2) {
        const j = k + 2 < raw.length ? k + 2 : 1;
        const a = new T.Vector2(raw[k] / 10, raw[k + 1] / 10);
        const delta = new T.Vector2(raw[j] / 10, raw[j + 1] / 10).sub(a);
        const t = centre.clone().sub(a).dot(delta) / delta.lengthSq();
        if (t >= 0 && t <= 1)
          recess = Math.min(
            recess,
            centre.distanceTo(a.addScaledVector(delta, t)),
          );
      }
      assert.ok(Math.abs(recess - 0.175) < 0.004);
      const count = blindSlats(seed, code % 32, Math.floor(code / 32));
      shutters.add(count);
      for (let j = 0; j < count; j++) {
        const index = i + 18 + j * 6;
        assert.ok(
          Math.abs(v.getY(index + 2) - v.getY(i) - (1.57 - j * 0.097)) < 0.001,
        );
      }
      windows++;
    }
    assert.deepEqual(
      expected.sort((a, b) => a - b),
      found.sort((a, b) => a - b),
    );
  }
  t.diagnostic(
    JSON.stringify({
      windows,
      upper,
      balconies,
      shades,
      positions: shutters.size,
      patterns: patterns.size,
    }),
  );
  assert.ok(shades > 0 && shades < windows / 2);
  assert.equal(windows, 294);
  assert.equal(balconies, windows);
  assert.equal(upper, 140);
  assert.equal(shutters.size, 14);
  assert.ok(patterns.size > 48);
});
test("Hoya · los seis huecos permiten llegar al vidrio sin atravesar una barandilla", (t) => {
  const blocks: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_11")),
  );
  const ray = new T.Raycaster();
  let doors = 0,
    clear = 0;
  for (const near of [false, true])
    for (const raw of blocks.filter(hoyaBlock)) {
      const g = geometry(raw, near),
        p = g.getAttribute("position"),
        pane = g.getAttribute("pane");
      const mesh = new T.Mesh(
        g,
        new T.MeshBasicMaterial({ side: T.DoubleSide }),
      );
      const point = (i: number) => new T.Vector3().fromBufferAttribute(p, i);
      for (let i = 0; i < p.count; i += 3) {
        if (pane.getX(i) !== -1 || pane.getZ(i) >= -0.005) continue;
        doors++;
        const a = point(i),
          b = point(i + 1),
          centre = a.clone().lerp(b, 0.5);
        const step = point(i + 8).lerp(point(i + 10), 0.5);
        const outward = step.clone().sub(centre).setY(0).normalize();
        assert.ok(Math.abs(centre.y - step.y - 0.032) < 0.001);
        assert.ok(p.getY(i + 2) - step.y > 2.14);
        for (const u of [0.05, 0.23, 0.77, 0.95]) {
          for (const h of [0.48, 0.91, 1.32, 1.83]) {
            const start = a
              .clone()
              .lerp(b, u)
              .setY(step.y + h)
              .addScaledVector(outward, 1.2);
            ray.set(start, outward.clone().negate());
            const hit = ray.intersectObject(mesh)[0];
            assert.ok(
              hit && Math.abs(hit.distance - 1.2) < 0.005,
              JSON.stringify({ centre, u, h, hit: hit?.distance }),
            );
            clear++;
          }
        }
      }
      mesh.material.dispose();
      g.dispose();
    }
  t.diagnostic(JSON.stringify({ doors, clear }));
  assert.equal(doors, 12);
  assert.equal(clear, 192);
});

test("Portales · altura del vidrio sobre el terreno inclinado a ambos lados de la entrada", (t) => {
  const city = net.palmas!.city.additions;
  const styles = new Array(entranceTypes.length).fill(0);
  let houses = 0,
    doors = 0,
    sloped = 0,
    low = Infinity,
    high = 0,
    worst = 0;
  for (let x = 284; x < 290; x++)
    for (let z = 61; z < 69; z++) {
      const k = x * 512 + z,
        shared = partyWalls(city, k);
      for (const raw of city[k] ?? []) {
        const g = geometry(raw, true, shared.get(raw)),
          pane = g.getAttribute("pane"),
          v = g.getAttribute("position");
        if (!pane) continue;
        let used = false;
        for (let i = 0; i < pane.count; i += 3) {
          if (
            pane.getZ(i) >= -0.005 ||
            pane.getX(i) >= 0 ||
            pane.getX(i) === -1
          )
            continue;
          doors++;
          used = true;
          const height = (j: number) => net.height(v.getX(j), v.getZ(j));
          const id = entranceType(Math.round(-pane.getX(i) * 32767) - 1);
          styles[id]++;
          const [half, bottom, top] = entranceTypes[id];
          assert.ok(
            Math.abs(
              Math.hypot(v.getX(i + 1) - v.getX(i), v.getZ(i + 1) - v.getZ(i)) -
                2 * half,
            ) < 0.005,
          );
          const y = v.getY(i);
          assert.ok(Math.abs(v.getY(i + 2) - y - top + bottom) < 0.001);
          if (Math.abs(height(i) - height(i + 1)) > 0.04) sloped++;
          low = Math.min(low, y - height(i), y - height(i + 1));
          high = Math.max(high, y - height(i), y - height(i + 1));
          worst = Math.max(
            worst,
            Math.abs(
              y -
                bottom -
                net.height(
                  0.5 * (v.getX(i) + v.getX(i + 1)),
                  0.5 * (v.getZ(i) + v.getZ(i + 1)),
                ),
            ),
          );
        }
        if (used) houses++;
      }
    }
  t.diagnostic(
    JSON.stringify({ houses, doors, styles, sloped, low, high, worst }),
  );
  assert.ok(styles.every((n) => n > 270));
  assert.ok(
    doors > 500 && sloped > 200 && low > 0.3 && high < 1.2 && worst < 0.06,
  );
});
test("Fachadas · la normal que recibe los faros apunta al exterior en ambos sentidos del contorno", () => {
  const group = new Batch();
  group.architecture = true;
  const blocks = [
    [62, 458120, 99510, 458210, 99510, 458210, 99590, 458120, 99590],
    [62, 458120, 99590, 458210, 99590, 458210, 99510, 458120, 99510],
  ];
  for (const raw of blocks) building(group, raw, net, false);
  const g = group.mesh().geometry;
  const n = g.getAttribute("normal"),
    v = g.getAttribute("position"),
    w = g.getAttribute("front");
  let checked = 0;
  for (let i = 0; i < n.count; i++) {
    if (!w.getZ(i)) continue;
    const dot =
      (v.getX(i) - 45816.5) * n.getX(i) + (v.getZ(i) - 9955) * n.getZ(i);
    assert.ok(dot > 3.9);
    checked++;
  }
  assert.equal(checked, 48);
});

test("Violeta · los peldaños quedan sobre las baldosas a ambos extremos del portal", (t) => {
  const b = new Batch();
  violetaScene(b, new Batch(), [], net, () => true, 0x47494c, 1);
  const ground = b.mesh(),
    city = net.palmas!.city.additions,
    ray = new T.Raycaster();
  const entries = new Set<number>();
  let thresholds = 0;
  let min = Infinity,
    max = 0;
  for (const k of [286 * 512 + 62, 286 * 512 + 61]) {
    const shared = partyWalls(city, k);
    for (const raw of city[k] ?? []) {
      const g = geometry(raw, true, shared.get(raw)),
        pane = g.getAttribute("pane"),
        v = g.getAttribute("position");
      if (!pane) continue;
      for (let i = 0; i < pane.count; i += 3) {
        if (pane.getZ(i) >= -0.005 || pane.getX(i) >= 0) continue;
        const seed = Math.round(-pane.getX(i) * 32767) - 1;
        const { u, q } = frame({ x: v.getX(i), z: v.getZ(i) }, mimosaAxis);
        if (u < 37 || u > 82 || Math.abs(q + 49) > 4.4) continue;
        // The top of the sill follows the glass, handle and riser.
        for (const j of [i + 20, i + 22]) {
          const p = new T.Vector3().fromBufferAttribute(v, j);
          assert.equal(p.y, v.getY(i + 18));
          ray.set(p.add(new T.Vector3(0, 1, 0)), new T.Vector3(0, -1, 0));
          const hit = ray.intersectObject(ground)[0];
          assert.ok(
            hit && hit.distance < 1.5,
            JSON.stringify({ seed, u, q, p }),
          );
          thresholds++;
          const gap = hit.distance - 1;
          min = Math.min(min, gap);
          max = Math.max(max, gap);
        }
        entries.add(seed);
      }
    }
  }
  t.diagnostic(JSON.stringify({ min, max, thresholds }));
  assert.equal(thresholds, 18);
  assert.ok(entries.has(859) && entries.has(1014));
  assert.ok(min > 0 && max < 0.17);
});
test("Árido · misma textura lineal en todos los sectores y filtrado por escala", () => {
  const a = roadAggregate(),
    data = a.image.data;
  assert.ok(data);
  assert.equal(a, roadAggregate());
  assert.deepEqual(data, aggregateTile().image.data);
  assert.equal(a.minFilter, T.LinearMipmapLinearFilter);
  assert.equal(a.generateMipmaps, true);
  assert.equal(a.wrapS, T.RepeatWrapping);
  assert.equal(a.wrapT, T.RepeatWrapping);
  assert.equal(a.colorSpace, T.NoColorSpace);
  for (let c = 0; c < 3; c++) {
    let sum = 0;
    for (let i = c; i < data.length; i += 4) sum += data[i];
    assert.ok(
      Math.abs((sum * 4) / data.length / 255 - [0.499, 0.209, 0.052][c]) <
        0.001,
    );
  }
});
