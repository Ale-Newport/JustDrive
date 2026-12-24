import { test } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { Shelter, shelterTiles } from "../core/shelter.ts";
import { angle, distance } from "../core/network.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import {
  hullDistance,
  vehicleContact,
  overlapsLevel,
  trafficModel,
} from "../core/contact.ts";
import { wallContact } from "../core/gc23-contact.ts";
import { motorwaySite, MotorwayLesson, success } from "../core/motorway.ts";
import {
  coaches,
  motorwayPose,
  start,
  end,
  nose,
  portal,
  median,
  right,
  inner,
  outer,
  shelter,
  rampPaint,
  rampArea,
  railX,
} from "../core/ramal.ts";
import plan from "../core/ramal.json";
import { Batch } from "../apps/web/world.ts";
import { approach } from "../apps/web/ramal.ts";

const site = motorwaySite(net)!;
test("El nodo común preserva el carril añadido y el de paso bajo Cronista Martín Moreno", () => {
  assert.equal(site.edge, 56474);
  assert.equal(net.ramp.byEdge.size, 15);
  assert.equal(net.ramp.bridges.size, 2);
  for (const through of [false, true]) {
    let prev = through ? 208462 : site.edge;
    const path = [...net.ramp.byEdge.values()]
      .filter(
        (s) =>
          s.branch === "four" || s.branch === (through ? "through" : "entry"),
      )
      .sort((a, b) => a.a - b.a);
    for (let j = 1; j < path.length; j++) {
      const a = net.point(path[j - 1].edge, 1, true, through),
        b = net.point(path[j].edge, 0, true, through);
      assert.ok(distance(a, b) < 0.00001);
      assert.ok(Math.abs(angle(a.yaw - b.yaw)) < 0.00001);
    }
    for (let z = through ? portal + 0.1 : start + 0.1; z < end - 6; z += 0.4) {
      const p = motorwayPose(z, through),
        hit = net.nearest(p, 35, false, prev);
      const s = net.ramp.byEdge.get(hit.edge);
      assert.ok(s && s.a <= z && s.b >= z);
      assert.ok(!wallContact(net, vehicle(0, p), hit.edge));
      assert.ok(!wallContact(net, vehicle(10, p), hit.edge));
      prev = hit.edge;
    }
  }
  assert.ok(
    distance(net.point(84836, 0, true), net.point(84836, 0, true, true)) > 3.5,
  );
  assert.equal(
    net.nearest(net.point(62445, 0.5), 35, false, 62445).edge,
    62445,
  );
});
test("Sección óptica, huellas parciales y vértices del cebreado comparten una geometría", () => {
  assert.equal(plan.chevrons.length, 14);
  assert.deepEqual(
    plan.dashes.map((a) => a.length),
    [15, 24, 24],
  );
  for (const z of plan.chevrons) {
    const x = (inner(z) + right(z)) * 0.5;
    assert.ok(rampPaint(x, z + 0.1));
    assert.ok(rampArea(x, z + 0.1, 1.56, 0.19) > 0.88);
  }
  for (let z = 11808; z <= 12233; z += 1.3) {
    const a = outer(z),
      m = median(z),
      w = ((m - right(z)) * Math.sin(motorwayPose(z, true).yaw)) / 3;
    assert.ok(w > 3.35 && w < 3.73);
    assert.ok(inner(z) - a >= 3.37);
    assert.ok(rampPaint(a, z));
    const yaw = Math.atan2(0.2, outer(z + 0.1) - outer(z - 0.1));
    const q = rampArea(
      a + 0.1 * Math.sin(yaw),
      z - 0.1 * Math.cos(yaw),
      yaw,
      0.2,
    );
    assert.ok(Math.abs(q - 0.5) < 0.004);
    assert.equal(rampArea(a + 0.54, z, 1.56, 0.2), 0);
  }
  const pose = motorwayPose(12086),
    s = cars[0];
  pose.x = outer(pose.z) + s.track / 2 / Math.sin(pose.yaw) + 0.095;
  const patches = net.contactPlane(pose, 84839, s).patches!;
  assert.ok(patches.some((p) => p.paintShare && p.paintShare < 1));
  assert.ok(patches.some((p) => !p.paintShare));
});
test("Las dos losas dejan altura útil sobre los cuatro carriles sin transferir la sombra de lluvia a la avenida", () => {
  for (const bridge of net.ramp.bridges) {
    for (let k = 0; k <= 180; k++) {
      const p = net.point(bridge, k / 180);
      if (p.x < outer(p.z) - 1.9 || p.x > median(p.z) + 0.68) continue;
      for (const v of [-3.1, 0, 3.1]) {
        const q = {
          yaw: p.yaw,
          x: p.x - v * Math.sin(p.yaw),
          z: p.z + v * Math.cos(p.yaw),
        };
        const low = net.ramp.at(q.z)!.edge;
        const height =
          net.roadHeight(q, bridge) - 0.86 - net.roadHeight(q, low);
        assert.ok(height > 4.9 && height < 6.6);
        assert.ok(!overlapsLevel(net, q, bridge, q, low));
      }
      assert.ok(shelter(p.x, p.z) < 0.43);
      assert.ok(
        net
          .contactPlane(p, bridge, cars[0])
          .patches?.every((p) => p.rain === undefined) ?? true,
      );
    }
  }
  const c = motorwayPose(11988);
  const patches = net.contactPlane(c, 84836, cars[0]).patches!;
  assert.ok(patches.every((p) => p.rain! < 0.75));
  const above = net.contactPlane(motorwayPose(12030), 84837, cars[0]);
  assert.ok(above.patches!.every((p) => p.rain === 1));
});
test("Pendiente, peralte y paredes laterales mantienen continuidad en la curva", () => {
  let y = 0,
    d = 0;
  for (let z = start; z < end; z += 0.25) {
    const p = motorwayPose(z),
      edge = net.ramp.at(z)!.edge;
    const next = net.roadHeight(p, edge);
    if (y) {
      const grade = (next - y) * 4;
      assert.ok(Math.abs(grade) < 0.13);
      if (d) assert.ok(Math.abs(grade - d) < 0.007);
      d = grade;
    }
    y = next;
  }
  const plane = net.contactPlane(motorwayPose(12135), 84840, cars[0]);
  assert.ok(plane.bank < -0.01 && plane.bank > -0.032);
  for (const sign of [-1, 1]) {
    const p = motorwayPose(11982);
    p.x = railX(p.z, sign, true);
    const hit = wallContact(net, vehicle(0, p), 84836)!;
    assert.ok(hit.nx * sign < -0.9 && hit.depth > 0.7);
    assert.equal(wallContact(net, vehicle(0, p), 62398), undefined);
  }
});
test("La malla del ramal, el pavimento y los soportes del puente son finitos en ambas calidades", () => {
  for (const low of [false, true]) {
    const b = new Batch(),
      props = new Batch();
    const bridge = approach(b, props, net, () => true, low)!;
    assert.ok(b.xyz.every(Number.isFinite) && props.xyz.every(Number.isFinite));
    assert.ok(b.xyz.length > 40000 && props.lamps.length >= 8);
    assert.equal(bridge.geometry.getAttribute("ramal").count, b.xyz.length / 3);
    bridge.geometry.dispose();
    bridge.material.dispose();
  }
});
test("Dos turismos con cuatro ruedas y el compacto recorren el enlace a 120 Hz en seco y con agua", () => {
  const extended = process.env.MOTORWAY_SWEEP === "1";
  const shelter = extended
    ? new Shelter(
        net,
        shelterTiles.map((k) =>
          JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
        ),
      )
    : undefined;
  for (const seed of extended ? [42, 165, 329] : [42])
    for (const wind of extended ? [0, 1, 2, 3, 4] : [0])
      for (const water of [0, 1, 2, 3]) {
        const l = new MotorwayLesson(net);
        const c = vehicle(0, net.point(site.edge, site.t, true));
        const u = { gas: 0, brake: 0, hand: false, clutch: 0, steer: 0 };
        let edge = site.edge,
          pass = false;
        const seen = new Set<number>();
        for (let j = 1; j <= 120 * 38; j++) {
          if (l.drive(c, u, j * step)) break;
          if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
          seen.add(edge);
          l.move(water > 0, water);
          advance(
            c,
            u,
            net.contactPlane(c, edge, cars[0]),
            water > 0,
            false,
            false,
            shelter?.bodyWind(
              wind,
              seed,
              j * step,
              c,
              edge,
              cars[c.index].length,
            ),
            water,
          );
          assert.ok(!wallContact(net, c, edge));
          for (const [k, a] of l.actors.entries()) {
            pass ||= k === 1 && a.z > c.z && a.z > 11935;
            assert.equal(a.chassis.rotation.length, 4);
            assert.ok(!vehicleContact(c, a, cars[trafficModel(k)]));
            assert.ok(!wallContact(net, l.vehicles[k], a.edge));
            if (a.z > portal)
              assert.ok(Math.abs(a.x - motorwayPose(a.z, k === 1).x) < 0.35);
          }
          l.check(c);
          assert.equal(l.attempt.error, "");
        }
        assert.equal(l.prompt(c), success);
        assert.ok(seen.size === 10 && pass && l.attempt.done);
        assert.ok(
          l.attempt.seconds! >= 2 &&
            l.attempt.entry! > 55 &&
            l.attempt.speed < 80,
        );
        assert.ok(l.attempt.gap! > 30 && l.attempt.side! > (wind ? 1.1 : 1.3));
      }
});
test("El ejercicio detecta exceso de velocidad, invasión, marcha atrás, contacto y atajos", () => {
  for (const [dx, v, contact, reason] of [
    [0, 17, false, /límite/],
    [2.5, 0, false, /cebreado/],
    [-2.5, 1, false, /carril/],
    [0, -1, false, /retroceder/],
    [0, 2, true, /barreras/],
    [0, 0, false, /completo/],
  ] as const) {
    const l = new MotorwayLesson(net);
    const c = vehicle(0, motorwayPose(v || dx ? 11731 : nose));
    c.x += dx;
    c.v = v;
    l.check(c, contact);
    assert.match(l.attempt.error, reason);
  }
});

test("Continuidad de ambas líneas al volver a los segmentos ordinarios y paso libre en el acceso al recinto", () => {
  for (const through of [false, true]) {
    const a = net.point(84842, 1, true, through),
      b = net.point(84843, 0, true, through);
    assert.equal(distance(a, b), 0);
    assert.equal(a.yaw, b.yaw);
  }
  assert.equal(coaches.length, 6);
  assert.equal(plan.depot.bars.length, 11);
  for (let j = 0; j < coaches.length; j++) {
    const b = coaches[j];
    assert.ok(b.x + 0.5 * b.length < railX(b.z, -1, true));
    for (const a of coaches.slice(0, j))
      assert.ok(hullDistance(a, a, b, b) > 0.98);
  }
  for (const z of [11835, 11842, 11850]) {
    const c = vehicle(0, { x: railX(z, -1, true), z, yaw: Math.PI });
    assert.equal(
      !!wallContact(net, c, z < 11843 ? 209516 : 209517),
      z !== 11842,
    );
  }
});

test("Alcanzar al precedente y pasar despacio el fin de las líneas convergentes dan avisos diferentes", () => {
  const l = new MotorwayLesson(net);
  const c = vehicle(0, motorwayPose(11731));
  Object.assign(l.actors[0], motorwayPose(11746));
  c.v = 10;
  l.check(c);
  assert.match(l.attempt.error, /segundos/);
  const slow = new MotorwayLesson(net);
  slow.actors.length = 0;
  for (let z = 11731; z <= 11935; z += 0.125) {
    Object.assign(c, motorwayPose(z));
    slow.check(c);
  }
  assert.match(slow.attempt.error, /Alcanza 50/);
  assert.equal(slow.attempt.entry, 36);
  assert.ok(!slow.attempt.done);
});

test("Las doce carrocerías conservan la cota de cada rueda al cambiar de segmento en los extremos", () => {
  for (const [a, b, through] of [
    [56473, 56474, false],
    [84842, 84843, false],
    [84842, 84843, true],
    [208462, 208463, true],
  ] as const) {
    const pose = net.point(a, 1, true, through);
    for (const spec of cars) {
      for (const axle of [0, 1])
        for (const side of [-0.5, 0.5]) {
          const forward = spec.base * (axle - spec.staticFront);
          const p = {
            x:
              pose.x +
              forward * Math.cos(pose.yaw) -
              side * spec.track * Math.sin(pose.yaw),
            z:
              pose.z +
              forward * Math.sin(pose.yaw) +
              side * spec.track * Math.cos(pose.yaw),
          };
          const change = Math.abs(net.roadHeight(p, a) - net.roadHeight(p, b));
          assert.ok(
            change < (a === 208462 ? 0.01 : 1e-8),
            a + " → " + b + " " + spec.name + " " + change,
          );
        }
    }
  }
});
