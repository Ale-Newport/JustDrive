import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  alferez,
  alferezMarks,
  alferezWalk,
  alferezPavement,
  alferezClip,
  alferezPaint,
  acrossAlferez,
  southAxis,
  northAxis,
  westAxis,
} from "../core/alferez.ts";
import { JunctionLesson, junctionSite } from "../core/junction-lesson.ts";
import { at, frame } from "../core/light-frame.ts";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import { offset, alferezCurb } from "../core/parking.ts";
import { distance } from "../core/network.ts";
import { busPaths, busBody } from "../core/transit.ts";
import { vehicleContact, hullContact } from "../core/contact.ts";
import { alferezParking } from "../apps/web/alferez.ts";

test("Cuatro pasos de La Feria y Alférez conservan las barras, huecos y tres nodos del grafo", () => {
  assert.deepEqual(
    alferez.stripes.map((s) => s.count),
    [21, 10, 7, 7],
  );
  let k = 0;
  for (const s of alferez.stripes) {
    const edge = net.nearest(s, 6).edge;
    if (s.node) {
      assert.ok(
        [...net.controls.values()].some(
          (row) => row[1] === s.node && row[2] === "crossing",
        ),
      );
      const mid = acrossAlferez(s.node, s, 0.5)!;
      assert.ok(distance(mid, s) < 0.01);
    }
    for (let j = 0; j < s.count; j++) {
      const m = alferezMarks[k++];
      const x = alferez.x + (m.a[0] + m.b[0]) / 2,
        z = alferez.z + (m.a[1] + m.b[1]) / 2;
      const p = { x, z, yaw: s.yaw };
      assert.ok(alferezPavement(alferez.ways[0], p));
      assert.ok(alferezPaint(p));
      assert.ok(!alferezPaint(offset(p, 0, 0.49)));
      const tyre = net.contactPlane(p, edge, {
        staticFront: 0.5,
        base: 0,
        track: 0,
      });
      assert.equal(tyre.patches![0].material, "paint");
    }
  }
  assert.equal(k, 45);
  for (const ps of alferezWalk)
    for (const p of ps) assert.ok(Number.isFinite(p.nx + p.nz));
  for (const [i, d] of [
    [56419, 6.38],
    [56423, 135],
    [56679, 6],
    [20012, 6],
  ]) {
    const check = (l: number) =>
      alferezClip(net.way(i)[0], net.point(i, l / net.len(i)));
    assert.notEqual(check(d - 1), check(d + 1));
  }
});
test("Los voladizos de la 35 quedan sobre asfalto y fuera de las plazas simuladas", () => {
  for (const path of busPaths(net)) {
    let hits = 0;
    for (let d = 0; d < path.length; d += 0.3) {
      const p = path.at(d);
      if (p.x < 45948 || p.x > 46140 || distance(p, alferez) > 126) continue;
      for (const x of [-busBody.length / 2, 0, busBody.length / 2])
        for (const q of [-1.24, 1.24]) {
          assert.ok(
            alferezPavement(alferez.ways[0], offset(p, x, q)),
            String(p.edge),
          );
          hits++;
        }
    }
    assert.ok(hits > 3500);
  }
  const row = alferezParking(net);
  assert.ok(row.length >= 18);
  for (const [i, p] of row.entries()) {
    const spec = cars[p.index];
    assert.ok(Math.abs(frame(p, southAxis).q) > 3.15 + spec.width / 2);
    assert.ok(alferezPavement(alferez.ways[2], p));
    for (const b of row.slice(i + 1))
      assert.equal(hullContact(p, spec, b, cars[b.index]), undefined);
  }
});
test("Cada vía acaba en un bordillo con flanco y rebaje para el paso", () => {
  for (const s of alferez.stripes.slice(1))
    for (const sign of [-1, 1]) {
      const ps = alferezWalk
        .flat()
        .filter((p) => Math.sign(frame(p, s).q) === sign && distance(p, s) < 8);
      const point = (u: number) =>
        ps.reduce((a, b) =>
          Math.abs(frame(a, s).u - u) < Math.abs(frame(b, s).u - u) ? a : b,
        );
      const low = point(0),
        high = point(3.83);
      assert.ok(low.h < 0.06 && high.h > 0.09);
      const make = (p: typeof low) => {
        const c = vehicle(0, { x: p.x, z: p.z, yaw: Math.atan2(p.nz, p.nx) });
        const s = cars[0];
        return Object.assign(
          c,
          offset(c, -(1 - s.staticFront) * s.base - 0.075, s.track * 0.5),
        );
      };
      assert.equal(alferezCurb(make(low)), undefined);
      assert.ok(alferezCurb(make(high)));
    }
});
test("Alférez en seco y mojado, parada completa, peatón, guagua, indicación y salida en el carril", () => {
  const start = junctionSite(net)!;
  assert.equal(start.edge, 56418);
  for (const mode of [
    "dry",
    "wet",
    "rush",
    "walker",
    "signal",
    "contact",
    "leaveOn",
  ]) {
    const c = vehicle(0, net.point(start.edge, start.t, true)),
      u = { gas: 0, brake: 0, hand: false, clutch: 0, steer: 0 },
      l = new JunctionLesson(net);
    let edge = start.edge;
    for (let n = 1; n < 38 / step && !l.attempt.done && !l.attempt.error; n++) {
      let turn = l.drive(c, u, n * step);
      if (
        mode === "rush" ||
        (mode === "walker" && l.attempt.margin !== undefined)
      ) {
        u.gas = 1;
        u.brake = 0;
      }
      if (n % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
      l.move(c);
      advance(c, u, net.contactPlane(c, edge, cars[0]), mode === "wet");
      const hit =
        alferezCurb(c) ||
        vehicleContact(c, l.lead.actor, busBody) ||
        vehicleContact(c, l.person, { length: 0.39, width: 0.46 });
      if (mode === "signal") turn = 0;
      if (mode === "leaveOn") turn = 1;
      l.check(c, turn, !!hit || mode === "contact");
    }
    if (mode === "rush") assert.match(l.attempt.error, /sin completar/);
    else if (mode === "walker") assert.match(l.attempt.error, /ocupado/);
    else if (mode === "signal") assert.match(l.attempt.error, /Faltó indicar/);
    else if (mode === "contact") assert.match(l.attempt.error, /Contacto/);
    else if (mode === "leaveOn") assert.equal(l.attempt.done, false);
    else {
      assert.ok(l.attempt.done, l.attempt.error);
      assert.ok(l.clear);
      assert.ok(l.attempt.margin! > 1 && l.attempt.margin! < 2.1);
      assert.ok(l.attempt.waiting > 9 && l.attempt.entrySpeed! < 11);
      assert.ok(
        frame(l.lead.actor, westAxis).u > 50 && frame(c, northAxis).u > 6,
      );
    }
  }
});
import { alferezLane, alferezArm } from "../core/alferez-lanes.ts";
import { upperFloors, podium } from "../apps/web/ballena.ts";
import towers from "../core/alferez-buildings.json";
import { Batch } from "../apps/web/world.ts";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

test("Doce giros enlazan los carriles de Alférez y La Feria sin cortar ninguna esquina", () => {
  const arms = new Set();
  for (const entry of [56420, 56680, -56421, -20004]) {
    for (const exit of net.choices(entry)) {
      const l = alferezLane(net, entry, exit)!;
      arms.add(alferezArm(net, entry) + "/" + alferezArm(net, -exit));
      let prev = net.point(entry, 0, true);
      for (const s of l.edges) {
        assert.ok(s.length > 3);
        assert.ok(distance(prev, s.position(0)) < 0.001);
        for (let d = 0; d < s.length; d += 0.22) {
          const p = s.position(d / s.length);
          if (distance(p, alferez) > 23) continue;
          for (const x of [-2.4, -1.2, 0, 1.2, 2.4])
            for (const q of [-1, 1])
              assert.ok(
                alferezPavement(alferez.ways[0], offset(p, x, q)),
                [entry, exit, x, q, d].join(" "),
              );
        }
        prev = s.position(1);
      }
      assert.ok(
        distance(prev, net.point(l.edges.at(-1)!.edge, 1, true)) < 0.001,
      );
    }
  }
  assert.equal(arms.size, 12);
});
test("Las partes altas de La Ballena se apoyan en cuatro plantas bajas de la tesela publicada", () => {
  const tile: number[][] = JSON.parse(
    gunzipSync(readFileSync("public/world/tiles/46_10.bin")).toString(),
  );
  const bases = tile.map(podium).filter((n): n is number => !!n);
  assert.equal(bases.length, 4);
  assert.equal(towers.length, 26);
  assert.deepEqual(new Set(bases), new Set(towers.map((t) => t.base)));
  for (const detail of [false, true]) {
    const b = new Batch();
    for (const id of bases) upperFloors(b, id, 177, detail);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.ok(b.xyz.length > 3000);
    assert.ok(b.xyz.some((v, i) => i % 3 === 1 && v > 201));
  }
});
