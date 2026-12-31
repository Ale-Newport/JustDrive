import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import {
  cars,
  advance,
  vehicle,
  step,
  restoreVehicle,
  modulate,
  radialRate,
  radialSupport,
  tyreClearance,
} from "../core/vehicle.ts";
import { upperPoint } from "../core/alferez-sur.ts";
import { lane, station } from "../core/fondos.ts";
import { bodyCenter } from "../core/contact.ts";
import { footprintScale } from "../core/paint-area.ts";
import {
  animateCar,
  vehicleMesh,
  dispose,
  trafficWheels,
} from "../apps/web/car.ts";
import { Casing, flatten, seatWheels } from "../apps/web/tyre.ts";
import { WetReflection } from "../apps/web/weather.ts";
import type { RoadPlane } from "../core/network.ts";

const near = (a: number, b: number, tol = 1e-8) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
const p = { x: 0, z: 0, yaw: 0 };
const brake = { brake: 1, hand: false, clutch: 1, gas: 0, steer: 0 };

test("Carga y carrocería comparten una respuesta amortiguada, incluso al aparecer en cuesta", () => {
  for (const [index, s] of cars.entries()) {
    const plane = { grade: 0.11, bank: -0.034, twist: 0 };
    const c = vehicle(index, p);
    advance(c, brake, plane);
    const a = c.pitch,
      b = c.roll;
    assert.ok(a < 0 && b < 0);
    for (let n = 0; n < 120; n++) advance(c, brake, plane);
    near(a, c.pitch);
    near(b, c.roll);
    near(c.pitchRate, 0);
    near(c.rollRate, 0);
    c.v = 10;
    c.gear = 0;
    c.dist = 10;
    for (let n = 0; n < 70; n++) {
      const prev = c.pitch;
      advance(c, brake, plane);
      near((c.pitch - prev) / step, c.pitchRate);
      near(
        c.pitch,
        (-0.5 * c.pitchDemand * s.cg * (1 / 47 + 1 / 44)) / s.base ** 2,
      );
      const ratio =
        (c.tyres[0].load + c.tyres[1].load) /
        ((s.mass * 9.81) / Math.hypot(1, plane.grade, plane.bank));
      assert.ok(ratio >= 0.22 - 1e-8 && ratio <= 0.84 + 1e-8);
    }
    assert.ok(c.pitch > 0);
  }
});

test("El arrastre aplicado en el centro de masa no suma un momento ficticio al soltar el acelerador", () => {
  for (const wind of [-15, 0, 15]) {
    const c = vehicle(0, p);
    c.gear = 0;
    c.v = 22;
    const air = { x: wind, z: 0 };
    for (let k = 0; k < 200; k++) {
      const v = c.v;
      advance(c, { ...brake, brake: 0 }, 0, false, false, false, air);
      const drag = (-0.61 * cars[0].drag * (v - wind) ** 2) / cars[0].mass;
      near(c.pitchCorrection, drag);
      // The flywheels also release kinetic energy through the contact.
      const support =
        c.tyres.reduce((sum, w) => sum + w.force, 0) / cars[0].mass - 0.116;
      near(c.ax - c.pitchCorrection, support, 1e-7);
    }
    near(c.pitchDemand, c.ax - c.pitchCorrection, 0.001);
  }
});

test("La salida hidráulica es continua al iniciar la descarga y limita la intervención a cada canal", () => {
  const nominal = 4000;
  const limit = (slip: number) => {
    const w = vehicle(0, p).tyres[0];
    w.brakeSlip = slip;
    w.omega = (20 * (1 - slip)) / 0.31;
    w.brakeLimit = 2300;
    return modulate(w, 2300, 20, 0.31, nominal, true);
  };
  near(limit(0.102), 2300);
  assert.ok(limit(0.102001) > 2299.9);
  near(limit(0.108), 2300 - nominal * step * 4);
  near(limit(0.114), 2300 - nominal * step * 8);
});

test("A 90 km/h el ABS reduce el desvío con agarre desigual y repone presión sin volver a bloquear la rueda", () => {
  for (const index of cars.keys()) {
    for (const side of [0, 1]) {
      const c = vehicle(index, p);
      c.gear = 0;
      c.v = 25;
      const plane: RoadPlane = {
        grade: 0,
        bank: 0,
        twist: 0,
        patches: c.tyres.map((_, j) => ({
          height: 0,
          material: j % 2 === side ? "paint" : "asphalt",
        })),
      };
      let max = 0,
        largest = 0,
        trimmed = false;
      for (let n = 0; n < 1000 && c.v > 0; n++) {
        advance(c, brake, plane, true);
        max = Math.max(max, Math.abs(c.z));
        for (const w of c.tyres) {
          if (c.v > 2) largest = Math.max(largest, w.brakeSlip);
          if (w.yawRelief > 0) trimmed = true;
          assert.ok(w.yawRelief >= 0 && w.brakePower >= 0);
        }
        if (n === 130) {
          const held = restoreVehicle(c),
            copy = restoreVehicle(c);
          assert.ok(Math.abs(held.brakeYaw) > 0);
          advance(held, { ...brake, brake: 0 }, plane, true);
          assert.equal(held.brakeYaw, 0);
          advance(copy, { ...brake, direct: true, steer: 0.25 }, plane, true);
          assert.equal(copy.brakeYaw, 0);
        }
      }
      assert.equal(c.v, 0);
      assert.ok(trimmed && max < 0.7 && largest < 0.17);
      assert.ok(c.dist > 55 && c.dist < 76);
      advance(c, brake, plane, true);
      assert.equal(c.brakeYaw, 0);
      assert.ok(c.tyres.every((w) => !w.yawRelief));
    }
  }
});

test("Sin diferencia de adherencia, una corrección de volante con ABS no descarga un lado ni acumula guiñada", () => {
  for (const index of cars.keys()) {
    for (const side of [-1, 1]) {
      const c = vehicle(index, p);
      c.v = 50 / 3.6;
      c.gear = 0;
      let active = 0,
        peakSpin = 0;
      for (let i = 0; i < 180; i++) {
        const steer =
          i < 72 ? side * 0.04 * Math.sin((2 * Math.PI * i) / 72) : 0;
        advance(
          c,
          { ...brake, steer, brake: i >= 24 ? 0.82 : 0 },
          0,
          true,
          true,
        );
        peakSpin = Math.max(peakSpin, Math.abs(c.spin));
        if (c.abs) active++;
        assert.equal(c.brakeYaw, 0);
        assert.ok(c.tyres.every((w) => w.yawRelief === 0));
        assert.equal(c.esc, false);
      }
      assert.ok(active > 0 && peakSpin > 0.002);
    }
  }
});

test("El par de frenado selectivo se opone al giro también en marcha atrás", () => {
  for (const index of cars.keys()) {
    for (const direction of [-1, 1])
      for (const turn of [-1, 1]) {
        const c = vehicle(index, p);
        c.v = 10 * direction;
        c.gear = 0;
        c.spin = turn * 0.25;
        advance(c, { ...brake, brake: 0 }, 0, false, true);
        assert.ok(c.esc);
        let torque = 0;
        for (const [j, w] of c.tyres.entries()) {
          const side = j % 2 ? 1 : -1;
          assert.equal(w.appliedBrake > 0, side === -turn * direction);
          torque -= side * cars[index].track * 0.5 * w.force;
        }
        assert.ok(turn * torque < 0);
      }
  }
});

test("La compensación por pintura en una rueda delantera no purga los frenos traseros sobre asfalto", () => {
  for (const side of [0, 1]) {
    const c = vehicle(0, p);
    c.v = 19;
    c.gear = 0;
    const plane: RoadPlane = {
      grade: 0,
      bank: 0,
      twist: 0,
      patches: c.tyres.map((_, j) => ({
        height: 0,
        material: j === side ? "paint" : "asphalt",
      })),
    };
    let hasRelief = false;
    for (let i = 0; i < 260; i++) {
      advance(c, brake, plane, true);
      assert.ok(c.tyres[2].yawRelief === 0 && c.tyres[3].yawRelief === 0);
      if (c.tyres[0].yawRelief > 0 || c.tyres[1].yawRelief > 0) {
        hasRelief = true;
        assert.ok(c.esc);
      }
    }
    assert.ok(hasRelief);
  }
});

test("El neumático solo reacciona durante la fracción del paso con contacto y compresión", () => {
  const dt = step / 4;
  near(radialSupport(-0.0022, 1, dt), 0);
  near(radialSupport(-0.004, -1, dt), 0);
  near(radialSupport(0.01, 0, dt), 0.01 * radialRate);
  // Landing midway through the step, then leaving it halfway
  // through the positive part of the reaction on rebound.
  near(radialSupport(-dt / 2, 1, dt), 0.5 * (0.74 + 0.25 * dt * radialRate));
  near(
    radialSupport(0.74 / radialRate + dt / 2, -1, dt),
    0.125 * dt * radialRate,
  );
  for (const speed of [-3, -1, 0, 0.4, 2.1])
    for (const initial of [-0.002, -0.0001, 0, 0.0001, 0.001, 0.005, 0.01]) {
      const whole = radialSupport(initial, speed, dt);
      const split = Array.from({ length: 32 }, (_, i) =>
        radialSupport(initial + (i * dt * speed) / 32, speed, dt / 32),
      );
      near(whole, split.reduce((a, b) => a + b) / 32, 1e-10);
      assert.ok(whole >= 0);
    }
});

test("Al aterrizar, el recorrido libre depende de la carga instantánea de cada esquina", (t) => {
  const passive = { ...brake, brake: 0 };
  let cases = 0,
    landings = 0,
    maxError = 0,
    unloaded = 0,
    peak = 0,
    formerly = 0;
  for (const [index, s] of cars.entries())
    for (const grade of [-0.11, 0, 0.11])
      for (const twist of [-0.008, 0, 0.008]) {
        const c = vehicle(index, p),
          plane = { grade, bank: grade * 0.21, twist };
        c.dist = 1;
        c.v = 9;
        c.gear = 0;
        c.on = false;
        advance(c, passive, plane);
        for (const w of c.tyres) {
          w.hub = w.sprung = 0.054;
          w.hubSpeed = -0.4;
        }
        const touched = new Set<number>();
        for (let n = 0; n < 16; n++) {
          // A copy without the excitation gives the preload after the same
          // pitch, roll, steering and road inputs, independently of the hub.
          const ref = restoreVehicle(c);
          for (const w of ref.tyres)
            w.hub = w.sprung = w.hubSpeed = w.springSpeed = 0;
          advance(ref, passive, plane);
          advance(c, passive, plane);
          for (const [j, w] of c.tyres.entries()) {
            const mass =
              0.5 * s.mass * (j < 2 ? s.staticFront : 1 - s.staticFront);
            const free = ref.tyres[j].load / (mass * radialRate);
            const expected = Math.max(0, w.hub - w.roadRise - free);
            const old = w.load
              ? 0
              : Math.max(0, w.hub - w.roadRise - 9.81 / radialRate);
            formerly = Math.max(formerly, Math.abs(old - expected));
            maxError = Math.max(
              maxError,
              Math.abs(tyreClearance(w) - expected),
            );
            peak = Math.max(peak, w.load);
            if (expected > 0 && !touched.has(j)) {
              assert.equal(w.load, 0);
              assert.equal(Math.hypot(w.force, w.lateral), 0);
              unloaded++;
            } else if (!touched.has(j)) {
              touched.add(j);
              landings++;
            }
          }
        }
        assert.equal(touched.size, 4);
        cases++;
      }
  t.diagnostic(
    JSON.stringify({ cases, landings, maxError, formerly, unloaded, peak }),
  );
  assert.equal(landings, 432);
  assert.ok(maxError < 1e-10 && formerly > 0.006 && unloaded > 500);
});

test("La cuerda de contacto coincide con el muestreo de pintura y el neumático se recupera al perder apoyo", () => {
  for (const [index, s] of cars.entries()) {
    const tyre = new Casing(s, true);
    const n = (s.mass * 9.81 * s.staticFront) / 2;
    for (const ratio of [0, 0.1225, 0.49, 1, 1.3, 1.69, 2.4, 0]) {
      const depth = flatten(s, ratio * n, n);
      near(
        2 * Math.sqrt(s.wheel ** 2 - (s.wheel - depth) ** 2),
        0.7 *
          s.tread *
          (ratio < 0.49 ? Math.sqrt(ratio) : footprintScale(ratio * n, n)),
      );
      tyre.roll(0.8 * index, n * ratio);
      near(tyre.material.map!.offset.x, (-0.8 * index) / (2 * Math.PI));
      const pos = tyre.geometry.getAttribute("position");
      let lower = 1,
        upper = -1;
      const normals = tyre.geometry.getAttribute("normal");
      for (let j = 0; j < pos.count; j++) {
        lower = Math.min(lower, pos.getY(j));
        upper = Math.max(upper, pos.getY(j));
        near(
          Math.hypot(normals.getX(j), normals.getY(j), normals.getZ(j)),
          1,
          1e-6,
        );
      }
      near(upper, s.wheel, 1e-6);
      near(lower, depth - s.wheel, 1e-6);
    }
    dispose(tyre);
  }
});

test("Al volver a verse un neumático se actualizan todas las normales pendientes desde la última subida", () => {
  for (const [index, s] of cars.entries()) {
    const tyre = new Casing(s, true);
    const normal = tyre.geometry.attributes.normal as T.BufferAttribute;
    const pos = tyre.geometry.attributes.position as T.BufferAttribute;
    const gpu = normal.array.slice();
    const nominal = s.mass * 9.81 * s.staticFront * 0.5;
    let sent = 0,
      full = 0,
      frames = 0;
    for (let n = 0; n < 100; n++) {
      const ratio = n % 31 === 0 ? 0 : 1 + 0.79 * Math.sin(n * 0.58 + index);
      tyre.roll(0.13 * n, nominal * ratio);
      assert.ok(normal.updateRanges.length <= 1);
      // A camera may miss an entire unload and part of the rebound.
      if (n % 12 < 7 && n < 99) continue;
      for (const { start, count } of normal.updateRanges) {
        gpu.set(normal.array.subarray(start, start + count), start);
        sent += count;
      }
      full += pos.updateRanges[0].count;
      normal.clearUpdateRanges();
      assert.deepEqual(gpu, normal.array);
      frames++;
    }
    assert.ok(sent > 0 && sent < full * 0.6 && frames > 40);
    dispose(tyre);
  }
});

test("La llanta rueda hacia atrás en el contacto y la pinza acompaña al giro de dirección", () => {
  for (const lite of [true, false]) {
    const model = vehicleMesh(0, lite, true);
    for (const sign of [-1, 1]) {
      const c = vehicle(0, p);
      const axle = model.getObjectByName("tyre1")!,
        knuckle = axle.children[0],
        rim = knuckle.children[0];
      function spin(a: number) {
        c.tyres[1].angle = a;
        c.tyres[1].steer = 0.31;
        if (lite)
          trafficWheels(model, 0, {
            ...p,
            wheel: 0.29,
            chassis: { rotation: [a, a, a, a], pitch: 0, roll: 0, rise: 0 },
          });
        else animateCar(model, c, true, true, 0);
        model.updateMatrixWorld(true);
        return new T.Vector3(1, 0, 0).applyMatrix4(rim.matrixWorld);
      }
      const bottom = spin(0);
      const caliper = knuckle.getObjectByName("caliper");
      const fixed = caliper?.matrixWorld.clone();
      const next = spin(sign * 0.001);
      const dz = next
        .sub(bottom)
        .applyQuaternion(knuckle.quaternion.clone().invert());
      assert.ok(dz.z * sign > 0);
      near(dz.x, 0);
      if (!lite) assert.ok(fixed?.equals(caliper!.matrixWorld));
    }
    dispose(model);
  }
});

test("Hoya, Alférez y Fondos · el neumático se apoya en el plano de cada rueda con giro, balanceo y cabeceo", () => {
  for (const [index, s] of cars.entries()) {
    const model = vehicleMesh(index);
    for (const [at, edge] of [
      [net.point(20021, 0.23, true), 20021],
      [net.point(159652, 0.58, true), 159652],
      [upperPoint(94, 1.6), 56430],
      [station(90, lane(90, 1)), 56546],
    ] as const) {
      const c = vehicle(index, at);
      const plane = net.contactPlane(c, edge, s);
      advance(c, { ...brake, steer: 0.55, direct: true }, plane);
      const center = bodyCenter(c, s);
      model.rotation.set(
        Math.atan(plane.grade) - 0.025,
        -at.yaw - Math.PI / 2,
        Math.atan(plane.bank) + 0.041,
        "YXZ",
      );
      model.position.set(
        center.x,
        net.roadHeight(center, edge) + 0.021,
        center.z,
      );
      // Test a wheel that has just lifted. Its integrated load can
      // still be positive even when the end-of-step surface is clear.
      for (const lift of [0, 0.008]) {
        if (lift)
          for (const t of c.tyres) t.hub = t.roadRise + t.freeRise + lift;
        animateCar(model, c, true, false, 0);
        seatWheels(model, net, c, center, edge, plane);
        model.updateMatrixWorld(true);
        for (const [j, w] of c.tyres.entries()) {
          const v = (j % 2 ? 0.5 : -0.5) * s.track,
            u = (j < 2 ? 0.5 : -0.5) * s.base;
          const d = Math.sin(c.yaw),
            b = Math.cos(c.yaw);
          const x = center.x + b * u - d * v,
            z = center.z + d * u + b * v;
          const patch = plane.patches?.[j];
          const y = net.roadHeight({ x, z }, edge) + (patch?.height ?? 0);
          const g = plane.grade + (patch?.grade ?? 0),
            h = plane.bank + (patch?.bank ?? 0);
          const normal = new T.Vector3(
            -g * b + h * d,
            1,
            -g * d - h * b,
          ).normalize();
          const tyre = model
            .getObjectByName("tyre" + j)!
            .getObjectByName("casing") as Casing;
          const pos = tyre.geometry.getAttribute("position");
          const a = new T.Vector3(),
            origin = new T.Vector3(x, y, z);
          let gap = Infinity;
          for (let k = 0; k < pos.count; k++) {
            a.fromBufferAttribute(pos, k).applyMatrix4(tyre.matrixWorld);
            gap = Math.min(gap, a.sub(origin).dot(normal));
          }
          near(gap, lift, 1e-6);
          assert.ok(w.load > 0);
          if (lift) assert.equal(tyre.depth, 0);
        }
      }
    }
    dispose(model);
  }
});

test("El reflejo respeta pendiente y peralte y cambia de cámara durante la pausa", () => {
  const wet = new WetReflection(2),
    scene = new T.Scene(),
    root = new T.Group();
  root.position.set(-45821, -129, -11351);
  const cam = new T.PerspectiveCamera(54, 16 / 9, 0.08, 800);
  const normal = new T.Vector3(-0.06, 1, -0.09).normalize();
  cam.position.set(-4, 1.8, 1);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  let calls = 0;
  const renderer = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render(_scene: T.Scene, mirror: T.PerspectiveCamera) {
      calls++;
      near(mirror.position.dot(normal), -cam.position.dot(normal));
      const world = new T.Vector3(0, 0, 0);
      assert.ok(
        world.clone().addScaledVector(normal, -0.16).project(mirror).z < -1,
      );
      const above = world.clone().addScaledVector(normal, 0.16).project(mirror);
      assert.ok(above.z > -1 && above.z < 1);
      const a = world.clone().project(mirror);
      const b = world.clone().sub(root.position).applyMatrix4(wet.matrix);
      near(a.x, b.x);
      near(a.y, b.y);
    },
  } as unknown as T.WebGLRenderer;
  const render = () =>
    wet.render(renderer, scene, root, cam, 2, 1, 0, 0.06, undefined, 0.09);
  render();
  render();
  assert.equal(calls, 1);
  cam.position.set(-1.6, 0.5, 2.1);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  render();
  render();
  assert.equal(calls, 2);
  assert.ok(renderer.shadowMap.autoUpdate);
  wet.target.dispose();
});

test("El reflejo comparte la imagen entre fotogramas sin congelar las ondas ni reutilizar otra rasante", () => {
  for (const quality of [1, 2]) {
    const wet = new WetReflection(quality);
    const scene = new T.Scene(),
      root = new T.Group();
    root.position.set(-45821, -129, -11351);
    const camera = new T.PerspectiveCamera(54, 16 / 9, 0.08, 800);
    camera.position.set(0, 1.3, 1);
    camera.lookAt(0, 0, -12);
    camera.updateMatrixWorld();
    let calls = 0;
    const renderer = {
      shadowMap: { autoUpdate: true },
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      render: () => {
        calls++;
      },
    } as unknown as T.WebGLRenderer;
    function draw(count: number, t: number, grade = 0, bank = 0, level = 0) {
      wet.render(renderer, scene, root, camera, t, 1, 0, grade, level, bank);
      assert.equal(calls, count);
      assert.equal(wet.time.value, t);
      assert.ok(renderer.shadowMap.autoUpdate);
    }
    assert.ok(wet.target.texture.generateMipmaps);
    assert.equal(wet.target.texture.minFilter, T.LinearMipmapLinearFilter);
    draw(1, 1);
    const flat = wet.matrix.clone();
    draw(1, 1.016);
    assert.ok(flat.equals(wet.matrix));
    draw(2, 1.019, 0.05);
    assert.ok(!flat.equals(wet.matrix));
    draw(2, 1.023, 0.0502);
    draw(3, 1.024, 0.05, -0.03);
    draw(4, 1.024, 0.05, -0.03, 0.004);
    draw(5, 1.024, 0.05, -0.029, 0.004);
    draw(5, 1.024, 0.05, -0.029, 0.004);
    draw(6, 0.9, 0.05, -0.029, 0.004);
    camera.far = 1250;
    draw(7, 0.901, 0.05, -0.029, 0.004);
    draw(quality === 1 ? 7 : 8, 0.95, 0.05, -0.029, 0.004);
    wet.target.dispose();
  }
});
