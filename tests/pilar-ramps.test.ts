import { checkRamp } from "./ramp-reference.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  pilarKerbs,
  pilarWalls,
  pilarRamps,
  pilarContact,
  pilarWay,
} from "../core/pilar.ts";
import { at, frame } from "../core/light-frame.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { net } from "./network-fixture.ts";

test("Hoya · sólo se puede franquear el frente rebajado de cada paso", () => {
  const walls = new Set(pilarWalls);
  const found = new Set();
  assert.equal(pilarRamps.length, 30);
  for (const k of pilarKerbs) {
    if (walls.has(k)) {
      assert.ok(k.height >= 0.072);
      continue;
    }
    const p = {
      x: k.x + (k.tx * k.length) / 2,
      z: k.z + (k.tz * k.length) / 2,
    };
    const hits = pilarRamps.filter((r) => {
      const f = frame(p, r.centre);
      return (
        Math.abs(f.u) < 2.65 && Math.abs(f.q * r.side - r.lip(f.u)) < 0.005
      );
    });
    assert.equal(hits.length, 1);
    found.add(hits[0]);
  }
  assert.equal(found.size, 30);
  assert.equal(pilarKerbs.length - walls.size, 355);
});

test("Rebajes · continuidad, reparto de adherencia, pendiente y cambio de signo al invertir la marcha", () => {
  for (const r of pilarRamps)
    for (const u of [-0.89, 0.89]) {
      const yaw = r.centre.yaw + (r.side * Math.PI) / 2;
      const patch = (depth: number, heading = yaw, steer = 0, scale = 1) => {
        const p = at(u, r.side * (r.lip(u) + depth), r.centre);
        const s: Patch = { height: 0, material: "asphalt" };
        pilarContact(p, heading, s, 0.23, steer, scale);
        return s;
      };
      const before = patch(-0.28);
      assert.equal(before.rise, undefined);
      // The leading edge is already on the blend before the hub is.
      assert.ok(patch(-0.2).rise! > 0);
      let last = 0;
      for (let j = -20; j <= 108; j++) {
        const a = patch(j * 0.01);
        const h = a.rise ?? 0;
        assert.ok(h >= last - 1e-8 && h - last < 0.002);
        last = h;
        assert.ok(patchGrip(a, true) < patchGrip(a, false));
      }
      for (const steer of [-0.21, 0, 0.27])
        for (const scale of [0.8, 1.15]) {
          const halfway = patch(0, yaw, steer, scale);
          assert.ok(Math.abs(halfway.pavingShare! - 0.5) < 1e-7);
        }
      for (let j = 110; j <= 166; j++) {
        const upper = patch(j * 0.01);
        assert.equal(upper.pavingShare, 1);
        assert.ok(upper.rise! >= 0.128 && Math.abs(upper.grade!) < 0.1);
      }
      const a = patch(0.57),
        b = patch(0.57, yaw + Math.PI);
      assert.equal(a.material, "paving");
      assert.equal(a.pavingShare, 1);
      assert.ok(Math.abs(patchGrip(a, true) - 0.49) < 1e-9);
      assert.ok(a.grade! > 0.06 && a.grade! < 0.17);
      assert.ok(
        Math.abs(a.grade! + b.grade!) < 1e-8 &&
          Math.abs(a.bank! + b.bank!) < 1e-8,
      );
      checkRamp(
        a.rise!,
        (delta, du) => r.rise(u + du, r.side * (r.lip(u) + 0.57 + delta)),
        Math.PI / 2,
        0.23,
      );
    }
});

test("Los dos neumáticos delanteros suben el rebaje y el muro lateral conserva la colisión", () => {
  for (const r of pilarRamps) {
    const edge = net.nearest(r.centre, 12).edge,
      way = net.way(edge)[0];
    assert.ok(pilarWay(way));
    for (const [index, s] of cars.entries()) {
      const yaw = r.centre.yaw + (r.side * Math.PI) / 2;
      const front = (1 - s.staticFront) * s.base;
      const c = vehicle(
        index,
        at(-front, 0, { ...at(0, r.side * (r.lip(0) + 0.58), r.centre), yaw }),
      );
      assert.equal(sackCurb(c, way), undefined);
      const { patches } = net.contactPlane(c, edge, s);
      for (const [j, p] of patches!.entries()) {
        if (j < 2) assert.ok(p.rise! > 0.06 && p.pavingShare === 1);
        else assert.equal(p.pavingShare, undefined);
      }
      if (r.walk.node < 0) continue;
      // In the aisles the straight section ends immediately beyond the
      // zebra. The raised kerb is on the approach, beside the stop bar.
      const station = "rim" in r ? -3.12 : 3.12;
      const side = vehicle(
        index,
        at(-front - 0.06, 0, {
          ...at(station, r.side * r.lip(station), r.centre),
          yaw,
        }),
      );
      assert.ok(sackCurb(side, way));
    }
  }
});
