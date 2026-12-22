import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  avenues,
  avenuePavement,
  avenueMark,
  avenuePose,
  crossSection,
  paint,
  symbols,
  avenueEdge,
} from "../core/avenue.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
import { at, frame, escaleritasEast, lightTime } from "../core/lights.ts";
import {
  vehicle,
  advance,
  restoreVehicle,
  cars,
  step,
} from "../core/vehicle.ts";
import { avenuePaths, Bus, busBody, lineDisplay } from "../core/transit.ts";
import { avenueCurb, avenueParking, wheelExtent } from "../core/parking.ts";
import { distance } from "../core/network.ts";
import { hullContact } from "../core/contact.ts";
import { Traffic } from "../core/traffic.ts";

test("Pintor Felo Monzón mantiene diez segmentos conectados con dos carriles generales y una vía de servicio", () => {
  const paths = avenuePaths(net);
  assert.equal(paths.length, 2);
  assert.equal(avenuePaths(net), paths);
  let stripes = 0;
  for (const [index, path] of paths.entries()) {
    const a = avenues[index];
    assert.equal(path.edges.length, 5);
    assert.deepEqual(
      [...new Set(path.edges.map((i) => net.way(i)[0]))],
      a.route.ways,
    );
    for (const [j, i] of path.edges.entries()) {
      if (j > 0) {
        assert.ok(net.choices(path.edges[j - 1]).includes(i));
        assert.ok(
          distance(
            net.point(path.edges[j - 1], 1, true),
            net.point(i, 0, true),
          ) < 0.035,
        );
      }
      const way = net.way(i)[0];
      assert.equal(avenueEdge(way, net.point(i, 0)), a);
      for (let k = 0; k <= 50; k++) {
        const car = net.point(i, k / 50, true);
        const { u, q } = frame(car, a.site),
          lane = crossSection(a, u);
        assert.ok(avenuePavement(way, car));
        assert.ok(Math.abs(q - lane.main) < 0.001);
        assert.ok(!avenueCurb(vehicle(0, car), way));
        if (lane.reach > 35) {
          assert.ok(Math.abs(q - (lane.line - a.gap * 0.5)) < 0.001);
          assert.ok(Math.abs(q - lane.bus) > 3);
        }
      }
    }
    for (const cross of a.crossings) {
      const u = (cross.lo + cross.hi) * 0.5;
      for (const q of cross.peaks) {
        stripes++;
        assert.ok(avenueMark(a, at(u, q, a.site)));
        assert.ok(!avenueMark(a, at(u, q + 0.33, a.site)));
        const edge = path.edges.find(
          (i) => net.controls.get(net.to(i))?.[1] === cross.node,
        )!;
        const spec = cars[0];
        const p = at(
          u - (1 - spec.staticFront) * spec.base,
          q + spec.track * 0.5,
          a.site,
        );
        assert.equal(
          net.contactPlane(p, edge, spec).patches?.[0].material,
          "paint",
        );
      }
    }
    assert.ok(paint.get(a)!.length > 80);
    for (const [u, q, v, r] of symbols.get(a)!)
      assert.ok(avenueMark(a, at((u + v) / 2, (q + r) / 2, a.site)));
  }
  assert.equal(stripes, 58);
});
test("Las ruedas alcanzan los bordillos y dejan libres las entradas de seis pasos de cebra", () => {
  const parked = avenueParking(net);
  assert.equal(parked.length, 34);
  for (const a of avenues) {
    const row = parked.filter((p) => Math.abs(frame(p, a.site).q) < 14);
    assert.equal(row.length, 17);
    for (const [j, p] of row.entries()) {
      const { u, q } = frame(p, a.site),
        s = crossSection(a, u),
        spec = cars[p.index];
      assert.ok(s.clear > spec.length * 0.5 && q > s.left + spec.width / 2);
      assert.ok(q + spec.width / 2 < s.line - 2 * a.gap);
      for (const other of row.slice(j + 1))
        assert.equal(hullContact(p, spec, other, cars[other.index]), undefined);
      assert.equal(hullContact(p, spec, avenuePose(a, u), cars[11]), undefined);
    }
    for (const side of [-1, 1])
      for (const [i, spec] of cars.entries()) {
        const nearKerb = (u: number) => {
          const lane = crossSection(a, u),
            q = side > 0 ? lane.right : lane.left;
          const p = at(
            u,
            q - side * (spec.track / 2 + wheelExtent(spec, 0) - 0.039),
            a.site,
          );
          p.yaw += Math.atan(a.slope);
          return avenueCurb(vehicle(i, p), a.way);
        };
        assert.ok(Math.abs(nearKerb(33)!.depth - 0.039) < 0.002);
        for (const c of a.crossings.filter((c) => c.hi - c.lo > 6))
          assert.equal(nearKerb((c.lo + c.hi) / 2), undefined);
      }
  }
});
test("Las isletas de Escaleritas frenan una rueda y dejan libre el eje del ramal", () => {
  for (const [k, spec] of cars.entries()) {
    for (const i of [
      229222, 60105, 60106, 19694, 19695, 100241, 100242, 100243, 100244,
    ])
      for (let j = 0; j <= 32; j++)
        assert.equal(
          avenueCurb(vehicle(k, net.point(i, j / 32, true)), net.way(i)[0]),
          undefined,
        );
    const c = vehicle(
      k,
      at(
        -10,
        4 - spec.track / 2 - wheelExtent(spec, 0) + 0.07,
        escaleritasEast,
      ),
    );
    const hit = avenueCurb(c, escaleritasEast.way);
    assert.ok(hit && hit.depth > 0.03 && hit.depth < 0.14);
    assert.ok(avenuePavement(32004980, at(-34, 5.1, escaleritasEast)));
  }
});
test("La 26 abre en ambas paradas, cede en rojo y avanza por el carril exterior", () => {
  const paths = avenuePaths(net);
  for (const [j, path] of paths.entries()) {
    const a = avenues[j];
    assert.equal(lineDisplay(path.direction).line, "26");
    assert.equal(
      lineDisplay(path.direction).destination,
      j ? "Santa Catalina" : "Campus Universitario",
    );
    const run = new Bus(path, path.stops[0].station - 4, 2);
    const remote = at(0, 66, a.site);
    const visited = new Set<number>();
    let margin = Infinity,
      held = false,
      opened = false;
    for (let n = 0; n < 65 * 30; n++) {
      const red = lightTime(a.site, n / 30).color === "red";
      run.tick(
        1 / 30,
        net,
        remote,
        0,
        [],
        [],
        (i) => net.controls.get(net.to(i))?.[1] === a.site.node && red,
      );
      const p = run.actor,
        { u, q } = frame(p, a.site),
        lane = crossSection(a, u);
      if (u > 40) break;
      assert.ok(
        q - busBody.width * 0.5 > lane.line &&
          q + busBody.width * 0.5 < lane.right,
      );
      if (p.doors > 0.98) {
        assert.ok(p.v === 0 && p.kneel > 0.98);
        assert.ok(Math.abs(u + 4.1 - a.stop) < 0.35);
        visited.add(p.platform!);
        opened = true;
      }
      if (red)
        margin = Math.min(margin, a.site.stop - u - busBody.length * 0.5);
      if (opened && u > -14 && red && p.v === 0) held = true;
    }
    assert.deepEqual([...visited], [j ? 700 : 637]);
    console.log({
      held,
      margin,
      station: frame(run.actor, a.site).u,
      v: run.actor.v,
    });
    assert.ok(held && margin > 0.18 && frame(run.actor, a.site).u > 40);
  }
  const traffic = new Traffic(net, 3, 4);
  traffic.populate(net.point(56556, 0.4, true));
  assert.equal(traffic.service.runs.length, 2);
  traffic.populate(at(0, 1500));
  assert.equal(traffic.service.runs.length, 0);
});
test("El peatón espera ante un coche próximo y vuelve a comprobar la segunda calzada", () => {
  const walk = new AvenueCrossings(),
    west = avenues[0],
    east = avenues[1];
  const waiting = at(-143, 11, west.site),
    car = { ...avenuePose(west, -154), v: 9 };
  const bus = { ...avenuePose(east, 137, true), v: 6, bus: 3 };
  let prev,
    waited = false,
    reached = false;
  for (let n = 0; n < 45 * 30; n++) {
    const t = n / 30;
    const committed = { ...avenuePose(west, -151.4), v: 0.75 };
    walk.tick(
      t,
      waiting,
      t < 4 ? [t < 2 ? car : committed] : [],
      t < 27 ? [bus] : [],
    );
    const person = walk.walkers[0];
    if (!person) continue;
    if (prev) assert.ok(distance(person, prev) < 0.044);
    if (t < 4) assert.ok(!person.walking);
    if (t > 24 && t < 27 && !person.walking && walk.requested.has(4278024230))
      waited = true;
    if (t > 27 && frame(person, east.site).q > 6.98) {
      reached = true;
      break;
    }
    prev = person;
  }
  assert.ok(waited && reached);
});
test("La masa no suspendida se separa de la carrocería, pierde apoyo y vuelve al equilibrio", () => {
  for (const [i, spec] of cars.entries()) {
    const c = vehicle(i, at(0, 0));
    const u = { steer: 0, gas: 0, brake: 1, hand: false, clutch: 1 };
    let compression = 0,
      coupled = 0,
      air = 0;
    for (let k = 0; k < 960; k++) {
      const rise = k >= 24 && k < 58 ? 0.054 : 0;
      const road = {
        grade: 0,
        bank: 0,
        twist: 0,
        patches: c.tyres.map((_, j) => ({
          material: "asphalt" as const,
          height: j === 0 ? rise : 0,
          rise: j === 0 ? rise : 0,
        })),
      };
      if (k === 45) {
        const copy = restoreVehicle(c);
        advance(c, u, road);
        advance(copy, u, road);
        assert.deepEqual(c, copy);
      } else advance(c, u, road);
      const t = c.tyres[0];
      if (k === 24) assert.ok(t.hub > t.sprung && t.hub < rise);
      if (!t.load) air += step;
      compression = Math.max(compression, Math.abs(t.hub - t.sprung));
      assert.ok(Number.isFinite(t.load) && t.load >= 0);
      // Local relief now couples the front wheels through the bar.
      coupled = Math.max(coupled, Math.abs(c.tyres[1].sprung));
      assert.ok(c.tyres.slice(2).every((w) => !w.hub && !w.sprung));
    }
    assert.ok(
      coupled > 0.001 &&
        coupled < 0.025 &&
        Math.abs(c.tyres[1].sprung) < 0.00001,
    );
    assert.ok(compression > 0.03 && compression < 0.1 && air > 0 && air < 0.4);
    assert.ok(
      Math.abs(c.tyres[0].hub) < 0.00001 && Math.abs(c.bodyRise) < 0.00001,
    );
    assert.ok(
      Math.abs(c.tyres[0].load - spec.mass * 9.81 * spec.staticFront * 0.5) <
        0.2,
    );
  }
});

test("El ramal comparte el paso, la pintura y la fase de espera con la señal de Escaleritas", async () => {
  const { slipSignal, signalPlan, marked } = await import("../core/lights.ts");
  const { signalPhase, walker } = await import("../core/traffic.ts");
  assert.equal(signalPlan(net.controls.get(net.to(19694))![1]), slipSignal);
  assert.ok(distance(slipSignal, net.point(19694, 1)) < 0.01);
  const spec = cars[0];
  for (const q of slipSignal.dots) {
    assert.ok(marked(slipSignal, at(0, q, slipSignal)));
    assert.ok(!marked(slipSignal, at(0, q + 0.4, slipSignal)));
  }
  const p = at(
    slipSignal.stop - (1 - spec.staticFront) * spec.base,
    0,
    slipSignal,
  );
  assert.deepEqual(
    net.contactPlane(p, 19694, spec).patches!.map((p) => p.material),
    ["paint", "paint", "asphalt", "asphalt"],
  );
  let prev,
    d = 0;
  for (let i = 0; i < 58 * 30; i++) {
    const t = i / 30;
    const person = walker(net, 19694, t);
    assert.equal(signalPhase(net, 19694, t), signalPhase(net, 60105, t));
    if (person) {
      assert.equal(signalPhase(net, 19694, t), "red");
      if (prev) d += distance(prev, person);
      prev = person;
    }
  }
  assert.ok(d > 7.31 && d < 7.38);
});
