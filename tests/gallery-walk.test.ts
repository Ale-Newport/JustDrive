import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import plan from "../apps/web/mall.json";
import { Batch } from "../apps/web/world.ts";
import { shell, shopDoors } from "../apps/web/mall.ts";
import { shoes } from "../apps/web/shop-walk.ts";
import { galleryWalks, visitors, shopper } from "../apps/web/gallery-walk.ts";
import { angle, distance } from "../core/network.ts";
import { Pedestrian } from "../apps/web/pedestrian.ts";

const walks = plan.plots.flatMap((plot, i) => {
  const south = i === 1,
    ground = south ? net.height(45195.9, 12144.8) : net.height(45255.1, 11999);
  const low = ground - (south ? 6 : 3.1),
    high = ground + (south ? plot.height - 11.7 : 4.86);
  return shell(new Batch(), plot.outline, low, high, 0, 0).flatMap((w) => {
    if (south ? w.nx <= 0.62 : w.nx <= 0.25 || w.w <= 2.7) return [];
    return galleryWalks(w, shopDoors(w, net, low, high, south), south);
  });
});

test("Las visitas de Felo siguen la hora y la densidad sin ocupar los accesos", () => {
  assert.equal(walks.length, 11);
  assert.equal(walks.filter((w) => w.south).length, 4);
  const count = (h: number, c: number) =>
    walks.reduce((n, w) => n + visitors(w, h, c), 0);
  assert.deepEqual(
    [4, 9, 11, 18, 22].map((h) => count(h, 3)),
    [0, 2, 5, 15, 0],
  );
  assert.equal(count(18, 0), 0);
  assert.ok(count(18, 1) < count(18, 2) && count(18, 2) < count(18, 3));
  assert.equal(
    new Set(
      walks.flatMap((w) =>
        [false, true].map((f) => shopper(w, 0, true, f).style),
      ),
    ).size,
    22,
  );
  for (const w of walks) {
    assert.ok(w.length >= 5.8 && w.length <= 15);
    for (let j = 0; j <= 200; j++) {
      const x = w.x + (w.dx * j * w.length) / 200,
        z = w.z + (w.dz * j * w.length) / 200;
      for (const post of shoes[Number(w.south)])
        assert.ok(distance({ x, z }, post) > 0.85);
    }
  }
});

test("Se frenan ante el cristal, miran y cambian de dirección sin saltos ni solapes", () => {
  for (const w of walks) {
    const pair = visitors(w, 18, 3) === 2;
    let previous = shopper(w, 0, pair),
      steps = 0,
      stops = 0,
      chat = 0;
    for (let i = 1; i <= 3600; i++) {
      const t = i / 60;
      const p = shopper(w, t, pair);
      assert.ok(distance(p, previous) <= w.pace / 60 + 1e-8);
      assert.ok(Math.abs(angle(p.yaw - previous.yaw)) < 0.055);
      assert.ok(p.progress >= 0 && p.progress <= 1);
      if (p.walking) steps++;
      else stops++;
      if (pair) {
        const friend = shopper(w, t, true, true);
        assert.ok(distance(p, friend) > 0.88);
        if (p.action === "chat" && friend.action === "chat") chat++;
      }
      previous = p;
    }
    assert.ok(steps && stops && (!pair || chat));
  }
});

test("El asa acompaña a la mano y desaparece al reutilizar al peatón", () => {
  const actor = new Pedestrian(0),
    w = walks.find((w) => w.id === 90)!;
  let low = Infinity,
    high = -Infinity;
  for (let i = 0; i < 120; i++) {
    const p = shopper(w, i / 6, true);
    actor.move(p, 0, i / 6);
    const bag = actor.mesh.getObjectByName("paper-bag")!;
    assert.ok(bag.visible && bag.position.y > 0.54 && bag.position.y < 0.92);
    assert.ok(bag.position.x < -0.19);
    low = Math.min(low, bag.rotation.x);
    high = Math.max(high, bag.rotation.x);
    assert.ok(actor.mesh.count <= actor.mesh.instanceMatrix.count);
  }
  assert.ok(low < -0.12 && high > 0.12);
  const bag = actor.mesh.getObjectByName("paper-bag")!;
  actor.standby();
  assert.equal(bag.visible, false);
  actor.move(shopper(w, 0, true, true), 0, 0);
  assert.equal(bag.visible, false);
});
