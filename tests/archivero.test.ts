import upper from "../core/archivero-alto.json";
import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/archivero.json";
import {
  archWalks,
  archWalk,
  archIn,
  archOut,
  archTrees,
  archAxis,
  highWalks,
  archCrossings,
  archPole,
  archLevel,
  archCars,
} from "../core/archivero.ts";
import { frame, at } from "../core/light-frame.ts";
import {
  profesorPoint,
  profesorPosition,
  profesorPavement,
} from "../core/profesor-road.ts";
import { Bus, busBody, busPaths } from "../core/transit.ts";
import { hullDistance, trafficModel } from "../core/contact.ts";
import { footstep } from "../core/walker-motion.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { profesorRoute } from "../core/profesor-lanes.ts";
import { Traffic, applies } from "../core/traffic.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { patchGrip } from "../core/surface.ts";
import { sackCurb } from "../core/parking.ts";
import { venues, approach } from "../core/venues.ts";
import { distance } from "../core/network.ts";
import { crossingGround } from "../apps/web/street-gait.ts";

test("Archivero · ejes, discontinuidades de contraste y trama de la mediana en tres vuelos", () => {
  assert.deepEqual(
    survey.flights.map((f) => f.fragments.length),
    [37, 0, 0],
  );
  assert.deepEqual(
    survey.flights.map(
      (f) => f.entries.flatMap((w) => w.flanks).filter(Boolean).length,
    ),
    [0, 0, 4],
  );
  for (const f of survey.flights) {
    assert.equal(f.grid.length, 2);
    for (const [phi, pitch, shift, score] of f.grid) {
      assert.ok(
        Math.abs(Math.abs(phi) - Math.PI / 4) < 0.02 &&
          Math.abs(pitch - 3.18) < 0.04 &&
          shift > 0 &&
          shift < pitch &&
          score > 2.9,
      );
    }
    for (const [i, w] of f.entries.entries()) {
      assert.equal(w.stripes.length, 10);
      assert.ok(w.bar[0] < -7 && w.bar[1] > -6.64 && w.bar[1] < -6.38);
      for (const [j, s] of w.stripes.entries()) {
        assert.ok(s && s.parts.length && s.width > 0.29 && s.width < 0.8);
        assert.ok(
          Math.abs(s.q - survey.flights[0].entries[i].stripes[j]!.q) < 0.1,
        );
      }
    }
  }
  assert.deepEqual(
    archWalks.map((w) => [w.marks.length, w.bars.length]),
    [
      [12, 1],
      [10, 1],
    ],
  );
  const features = Object.values(net.palmas!.layers).flat();
  for (const tree of archTrees) {
    assert.ok(!profesorPavement(tree));
    assert.ok(
      features.some(
        ([k, id, x, z]) =>
          k === "tree" &&
          tree.id === id &&
          x / 10 === tree.x &&
          z / 10 === tree.z,
      ),
    );
  }
});
test("Archivero · continuidad del apoyo en la subida y la bajada de 181 m desde las cuatro salidas del menú", (t) => {
  const starts = venues
    .filter((v) => v.name.startsWith("Archivero ·"))
    .map((v) => approach(net, v.name)!);
  assert.deepEqual(
    starts.map((s) => s.edge),
    [20884, 20889, 20883, 20889],
  );
  let grade = 0,
    bank = 0,
    twist = 0,
    checks = 0;
  for (const start of starts) {
    for (const [i, spec] of cars.entries()) {
      const c = vehicle(i, net.point(start.edge, start.t, true));
      assert.ok(!sackCurb(c, net.way(start.edge)[0]));
      for (const parked of archCars)
        assert.ok(hullDistance(c, spec, parked, cars[parked.index]) > 0.5);
      // The four spawn poses are checked above. Trace each road only once.
      if (start === starts[2] || start === starts[3]) continue;
      for (let j = 0; j <= 903; j++) {
        const d = j / 5;
        const edge =
          start.edge === 20889 ? 20889 : d <= net.len(20884) ? 20884 : 20883;
        const s =
          edge === 20889
            ? d
            : net.len(edge) - (edge === 20883 ? d - net.len(20884) : d);
        const p = net.point(edge, s / net.len(edge), true);
        const r = net.contactPlane(p, edge, spec);
        assert.equal(r.patches?.length, 4);
        grade = Math.max(grade, Math.abs(r.grade));
        bank = Math.max(bank, Math.abs(r.bank));
        twist = Math.max(twist, Math.abs(r.twist));
        checks++;
      }
    }
  }
  t.diagnostic(JSON.stringify({ checks, grade, bank, twist }));
  assert.ok(grade < 0.126 && bank < 0.028 && twist < 0.0016);
});
test("Archivero · agarre de los fragmentos de pintura y transición del neumático sobre los ocho rebajes", (t) => {
  let n = 0,
    ramps = 0,
    min = 1;
  for (const [k, w] of archCrossings.entries()) {
    const edge = [20884, 20888, 20882, 20889][k];
    assert.equal(applies(net, edge)?.[1], w.node);
    assert.ok(
      schoolCrossing(w.node) && schoolSetback(w.node, edge) === w.setback,
    );
    for (const [i, s] of cars.entries())
      for (let j = 0; j < 4; j++) {
        const patchAt = (x: number, z: number, yaw: number) => {
          const c = vehicle(
            i,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              (j % 2 ? -0.5 : 0.5) * s.track,
              { x, z, yaw },
            ),
          );
          return net.contactPlane(c, edge, s).patches![j];
        };
        for (const { a, b } of [...w.marks, ...w.bars]) {
          const mid = profesorPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          for (const sign of [-1, 1]) {
            const patch = patchAt(
              mid.x,
              mid.z,
              w.axis.yaw + (sign * Math.PI) / 2,
            );
            assert.ok(
              patch.material === "paint" &&
                patchGrip(patch, true) <
                  patchGrip({ material: "asphalt", height: 0 }, true),
            );
            min = Math.min(min, patch.paintShare!);
            n++;
          }
        }
        for (const sign of [-1, 1]) {
          let last = -1;
          for (let d = -0.15; d <= 0.16; d += 0.03) {
            const p = at(0, sign * (w.half + d), w.axis);
            const patch = patchAt(p.x, p.z, p.yaw + (sign * Math.PI) / 2);
            const share = patch.pavingShare ?? 0;
            assert.ok(share >= last && patch.rise! > 0 && patch.rise! < 0.04);
            last = share;
            ramps++;
          }
          assert.ok(last > 0.97);
        }
      }
  }
  assert.equal(n, 4512);
  t.diagnostic(JSON.stringify({ n, ramps, min }));
});
test("Archivero · un solo peatón espera dos veces, libera las dos calzadas en la mediana y apoya los pies en ambos sentidos", () => {
  for (const [a, b] of [archWalks, highWalks])
    for (const initial of [a, b]) {
      const sim = new SchoolCrossings();
      const observer = at(
        initial.station + (initial.station < -90 ? 46 : -46),
        initial.mid,
        archAxis,
      );
      const second = initial === a ? b : a;
      let previous,
        legs = 0,
        refuge = 0,
        wait = 0;
      for (let n = 0; n < 50 * 30; n++) {
        const block = at(0, 0, second.axis);
        sim.tick(n / 30, observer, n < 30 * 27 ? [block] : [], []);
        const person = sim.walkers.find((p) =>
          archWalk(p.crossingNode ?? p.leg?.footway),
        );
        const requested = [...sim.requested].filter((id) => archWalk(id));
        assert.ok(requested.length <= 1);
        if (!person) continue;
        if (previous) assert.ok(distance(previous, person) < 0.045);
        const { u } = frame(person, archAxis);
        assert.ok(Math.abs(u - initial.station) < 1e-6);
        assert.equal(person.elevation, archLevel(person));
        const shown = footstep(person, 3);
        assert.equal(shown.elevation, archLevel(shown));
        if (!person.walking) assert.equal(shown, person);
        else if (person.progress < 0.99) {
          assert.ok(shown.leg!.distance > person.leg!.distance);
          assert.ok(shown.leg!.distance <= person.leg!.length);
        }
        const h = (x: number, z: number) => net.height(x, z);
        const support = crossingGround(person, h, h(person.x, person.z))!;
        assert.ok(Math.abs(support(0, 0) - person.elevation!) < 1e-7);
        if (person.leg?.footway) {
          assert.equal(requested.length, 0);
          refuge++;
        } else {
          assert.equal(requested[0], person.crossingNode);
          if (person.crossingNode === second.node && n < 27 * 30) {
            assert.ok(!person.walking && !sim.reinaOccupied.has(second.node));
            wait++;
          }
          if (person.progress === 1 && ++legs === 2) break;
        }
        previous = person;
      }
      assert.ok(legs === 2 && refuge > 200 && wait > 140);
    }
});
test("Gregorio Toledo · las franjas, las dos líneas y las juntas conservan las diferencias de vuelo", () => {
  assert.deepEqual(upper.tactile, upper.nodes);
  assert.deepEqual(
    upper.flights.map((f) =>
      f.entries.map((w) => w.stripes.filter(Boolean).length),
    ),
    [
      [10, 10],
      [9, 10],
      [10, 10],
    ],
  );
  assert.deepEqual(
    upper.flights.map((f) => f.dashes.map((a) => a.length)),
    [
      [17, 19, 19],
      [21, 19, 17],
      [20, 19, 19],
    ],
  );
  for (const f of upper.flights) {
    for (const [angle, pitch, a, b] of f.grid) {
      assert.ok(Math.abs(Math.abs(angle) - Math.PI / 4) < 0.02);
      assert.ok(pitch > 9.51 && pitch < 9.72 && b - a > 2.91 && b - a < 3.19);
    }
    for (const w of f.entries)
      for (const stripe of w.stripes)
        for (const [a, b] of stripe?.parts ?? [])
          assert.ok(a > w.bar[1] && a < b);
  }
  assert.equal(archTrees.length, 36);
  assert.deepEqual(
    highWalks.map((w) => w.bars.length),
    [1, 2],
  );
  for (const [i, v] of archCars.entries()) {
    for (const p of archCars.slice(i + 1))
      assert.ok(hullDistance(p, cars[p.index], v, cars[v.index]) > 0.37);
    for (const j of [-1, 1])
      for (const k of [-1, 1])
        assert.ok(
          profesorPavement(
            at(
              (j * cars[v.index].length) / 2,
              (k * cars[v.index].width) / 2,
              v,
            ),
          ),
        );
  }
});
test("Paradas 597 y 606 · puertas junto a la acera, poste fuera del carril y barrido sin invadir las plazas", (t) => {
  let parked = Infinity,
    samples = 0;
  for (const path of busPaths(net)) {
    const stop = path.stops.find((s) => s.ref === 597 || s.ref === 606)!;
    const pole = archPole(stop, stop.ref)!;
    assert.ok(!profesorPavement(pole));
    const dock = path.at(stop.station);
    assert.ok(distance(at(4.1, 0, dock), pole) < 2.42);
    const lip = stop.ref === 597 ? -26.74 : 6.28;
    for (const u of [-3.9, 4.1]) {
      const door = at(u, busBody.width / 2, dock);
      const gap = Math.abs(frame(door, archAxis).q - lip);
      assert.ok(gap > 0.24 && gap < 0.55);
    }
    for (let s = stop.station - 48; s < stop.station + 39; s += 0.07) {
      const pose = path.at(s);
      for (const v of archCars)
        parked = Math.min(
          parked,
          hullDistance(pose, busBody, v, cars[v.index]),
        );
      for (const u of [-5.2, 0, 5.2])
        for (const side of [-1, 1]) {
          const p = at(u, side * (busBody.width / 2 + 0.24), pose);
          const { u: station, q } = frame(p, archAxis);
          if (station < -6) {
            assert.ok(
              profesorPavement(p),
              JSON.stringify({ station, q, ref: stop.ref }),
            );
            samples++;
          }
        }
    }
  }
  t.diagnostic(JSON.stringify({ parked, samples }));
  assert.ok(parked > 0.81 && samples > 9300);
});

test("Archivero · la 35 espera antes de la línea si no cabe al otro lado y al ceder despeja el paso con la esquina trasera", (t) => {
  let margin = Infinity,
    tail = Infinity,
    peak = 0;
  for (const path of busPaths(net)) {
    const w = path.direction ? archIn : archOut;
    const cross = path.crossings.find(
      (c) => c.edge === (path.direction ? 20884 : 20888),
    )!;
    for (const wet of [false, true])
      for (const offset of [7, 11, 15, ...(path.direction ? [0] : [])]) {
        const bus = new Bus(path, cross.station - 37, 5);
        const block = {
          ...(offset
            ? path.at(cross.station + offset)
            : profesorPosition(
                path.entries.find((e) => e.merge)!.merge! + 0.31,
              )),
          index: 3,
          v: 0,
        };
        let held = 0;
        for (let j = 0; j < 30 * 32; j++) {
          const a = bus.actor,
            before = a.v;
          bus.tick(
            1 / 30,
            net,
            j < 540 ? block : at(-48, -10, archAxis),
            0,
            [],
            [],
            () => false,
            wet,
          );
          peak = Math.max(peak, (before - a.v) * 30);
          if (j < 540 && a.braking && a.v < 0.02) {
            held++;
            for (const side of [-1, 1]) {
              const p = at(
                ((offset ? 1 : -1) * busBody.length) / 2,
                (side * busBody.width) / 2,
                a,
              );
              const u = w.direction * frame(p, w.axis).u;
              if (offset) margin = Math.min(margin, -w.setback - u);
              else tail = Math.min(tail, u - 3.18);
            }
          }
        }
        assert.ok(
          held > 120 && bus.actor.travel > cross.station + 14,
          JSON.stringify({
            offset,
            held,
            wet,
            bus: bus.actor.travel - cross.station,
          }),
        );
      }
  }
  t.diagnostic(JSON.stringify({ margin, tail, peak }));
  assert.ok(margin > 0.4 && tail > 0.3 && peak < 4.8);
});

test("La salida conserva la reserva del primer paso aunque el siguiente esté en la misma calzada", () => {
  const lane = profesorRoute(net, 30841, 20887);
  const s = lane.end - 31;
  lane.index = lane.starts.filter((d) => d <= s).length - 1;
  const e = lane.edges[lane.index],
    t = (s - lane.starts[lane.index]) / e.length;
  const a = {
    ...e.position(t),
    edge: e.edge,
    t,
    next: e.next,
    lane,
    slot: 0,
    v: 3.5,
    indicator: 0,
    braking: false,
    target: 0.93,
    wait: 0,
    done: false,
  };
  const tr = new Traffic(net, 0, 85, false);
  tr.agents.push(a);
  const path = busPaths(net)[0];
  const crossing = path.crossings.find((c) => c.edge === 20888)!;
  const player = { ...path.at(crossing.station + 12), v: 0, index: 3 };
  const observer = { ...at(-42, archOut.mid, archAxis), v: 0, index: 0 };
  tr.school.tick(-1.4, observer, [], []);
  let held = 0;
  for (let j = 0; j < 1100; j++) {
    const p = j < 510 ? player : observer;
    tr.school.tick(j / 30, p, tr.agents, tr.service.actors);
    tr.tick(1 / 30, j / 30, p, j < 510 ? player.edge : 0);
    const u = archOut.direction * frame(a, archOut.axis).u;
    if (j < 510) {
      assert.ok(u < 0);
      if (a.v < 0.02) held++;
    } else if (u > 10) break;
  }
  assert.ok(held > 80 && archOut.direction * frame(a, archOut.axis).u > 10);
});

test("Glorieta · la guagua comprometida con la entrada no se clava al aparecer un coche al otro lado del anillo", (t) => {
  const path = busPaths(net)[1];
  let peak = 0,
    gap = Infinity;
  for (const wet of [false, true])
    for (const hz of [30, 60]) {
      const tr = new Traffic(net, 0, 85, wet);
      const lane = profesorRoute(net, -25530, 25530);
      const a = {
        ...lane.edges[0].position(0),
        edge: -25530,
        t: 0,
        next: 0,
        lane,
        slot: 5,
        v: 3.3,
        indicator: 0,
        braking: false,
        target: 0.93,
        wait: 0,
        done: false,
      };
      const observer = { ...profesorPoint(55, 40), yaw: 0, v: 0, index: 0 };
      const start = path.entries.find((e) => e.archivero)!.station - 20.895;
      const bus = new Bus(path, start, 3.8);
      tr.agents.push(a);
      for (let n = 0; n < 75 * hz; n++) {
        if (n === 4 * hz) tr.service.runs.push(bus);
        const v = bus.actor.v;
        tr.tick(1 / hz, n / hz, observer);
        if (n >= 4 * hz) {
          peak = Math.max(peak, (v - bus.actor.v) * hz);
          gap = Math.min(
            gap,
            hullDistance(a, cars[trafficModel(a.slot)], bus.actor, busBody),
          );
        }
        if (!a.lane) break;
      }
      assert.ok(!a.lane && bus.actor.travel > start + 100);
    }
  t.diagnostic(JSON.stringify({ gap, peak }));
  assert.ok(peak <= 4.8 && gap > 0.4);
});
