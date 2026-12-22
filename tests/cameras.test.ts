import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { FreeCamera } from "../apps/web/free-camera.ts";

test("Cámara libre · las flechas se mueven en ejes propios sin cambiar la física del vehículo", () => {
  for (let n = 0; n < 16; n++) {
    const a = (n * Math.PI) / 8,
      free = new FreeCamera(a),
      camera = new PerspectiveCamera();
    const start = { x: free.x, z: free.z };
    free.move(new Set(["ArrowRight", "ArrowUp"]), 0.1);
    assert.ok(
      Math.abs(Math.hypot(free.x - start.x, free.z - start.z) - 0.385) < 1e-8,
    );
    free.apply(camera, 1.9);
    assert.equal(camera.position.y, 4.05);
    const dir = camera.getWorldDirection(new Vector3());
    assert.ok(Math.abs(dir.x - Math.cos(a) * Math.cos(free.pitch)) < 1e-6);
    assert.ok(Math.abs(dir.z - Math.sin(a) * Math.cos(free.pitch)) < 1e-6);
    free.rotate(400, -5000);
    for (let i = 0; i < 190; i++)
      free.move(new Set(["ShiftLeft", "PageUp", "ArrowUp"]), 0.11);
    assert.ok(Math.abs(Math.hypot(free.x, free.z) - 72) < 1e-5);
    assert.equal(free.height, 42);
    assert.ok(free.pitch < Math.PI / 2);
    for (let i = 0; i < 190; i++) free.move(new Set(["PageDown"]), 0.1);
    assert.equal(free.height, 0.24);
  }
});

test("Desde el instructor los codos conservan la longitud del brazo al girar y la palma sigue el aro", async () => {
  const { elbowAt, seatedDriver } = await import("../apps/web/driver.ts");
  const { Group } = await import("three");
  const cabin = new Group(),
    wheel = new Group();
  wheel.position.set(0, -0.211, -0.382);
  const draw = seatedDriver(cabin, wheel, 0.182);
  const body = cabin.getObjectByName("pupil")!;
  const seat = new Vector3(0, 0, 0.033);
  for (let angle = -450; angle <= 450; angle += 15) {
    wheel.rotation.z = (angle * Math.PI) / 180;
    draw(true, seat, true);
    assert.ok(body.visible);
    for (const d of [-1, 1]) {
      const wrist = body.getObjectByName(
        d < 0 ? "left-hand" : "right-hand",
      )!.position;
      const shoulder = new Vector3(d * 0.156, -0.177, 0.066).add(seat);
      const bend = elbowAt(shoulder, wrist, d);
      assert.ok(
        Math.abs(wrist.distanceTo(wheel.position) - Math.hypot(0.182, 0.011)) <
          1e-6,
      );
      assert.ok(Math.abs(bend.distanceTo(shoulder) - 0.304) < 1e-6);
      assert.ok(Math.abs(bend.distanceTo(wrist) - 0.319) < 1e-6);
    }
  }
  draw(false, seat, false);
  assert.ok(!body.visible);
});
