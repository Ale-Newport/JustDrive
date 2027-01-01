import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { distance, width, type Pose } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import {
  hoyaLanding,
  landingParking,
  landingSetback,
  landingTree,
  nearLanding,
  parkingOffset,
  halfStreet,
} from "../core/hoya-landing.ts";
import { lateralSpace } from "../core/formation.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { crossingPace, manner } from "../core/manners.ts";
import { Traffic, resident, walker } from "../core/traffic.ts";
import { landingWalks } from "../core/hoya-walk.ts";
import { companionOf, strollerAt } from "../core/strolls.ts";
import { approach } from "../core/venues.ts";
import { districtTurnGap, turnBetween } from "../core/crossroads.ts";
import { landingBar } from "../apps/web/hoya-landing.ts";
import type { Batch, V } from "../apps/web/world.ts";

const axis = net.point(26556, 0);
function patchAt(p: Pose) {
  const patch: Patch = { material: "asphalt", height: 0 };
  nearLanding(net, p)!.support(p, p.yaw, 0.2, 0, 1, patch);
  return patch;
}

test("Hoya · los dos carriles conservan su ancho y el bordillo acompaña al neumático entre los pasos", () => {
  for (let i = 26554; i <= 26558; i++) {
    const way = net.way(i),
      l = net.len(i),
      { a, yaw } = net.segment(i);
    const full = width(way) / 2 + lateralSpace(way, l, a.z);
    assert.equal(full, i === 26554 || i === 26558 ? 3.12 : halfStreet);
    if (i === 26554 || i === 26558) continue;
    for (const side of [-1, 1]) {
      for (let d = 3; d < l - 2.9; d += 0.3) {
        const q: number =
          i === 26556 ? side * full : parkingOffset(i, d, l, side * full);
        const p = (over: number): Pose => at(d, q + side * over, { ...a, yaw });
        const lip = patchAt(p(0)),
          deck = patchAt(p(1.05));
        assert.ok(
          Math.abs(lip.pavingShare! - 0.5) < 0.0002,
          [i, side, d, lip.pavingShare].join(" "),
        );
        assert.ok(Math.abs(deck.rise! - 0.122) < 0.0001);
        assert.equal(patchAt(p(-0.35)).height, 0);
        assert.ok(
          Math.abs(deck.rise! - nearLanding(net, p(1.05))!.level(p(1.05))!) <
            0.0001,
        );
      }
    }
  }
});

test("Hoya · los dos trazos de espera pisan pintura en la escena y pierden agarre con agua", () => {
  for (const edge of [26556, -26556]) {
    const site = hoyaLanding(net, net.to(edge))!;
    let painted = 0;
    landingBar(
      {
        quad(...args: V[]) {
          const points = args
            .slice(0, 4)
            .map(([x, , z]) => frame({ x, z }, net.point(edge, 1)));
          const u = points.reduce((s, p) => s + p.u / 4, 0);
          assert.ok(Math.abs(u + landingSetback(edge) - 0.2) < 0.00001);
          const patch = (d: number) =>
            patchAt(at(u + d, 1.52, net.point(edge, 1)));
          assert.ok(patch(0).paintShare! > 0.999);
          assert.ok(Math.abs(patch(0.2).paintShare! - 0.5) < 0.001);
          assert.equal(patch(0.4).paintShare, undefined);
          assert.ok(patchGrip(patch(0), true) < patchGrip(patch(0.4), true));
          painted++;
        },
      } as unknown as Batch,
      net,
      site,
      0xffffff,
    );
    assert.equal(painted, 1);
  }
});

test("Hoya · 25 vehículos entre las líneas y el bordillo, con 45 alcorques y espacio libre para ambos sentidos", () => {
  const posts: Pose[] = [];
  for (const items of Object.values(net.palmas!.layers)) {
    for (const [kind, id, x, z] of items) {
      if (kind !== "tree") continue;
      const pos = landingTree(net, id, { x: x / 10, z: z / 10 });
      if (pos) posts.push(pos);
    }
  }
  assert.equal(posts.length, 45);
  const parked = landingParking(net);
  assert.equal(parked.length, 25);
  for (const p of parked) {
    const s = cars[p.index],
      { u, q } = frame(p, axis);
    const half =
      0.5 * (s.width + s.length * Math.abs(Math.sin(p.yaw - axis.yaw)));
    assert.ok(u > 13 && u < net.len(26556) - 13);
    assert.ok(Math.abs(q) - half > 3.18 && Math.abs(q) + half < 5.19);
    assert.ok(Math.cos(p.yaw - axis.yaw) * q > 0);
    for (const t of posts)
      assert.ok(hullDistance(p, s, t, { width: 0.44, length: 0.44 }) > 0.54);
    for (const r of parked)
      if (p !== r) assert.ok(hullDistance(p, s, r, cars[r.index]) > 1);
    for (const dir of [-1, 1])
      for (const moving of cars) {
        const player = at(u, dir * 1.56, axis);
        assert.ok(hullDistance(p, s, player, moving) > 0.51);
      }
  }
});

test("Hoya · cada vecino cruza y vuelve por la misma rampa visto desde ambos carriles", () => {
  for (const edge of [26555, 26556]) {
    const r = hoyaLanding(net, net.to(edge))!;
    let last,
      trips = 0;
    for (let j = 0; j < 90 * 30; j++) {
      const t = j / 30;
      const p = resident(net, edge, t, () => 3.5)!;
      const other = resident(net, -edge - 1, t, () => 3.5)!;
      assert.ok(distance(p, other) < 1e-8);
      if (last) {
        assert.ok(distance(last, p) < 0.05);
        assert.equal(last.style, p.style);
        if (last.resting && !p.resting) trips++;
      }
      if (!p.resting) {
        const live = walker(net, edge, t)!;
        assert.ok(distance(live, p) < 1e-8);
        assert.equal(live.yaw, p.yaw);
        assert.ok(Math.abs(r.local(p).u) < 0.0001);
      } else {
        assert.ok(r.level(p)! > 0.05);
        assert.equal(walker(net, edge, t), undefined);
      }
      last = p;
    }
    assert.ok(trips >= 2);
  }
});

test("Hoya · 64 aproximaciones en seco y mojado respetan la línea y reanudan la marcha", () => {
  for (const edge of [26555, -26556, 26556, -26557]) {
    assert.equal(net.to(edge), net.to(-(edge + 1)));
    const r = hoyaLanding(net, net.to(edge))!,
      south = net.to(edge) === 27324;
    for (const wet of [false, true])
      for (let slot = 0; slot < 8; slot++) {
        const tr = new Traffic(net, 1, 37, wet);
        const t = Math.max(0.01, 1 - 26 / net.len(edge)),
          v = Math.min(9, net.len(edge) / 2.3);
        const a = {
          ...net.point(edge, t, true),
          edge,
          t,
          next: edge + 1,
          slot,
          v,
          target: 0.91,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
        };
        tr.agents.push(a);
        const watch = { ...r.world(12, 21), yaw: 0 },
          body = cars[trafficModel(slot)];
        let dwell = 0;
        for (let j = 0; j < 540 && a.edge === edge; j++) {
          const time = (south ? 34 : 16) + j / 30 - (slot % 2 ? 1.2 : 0);
          tr.tick(1 / 30, time, watch);
          const pedestrian = walker(net, edge, time);
          if (pedestrian) {
            assert.equal(a.edge, edge);
            assert.ok(
              (1 - a.t) * net.len(edge) - body.length / 2 >
                landingSetback(edge) + 0.15,
            );
            assert.ok(
              hullDistance(a, body, pedestrian, { length: 0.59, width: 0.62 }) >
                2.5,
            );
            if (a.v < 0.1) dwell++;
          }
        }
        assert.ok(dwell > 70);
        assert.equal(a.edge, edge + 1);
      }
  }
});

test("Hoya · el perfil modera la llegada al paso y conserva la frenada urgente", () => {
  const grip = { plan: 2.5, brake: 5 };
  const speeds = new Map<string, number>();
  for (let id = 0; id < 32; id++) {
    const driver = manner(id);
    const pace = (wet: boolean, left: number) =>
      crossingPace(driver, wet, left, 8.4, 1 / 30, grip);
    const dry = pace(false, 30);
    assert.ok(pace(true, 30) < dry);
    speeds.set(driver.profile, dry);
    // Urgent requests and loss of grip keep the lower emergency target.
    assert.equal(pace(false, 0), 0);
    assert.ok(pace(false, 9) <= Math.sqrt(2 * grip.plan * 9));
    assert.equal(
      crossingPace(driver, true, 20, 7, 1 / 30, { brake: 0, plan: 0 }),
      0,
    );
    assert.ok(
      crossingPace(driver, true, 20, 7, 1 / 30, { brake: 1.9, plan: 0.6 }) <=
        Math.sqrt(24),
    );
    for (const hz of [30, 60, 120]) {
      const dt = 1 / hz;
      const next = crossingPace(driver, true, 18, 8.4, dt, grip);
      assert.ok(Math.abs((8.4 - next) / dt - (1.07 * 8.4 ** 2) / 36) < 1e-10);
    }
  }
  assert.equal(speeds.size, 4);
  assert.deepEqual(
    [...speeds.keys()].sort((a, b) => speeds.get(a)! - speeds.get(b)!),
    ["previsor", "prudente", "regular", "decidido"],
  );
});

test("Hoya · la bajada mojada permite ceder sin aplicar el freno de emergencia", () => {
  const edge = 26556,
    dt = 1 / 30;
  const r = hoyaLanding(net, net.to(edge))!;
  for (const slot of [0, 1, 7, 11, 17, 21, 29, 31]) {
    const sim = new Traffic(net, 1, 37, true, 17 + 40 / 60);
    const t = 1 - 26 / net.len(edge);
    const a = {
      ...net.point(edge, t, true),
      edge,
      t,
      leg: 0,
      next: edge + 1,
      slot,
      v: 8.4,
      target: 0.96,
      indicator: 0,
      braking: false,
      wait: 0,
      done: false,
    };
    sim.agents.push(a);
    const observer = { ...r.world(12, 21), yaw: 0 };
    let wait = 0;
    for (let k = 0; k < 600 && a.edge === edge; k++) {
      const before = a.v;
      const now = 16 + k * dt;
      sim.tick(dt, now, observer);
      if (!walker(net, edge, now)) continue;
      assert.ok((before - a.v) / dt < 2.5);
      assert.ok(
        (1 - a.t) * net.len(edge) >
          landingSetback(edge) + cars[trafficModel(slot)].length / 2 + 0.15,
      );
      if (!a.v) {
        assert.ok(a.braking);
        wait++;
      }
    }
    assert.ok(wait > 30);
    assert.equal(a.edge, edge + 1);
  }
});

test("Hoya · las dos salidas del solar comparten recta, sin invadir las plazas ni el vado", () => {
  for (const north of [true, false]) {
    const site = approach(
      net,
      "Hoya del Enamorado · Recta del solar hacia el " +
        (north ? "norte" : "sur"),
    )!;
    assert.equal(site.edge, north ? 26556 : -26556);
    assert.ok(site.t > 0.064 && site.t < 0.066);
    const p = net.point(site.edge, site.t, true);
    for (const parked of landingParking(net))
      for (const body of cars)
        assert.ok(hullDistance(p, body, parked, cars[parked.index]) > 0.5);
  }
});

test("Hoya · más paseo junto a las viviendas, a distintas horas, con sitio para cruzarse sin pisar los alcorques", () => {
  const trees = Object.values(net.palmas!.layers)
    .flat()
    .flatMap(([kind, id, x, z]) => {
      const t =
        kind === "tree" && landingTree(net, id, { x: x / 10, z: z / 10 });
      return t
        ? [{ ...frame(t, axis), half: Math.min(0.49, t.limit - 0.095) + 0.055 }]
        : [];
    });
  assert.equal(trees.length, 45);
  const totals = [];
  for (const hour of [3, 8, 11, 18, 22, 23]) {
    const paths = landingWalks(net, hour);
    const ids = new Set();
    for (const [j, r] of paths.entries()) {
      const period = 2 * (r.length / r.pace + r.pause);
      for (let step = 0; step <= (hour === 18 ? 10 * period : 0); step++) {
        const t = step / 10;
        const people = [];
        for (let i = 0; i < r.people; i++) {
          const p = strollerAt(r, i, t),
            friend = companionOf(r, i, t, p);
          people.push(p);
          if (friend) people.push(friend);
        }
        for (const [k, p] of people.entries()) {
          ids.add(p.id);
          const { u, q } = frame(p, axis);
          assert.ok(u > 15 && u < 211);
          assert.ok((j ? 1 : -1) * q > 6.5 && Math.abs(q) < 7.11);
          assert.ok(Math.abs(p.elevation! - 0.122) < 1e-6);
          for (let l = 0; l < k; l++) assert.ok(distance(p, people[l]) > 0.55);
          for (const tree of trees) {
            const along = Math.max(0, Math.abs(tree.u - u) - 0.76);
            if (along > 0.19) continue;
            const across = Math.max(0, Math.abs(tree.q - q) - tree.half);
            assert.ok(Math.hypot(along, across) > 0.19);
          }
        }
      }
    }
    totals.push(ids.size);
  }
  assert.deepEqual(totals, [0, 9, 7, 9, 3, 0]);
});

test("El giro espera antes de la curva y se libera cuando sale la cola de la vía preferente", () => {
  for (const [into, out, main, exit] of [
    [132463, 132469, 132447, 132469],
    [-24469, 188563, 24468, 24469],
  ]) {
    const a = {
      car: net.point(into, 0.2, true),
      into,
      out,
      d: 18,
      v: 5.5,
      held: 0,
      id: 1,
    };
    const b = {
      car: net.point(main, 0.5, true),
      into: main,
      out: exit,
      d: 12,
      v: 6,
      held: 0,
      id: 2,
    };
    const all = new Map([[net.to(into), [a, b]]]);
    assert.equal(net.to(into), net.to(main));
    const gap = () => districtTurnGap(net, all, a.car, into, out, 0.4);
    const stop = turnBetween(net, into, out).before + 0.65;
    assert.equal(gap(), 18 - stop);
    b.d = 60;
    assert.equal(gap(), undefined);
    a.d = stop;
    a.v = 0;
    b.d = -2;
    assert.equal(gap(), 0);
    b.d = -7;
    assert.equal(gap(), undefined);
    a.d = 3;
    a.v = 3;
    b.d = 1;
    assert.equal(gap(), undefined);
  }
});
