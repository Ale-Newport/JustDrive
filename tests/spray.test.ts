import { wheelFilm } from "../core/water.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { cars } from "../core/vehicle.ts";
import { Bus, avenuePaths, busBody } from "../core/transit.ts";
import { boulevards } from "../core/mall.ts";
import { at } from "../core/light-frame.ts";
import { Wipers } from "../core/wipers.ts";
import { Spray } from "../apps/web/spray.ts";

const axis = boulevards[0],
  speed = 8.9,
  base = new Bus(avenuePaths(net)[0], 18, speed).actor;
function coach(time: number, q: number, d: number) {
  return {
    ...base,
    ...at(axis.length - 90 + speed * time + d, q, axis),
    edge: 19417,
    v: speed,
    steer: 0,
  };
}
const air = (w: number) => ({
  x: -Math.sin(axis.yaw) * w,
  z: Math.cos(axis.yaw) * w,
});
function free(cloud: Spray) {
  cloud.mesh.geometry.dispose();
  cloud.mesh.material.dispose();
}

test("Felo · la bruma conserva el impulso al invertir la racha y pierde la memoria si salta el reloj", () => {
  // Emit just one pair of parcels. The two constant wind intervals give
  // an independent closed form for centre and transverse displacement.
  for (const sign of [-1, 1])
    for (const hz of [20, 60, 120]) {
      const cloud = new Spray(),
        bus = coach(0.025, 1.56, 14);
      cloud.begin(0, air(0), 720, 1);
      cloud.begin(0.025, air(sign * 4), 720, 1);
      cloud.emitCoach(net, bus, 3);
      const k = 2.35,
        a = 0.45,
        b = 0.25;
      for (let i = 1; i <= 0.7 * hz; i++)
        cloud.begin(0.025 + i / hz, air(sign * (i <= a * hz ? 4 : -6)), 720, 1);
      const q =
        sign *
        (4 * a -
          6 * b +
          (-4 * Math.exp(-k * b) * (1 - Math.exp(-k * a)) +
            6 * (1 - Math.exp(-k * b))) /
            k);
      const u =
        -busBody.base / 2 + (speed * 0.14 * (1 - Math.exp(-k * 0.7))) / k;
      const p = at(u, q, bus),
        h = net.roadHeight(p, 19417);
      const r = 0.49 + 0.94 * 0.7;
      const plane = net.contactPlane(bus, 19417, busBody);
      const predicted = (delta: number) => {
        let sum = 0;
        for (const j of [2, 3]) {
          const side = j === 2 ? -busBody.track / 2 : busBody.track / 2;
          const patch = at(-busBody.base / 2, side, bus);
          const film = wheelFilm(
            3,
            plane.patches?.[j],
            plane.grade,
            plane.bank,
            patch.x,
            patch.z,
            bus.yaw,
            busBody.tread,
          );
          sum +=
            (((((Math.min(1, film / 1.7) * (speed - 4)) / 8) * speed) / 40) *
              Math.exp(-0.5 * ((side - delta) / r) ** 2) *
              (1 - 0.7 / 2.4)) /
            r;
        }
        return 1 - Math.exp(-sum);
      };
      const expected = predicted(0);
      const actual = cloud.exposure(p.x, p.z, h);
      assert.ok(
        Math.abs(actual - expected) < 1e-8,
        JSON.stringify({ actual, expected, q }),
      );
      for (const delta of [-0.6, 0.6]) {
        const x = at(0, delta, p);
        const target = predicted(delta);
        assert.ok(Math.abs(cloud.exposure(x.x, x.z, h) - target) < 1e-8);
      }
      cloud.begin(hz === 60 ? 0.65 : 1.55, air(1), 720, 1);
      assert.equal(cloud.exposure(p.x, p.z, h), 0);
      assert.equal(cloud.end(), 0);
      free(cloud);
    }
});

test("Felo · cambio de carril entre dos estelas y rachas opuestas en los dos lados de la luna", (t) => {
  function pass(hz: number, mm = 3) {
    const cloud = new Spray(),
      wipers = new Wipers();
    const trace: number[][] = [];
    let left = 0,
      right = 0,
      peak = 0,
      withBoth = 0;
    for (let j = 0; j <= hz * 6; j++) {
      const now = j / hz,
        wind = now <= 2 ? 3.5 : now <= 4 ? -6 : 2;
      cloud.begin(now, air(wind), 720, 1);
      cloud.emitCoach(net, coach(now, 1.56, 13.8), mm);
      cloud.emitCoach(net, { ...coach(now, -1.56, 18.3), bus: -2 }, mm);
      const f = Math.max(0, Math.min(1, (now - 1.5) / 3));
      const p = at(
        axis.length - 90 + speed * now,
        1.56 - 3.12 * f * f * (3 - 2 * f),
        axis,
      );
      p.yaw += Math.atan2(-6.24 * f * (1 - f), speed);
      const h = net.roadHeight(p, 19417);
      const read = (q: number) => {
        const a = at(0.7, q, p);
        return cloud.exposure(a.x, a.z, h);
      };
      wipers.update(
        now,
        true,
        false,
        speed,
        wind,
        read(0),
        read(-0.62),
        read(0.62),
      );
      const l = wipers.leftMist,
        r = wipers.rightMist;
      peak = Math.max(peak, wipers.mist);
      left = Math.max(left, l - r);
      right = Math.max(right, r - l);
      if (l > 0.08 && r > 0.08) withBoth++;
      if (j % (hz / 10) === 0) trace.push([l, wipers.mist, r]);
    }
    free(cloud);
    return { trace, peak, left, right, both: withBoth / hz };
  }
  const { trace, ...reference } = pass(120);
  let error = 0;
  for (const hz of [30, 60]) {
    const trial = pass(hz);
    assert.equal(trial.trace.length, trace.length);
    for (const [j, row] of trial.trace.entries())
      for (const [k, x] of row.entries())
        error = Math.max(error, Math.abs(x - trace[j][k]));
  }
  t.diagnostic(JSON.stringify({ ...reference, error }));
  assert.equal(pass(30, 0).peak, 0);
  assert.ok(
    reference.left > 0.06 &&
      reference.right > 0.06 &&
      reference.both > 0.3 &&
      reference.peak > 0.16 &&
      error < 0.025,
  );
});

test("GC-309 · los cuatro apoyos y la luna cruzan la boca por separado en ambos sentidos", (t) => {
  const entry = net.point(5081, 0),
    portals = net.portals;
  let samples = 0,
    jump = 0;
  for (const spec of cars)
    for (const direction of [1, -1]) {
      const last = [1, 1, 1, 1];
      for (let j = -50; j <= 150; j++) {
        const s = j / 10;
        const pose = at(s, 1.56 * direction, entry);
        if (direction < 0) pose.yaw += Math.PI;
        const edge = (j < 0 ? 65726 : 5081) * direction;
        const plane = net.contactPlane(pose, edge, spec);
        const glass = at(0.7, 0, pose);
        if (Math.abs(s) < 10)
          assert.equal(
            portals.glass(glass, 5081),
            portals.glass(glass, -65726),
          );
        assert.equal(portals.glass(glass, 20021), 1);
        if (j === 0)
          assert.ok(
            direction > 0
              ? portals.glass(glass, edge) < 0.22
              : portals.glass(glass, edge) > 0.97,
          );
        for (const i of [0, 1, 2, 3]) {
          const wheel = at(
            ((i < 2 ? 1 : 0) - spec.staticFront) * spec.base,
            (i % 2 ? 0.5 : -0.5) * spec.track,
            pose,
          );
          const rain = plane.patches?.[i].rain;
          assert.ok(
            typeof rain === "number" && rain <= last[i] + 1e-9 && rain >= 0,
          );
          assert.equal(rain, portals.road(wheel, edge));
          if (j === 50)
            assert.ok(i < 2 === direction > 0 ? rain < 0.31 : rain > 0.5);
          jump = Math.max(jump, last[i] - rain);
          last[i] = rain;
          samples++;
        }
      }
      assert.deepEqual(last, [0, 0, 0, 0]);
    }
  t.diagnostic(JSON.stringify({ samples, jump }));
  assert.ok(jump < 0.014);
});

test("La guagua levanta agua en la entrada y deja de emitir en la zona seca del túnel", () => {
  const cloud = new Spray(),
    entrance = net.point(5081, 0);
  for (const d of [0, 16]) {
    cloud.begin(0, air(0), 720, 1);
    cloud.begin(0.1, air(0), 720, 1);
    cloud.emitCoach(
      net,
      { ...base, ...at(d, 1.56, entrance), edge: 5081, v: speed, steer: 0 },
      3,
    );
    const count = cloud.end();
    assert.ok(d ? count === 0 : count > 10);
  }
  free(cloud);
});
