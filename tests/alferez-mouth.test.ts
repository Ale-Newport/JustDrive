import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { offset, schoolCurb, alferezCurb } from "../core/parking.ts";
import { hullDistance } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import { albahaca, schoolContact } from "../core/saramago.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { forkPoint, forkSite, forkRims, forkLane } from "../core/pirez-fork.ts";
import { terraceRims, terraceWay } from "../core/alferez-terrace.ts";
import { alferezWalk } from "../core/alferez.ts";
import {
  mouthCars,
  mouthMarks,
  mouthGrates,
  mouthIsland,
  mouthRims,
  mouthPavement,
  mouthEnd,
} from "../core/alferez-mouth.ts";
import {
  mouthBeds,
  islandEast,
  islandWest,
  mouthNose,
  noseQ,
  mouthSurvey,
  mouthDashes,
  feriaDashes,
  mouthSeam,
} from "../core/mouth-frame.ts";
import { terraceTurn } from "../core/terrace-traffic.ts";
import { Traffic } from "../core/traffic.ts";
const near = (x: number, y: number, d = 1e-5) =>
  assert.ok(Math.abs(x - y) < d, `${x} frente a ${y}`);

test("Lateral sur · se conservan los perfiles en sombra sin rellenarlos en la medición", () => {
  const flights = mouthSurvey.flights;
  assert.deepEqual(
    flights.map((f) => [
      f.island.filter(Boolean).length,
      f.toe.length,
      f.centre.length,
      f.east.filter(Boolean).length,
      f.west.filter(Boolean).length,
    ]),
    [
      [18, 10, 104, 11, 14],
      [18, 10, 103, 12, 13],
      [0, 0, 77, 5, 10],
    ],
  );
  assert.equal(mouthSurvey.garden.id, 1309330388);
  assert.equal(mouthSurvey.garden.cells.length, 42);
  assert.equal(mouthBeds.length, 20);
  const garden = Object.values(net.palmas!.layers)
    .flat()
    .find(([kind, id]) => kind === "garden" && id === mouthSurvey.garden.id)!;
  assert.equal(garden.length, 2 + mouthSurvey.garden.path.length * 2);
  for (const [j, [u, q]] of mouthSurvey.garden.path.entries()) {
    const p = forkPoint(u, q);
    near(p.x, Number(garden[2 + j * 2]) / 10, 0.001);
    near(p.z, Number(garden[3 + j * 2]) / 10, 0.001);
  }
  for (const [u, q] of mouthBeds)
    assert.ok(!mouthPavement(terraceWay, forkPoint(u, q)));
  near(mouthNose, 27.025);
  near(noseQ, -4.9625);
  for (const flight of flights.slice(0, 2)) {
    for (const sample of flight.island) {
      const [u, a, b] = sample!;
      near(islandEast(u), a, 0.42);
      near(islandWest(u), b, 0.26);
    }
  }
  assert.equal(mouthDashes.length + feriaDashes.length, 33);
  assert.equal(mouthMarks.length, 29);
  for (const [group, dir] of [
    [mouthDashes, -1],
    [feriaDashes, 1],
  ] as const)
    for (const [u, q, v, r] of group) {
      assert.ok(v > u);
      for (const p of [forkPoint(u, q), forkPoint(v, r)])
        assert.ok(frame(p, mouthSeam).u * dir >= -1e-6);
    }
});

test("Lateral sur · bordillos y traseras enlazan la isleta, las dos calles y La Feria", () => {
  assert.equal(mouthIsland[0].length, 58);
  assert.equal(mouthIsland[0][0], terraceRims[1].at(-1));
  assert.equal(mouthIsland[1][0], forkRims[0].at(-1));
  assert.equal(mouthRims[0][0], terraceRims[0].at(-1));
  assert.equal(mouthRims[1][0], forkRims[1].at(-1));
  for (const flank of mouthIsland)
    near(
      distance(
        at(...flank.at(-1)!.edge, albahaca),
        forkPoint(mouthNose, noseQ),
      ),
      0,
    );
  for (const [i, row] of mouthRims.entries()) {
    const r = row.at(-1)!,
      p = i === 0 ? alferezWalk[1][0] : alferezWalk[0].at(-1)!;
    near(distance(at(...r.edge, albahaca), p), 0);
    near(
      distance(at(...r.back, albahaca), {
        x: p.x + p.width * p.nx,
        z: p.z + p.width * p.nz,
      }),
      0,
    );
  }
  near(mouthEnd, 48.15589);
  for (let u = 18; u < mouthNose; u += 0.1) {
    assert.ok(islandEast(u) < islandWest(u));
    for (const way of [158805039, terraceWay]) {
      assert.ok(
        !mouthPavement(
          way,
          forkPoint(u, (islandWest(u) + islandEast(u)) * 0.5),
        ),
      );
      assert.ok(mouthPavement(way, forkPoint(u, islandEast(u) - 1)));
      assert.ok(mouthPavement(way, forkPoint(u, islandWest(u) + 1)));
    }
  }
});

test("Lateral sur · la reacción de cada cara de la isleta empuja hacia su calzada", () => {
  for (const side of [-1, 1])
    for (const u of [19.5, 22, 24, 26]) {
      const q = side < 0 ? islandEast : islandWest,
        site = forkPoint(u, q(u));
      site.yaw += Math.atan2(q(u + 0.1) - q(u - 0.1), 0.2);
      for (const [i, s] of cars.entries()) {
        const c = vehicle(
          i,
          offset(site, (s.staticFront - 1) * s.base, side * s.track * 0.5),
        );
        const hit = schoolCurb(c);
        assert.ok(hit && hit.depth > 0);
        near(
          (hit.nz * Math.cos(site.yaw) - hit.nx * Math.sin(site.yaw)) * side,
          1,
          0.005,
        );
      }
    }
});

test("Lateral sur · las cinco rejillas actúan sobre la huella parcial y la rueda delantera", () => {
  assert.equal(mouthGrates.length, 5);
  for (const { a, b, width } of mouthGrates) {
    const p = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, albahaca);
    p.yaw += Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const side of [-1, 0, 1]) {
      const t: Patch = { height: 0, material: "asphalt" };
      schoolContact(offset(p, 0, (side * width) / 2), p.yaw, t, 0.19, 0.3);
      near(t.drainShare!, side ? 0.5 : 1);
      near(t.rise!, side ? -0.004 : -0.008);
      assert.ok(patchGrip(t, true) < patchGrip(undefined, true));
    }
    const e = net.nearest(p, 14).edge;
    for (const [i, s] of cars.entries()) {
      const c = vehicle(
        i,
        offset(p, (s.staticFront - 1) * s.base, s.track / 2),
      );
      near(net.contactPlane(c, e, s).patches![0].drainShare!, 1);
    }
  }
});

test("Lateral sur · las tres salidas conservan el sentido y dejan sitio a los doce modelos", () => {
  for (const [i, edge] of [-188667, -56419, 56418].entries()) {
    const start = approach(net, venues[i + 46].name)!;
    assert.equal(start.edge, edge);
    const p = net.point(edge, start.t, true);
    for (const [k, s] of cars.entries()) {
      const c = vehicle(k, offset(p, (s.staticFront - 0.5) * s.base, 0));
      assert.ok(!schoolCurb(c) && !alferezCurb(c));
      for (const b of mouthCars)
        assert.ok(hullDistance(p, s, b, cars[b.index]) > 0.5);
    }
  }
  assert.equal(mouthCars.length, 9);
  for (const a of mouthCars) {
    const c = vehicle(a.index, a);
    assert.ok(!schoolCurb(c) && !alferezCurb(c));
    for (const b of mouthCars)
      if (a !== b)
        assert.ok(hullDistance(a, cars[a.index], b, cars[b.index]) > 1);
  }
});

test("Lateral sur · el peralte se incorpora sin saturar el plano ni invadir las plazas", () => {
  for (const dir of [-1, 1])
    for (let n = 0; n <= 200; n++) {
      const p = forkLane(34 + n / 10, dir);
      const edge = net.nearest(p, 12).edge;
      assert.equal(net.way(edge)[0], 158805039);
      for (const [i, s] of cars.entries()) {
        const c = vehicle(i, offset(p, (s.staticFront - 0.5) * s.base, 0));
        const g = net.contactPlane(c, edge, s);
        assert.ok(
          Math.abs(g.grade) < 0.14 &&
            Math.abs(g.twist) < 0.011 &&
            Math.abs(g.bank) < 0.083,
        );
        assert.ok(!schoolCurb(c) && !alferezCurb(c));
        for (const a of mouthCars)
          if (Math.abs(a.z - p.z) < 7)
            assert.ok(hullDistance(p, s, a, cars[a.index]) > 0.59);
      }
    }
});

test("Lateral sur · la salida espera ocho segundos al jugador y reanuda la marcha al quedar libre", () => {
  for (const wet of [false, true])
    for (const [edge, t] of [
      [56418, 0.88],
      [56419, 0.1],
      [-56419, 0.87],
    ]) {
      const tr = new Traffic(net, 1, 37, wet);
      const a = {
        ...net.point(-188666, 0.05, true),
        edge: -188666,
        t: 0.05,
        next: -188665,
        slot: 0,
        v: 4.85,
        target: 0.81,
        indicator: 0,
        braking: false,
        wait: 0,
        done: false,
      };
      tr.agents.push(a);
      const b = net.point(edge, t, true);
      for (let i = 0; i < 240; i++) {
        tr.tick(1 / 30, i / 30, b, edge);
        assert.ok(hullDistance(a, cars[0], b, cars[6]) > 4);
      }
      near(a.v, 0);
      assert.equal(Number(a.edge), -188665);
      assert.ok(frame(a, forkSite).u < 33);
      for (let i = 240; i < 680 && a.edge !== 56419; i++)
        tr.tick(1 / 30, i / 30, forkPoint(64, 20), 0);
      assert.equal(a.edge, 56419);
      assert.ok(a.v > 1);
    }
});

test("Lateral sur · cada giro cambia de segmento una sola vez con desviaciones de once centímetros", () => {
  for (const [a, b] of [
    [-188665, 56419],
    [-56419, 188665],
    [56418, 56419],
    [-56419, -56418],
  ])
    for (const q of [-0.11, 0, 0.11]) {
      let prev = Math.abs(a),
        changes = 0;
      for (let j = -425; j <= 425; j++) {
        const u = j / 50,
          edge = u < 0 ? a : b,
          t = (u < 0 ? 1 : 0) + u / net.len(edge);
        const arc = terraceTurn(net, {
          edge,
          t,
          next: u < 0 ? b : 0,
          fromTerrace: u >= 0 && a === -188665 ? a : undefined,
        });
        const p = offset(arc ?? net.point(edge, t, true), 0, q);
        const hit = net.nearest(p, 14, false, prev);
        if (prev === hit.edge) continue;
        changes++;
        assert.equal(hit.edge, Math.abs(b));
        assert.ok(Math.abs(u) < 1.55);
        prev = hit.edge;
      }
      assert.equal(changes, 1);
    }
});
