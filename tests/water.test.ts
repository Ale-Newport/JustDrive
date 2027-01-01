import { boulevards } from "../core/mall.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, cars, vehicle, restoreVehicle } from "../core/vehicle.ts";
import { Wipers, cycle, sweepLimit, sweepBase } from "../core/wipers.ts";
import { WheelWake } from "../core/wheel-wake.ts";
import { footprintScale } from "../core/paint-area.ts";
import {
  filmDepth,
  footprintPond,
  waterContact,
  wheelFilm,
  pond,
} from "../core/water.ts";
import { net } from "./network-fixture.ts";
import { frame, at } from "../core/light-frame.ts";
import { homeSite, homeLines, homePaint } from "../core/home.ts";
import homes from "../core/homes.json";
import { blindSlats } from "../apps/web/facade.ts";
import { Batch } from "../apps/web/world.ts";
import { roofDetails, setback, hoyaBlock } from "../apps/web/hoya.ts";
import { Bus, avenuePaths, busBody } from "../core/transit.ts";
import { CoachWheel, coachRim } from "../apps/web/coach-wheel.ts";
import * as T from "three";
import { Spray } from "../apps/web/spray.ts";

const brake = { steer: 0, hand: false, gas: 0, clutch: 1, brake: 1 };
const p = at(10, 1.43, homeSite);
function stop(index: number, speed: number, mm: number) {
  const c = vehicle(index, p);
  c.v = speed / 3.6;
  c.gear = 0;
  c.on = false;
  let peak = 0,
    n = 0;
  while (c.v > 0.03 && n++ < 2000) {
    advance(c, brake, 0, mm >= 0, false, false, undefined, mm);
    let lift = 0;
    for (const t of c.tyres) {
      assert.ok(t.waterLoad >= 0 && t.waterLoad <= 0.75 * t.load);
      assert.ok(Math.hypot(t.force, t.lateral) <= t.load * t.grip + 1e-5);
      lift += t.waterLoad;
    }
    peak = Math.max(peak, lift / (9.81 * cars[index].mass));
  }
  assert.ok(n < 2000);
  return [c.dist, peak, n / 120];
}
test("Frenada de doce vehículos en llano con la misma entrada y cinco estados del firme", () => {
  for (let i = 0; i < cars.length; i++) {
    let last = 0;
    for (const speed of [30, 50, 90, 120]) {
      const table = [-1, 0, 1, 2, 3].map((mm) => stop(i, speed, mm));
      for (let j = 1; j < table.length; j++) {
        assert.ok(
          table[j][0] > table[j - 1][0],
          JSON.stringify({ i, speed, table }),
        );
        if (j > 1) assert.ok(table[j][1] > table[j - 1][1]);
      }
      assert.equal(table[1][1], 0);
      assert.ok(table[4][1] > last);
      last = table[4][1];
      if (!i)
        console.log(
          "Compacto",
          speed,
          table
            .map(([d, p]) => d.toFixed(2) + "/" + (100 * p).toFixed(1))
            .join(" "),
        );
    }
  }
});
test("La lámina se reduce en pendientes y bajo cubierta y permanece fija en el mundo", () => {
  const { x, z } = p;
  const full = filmDepth(3, 1, "asphalt", 0, 0, x, z);
  assert.ok(full > 0 && full <= 3 && pond(x, z) >= 0 && pond(x, z) <= 1);
  assert.equal(full, filmDepth(5, 1, "asphalt", 0, 0, x, z));
  assert.equal(filmDepth(3, 0, "paint", 0, 0, x, z), 0);
  assert.equal(filmDepth(NaN, 1, "asphalt", 0, 0, x, z), 0);
  for (const [g, b] of [
    [-0.1, 0],
    [0.04, -0.03],
    [0, 0.02],
  ])
    assert.ok(filmDepth(3, 1, "asphalt", g, b, x, z) < full);
  assert.ok(filmDepth(3, 1, "gravel", 0, 0, x, z) < full);
  for (const contact of [
    waterContact(0, 3200, 0.2, 900, 2),
    waterContact(3200, 3200, 0.2, 0, 2),
  ])
    assert.deepEqual(contact, { lift: 0, drag: 0 });
  assert.ok(
    waterContact(3200, 3200, 0.2, 900, 2).lift >
      waterContact(3200, 3200, 0.18, 900, 2).lift,
  );
  const c = vehicle(0, net.point(7892, 0, true));
  const plane = net.contactPlane(c, 56649, cars[0]);
  c.v = 21;
  advance(c, brake, plane, true, false, false, undefined, 3);
  assert.ok(c.tyres.every((w) => w.waterDrag > 0));
  for (let i = 0; i < 2; i++) {
    const patch = plane.patches![i];
    assert.ok(c.tyres[i].film <= 3 * patch.rain! && patch.rain! < 1);
  }
  advance(c, brake, plane, false, false, false, undefined, 3);
  assert.ok(c.tyres.every((w) => !w.waterLoad && !w.film && !w.waterDrag));
});
test("Hoya y Felo · el agua sobre la huella girada se aproxima a una integral de 32 × 32 puntos", (t) => {
  let n = 0,
    error = 0,
    center = 0,
    max = 0,
    pointMax = 0;
  const N = 32;
  for (const axis of [homeSite, boulevards[0]])
    for (let k = 0; k < 37; k++)
      for (const { tread } of [...cars, busBody])
        for (const scale of [0.7, 1, 1.3]) {
          const p = at(10 + k * 0.58, 1.56, axis);
          p.yaw += 0.5 * Math.sin(k);
          let total = 0;
          for (let i = 0; i < N; i++)
            for (let j = 0; j < N; j++) {
              const { x, z } = at(
                tread * 0.7 * scale * ((i + 0.5) / N - 0.5),
                tread * ((j + 0.5) / N - 0.5),
                p,
              );
              total += pond(x, z);
            }
          const ref = total / N ** 2;
          const d = Math.abs(
            footprintPond(p.x, p.z, p.yaw, tread, scale) - ref,
          );
          const point = Math.abs(pond(p.x, p.z) - ref);
          max = Math.max(max, d);
          pointMax = Math.max(pointMax, point);
          error += d;
          center += point;
          n++;
        }
  t.diagnostic(
    JSON.stringify({ n, mean: error / n, center: center / n, max, pointMax }),
  );
  assert.ok(error < center * 0.02 && max < 0.0007);
});

test("Al frenar en curva cada neumático usa su propia carga y ángulo en la lámina de agua", () => {
  for (const [index, s] of cars.entries()) {
    const car = vehicle(index, p);
    car.v = 9;
    for (const w of car.tyres) w.omega = car.v / s.wheel;
    const patch = {
      height: 0,
      material: "asphalt" as const,
      grade: 0.012,
      bank: -0.014,
      rain: 0.72,
      drainShare: 0.36,
    };
    const plane = {
      grade: 0.028,
      bank: -0.016,
      twist: 0,
      patches: [patch, patch, patch, patch],
    };
    const before = { ...p };
    for (let i = 0; i < 36; i++) {
      const { x, z, yaw } = car;
      Object.assign(before, { x, z, yaw });
      advance(
        car,
        { ...brake, brake: 0.52, steer: 0.25 },
        plane,
        true,
        false,
        false,
        undefined,
        3,
      );
      for (const [j, w] of car.tyres.entries()) {
        const pos = at(
          ((j < 2 ? 1 : 0) - s.staticFront) * s.base,
          (j % 2 ? 0.5 : -0.5) * s.track,
          before,
        );
        const scale = footprintScale(
          w.load,
          (s.mass * 9.81 * (j < 2 ? s.staticFront : 1 - s.staticFront)) / 2,
        );
        const avg = footprintPond(pos.x, pos.z, yaw + w.steer, s.tread, scale);
        const expected =
          ((3 * 0.72 * (0.51 + 0.49 * avg)) / (1 + 6 * 0.05)) *
          (1 - 0.65 * 0.36);
        assert.ok(Math.abs(w.film - expected) < 1e-8);
        assert.ok(w.waterDrag > 0 && w.waterLoad > 0);
        assert.equal(
          wheelFilm(
            3,
            { ...patch, rain: 0 },
            0,
            0,
            pos.x,
            pos.z,
            yaw,
            s.tread,
            scale,
          ),
          0,
        );
      }
    }
    assert.ok(
      car.tyres[1].steer > car.tyres[0].steer && car.tyres[0].steer > 0,
    );
    assert.ok(car.v < 8.9);
  }
});

test("Agua en dos ruedas produce un momento, frena en reversa y se reproduce desde el historial", () => {
  const ground = {
    bank: 0,
    twist: 0,
    grade: 0,
    patches: [1, 0, 1, 0].map((rain) => ({
      material: "asphalt" as const,
      rain,
      height: 0,
    })),
  };
  for (const sign of [-1, 1]) {
    const c = vehicle(0, p);
    c.v = sign * 13;
    c.gear = 0;
    const run = (v: typeof c) =>
      advance(
        v,
        { ...brake, brake: 0 },
        ground,
        true,
        false,
        false,
        undefined,
        3,
      );
    run(c);
    assert.ok(Math.abs(c.v) < 13 && c.spin * sign < 0);
    assert.ok(c.tyres[0].film > 0 && !c.tyres[1].film);
    const copy = restoreVehicle(structuredClone(c));
    for (let i = 0; i < 42; i++) {
      run(copy);
      run(c);
    }
    assert.deepEqual(copy, c);
  }
});
test("Conmutación, estacionamiento automático y secado progresivo del parabrisas", () => {
  const w = new Wipers();
  const go = (t: number, switchOn: boolean, tunnel = false) =>
    w.update(t, switchOn, tunnel, 20, 1);
  go(20, false);
  go(44, true);
  assert.equal(w.angle, sweepBase);
  assert.equal(w.previous, -1);
  go(44 + cycle / 2, false);
  assert.ok(Math.abs(w.angle - sweepBase - sweepLimit) < 1e-8);
  go(44 + cycle * 0.81, false);
  assert.ok(w.angle > sweepBase);
  go(44 + cycle + 0.03, false);
  assert.equal(w.angle, sweepBase);
  assert.ok(Math.abs(w.idle - 0.03) < 1e-8);
  go(47, true);
  assert.ok(w.previous > 1);
  go(47.12, true, true);
  const before = w.soak;
  go(49, true, true);
  assert.ok(w.soak < before && before < 1 && w.soak > 0.35);
  go(50, true);
  assert.ok(w.soak > 0.85);
  go(0, false);
  assert.equal(w.phase, 0);
  assert.equal(w.previous, -1);
});
test("El aerosol se desprende de las ruedas, cae y no salta al rebobinar", () => {
  const mist = new Spray(),
    v = { x: 2, z: 1 };
  mist.begin(0, v, 720, 1);
  assert.equal(mist.end(true), 0);
  assert.ok(mist.mesh.visible);
  assert.equal(mist.mesh.geometry.drawRange.count, 0);
  mist.begin(0.1, v, 720, 1);
  mist.emit(net, p, 20021, 0, 0, 3);
  assert.equal(mist.end(), 0);
  assert.equal(mist.mesh.visible, false);
  mist.emit(net, p, 20021, 0, 14, 2);
  const initial = mist.end();
  assert.ok(initial > 30);
  const pos = mist.mesh.geometry.getAttribute("position");
  const x = pos.getX(0),
    y = pos.getY(0);
  mist.begin(0.16, v, 720, 1);
  mist.end();
  assert.ok(pos.getY(0) > y && pos.getX(0) !== x);
  mist.begin(0.82, v, 720, 1);
  assert.equal(mist.end(), 0);
  mist.begin(0.92, v, 720, 1);
  mist.emit(net, p, 20021, 0, -12, 2);
  assert.ok(mist.end() > 0);
  mist.begin(0.1, v, 720, 1);
  assert.equal(mist.end(), 0);
  mist.mesh.material.dispose();
  mist.mesh.geometry.dispose();
});
test("La rueda de la guagua conserva radio y gálibo, con flanco curvo y cuatro canales", () => {
  const wheel = new CoachWheel(coachRim());
  const bounds = new T.Box3().setFromObject(wheel);
  assert.ok(
    Math.abs(bounds.max.y - busBody.wheel) < 0.0001 &&
      Math.abs(bounds.min.z + busBody.wheel) < 0.0001,
  );
  assert.ok(bounds.max.x + busBody.track / 2 < busBody.width / 2);
  // Inspect the actual sidewall vertices at the top seam, before loading.
  const tread = wheel.casing.geometry.getAttribute("position");
  let channels = 0;
  let previous = 0;
  for (let i = 0; i < tread.count && Math.abs(tread.getZ(i)) < 1e-6; i++) {
    const r = tread.getY(i);
    if (
      Math.abs(tread.getX(i)) < 0.1 &&
      r < busBody.wheel - 0.007 &&
      previous > busBody.wheel - 0.004
    )
      channels++;
    previous = r;
  }
  assert.equal(channels, 4);
  assert.ok(Math.abs(tread.getY(0) - 0.292) < 1e-6);
  wheel.traverse((piece) => {
    if (piece instanceof T.Mesh) {
      piece.geometry.dispose();
      piece.material.map?.dispose();
      piece.material.dispose();
    }
  });
});

test("La guagua desprende agua por cuatro ruedas con deriva independiente del ritmo de dibujo", (t) => {
  const path = avenuePaths(net)[0];
  const coach = new Bus(path, 18, 8.9).actor;
  const wind = { x: 3, z: -2 };
  function trail(steps: number) {
    const cloud = new Spray();
    cloud.begin(0, wind, 720, 1);
    cloud.begin(0.1, wind, 720, 1);
    cloud.emitCoach(net, coach, 0);
    cloud.emitCoach(net, { ...coach, v: 0 }, 3);
    assert.equal(cloud.end(), 0);
    cloud.emitCoach(net, { ...coach, steer: 0.14 }, 3);
    const n = cloud.end();
    assert.ok(n > 24);
    const pos = cloud.mesh.geometry.getAttribute("position");
    const quadrants = new Set();
    for (let j = 0; j < n; j++) {
      const { u, q } = frame({ x: pos.getX(j), z: pos.getZ(j) }, coach);
      quadrants.add(Math.sign(u) * 2 + Math.sign(q));
      assert.ok(Math.abs(q) > 0.88 && Math.abs(q) < 1.86 && Math.abs(u) > 1);
    }
    assert.equal(quadrants.size, 4);
    for (let i = 1; i <= steps; i++)
      cloud.begin(0.1 + (0.08 * i) / steps, wind, 720, 1);
    const live = cloud.end();
    const data = Array.from(pos.array.slice(0, live * 3));
    cloud.begin(0.89, wind, 720, 1);
    assert.equal(cloud.end(), 0);
    cloud.mesh.geometry.dispose();
    cloud.mesh.material.dispose();
    return data;
  }
  const whole = trail(1);
  t.diagnostic(JSON.stringify({ live: whole.length / 3 }));
  assert.ok(whole.length > 12);
  assert.deepEqual(trail(8), whole);
});

test("Felo Monzón · el agua en suspensión queda sobre el carril y las escobillas siguen limpiando la luna", (t) => {
  const axis = boulevards[0];
  function run(hz: number, mm = 3, wind = 0, speed = 8.9) {
    const bus = new Bus(avenuePaths(net)[0], 18, speed).actor;
    const cloud = new Spray(),
      motor = new Wipers();
    const atRoad = (t: number, d = 0, q = 0) =>
      at(axis.length - 60 + speed * t + d, 1.56 + q, axis);
    const air = { x: -Math.sin(axis.yaw) * wind, z: Math.cos(axis.yaw) * wind };
    const read = (t: number, d: number, q = 0, y = 0) => {
      const p = atRoad(t, d, q);
      return cloud.exposure(p.x, p.z, net.roadHeight(p, 19417) + y);
    };
    let close = 0,
      adjacent = 0,
      far = 0;
    for (let j = 0; j <= hz * 3; j++) {
      const time = j / hz;
      cloud.begin(time, air, 720, 1);
      cloud.emitCoach(
        net,
        { ...bus, ...atRoad(time, 12.8), edge: 19417, v: speed, steer: 0 },
        mm,
      );
      const v = read(time, 0.7);
      close = Math.max(close, v);
      adjacent = Math.max(adjacent, read(time, 0.7, 3.2));
      far = Math.max(far, read(time, -15.5));
      assert.equal(read(time, 0.7, 0, 6), 0);
      motor.update(time, true, false, speed, wind, v);
    }
    const wet = motor.mist;
    motor.update(3.47, true, true, speed, wind, 1);
    assert.ok(motor.mist <= wet * 0.49);
    cloud.begin(2.98, air, 720, 1);
    assert.equal(read(3, 0.7), 0);
    motor.update(2.98, false, true, speed, wind, 1);
    assert.equal(motor.mist, 0);
    cloud.mesh.geometry.dispose();
    cloud.mesh.material.dispose();
    return { close, adjacent, far, wet };
  }
  const dry = run(30, 0),
    stopped = run(30, 3, 0, 0),
    steady = run(30),
    fast = run(120),
    gust = run(60, 3, 6);
  t.diagnostic(JSON.stringify({ steady, fast, gust }));
  assert.equal(dry.close + stopped.close, 0);
  assert.ok(
    steady.wet > 0.12 &&
      steady.close > steady.adjacent * 1.6 &&
      steady.far < 0.03,
  );
  assert.ok(Math.abs(steady.wet - fast.wet) < 0.015);
  assert.ok(gust.wet < steady.wet * 0.65 && gust.adjacent > gust.close);
});

test("Los 106 trazos laterales, los dos óvalos y la línea del parque coinciden con las ruedas en ambos sentidos", () => {
  assert.equal(homes.marks.length, 79);
  assert.equal(homes.ovals.length, 2);
  assert.equal(homeLines.length, 251);
  const s = cars[0];
  for (const {
    a: [u, q],
    b: [U, Q],
  } of homeLines) {
    const m = (u + U) / 2,
      k = (q + Q) / 2;
    assert.ok(homePaint(at(m, k, homeSite)));
    for (const sign of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const c = at(
          m - sign * ((j < 2 ? 1 : 0) - s.staticFront) * s.base,
          k - sign * (j % 2 ? 0.5 : -0.5) * s.track,
          homeSite,
        );
        if (sign < 0) c.yaw += Math.PI;
        const plane = net.contactPlane(c, sign * 20021, s);
        assert.equal(plane.patches?.[j].material, "paint");
      }
  }
  assert.ok(!homePaint(at(43.3, -1.95, homeSite)));
});
test("Tres azoteas, terrazas y patios conservan sus áreas de Catastro tras la triangulación", () => {
  const count = homes.homes.reduce((n, h) => n + h.caps.length, 0);
  assert.equal(count, 55);
  for (const d of homes.homes) {
    assert.ok(hoyaBlock(d.ring));
    const fake = d.ring.slice();
    fake[12]++;
    assert.ok(!hoyaBlock(fake));
    const b = new Batch();
    roofDetails(b, d.ring, 185, false);
    const area = (h: number) => {
      let sum = 0;
      for (let j = 0; j < b.xyz.length; j += 9) {
        const [x, y, z, a, Y, c, m, k, n] = b.xyz.slice(j, j + 9);
        if (Math.max(Math.abs(h - y), Math.abs(h - Y), Math.abs(h - k)) < 1e-6)
          sum += Math.abs((a - x) * (n - z) - (m - x) * (c - z)) / 2;
      }
      return sum;
    };
    for (const [height, ring] of [
      [185, d.roof],
      [185 - setback + 0.021, d.terrace],
      [185 - 3 * setback, d.well],
    ] as const) {
      const size =
        Math.abs(
          ring.reduce((sum, [u, q], i) => {
            const [v, r] = ring[(i + 1) % ring.length];
            return sum + u * r - v * q;
          }, 0),
        ) / 2;
      assert.ok(Math.abs(area(height) - size) < 1e-4);
    }
  }
});

test("Al cruzar una rodada, el agua retirada se calcula en el mismo punto que la depresión del asfalto", (t) => {
  let checks = 0,
    delta = 0,
    positive = 0,
    negative = 0;
  for (const [x, z] of [
    [45831, 11304.9],
    [45255, 11999],
  ]) {
    const wake = new WheelWake();
    for (let i = 0; i <= 120; i++) {
      const u = x - 6 + i * 0.1;
      wake.begin(i / 120, u, z, 91);
      wake.stamp(0, u, z, 91, 0.195, 12, 1, 1);
    }
    for (const spec of cars)
      for (const yaw of [-0.65, 0, 1.08])
        for (const scale of [0.7, 1, 1.3])
          for (const e of [-1, 1])
            for (const gravelShare of [0, 0.45]) {
              const patch = {
                height: 0,
                material: "asphalt" as const,
                gravelShare,
                rain: 0.91,
                drainShare: 0.15,
                grade: 0.03,
              };
              const X = x + e * 0.49,
                Z = z + e * 0.093;
              const film = (y: number) =>
                wheelFilm(
                  3,
                  patch,
                  0.02,
                  0.025,
                  X,
                  Z,
                  yaw,
                  spec.tread,
                  scale,
                  wake,
                  y,
                );
              const full = wheelFilm(
                3,
                patch,
                0.02,
                0.025,
                X,
                Z,
                yaw,
                spec.tread,
                scale,
              );
              let expected = 0;
              for (const longitudinal of [-1, 1])
                for (const cross of [-1, 1]) {
                  const v = spec.tread / Math.sqrt(12),
                    p = at(0.7 * scale * v * longitudinal, v * cross, {
                      x: X,
                      z: Z,
                      yaw,
                    });
                  expected +=
                    0.25 *
                    filmDepth(
                      3,
                      0.91,
                      "asphalt",
                      0.05,
                      0.025,
                      p.x,
                      p.z,
                      gravelShare,
                    ) *
                    (1 - 0.65 * 0.15) *
                    (1 - wake.sample(p.x, p.z, 91));
                }
              const corrected = film(91);
              assert.ok(Math.abs(corrected - expected) < 1e-10);
              assert.ok(corrected > 0 && corrected < full);
              assert.equal(film(97), full);
              const error =
                corrected -
                full * wake.remaining(X, Z, yaw, spec.tread, scale, 91);
              if (error > 1e-5) positive++;
              if (error < -1e-5) negative++;
              delta = Math.max(delta, Math.abs(error));
              checks++;
            }
  }
  t.diagnostic(JSON.stringify({ checks, delta, positive, negative }));
  assert.ok(delta > 0.001 && positive > 0 && negative > 0);
});

test("Hoya · los áticos conservan habitación y final de la persiana al simplificar la fachada", () => {
  const lengths = new Set<number>();
  for (const { ring } of homes.homes) {
    const read = (near: boolean) => {
      const b = new Batch();
      roofDetails(b, ring, 185, near);
      const shape = new T.BufferGeometry();
      shape.setAttribute("position", new T.Float32BufferAttribute(b.xyz, 3));
      assert.ok(b.glazing.bind(shape));
      const encoded = shape.getAttribute("pane").array;
      const windows = [];
      for (let j = 0; j < b.xyz.length; j += 9) {
        if (encoded[j] >= 0) continue;
        const seed = -encoded[j] - 1;
        if (seed === 32766) continue;
        const id = Math.abs(encoded[j + 1]) - 1;
        assert.ok(id >= 96 && id < 128 && seed < 1024);
        const count = blindSlats(seed, id - 96, 3);
        lengths.add(count);
        const rail = b.xyz[j + 1] + 1.544 - 0.097 * count;
        // A folded blade in close view, otherwise the single blind.
        // Look only at the quads up to the next registered pane.
        let bottom = false;
        for (let k = j + 18; k < b.xyz.length && !encoded[k]; k += 9) {
          if (Math.abs(b.xyz[k + 1] - rail) < 1e-6) {
            bottom = true;
            break;
          }
        }
        assert.ok(bottom);
        windows.push([seed, id, b.xyz[j], b.xyz[j + 2], rail]);
      }
      shape.dispose();
      return windows;
    };
    const close = read(true);
    assert.ok(close.length > 10);
    assert.deepEqual(read(false), close);
  }
  assert.ok(lengths.size >= 9);
});
