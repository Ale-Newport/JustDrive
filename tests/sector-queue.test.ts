import { test } from "node:test";
import assert from "node:assert/strict";
import { SectorQueue, DepartureWindow } from "../apps/web/sector-queue.ts";
import plan from "../core/gc23.json";
import { edgeX, firstZ, lastZ, southbound } from "../core/gc23.ts";

test("GC-23 · las dos bocas, los arcenes y la diagonal quedan preparados sin reponer sectores en marcha", () => {
  for (const sign of [-1, 1]) {
    const w = new DepartureWindow();
    const start = sign > 0 ? { x: 46413.5, z: 11128 } : { x: 46415, z: 11765 };
    w.prepare({ ...start, yaw: (sign * Math.PI) / 2 }, true, plan.sections);
    let { x, z } = w.focus(start);
    let cells = w.window(x, z, 2);
    const count = cells.size;
    assert.ok(w.nearTile(47, 10, 870));
    assert.ok(w.nearTile(47, 12, 870));
    assert.ok(!w.nearTile(49, 10, 870));
    assert.ok(count >= 45 && count <= 60);
    const sections = plan.sections.filter((s) => southbound(s) === sign > 0);
    for (let d = start.z; d >= 11033 && d <= 11805; d += sign) {
      const section = sections.find((s) => firstZ(s) <= d && lastZ(s) >= d)!;
      for (const side of [-1, 1]) {
        const { x: a, z: b } = w.focus({ x: edgeX(section, d, side), z: d });
        if (x !== a || z !== b) {
          const next = w.window(a, b, 2);
          assert.ok(w.alongMotorway);
          for (const k of next.keys()) assert.ok(cells.has(k), k);
          cells = next;
          x = a;
          z = b;
        }
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++)
            assert.ok(cells.has(a + i + "_" + (b + j)));
      }
    }
    assert.ok(cells.size < count);
    assert.equal(w.window(x + 5, z, 2).size, 25);
    assert.equal(w.alongMotorway, false);
    assert.ok(!w.nearTile(47, 10, 870));
    assert.equal(w.window(x, z, 2).size, 25);
  }
});

test("GC-23 · con 4 GiB se cubren 280 m de los dos arcenes y se liberan los sectores ya pasados", () => {
  for (const sign of [-1, 1]) {
    const start = {
      x: sign > 0 ? 46413.5 : 46415,
      z: sign > 0 ? 11128 : 11765,
      yaw: (sign * Math.PI) / 2,
    };
    const w = new DepartureWindow();
    const initial = () => {
      const { x, z } = w.focus(start);
      return w.window(x, z, 2);
    };
    w.prepare(start, true, plan.sections, 2);
    assert.equal(initial().size, 30);
    assert.equal(w.alongMotorway, false);
    w.prepare(start, true, plan.sections, 8);
    const all = initial();
    w.prepare(start, true, plan.sections, 4);
    let cells = initial();
    assert.ok(cells.size <= 40 && cells.size < all.size);
    for (const k of cells.keys()) assert.ok(all.has(k));
    const sections = plan.sections.filter((s) => southbound(s) === sign > 0);
    let previous = "";
    for (let d = start.z; d >= 11033 && d <= 11805; d += sign) {
      const segment = sections.find((s) => firstZ(s) <= d && lastZ(s) >= d)!;
      for (const side of [-1, 0, 1]) {
        const lateral = side
          ? edgeX(segment, d, side)
          : (edgeX(segment, d, 1) + edgeX(segment, d, -1)) / 2;
        const { x, z } = w.focus({ x: lateral, z: d });
        if (previous !== x + "_" + z) {
          previous = x + "_" + z;
          const next = w.window(x, z, 2);
          assert.ok(w.alongMotorway);
          for (const k of next.keys()) assert.ok(cells.has(k), k);
          cells = next;
        }
        for (let a = x - 2; a <= x + 2; a++)
          for (let b = z - 2; b <= z + 2; b++) {
            const dx = Math.max(a * 160 - lateral, lateral - (a + 1) * 160, 0);
            const dz = Math.max(b * 160 - d, d - (b + 1) * 160, 0);
            if (Math.hypot(dx, dz) <= 280)
              assert.ok(cells.has(a + "_" + b), a + "_" + b);
          }
      }
    }
    assert.equal(w.window(287, 68, 2).size, 25);
    assert.equal(w.alongMotorway, false);
    w.prepare(start, true, plan.sections);
    assert.deepEqual(initial(), all);
  }
});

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

test("Alférez · un sector pesado vuelve a la cola entre fases y deja de esperar si pasa a ser el central", async () => {
  const { queue, frame, callbacks } = scheduler();
  let time = 0;
  const now = () => time;
  assert.equal(queue.budget(289, 74, now), undefined);
  queue.focus(287, 72, 2);
  assert.equal(queue.budget(287, 72, now), undefined);
  const pause = queue.budget(289, 74, now)!;
  time = 5.9;
  assert.equal(pause(), undefined);
  assert.equal(callbacks.size, 0);
  time = 6.1;
  const wait = pause();
  assert.ok(wait);
  assert.equal(callbacks.size, 1);
  time = 62;
  await frame();
  await wait;
  assert.equal(pause(), undefined);
  time = 72;
  const resume = pause();
  assert.ok(resume);
  queue.focus(289, 74, 2);
  await resume;
  assert.equal(callbacks.size, 0);
  time = 87;
  assert.equal(pause(), undefined);
});

test("GC-23 · al salir en alta solo se amplía la primera fila hacia la marcha, con ambos espejos cubiertos", () => {
  for (const sign of [-1, 1]) {
    const w = new DepartureWindow();
    const start = { x: 46416.81, z: 11128, yaw: (sign * Math.PI) / 2 };
    w.prepare(start, true);
    const { x, z } = w.focus(start);
    const rows = w.rows(x, z, 2);
    assert.deepEqual(
      rows,
      sign > 0 ? { first: 67, last: 72 } : { first: 66, last: 71 },
    );
    assert.deepEqual(w.rows(x, z, 2), rows);
    const next = w.rows(x, z + sign, 2);
    assert.equal(next.last - next.first, 4);
    assert.ok(next.first >= rows.first && next.last <= rows.last);
    assert.deepEqual(w.rows(x, z, 2), { first: 67, last: 71 });
    w.prepare(start, true);
    assert.deepEqual(w.rows(x + 1, z, 2), { first: 67, last: 71 });
    w.prepare(start);
    assert.deepEqual(w.rows(x, z, 1), { first: 68, last: 70 });
  }
});

test("Albahaca · el primer sector al avanzar ya está cargado y un retroceso vuelve al sector de Hoya", () => {
  const start = { x: 45937.847, z: 10719.217, yaw: 1.68807 };
  const w = new DepartureWindow();
  const first = { x: 287, z: 66 },
    next = { x: 287, z: 67 };
  assert.deepEqual(w.focus(start), first);
  w.prepare(start);
  assert.deepEqual(w.focus(start), next);
  assert.deepEqual(w.focus({ ...start, z: 10719.95 }), next);
  assert.deepEqual(w.focus({ ...start, z: 10721 }), next);
  assert.deepEqual(w.focus(start), first);
  w.prepare(start);
  assert.deepEqual(w.focus({ ...start, z: start.z - 13 }), first);
  assert.deepEqual(w.focus(start), first);
});
test("La ventana de salida conserva el centro real incluso en los dos sentidos de una diagonal y al saltar de ubicación", () => {
  for (const yaw of [
    Math.PI / 4,
    Math.PI * 1.25,
    Math.PI * 0.75,
    -Math.PI / 4,
  ]) {
    const w = new DepartureWindow();
    const x = 160 - Math.sign(Math.cos(yaw)),
      z = 160 - Math.sign(Math.sin(yaw));
    w.prepare({ x, z, yaw });
    const target = w.focus({ x, z });
    assert.deepEqual(target, { x: +(x < 160), z: +(z < 160) });
    assert.ok(
      Math.max(
        Math.abs(Math.floor(x / 160) - target.x),
        Math.abs(Math.floor(z / 160) - target.z),
      ) <= 1,
    );
    assert.deepEqual(w.focus({ x: 1600, z: 1600 }), { x: 10, z: 10 });
    assert.deepEqual(w.focus({ x, z }), { x: +(x > 160), z: +(z > 160) });
  }
});
