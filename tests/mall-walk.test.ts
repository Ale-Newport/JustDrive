import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import details from "../core/mall-walk.json";
import {
  boulevards,
  kerbWidth,
  mallMarks,
  mallBars,
  mallGrates,
  mallContact,
  mallLip,
  mallArea,
  mallSlab,
  approachEdges,
  extension,
  replacedMall,
  joinsAtEnd,
} from "../core/mall.ts";
import { shoppingMarks } from "../core/farinos.ts";
import { at, frame } from "../core/light-frame.ts";
import { offset, avenueCurb } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { avenuePaths } from "../core/transit.ts";
import { Traffic } from "../core/traffic.ts";
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-6, `${a} frente a ${b}`);
const edges = [19416, 19422, 230985, 79976];

test("Pintor Felo Monzón · procedencia de las franjas, las líneas de detención y las juntas de la mediana", () => {
  const strips = details.walks.flatMap((w) => w.stripes);
  assert.equal(strips.filter((s) => s.paired).length, 59);
  assert.equal(strips.filter((s) => "inferred" in s).length, 2);
  assert.equal(strips.filter((s) => s.source === 0).length, 38);
  assert.equal(mallMarks.length, 179);
  assert.equal(new Set(shoppingMarks).size, 345);
  for (const w of details.walks) {
    assert.equal(w.stripes.length, 10);
    assert.ok(
      w.stripes.every(
        (s) => s.width > 0.25 && s.width < 0.8 && s.start < -1 && s.end > 1,
      ),
    );
    assert.ok(Math.abs(w.bars[0].u - w.bars[1].u) < 0.25);
    assert.ok(w.bars[w.source].samples >= 40);
  }
  assert.deepEqual(
    details.medians.map((s) => s.joints.length),
    [29, 28],
  );
  for (const { edges, joints } of details.medians) {
    for (const [a, b] of joints) assert.ok(Math.abs(a - b) <= 0.26);
    for (const [k, q] of edges[0].entries())
      assert.ok(Math.abs(q - edges[1][k]) < 0.17);
  }
});

test("Siete Palmas · cada línea de detención entra una sola vez en la huella y conserva el 50 % en el borde oblicuo", () => {
  for (const [j, line] of mallBars.entries()) {
    const r = boulevards[j >> 1];
    const { a, b, width } = line;
    assert.equal(shoppingMarks.filter((x) => x === line).length, 1);
    const p = {
      x: (a[0] + b[0]) / 2,
      z: (a[1] + b[1]) / 2,
      yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
    };
    for (const [index, s] of cars.entries()) {
      near(mallArea(r, p, r.yaw, s.tread), 1);
      for (const sign of [-1, 1]) {
        const hub = { ...at(0, width * sign * 0.5, p), yaw: r.yaw };
        const c = vehicle(
          index,
          offset(hub, -(1 - s.staticFront) * s.base, s.track / 2),
        );
        c.tyres[0].steer = 0.38 * sign;
        const patch = net.contactPlane(c, edges[j >> 1], s).patches![0];
        near(patch.paintShare!, 0.5);
        near(patch.height, 0.0005);
      }
    }
  }
});

test("Rejillas comerciales · la pendiente de cada borde determina la fracción de metal y la adherencia en lluvia", () => {
  assert.equal(mallGrates.length, 26);
  for (const { a, b, width } of mallGrates) {
    const p = {
      x: (a[0] + b[0]) / 2,
      z: (a[1] + b[1]) / 2,
      yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
    };
    const r = boulevards.find((r) => {
      const { u, q } = frame(p, r);
      return u > 0 && u < r.length && q > 4 && q < 6;
    })!;
    const patch = (q: number) => {
      const result: Patch = { material: "asphalt", height: 0 };
      mallContact(r, at(0, q, p), p.yaw, result, 0.2, 0.26);
      return result;
    };
    const full = patch(0),
      inside = patch(-0.4);
    near(full.drainShare!, 1);
    near(full.rise!, -0.008);
    assert.equal(inside.drainShare, undefined);
    for (const sign of [-1, 1]) {
      const half = patch((sign * width) / 2);
      near(half.drainShare!, 0.5);
      near(half.rise!, -0.004);
      assert.ok(half.bank! * sign > 0);
      assert.ok(
        patchGrip(full, true) < patchGrip(half, true) &&
          patchGrip(half, true) < patchGrip(inside, true),
      );
    }
  }
});

test("Siete Palmas · las 16 bocas de los rebajes ceden paso a la rueda y mantienen el bordillo después del vado", () => {
  for (const r of boulevards)
    for (const u of [0, r.length])
      for (const side of [-1, 1]) {
        const q = kerbWidth(r, u, side);
        near(mallLip(r, u), 0.023);
        near(mallSlab(r, u, 0.89), 0.014);
        near(mallSlab(r, u, 2.77), 0.14);
        for (const [index, s] of cars.entries()) {
          const hub = at(u, side * q, r),
            c = vehicle(
              index,
              offset(hub, -(1 - s.staticFront) * s.base, s.track / 2),
            );
          c.tyres[0].steer = 0.34;
          const patch = net.contactPlane(c, edges[r.index], s).patches![0];
          near(patch.pavingShare!, 0.5);
          near(patch.rise!, 0.0115);
          assert.ok(patch.bank! * side > 0);
          assert.equal(avenueCurb(c, r.way), undefined);
          const v = u === 0 ? 9 : u - 9;
          assert.ok(
            avenueCurb(
              vehicle(
                index,
                at(v, side * (kerbWidth(r, v, side) - s.track / 2), r),
              ),
              r.way,
            ),
          );
        }
      }
});
test("Siete Palmas · los cuatro empalmes terminan en la primera sección normal de la malla de aproximación", () => {
  for (const [index, i] of approachEdges.entries()) {
    const r = boulevards[index],
      l = net.len(i),
      end = joinsAtEnd(index),
      distance = extension(index, l);
    assert.ok(distance >= 12 && distance < 15 && l >= distance);
    const joint = end ? distance : l - distance;
    near(joint / 3, Math.round(joint / 3));
    for (const side of [-1, 1]) {
      near(kerbWidth(r, end ? r.length + 12 : -12, side), 3.12);
      assert.equal(
        replacedMall(i, joint + side * 1.5, l),
        end ? side < 0 : side > 0,
      );
    }
  }
});
test("Pintor Felo Monzón · no se reanuda la marcha al rebasar los 7,5 m de espera con el peatón todavía en la calzada", () => {
  const route = avenuePaths(net)[0];
  const p = offset(route.at(route.stops[0].station), -17, 12);
  const traffic = new Traffic(net, 3, 20);
  // Recreate the precise stopped position instead of relying on the
  // random slot to arrive there after more than a minute of other trips.
  const edge = 211667;
  let held = 0,
    placed = false,
    resumed = false;
  for (let n = 0; n < 65 * 30; n++) {
    traffic.tick(1 / 30, n / 30, p);
    const requested = traffic.avenue.requested.has(4278024228);
    if (requested && !placed) {
      const t = 1 - 7.32 / net.len(edge);
      traffic.agents.push({
        ...net.point(edge, t, true),
        slot: 11,
        edge,
        t,
        v: 0.04,
        wait: 0,
        next: 211668,
        indicator: 0,
        braking: true,
        done: false,
        target: 0.8,
      });
      placed = true;
    }
    const c = traffic.agents[0];
    if (!c) continue;
    if (!requested) {
      if (c.edge === 211668 && c.v > 1) {
        resumed = true;
        break;
      }
      continue;
    }
    assert.equal(c.edge, edge);
    assert.ok(c.v < 0.05 && (1 - c.t) * net.len(c.edge) > 7.25);
    if (
      traffic.avenue.walkers.some((w) => !w.route && w.style === 1 && w.walking)
    )
      held++;
  }
  assert.ok(held > 230 && resumed);
});
