import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { cars, advance, step, vehicle } from "../core/vehicle.ts";
import {
  hoyaBay,
  local,
  offset,
  curbContact,
  parkingPosition,
  wheelExtent,
} from "../core/parking.ts";
import {
  homeSite,
  homeLength,
  homeLane,
  northCentre,
  eastLip,
  rowCentre,
} from "../core/home.ts";
import { hullDistance, vehicleContact, bodyCenter } from "../core/contact.ts";
import { mergeSite, MergeLesson } from "../core/merge.ts";
import { trafficWheels, vehicleMesh, dispose } from "../apps/web/car.ts";
import { axleOffsets } from "../apps/web/contact-shade.ts";
import heights from "../core/park-edge.json";

const bay = hoyaBay(net)!;
function close(x: number, y: number, tol = 1e-6) {
  assert.ok(Math.abs(x - y) < tol, x + " ≠ " + y);
}
test("Hoya · la sección oriental comparte la mediana de la ortofoto, las marcas, los extremos de la vía y el límite de contacto", () => {
  const samples = heights.samples.map(([, x]) => x).sort((a, b) => a - b);
  assert.equal(samples.length, 8);
  close((samples[3] + samples[4]) / 2, heights.curb);
  close(rowCentre + bay.width * 0.5, heights.curb);
  close(rowCentre - bay.width * 0.5, heights.paint);
  close(eastLip(0), bay.halfWidth);
  close(eastLip(homeLength), bay.halfWidth);
  close(homeLane(0), 1.56);
  close(homeLane(homeLength), 1.56);
  close(bay.width, 2.175);
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    const p = net.point(bay.edge, t, true);
    const u = (1 - t) * homeLength;
    const { right } = local(p, homeSite);
    close(-right, homeLane(u));
    if (u > 18 && u < homeLength - 18) close(-right, northCentre);
    if (i > 0 && i < 200) {
      const a = net.point(bay.edge, t - 0.00001, true),
        b = net.point(bay.edge, t + 0.00001, true);
      close(p.yaw, Math.atan2(b.z - a.z, b.x - a.x), 0.00011);
    }
  }
  const s = cars[0],
    x = bay.width * 0.5 - s.track * 0.5 - wheelExtent(s, 0);
  assert.equal(
    curbContact(vehicle(0, offset(bay.center, 0, x - 0.001)), bay),
    undefined,
  );
  close(
    curbContact(vehicle(0, offset(bay.center, 0, x + 0.001)), bay)!.depth,
    0.001,
  );
  const m = new MergeLesson(net, bay),
    location = mergeSite(net)!;
  close(
    local(net.point(location.edge, location.t, true), bay.center).along,
    parkingPosition(m.player, bay).along,
  );
});
test("Margen a la carrocería · cuenta esquinas, solape longitudinal, cruces sin vértices dentro y diagonales", () => {
  const x = { x: 1, z: 2, yaw: 0.55 },
    s = { width: 2, length: 6 };
  const a = offset(x, 7, 3),
    b = offset(x, 4, 2.35);
  close(hullDistance(x, s, a, s), Math.SQRT2);
  close(hullDistance(x, s, b, s), 0.35);
  close(hullDistance(x, s, { ...x, yaw: x.yaw + Math.PI * 0.5 }, s), 0);
  for (let j = 0; j < 90; j++) {
    const p = { ...offset(x, 4.6, 3), yaw: (j * Math.PI) / 180 };
    close(hullDistance(x, s, p, cars[1]), hullDistance(p, cars[1], x, s));
  }
});
test("Incorporación · salen dos coches, pasa el primero, sin tocar otros vehículos, el bordillo ni invadir el sentido contrario", () => {
  for (const film of [-1, 0, 1, 2, 3]) {
    const m = new MergeLesson(net, bay),
      c = m.player,
      other = m.other;
    const u = { hand: false, gas: 0, brake: 0, steer: 0, clutch: 0 };
    const wet = film >= 0,
      water = Math.max(0, film);
    let minLine = 100,
      minMargin = 100,
      passed = 0,
      done = 0;
    let maxRoll = 0,
      maxPitch = 0,
      otherGap = 10;
    for (let n = 1; n <= 26 * 120; n++) {
      const t = n * step,
        turn = m.drive(c, u, t);
      m.move(t, wet, water);
      const actor = m.actors[0];
      advance(
        c,
        u,
        net.contactPlane(c, bay.edge, cars[0]),
        wet,
        false,
        false,
        undefined,
        water,
      );
      for (const r of [c, other]) {
        const p = parkingPosition(r, bay);
        minLine = Math.min(minLine, p.lane + 3.1);
        assert.equal(curbContact(r, bay), undefined);
        for (const parked of bay.parked) {
          assert.equal(
            vehicleContact(r, parked, cars[parked.index]),
            undefined,
          );
          if (r === other && Math.abs(local(parked, actor).along) < 6)
            otherGap = Math.min(
              otherGap,
              hullDistance(
                actor,
                cars[other.index],
                parked,
                cars[parked.index],
              ),
            );
        }
      }
      minMargin = Math.min(minMargin, m.clearance(c));
      maxRoll = Math.max(maxRoll, Math.abs(actor.chassis.roll));
      maxPitch = Math.max(maxPitch, Math.abs(actor.chassis.pitch));
      assert.equal(vehicleContact(c, actor, cars[other.index]), undefined);
      m.check(c, turn, false);
      if (m.gap > 0 && !passed) passed = t;
      if (!m.ready) close(c.dist, 0);
      if (!done && m.attempt.done) done = t;
      if (t < 1.2) assert.equal(actor.indicator, -1);
      if (t > 9) assert.equal(actor.indicator, 0);
      assert.equal(m.attempt.error, "");
    }
    assert.ok(m.attempt.done && done > 22 && done < 25);
    assert.ok(minLine > 0.1 && minMargin > 0.28 && otherGap > 0.25);
    assert.ok(maxRoll > 0 && maxPitch > 0);
    assert.ok(
      m.attempt.lead! > 0.8 && m.attempt.gap! > 9 && m.attempt.maxSpeed < 8,
    );
    close(minMargin, m.attempt.minimum!);
    close(c.v, 0);
    close(other.v, 0);
    console.log({
      film,
      passed,
      done,
      minLine,
      minMargin,
      otherGap,
      gap: m.attempt.gap,
      peak: m.attempt.maxSpeed,
    });
  }
});
test("Incorporación · rechaza salir antes, señal tardía, cancelación, contacto, velocidad, separación perdida y carril contrario", () => {
  const attempt = (wait: number) => {
    const m = new MergeLesson(net, bay);
    if (wait >= 0)
      Object.assign(
        m.actors[0],
        offset(bay.center, 25, northCentre - rowCentre),
      );
    for (let j = 0; j < wait; j++) m.check(m.player, -1, false);
    m.player.dist = 0.12;
    m.check(m.player, -1, false);
    return m;
  };
  assert.match(attempt(-1).attempt.error, /esperar/);
  assert.match(attempt(84).attempt.error, /anticipar/);
  for (const [cause, re] of Object.entries({
    cancel: /cancelado/,
    contact: /Contacto/,
    speed: /velocidad/,
    gap: /Distancia/,
    lane: /Fuera/,
  })) {
    const m = attempt(121);
    assert.equal(m.attempt.entered, true);
    const c = m.player;
    if (cause === "speed") c.v = 4;
    if (cause === "lane") Object.assign(c, offset(c, 0, -4));
    if (cause === "gap")
      Object.assign(
        m.actors[0],
        offset(bay.center, 8, northCentre - rowCentre),
      );
    m.check(c, cause === "cancel" ? 0 : -1, cause === "contact");
    assert.match(m.attempt.error, re);
    assert.ok(!m.attempt.done);
  }
});
test("Incorporación · giro de cada rueda del turismo al volver a una muestra sin fotograma anterior", () => {
  const m = new MergeLesson(net, bay),
    c = m.other;
  const model = vehicleMesh(c.index, true, true);
  for (let j = 1; j <= 6 * 120; j++) {
    m.move(j * step);
    if (j % 73) continue;
    const p = structuredClone(m.actors[0]);
    trafficWheels(model, c.index, p);
    for (const [i, t] of c.tyres.entries()) {
      const k = model.getObjectByName("tyre" + i)!.children[0];
      close(k.rotation.y, -t.steer);
      close(k.children[0].rotation.y, -t.angle);
    }
    assert.deepEqual(bodyCenter(c, cars[c.index]), {
      x: p.x,
      z: p.z,
      yaw: p.yaw,
    });
    const old = p.chassis.rotation.slice();
    assert.ok(old.every(Number.isFinite));
  }
  dispose(model);
});
test("Turismos estacionados · las cuatro ruedas apoyan al inclinar la carrocería en la pendiente del parque", () => {
  for (const p of bay.parked) {
    const s = cars[p.index],
      plane = net.contactPlane(p, 0, { ...s, staticFront: 0.5 });
    const pitch = Math.atan(plane.grade),
      roll = Math.atan(plane.bank),
      base = net.roadHeight(p, 0);
    const lifts = axleOffsets(net, p, 0, s, base, pitch, roll);
    for (const [j, lift] of lifts.entries()) {
      const u = (j < 2 ? 0.5 : -0.5) * s.base,
        v = (j % 2 ? 0.5 : -0.5) * s.track;
      close(
        base +
          Math.sin(pitch) * u +
          Math.cos(pitch) * (Math.sin(roll) * v + Math.cos(roll) * lift),
        net.roadHeight(offset(p, u, v), 0),
        0.001,
      );
    }
  }
});
