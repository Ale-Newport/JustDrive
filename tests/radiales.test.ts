import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, distance, type Pose } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  radialArms,
  radialPaint,
  radialNodes,
  radialTrim,
  radialEnd,
  slab,
  outerLip,
  innerLip,
  radialFoot,
} from "../core/radiales.ts";
import {
  avenues,
  avenueMark,
  avenueArea,
  avenuePavement,
} from "../core/avenue.ts";
import { AvenueCrossings, refugeNodes } from "../core/avenue-crossings.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { radialRoad } from "../core/radiales.ts";
import { avenueCurb, offset, radialCars } from "../core/parking.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { patchGrip } from "../core/surface.ts";
import { approach, venues } from "../core/venues.ts";
import { valerianoLinks } from "../core/valeriano-lanes.ts";
import { valeriano } from "../core/valeriano.ts";
import survey from "../core/radiales.json";
const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
const edges = [
  [56489, 56491],
  [19425, 19412],
  [26538, 26572],
];
const leads = [
  [56489, 56492],
  [19425, 19413],
  [26538, 26573],
];
function tyre(p: Pose, i: number, edge: number) {
  const spec = cars[i];
  const c = vehicle(
    i,
    offset(p, -spec.base * (1 - spec.staticFront), spec.track / 2),
  );
  c.tyres[0].steer = 0.23;
  return net.contactPlane(c, edge, spec).patches![0];
}
test("En los seis pasos de Valeriano se conservan las lecturas de cada vuelo, incluidos los huecos", () => {
  assert.equal(radialNodes.size, 6);
  const stripes = survey.crossings.flatMap((x) => x.stripes);
  assert.deepEqual(
    [0, 1, 2].map((j) => stripes.filter((t) => t.flights[j]).length),
    [58, 60, 57],
  );
  assert.ok(
    stripes.every(
      (s) => s.loSource >= 0 && s.hiSource >= 0 && s.flights[s.source],
    ),
  );
  assert.deepEqual(
    survey.crossings.filter((x) => !x.bars.length).map((x) => x.node),
    [4278024211],
  );
  for (const x of survey.crossings)
    if (x.bars.length) {
      const [a, b] = x.bars;
      assert.ok(a.n > 30 && b.n > 30 && Math.abs(a.u - b.u) < 0.05);
    }
  for (const a of radialArms)
    for (const [j, l] of a.legs.entries()) {
      const edge = edges[a.index][j];
      assert.equal(net.controls.get(net.to(edge))![1], l.node);
      assert.ok(refugeNodes.has(l.node));
      for (const s of l.stripes) {
        const p = at(l.u, l.sign * s.q, a.site);
        assert.ok(avenuePavement(l.way, p));
        assert.ok(avenueMark(avenues[0], p));
        assert.ok(
          !avenueMark(avenues[0], at(l.u, l.sign * (s.q + 0.37), a.site)),
        );
        for (const i of cars.keys()) {
          const patch = tyre(p, i, edge);
          near(patch.paintShare!, 1);
          assert.ok(
            patchGrip(patch, true) <
              patchGrip({ material: "asphalt", height: 0 }, true),
          );
          const lip = tyre(
            at(l.u, l.sign * (s.q + s.width / 2), a.site),
            i,
            edge,
          );
          near(lip.paintShare!, 0.5);
        }
      }
    }
});

test("Las 26 diagonales y las cinco bandas comparten el área de contacto del neumático con el anillo", () => {
  assert.deepEqual(
    radialPaint.map((x) => x.bands.length),
    [7, 13, 6],
  );
  for (const a of radialArms) {
    for (const m of radialPaint[a.index].bands) {
      const u = (m.a[0] + m.b[0]) / 2,
        q = (m.a[1] + m.b[1]) / 2;
      const p = at(u, q, a.site);
      p.yaw += Math.atan2(m.b[1] - m.a[1], m.b[0] - m.a[0]);
      const edge = net.nearest(p, 18).edge;
      assert.ok(
        avenuePavement(net.way(edge)[0], p),
        JSON.stringify({ p, edge, u, q }),
      );
      for (const axis of avenues) near(avenueArea(axis, p, p.yaw, 0.21), 1);
      for (const i of cars.keys()) near(tyre(p, i, edge).paintShare!, 1);
    }
    for (const l of a.legs)
      if (l.bar) {
        const p = at(
          l.sign * (l.bar.u + l.bar.width / 2),
          l.sign * l.lane,
          a.site,
        );
        const edge = net.nearest(p, 12).edge;
        for (const i of cars.keys()) near(tyre(p, i, edge).paintShare!, 0.5);
      }
  }
});

test("Los doce rebajes separan la rampa de las colisiones con el borde alto", () => {
  for (const a of radialArms)
    for (const [j, l] of a.legs.entries())
      for (const inner of [false, true]) {
        const edge = edges[a.index][j];
        const sign = l.sign * (inner ? -1 : 1);
        const p = (u: number, d: number) =>
          at(
            u,
            l.sign * (inner ? innerLip(a, l, u) : outerLip(l, u)) + sign * d,
            a.site,
          );
        for (const [i, s] of cars.entries()) {
          const lip = tyre(p(l.u, 0), i, edge);
          near(lip.rise!, 0.0105);
          near(lip.pavingShare!, 0.5);
          const on = tyre(p(l.u, 0.45), i, edge);
          near(on.rise!, slab(a, l.u, 0.45, inner));
          near(on.pavingShare!, 1);
          near(radialFoot(a, p(l.u, 0.45)), on.rise!);
          const touch = (u: number) =>
            avenueCurb(
              vehicle(i, offset(p(u, 0), 0, (-sign * s.track) / 2)),
              l.way,
            );
          assert.equal(touch(l.u), undefined);
          const hit = touch(l.u + 5.9);
          assert.ok(hit && hit.depth > 0);
          assert.ok(
            (hit.nx * Math.sin(a.site.yaw) - hit.nz * Math.cos(a.site.yaw)) *
              sign >
              0.97,
          );
        }
      }
});

test("Las tres salidas y los recortes de las seis calzadas llegan al grafo y dejan pasar las doce carrocerías", () => {
  const links = valerianoLinks(net);
  for (const a of radialArms) {
    const spawn = approach(net, venues[a.index + 59].name)!;
    assert.equal(spawn.edge, leads[a.index][0]);
    for (const [j, l] of a.legs.entries()) {
      const e = leads[a.index][j],
        { a: start, b: end } = net.segment(e);
      const trim = radialTrim(l.way, start, end, net.len(e))!;
      const t = (trim.start || trim.end) / net.len(e);
      near(frame(net.point(e, t, false), a.site).u, radialEnd);
      const before = net.point(e, t - 0.00001, true),
        after = net.point(e, t + 0.00001, true);
      near(distance(before, after), 0, 0.017);
      near(angle(before.yaw - after.yaw), 0, 0.002);
      const parts = [
        e,
        ...(a.index === 2 ? [j === 0 ? 26539 : 26572] : []),
        [
          [56490, 56491],
          [19426, 19412],
          [26540, 26571],
        ][a.index][j],
      ];
      for (const id of parts)
        for (let k = 0; k <= 60; k++) {
          const p =
            links.get(id)?.position(k / 60) ?? net.point(id, k / 60, true);
          if (frame(p, a.site).u > radialEnd) continue;
          assert.ok(avenuePavement(l.way, p), JSON.stringify({ id, k, p }));
          for (const i of cars.keys())
            assert.equal(avenueCurb(vehicle(i, p), l.way), undefined);
        }
    }
  }
});

test("Los peatones de Lomo San Lázaro y Pintor Felo comprueban por separado la entrada y la salida", () => {
  for (const a of radialArms) {
    const sim = new AvenueCrossings();
    const [first, second] = a.legs;
    const incoming = {
      ...at(first.u + 11, -first.lane, a.site),
      yaw: a.site.yaw + Math.PI,
      v: 9,
    };
    const outgoing = { ...at(second.u - 10, second.lane, a.site), v: 8 };
    let held = 0,
      heldAgain = 0,
      complete = false,
      prev: Pose | undefined;
    for (let n = 0; n < 55 * 30; n++) {
      const t = n / 30;
      sim.tick(
        t,
        { x: valeriano.x, z: valeriano.z, yaw: 0 },
        [...(t < 11 ? [incoming] : []), ...(t < 34 ? [outgoing] : [])],
        [],
      );
      const person = sim.walkers.find(
        (p) => p.style === 5 + a.index && !p.route,
      );
      if (!person) continue;
      if (prev) assert.ok(distance(person, prev) < 0.044);
      near(person.elevation!, radialFoot(a, person));
      if (t < 11) {
        assert.ok(!person.walking && sim.requested.has(first.node));
        held++;
      }
      if (t < 34 && sim.requested.has(second.node)) {
        assert.ok(!person.walking);
        heldAgain++;
      }
      if (frame(person, a.site).q > second.outerEdge + 0.7) {
        complete = true;
        break;
      }
      prev = person;
    }
    assert.ok(held > 30 && heldAgain > 30 && complete);
  }
});

test("El cambio de rasante no concentra la pendiente en el paso de peatones", () => {
  for (const a of radialArms)
    for (const l of a.legs)
      for (const s of cars) {
        let last: number | undefined;
        for (let j = 0; j <= 120; j++) {
          const p = at(31 + j * 0.25, l.sign * l.lane, a.site);
          const plane = net.contactPlane(p, net.nearest(p, 14).edge, s);
          assert.ok(
            Math.abs(plane.twist) < 0.0053 && Math.abs(plane.grade) < 0.102,
          );
          if (last !== undefined)
            assert.ok(Math.abs(plane.grade - last) < 0.002);
          last = plane.grade;
        }
      }
});
test("Las quince carrocerías aparcadas dejan libres los pasos y el recorrido de cada modelo", () => {
  assert.equal(radialCars.length, 15);
  for (const [j, p] of radialCars.entries()) {
    const size = cars[p.index];
    for (const k of [-1, 1])
      for (const side of [-1, 1])
        assert.ok(
          radialRoad(offset(p, (k * size.length) / 2, (side * size.width) / 2)),
        );
    for (const v of radialCars.slice(j + 1))
      assert.ok(hullDistance(p, size, v, cars[v.index]) > 1);
    const a = radialArms.find((a) => frame(p, a.site).u > 40)!;
    const { q } = frame(p, a.site);
    const l = a.legs[Number(q > a.middle)];
    for (let j = 0; j <= 24; j++) {
      const r = at(l.u, l.sign * (l.inner - 0.6 + j * 0.5), a.site);
      assert.ok(hullDistance(p, size, r, { length: 0.54, width: 0.54 }) > 4);
    }
    for (let k = 0; k <= 200; k++) {
      const id = leads[a.index][Number(l.sign > 0)];
      const n = net.point(id, k / 200, true);
      for (const s of cars)
        assert.ok(
          hullDistance(bodyCenter(n, s), s, p, size) > 0.36,
          `${j} junto a ${id}`,
        );
    }
  }
});

test("Las cuatro flechas conservan los límites visibles y el desplazamiento del pintado oriental", () => {
  for (const a of radialArms) {
    for (const [old, late, modern] of survey.arrows[a.index]) {
      assert.ok(old && late && Math.abs(old.q - late.q) < 0.05);
      const u = (late.lo + late.hi) / 2;
      assert.equal(late.clipped, a.index === 0);
      if (a.index === 2) assert.ok(modern && late.lo - modern.lo > 1.99);
      const p = at(u, late.q, a.site);
      const edge = net.nearest(p, 8).edge;
      for (const i of cars.keys()) near(tyre(p, i, edge).paintShare!, 1);
    }
  }
});
