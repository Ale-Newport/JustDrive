import { test } from "node:test";
import assert from "node:assert/strict";
import { SectorQueue } from "../apps/web/sector-queue.ts";
function scheduler() {
  const callbacks = new Map<number, () => void>();
  let id = 0;
  const queue = new SectorQueue(
    (run) => {
      callbacks.set(id, run);
      return id++;
    },
    (n) => callbacks.delete(n),
  );
  const order: string[] = [];
  const job = async (x: number, z: number) => {
    await queue.wait(x, z);
    order.push(x + "_" + z);
  };
  const frame = async () => {
    assert.equal(callbacks.size, 1);
    const [n, run] = [...callbacks][0];
    callbacks.delete(n);
    run();
    await Promise.resolve();
  };
  return { queue, job, frame, callbacks, order };
}
test("Hoya · los cinco sectores que entran al pasar z=11360 se priorizan desde el centro y se distribuyen en cinco fotogramas", async () => {
  const { queue, job, frame, callbacks, order } = scheduler();
  queue.focus(286, 71, 2);
  const ready = [284, 285, 286, 287, 288].map((x) => job(x, 73));
  await Promise.resolve();
  assert.deepEqual(order, []);
  for (let i = 0; i < 5; i++) {
    await frame();
    assert.equal(order.length, i + 1);
  }
  await Promise.all(ready);
  assert.deepEqual(order, ["286_73", "285_73", "287_73", "284_73", "288_73"]);
  assert.equal(callbacks.size, 0);
});
test("Al cambiar de sentido se liberan de inmediato el nuevo centro y los sectores caducados. Al cerrar no quedan esperas", async () => {
  const { queue, job, callbacks, order } = scheduler();
  queue.focus(286, 71, 1);
  const ready = [job(287, 71), job(285, 71), job(286, 70), job(286, 72)];
  queue.focus(286, 70, 1);
  await Promise.resolve();
  assert.deepEqual(order, ["286_70", "286_72"]);
  assert.equal(callbacks.size, 1);
  queue.focus(0, 0, 0);
  await Promise.all(ready);
  assert.equal(callbacks.size, 0);
  assert.equal(order.length, 4);
  await job(285, 70);
  assert.equal(callbacks.size, 0);
});
