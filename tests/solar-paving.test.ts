import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Pavement } from "../apps/web/pavement.ts";
import { solarPaving, landingPanels } from "../apps/web/hoya-landing.ts";
import type { Batch, V } from "../apps/web/world.ts";
import {
  footway,
  halfStreet,
  hoyaLanding,
  rampEdge,
} from "../core/hoya-landing.ts";
import { net } from "./network-fixture.ts";
import { at } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";

test("Recta del solar · losas continuas entre las rampas y bordillo cerrado por sus dos caras", () => {
  const l = net.len(26556);
  const axis = net.point(26556, 0, false);
  for (const side of [-1, 1]) {
    const xyz: number[] = [],
      pavement = new Pavement();
    const b = {
      xyz,
      pavement,
      quad(a: V, b: V, c: V, d: V) {
        xyz.push(...a, ...b, ...c, ...c, ...d, ...a);
      },
    } as unknown as Batch;
    const f = (s: number, q: number, h: number): V => {
      const p = at(s, q, axis);
      return [p.x, net.height(p.x, p.z) + h, p.z];
    };
    const end = l - 5;
    solarPaving(b, f, 3, end, side * halfStreet, side);
    assert.equal(xyz.length, 90);
    for (let j = 0; j < 4; j++) {
      assert.deepEqual(
        xyz.slice(18 * j + 6, 18 * j + 9),
        xyz.slice(18 * j + 21, 18 * j + 24),
      );
      assert.deepEqual(
        xyz.slice(18 * j + 12, 18 * j + 15),
        xyz.slice(18 * j + 18, 18 * j + 21),
      );
    }
    for (const [k, h] of [
      [0, 0],
      [6, 0.118],
      [24, 0.144],
      [42, 0.144],
      [60, 0.122],
      [78, 0.122],
    ]) {
      assert.ok(
        Math.abs(xyz[k + 1] - net.height(xyz[k], xyz[k + 2]) - h) < 1e-8,
      );
    }
    landingPanels(b, net, hoyaLanding(net, 27324)!, 1, side, 3);
    landingPanels(b, net, hoyaLanding(net, 27325)!, -1, side, 5, l);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    assert.ok(pavement.bind(g));
    const a = g.getAttribute("pavingType");
    for (const station of [3, end])
      for (const offset of [rampEdge, footway]) {
        const p = at(station, side * (halfStreet + offset), axis);
        const hit = new Set();
        for (let j = 0; j < a.count; j++) {
          if (
            a.getX(j) !== -2 ||
            distance(p, { x: xyz[j * 3], z: xyz[j * 3 + 2] }) > 0.0001
          )
            continue;
          assert.ok(Math.abs(a.getY(j) - station) < 0.0001);
          assert.ok(Math.abs(a.getZ(j) - offset) < 0.0001);
          hit.add(j < 30 ? "slab" : "ramp");
        }
        assert.equal(hit.size, 2);
      }
  }
});
