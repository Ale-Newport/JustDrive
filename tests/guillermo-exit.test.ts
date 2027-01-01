import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { pavementJoint, jointStation } from "../apps/web/pavement-joint.ts";
import { angle, distance, width } from "../core/network.ts";
import { guillermoExit, guillermoEntry } from "../core/guillermo-exit.ts";
import {
  guillermoLines,
  mouthPoint,
  islandPaint,
} from "../core/guillermo-island.ts";
import { circleArea, circlePaint } from "../core/escaleritas.ts";
import { cars } from "../core/vehicle.ts";
import { hoyaLanding, dropLevel, halfStreet } from "../core/hoya-landing.ts";
import { landingPanels, landingZebra } from "../apps/web/hoya-landing.ts";
import type { Batch, V } from "../apps/web/world.ts";
import { scheduledBend, approachFrom } from "../core/transfer-bends.ts";
import { patchGrip } from "../core/surface.ts";

test("Aceras · las curvas de Hoya y Siete Palmas unen bordillo, cuneta y baldosa sin plegar el panel final", () => {
  const counts = new Map<number, number>();
  const place = (e: number, d: number, q: number) => {
    const { a, yaw: t } = net.segment(e);
    return {
      x: a.x + d * Math.cos(t) - q * Math.sin(t),
      z: a.z + d * Math.sin(t) + q * Math.cos(t),
    };
  };
  for (let i = 1; i <= net.edges.length / 3; i++) {
    const a = pavementJoint(net, i);
    if (a === undefined) continue;
    const road = net.way(i),
      node = net.to(i);
    const arms = net.levels!.around(node);
    assert.equal(arms.length, 2);
    if (net.controls.has(node)) assert.ok(node === 27324 || node === 27325);
    const adj = arms.find((j) => j !== -i)!;
    assert.ok(adj > 0);
    const b = pavementJoint(net, -adj);
    assert.ok(b !== undefined);
    counts.set(road[0], (counts.get(road[0]) ?? 0) + 1);
    for (const dir of [-1, 1])
      for (const o of [-0.18, 0, 0.22, 2.1]) {
        const q = dir * (width(road) / 2 + o),
          l = net.len(i);
        const end = jointStation(l, l, q, undefined, a),
          start = jointStation(0, net.len(adj), q, b, undefined);
        assert.ok(distance(place(i, end, q), place(adj, start, q)) < 0.00001);
        assert.ok(end > jointStation(l - 0.05, l, q, undefined, a));
        assert.ok(start < jointStation(0.05, net.len(adj), q, b, undefined));
      }
  }
  assert.equal(counts.get(40890551), 16);
  assert.equal(counts.get(32005222), 5);
  assert.equal((counts.get(325014761) ?? 0) + (counts.get(32880557) ?? 0), 6);
  assert.equal(
    [...counts.values()].reduce((a, b) => a + b),
    52,
  );
  assert.equal(pavementJoint(net, 19712), undefined);
});

test("GC-23 y Los Tarahales · el horario y la simulación enlazan el mismo par de carriles", () => {
  for (const [i, j] of [
    [-18796, 62461],
    [76465, 18797],
    [215912, 229180],
    [132410, -24470],
    [76392, -24462],
  ]) {
    const a = scheduledBend(net, [i, j], 0, 1)!;
    const b = scheduledBend(net, [i, j], 1, 0)!;
    assert.ok(a && b && distance(a, b) < 0.00001);
    assert.ok(Math.abs(angle(a.yaw - b.yaw)) < 0.00001);
    assert.equal(approachFrom(j, i), i);
    assert.equal(approachFrom(j, 18795), undefined);
    assert.equal(scheduledBend(net, [i, 18795], 0, 1), undefined);
  }
});

test("Escaleritas · posición y rumbo enlazan en los cuatro nodos de la salida sin pisar el cebreado", () => {
  const edges = [21757, 21758, -19713, -19712, -19711];
  let last = net.point(21757, 0.5, true);
  for (const e of edges) {
    for (let j = e === 21757 ? 50 : 0; j <= (e === -19711 ? 50 : 100); j++) {
      const p = guillermoExit(net, e, j / 100)!;
      assert.ok(p && p.scale >= 1 && p.scale < 2.6);
      assert.ok(distance(p, last) < 0.1);
      assert.ok(Math.abs(angle(p.yaw - last.yaw)) < 0.026);
      assert.ok(!islandPaint(p));
      last = p;
    }
  }
  assert.ok(distance(last, net.point(-19711, 0.5, true)) < 0.00001);
  assert.equal(guillermoExit(net, 19713, 0.25), undefined);
  assert.equal(guillermoExit(net, 21757, 0.49), undefined);
});

test("Escaleritas · la incorporación cruza el ceda una vez y conserva la trayectoria del tráfico del anillo", () => {
  let last = net.point(19711, 0.5, true),
    crossed = 0,
    painted = false;
  for (const e of [19711, 19712, 19713, 228927]) {
    for (let i = e === 19711 ? 50 : 0; i <= 100; i++) {
      const p = guillermoEntry(net, e, i / 100, 19713)!;
      assert.ok(p && p.scale >= 1 && p.scale < 1.2);
      assert.ok(distance(last, p) < 0.1);
      assert.ok(Math.abs(angle(last.yaw - p.yaw)) < 0.018);
      if (islandPaint(p)) {
        assert.equal(e, 228927);
        assert.ok(i >= 20 && i < 32);
        if (!painted) crossed++;
        painted = true;
      } else painted = false;
      last = p;
    }
  }
  assert.equal(crossed, 1);
  assert.ok(distance(last, net.point(228928, 0, true)) < 0.00001);
  assert.equal(guillermoEntry(net, 228927, 0.25, 21758), undefined);
  assert.equal(guillermoEntry(net, -19713, 0.75), undefined);
});

test("Escaleritas · la rueda en el borde del cebreado mezcla la adherencia de pintura y asfalto mojados", () => {
  const o = net.point(-19712, 0, true),
    spec = cars[0];
  assert.ok(distance(o, mouthPoint(0, 0)) < 0.00001);
  assert.equal(guillermoLines.length, 21);
  for (const { u, q, l, dx, dz } of guillermoLines) {
    const p = mouthPoint(u + (dx * l) / 2, q + (dz * l) / 2);
    assert.ok(circlePaint(p));
    assert.ok(circleArea(p, o.yaw + Math.atan2(dz, dx), 0.16) > 0.99);
  }
  const { u, q, l, dx, dz, width: w } = guillermoLines[0];
  const yaw = o.yaw + Math.atan2(dz, dx);
  const sample = (n: number, t = 0.75) => {
    const p = mouthPoint(u + l * dx * t - n * dz, q + l * dz * t + n * dx);
    const d = (1 - spec.staticFront) * spec.base;
    const car = {
      x: p.x - d * Math.cos(yaw) - spec.track * 0.5 * Math.sin(yaw),
      z: p.z - d * Math.sin(yaw) + spec.track * 0.5 * Math.cos(yaw),
      yaw,
    };
    return net.contactPlane(car, -19712, spec).patches![0];
  };
  // The hatch overlaps a sliver of the footprint at 67% of the border.
  const overlap = sample(w / 2, 0.67).paintShare!;
  assert.ok(overlap > 0.53 && overlap < 0.56);
  const half = sample(w / 2);
  assert.ok(Math.abs(half.paintShare! - 0.5) < 0.00001);
  assert.ok(Math.abs(half.height - 0.0005) < 1e-8);
  assert.ok(
    patchGrip(sample(0.42), true, false) > patchGrip(half, true, false),
  );
  assert.ok(patchGrip(half, true, false) > patchGrip(sample(0), true, false));
});

test("Hoya · diez bandas rectas entre las dos aceras, con asfalto entre ellas y antes del vado", () => {
  const car = cars[0];
  for (const node of [27324, 27325]) {
    const r = hoyaLanding(net, node)!;
    const edge = node === 27324 ? 26555 : 26556;
    const sample = (u: number, q: number) => {
      const p = r.world(u, q),
        yaw = r.yaw,
        d = (1 - car.staticFront) * car.base;
      return net.contactPlane(
        {
          x: p.x - d * Math.cos(yaw) - car.track * 0.5 * Math.sin(yaw),
          z: p.z - d * Math.sin(yaw) + car.track * 0.5 * Math.cos(yaw),
          yaw,
        },
        edge,
        car,
      ).patches![0];
    };
    let panels = 0;
    landingZebra(
      {
        quad(...args: V[]) {
          const corners = args.slice(0, 4).map(([x, , z]) => r.local({ x, z }));
          for (const { u, q } of corners)
            assert.ok(Math.abs(q) < r.lip(u, Math.sign(q)) - 0.3);
          const u = corners.reduce((s, p) => s + p.u / 4, 0),
            q = corners.reduce((s, p) => s + p.q / 4, 0);
          assert.ok(sample(u, q).paintShare! > 0.999);
          const edgeQ = (corners[0].q + corners[1].q) / 2;
          assert.ok(Math.abs(sample(u, edgeQ).paintShare! - 0.5) < 1e-6);
          assert.equal(sample(u, 2 * edgeQ - q).paintShare, undefined);
          panels++;
        },
      } as unknown as Batch,
      net,
      r,
      0xffffff,
    );
    assert.equal(panels, 10);
  }
});

test("Hoya · cuatro vados unen ambas aceras y llevan pies y ruedas a la misma cota", () => {
  for (const node of [27324, 27325]) {
    const r = hoyaLanding(net, node)!;
    assert.equal(net.controls.get(node)?.[2], "crossing");
    const edge = node === 27324 ? 26555 : 26556;
    for (const side of [-1, 1]) {
      for (const dir of [-1, 1]) {
        const link = dir > 0 ? edge + 1 : edge;
        const d = dir > 0 ? 3 : (net.len(link) % 3) + 3;
        const { a, yaw } = net.segment(link);
        for (const over of [0, 0.22, 0.73, 1.56, 2.1]) {
          const point = r.point(dir * r.station(d, side, over), side, over);
          const at = dir > 0 ? d : net.len(link) - d;
          const x =
            a.x +
            at * Math.cos(yaw) -
            side * (halfStreet + over) * Math.sin(yaw);
          const z =
            a.z +
            at * Math.sin(yaw) +
            side * (halfStreet + over) * Math.cos(yaw);
          assert.ok(distance(point, { x, z }) < 1e-5);
        }
        let panels = 0;
        const b = {
          xyz: [],
          pavement: { panel() {} },
          quad(...args: V[]) {
            panels++;
            for (const [x, y, z] of args.slice(0, 4))
              assert.ok(Number.isFinite(x + y + z));
          },
        } as unknown as Batch;
        landingPanels(b, net, r, dir, side, d);
        assert.equal(panels, 20);
      }
      for (const spec of cars) {
        const yaw = r.yaw;
        for (const over of [0.11, 0.9, 1.51]) {
          const p = r.point(0, side, over),
            d = (1 - spec.staticFront) * spec.base;
          const c = {
            x: p.x - d * Math.cos(yaw) - spec.track * 0.5 * Math.sin(yaw),
            z: p.z - d * Math.sin(yaw) + spec.track * 0.5 * Math.cos(yaw),
            yaw,
          };
          const patch = net.contactPlane(c, edge, spec).patches![0];
          assert.ok(patch.rise !== undefined);
          assert.ok(Math.abs(patch.rise! - dropLevel(0, over)) < 0.006);
          assert.ok(Math.abs(r.level(p)! - dropLevel(0, over)) < 1e-6);
          assert.ok(patch.pavingShare! > 0.9);
        }
      }
    }
  }
});
