import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { disc, radius, solarHorizon, viewHorizon } from "../core/horizon.ts";
import { sunlight } from "../core/daylight.ts";
import { Ranges } from "../apps/web/horizon.ts";
test("Ocaso geométrico del disco sobre el mar y en una cresta a 200 m", () => {
  assert.equal(disc(0), 0.5);
  assert.equal(disc(-radius), 0);
  assert.equal(disc(radius), 1);
  assert.ok(Math.abs(disc(0.18) + disc(-0.18) - 1) < 1e-9);
  const p = { x: 5100, z: 1000 },
    light = { x: -1, z: 0, altitude: 4 };
  const groundHeight = (x: number) => (x === 4900 ? 25 : 0);
  const model = { groundHeight, residentHeight: () => 0 };
  const blocked = solarHorizon(model, p, 5, light);
  assert.equal(blocked.distance, 200);
  assert.equal(blocked.visible, 0);
  assert.ok(blocked.angle > 5.7 && blocked.angle < 5.72);
  assert.equal(solarHorizon(model, p, 13, light).visible, 1);
  const sea = solarHorizon(model, p, 170, { x: 1, z: 0, altitude: -0.25 });
  assert.ok(sea.angle < -0.41 && sea.visible > 0.8);
});
test("A la misma hora el terreno de Hoya recibe sombra y los dos accesos del centro comercial conservan sol", () => {
  for (const edge of [20021, 234400, -213487]) {
    const p = net.point(edge, 0.23, true);
    const at = (m: number) =>
      solarHorizon(
        net,
        p,
        net.roadHeight(p, edge) + 1.24,
        sunlight("2026-12-21", 17, m, p),
      );
    assert.equal(at(20).visible, 1);
    const cover = at(32);
    assert.equal(cover.visible, edge === 20021 ? 0 : 1);
    const partial = at(edge === 20021 ? 26 : 42);
    assert.ok(partial.visible > 0 && partial.visible < 1);
    assert.ok(
      edge === 20021 ? partial.distance < 210 : partial.distance > 16500,
    );
    assert.equal(at(47).visible, 0);
  }
});
test("El panorama cambia de una vez tras un desplazamiento y no depende de la hora", () => {
  const layer = new Ranges(net),
    p = net.point(20021, 0.23, true);
  layer.update(p, 170);
  const prev = layer.map.version;
  assert.ok(prev >= 1);
  const data = layer.map.image.data!.slice();
  for (let j = 0; j < 31; j++) layer.update({ ...p, x: p.x + 70 }, 170);
  assert.equal(layer.map.version, prev);
  assert.deepEqual(layer.map.image.data, data);
  layer.update({ ...p, x: p.x + 70 }, 170);
  assert.equal(layer.map.version, prev + 1);
  assert.notDeepEqual(layer.map.image.data, data);
  layer.map.dispose();
});
test("desde la GC-23 cada tanda reparte la vista entre costa y cumbre y conserva las 1.024 direcciones", () => {
  const local = Object.create(net) as typeof net;
  let samples = 0;
  local.residentHeight = (x, z) => {
    samples++;
    return net.residentHeight(x, z);
  };
  const layer = new Ranges(local);
  const target = { x: 46416.81, z: 11166 };
  layer.update({ x: target.x, z: target.z - 50 }, 170);
  const loads: number[] = [];
  const version = layer.map.version;
  for (let n = 0; n < 32; n++) {
    samples = 0;
    layer.update({ x: target.x, z: target.z + n / 12 }, 166);
    loads.push(samples);
    assert.equal(layer.map.version, version + Number(n === 31));
  }
  assert.ok(Math.min(...loads) > 0);
  assert.ok(
    Math.max(...loads) < 1.07 * Math.min(...loads),
    JSON.stringify(loads),
  );
  const reference = new Ranges(net);
  reference.update(target, 166);
  assert.deepEqual(layer.map.image.data, reference.map.image.data);
  reference.map.dispose();
  layer.map.dispose();
});

test("Las ramas horizontales conservan el diámetro y comparten el codo al girar hacia el cielo", async () => {
  const { branch } = await import("../apps/web/streets.ts");
  const { Batch } = await import("../apps/web/world.ts");
  const b = new Batch();
  branch(
    b,
    [
      [0, 0, 0],
      [1, 0, 0],
      [2, 1, 0],
    ],
    [0.15, 0.12, 0.06],
  );
  assert.equal(b.xyz.length, 20 * 9);
  assert.equal(b.rgb.length, b.xyz.length);
  for (let j = 0; j < 5; j++) {
    const i = j * 18,
      k = i + 90;
    assert.ok(Math.abs(Math.hypot(b.xyz[i + 1], b.xyz[i + 2]) - 0.15) < 1e-8);
    assert.deepEqual(b.xyz.slice(i + 3, i + 6), b.xyz.slice(k, k + 3));
    assert.deepEqual(b.rgb.slice(i + 3, i + 6), b.rgb.slice(k, k + 3));
    assert.ok(b.rgb[i] < b.rgb[i + 3] && b.rgb[k] > b.rgb[k + 3]);
    const q = ((j + 1) % 5) * 18;
    assert.ok(
      Math.hypot(b.xyz[i + 1] - b.xyz[q + 1], b.xyz[i + 2] - b.xyz[q + 2]) >
        0.15,
    );
  }
});

test("Hoya y Felo · el relieve de la corteza sigue el tronco y las ramas sin teñir el resto del mobiliario", async () => {
  const { Batch } = await import("../apps/web/world.ts");
  const { treeStem, branch } = await import("../apps/web/streets.ts");
  const { ShaderLib, WebGLRenderer } = await import("three");
  const b = new Batch();
  b.architecture = true;
  const sign = () => b.tri([0, 0, 0], [1, 0, 0], [1, 0, 1], 0x776451);
  sign();
  const empty = b.mesh();
  treeStem(b, [0, -0.65, 0], [0, 3.8, 0], 0.21, 41, true);
  branch(
    b,
    [
      [0, 3.8, 0],
      [1, 4, 0],
      [1.75, 5, 0],
    ],
    [0.16, 0.11, 0.04],
  );
  sign();
  const before = b.rgb.slice();
  const mesh = b.mesh(),
    colors = mesh.geometry.attributes.color.array;
  assert.equal(
    mesh.material.customProgramCacheKey(),
    empty.material.customProgramCacheKey(),
  );
  assert.deepEqual(
    Object.keys(mesh.geometry.attributes),
    Object.keys(empty.geometry.attributes),
  );
  assert.deepEqual(b.rgb, before);
  for (let i = 0; i < colors.length; i++) {
    const tagged = i % 3 === 2 && i >= 9 && i < colors.length - 9;
    assert.equal(colors[i], Math.fround(tagged ? -before[i] : before[i]));
  }
  for (const m of [mesh, empty]) {
    const src = { ...ShaderLib.lambert, uniforms: {} } as unknown as Parameters<
      typeof m.material.onBeforeCompile
    >[0];
    m.material.onBeforeCompile(src, {} as InstanceType<typeof WebGLRenderer>);
    assert.match(src.fragmentShader, /diffuseColor.b=-diffuseColor.b/);
    m.geometry.dispose();
    m.material.dispose();
  }
});

test("Las copas de Hoya atenúan la luz ambiental sin costura entre sectores y los troncos se anclan en el alcorque", async () => {
  const { canopyShade, treeStem } = await import("../apps/web/streets.ts");
  const { Batch } = await import("../apps/web/world.ts");
  const p = net.point(20021, 0.23, true);
  const x = Math.floor(p.x / 160),
    z = Math.floor(p.z / 160);
  const a = canopyShade(net, x, z)!,
    b = canopyShade(net, x, z + 1)!;
  assert.ok(a && b);
  const first = a.map.image.data!,
    next = b.map.image.data!;
  assert.ok(first.some((v) => v > 45));
  for (let j = 160; j < 256; j++)
    for (let i = 0; i < 256; i++)
      assert.equal(first[j * 256 + i], next[(j - 160) * 256 + i]);
  a.map.dispose();
  b.map.dispose();
  const create = (id: number) => {
    const props = new Batch();
    treeStem(props, [0, -0.65, 0], [0.1, 3.8, 0.14], 0.21, id, true);
    return props.xyz;
  };
  const stem = create(41);
  assert.ok(stem.every(Number.isFinite));
  assert.deepEqual(stem, create(41));
  assert.notDeepEqual(stem, create(52));
  assert.ok(
    Math.abs(Math.max(...stem.filter((_, k) => k % 3 === 1)) - 3.8) < 1e-10,
  );
});
test("Hoya · los anillos ascienden hasta las horquillas bajas y las hojas de las palmeras conservan el presupuesto de triángulos", async () => {
  const { treeStem, datePalm } = await import("../apps/web/streets.ts");
  const { Batch } = await import("../apps/web/world.ts");
  for (const detail of [false, true]) {
    const sides = detail ? 13 : 9;
    for (const rise of [1.32, 2.52, 3.01, 4.7]) {
      const tree = new Batch();
      treeStem(tree, [0, 0, 0], [0.12, rise, -0.09], 0.19, 42, detail);
      // The top fan comes first, then each pair of side faces.
      for (let j = 9 * sides; j < tree.xyz.length; j += 18) {
        assert.ok(tree.xyz[j + 1] < tree.xyz[j + 4]);
        assert.ok(tree.xyz[j + 10] > tree.xyz[j + 13]);
      }
      assert.equal(tree.rgb.length, tree.xyz.length);
      assert.ok(tree.rgb.every((v) => Number.isFinite(v) && v >= 0 && v < 1));
    }
    const palm = (id: number) => {
      const batch = new Batch();
      datePalm(batch, 0, 0, 0, 10.3, id, detail);
      assert.equal(batch.xyz.length, batch.rgb.length);
      assert.ok(batch.xyz.length / 9 <= (detail ? 2128 : 472));
      assert.ok(batch.xyz.every(Number.isFinite));
      assert.ok(batch.rgb.every((v) => Number.isFinite(v) && v >= 0 && v < 1));
      return batch.xyz;
    };
    assert.deepEqual(palm(91), palm(91));
    assert.notDeepEqual(palm(91), palm(92));
  }
});
test("Siete Palmas · la sombra de las copas usa el mismo programa al entrar en el borde del atlas", async () => {
  const { Batch } = await import("../apps/web/world.ts");
  const { DataTexture, Vector2, ShaderLib, WebGLRenderer } =
    await import("three");
  const atlas = new DataTexture();
  const shade = { map: new DataTexture(), origin: new Vector2(45200, 12160) };
  for (const road of [true, false]) {
    const stages = [undefined, shade].map((trees) => {
      const batch = new Batch(atlas);
      batch.tri([0, 0, 0], [1, 0, 0], [1, 0, 1], 0x47494c);
      if (road) batch.pavement.add(0, 9, -10, 0, 0);
      const mesh = batch.mesh(atlas, undefined, false, false, trees);
      const src = {
        ...ShaderLib.lambert,
        uniforms: {},
      } as unknown as Parameters<typeof mesh.material.onBeforeCompile>[0];
      mesh.material.onBeforeCompile(
        src,
        {} as InstanceType<typeof WebGLRenderer>,
      );
      const key = mesh.material.customProgramCacheKey();
      assert.equal(src.uniforms.gcHasCanopy.value, !!trees);
      assert.equal(src.uniforms.gcCanopy.value, trees?.map ?? atlas);
      mesh.geometry.dispose();
      mesh.material.dispose();
      return [key, src.vertexShader, src.fragmentShader];
    });
    assert.deepEqual(stages[0], stages[1]);
  }
  atlas.dispose();
  shade.map.dispose();
});

test("Disco solar · se evita recorrer el terreno de noche y la consulta de la cresta conserva el origen", () => {
  let reads = 0;
  const groundHeight = (x: number) => {
    reads++;
    return x === 4900 ? 25 : 0;
  };
  const net = { groundHeight, residentHeight: groundHeight };
  const p = { x: 5100, z: 1000 },
    sun = { x: -1, z: 0, altitude: -13 };
  const dark = viewHorizon(net, p, 5, sun);
  assert.equal(dark.visible, 0);
  assert.equal(reads, 0);
  p.x += 50;
  sun.x = 1;
  assert.equal(dark.distance, 200);
  assert.ok(reads > 0);
  const once = reads;
  assert.ok(dark.angle > 5.7);
  assert.equal(reads, once);
  for (const eye of [-5, 0, 1.3, 170, 1900])
    for (const altitude of [-10, -1.3, -0.56, -radius, -0.2, 0, 3, 15]) {
      const source = { ...sun, altitude };
      const expected = solarHorizon(net, p, eye, source);
      const actual = viewHorizon(net, p, eye, source);
      assert.deepEqual({ ...actual }, expected);
    }
});
