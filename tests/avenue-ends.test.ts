import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, distance, type Pose } from "../core/network.ts";
import {
  avenues,
  avenuePose,
  avenuePavement,
  avenueMark,
  avenueArea,
  avenueLip,
  avenueAccess,
  avenueTrim,
  crossingAt,
  crossSection,
  hatch,
  gardenPoint,
  mouthEdges,
} from "../core/avenue.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { at, frame } from "../core/light-frame.ts";
import { paseoPoint, paseoAxis } from "../core/paseo.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { patchGrip } from "../core/surface.ts";
import { avenueCurb, offset } from "../core/parking.ts";
import { venues, approach } from "../core/venues.ts";
import {
  valeriano,
  ringWays,
  ringPoint,
  dividers,
  laneRadius,
  radius,
  kerb,
  ringKerb,
} from "../core/valeriano.ts";
import { valerianoGap, valerianoLinks } from "../core/valeriano-lanes.ts";
import flights from "../core/valeriano.json";

const near = (x: number, y: number, d = 1e-6) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);
function frontTyre(p: Pose, edge: number, i: number) {
  const spec = cars[i];
  const c = vehicle(
    i,
    offset(p, -spec.base * (1 - spec.staticFront), spec.track / 2),
  );
  c.tyres[0].steer = 0.23;
  return net.contactPlane(c, edge, spec).patches![0];
}
test("Los cuatro nodos de los extremos del paseo conservan 38 franjas medidas y una banda transversal por calzada", () => {
  const edges = [19435, 211670, 56554, 56559];
  const rows = avenues.flatMap((a) => a.ends);
  const stripes = rows.flatMap((row) => row.stripes);
  assert.equal(stripes.length, 38);
  assert.equal(stripes.filter((s) => s.flights[0] && s.flights[1]).length, 37);
  assert.equal(stripes.filter((s) => s.flights[2]).length, 32);
  for (const [j, z] of rows.entries()) {
    const edge = edges[j];
    assert.equal(net.controls.get(net.to(edge))![1], z.node);
    const { a, cross } = crossingAt(z.node)!;
    assert.equal(cross, z);
    const u = (z.lo + z.hi) / 2;
    const lane = crossSection(a, u);
    near(avenueLip(a, u), 0.021);
    for (const s of z.stripes) {
      assert.ok(s.loSource >= 0 && s.hiSource >= 0 && s.flights[s.source]);
      assert.ok(
        s.q - s.width / 2 > lane.left && s.q + s.width / 2 < lane.right,
      );
      const p = at(u, s.q, a.site);
      assert.ok(
        avenueAccess(p) &&
          avenuePavement(net.way(edge)[0], p) &&
          avenueMark(a, p),
      );
      assert.ok(!avenueMark(a, at(u, s.q + 0.36, a.site)));
      for (const i of cars.keys()) {
        const patch = frontTyre(p, edge, i);
        near(patch.paintShare!, 1);
        assert.ok(
          patchGrip(patch, true) <
            patchGrip({ material: "asphalt", height: 0 }, true),
        );
      }
    }
    const band = z.bars[1];
    for (const b of z.bars)
      assert.ok(b.n >= 20 && Math.abs(b.u - band.u) < 0.12);
    for (const i of cars.keys())
      for (const k of [-1, 1]) {
        const p = at(
          band.u + (k * band.width) / 2,
          crossSection(a, band.u).main,
          a.site,
        );
        near(frontTyre(p, edge, i).paintShare!, 0.5);
        const q = k === 1 ? lane.right : lane.left;
        const lip = frontTyre(at(u, q, a.site), edge, i);
        near(lip.rise!, 0.0105);
        near(lip.pavingShare!, 0.5);
      }
  }
});

test("Los tres accesos iniciales y los cuatro recortes del grafo dejan una vía continua", () => {
  for (const [i, e] of [211670, 19435, 56559].entries()) {
    const n = approach(net, venues[54 + i].name)!;
    assert.equal(n.edge, e);
    const p = net.point(n.edge, n.t, true);
    const a = avenues[Number(i === 2)];
    const { u, q } = frame(p, a.site);
    near(q, crossSection(a, u).main);
    assert.ok(avenuePavement(net.way(e)[0], p));
    for (const j of cars.keys())
      assert.equal(avenueCurb(vehicle(j, p), a.way), undefined);
  }
  for (const i of [19435, 211671, 56554, 56560]) {
    const { a, b } = net.segment(i),
      l = net.len(i);
    const trim = avenueTrim(net.way(i)[0], a, b, l)!;
    if (i === 19435 || i === 56560) {
      near(l - trim.end + trim.start, 36, 0.01);
      const t = (trim.start || trim.end) / l;
      assert.ok(
        distance(
          net.point(i, t - 0.00001, true),
          net.point(i, t + 0.00001, true),
        ) < 0.05,
      );
    } else assert.equal(trim.start + trim.end, 0);
  }
});

test("El peatón de cada extremo espera en el bordillo y vuelve a comprobar la segunda calzada desde la mediana", () => {
  for (const j of [0, 1]) {
    const w = new AvenueCrossings();
    const [a, b] = avenues;
    const first = a.ends[j],
      last = b.ends[1 - j];
    const u = (first.lo + first.hi) / 2,
      v = (last.lo + last.hi) / 2;
    const player = at(u, 18, a.site);
    const car = { ...avenuePose(a, u - 12), v: 10 };
    const bus = { ...avenuePose(b, v - 11, true), v: 7, bus: 2 };
    let previous: Pose | undefined,
      held = 0,
      passed = false;
    for (let n = 0; n < 45 * 30; n++) {
      const t = n / 30;
      w.tick(t, player, t < 4 ? [car] : [], t < 27 ? [bus] : []);
      const person = w.walkers.find((p) => p.style === 3 + j && !p.route)!;
      assert.ok(person);
      if (previous) assert.ok(distance(previous, person) < 0.044);
      if (t < 4) {
        assert.ok(!person.walking);
        assert.ok(w.requested.has(first.node));
      }
      if (t < 27 && w.requested.has(last.node)) {
        assert.ok(!person.walking);
        held++;
      }
      if (t > 27 && frame(person, b.site).q > crossSection(b, v).right) {
        passed = true;
        break;
      }
      previous = person;
    }
    assert.ok(passed && held > 30);
  }
});

test("El cebreado de la isleta mantiene la misma adherencia al cambiar la vía más próxima", () => {
  assert.equal(hatch.length, 12);
  const edges = new Set<number>();
  for (const m of hatch) {
    const u = (m.a[0] + m.b[0]) / 2,
      q = (m.a[1] + m.b[1]) / 2;
    const p = paseoPoint(u, q);
    p.yaw = paseoAxis.yaw + Math.PI / 4;
    const edge = net.nearest(p, 22).edge;
    edges.add(net.way(edge)[0]);
    assert.ok(avenuePavement(net.way(edge)[0], p));
    for (const a of avenues) {
      assert.ok(avenueMark(a, p));
      near(avenueArea(a, p, p.yaw, 0.21), 1);
    }
    for (const i of cars.keys()) {
      near(frontTyre(p, edge, i).paintShare!, 1);
      near(frontTyre(offset(p, 0, m.width / 2), edge, i).paintShare!, 0.5);
    }
  }
  assert.equal(edges.size, 3);
  assert.ok(!avenuePavement(820950676, gardenPoint(0.7, 0.82)));
});

test("El anillo de Valeriano conserva las tres lecturas de radio y el contacto en las 21 discontinuas", () => {
  assert.equal(dividers.length, 21);
  for (const d of flights) {
    assert.ok(d.rays >= 296 && d.residual < 0.03);
    near(d.inner, valeriano.inner, 0.03);
    near(d.middle, valeriano.middle, 0.02);
    near(d.edge, valeriano.edge, 0.04);
  }
  for (const { angle: t } of dividers) {
    const p = ringPoint(t, valeriano.middle);
    const edge = net.nearest(p, 8).edge;
    for (const i of cars.keys()) {
      const patch = frontTyre(p, edge, i);
      assert.ok(patch.paintShare! > 0.43 && patch.paintShare! < 0.91);
      assert.ok(patchGrip(patch, true) < patchGrip(patch, false));
    }
  }
  for (const edge of [...ringKerb, ...mouthEdges]) {
    const p = {
      x: edge.x + (edge.tx * edge.length) / 2,
      z: edge.z + (edge.tz * edge.length) / 2,
      yaw: Math.atan2(edge.tz, edge.tx),
    };
    for (const [i, s] of cars.entries()) {
      const sign = Math.sign(edge.tx * edge.nz - edge.tz * edge.nx);
      const c = vehicle(
        i,
        offset(p, -s.base * (1 - s.staticFront), (sign * s.track) / 2),
      );
      const hit = avenueCurb(c, 1325863151);
      assert.ok(hit && hit.nx * edge.nx + hit.nz * edge.nz > 0.83);
    }
  }
});

test("Las ocho entradas y salidas encajan en el carril exterior sin saltos y respetan la prioridad circular", () => {
  const links = valerianoLinks(net);
  assert.equal(links.size, 28);
  let sweep = 0,
    yields = 0;
  for (const [i, l] of links) {
    const way = net.way(i)[0];
    if (ringWays.has(way)) {
      sweep += l.length / laneRadius;
      near(radius(l.position(0.5)), laneRadius);
    }
    for (const next of net.choices(i)) {
      const start = links.get(next)?.position(0) ?? net.point(next, 0, true);
      assert.ok(
        distance(l.position(1), start) < 0.001,
        `enlace ${i} a ${next}`,
      );
      near(angle(l.position(1).yaw - start.yaw), 0, 0.031);
    }
    for (let j = 0; j <= 32; j++) {
      const p = l.position(j / 32);
      assert.ok(radius(p) > kerb + 6);
      for (const k of cars.keys())
        assert.equal(avenueCurb(vehicle(k, p), way), undefined);
    }
    if (l.entry) {
      const entry = { ...l.position(0), edge: i, t: 0, v: 4 };
      const next = net.choices(i).find((j) => ringWays.has(net.way(j)[0]))!;
      const leader = {
        ...links.get(next)!.position(0),
        edge: next,
        t: 0,
        v: 4,
      };
      near(valerianoGap(net, entry, leader, 20, 20), l.hold + 3.1);
      yields++;
    }
  }
  near(sweep, Math.PI * 2);
  assert.equal(yields, 4);
});

test("La rasante cierra la vuelta sin escalón ni inversión del peralte", () => {
  for (const r of [23, laneRadius]) {
    const h = (t: number) => {
      const p = ringPoint(t, r);
      return net.height(p.x, p.z);
    };
    near(
      (h(Math.PI) - h(Math.PI - 0.0001)) * 1e4,
      (h(-Math.PI + 0.0001) - h(-Math.PI)) * 1e4,
      0.0005,
    );
    for (let j = 0; j < 180; j++) {
      const p = ringPoint((j * Math.PI) / 90, r);
      const edge = net.nearest(p, 9).edge;
      for (const spec of cars) {
        const plane = net.contactPlane(p, edge, spec);
        assert.ok(Math.abs(plane.twist) < 0.0045);
        near(plane.bank, -0.013, 0.002);
      }
    }
  }
});
