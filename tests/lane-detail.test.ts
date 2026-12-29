import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { cars, advance, vehicle } from "../core/vehicle.ts";
import { homeSite, eastLip, lowLip } from "../core/home.ts";
import survey from "../core/hoya-crossing.json";
import { paint, type Patch } from "../core/surface.ts";
import { offset } from "../core/parking.ts";
import { forecourt, pad, padArea, padMarks } from "../core/forecourt.ts";
import { reverseSite } from "../core/reverse-bay.ts";

const idle = { gas: 0, brake: 1, steer: 0, clutch: 1, hand: true };
function close(a: number, b: number) {
  assert.ok(Math.abs(a - b) < 1e-6, a + " frente a " + b);
}
function wheelAt(index: number, point: typeof homeSite, j: number) {
  const s = cars[index];
  return vehicle(
    index,
    offset(
      point,
      -((j < 2 ? 1 : 0) - s.staticFront) * s.base,
      (j % 2 ? -0.5 : 0.5) * s.track,
    ),
  );
}

test("Cobertura de los extremos del aparcamiento y de los trazos oblicuos de Siete Palmas", () => {
  assert.deepEqual(forecourt.observed, [1, 2, 3, 6]);
  assert.deepEqual(forecourt.northEnds, [5, 5.05, 5.05, 4.95, 5, 5, 5.1]);
  for (const [i, d] of forecourt.northEnds.entries()) {
    const p = pad(forecourt.pitch * i, -d, -Math.PI / 2);
    close(padArea(p, p.yaw, 0.2), 0.115 / 0.4);
    close(padArea(offset(p, 0.08, 0), p.yaw, 0.2), 0);
    close(padArea(offset(p, -0.08, 0), p.yaw, 0.2), 0.115 / 0.2);
  }
  for (const { a, b } of padMarks) {
    const p = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 };
    for (const yaw of [0, 0.45, 1.9, -2.14]) {
      const k = padArea(p, yaw, 0.21);
      assert.ok(k > 0.3 && k <= 1);
      close(k, padArea(p, yaw + Math.PI, 0.21));
    }
  }
});
test("Cada huella mezcla pintura y hormigón en lugar de asfalto, con agarre propio en seco y mojado", () => {
  const edge = reverseSite(net)!.edge;
  for (const [index, s] of cars.entries())
    for (let j = 0; j < 4; j++)
      for (const wet of [false, true]) {
        const p = pad(forecourt.pitch * 2 + 0.08, -2, -Math.PI / 2);
        const c = wheelAt(index, p, j);
        c.tyres[j].steer = 0.23;
        const plane = net.contactPlane(c, edge, s);
        const patch = plane.patches![j];
        const k = padArea(p, p.yaw + 0.23, s.tread);
        assert.ok(k > 0.29 && k < 0.55);
        assert.equal(patch.material, "concrete");
        assert.equal(patch.paintBase, "concrete");
        close(patch.paintShare!, k);
        advance(c, idle, plane, wet);
        close(c.tyres[j].grip, wet ? 0.58 - 0.14 * k : 0.92 - 0.06 * k);
      }
});
test("Cuatro ruedas y ambos sentidos sobre las diez bandas de Hoya y los dos trazos de detención, incluida la unión sur", () => {
  assert.equal(survey.full, 7);
  assert.equal(survey.partial, 1);
  const c = cars[0];
  for (const [a, b, x, z] of paint) {
    for (const sign of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const p = offset(homeSite, (a + b) * 0.5, (x + z) * 0.5);
        if (sign < 0) p.yaw += Math.PI;
        const car = wheelAt(0, p, j);
        for (const edge of [20021, 20022]) {
          const patch = net.contactPlane(car, sign * edge, c).patches![j];
          assert.equal(patch.material, "paint");
          close(patch.paintShare!, 1);
        }
      }
  }
  const p = offset(homeSite, 213.09, -1.4);
  for (const edge of [-20022, 20021]) {
    const patch = net.contactPlane(wheelAt(0, p, 0), edge, c).patches![0];
    assert.equal(patch.material, "paint");
    close(patch.paintShare!, 1);
  }
});
test("Las rampas de Hoya dan la misma cota, con pendiente y peralte opuestos al invertir la marcha", () => {
  const center = (survey.fromU + survey.toU) / 2;
  for (const [index, s] of cars.entries())
    for (const side of [-1, 1]) {
      const lip = side < 0 ? eastLip(center) : 5.33;
      function sample(d: number, angle: number, j: number): Patch {
        const p = offset(homeSite, center, side * (lip + d));
        p.yaw += angle;
        return net.contactPlane(
          wheelAt(index, p, j),
          angle < 0 ? -20021 : 20021,
          s,
        ).patches![j];
      }
      for (let j = 0; j < 4; j++) {
        const a = sample(-0.07, (side * Math.PI) / 2, j),
          b = sample(-0.07, (-side * Math.PI) / 2, j);
        assert.ok(a.grade! > 0.05 && a.grade! < 0.12);
        close(a.grade!, -b.grade!);
        close(a.bank!, -b.bank!);
        close(a.rise!, b.rise!);
        // A turned tyre rolls over its shorter axis. The slopes equal the
        // change across the corresponding full dimension of the patch.
        const slope = (span: number) =>
          (lowLip * (1.5 - 0.5 * (span / 0.33) ** 2)) / 0.33;
        // The curb itself also tapers slightly across the patch.
        assert.ok(
          Math.abs(side * sample(-0.065, 0, j).bank! - slope(s.tread)) <
            0.00025,
        );
        assert.ok(
          Math.abs(
            sample(-0.065, (side * Math.PI) / 2, j).grade! -
              slope(0.7 * s.tread),
          ) < 0.00025,
        );
        close(sample(0.26, 0, j).rise!, lowLip);
        assert.equal(sample(0.26, 0, j).material, "paving");
        assert.equal(sample(-0.39, 0, j).rise, undefined);
      }
    }
});
