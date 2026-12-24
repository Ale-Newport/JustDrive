import { Bus, busBody, busPaths } from "../core/transit.ts";
import { hullDistance } from "../core/contact.ts";
import {
  profesorGive,
  profesorRims,
  profesorPoint,
  profesorPaint,
  profesorPavement,
  profesorPosition,
  profesorWalls,
  profesorKerbs,
} from "../core/profesor-road.ts";
import {
  profesorEntries,
  profesorExits,
  profesorRoute,
  chooseProfesor,
} from "../core/profesor-lanes.ts";
import {
  albahacaWalk,
  albahacaBars,
  albahacaStripes,
  albahacaBands,
} from "../core/albahaca-norte.ts";
import crossing from "../core/albahaca-norte.json";
import cells from "../core/albahaca-talud.json";
import { vehicle, cars } from "../core/vehicle.ts";
import { patchGrip } from "../core/surface.ts";
import { angle, distance } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import { sackCurb } from "../core/parking.ts";
import { approach, venues } from "../core/venues.ts";
import { applies, Traffic } from "../core/traffic.ts";
import { schoolCrossing, schoolSetback } from "../core/saramago.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/profesor-ring.json";
import { profesorRing as centre, profesorArcs } from "../core/profesor-ring.ts";

test("Glorieta de Albahaca · el mapa conserva los 19 intervalos comunes y las diferencias entre vuelos", () => {
  const [now, previous, archive] = survey.flights;
  for (const f of survey.flights) {
    assert.ok(f.rays >= 680 && f.p95 < 0.18);
    assert.ok(Math.abs(f.radius - centre.radius) < 0.025);
    assert.ok(
      Math.hypot(f.centre[0] - centre.x, f.centre[1] - centre.z) < 0.09,
    );
  }
  assert.equal(profesorArcs.length, 19);
  assert.equal(profesorArcs.filter((a) => a.year === 2021).length, 4);
  for (const [k, { lo, hi, radius }] of profesorArcs.entries()) {
    assert.ok(radius > 21.2 && radius < 21.6);
    const length = (hi - lo) * radius;
    assert.ok(length > 1.55 && length < 4.1);
    const next = profesorArcs[(k + 1) % profesorArcs.length];
    assert.ok((next.lo - hi + 2 * Math.PI) % (2 * Math.PI) > 0.09);
    const [m, n, a] = survey.matches[k];
    assert.equal(n, k);
    assert.ok(a !== null);
    for (const [start, end] of [
      previous.arcs[k],
      archive.arcs[a],
      ...(m === null ? [] : [now.arcs[m]]),
    ]) {
      assert.ok(Math.abs((start + end) / 2 - ((lo + hi) * 90) / Math.PI) < 3);
    }
  }
});

test("Glorieta de Albahaca · el grafo cierra los veinte tramos sin confundir la línea pintada con la guía", (t) => {
  const ring = new Set<number>(),
    exits: number[] = [];
  let edge = 20880,
    min = Infinity,
    max = 0;
  assert.equal(net.from(edge), net.to(-25530));
  for (let k = 0; k < 20; k++) {
    assert.ok(!ring.has(edge) && net.way(edge)[9]);
    ring.add(edge);
    for (let j = 0; j <= 32; j++) {
      const p = net.point(edge, j / 32);
      const r = Math.hypot(p.x - centre.x, p.z - centre.z);
      min = Math.min(min, r);
      max = Math.max(max, r);
    }
    const choices = net.choices(edge);
    exits.push(...choices.filter((e) => !net.way(e)[9]));
    const next = choices.filter((e) => net.way(e)[9]);
    assert.equal(next.length, 1);
    edge = next[0];
  }
  assert.equal(edge, 20880);
  assert.deepEqual(exits, [20887, -30841, 25530]);
  for (const e of [20886, 30841, -25530])
    assert.ok(net.choices(e).some((i) => ring.has(i)));
  assert.ok(min > centre.radius && max < 25.25);
  t.diagnostic(JSON.stringify({ min, max }));
});

test("Glorieta · intervalos de las cuatro orillas, tres líneas de cesión y transiciones del bordillo", () => {
  for (const f of survey.flights) {
    assert.equal(f.outer.length, 4);
    for (const [lo, hi, n, a, r, b] of f.outer) {
      assert.ok(
        n >= 5 &&
          n <= (hi - lo) / 2 + 1 &&
          a <= r &&
          r <= b &&
          r >= 25.6 &&
          r <= 25.91,
      );
    }
  }
  assert.equal(
    survey.flights[0].outer.reduce((s, k) => s + k[2], 0),
    92,
  );
  assert.deepEqual(
    profesorGive.map((a) => a.length),
    [6, 9, 4],
  );
  assert.equal(profesorGive.flat().filter((a) => a.from2021).length, 2);
  assert.ok(!profesorPavement(centre));
  for (const line of profesorRims)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        l = Math.hypot(u - x, v - z);
      assert.ok(l > 0 && l <= 1.051);
      for (const d of [-0.04, 0.04])
        assert.equal(
          profesorPavement(
            profesorPoint(
              (x + u) / 2 - (d * (v - z)) / l,
              (z + v) / 2 + (d * (u - x)) / l,
            ),
          ),
          d > 0,
        );
    }
  for (const { a, b } of profesorPaint)
    for (const p of [a, b]) assert.ok(profesorPavement(profesorPoint(...p)));
  // Raised beds have collision faces of their own. Compare membership
  // of individual kerbs without counting those additional obstacles.
  const walls = new Set(profesorWalls);
  assert.ok(profesorKerbs.some((k) => k.height < 0.072));
  for (const k of profesorKerbs) assert.equal(walls.has(k), k.height >= 0.072);
  assert.ok(profesorWalls.every((w) => w.height >= 0.072));
  for (let i = 0; i < 360; i += 15) {
    const c = vehicle(
      0,
      profesorPosition((i * Math.PI) / 180, centre.radius + 0.81),
    );
    assert.ok(sackCurb(c, 32879952));
    assert.ok(
      !sackCurb(
        vehicle(0, profesorPosition((i * Math.PI) / 180, centre.radius + 1)),
        32879952,
      ),
    );
  }
});

test("Albahaca · el paso, los taludes y el menú conservan su referencia geográfica", () => {
  assert.deepEqual(
    crossing.flights.map((f) => f.stripes.filter(Boolean).length),
    [12, 12, 10],
  );
  assert.deepEqual(
    crossing.flights.map((f) => f.bands.length),
    [4, 0, 0],
  );
  assert.equal(cells.length, 2574);
  for (const [x, z] of cells)
    assert.ok(!profesorPavement({ x: x + 46365.98, z: z + 10129.1 }));
  for (const i of [30840, -30841]) {
    assert.equal(applies(net, i)?.[1], albahacaWalk.node);
    assert.ok(
      schoolCrossing(albahacaWalk.node) &&
        schoolSetback(albahacaWalk.node, i) > 3.6,
    );
  }
  for (const i of [30838, -30840, 30839, -30839]) {
    const a = net.point(i, 1, true),
      b = net.point(net.choices(i)[0], 0, true);
    assert.ok(distance(a, b) < 0.001 && Math.abs(angle(a.yaw - b.yaw)) < 0.001);
  }
  const starts = venues.filter((v) =>
    /^Albahaca · (Glorieta|Cuatro)/.test(v.name),
  );
  assert.deepEqual(
    starts.map((v) => approach(net, v.name)?.edge),
    [30840, -30840],
  );
  for (const v of starts) {
    const { edge, t } = approach(net, v.name)!;
    for (const [i, s] of cars.entries()) {
      const c = vehicle(i, net.point(edge, t, true));
      assert.ok(
        !sackCurb(c, 44886592) &&
          net.contactPlane(c, edge, s).patches?.length === 4,
      );
    }
  }
});

test("Pintura · la huella de cada rueda toca el paso, las bandas y los tres ceda el paso", (t) => {
  const base = { material: "asphalt" as const, height: 0 };
  let checks = 0,
    least = 1;
  for (const { a, b } of [
    ...albahacaStripes,
    ...albahacaBars,
    ...albahacaBands,
    ...profesorGive.flat(),
  ]) {
    const mid = profesorPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const edge = net.nearest(mid, 14).edge;
    for (const [k, s] of cars.entries())
      for (let j = 0; j < 4; j++)
        for (const dir of [-1, 1]) {
          const yaw =
            Math.atan2(b[1] - a[1], b[0] - a[0]) + (dir * Math.PI) / 2;
          const c = vehicle(
            k,
            at(
              (s.staticFront - Number(j < 2)) * s.base,
              (j % 2 ? -0.5 : 0.5) * s.track,
              { ...mid, yaw },
            ),
          );
          const patch = net.contactPlane(c, edge, s).patches![j];
          assert.ok(
            patch.material === "paint" &&
              patchGrip(patch, true) < patchGrip(base, true) &&
              patch.height <= 0.00101,
            JSON.stringify({ a, b, j, k, patch }),
          );
          least = Math.min(least, patch.paintShare!);
          checks++;
        }
  }
  assert.ok(least > 0.92);
  assert.equal(checks, 3552);
  t.diagnostic(JSON.stringify({ checks, least }));
});

test("Nueve itinerarios · continuidad de dirección, apoyo y curvatura en cada enlace", (t) => {
  let slope = 0,
    bank = 0,
    twist = 0,
    n = 0,
    bend = 0;
  for (const entry of profesorEntries)
    for (const [k, exit] of profesorExits.entries()) {
      const route = profesorRoute(net, entry, exit);
      const copy = chooseProfesor(net, entry, () => (k + 0.5) / 3)!;
      copy.index++;
      assert.ok(route.index === 0 && copy.edges === route.edges);
      assert.ok(route.end > 50 && route.bar > 14);
      let last;
      for (const [j, e] of route.edges.entries()) {
        assert.ok(e.length > 0);
        if (j) {
          const prev = route.edges[j - 1];
          assert.ok(net.choices(prev.edge).includes(e.edge));
          assert.ok(distance(prev.position(1), e.position(0)) < 0.001);
        }
        const m = Math.ceil(e.length / 0.25);
        for (let i = 0; i < m; i++) {
          const p = e.position(i / m);
          if (last)
            bend = Math.max(
              bend,
              Math.abs(angle(p.yaw - last.yaw)) / distance(p, last),
            );
          last = p;
          for (const s of cars) {
            const plane = net.contactPlane(p, e.edge, s);
            slope = Math.max(slope, Math.abs(plane.grade));
            bank = Math.max(bank, Math.abs(plane.bank));
            twist = Math.max(twist, Math.abs(plane.twist));
            n++;
          }
        }
      }
    }
  t.diagnostic(JSON.stringify({ n, slope, bank, twist, bend }));
  assert.ok(slope < 0.105 && bank < 0.038 && twist < 0.005 && bend < 0.2);
  assert.throws(() => profesorRoute(net, 30841, 1), RangeError);
});

test("La IA frena delante del ceda con la salida ocupada y reanuda la marcha", () => {
  for (const wet of [false, true])
    for (const entry of profesorEntries) {
      const tr = new Traffic(net, 0, 85, wet);
      const lane = profesorRoute(net, entry, profesorExits[0]);
      const driver = {
        ...lane.edges[0].position(0),
        edge: entry,
        t: 0,
        next: 0,
        v: 3.3,
        slot: 5,
        target: 0.93,
        braking: false,
        wait: 0,
        indicator: 0,
        done: false,
      };
      tr.agents.push(driver);
      const block = profesorPosition(lane.merge + 0.31);
      for (let j = 0; j < 360; j++) tr.tick(1 / 30, j / 30, block);
      assert.ok(driver.braking && driver.v === 0);
      for (let j = 360; j < 480; j++)
        tr.tick(1 / 30, j / 30, profesorPosition(0, 62));
      assert.ok(driver.v > 1);
    }
});
test("Línea 35 · barrido de la carrocería y cesión ante el paso de Albahaca en ambos sentidos", (t) => {
  const observer = profesorPosition(0, 68);
  let margin = Infinity,
    gap = Infinity,
    checks = 0,
    peak = 0;
  const walls = profesorWalls.map((w) => ({
    pose: {
      x: w.x + w.tx * w.length * 0.5,
      z: w.z + w.tz * w.length * 0.5,
      yaw: Math.atan2(w.tz, w.tx),
    },
    body: { length: w.length, width: 0.002 },
  }));
  for (const path of busPaths(net)) {
    const cross = path.crossings.find(
      (c) => applies(net, c.edge)?.[1] === albahacaWalk.node,
    )!;
    const entry = path.entries.filter((e) => e.merge !== undefined);
    assert.equal(entry.length, 1);
    for (
      let d = cross.station - (path.direction ? 86 : 44);
      d < cross.station + (path.direction ? 44 : 110);
      d += 0.1
    ) {
      const p = path.at(d);
      for (const w of walls)
        if (Math.abs(p.x - w.pose.x) < 7 && Math.abs(p.z - w.pose.z) < 7) {
          const clearance = hullDistance(p, busBody, w.pose, w.body);
          gap = Math.min(gap, clearance);
          assert.ok(clearance > 0.1, JSON.stringify({ d, p, w, clearance }));
          checks++;
        }
    }
    for (const wet of [false, true]) {
      const run = new Bus(path, cross.station - 42, 6);
      let stopped = 0;
      for (let j = 0; j < 1050; j++) {
        run.tick(
          1 / 30,
          net,
          observer,
          0,
          [],
          [],
          (e) => e === cross.edge && j < 510,
          wet,
        );
        const a = run.actor;
        if (j < 510 && a.v < 0.01) {
          const u = frame(a, albahacaWalk.axis).u + 0.24;
          margin = Math.min(
            margin,
            (path.direction ? 1 : -1) * u -
              busBody.length / 2 -
              schoolSetback(albahacaWalk.node, cross.edge),
          );
          stopped++;
        }
        peak = Math.max(peak, Math.abs(a.steer));
      }
      assert.ok(stopped > 100 && run.actor.travel > cross.station + 8);
    }
  }
  t.diagnostic(JSON.stringify({ gap, checks, margin, peak }));
  assert.ok(margin > 0.15 && peak < busBody.steer);
});
