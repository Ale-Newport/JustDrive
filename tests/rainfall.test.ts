import { Wipers } from "../core/wipers.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RainCover,
  glassCover,
  intercepted,
  maxSpans,
  fallSpeed,
} from "../core/rainfall.ts";
import { rainfall, applyCover, windscreen } from "../apps/web/weather.ts";
import { doorCover, pane } from "../apps/web/door-glass.ts";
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

test("La junta y los tableros solapados solo cubren su fracción de cada tercio del cristal", () => {
  const cover = (x: number, half: number) => ({
    edge: 1,
    x: 0,
    z: x,
    c: 1,
    s: 0,
    length: 40,
    half,
    base: 13.8,
    slope: 0,
  });
  const left = cover(-0.55, 0.275),
    right = cover(0.55, 0.275);
  const sample = (spans: RainCover["spans"], wind = still) =>
    glassCover(spans, { x: 4, z: 0 }, 1, 0, 1, wind);
  assert.deepEqual(sample([left, right, left]), [1, 0, 1]);
  assert.deepEqual(sample([left], { x: 0, z: 1.1 }), [0, 0, 1]);
  const joined = sample([cover(-0.5, 0.5), cover(-0.25, 0.25)]);
  assert.ok(
    joined[0] === 1 && Math.abs(joined[1] - 0.5) < 1e-10 && joined[2] === 0,
  );
  assert.deepEqual(
    glassCover([], net.point(839, 0.5), 1, 0, 2, still, net.portals, 839),
    [1, 1, 1],
  );
});

test("GC-23 · el barrido de la luna bajo Cronista Martín Moreno concuerda con las trayectorias de lluvia", (t) => {
  const cover = new RainCover();
  let checks = 0,
    partial = 0,
    peak = 0,
    maxError = 0;
  for (const i of [84836, 208413, 62398, 62445])
    for (const wind of [still, { x: 3, z: -5 }, { x: -4, z: 7 }]) {
      for (let j = 0; j <= 600; j++) {
        const p = net.point(i, j / 600, true),
          h = net.roadHeight(p, i) + 1.2;
        cover.update(net, p);
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw);
        const glass = glassCover(cover.spans, p, c, s, h, wind);
        const reverse = glassCover(cover.spans, p, -c, -s, h, wind);
        for (const [k, value] of glass.entries()) {
          assert.ok(Math.abs(value - reverse[2 - k]) < 1e-9);
          if (i === 62398 || i === 62445) assert.equal(value, 0);
          if (value > 0 && value < 1) partial++;
          if ((value > 0 && value < 1) || j % 37 === 0) {
            let dark = 0;
            for (let l = 0; l < 500; l++) {
              const q = (k - 1 + (l + 0.5) / 500 - 0.5) * 0.55;
              dark += Number(
                cover.covered({ x: p.x - q * s, z: p.z + q * c }, h, wind),
              );
            }
            maxError = Math.max(maxError, Math.abs(value - dark / 500));
          }
          checks++;
        }
        peak = Math.max(peak, Math.abs(glass[0] - glass[2]));
      }
    }
  t.diagnostic(JSON.stringify({ checks, partial, peak, maxError }));
  assert.ok(maxError < 0.0021 && peak > 0.8 && partial > 10);
});

test("Una boca oblicua moja primero el lado expuesto y el barrido no cambia de fase al salir de la cubierta", () => {
  const p = net.point(5081, 0),
    yaw = p.yaw + 0.67,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const cover = glassCover([], p, c, s, 0, still, net.portals, 5081);
  assert.ok(Math.abs(cover[0] - cover[2]) > 0.25);
  for (const [i, x] of cover.entries()) {
    let mean = 0;
    for (let j = 0; j < 800; j++) {
      const q = (i - 1 + (j + 0.5) / 800 - 0.5) * 0.55;
      mean += 1 - net.portals.glass({ x: p.x - q * s, z: p.z + q * c }, -65726);
    }
    assert.ok(Math.abs(x - mean / 800) < 0.00001);
  }
  const history = (hz: number) => {
    const w = new Wipers(),
      reference = new Wipers();
    for (let j = 0; j <= 4 * hz; j++) {
      w.update(j / hz, true, [1, 0.5, 0], 9, 2, 1, 1, 1);
      reference.update(j / hz, true, 0.5, 9, 2, 1);
      assert.equal(w.angle, reference.angle);
      assert.equal(w.soak, reference.soak);
    }
    assert.ok(
      w.leftSoak === 0 &&
        w.rightSoak === 1 &&
        w.leftMist === 0 &&
        w.rightMist > 0.99 &&
        w.leftSheltered > 3.9 &&
        w.rightSheltered === 0,
    );
    w.update(4.5, true, [0, 0, 0], 9, 2, 0);
    const area = w.leftSoak;
    assert.ok(area > 0.5 && area < 0.6 && w.leftSheltered === 0);
    w.update(0, false, [0, 1, 1], 0, 0);
    assert.deepEqual(
      [w.leftSoak, w.soak, w.rightSoak, w.rightMist],
      [1, 0, 0, 0],
    );
    return area;
  };
  assert.equal(history(30), history(120));
});

test("Las dos ventanillas toman la lluvia por separado detrás de la luna, sin barrido de las escobillas", () => {
  const car = { x: 0, z: 0 };
  const span = {
    edge: 1,
    x: -2,
    z: -0.78,
    c: 1,
    s: 0,
    length: 4,
    half: 0.35,
    base: 13.8,
    slope: 0,
  };
  const sample = (wind = still) => doorCover([span], car, 1, 0, 1, wind);
  assert.deepEqual(sample(), [1, 0]);
  assert.deepEqual(sample({ x: 0, z: 1.56 }), [0, 1]);
  assert.deepEqual(doorCover([span], car, -1, 0, 1, still), [0, 1]);
  const opening = pane.front - pane.foot * pane.rise;
  const rear = { ...span, length: 2 + 0.7 - (opening + pane.rear) * 0.5 };
  const partial = doorCover([rear, rear], car, 1, 0, 1, still);
  assert.ok(Math.abs(partial[0] - 0.5) < 1e-10 && partial[1] === 0);
  for (const active of [true, false]) {
    const m = new Wipers();
    const update = (t: number) =>
      m.update(t, active, false, 5, 0, 0, 0, 0, sample());
    update(0);
    assert.equal(m.doorLeft, 0);
    assert.equal(m.doorRight, 1);
    m.update(0.5, active, true, 5, 0, 0, 0, 0, [0, 1]);
    assert.ok(m.doorLeft > 0.5 && m.doorRight < 1 && m.doorRight > 0.9);
    update(0.1);
    assert.equal(m.doorLeft, 0);
    assert.equal(m.doorRight, 1);
  }
});

test("Las ventanillas de calidad baja terminan en los pilares y comparten el agua con el pase HDR", () => {
  const mesh = windscreen();
  const hdr = windscreen(false);
  assert.equal(hdr.children.length, 0);
  const sides = mesh.children[0] as typeof mesh;
  const v = sides.geometry.attributes.position;
  assert.equal(v.count, 8);
  assert.equal(sides.material.depthWrite, false);
  assert.equal(sides.material.uniforms, mesh.material.uniforms);
  for (let i = 0; i < 8; i++) {
    const h = v.getY(i) - pane.foot;
    assert.ok(
      Math.abs(Math.abs(v.getX(i)) + h * pane.slope - pane.half) < 1e-6,
    );
    assert.ok(
      Math.abs(
        v.getZ(i) - (i % 2 === 0 ? pane.front + h * pane.rise : pane.rear),
      ) < 1e-6,
    );
  }
  for (const glass of [mesh, hdr, sides]) {
    glass.geometry.dispose();
    glass.material.dispose();
  }
});

test("Los espejos siguen el abrigo de sus carcasas con independencia de las puertas y del barrido", () => {
  for (const frequency of [15, 30, 120]) {
    const w = new Wipers();
    w.update(0, false, 0, 10, 0, 0, 0, 0, [0, 1], [1, 0]);
    assert.deepEqual(
      [w.doorLeft, w.doorRight, w.mirrorLeft, w.mirrorRight],
      [1, 0, 0, 1],
    );
    for (let i = 1; i <= frequency * 3; i++)
      w.update(i / frequency, true, 0, 10, 0, 0, 0, 0, [0, 1], [0, 1]);
    assert.ok(Math.abs(w.mirrorLeft - (1 - Math.exp(-3 * 1.52))) < 1e-10);
    assert.ok(Math.abs(w.mirrorRight - Math.exp(-3 * 0.133)) < 1e-10);
    assert.equal(w.doorRight, 0);
    w.update(0, true, 0, 10, 0, 0, 0, 0, [1, 1], [1, 0.5]);
    assert.deepEqual([w.mirrorLeft, w.mirrorRight], [0, 0.5]);
  }
});
