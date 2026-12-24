import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sunlight,
  solarAt,
  solarTimestamp,
  timeLabel,
} from "../core/daylight.ts";
import { central } from "../core/light-frame.ts";
import { Shelter, shelterTiles } from "../core/shelter.ts";
import { windAt } from "../core/wind.ts";
import { vehicle, advance, step, cars } from "../core/vehicle.ts";
import { net, binary } from "./network-fixture.ts";

test("El reloj recorre la noche canaria, el 29 de febrero y los dos cambios de hora sin invertir el sol", () => {
  for (const [date, hour, end, clock] of [
    ["2026-03-29", 0, "2026-03-29", "02:00"],
    ["2026-10-25", 1, "2026-10-25", "01:00"],
    ["2028-02-28", 23, "2028-02-29", "00:00"],
    ["2026-12-31", 23, "2027-01-01", "00:00"],
  ] as const) {
    const before = sunlight(date, hour, 59, central);
    const t = solarTimestamp(before.timestamp, 1, 3);
    assert.equal(t, solarTimestamp(before.timestamp, 6, 2));
    assert.equal(t, solarTimestamp(before.timestamp, 60, 1));
    assert.equal(before.timestamp, solarTimestamp(before.timestamp, 8100, 0));
    const after = solarAt(t, central);
    assert.equal(after.date, end);
    assert.equal(timeLabel(after), clock);
    assert.ok(
      Math.hypot(before.x - after.x, before.y - after.y, before.z - after.z) <
        0.005,
    );
    assert.deepEqual(solarAt(t - 60000, central), before);
  }
});
test("Reproducir instantes y volver atrás conserva la puesta, la salida y el horario de las luces", () => {
  const a = sunlight("2026-12-21", 16, 30, central);
  const at = (t: number) => solarAt(solarTimestamp(a.timestamp, t, 3), central);
  assert.equal(at(81).dipped, false);
  assert.equal(at(87).dipped, true);
  assert.ok(at(510).altitude < -80);
  assert.equal(at(930).dipped, true);
  assert.equal(at(958).dipped, false);
  assert.deepEqual(at(87), sunlight("2026-12-21", 17, 57, central));
});
const shelter = new Shelter(
  net,
  shelterTiles.map((k) =>
    JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
  ),
);
test("A barlovento de los centros y junto al parque las fachadas atenúan las rachas según el rumbo", () => {
  assert.ok(shelter.buildings > 6100);
  const a = net.point(20021, 0.23, true),
    b = net.point(19417, 0.22, true);
  assert.equal(shelter.exposure(a, 3), 1);
  assert.ok(shelter.exposure(a, 4) < 0.65);
  assert.ok(shelter.exposure(b, 3) < 0.48);
  assert.ok(shelter.exposure(b, 4) > 0.51);
  for (const p of [a, b]) {
    const delta = 0.0001;
    for (let x = Math.round(p.x / 2) * 2 - 100; x < p.x + 100; x += 2) {
      assert.ok(
        Math.abs(
          shelter.exposure({ x: x - delta, z: p.z }, 3) -
            shelter.exposure({ x: x + delta, z: p.z }, 3),
        ) < 0.00012,
      );
    }
    assert.deepEqual(shelter.wind(0, 42, 1, p, 20021), { x: 0, z: 0 });
  }
  assert.equal(shelter.exposure({ x: 33000, z: 21500 }, 2), 1);
});
test("El viento cambia progresivamente en la boca del túnel en ambos sentidos y respeta el tablero superior", () => {
  const { portals } = shelter;
  assert.ok(portals.mouths.length > 350);
  assert.equal(net.from(5081), net.from(-65726));
  assert.equal(net.way(5081)[8], -1);
  let prev = 1;
  for (let j = -120; j <= 120; j++) {
    const i = j < 0 ? -65726 : 5081;
    const p = net.point(i, Math.abs(j) / (10 * net.len(i)));
    const f = portals.factor(p, i);
    assert.equal(f, portals.factor(p, -i));
    assert.ok(f <= prev + 1e-8 && prev - f < 0.009);
    if (!j) {
      assert.ok(Math.abs(f - 0.352) < 0.001);
      assert.equal(portals.factor(p, -65726), f);
      assert.equal(portals.factor(p, 20021), 1);
    }
    prev = f;
  }
  assert.equal(prev, 0);
});
test("Las doce configuraciones responden menos a las rachas tras una fachada en Hoya", () => {
  for (const index of cars.keys()) {
    const p = net.point(20021, 0.23, true);
    const drift = (cover: boolean) => {
      const c = vehicle(index, p);
      c.gear = 0;
      c.v = 9;
      for (let j = 0; j < 180; j++) {
        const t = j * step;
        const wind = cover
          ? shelter.bodyWind(4, 42, t, c, 20021, cars[index].length)
          : windAt(4, 42, t, c);
        advance(
          c,
          { gas: 0, brake: 0, hand: false, steer: 0, clutch: 1 },
          0,
          false,
          false,
          false,
          wind,
        );
      }
      return Math.abs(
        Math.cos(p.yaw) * (c.z - p.z) - Math.sin(p.yaw) * (c.x - p.x),
      );
    };
    assert.ok(drift(true) < drift(false) * 0.8);
  }
});
