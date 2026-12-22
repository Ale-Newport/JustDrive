import { test } from "node:test";
import assert from "node:assert/strict";
import { binary, net as street } from "./network-fixture.ts";
import { changeSite, frame, station } from "../core/fondos.ts";
import { courseLine, envelope, OvertakeLesson } from "../core/overtake.ts";
import { bodyCenter, vehicleContact, trafficModel } from "../core/contact.ts";
import { fondosParking } from "../core/parking.ts";
import { control, pedals } from "../core/road-driver.ts";
import { Shelter, shelterTiles } from "../core/shelter.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { windAt } from "../core/wind.ts";

const net = street.withPassingCourse(),
  { edge, t } = changeSite(street)!;
const start = () => vehicle(0, net.point(edge, t, true));
test("El circuito de adelantamientos no puede activarse sobre el paso de peatones", () => {
  assert.throws(() => new OvertakeLesson(street, edge), /cerrado/);
  const c = start(),
    l = new OvertakeLesson(net, edge);
  const pos = { ...l.other };
  for (let i = 0; i < 800; i++) l.move(c);
  assert.deepEqual(l.other, pos);
  l.check(c, 0);
  assert.equal(l.attempt.error, "");
  Object.assign(c, courseLine(128, true));
  l.check(c, 0);
  assert.match(l.attempt.error, /saltos/);
  l.check(c, 0, true);
  assert.match(l.attempt.error, /saltos/);
});

test("Al adelantar ambos coches usan cuatro apoyos y transmisión, incluido el turismo que reduce y vuelve a acelerar", () => {
  const sweep = !!process.env.PASS_SWEEP;
  const model = sweep
    ? new Shelter(
        street,
        shelterTiles.map((k) =>
          JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
        ),
      )
    : undefined;
  if (model) net.shelter = model;
  const occupied = fondosParking(net);
  let elapsed = 0,
    clearance = Infinity,
    front = Infinity,
    back = Infinity,
    lateral = 0,
    encounters = 0;
  for (const seed of sweep ? [42, 165, 329] : [42])
    for (const wind of sweep ? [0, 1, 2, 3, 4] : [0, 4])
      for (const water of sweep ? [0, 1, 2, 3] : [0, 3]) {
        const l = new OvertakeLesson(net, edge),
          c = start(),
          u = pedals();
        let braked = false,
          accelerated = false;
        const phases = new Set<string>();
        for (let j = 1; j <= 120 * 40; j++) {
          const time = j * step,
            { end, turn } = l.drive(c, u, time);
          if (end) break;
          l.move(c, !!water, water, wind, seed);
          advance(
            c,
            u,
            net.contactPlane(c, edge, cars[0]),
            !!water,
            false,
            false,
            model?.wind(wind, seed, time, c, edge) ??
              windAt(wind, seed, time, c),
            water,
          );
          const other = l.actors[0];
          assert.ok(!vehicleContact(c, other, cars[trafficModel(0)]));
          if (!sweep || (seed === 42 && wind === 0)) {
            for (const parked of occupied) {
              if (Math.abs(c.z - parked.z) < 6)
                assert.ok(!vehicleContact(c, parked, cars[parked.index]));
              if (Math.abs(other.z - parked.z) < 6)
                assert.ok(!vehicleContact(l.other, parked, cars[parked.index]));
            }
          }
          if (other.braking && frame(other).u < 115) braked = true;
          if (braked && frame(other).u > 135 && other.v > 3.64)
            accelerated = true;
          l.check(c, turn);
          assert.equal(l.attempt.error, "");
          phases.add(l.phase);
          if (l.phase === "alongside") {
            assert.ok(other.v > 2 && c.v > 7 && l.other.gear > 0);
            assert.equal(other.chassis.rotation.length, 4);
            assert.ok(other.chassis.rotation.every(Number.isFinite));
            assert.ok(envelope(bodyCenter(c, cars[0]), cars[0]).hi < -0.075);
          }
          if (l.attempt.done) {
            elapsed = Math.max(elapsed, time);
            break;
          }
        }
        assert.deepEqual(
          [...phases],
          ["follow", "out", "left", "alongside", "ahead", "in", "settle"],
        );
        const a = l.attempt;
        assert.ok(
          a.done && a.left! > 0.8 && a.right! > 0.8 && a.settled >= 1.2,
        );
        assert.ok(braked && accelerated);
        clearance = Math.min(clearance, a.clearance!);
        front = Math.min(front, a.exitGap!);
        back = Math.min(back, a.returnGap!);
        lateral = Math.max(lateral, a.lateral);
        encounters++;
      }
  assert.ok(
    clearance > 1.3 &&
      front > 25 &&
      back > 31 &&
      lateral < 0.94 &&
      elapsed < 33,
  );
  if (sweep)
    console.log({ encounters, elapsed, clearance, front, back, lateral });
});

test("El aviso de un lado no sirve para el otro y no se puede invadir la línea sin terminar de señalar", () => {
  for (const [fault, reason] of [
    ["left", /anticipar el intermitente izquierdo/],
    ["right", /anticipar el intermitente derecho/],
    ["short", /anticipar el intermitente izquierdo/],
    ["abandon", /Mantén el intermitente izquierdo/],
    ["forget", /Cancela el intermitente/],
    ["cancel", /Mantén el intermitente derecho/],
    ["contact", /Contacto/],
    ["speed", /35 km/],
    ["exit", /dos carriles/],
  ] as const) {
    const l = new OvertakeLesson(net, edge),
      c = start(),
      u = pedals();
    for (let j = 1; j <= 120 * 34 && !l.attempt.error; j++) {
      const { turn } = l.drive(c, u, j * step);
      l.move(c);
      if (fault === "speed") u.gas = 1;
      if (fault === "exit" && c.v > 4) u.steer = 0.44;
      advance(c, u, net.contactPlane(c, edge, cars[0]));
      const signal =
        (fault === "left" && turn < 0) ||
        (fault === "right" && turn > 0) ||
        (fault === "abandon" && l.phase === "out") ||
        (fault === "cancel" && l.phase === "in") ||
        (fault === "short" && frame(c).u < 58)
          ? 0
          : fault === "forget" && l.phase === "left"
            ? -1
            : turn;
      l.check(c, signal, fault === "contact" && l.phase === "alongside");
    }
    assert.match(l.attempt.error, reason, fault);
    assert.ok(!l.attempt.done);
  }
});
test("El turismo frena si el alumno se cierra delante y el intento no da el regreso por bueno", () => {
  const l = new OvertakeLesson(net, edge),
    c = start(),
    u = pedals();
  let cut = false,
    braked = false;
  for (let j = 1; j < 120 * 23; j++) {
    const time = j * step;
    if (frame(c).u >= 111) cut = true;
    let signal = 1;
    if (!cut) signal = l.drive(c, u, time).turn;
    else
      control(c, u, 7.66, (z) => {
        const k = frame(c).u + (z - c.z) / Math.sin(c.yaw);
        return station(k, frame(courseLine(k + 72, true)).q);
      });
    l.move(c);
    advance(c, u, net.contactPlane(c, edge, cars[0]));
    l.check(c, signal);
    if (cut && l.actors[0].braking) {
      braked = true;
      break;
    }
  }
  assert.match(l.attempt.error, /14 m/);
  assert.ok(!l.attempt.done && braked);
});
