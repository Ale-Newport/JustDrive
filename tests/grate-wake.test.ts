import test from "node:test";
import assert from "node:assert/strict";
import { homeSite, homeDrains, centralDrains } from "../core/home.ts";
import { mallGrates } from "../core/mall.ts";
import { at } from "../core/light-frame.ts";
import { grateGrid } from "../core/grate-grid.ts";
import { WheelWake } from "../core/wheel-wake.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { net } from "./network-fixture.ts";

function targets() {
  const local = ([u, q]: number[]) => at(u, q, homeSite);
  const world = ([x, z]: number[]) => ({ x, z });
  return [...homeDrains, ...centralDrains, ...mallGrates].map((m) => {
    const f = mallGrates.includes(m) ? world : local;
    const a = f(m.a),
      b = f(m.b);
    return {
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      yaw: Math.atan2(b.z - a.z, b.x - a.x),
      area: Math.hypot(b.x - a.x, b.z - a.z) * m.width,
    };
  });
}
test("Hoya y Felo · el recorte de todas las rejillas conserva el área de metal al girar y cambiar de resolución", () => {
  const drains = targets();
  assert.equal(drains.length, 57);
  const area = drains.reduce((sum, d) => sum + d.area, 0);
  for (const n of [8, 16, 32]) {
    const grid = grateGrid(n, (i, j) => i + j * 4194304);
    let total = 0;
    for (const share of grid.values()) {
      assert.ok(share > 0 && share <= 1);
      total += share / (n * n);
    }
    assert.ok(Math.abs(total - area) < 1e-7, String(total - area));
  }
});

test("Al pasar sobre una rejilla entera entre dos muestras se conserva el drenaje, incluso marcha atrás", (t) => {
  let largest = 0,
    probes = 0;
  for (const origin of targets())
    for (const direction of [1, -1]) {
      const film = [10, 30, 120].map((hz) => {
        const w = new WheelWake(0.101);
        for (let i = 0; i <= hz * 0.4; i++) {
          const time = i / hz;
          const p = at(14 * direction * (time - 0.15), 0, origin);
          w.begin(time, p.x, p.z, 90);
          w.stamp(0, p.x, p.z, 90, 0.22, 14 * direction, 1, 1, 0, 0, true);
        }
        return w;
      });
      let outside = 0,
        centre = 0;
      for (let i = -16; i <= 16; i++) {
        const p = at(i / 20, 0, origin);
        const [a, b, c] = film.map((w) => w.sample(p.x, p.z));
        largest = Math.max(largest, Math.abs(a - c), Math.abs(b - c));
        if (!i) centre = c;
        if (i === 15) outside = c;
        probes++;
      }
      assert.ok(centre > 0.11 && centre < 0.21 && outside > 2 * centre);
    }
  t.diagnostic(JSON.stringify({ largest, probes }));
  assert.ok(largest < 1e-7);
});

test("La red selecciona la rejilla de cada calle y cada contacto la aplica una sola vez", () => {
  for (const [edge, origin] of [
    [20018, targets()[4]],
    [19417, targets()[31]],
  ] as const) {
    const spec = cars[0];
    const c = vehicle(0, origin);
    c.v = 14;
    const film = new WheelWake(0.101);
    let hit = false;
    for (let i = 0; i <= 12; i++) {
      const front = (1 - spec.staticFront) * spec.base;
      const p = at(14 * (i / 30 - 0.2) - front, -spec.track / 2, origin);
      c.x = p.x;
      c.z = p.z;
      const road = net.contactPlane(c, edge, spec);
      assert.equal(road.mappedDrains, true);
      if (road.patches?.[1].drainShare === 1) hit = true;
      for (let j = 0; j < c.tyres.length; j++)
        c.tyres[j].load =
          j === 1 ? (spec.mass * 9.81 * spec.staticFront) / 2 : 0;
      film.step(net, c, edge, road, i / 30, []);
    }
    const a = film.sample(origin.x, origin.z);
    const p = at(0.8, 0, origin);
    const b = film.sample(p.x, p.z);
    assert.ok(
      hit && a > 0.13 && a < 0.21 && b > 2 * a,
      JSON.stringify({ edge, hit, a, b }),
    );
  }
});

test("Un minuto en curva con agua · la rejilla reaparece en cada vuelta sin acumular huellas fuera del radio", (t) => {
  const origin = targets()[2],
    radius = 18,
    speed = 12;
  const films = [10, 30, 120].map((hz) => ({
    w: new WheelWake(0.101),
    stride: 120 / hz,
  }));
  let max = 0,
    peakCells = 0,
    probes = 0;
  for (let i = 0; i <= 7200; i++) {
    const time = i / 120;
    const pos = (back: number, r: number) => {
      const a = (speed * time - back) / radius;
      return at(r * Math.sin(a), radius - r * Math.cos(a), origin);
    };
    const p = pos(0, radius);
    const angle = origin.yaw + (speed * time) / radius;
    for (const { w, stride } of films)
      if (!(i % stride)) {
        w.begin(time, p.x, p.z, 90);
        w.stamp(
          0,
          p.x,
          p.z,
          90,
          0.22,
          speed,
          1,
          1,
          speed * Math.cos(angle),
          speed * Math.sin(angle),
          true,
        );
        peakCells = Math.max(peakCells, w.size);
      }
    if (i > 120 && i % 12 === 0) {
      for (const back of [0.2, 1.1, 3.8, 8, 11])
        for (const offset of [-0.11, -0.06, 0, 0.06, 0.11]) {
          const a = pos(back, radius + offset);
          const [x, y, z] = films.map(({ w }) => w.sample(a.x, a.z));
          max = Math.max(max, Math.abs(x - z), Math.abs(y - z));
          probes++;
        }
    }
  }
  t.diagnostic(JSON.stringify({ max, probes, peakCells }));
  assert.ok(max < 0.001 && peakCells < 2600);
});
