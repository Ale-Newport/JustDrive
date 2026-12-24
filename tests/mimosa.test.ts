import { nardoPaint } from "../core/nardo.ts";
import { violetaPaint } from "../core/violeta.ts";
import { net, binary } from "./network-fixture.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { at, frame } from "../core/light-frame.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { patchGrip } from "../core/surface.ts";
import { distance, width, angle } from "../core/network.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { crossingGround } from "../apps/web/street-gait.ts";
import {
  mimosaAxis,
  mimosaPavement,
  mimosaPoint,
  mimosaRims,
  districtWalks,
  mimosaStops,
  mimosaTrim,
  mimosaPaint,
} from "../core/mimosa.ts";
import survey from "../core/mimosa.json";
import { busPaths, busBody, Bus, Service, trace } from "../core/transit.ts";
import {
  ojeda,
  ojedaPosition,
  ojedaPavement,
  ojedaWalk,
} from "../core/ojeda.ts";
import { insideBuilding } from "../core/archivero-blocks.ts";
import { venues, approach } from "../core/venues.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";
import { schoolSetback } from "../core/saramago.ts";
import plan from "../core/transit.json";
const paths = busPaths(net);
const remote = { x: 0, z: 0, yaw: 0, index: 0, v: 0 };
test("Mimosa · tres pasos, seis líneas, seis encuentros con las vías generales", () => {
  assert.deepEqual(
    survey.flights.map((row) =>
      row.map((w) => [w.stripes.length, w.bars.length]),
    ),
    [
      [
        [9, 1],
        [9, 2],
        [9, 2],
      ],
      [
        [7, 2],
        [9, 3],
        [8, 2],
      ],
      [
        [9, 2],
        [9, 3],
        [9, 2],
      ],
    ],
  );
  assert.ok(
    Math.abs(
      survey.flights[1][0].bars[1][0] - survey.flights[2][0].bars[1][0],
    ) < 0.04,
  );
  assert.equal(mimosaPaint.length, 39);
  for (const { a, b } of mimosaPaint)
    for (const p of [a, b]) assert.ok(mimosaPavement(mimosaPoint(...p)));
  const ends = mimosaRims.flatMap((r) => [
    mimosaPoint(...r[0]),
    mimosaPoint(...r.at(-1)!),
  ]);
  for (const i of [56890, 56945, 229030, 56957, 202572, 56863]) {
    const l = net.len(i),
      { start, end } = mimosaTrim(i, l)!;
    const p = net.point(i, (i === 56957 ? end : start || end) / l);
    for (const side of [-1, 1]) {
      const v = at(0, side * width(net.way(i)) * 0.5, p);
      assert.ok(
        ends.some((q) => distance(q, v) < 0.001),
        JSON.stringify({ i, v }),
      );
    }
  }
});
test("Calle Mimosa · los cuatro apoyos de cada coche detectan las marcas y los ocho rebajes", (t) => {
  let paint = 0,
    ramps = 0,
    min = 1;
  for (const [i, s] of cars.entries())
    for (let j = 0; j < 4; j++) {
      function wheel(p: { x: number; z: number; yaw: number }, edge: number) {
        const c = vehicle(
          i,
          at(
            (s.staticFront - Number(j < 2)) * s.base,
            (j % 2 ? -0.5 : 0.5) * s.track,
            p,
          ),
        );
        return net.contactPlane(c, edge, s).patches![j];
      }
      for (const { a, b } of [...mimosaPaint, ...violetaPaint, ...nardoPaint]) {
        const p = {
          ...mimosaPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
          yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
        };
        const patch = wheel(p, net.nearest(p, 15).edge);
        assert.ok(
          (patch.paintShare ?? 0) > 0.49 &&
            patchGrip(patch, true) <
              patchGrip({ material: "asphalt", height: 0 }, true),
          JSON.stringify({ i, j, a, b, patch }),
        );
        min = Math.min(min, patch.paintShare!);
        paint++;
      }
      for (const w of districtWalks)
        for (const sign of [-1, 1]) {
          let last = -1;
          for (let k = -5; k <= 5; k++) {
            const p = at(0, sign * (w.half + 0.03 * k), w.axis);
            const patch = wheel(
              { ...p, yaw: p.yaw + (sign * Math.PI) / 2 },
              net.nearest(p, 15).edge,
            );
            const share = patch.pavingShare ?? 0;
            assert.ok(share >= last && patch.rise! > 0 && patch.rise! < 0.04);
            last = share;
            ramps++;
          }
          assert.ok(last > 0.97);
        }
    }
  t.diagnostic(JSON.stringify({ paint, ramps, min }));
});
test("Calle Mimosa · los peatones apoyan los pies en los dos extremos y esperan a que se despeje el paso", () => {
  for (const w of districtWalks) {
    const observer = { ...at(-19, 0, w.axis), v: 0, index: 0 };
    const stage = new SchoolCrossings();
    const blocker = { ...w.axis, v: 0 };
    const progress = [];
    for (let j = 0; j < 1100; j++) {
      stage.tick(j / 30, observer, j < 480 ? [blocker] : [], []);
      const p = stage.walkers.find((p) => p.crossingNode === w.node);
      if (!p) continue;
      if (j < 480) assert.equal(p.progress, 0);
      const support = crossingGround(
        p,
        (x, z) => net.height(x, z),
        net.height(p.x, p.z),
      );
      assert.ok(support && Math.abs(support(0, 0) - p.elevation!) < 0.0001);
      progress.push(p.progress);
      if (p.progress === 1) break;
    }
    assert.equal(progress[0], 0);
    assert.equal(progress.at(-1), 1);
  }
});

test("Línea 35 · solo el recorrido inverso de la vía inicial de Mimosa conecta con Nardo", () => {
  const r = plan.routes[1];
  assert.equal(r.ways[0], 159437280);
  assert.deepEqual(
    paths.map((p) => p.edges.length),
    [75, 83],
  );
  assert.deepEqual(
    trace(net, r)?.slice(0, 6),
    [-56863, -56862, -56861, -56860, -56859, -56858],
  );
  assert.equal(
    trace(net, { ...r, ways: [r.ways[0], 0, ...r.ways.slice(1)] }),
    undefined,
  );
  const only = r.ways.slice(0, 1);
  // Both end points are within range of the artificial destination.
  const p = net.point(56861, 0);
  assert.equal(
    trace(net, {
      ...r,
      ways: only,
      stops: [r.stops[0], { ...r.stops[1], x: p.x, z: p.z }],
    }),
    undefined,
  );
});
test("Línea 35 · barrido de ambos voladizos con holgura en los dos giros", (t) => {
  for (const path of paths) {
    const dir = path.direction,
      g = path.ojeda!;
    for (const turn of ["Ojeda", "Mimosa"]) {
      const ring = turn === "Ojeda";
      let checks = 0,
        peak = 0;
      const from = ring ? g.start - 16 : dir ? 0 : g.exit + 45,
        to = ring ? g.exit + 18 : dir ? g.start - 35 : path.length;
      for (let s = from; s < to; s += 0.07) {
        const p = path.at(s),
          C = frame(p, mimosaAxis);
        if (!ring && (C.u > 147 || C.q < -20)) continue;
        peak = Math.max(
          peak,
          Math.abs(angle(path.at(s + 1).yaw - path.at(s - 1).yaw)) / 2,
        );
        for (const sign of [-1, 1])
          for (let i = -13; i <= 13; i++) {
            const v = at(i * 0.4, sign * (busBody.width / 2 + 0.15), p);
            if (ring && distance(v, ojeda) >= 55) continue;
            assert.ok(ring ? ojedaPavement(v) : mimosaPavement(v));
            checks++;
          }
      }
      t.diagnostic(JSON.stringify({ dir, turn, checks, radius: 1 / peak }));
      assert.ok(checks > 39000 && 1 / peak > 8.4);
    }
  }
});
test("Línea 35 · puerta frente al poste, marquesinas sin invadir edificios y espera ante ambos pasos", (t) => {
  const blocks = ["45_9", "45_10"].flatMap(
    (tile) =>
      JSON.parse(
        new TextDecoder().decode(binary("tiles/" + tile)),
      ) as number[][],
  );
  blocks.push(
    ...[285, 286].flatMap((x) =>
      [61, 62, 63].flatMap(
        (z) => net.palmas!.city.additions[x * 512 + z] ?? [],
      ),
    ),
  );
  for (const path of paths) {
    const dir = path.direction,
      stop = mimosaStops[dir],
      dock = path.stops.find((s) => s.ref === stop.ref)!;
    const p = path.at(dock.station),
      door = at(4.1, busBody.width * 0.5, p);
    const gap = (dir ? 4.636 : 4.77) - Math.abs(frame(door, mimosaAxis).q);
    const edge = dir ? -56863 : 56860,
      zebra = path.crossings.find((c) => c.edge === edge)!;
    assert.ok(
      gap > 0.33 &&
        gap < 0.38 &&
        Math.abs(frame(stop.pole, p).u - 4.1) < 0.01 &&
        dock.shelter === "yes",
    );
    for (const v of [
      stop.pole,
      ...[-4.3, -1.15].map((u) => at(u, dir ? -0.38 : 1.4, stop.pole)),
    ]) {
      assert.ok(
        !mimosaPavement(v) && !blocks.some((b) => insideBuilding(b, v.x, v.z)),
      );
    }
    for (const wet of [false, true]) {
      const bus = new Bus(path, dock.station - 28, 4);
      let opened = false,
        held = 0;
      for (let n = 0; n < 45 * 30; n++) {
        bus.tick(
          1 / 30,
          net,
          remote,
          0,
          [],
          [],
          (i) => i === edge && n < 28 * 30,
          wet,
        );
        const a = bus.actor;
        if (a.doors > 0.9) {
          assert.equal(a.platform, stop.ref);
          opened = true;
        }
        if (n < 28 * 30) {
          const node = net.controls.get(net.to(edge))![1];
          const space =
            zebra.station -
            a.travel -
            busBody.length / 2 -
            schoolSetback(node, edge);
          assert.ok(space > 0.24, JSON.stringify({ space, n, dir }));
          if (n > 23 * 30 && a.v < 0.05) held++;
        }
      }
      assert.ok(
        opened && held > 90 && bus.actor.travel > zebra.station + 12,
        JSON.stringify({
          dir,
          opened,
          held,
          s: bus.actor.travel - zebra.station,
        }),
      );
    }
    t.diagnostic(
      JSON.stringify({ ref: stop.ref, gap, offset: distance(dock, stop.pole) }),
    );
  }
});
test("Línea 35 · dos guaguas al salir y ninguna aparece dentro de Ojeda", (t) => {
  for (const v of venues.filter((v) =>
    v.name.startsWith("Domingo Rodríguez Ojeda ·"),
  )) {
    const a = approach(net, v.name)!,
      p = net.point(a.edge, a.t, true),
      service = new Service(net);
    service.populate(p, []);
    assert.equal(service.runs.length, 2);
    for (const b of service.runs)
      assert.ok(
        distance(b.actor, p) >= 14 &&
          b.actor.travel <= b.path.ojeda!.start - 32,
      );
    let min = Infinity;
    for (let i = 0; i < 90 * 30; i++) {
      service.tick(1 / 30, i / 30, remote, 0, [], () => false, true);
      const [x, y] = service.actors;
      min = Math.min(min, hullDistance(x, busBody, y, busBody));
    }
    t.diagnostic(
      JSON.stringify({
        edge: a.edge,
        min,
        exit: service.runs.map((r) => r.actor.travel - r.path.ojeda!.exit),
      }),
    );
    assert.ok(
      min > 0.3 &&
        service.runs.every((r) => r.actor.travel > r.path.ojeda!.exit + 15),
    );
  }
});
test("La 35 en Ojeda espera antes del paso si hay cola o circula un vehículo, sin bloquear el refugio, y arranca al despejarse", (t) => {
  let runs = 0,
    margin = Infinity,
    clear = Infinity,
    brake = 0;
  for (const path of paths)
    for (const edge of path.direction ? [159649, 19385] : [100016, -159650]) {
      const g = path.ojeda!,
        inbound = edge === g.inlet;
      const c = path.crossings.find((c) => c.edge === edge)!;
      const node = net.controls.get(net.to(edge))![1];
      const w = ojedaWalk(node)!;
      assert.ok(w);
      for (const hz of [30, 60])
        for (const wet of [false, true])
          for (const offset of [6, 10, 14, ...(inbound ? [0] : [])]) {
            const blocker = {
              ...(offset
                ? path.at(c.station + offset)
                : ojedaPosition(g.merge + 0.34)),
              index: 3,
              v: 0,
            };
            const bus = new Bus(path, c.station - 34, 5);
            let held = 0;
            for (let n = 0; n < 40 * hz; n++) {
              const a = bus.actor,
                v = a.v;
              const p = n < 16 * hz ? blocker : remote;
              bus.tick(
                1 / hz,
                net,
                p,
                "edge" in p ? Number(p.edge) : 0,
                [],
                [],
                () => false,
                wet,
              );
              brake = Math.max(brake, (v - a.v) * hz);
              if (n < 16 * hz) {
                clear = Math.min(
                  clear,
                  hullDistance(
                    a,
                    busBody,
                    bodyCenter(blocker, cars[3]),
                    cars[3],
                  ),
                );
                for (const side of [-1, 1]) {
                  const corner = at(
                    busBody.length / 2,
                    (side * busBody.width) / 2,
                    a,
                  );
                  margin = Math.min(
                    margin,
                    -(edge < 0 ? -1 : 1) * frame(corner, w.axis).u -
                      schoolSetback(node, edge),
                  );
                }
                if (a.v < 0.05 && a.braking) held++;
              } else if (a.travel > c.station + 14) break;
            }
            assert.ok(
              held > hz * 3 &&
                bus.actor.travel > c.station + 14 &&
                clear > 0.6 &&
                margin > 0.06,
              JSON.stringify({
                edge,
                offset,
                wet,
                hz,
                held,
                clear,
                margin,
                s: bus.actor.travel - c.station,
              }),
            );
            runs++;
          }
    }
  t.diagnostic(JSON.stringify({ runs, margin, clear, brake }));
  assert.ok(runs === 56 && brake < 4.8);
});

test("Nardo · las dos guaguas dejan pasar a la que ya está realizando el giro", (t) => {
  let min = Infinity,
    brake = 0,
    runs = 0;
  const held = [0, 0];
  for (const wet of [false, true])
    for (const forward of [false, true])
      for (const shift of [0, 5, 10, 15, 20, 30, 45, 65]) {
        const service = new Service(net);
        const zebra = paths[1].crossings.find((w) => w.edge === -56859)!;
        const a = new Bus(
          paths[0],
          paths[0].ojeda!.exit + (forward ? 5 : -35) + shift,
          4,
        );
        const b = new Bus(paths[1], zebra.station - (forward ? 100 : 56), 4);
        service.runs = forward ? [a, b] : [b, a];
        for (let i = 0; i < 60 * 30; i++) {
          const before = service.actors.map((p) => p.v);
          service.tick(1 / 30, i / 30, remote, 0, [], () => false, wet);
          min = Math.min(min, hullDistance(a.actor, busBody, b.actor, busBody));
          for (const [j, run] of service.runs.entries()) {
            brake = Math.max(brake, (before[j] - run.actor.v) * 30);
            if (
              run.actor.v < 0.05 &&
              Math.abs(run.actor.travel - run.path.nardo!.hold) < 0.1
            )
              held[run.path.direction]++;
          }
        }
        assert.ok(
          [a, b].every((r) => r.actor.travel > r.path.nardo!.clear + 23),
        );
        runs++;
      }
  t.diagnostic(JSON.stringify({ runs, min, brake, held }));
  assert.ok(min > 0.4 && brake < 4.8 && held.every((n) => n > 300));
});
