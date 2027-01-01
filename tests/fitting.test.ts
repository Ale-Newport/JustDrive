import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { WetReflection } from "../apps/web/weather.ts";
import { StreetReflections } from "../apps/web/reflections.ts";

import { vehicleMesh, dispose } from "../apps/web/car.ts";
import { bodyFrame } from "../core/body.ts";
import { net } from "./network-fixture.ts";
import { cars } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";
import { hoyaBay } from "../core/parking.ts";
import {
  adjustment,
  fittingSite,
  example,
  sight,
  frameError,
  mirrors,
  reflectedRay,
  paneCenter,
  projectReference,
} from "../core/mirrors.ts";
import { duration, Fitting, walkthrough } from "../core/fitting.ts";
import {
  consoleScreen,
  inspectGlass,
  mirrorCamera,
  MirrorRefresh,
} from "../apps/web/mirror.ts";
import { pillars, door, upholstery } from "../apps/web/cockpit.ts";
const bay = hoyaBay(net)!;
const site = fittingSite(net, bay, 0);
const defaults = {
  seat: 0,
  seatBack: 0,
  fov: 66,
  mirrorL: 11,
  mirrorR: 11,
  mirrorCenter: 0,
  mirrorPitch: -4,
};
const initial = adjustment(defaults);
const close = (a: number, b: number, tolerance = 1e-8) =>
  assert.ok(Math.abs(a - b) < tolerance, a + " ≠ " + b);
function scenePoint(p: { x: number; y: number; z: number }) {
  return new T.Vector3(p.x, p.y, p.z);
}
test("Cristales · el reglaje nominal se conserva y los movimientos de cabeza cambian el reflejo", () => {
  assert.equal(initial.mirrorPitchR, defaults.mirrorPitch);
  assert.equal(initial.mirrorPitchCenter, -1);
  for (const side of mirrors) {
    const base = reflectedRay(defaults, side);
    const v = scenePoint(base);
    close(v.length(), 1);
    close((Math.asin(v.y) * 180) / Math.PI, side ? -4 : -1);
    close((Math.atan2(v.x, v.z) * 180) / Math.PI, side * 11);
    for (const [shift, fore] of [
      [0.028, 0],
      [-0.028, 0.018],
      [0, -0.021],
    ]) {
      const look = scenePoint(reflectedRay(defaults, side, shift, fore));
      close(look.length(), 1);
      assert.ok(v.distanceTo(look) > 0.002);
    }
    const raised = reflectedRay({ ...initial, seat: 7 }, side);
    assert.ok(raised.y < base.y);
    const right = reflectedRay({ ...initial, mirrorPitchR: 5 }, side);
    if (side === 1) assert.ok(right.y > 0);
    else assert.deepEqual(right, base);
  }
});
test("Hoya · los tres encuadres son alcanzables en los doce vehículos y coinciden con la proyección de Three.js", () => {
  const sweep = process.env.MIRROR_SWEEP === "1";
  const delta = sweep ? 1 : 5;
  let n = 0;
  for (const [index, spec] of cars.entries()) {
    const s = fittingSite(net, bay, index);
    const center = bodyCenter(s.driver, spec);
    close(center.x, bay.center.x);
    close(center.z, bay.center.z);
    for (let seat = -20; seat <= 20; seat += delta)
      for (let seatBack = -12; seatBack <= 18; seatBack += delta) {
        for (const [i, side] of mirrors.entries()) {
          const p = example(s, { ...initial, seat, seatBack }, i);
          const error = frameError(s, p, i);
          assert.ok(
            error.visible && error.aligned,
            JSON.stringify({ index, seat, seatBack, side, error }),
          );
          const camera = mirrorCamera(side);
          const feed = sight(p, side, s.body);
          camera.position.copy(scenePoint(feed.origin));
          camera.up.copy(scenePoint(feed.up));
          camera.lookAt(scenePoint(feed.forward).add(camera.position));
          camera.updateMatrixWorld();
          const pt = scenePoint(s.targets[i].target).project(camera);
          close(error.x, -pt.x);
          close(error.y, pt.y);
          assert.ok(pt.z > -1 && pt.z < 1);
          n++;
        }
      }
  }
  assert.equal(n, sweep ? 45756 : 2268);
});
test("Encuadre · rechaza referencias detrás del plano de cámara o fuera del campo", () => {
  const feed = sight(initial, 1, site.body);
  const behind = scenePoint(feed.origin).sub(scenePoint(feed.forward));
  const result = projectReference(feed, behind, 1);
  assert.equal(result.visible, false);
  assert.equal(result.aligned, false);
  assert.equal(frameError(site, { ...initial, mirrorR: 46 }, 2).visible, false);
});
test("Cabina · la mirada pasa entre montantes, respaldos y carcasas con los dos espejos exteriores", () => {
  const cabin = new T.Group();
  const trim = new T.MeshBasicMaterial();
  pillars(cabin, trim);
  upholstery(cabin, trim, trim, trim, trim);
  for (const d of [-1, 1])
    door(cabin, d, new T.Texture(), trim, trim, trim, trim, trim);
  const reference = new T.Quaternion().setFromEuler(
    new T.Euler(-0.073, -1.23, 0.04, "YXZ"),
  );
  const cam = new T.PerspectiveCamera(66, 16 / 9, 0.04, 7500);
  for (let seat = -20; seat <= 20; seat += 5)
    for (let seatBack = -12; seatBack <= 18; seatBack += 5) {
      const eye = new T.Vector3(0, seat / 100, seatBack / 100);
      cabin.getObjectByName("driver-seat")!.position.copy(eye);
      cabin.updateMatrixWorld(true);
      for (const side of mirrors) {
        const glass = scenePoint(paneCenter(side));
        if (side) {
          const pane = cabin.getObjectByName("mirror-" + side)!;
          close(glass.distanceTo(pane.getWorldPosition(new T.Vector3())), 0);
          const hit = new T.Raycaster(
            eye,
            glass.clone().sub(eye).normalize(),
          ).intersectObjects(cabin.children)[0];
          assert.equal(hit.object.name, pane.name);
        }
        cam.position.copy(eye).applyQuaternion(reference);
        inspectGlass(cam, reference, side, { ...initial, seat, seatBack });
        cam.updateMatrixWorld();
        const p = glass.applyQuaternion(reference).project(cam);
        close(p.x, 0);
        close(p.y, 0);
        assert.ok(p.z > -1 && p.z < 1);
      }
    }
});
test("Academia 2 · conserva el original, limita los mandos y exige volver a comprobar tras mover el asiento", () => {
  const saved = { ...initial };
  const trial = new Fitting(site, saved);
  trial.change("seat", 48);
  trial.change("seatBack", -31);
  trial.change("fov", NaN);
  assert.equal(trial.draft.seat, 20);
  assert.equal(trial.draft.seatBack, -12);
  assert.equal(trial.draft.fov, 66);
  trial.change("seat", 4);
  trial.change("seatBack", 2);
  trial.next();
  for (let i = 0; i < 3; i++) {
    assert.equal(trial.ready, false);
    trial.next();
    assert.equal(trial.step, i + 1);
    trial.change("seat", 15);
    assert.equal(trial.draft.seat, 4);
    for (let j = 0; j < 90 && !trial.ready; j++) {
      const hint = trial.hint()!;
      trial.change(hint.key, trial.draft[hint.key] + (hint.increase ? 1 : -1));
    }
    assert.ok(trial.ready);
    assert.equal(trial.result(), undefined);
    trial.next();
  }
  const report = trial.result()!;
  assert.equal(report.references.length, 3);
  assert.deepEqual(report.initial, initial);
  for (let i = 0; i < 4; i++) trial.back();
  trial.change("seat", -18);
  trial.next();
  trial.next();
  assert.equal(trial.step, 1);
  assert.equal(trial.result(), undefined);
  assert.deepEqual(saved, initial);
});
test("Demostración · avanza, permite saltos y conserva los ajustes de los doce coches", () => {
  for (const [index] of cars.entries()) {
    const saved = { ...initial, seat: 19, seatBack: 17 };
    const walk = walkthrough(fittingSite(net, bay, index), saved);
    assert.equal(walk(0).step, 0);
    const end = structuredClone(walk(duration).draft);
    assert.equal(walk(8.5).step, 2);
    for (const t of [3.99, 7.99, 11.99, 15.99]) {
      assert.ok(walk(t).ready);
    }
    assert.deepEqual(walk(16.5).draft, end);
    assert.equal(walk(duration).result()?.references.length, 3);
    assert.equal(saved.seat, 19);
  }
});

test("Hoya · los rayos alcanzan la luna del turismo trasero y las carrocerías no tapan los conos", () => {
  const behind = bay.parked[1],
    b = vehicleMesh(behind.index, true);
  const g = net.contactPlane(behind, 0, cars[behind.index]);
  b.rotation.set(
    Math.atan(g.grade),
    -behind.yaw - Math.PI / 2,
    Math.atan(g.bank),
    "YXZ",
  );
  for (const [i, spec] of cars.entries()) {
    const s = fittingSite(net, bay, i);
    const car = vehicleMesh(i);
    const p = bodyCenter(s.driver, spec);
    const h = net.roadHeight(s.driver, bay.edge);
    car.position.set(
      p.x - s.driver.x,
      net.roadHeight(p, bay.edge) + 0.021 - h,
      p.z - s.driver.z,
    );
    car.rotation.set(
      Math.atan(s.body.grade),
      -s.driver.yaw - Math.PI / 2,
      Math.atan(s.body.bank),
      "YXZ",
    );
    b.position.set(
      behind.x - s.driver.x,
      net.roadHeight(behind, 0) + 0.021 - h,
      behind.z - s.driver.z,
    );
    car.updateMatrixWorld(true);
    b.updateMatrixWorld(true);
    for (const { side, target } of s.targets) {
      const { origin } = sight(initial, side, s.body);
      const start = scenePoint(origin),
        dir = scenePoint(target).sub(start);
      const ray = new T.Raycaster(
        start,
        dir.clone().normalize(),
        mirrorCamera(side).near,
        dir.length() + 0.01,
      );
      const hits = ray.intersectObjects(side ? [b, car] : [b]);
      if (side) assert.equal(hits.length, 0);
      else {
        assert.equal(
          ((hits[0].object as T.Mesh).material as T.Material).name,
          "glazing",
        );
        close(hits[0].distance, dir.length(), 0.00001);
      }
    }
    dispose(car);
  }
  dispose(b);
});
test("Cabeceo y balanceo · el sistema de referencia gira con la carrocería y el acercamiento mantiene centrado el cristal", () => {
  for (const yaw of [-2.7, 0.1, 1.7])
    for (const grade of [-0.24, 0, 0.25])
      for (const bank of [-0.08, 0, 0.065]) {
        const frame = bodyFrame(yaw, grade, bank);
        const body = new T.Quaternion().setFromEuler(
          new T.Euler(
            Math.atan(grade),
            -yaw - Math.PI / 2,
            Math.atan(bank),
            "YXZ",
          ),
        );
        const sway = -0.027,
          fore = 0.019;
        for (const side of mirrors) {
          const ref = scenePoint(paneCenter(side));
          close(
            scenePoint(frame(ref)).distanceTo(
              ref.clone().applyQuaternion(body),
            ),
            0,
          );
          const cam = new T.PerspectiveCamera(66, 390 / 440, 0.04, 600);
          const start = cam.quaternion.clone();
          cam.position.set(sway, 0, -fore).applyQuaternion(body);
          inspectGlass(cam, body, side, initial, 0, sway, fore);
          assert.ok(cam.quaternion.angleTo(start) < 1e-6);
          close(cam.fov, initial.fov);
          inspectGlass(cam, body, side, initial, 1, sway, fore);
          cam.updateMatrixWorld();
          const p = ref.applyQuaternion(body).project(cam);
          close(p.x, 0);
          close(p.y, 0);
        }
      }
});

test("Navegador · las cuatro esquinas quedan dentro al cambiar asiento, campo visual, orientación e inclinación", () => {
  const { x, y, z, width, height } = consoleScreen;
  for (const seat of [-20, 0, 20])
    for (const seatBack of [-12, 0, 18])
      for (const fov of [42, 66, 100])
        for (const aspect of [9 / 16, 1, 16 / 9, 21 / 9])
          for (const [shift, fore] of [
            [0, 0],
            [-0.027, 0.019],
            [0.06, -0.02],
          ]) {
            const cam = new T.PerspectiveCamera(fov, aspect, 0.04, 600);
            const ref = new T.Quaternion().setFromEuler(
              new T.Euler(0.1, 0.93, -0.11, "YXZ"),
            );
            cam.position.set(shift, 0, -fore).applyQuaternion(ref);
            const s = { ...initial, seat, seatBack, fov };
            inspectGlass(cam, ref, "navigation", s, 0, shift, fore);
            close(cam.fov, fov);
            assert.ok(cam.quaternion.angleTo(new T.Quaternion()) < 1e-6);
            inspectGlass(cam, ref, "navigation", s, 1, shift, fore);
            cam.updateMatrixWorld();
            for (const a of [-0.5, 0.5])
              for (const b of [-0.5, 0.5]) {
                const p = new T.Vector3(
                  x + a * width,
                  y + b * height - seat / 100,
                  z - seatBack / 100,
                )
                  .applyQuaternion(ref)
                  .project(cam);
                assert.ok(
                  Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1,
                  JSON.stringify({ p, seat, seatBack, aspect }),
                );
              }
          }
});

function mirrorRig() {
  const cabin = new T.Group();
  const trim = new T.MeshBasicMaterial();
  for (const sign of [-1, 1])
    door(cabin, sign, new T.Texture(), trim, trim, trim, trim, trim);
  const centre = new T.Mesh(new T.PlaneGeometry(0.239, 0.062), trim);
  centre.name = "mirror-0";
  centre.position.copy(scenePoint(paneCenter(0)));
  centre.scale.x = -1;
  cabin.add(centre);
  const cam = new T.PerspectiveCamera(66, 16 / 9, 0.04, 7500);
  return { cabin, cam, updates: new MirrorRefresh(cabin) };
}

test("Retrovisores · la cabina actualiza los cristales visibles al entrar, mirar al lado y rebobinar", () => {
  const { cabin, cam, updates } = mirrorRig();
  const due = (time: number, last: number) =>
    updates.due(cam.projectionMatrix, time, last, 0.06);
  assert.deepEqual(due(0, -1), mirrors);
  assert.deepEqual(due(1, -1), [0, -1]);
  assert.deepEqual(due(1.01, 1), []);
  for (const d of [1, -1, 0] as const) {
    inspectGlass(cam, new T.Quaternion(), d, initial);
    cabin.quaternion.copy(cam.quaternion).invert();
    assert.deepEqual(due(1.1, 1.01), [d]);
    assert.deepEqual(due(1.1, 1.1), []);
    assert.deepEqual(due(0.9, 1.1), [d]);
  }
  // In a narrow viewport the two doors are out of frame.
  cam.fov = 66;
  cam.aspect = 0.8;
  cam.updateProjectionMatrix();
  cabin.quaternion.identity();
  assert.deepEqual(due(2, 1.1), [0]);
});

test("Retrovisores · alterna las pasadas manteniendo el período máximo y cubre los bordes al girar la cabeza", () => {
  const { cabin, cam, updates } = mirrorRig();
  for (const period of [0.06, 0.125]) {
    const times = new Map<number, number>();
    for (let i = 0; i < 240; i++) {
      const t = 1 + i / 60;
      const drawn = updates.due(
        cam.projectionMatrix,
        t,
        i ? t - 1 / 60 : -1,
        period,
      );
      if (i) assert.ok(drawn.length < 2);
      for (const d of drawn) times.set(d, t);
      for (const d of [0, -1]) assert.ok(t - times.get(d)! <= period + 1e-8);
      assert.ok(!times.has(1));
    }
  }
  const corner = new T.Vector3();
  for (const col of [0, -0.705, -0.345]) {
    for (let i = -85; i <= 85; i++) {
      cabin.rotation.set(0, (i * Math.PI) / 180, 0);
      cabin.position.set(col, -0.03, 0.04).applyQuaternion(cabin.quaternion);
      cabin.updateMatrixWorld(true);
      const drawn = updates.due(cam.projectionMatrix, 1, -1, 0.06);
      for (const d of mirrors) {
        const pane = cabin.getObjectByName("mirror-" + d)! as T.Mesh;
        const pos = pane.geometry.getAttribute("position");
        for (let j = 0; j < pos.count; j++) {
          corner
            .fromBufferAttribute(pos, j)
            .applyMatrix4(pane.matrixWorld)
            .applyMatrix4(cam.projectionMatrix);
          if (
            Math.max(
              Math.abs(corner.x),
              Math.abs(corner.y),
              Math.abs(corner.z),
            ) <= 1
          )
            assert.ok(drawn.includes(d));
        }
      }
    }
  }
});

test("Panorama · aceleración, marcha lenta, túnel y salto de posición descartan las caras incompatibles", () => {
  const cube = new StreetReflections(2, true);
  const faces: number[] = [];
  const gl = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: (_target: unknown, index: number) => {
      if (index !== undefined) faces.push(index);
    },
    render: () => {},
  } as unknown as T.WebGLRenderer;
  const scene = new T.Scene(),
    root = new T.Group(),
    body = new T.Group();
  const take = (time: number, speed: number, covered = false) =>
    cube.render(gl, scene, root, body, time, speed, covered);
  for (let i = 0; i < 6; i++) assert.ok(take(0, 1));
  assert.deepEqual(faces, [0, 1, 2, 3, 4, 5]);
  assert.equal(take(0.017, 1.9), false);
  assert.equal(take(0.018, 2.1), true);
  assert.equal(take(0.035, 1.9), true);
  assert.equal(take(0.052, 1.6), false);
  assert.equal(take(0.067, 1.6), true);
  assert.equal(take(0.068, 1.6, true), true);
  assert.deepEqual(faces.slice(6), [0, 1, 2, 0]);
  for (let i = 1; i < 6; i++) take(0.068, 1.6, true);
  assert.equal(take(0.085, 1.6, true), true);
  assert.equal(take(0.085, 1.6), true);
  for (let i = 1; i < 6; i++) take(0.085, 1.6);
  assert.equal(take(0.12, 1.6), true);
  root.position.x = 80;
  assert.equal(take(0.12, 1.6), true);
  assert.equal(take(0.12, 1.6), true);
  assert.equal(take(0.1, 1.6), true);
  assert.deepEqual(faces.slice(-4), [0, 0, 1, 0]);
  cube.dispose();
});

test("Reflejos · después de un cambio de rasante vuelve a separar las vistas en marcha lenta", () => {
  const wet = new WetReflection(2),
    cube = new StreetReflections(2, true);
  const gl = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render: () => {},
  } as unknown as T.WebGLRenderer;
  const scene = new T.Scene(),
    root = new T.Group(),
    body = new T.Group();
  const cam = new T.PerspectiveCamera(66, 16 / 9, 0.04, 7500);
  cam.position.y = 1.3;
  cam.updateMatrixWorld();
  const dt = 1 / 120;
  let lastFace = -1,
    lastRoad = -1;
  // 41 is coprime with four, so the forced redraws cover every phase.
  for (let i = 0; i < 41 * 8; i++) {
    const time = 1 + i * dt;
    root.position.x = -time;
    const face = cube.render(gl, scene, root, body, time, 1, false);
    const grade = (Math.floor(i / 41) % 2) * 0.025;
    const road = wet.render(
      gl,
      scene,
      root,
      cam,
      time,
      1,
      0,
      grade,
      undefined,
      0,
      false,
      cube.roadLead(time, dt, false),
    );
    if (face) lastFace = i;
    if (road) lastRoad = i;
    if (i % 41 === 0) assert.ok(road);
    if (i % 41 > 10 && (face || road))
      assert.equal(Math.abs(lastFace - lastRoad), 2);
    assert.ok(i - lastRoad < 4 && i - lastFace < 4);
  }
  cube.dispose();
  wet.dispose();
});

test("Al alternar calzada, carrocería y espejos se mantiene el plazo de cada imagen incluso al saltar fotogramas", (t) => {
  for (const hz of [60, 120, 90, 144, 30])
    for (const speed of [4, 1.3, -1.6])
      for (const cadence of ["regular", "stalls", "repeated"]) {
        if (cadence === "repeated" && hz !== 120) continue;
        const { cam, updates } = mirrorRig(),
          wet = new WetReflection(2),
          cube = new StreetReflections(2, true);
        const gl = {
          shadowMap: { autoUpdate: true },
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          render: () => {},
        } as unknown as T.WebGLRenderer;
        const scene = new T.Scene(),
          root = new T.Group(),
          body = new T.Group();
        cam.position.y = 1.3;
        cam.updateMatrixWorld();
        let last = -1,
          road = -1,
          face = -1,
          tick = 0,
          overlap = 0,
          heavy = 0,
          pairs = 0,
          faces = 0,
          roads = 0;
        const seen = new Map<number, number>();
        const repeated = cadence === "repeated";
        let paneDraws = 0;
        for (let i = 0; i < hz * (repeated ? 10 : 5); i++) {
          if (cadence === "stalls" && i % 37 === 0) tick += 3;
          if (repeated) tick = (i * 37) % 201 < 15 ? -1 : 0;
          const time = 1 + Math.floor((i * 120) / hz + tick) / 120;
          const dt = time - last;
          root.position.x = -time * speed;
          const probe = cube.render(gl, scene, root, body, time, speed, false);
          const roadDraw = wet.render(
            gl,
            scene,
            root,
            cam,
            time,
            1,
            0,
            0,
            undefined,
            0,
            false,
            cube.roadLead(time, dt, false),
          );
          const list = updates.due(
            cam.projectionMatrix,
            time,
            last,
            0.06,
            mirrors,
            wet.mirrorLead(time, dt, probe, false, cube.due(time + 2 * dt)),
            probe && !cube.due(time + 2 * dt),
          );
          if (i >= hz) {
            faces += Number(probe);
            roads += Number(roadDraw);
            if (+probe + +roadDraw + list.length > 1) pairs++;
          }
          if (i > 10) {
            if (probe && roadDraw) overlap++;
            if (+probe + +roadDraw + list.length >= 3) heavy++;
          }
          paneDraws += list.length;
          for (const side of list) {
            assert.notEqual(seen.get(side), time);
            seen.set(side, time);
          }
          for (const side of mirrors)
            assert.ok(time - seen.get(side)! < 0.060001);
          if (roadDraw) road = time;
          if (probe) face = time;
          assert.ok(
            time - road < 0.032001 &&
              time - face < (Math.abs(speed) < 2 ? 0.031001 : 0.015001),
          );
          assert.ok(gl.shadowMap.autoUpdate && body.visible);
          last = time;
        }
        if (hz === 120 || hz === 60)
          t.diagnostic(
            JSON.stringify({
              hz,
              speed,
              cadence,
              overlap,
              heavy,
              paneDraws,
              faces,
              roads,
              pairs,
            }),
          );
        if (cadence === "regular" && hz >= 60) {
          assert.equal(faces, Math.abs(speed) < 2 ? 120 : 240);
          assert.equal(roads, 120);
          if (Math.abs(speed) < 2) {
            assert.equal(overlap, 0);
            assert.equal(heavy, 0);
            if (hz >= 120) assert.equal(pairs, 0);
          }
        }
        if (hz === 120 && cadence === "regular") {
          assert.equal(overlap, 0);
          assert.equal(heavy, 0);
        }
        if (repeated) {
          assert.ok(heavy <= 3);
          assert.ok(paneDraws <= 520);
        }
        cube.dispose();
        wet.dispose();
      }
});

test("Retrovisores · recuperan el desfase tras un cambio de rasante al maniobrar a 120 Hz", () => {
  function exercise(offset: number, recover: boolean, transition: number) {
    const { cam, updates } = mirrorRig();
    const seen = new Map<number, number>();
    let conflicts = 0,
      refreshes = 0,
      late = 0;
    for (let i = 0; i < 480; i++) {
      const tick = i + 120,
        t = tick / 120;
      // A face at tick 0 and wet road at tick 2 of each cycle.
      // A brief run of double updates as the cadence changes,
      // then resume at the opposite phase.
      const phase = (i + offset + (i >= 10 + transition ? 2 : 0)) % 4;
      const lead =
        i >= 10 && i < 10 + transition
          ? i % 2 === 0
            ? 0
            : 2 / 120
          : phase === 1
            ? 1 / 120
            : phase === 3
              ? 2 / 120
              : 0;
      const due = updates.due(
        cam.projectionMatrix,
        t,
        i ? (tick - 1) / 120 : -1,
        0.06,
        mirrors,
        lead,
        recover && phase === 0,
      );
      if (i >= 40) {
        if ((phase === 0 || phase === 2) && due.length) conflicts++;
        if (due.length > 1) late++;
        refreshes += due.length;
      }
      for (const side of due) seen.set(side, t);
      for (const side of mirrors) assert.ok(t - seen.get(side)! < 0.060001);
    }
    return { conflicts, refreshes, late };
  }
  let before = 0;
  for (let offset = 0; offset < 4; offset++)
    for (let transition = 0; transition <= 16; transition++) {
      const control = exercise(offset, false, transition),
        current = exercise(offset, true, transition);
      before += control.conflicts;
      assert.equal(current.conflicts, 0);
      assert.equal(current.late, 0);
      assert.ok(current.refreshes <= control.refreshes + 1);
    }
  assert.ok(before > 40);
});

test("Alta · el límite temporal de reflejos conserva los plazos del retrovisor, la pendiente y las vistas tras volver del túnel", (t) => {
  const run = (hz: number, limited: boolean, lead: boolean, speed: number) => {
    const { cam, updates } = mirrorRig(),
      wet = new WetReflection(2),
      cube = new StreetReflections(2, true);
    const gl = {
      shadowMap: { autoUpdate: true },
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      render: () => {},
    } as unknown as T.WebGLRenderer;
    const scene = new T.Scene(),
      root = new T.Group(),
      body = new T.Group();
    cam.position.y = 1.3;
    cam.updateMatrixWorld();
    let last = -1,
      face = -1,
      road = -1,
      coincide = 0,
      faces = 0,
      roads = 0;
    const panes = new Map<number, number>();
    for (let i = 0; i < hz * 8; i++) {
      const time = 1 + Math.floor((i * 120) / hz) / 120;
      const dt = time - last;
      root.position.x = -time * speed;
      const inside = i >= hz * 3 && i < hz * 4;
      const probe = cube.render(
        gl,
        scene,
        root,
        body,
        time,
        speed,
        inside,
        limited,
      );
      const advance = lead ? cube.roadLead(time, dt, limited) : 0;
      const roadDraw = wet.render(
        gl,
        scene,
        root,
        cam,
        time,
        1,
        0,
        i < hz * 5 + 1 ? 0 : 0.05,
        undefined,
        0,
        limited,
        advance,
      );
      const list = updates.due(
        cam.projectionMatrix,
        time,
        last,
        0.06,
        mirrors,
        wet.mirrorLead(time, dt, probe, limited, cube.due(time + 2 * dt)),
      );
      for (const side of list) panes.set(side, time);
      for (const side of mirrors) assert.ok(time - panes.get(side)! < 0.060001);
      if (probe) face = time;
      if (roadDraw) road = time;
      if (i === hz * 5 + 1) assert.ok(roadDraw);
      if (i === hz * 3 || i === hz * 4) assert.ok(probe);
      assert.ok(time - face < 0.031001 && time - road < 0.046001);
      if (i >= hz) {
        if (probe && roadDraw) coincide++;
        if (probe) faces++;
        if (roadDraw) roads++;
      }
      last = time;
    }
    cube.dispose();
    wet.dispose();
    return { coincide, faces, roads };
  };
  for (const hz of [60, 90, 120, 144]) {
    for (const speed of [1.4, 18]) {
      const full = run(hz, false, true, speed),
        control = run(hz, true, false, speed),
        current = run(hz, true, true, speed);
      t.diagnostic(JSON.stringify({ hz, speed, full, control, current }));
      assert.ok(current.faces + current.roads < full.faces + full.roads);
      if (hz === 120) assert.ok(current.coincide < control.coincide);
      assert.ok(
        current.roads <= control.roads + 3,
        JSON.stringify({ hz, speed, control, current }),
      );
    }
  }
});
