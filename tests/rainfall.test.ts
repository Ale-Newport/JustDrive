import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RainCover,
  intercepted,
  maxSpans,
  fallSpeed,
} from "../core/rainfall.ts";
import { rainfall, applyCover } from "../apps/web/weather.ts";
import { net } from "./network-fixture.ts";

const still = { x: 0, z: 0 };
test("La lluvia alcanza el tablero superior y el hueco entre las dos losas, con abrigo en los dos sentidos", () => {
  const cover = new RainCover();
  function dry(i: number, t: number) {
    const p = net.point(i, t, true);
    cover.update(net, p);
    return cover.covered(p, net.roadHeight(p, i) + 1.2, still);
  }
  for (const i of [62398, 62445])
    for (let n = 0; n < 100; n++) assert.equal(dry(i, n / 100), false);
  for (const [i, t] of [
    [84836, 0.47],
    [84836, 0.75],
    [208413, 0.52],
    [208413, 0.7],
  ]) {
    assert.ok(dry(i, t));
    assert.ok(cover.spans.length >= 2 && cover.spans.length <= maxSpans);
  }
  assert.equal(dry(84836, 0.6), false);
  assert.equal(dry(84836, 0.21), false);
  assert.equal(dry(84837, 0.42), false);
  assert.equal(dry(20021, 0.5), false);
  assert.ok(dry(84836, 0.47));
});
test("El viento inclina las trayectorias bajo la estructura sin proyectar las gotas sobre el asfalto superior", () => {
  const flat = {
    edge: 1,
    x: 0,
    z: 0,
    c: 1,
    s: 0,
    length: 40,
    half: 4,
    base: 15,
    slope: 0,
  };
  const wind = { x: 0, z: 6 };
  const y = flat.base - fallSpeed;
  assert.ok(intercepted(flat, { x: 2, z: 0 }, y, still));
  assert.equal(intercepted(flat, { x: 2, z: 0 }, y, wind), false);
  assert.ok(intercepted(flat, { x: 2, z: 8 }, y, wind));
  assert.ok(!intercepted(flat, { x: 2, z: 8 }, 16, wind));
  const slope = { ...flat, slope: 0.07 };
  assert.ok(intercepted(slope, { x: 32, z: 0 }, 16, still));
  assert.ok(!intercepted(slope, { x: 12, z: 0 }, 16, still));
  assert.ok(!intercepted(flat, { x: 41, z: 0 }, y, still));
  assert.ok(intercepted(flat, { x: 41, z: 0 }, y, { x: 6, z: 0 }));
});
test("Las partículas usan el marco de cada cámara aunque el coche siga en el mismo sitio", () => {
  const rain = rainfall();
  const cover = new RainCover();
  const p = net.point(84836, 0.47, true);
  cover.update(net, p);
  const old = cover.spans[0];
  const u = rain.material.uniforms;
  applyCover(rain, cover, still, p.x, 159, p.z);
  const q = u.originSpan.value[0].clone();
  assert.ok(Math.abs(q.x + p.x - old.x) < 0.001);
  applyCover(rain, cover, { x: 2, z: -1 }, p.x + 3, 163, p.z - 7);
  const change = u.originSpan.value[0].clone().sub(q);
  assert.deepEqual(change.toArray(), [-3, -4, 7, 0]);
  assert.deepEqual(u.air.value.toArray(), [2, -1]);
  assert.equal(u.spanCount.value, cover.spans.length);
  rain.geometry.dispose();
  rain.material.dispose();
});
