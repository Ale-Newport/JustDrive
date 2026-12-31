import test from "node:test";
import assert from "node:assert/strict";
import { hoyaWalks } from "../core/hoya-walk.ts";
import { eastLip, homeSite, westLip } from "../core/home.ts";
import { at, frame } from "../core/light-frame.ts";
import { poleSites } from "../core/hoya-axis.ts";
import { distance } from "../core/network.ts";
import { companionOf, strollerAt, routeNear } from "../core/strolls.ts";
import { HoyaSlabs, wallGap } from "../apps/web/hoya.ts";
import { net } from "./network-fixture.ts";

test("Hoya · los dos paseos siguen las horas de salida y la identidad se conserva al volver a cargar el parque", () => {
  assert.deepEqual(hoyaWalks(23), []);
  assert.deepEqual(hoyaWalks(3), []);
  assert.deepEqual(
    hoyaWalks(22.5).map((r) => r.people),
    [1, 1],
  );
  assert.deepEqual(
    hoyaWalks(15.75).map((r) => r.people),
    [2, 2],
  );
  const a = hoyaWalks(17.67),
    b = hoyaWalks(17.67);
  assert.deepEqual(
    a.map((r) => r.people),
    [3, 3],
  );
  const ids = new Set<number>();
  for (const [j, r] of a.entries()) {
    assert.ok(routeNear(r, at(100, 0, homeSite), 42));
    assert.ok(!routeNear(r, { x: 46405, z: 11765 }, 172));
    for (let i = 0; i < r.people; i++) {
      const p = strollerAt(r, i, 170.51);
      assert.deepEqual(p, strollerAt(b[j], i, 170.51));
      ids.add(p.id);
      const friend = companionOf(r, i, 170.51, p);
      if (friend) ids.add(friend.id);
    }
  }
  assert.equal(ids.size, 8);
});

test("Hoya · en los dos sentidos se mantienen libres las fachadas, las luminarias y las rejillas de los árboles", () => {
  const trees = Object.values(net.palmas!.layers)
    .flat()
    .filter(([kind]) => kind === "tree")
    .map(([, , x, z]) => frame({ x: x / 10, z: z / 10 }, homeSite))
    .filter(({ u, q }) => u > 10 && u < 190 && Math.abs(q) < 10);
  assert.ok(trees.length > 40);
  const lamps = poleSites.map(([u, q]) => at(u, q));
  for (const [west, r] of hoyaWalks(18).entries()) {
    const period = 2 * (r.length / r.pace + r.pause);
    for (let k = 0; k <= Math.ceil(period * 10); k++) {
      const t = k / 10;
      const people = [];
      for (let i = 0; i < r.people; i++) {
        const first = strollerAt(r, i, t);
        people.push(first);
        const friend = companionOf(r, i, t, first);
        if (friend) people.push(friend);
      }
      for (const [i, p] of people.entries()) {
        const { u, q } = frame(p, homeSite);
        const kerb = west ? q - westLip(u) : -q - eastLip(u);
        assert.ok(kerb > 1.8 && kerb < 4.2);
        if (!west) assert.ok(wallGap(p.x, p.z) > 0.55);
        for (const lamp of lamps) assert.ok(distance(p, lamp) > 1.5);
        for (const a of trees) {
          if (Math.abs(a.u - u) > 2) continue;
          const past = Math.max(0, Math.abs(a.u - u) - 0.76);
          const across = Math.max(
            0,
            Math.abs(a.q - q) - (west ? 0.665 : 0.545),
          );
          assert.ok(Math.hypot(past, across) > 0.25);
        }
        for (let j = 0; j < i; j++) assert.ok(distance(p, people[j]) > 0.54);
      }
    }
  }
});

test("Hoya · la suela usa la diagonal de cada baldosa, también tras volver a cargar la calle", () => {
  const slab = new HoyaSlabs();
  const tile = (u: number, q: number, y: number): [number, number, number] => {
    const p = at(u, q, homeSite);
    return [p.x, y, p.z];
  };
  for (const sign of [-1, 1]) {
    const sample = (a: number, b: number) =>
      slab.level(at(60 + 3 * a, sign * (7.75 + b), homeSite))!;
    for (const base of [54, 57]) {
      slab.add(
        60,
        sign > 0,
        tile(60, sign * 7.75, base),
        tile(60, sign * 8.75, base + 0.12),
        tile(63, sign * 8.75, base + 0.08),
        tile(63, sign * 7.75, base + 0.04),
      );
      for (const [a, b, h] of [
        [0.25, 0.25, 0.02],
        [0.25, 0.75, 0.08],
        [0.75, 0.25, 0.04],
      ])
        assert.ok(Math.abs(sample(a, b) - base - h) < 1e-8);
    }
    assert.equal(sample(0.25, -0.2), undefined);
  }
});
