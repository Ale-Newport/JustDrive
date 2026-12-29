import { test } from "node:test";
import assert from "node:assert/strict";
import { DriverReach, HeadMotion } from "../core/head-motion.ts";

test("La mirada conserva la respuesta a frenada, giro y retorno entre 24 y 144 FPS", () => {
  function motion(fps: number) {
    const head = new HeadMotion(),
      trace = [];
    head.update(0, 0, 0, true);
    let frame = 0;
    for (const [x, y] of [
      [-8, 6],
      [-5, 7],
      [2, -7],
      [4, -4],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ]) {
      for (let j = 0; j < fps / 4; j++) {
        frame++;
        head.update(frame / fps, x, y, true);
        const snapshot = JSON.stringify(head);
        head.update(frame / fps, -10, 10, true);
        assert.equal(JSON.stringify(head), snapshot);
        assert.ok(
          Math.abs(head.side.position) <= 0.03 &&
            Math.abs(head.fore.position) <= 0.024,
        );
      }
      trace.push(head.fore.position, head.side.position);
    }
    assert.ok(trace[0] > 0.018 && trace[1] < -0.015);
    assert.ok(
      Math.max(Math.abs(trace.at(-1)!), Math.abs(trace.at(-2)!)) < 0.000003,
    );
    return trace;
  }
  const ref = motion(120);
  for (const fps of [24, 48, 60, 144]) {
    motion(fps).forEach((value, i) =>
      assert.ok(Math.abs(value - ref[i]) < 1e-10),
    );
  }
});
test("La cámara estabilizada y la revisión de un incidente descartan el impulso anterior", () => {
  const head = new HeadMotion();
  for (const [end, active] of [
    [0.25, false],
    [0, true],
    [6, true],
  ] as const) {
    head.update(0, 1, 1, true);
    head.update(0.24, 16, 16, true);
    assert.ok(head.fore.speed < 0 && head.side.speed < 0);
    head.update(end, 1, 1, active);
    for (const axis of [head.fore, head.side])
      assert.deepEqual(axis, { position: 0, speed: 0 });
  }
});

test("Al asomarse, el asiento y la mirada limitan el desplazamiento del ojo a cualquier cadencia", () => {
  function sample(fps: number) {
    const reach = new DriverReach();
    const positions = [];
    for (let i = 0; i < 2 * fps; i++) {
      reach.update(i < fps / 2, 1 / fps, true);
      const left = reach.offset(-0.92, 0);
      assert.ok(left.fore >= 0 && left.fore <= 0.2 && left.side >= -0.065);
      assert.equal(reach.offset(0.92, 0).side, -left.side);
      for (const seat of [-12, 0, 18]) {
        const { fore, side } = reach.offset(Math.PI / 2, seat);
        assert.ok(fore - seat / 100 <= 0.230001 && side <= 0.065);
      }
      if ((i + 1) % (fps / 4) === 0) positions.push(left.fore);
    }
    assert.ok(positions[1] > 0.198 && positions[2] < 0.028);
    assert.equal(positions.at(-1), 0);
    return positions;
  }
  const ref = sample(120);
  for (const fps of [24, 48, 60, 144])
    sample(fps).forEach((value, i) =>
      assert.ok(Math.abs(value - ref[i]) < 1e-10),
    );
});
test("La pausa mantiene el avance voluntario y el cambio de cámara o de instante lo cancela", () => {
  for (const [dt, driving] of [
    [0.1, false],
    [-1, true],
    [1, true],
    [NaN, true],
  ] as const) {
    const lean = new DriverReach();
    lean.update(true, 0.3, true);
    const before = lean.offset(-1, 18);
    assert.ok(before.fore > 0.18);
    lean.update(false, 0, true);
    assert.deepEqual(lean.offset(-1, 18), before);
    lean.update(true, dt, driving);
    assert.equal(lean.offset(0, 0).fore, 0);
    lean.update(false, 0.1, true);
    assert.equal(lean.offset(1, 0).side, 0);
  }
});
