import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, distance } from "../core/network.ts";
import { landingPair, walker } from "../core/traffic.ts";
import { hoyaLanding } from "../core/hoya-landing.ts";
import { hullDistance } from "../core/contact.ts";
import { crossingGround, streetGait } from "../apps/web/street-gait.ts";
import { outfit } from "../apps/web/pedestrian.ts";
import { at } from "../core/light-frame.ts";

test("Hoya · la actividad del barrio y el control de peatones regulan las dos parejas sin cambiar el examen", () => {
  for (const i of [26555, 26556]) {
    for (const hour of [undefined, 0, 4, 22, 23])
      assert.equal(landingPair(net, i, 7, hour, 3), undefined);
    assert.equal(landingPair(net, i, 7, 18, 0), undefined);
    assert.equal(landingPair(net, i, 7, 18, 1.5), undefined);
    assert.equal(
      landingPair(net, i, 7, 11, 3)?.length,
      i === 26555 ? undefined : 2,
    );
    assert.equal(
      landingPair(net, i, 7, 18, 2)?.length,
      i === 26555 ? undefined : 2,
    );
    assert.equal(landingPair(net, i, 7, 18, 3)?.length, 2);
  }
  assert.equal(landingPair(net, 20021, 7, 18, 3), undefined);
});

test("Hoya · ida y vuelta a 120 Hz por cada vado con dos ritmos y un solo intervalo de cesión", () => {
  const size = { length: 0.39, width: 0.46 };
  for (const i of [26555, 26556]) {
    const r = hoyaLanding(net, net.to(i))!;
    let last,
      turns = 0,
      stagger = 0,
      chat = 0,
      look = 0;
    for (let k = 0; k <= 120 * 90; k++) {
      const t = k / 120;
      const pair = landingPair(net, i, t, 18, 3)!;
      const opposite = landingPair(net, -i - 1, t, 18, 3)!;
      const crossing = !!walker(net, i, t);
      assert.notEqual(pair[0].style, pair[1].style);
      if (!k) {
        const [a, b] = pair.map((p) => outfit(p.style));
        assert.notEqual(a[0], b[0]);
        assert.notEqual(a[2], b[2]);
        assert.notEqual(a[6], b[6]);
      }
      assert.ok(hullDistance(pair[0], size, pair[1], size) > 0.38);
      if (pair[0].walking && last?.[0].resting) turns++;
      if (pair[0].action === "chat") chat++;
      if (pair[0].action === "look") look++;
      for (const [j, p] of pair.entries()) {
        assert.equal(p.walking, crossing);
        assert.equal(p.resting, !crossing);
        assert.equal(p.style, opposite[j].style);
        assert.ok(distance(p, opposite[j]) < 1e-8);
        assert.ok(Math.abs(r.local(p).u) < 0.6);
        if (!crossing) assert.ok(p.elevation! > 0.06);
        if (last) {
          assert.ok(distance(p, last[j]) < 0.014);
          assert.ok(Math.abs(angle(p.yaw - last[j].yaw)) < 0.025);
          assert.equal(p.style, last[j].style);
        }
      }
      stagger = Math.max(
        stagger,
        Math.abs(pair[0].distanceWalked! - pair[1].distanceWalked!),
      );
      last = pair;
    }
    assert.ok(turns >= 2 && stagger > 0.37 && chat > 0 && look > 0);
  }
});

test("Hoya · las dos suelas se apoyan en las rampas y en cada franja, con apoyo fijo al avanzar el torso", () => {
  const height = (x: number, z: number) => net.height(x, z);
  for (const i of [26555, 26556]) {
    const r = hoyaLanding(net, net.to(i))!;
    const start = i === 26555 ? 34 : 16;
    const previous = new Map<string, { x: number; z: number; y: number }>();
    let stationary = 0;
    for (let k = 0; k < 1400; k++) {
      for (const p of landingPair(net, i, start + k / 120, 18, 3)!) {
        if (!p.walking) continue;
        const origin = height(p.x, p.z) + p.elevation! + 0.018;
        const surface = crossingGround(p, height, origin, net)!;
        const pose = streetGait(p.distanceWalked!, true, 1, 1, surface, p.leg);
        for (const side of ["left", "right"] as const) {
          const shoe = pose[side];
          const key = p.style + side;
          if (Math.abs(shoe.soleY - shoe.surface - 0.023) > 1e-8) {
            previous.delete(key);
            continue;
          }
          const foot = at(-shoe.soleZ, shoe.soleX, p);
          const point = { ...foot, y: origin + shoe.surface };
          const before = previous.get(key);
          if (before) {
            assert.ok(distance(point, before) < 1e-6);
            assert.ok(Math.abs(point.y - before.y) < 1e-6);
            stationary++;
          }
          previous.set(key, point);
          const { q } = r.local(foot);
          if (Math.abs(q) > 5.5)
            assert.ok(point.y - height(foot.x, foot.z) > 0.015);
          if (Math.abs(q) < 5 && Math.abs(q - Math.floor(q) - 0.5) < 0.2)
            assert.ok(point.y - height(foot.x, foot.z) > 0.025);
        }
      }
    }
    assert.ok(stationary > 1800);
  }
});
