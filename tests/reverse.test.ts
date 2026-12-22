import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { cars, vehicle, advance, step, carrierSpeed } from "../core/vehicle.ts";
import {
  ParkingDriver,
  hoyaBay,
  parkingAttempt,
  practiceParking,
  offset,
  local,
  bumperAt,
  curbContact,
} from "../core/parking.ts";
import {
  bodyCenter,
  trunkContact,
  resolveContact,
  vehicleContact,
  trafficModel,
} from "../core/contact.ts";
import { scanBumper } from "../core/proximity.ts";
import { sharedWay, distance, lanes, width } from "../core/network.ts";
import plan from "../core/patios.json";
import { intrudes } from "../apps/web/streets.ts";
const bay = hoyaBay(net)!;
const idle = { gas: 0, brake: 0, hand: false, clutch: 0, steer: 0 };

test("Doce maniobras en Hoya, repetidas bajo lluvia con sus transmisiones originales", () => {
  let lo = 1,
    hi = 0,
    speed = 0,
    yaw = 0,
    minGap = 10,
    slowest = 0;
  for (const wet of [false, true])
    for (const [index, s] of cars.entries()) {
      const c = vehicle(index, net.point(bay.edge, bay.t, true)),
        u = { ...idle };
      const driver = new ParkingDriver(bay),
        a = parkingAttempt(c, bay);
      let t = 0;
      for (let n = 1; n < 16 * 120 && !a.done; n++) {
        t = n * step;
        driver.drive(c, u, t);
        advance(c, u, net.contactPlane(c, bay.edge, s), wet);
        speed = Math.max(speed, Math.abs(c.v) * 3.6);
        assert.ok(c.on);
        assert.equal(curbContact(c, bay), undefined);
        for (const p of bay.parked)
          assert.equal(vehicleContact(c, p, cars[p.index]), undefined);
        practiceParking(a, c, bay, u.hand, false);
      }
      assert.ok(
        a.done &&
          a.held >= 0.999 &&
          a.reverse > 6.8 &&
          a.reverse < 8 &&
          a.touches === 0,
      );
      assert.ok(Math.abs(a.yaw) < 0.012 && a.curb > 0.08 && a.lane > 0.07);
      assert.ok(u.hand && c.v === 0 && c.gear === -1);
      if (!s.auto) assert.ok(u.clutch > 0.95);
      const beam = scanBumper(c, net, bay.edge, bay.parked, []);
      if (a.behind < 1.78) assert.ok(Math.abs(beam.nearest - a.behind) < 0.01);
      minGap = Math.min(minGap, a.behind);
      lo = Math.min(lo, a.curb);
      hi = Math.max(hi, a.curb);
      slowest = Math.max(t, slowest);
      yaw = Math.max(yaw, (Math.abs(a.yaw) * 180) / Math.PI);
    }
  console.log("24 estacionamientos", { lo, hi, speed, yaw, minGap, slowest });
});

test("El parachoques proyectado sigue la batalla y el giro de las doce carrocerías", () => {
  for (const [index, s] of cars.entries()) {
    const c = vehicle(index, bay.center);
    const bumper = bumperAt(c, 0);
    assert.ok(
      distance(bumper, offset(bodyCenter(c, s), -s.length / 2, 0)) < 1e-8,
    );
    assert.ok(distance(bumperAt(c, 3), offset(bumper, -3, 0)) < 1e-8);
    const axle = offset(c, -s.base * s.staticFront, 0);
    for (const sign of [-1, 1]) {
      c.wheel = s.steer * sign;
      const predicted = bumperAt(c, 2.4);
      const radius = s.base / Math.tan(c.wheel),
        pivot = offset(axle, 0, radius);
      assert.ok(
        Math.abs(distance(bumper, pivot) - distance(predicted, pivot)) < 1e-8,
      );
      assert.ok(local(predicted, bumper).right * sign > 0.7);
    }
  }
});

test("Los cuatro sensores distinguen el lado, los obstáculos en ángulo, el alcance y la altura", () => {
  const c = vehicle(0, bay.center),
    rear = bumperAt(c, 0);
  const actor = (d: number, q = 0) =>
    offset(rear, -d - cars[trafficModel(0)].length / 2, q);
  for (const d of [0.1, 0.45, 1.35, 1.79, 1.9]) {
    const o = scanBumper(c, net, bay.edge, [], [actor(d)]);
    if (d > 1.8) assert.equal(o.nearest, Infinity);
    else assert.ok(Math.abs(o.nearest - d) < 1e-8 && Math.abs(o.pan) < 0.001);
  }
  assert.equal(
    scanBumper(c, net, bay.edge, [], [offset(c, 4, 0)]).nearest,
    Infinity,
  );
  for (const sign of [-1, 1]) {
    const flank = actor(0.48, 1.85 * sign);
    flank.yaw -= sign * 0.18;
    const o = scanBumper(c, net, bay.edge, [], [flank]);
    assert.ok(Number.isFinite(o.nearest) && o.pan * sign > 0.45);
  }
  const differentLevel = { ...actor(0.88), edge: 56746 };
  assert.ok(net.decks.has(56746));
  assert.equal(
    scanBumper(c, net, bay.edge, [], [differentLevel]).nearest,
    Infinity,
  );
});

test("Quince de Noviembre mantiene el eje original y permite circular en ambos sentidos por el mismo paso", () => {
  const i = 125047,
    w = net.way(i);
  assert.equal(sharedWay, w[0]);
  assert.equal(lanes(w), 1);
  assert.equal(width(w), 3.2);
  const trunk = plan.lugo.trees.map(([, d, q]) => ({
    ...offset(net.point(i, 0), d, q),
    radius: 0.21,
  }));
  assert.equal(plan.lugo.parts.length, 5);
  assert.equal(plan.east.boundary.length, 72);
  for (const p of trunk) assert.ok(!intrudes(net, p.x, p.z));
  for (const [index] of cars.entries())
    for (let d = 5; d < 45; d++) {
      const a = net.point(i, d / net.len(i), true),
        b = net.point(-i, 1 - d / net.len(i), true);
      assert.ok(distance(a, b) < 1e-7);
      assert.ok(Math.abs(local(a, net.point(i, 0)).right + 1.15) < 1e-7);
      for (const t of trunk)
        for (const p of [a, b])
          assert.equal(trunkContact(vehicle(index, p), t), undefined);
    }
});

test("El contacto con el tronco usa la esquina, el centro de masa y una respuesta separadora", () => {
  const c = vehicle(0, { x: 2, z: 5, yaw: 0.71 });
  const s = cars[0],
    tree = {
      ...offset(bodyCenter(c, s), s.length / 2 + 0.1, s.width / 2 + 0.1),
      radius: 0.2,
    };
  const hit = trunkContact(c, tree)!;
  assert.ok(Math.abs(hit.depth - (0.2 - Math.SQRT2 * 0.1)) < 1e-9);
  c.v = 2;
  assert.ok(resolveContact(c, hit, c) > 1);
  assert.ok(c.v < 2 && Math.abs(c.spin) > 0.01);
  assert.equal(trunkContact(c, tree), undefined);
});

test("El diferencial promedia las ruedas motrices y el control frena el semieje con menor adherencia", () => {
  for (const [index, s] of cars.entries()) {
    const c = vehicle(index, bay.center);
    c.dist = 1;
    c.tyres.forEach((v, j) => (v.omega = 10 * (j + 1)));
    assert.equal(
      carrierSpeed(c),
      s.drive === "4" ? 25 : s.drive === "F" ? 15 : 35,
    );
  }
  for (const sign of [1, -1]) {
    const c = vehicle(8, bay.center);
    c.gear = sign;
    const patches = Array.from({ length: 4 }, (_, j) => ({
      height: 0,
      material: j === 0 ? ("paint" as const) : ("asphalt" as const),
    }));
    advance(
      c,
      { ...idle, gas: 1 },
      { grade: 0, bank: 0, twist: 0, patches },
      true,
    );
    const [l, r, rl, rr] = c.tyres;
    assert.ok(c.tc && sign * l.driveTorque > 0);
    assert.equal(l.driveTorque, r.driveTorque);
    assert.ok(
      l.tractionBrake > 0 &&
        r.tractionBrake === 0 &&
        Math.abs(l.force) < Math.abs(r.force),
    );
    assert.ok(rl.driveTorque === 0 && rr.driveTorque === 0);
    for (const v of c.tyres)
      assert.ok(Math.hypot(v.force, v.lateral) <= v.load * v.grip + 1e-6);
    if (sign === 1)
      console.log(
        "Eléctrico en mojado",
        l.driveTorque,
        l.tractionBrake,
        l.force,
        r.force,
      );
  }
});
