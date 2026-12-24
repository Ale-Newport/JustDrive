import test from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { ramblas } from "../core/ramblas.ts";
import { juanRoads } from "../core/juan-carlos.ts";
import { cars, advance, step, vehicle } from "../core/vehicle.ts";
import { Shelter, shelterTiles } from "../core/shelter.ts";
import { pressureLead, pressureArm, sideLoad } from "../core/wind.ts";
import { pedals } from "../core/road-driver.ts";
import { clamp } from "../core/network.ts";
import { approach, venues } from "../core/venues.ts";

const tiles = shelterTiles.map(
  (k) =>
    JSON.parse(new TextDecoder().decode(binary("tiles/" + k))) as number[][],
);
const local = new Shelter(net, tiles);
const axis = juanRoads[1].axis;

test("El par de guiñada cambia de signo al exponer el morro o la zaga y se anula la diferencia con viento uniforme", () => {
  const calm = { x: 0, z: 0 },
    gust = { x: 0, z: 13 };
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, { x: 0, z: 0, yaw: 0 });
    c.v = 10;
    c.gear = 0;
    const uniform = sideLoad(c, s, gust);
    assert.deepEqual(
      sideLoad(c, s, { ...gust, nose: gust, tail: gust }),
      uniform,
    );
    const f = sideLoad(c, s, { ...calm, nose: gust, tail: calm });
    const r = sideLoad(c, s, { ...calm, nose: calm, tail: gust });
    assert.equal(f.lateral, r.lateral);
    assert.equal(uniform.lateral, 2 * f.lateral);
    assert.ok(
      f.yaw > 0 && r.yaw < 0 && Math.abs(f.yaw + r.yaw - uniform.yaw) < 1e-8,
    );
    const diff = sideLoad(c, s, {
      ...calm,
      nose: gust,
      tail: { x: 0, z: -13 },
    });
    assert.equal(diff.lateral, 0);
    assert.ok(
      Math.abs(diff.yaw - pressureArm * s.length * uniform.lateral) < 1e-8,
    );
    const a = structuredClone(c),
      b = structuredClone(c);
    advance(a, pedals(), 0, false, false, false, {
      ...calm,
      nose: gust,
      tail: calm,
    });
    advance(b, pedals(), 0, false, false, false, {
      ...calm,
      nose: calm,
      tail: gust,
    });
    assert.ok(a.spin > 0 && b.spin < 0);
  }
});

test("El extremo norte de la avenida conserva el abrigo al cruzar el antiguo límite y las cubiertas abiertas dejan pasar el viento", (t) => {
  // Split the old tile before the three arcades to prevent just this
  // replacement, preserving the other nearby housing upgrades.
  const baseline = new Shelter(
    net,
    tiles.flatMap((rows, i) =>
      shelterTiles[i] === "45_10"
        ? [rows.slice(0, 191), rows.slice(191)]
        : [rows],
    ),
  );
  const p = at(-75, 0, axis),
    q = at(45, 0, axis),
    plaza = at(68, 0, axis);
  const old = baseline.exposure(p, 4),
    tower = local.exposure(p, 4),
    shops = local.exposure(q, 4);
  assert.ok(
    tower < 0.36 && old > 0.78 && shops < 0.7 && local.exposure(plaza, 4) > 0.9,
  );
  let largest = 0;
  for (let k = -10000; k < 8900; k++) {
    const u = k / 100;
    largest = Math.max(
      largest,
      Math.abs(
        local.exposure(at(u, 0, axis), 4) -
          local.exposure(at(u + 0.01, 0, axis), 4),
      ),
    );
  }
  assert.ok(largest < 0.003);
  const only = new Shelter(net, []),
    arcades = new Shelter(net, [
      ramblas.filter((p) => !p.floors).map((p) => p.raw),
    ]);
  assert.equal(only.buildings, arcades.buildings);
  t.diagnostic(
    JSON.stringify({ old, tower, shops, largest, buildings: local.buildings }),
  );
});

test("Las Ramblas · frenada con guiñada por rachas, en seco y mojado, con los doce coches por tres carriles", (t) => {
  const start = approach(
    net,
    venues.find((v) => v.name.startsWith("Las Ramblas ·"))!.name,
  )!;
  const u0 = frame(net.point(start.edge, start.t), axis).u;
  let cases = 0,
    peak = 0,
    worst = 0,
    least = Infinity,
    greatest = 0;
  for (const [index, spec] of cars.entries())
    for (const lane of [-3.6, 0, 3.6])
      for (const mode of [3, 4])
        for (const wet of [false, true]) {
          const c = vehicle(index, at(u0, lane, axis));
          c.v = 12;
          c.gear = 0;
          const controls = pedals();
          controls.clutch = 1;
          let braking = 0;
          for (let k = 0; k < 11 / step; k++) {
            const { u, q } = frame(c, axis);
            const edge = net.nearest(c, 14).edge;
            const support = net.contactPlane(c, edge, spec);
            assert.equal(support.patches?.length, 4);
            const air = local.bodyWind(
              mode,
              42,
              k * step,
              c,
              edge,
              spec.length,
            );
            const { lateral, yaw } = sideLoad(c, spec, air);
            peak = Math.max(
              peak,
              Math.abs(yaw - lateral * pressureLead * spec.length),
            );
            worst = Math.max(worst, Math.abs(q - lane));
            // Identical heading controller in all cars. Start braking 44 m
            // before the crossing, without correcting the lateral wind load.
            if (u >= -44 && !braking) braking = u;
            controls.steer = clamp(
              -0.17 * (q - lane) - 1.68 * (c.yaw - axis.yaw),
              -0.65,
              0.65,
            );
            controls.brake = braking ? 0.68 : 0;
            advance(
              c,
              controls,
              support,
              wet,
              true,
              false,
              air,
              wet ? 0.66 : 0,
            );
            if (braking && c.v < 0.02) break;
          }
          const stop = frame(c, axis).u;
          assert.ok(
            braking && stop < -7 && Math.abs(c.v) < 0.04,
            JSON.stringify({ index, mode, wet, stop, v: c.v }),
          );
          greatest = Math.max(greatest, stop - braking);
          least = Math.min(least, stop - braking);
          cases++;
        }
  t.diagnostic(JSON.stringify({ cases, worst, least, greatest, peak }));
  assert.ok(worst < 0.7 && peak > 1);
});
