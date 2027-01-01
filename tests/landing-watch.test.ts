import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  landingClock,
  checkLanding,
  type LandingDelay,
  threatensLanding,
} from "../core/landing-watch.ts";
import { hoyaLanding } from "../core/hoya-landing.ts";
import { Traffic, landingPair } from "../core/traffic.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { angle, distance } from "../core/network.ts";

test("Vados de Hoya · sólo detienen el inicio del cruce los vehículos en conflicto", () => {
  const r = hoyaLanding(net, 27325)!;
  const at = (u: number, q: number, heading = 0) => ({
    ...r.world(u, q),
    yaw: r.yaw + heading,
  });
  const risk = (u: number, q: number, v: number, heading = 0) =>
    threatensLanding(r, at(u, q, heading), cars[0], v, 1, 10, 0.5);
  assert.equal(risk(0, 0, 0), true);
  assert.equal(risk(-6, 1.5, 0), false);
  assert.equal(risk(-30, 1.5, 6), true);
  assert.equal(risk(30, -1.5, -6), true);
  assert.equal(risk(30, 1.5, 6), false);
  assert.equal(risk(28, -1.5, 7, Math.PI), true);
  assert.equal(risk(-20, 12, 8), false);
  assert.equal(risk(-80, -1.5, 7), false);
  assert.equal(risk(-50, -1.5, 7), false);
  assert.equal(risk(-50, 1.5, 7), true);
});

test("Vados de Hoya · el tiempo de espera queda en la grabación y afecta a ambos sentidos del mismo paso", () => {
  for (const edge of [26555, 26556]) {
    const node = net.to(edge),
      r = hoyaLanding(net, node)!;
    const start = edge === 26555 ? 34 : 16;
    const traffic = new Traffic(net, 0, 42, true, 18);
    const p = vehicle(0, { ...r.world(1, 1.5), yaw: r.yaw });
    let previous,
      active = 0,
      finish = 0;
    let snap: LandingDelay = [0, 0];
    for (let k = 0; k < 120 * 19; k++) {
      const now = start - 1 + k / 120;
      if (k === 360) Object.assign(p, r.world(18, 1.5));
      if (k % 4 === 0) traffic.tick(1 / 30, now, p, edge);
      const clock = traffic.walkTime(edge, now);
      assert.equal(clock, traffic.walkTime(-edge - 1, now));
      assert.equal(traffic.walkTime(edge === 26555 ? 26556 : 26555, now), now);
      const pair = landingPair(net, edge, clock, 18, 3)!;
      if (k === 260) snap = [...traffic.landingDelay];
      if (k < 360) {
        assert.ok(pair.every((x) => x.resting && x.action === "look"));
        assert.ok(pair.every((x) => Math.abs(r.local(x).q) > 6));
      }
      if (pair[0].walking) active++;
      else if (active && !finish) finish = k;
      if (previous)
        for (const j of [0, 1]) {
          assert.ok(distance(pair[j], previous[j]) < 0.014);
          assert.ok(Math.abs(angle(pair[j].yaw - previous[j].yaw)) < 0.025);
        }
      previous = pair;
    }
    assert.ok(active > 1000 && finish > 0);
    const offset = traffic.landingDelay[node - 27324];
    assert.ok(offset > 2 && offset < 2.7);
    assert.ok(snap[node - 27324] > 0 && snap[node - 27324] < offset);
    const now = start - 1 + 260 / 120;
    assert.ok(
      landingPair(net, edge, landingClock(node, now, snap), 18, 3)!.every(
        (p) => p.resting,
      ),
    );
    assert.ok(
      landingPair(net, edge, landingClock(node, now), 18, 3)!.every(
        (p) => p.walking,
      ),
    );
  }
});

test("Vado norte · se conserva la cesión ante la pareja que espera detrás del turismo que invade el paso", () => {
  const r = hoyaLanding(net, 27325)!;
  const observer = { ...r.world(15, 18), yaw: 0 };
  const wait: LandingDelay = [0, 0];
  for (let k = 0; k < 360; k++) {
    const now = 15 + k / 30;
    const actor = {
      ...r.world(k < 90 ? 0 : 17, 1.6),
      yaw: r.yaw,
      v: 0,
      slot: 4,
    };
    checkLanding(net, wait, 1 / 30, now, observer, [actor], []);
  }
  assert.equal(wait[0], 0);
  assert.ok(wait[1] > 2.5 && wait[1] < 2.7);
  const traffic = new Traffic(net, 1, 37, true, 18);
  const car = {
    ...net.point(26556, 1 - 26 / net.len(26556), true),
    edge: 26556,
    slot: 2,
    t: 1 - 26 / net.len(26556),
    leg: 0,
    next: 26557,
    target: 0.96,
    v: 6,
    indicator: 0,
    braking: false,
    wait: 0,
    done: false,
  };
  traffic.agents.push(car);
  const player = vehicle(0, { ...r.world(0, -1.5), yaw: r.yaw + Math.PI });
  let held = 0,
    resumed = false;
  for (let k = 0; k < 30 * 23; k++) {
    const now = 14 + k / 30;
    if (now >= 20) Object.assign(player, r.world(-22, 12));
    traffic.tick(1 / 30, now, player);
    const clock = traffic.walkTime(26556, now);
    if (now > 17 && clock < 25) {
      assert.ok((1 - car.t) * net.len(26556) > 5);
      if (!car.v) held++;
    }
    if (clock > 26 && car.v > 0.5) resumed = true;
    if (car.edge !== 26556) break;
  }
  assert.ok(traffic.landingDelay[1] > 4);
  assert.ok(held > 200 && resumed);
});
