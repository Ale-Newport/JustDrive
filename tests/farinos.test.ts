import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  farinos,
  farinosPaint,
  farinosPavement,
  farinosRing,
  farinosMarks,
  farinosSegments,
  farinosZebras,
  signalMount,
} from "../core/farinos.ts";
import { farinosLinks } from "../core/farinos-lanes.ts";
import { approach, venues } from "../core/venues.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { farinosCurb } from "../core/parking.ts";
import { signalPhase, pedestrianPhase, walker } from "../core/traffic.ts";
import { buildFarinos } from "../apps/web/farinos.ts";
import { Batch } from "../apps/web/world.ts";

test("Dos accesos de Hoya de la Gallina, sin invadir el bordillo al salir en ningún modelo", () => {
  for (const [index, edge] of [
    [18, 234400],
    [19, -213487],
  ]) {
    const start = approach(net, venues[index].name)!;
    assert.equal(start.edge, edge);
    const p = net.point(edge, start.t, true);
    assert.ok(distance(p, farinos) > 60);
    for (const k of cars.keys())
      assert.equal(farinosCurb(vehicle(k, p)), undefined);
  }
});
test("Las ocho vías del anillo mantienen el radio de la pintura y una tangente continua durante la vuelta", () => {
  const [x, z, r] = farinos.lane;
  const ring = [...net.near(farinos.x, farinos.z, 74)].filter((i) =>
    farinosRing.has(net.way(i)[0]),
  );
  assert.equal(ring.length, 23);
  assert.equal(new Set(ring.map((i) => net.way(i)[0])).size, 8);
  let sweep = 0;
  for (const i of ring) {
    const next = net.choices(i).find((j) => ring.includes(j))!;
    const end = net.point(i, 1, true),
      start = net.point(next, 0, true);
    assert.ok(distance(end, start) < 0.00001);
    assert.ok(Math.abs(angle(end.yaw - start.yaw)) < 0.00001);
    sweep += angle(net.point(i, 0, true).yaw - end.yaw);
    for (let j = 0; j <= 10; j++) {
      const p = net.point(i, j / 10, true);
      assert.ok(Math.abs(distance(p, { x, z }) - r - 2.03) < 0.00001);
      assert.ok(farinosPavement(p));
      for (const k of cars.keys())
        assert.equal(farinosCurb(vehicle(k, p)), undefined);
    }
  }
  assert.ok(Math.abs(sweep - 2 * Math.PI) < 1e-7);
});
test("Los ocho enlaces se unen al carril exterior sin saltos ni contactos en las 12 configuraciones", () => {
  const links = farinosLinks(net);
  assert.equal(links.size, 19);
  assert.equal(new Set([...links.keys()].map((i) => net.way(i)[0])).size, 8);
  for (const [i, l] of links) {
    const next = net
      .choices(i)
      .find((j) => !links.has(j) || net.way(i)[0] === net.way(j)[0])!;
    const start = links.get(next)?.position(0) ?? net.point(next, 0, true);
    assert.ok(distance(start, l.position(1)) < 0.005, "extremo " + i);
    assert.ok(
      Math.abs(angle(start.yaw - l.position(1).yaw)) < 0.033,
      "tangente " + i,
    );
    for (let j = 0; j <= 24; j++) {
      const p = l.position(j / 24);
      for (const k of cars.keys())
        assert.equal(farinosCurb(vehicle(k, p)), undefined, "bordillo " + i);
      if (j)
        assert.ok(
          Math.abs(distance(p, l.position((j - 1) / 24)) - l.length / 24) <
            0.005,
        );
    }
  }
});
test("Choque de neumático con el anillo y con los cuatro retornos en la superficie renderizada", () => {
  const b = new Batch(),
    props = new Batch();
  buildFarinos(b, props, net, 0x47494c, true);
  assert.ok(
    b.xyz.every(Number.isFinite) &&
      props.xyz.every(Number.isFinite) &&
      props.lamps.length >= 5,
  );
  assert.equal(farinosPavement(farinos), false);
  for (const seg of farinosSegments.filter((_, i) => !(i % 21))) {
    const yaw = Math.atan2(seg.tz, seg.tx),
      p = { ...seg, yaw };
    const front = (1 - cars[0].staticFront) * cars[0].base;
    const c = vehicle(
      0,
      at(-front + seg.length / 2, cars[0].track * 0.5 + 0.03, p),
    );
    const h = farinosCurb(c);
    assert.ok(h && h.depth > 0 && h.nx * seg.nx + h.nz * seg.nz > 0.78);
  }
});
test("Huecos entre franjas y contacto de rueda en las 27 bandas de los dos pasos transversales", () => {
  assert.equal(farinosZebras.size, 3);
  assert.equal(farinosMarks.length, 168);
  for (const [k, c] of farinos.crossings.entries()) {
    const edge = [19715, 24456][k];
    for (let i = 0; i < c.count; i++) {
      const q = i - (c.count - 1) / 2;
      assert.equal(farinosPaint(at(0, q, c)), true);
      assert.equal(farinosPaint(at(0, q + 0.49, c)), false);
      const spec = cars[0];
      const p = at(-(1 - spec.staticFront) * spec.base, q + spec.track / 2, c);
      assert.equal(
        net.contactPlane(p, edge, spec).patches?.[0].material,
        "paint",
      );
    }
  }
});
test("Los peatones cruzan Hoya de la Gallina con las calzadas en rojo y postes fuera del recorrido de los coches", () => {
  for (const [k, edges] of [
    [19715, 234400],
    [24456, -213487],
  ].entries()) {
    const c = farinos.crossings[k];
    for (const i of edges) {
      const mount = signalMount(
        net.controls.get(net.to(i))![1],
        i,
        net.node(net.to(i)),
      )!;
      assert.ok(Math.abs(frame(mount, c).q) > c.count / 2);
    }
    let n = 0;
    for (let j = 0; j < 580; j++) {
      const t = j / 10;
      const person = walker(net, edges[0], t);
      assert.deepEqual(person, walker(net, edges[1], t));
      if (!person) continue;
      n++;
      assert.ok(Math.abs(frame(person, c).u) < 0.001);
      for (const edge of edges) {
        assert.equal(signalPhase(net, edge, t), "red");
        assert.equal(pedestrianPhase(net, edge, t), "green");
      }
    }
    assert.ok(n > 90);
  }
});
