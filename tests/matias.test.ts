import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { OuterWalks } from "../core/cycling.ts";
import plan from "../core/matias.json";
import {
  arenaCrossings,
  arenaArea,
  arenaStrokes,
  arenaWay,
  arenaStart,
  arenaEnd,
  arenaPaint,
  arenaRamp,
  axis,
  atCourt,
  courtPoint,
  crossOffset,
  curb,
  cycleAxis,
  kerbHeight,
  matias,
  pathWidth,
  westCurb,
} from "../core/matias.ts";
import { arenaCurb, offset, wheelExtent } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import {
  arenaMask,
  markPanel,
  maskStart,
  rowLength,
} from "../apps/web/arena-mask.ts";
import { Pavement } from "../apps/web/pavement.ts";
import { arenaTerrain } from "../apps/web/matias.ts";

function close(a: number, b: number, tolerance = 1e-7) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} frente a ${b}`);
}
test("Matías · el levantamiento conserva los tres nodos y la anchura de las 21 franjas", () => {
  assert.equal(arenaCrossings.length, 3);
  assert.deepEqual(
    arenaCrossings.map((s) => s.bike?.length ?? 0),
    [0, 9, 9],
  );
  for (const [j, s] of arenaCrossings.entries()) {
    const edge = [211888, 211889, 211893][j];
    assert.equal(net.way(edge)[0], arenaWay);
    assert.equal(net.controls.get(net.to(edge))![1], s.node);
    const p = courtPoint(s, 0, 0),
      b = net.segment(edge).b;
    close(p.x, b.x, 0.00001);
    close(p.z, b.z, 0.00001);
    const t = (s.lo + s.hi) / 2,
      yaw = matias.yaw + s.turn;
    assert.equal(s.stripes.length, 7);
    for (const [k, [q, w]] of s.stripes.entries()) {
      assert.ok(arenaPaint(courtPoint(s, t, q)));
      for (const heading of [yaw, yaw + 0.48, yaw + Math.PI]) {
        close(arenaArea(courtPoint(s, t, q), heading, 0.22), 1);
        close(arenaArea(courtPoint(s, s.lo, q), heading, 0.22), 0.5);
        close(arenaArea(courtPoint(s, t, q + w / 2), heading, 0.22), 0.5);
        if (k > 0)
          close(
            arenaArea(
              courtPoint(s, t, (q + s.stripes[k - 1][0]) / 2),
              heading,
              0.22,
            ),
            0,
          );
      }
      for (const end of [s.lo, s.hi]) {
        for (const sign of [-1, 1]) {
          const [u, r] = crossOffset(s, end, q + (w * sign) / 2);
          assert.ok(r >= westCurb(u) && r <= curb(u));
          close(kerbHeight(u), 0.028);
        }
      }
    }
  }
});

test("Matías · las doce carrocerías leen la misma huella girada y cargada que el pavimento", () => {
  for (const [j, s] of arenaCrossings.entries()) {
    const edge = [211888, 211889, 211893][j];
    for (const [i, spec] of cars.entries()) {
      for (const [q] of s.stripes) {
        const p = {
          ...courtPoint(s, s.lo + 0.03, q),
          yaw: matias.yaw + s.turn,
        };
        const c = vehicle(
          i,
          offset(p, -spec.base * (1 - spec.staticFront), spec.track / 2),
        );
        for (const factor of [0.7, 1, 1.3]) {
          c.tyres[0].load =
            spec.mass * 9.81 * spec.staticFront * 0.5 * factor ** 2;
          c.tyres[0].steer = 0.23;
          const fl = net.contactPlane(c, edge, spec).patches![0];
          const expected = arenaArea(p, p.yaw + 0.23, spec.tread, factor);
          assert.ok(expected > 0.5 && expected < 1);
          close(fl.paintShare!, expected);
          close(patchGrip(fl, true), 0.61 - 0.17 * expected);
          close(patchGrip(fl, false), 0.97 - 0.11 * expected);
        }
      }
    }
  }
});
test("Matías · límites de la bahía, separador, símbolos y carril bici", () => {
  assert.equal(plan.markings.access.length, 18);
  assert.equal(plan.markings.dashes.length, 24);
  assert.equal(plan.markings.signs.length, 7);
  assert.equal(arenaCrossings[0].stops?.length, 2);
  for (const {
    a: [u, q],
    b: [v, r],
  } of arenaStrokes) {
    assert.ok(arenaPaint(atCourt((u + v) / 2, (q + r) / 2)));
    for (const [t, h] of [
      [u, q],
      [v, r],
    ])
      assert.ok(h >= westCurb(t) && h <= curb(t));
  }
  for (const [s, q] of plan.track) close(cycleAxis(s), q);
  for (let u = 38; u < arenaEnd; u += 0.05) {
    assert.ok(cycleAxis(u) - pathWidth / 2 > curb(u) + 0.33);
    if (u < 305) assert.ok(arenaPaint(atCourt(u, -0.05)));
  }
  for (const u of [arenaStart, arenaEnd]) close(curb(u) - westCurb(u), 6.24);
});
test("Matías · bordillos y transición del apoyo en el tramo inclinado, incluso al este de un eje negativo", () => {
  for (const side of [-1, 1])
    for (const u of [0, 120, 335.9, 455, 542, 553, 561.8]) {
      const edge = side > 0 ? curb : westCurb;
      const turn = Math.atan((edge(u + 0.04) - edge(u - 0.04)) / 0.08);
      const yaw = matias.yaw + turn;
      const patch: Patch = { material: "asphalt", height: 0 };
      arenaRamp(atCourt(u, edge(u)), yaw, patch, 0.2, 0.3);
      close(patch.pavingShare!, 0.5);
      close(patchGrip(patch, true), 0.55);
      assert.ok(side * patch.bank! > 0);
      const walk: Patch = { material: "asphalt", height: 0 };
      arenaRamp(atCourt(u, edge(u) + 0.21 * side), yaw, walk);
      assert.equal(walk.material, "paving");
      close(walk.rise!, kerbHeight(u));
      for (const [i, spec] of cars.entries()) {
        const q =
          edge(u) -
          (side * (wheelExtent(spec, 0.28, kerbHeight(u)) - 0.027)) /
            Math.cos(turn);
        const c = vehicle(
          i,
          offset(
            { ...atCourt(u, q), yaw },
            -spec.base * (1 - spec.staticFront),
            (-side * spec.track) / 2,
          ),
        );
        c.tyres[side > 0 ? 1 : 0].steer = 0.28;
        const hit = arenaCurb(c);
        if (kerbHeight(u) < 0.072) {
          // The rear axle may already be outside a short dropped section.
          if (hit) assert.ok(hit.depth < 0.027);
        } else {
          assert.ok(hit);
          close(hit.depth, 0.027, 0.001);
          close(hit.nx * Math.cos(yaw) + hit.nz * Math.sin(yaw), 0, 0.0001);
        }
      }
    }
});
test("Matías · cobertura de las franjas y continuidad a ambos lados de los cortes de textura", () => {
  const texture = arenaMask();
  const { width, height, data } = texture.image;
  assert.ok(data && width <= 4096 && height <= 4096);
  const read = (u: number, q: number, d = 1) => {
    const p = new Pavement();
    markPanel(p, 18, u, u + d * 0.02, q, q + 1, q, q + 1);
    const [, , id, s, t] = p.runs;
    assert.equal(id, -4);
    return data[Math.floor(t * height) * width + Math.floor(s * width)];
  };
  for (const s of arenaCrossings) {
    const t = (s.lo + s.hi) * 0.5;
    for (const [i, [q]] of s.stripes.entries()) {
      assert.equal(read(...crossOffset(s, t, q)), 255);
      if (i)
        assert.equal(
          read(...crossOffset(s, t, (q + s.stripes[i - 1][0]) * 0.5)),
          0,
        );
    }
  }
  for (let u = maskStart + rowLength; u < arenaEnd; u += rowLength) {
    const q = axis(u) - 0.05;
    assert.equal(read(u, q, -1), read(u, q, 1));
    if (u < 305) assert.ok(read(u, q) > 200);
  }
  texture.dispose();
});
test("Arena · el terreno de las dos plazas queda debajo del tablero y no recorta la vía", () => {
  const base = net.groundHeight(45034, 11302.5);
  for (const [a, b, h] of [
    [334, 379, 0],
    [503, 561, -12.36],
  ])
    for (let u = a; u < b; u++)
      for (let q = 25.5; q <= 145.5; q += 2.5) {
        const { x, z } = atCourt(u, q);
        assert.ok(arenaTerrain(x, z, net.height(x, z), base) < base + h);
      }
  for (let u = 38; u < arenaEnd; u++)
    for (const q of [westCurb(u), curb(u), cycleAxis(u)]) {
      const { x, z } = atCourt(u, q);
      assert.equal(
        arenaTerrain(x, z, net.height(x, z), base),
        net.height(x, z),
      );
    }
});
test("Matías · el peatón de cada extremo espera al vehículo comprometido y reserva el cruce al siguiente", () => {
  for (const s of [arenaCrossings[0], arenaCrossings[2]]) {
    const walk = new OuterWalks();
    const observer = { ...courtPoint(s, -22, -9), yaw: matias.yaw + s.turn };
    for (const dir of [-1, 1]) {
      const car = (d: number, speed: number) => ({
        ...courtPoint(s, -d * dir, dir * 1.56),
        yaw: observer.yaw + (dir > 0 ? 0 : Math.PI),
        v: speed,
      });
      for (const t of [0, 3, 5, 6]) {
        walk.update(t, observer, [car(9, 8)], [], [], true);
        if (t === 0) continue;
        assert.equal(walk.node, s.node);
        assert.equal(walk.person?.walking, false);
        assert.equal(walk.gap(car(9, 8)), Infinity);
        assert.ok(Number.isFinite(walk.gap(car(34, 8))));
      }
      walk.update(7, observer, [], [car(7.5, 0)], [], true);
      assert.equal(walk.person?.walking, false);
      for (const t of [8, 10])
        walk.update(t, observer, [car(7, 0)], [], [], true);
      assert.ok(walk.person?.walking);
      assert.ok(walk.person.progress > 0);
      assert.ok(Number.isFinite(walk.gap(car(9, 8))));
      walk.update(22, observer, [], [], [], true);
      assert.equal(walk.node, undefined);
      assert.equal(walk.person, undefined);
      walk.update(23, observer, [], [], [], false);
    }
  }
});
