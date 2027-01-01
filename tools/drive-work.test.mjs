import { beginWork, workStats } from "./drive-work.mjs";
import test from "node:test";
import assert from "node:assert/strict";

test("Conducción · separa el tiempo entre llamadas de los pasos de tráfico y del dibujo", () => {
  let t = 10;
  const w = beginWork(() => t);
  const draw = (n) => {
    w.start(n);
    t += 0.5;
    const start = t;
    t += 0.5;
    w.population(start);
    for (let j = 0; j < 2; j++) {
      const a = t;
      t += 0.25;
      w.decision(a);
    }
    w.physicsDone(n + 5);
    t += 0.25;
    w.far();
    t += 0.5;
    w.farDone();
    t += 0.25;
    w.draw();
    t += 5;
    w.drawDone();
    t += 0.5;
    w.end();
  };
  draw(0);
  t += 10;
  draw(5);
  t += 1;
  draw(10);
  const data = w.finish(9);
  assert.equal(data.samples.length, 2);
  assert.deepEqual(data.samples[0], {
    start: 1,
    step: 0,
    steps: 5,
    span: 18,
    callback: 8,
    between: 10,
    population: 0.5,
    decisions: 0.5,
    otherPhysics: 0.5,
    distant: 0.5,
    prepare: 0.5,
    draw: 5,
    after: 0.5,
  });
  const result = workStats(data);
  assert.equal(result.over, 1);
  assert.equal(result.metrics.between.peak, 10);
  data.samples[0].draw = 6;
  assert.throws(() => workStats(data), /incompatibles/);
});
test("Conducción · descarta las capturas parciales o desbordadas", () => {
  const w = beginWork(() => 42, 1);
  w.start(10);
  w.end();
  w.start(11);
  w.drawDone();
  w.end();
  w.start(12);
  w.drawDone();
  w.end();
  assert.equal(w.finish(0).dropped, 1);
  assert.throws(() => workStats(w.finish(0)), /incompleto/);
});
