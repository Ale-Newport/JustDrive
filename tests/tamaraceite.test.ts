import { test } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { Shelter, shelterTiles } from "../core/shelter.ts";
import { offset } from "../core/parking.ts";
import { angle, clamp, distance } from "../core/network.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import {
  axis,
  barrier,
  beyond,
  border,
  hillside,
  lane,
  north,
  paintArea,
  railing,
  scale,
  shoulder,
  south,
  towers,
  verge,
  way,
} from "../core/tamaraceite.ts";
import { wallContact } from "../core/gc23-contact.ts";
import {
  bendsSite,
  BendLesson,
  bendsSuccess,
  corners,
} from "../core/bend-lesson.ts";
import { pedals } from "../core/road-driver.ts";
import { vehicleContact } from "../core/contact.ts";
import { type Patch } from "../core/surface.ts";
import { Batch } from "../apps/web/world.ts";
import { countryRoad, pylons } from "../apps/web/tamaraceite.ts";
import { filmDepth } from "../core/water.ts";

test("Diez segmentos del eje de Tamaraceite conectan en ambos sentidos con los dos tramos exteriores", () => {
  assert.equal(net.bends.byEdge.size, 10);
  for (const dir of [1, -1]) {
    const edges = Array.from(net.bends.byEdge.keys())
      .sort((a, b) => dir * (b - a))
      .map((i) => -dir * i);
    edges.unshift(-net.choices(-edges[0]).find((i) => net.way(i)[0] === way)!);
    edges.push(net.choices(edges.at(-1)!).find((i) => net.way(i)[0] === way)!);
    for (let j = 1; j < edges.length; j++) {
      const a = net.point(edges[j - 1], 1, true),
        b = net.point(edges[j], 0, true);
      assert.ok(distance(a, b) < 1e-5 && Math.abs(angle(a.yaw - b.yaw)) < 1e-6);
      for (const spec of cars) {
        const p = net.contactPlane(a, edges[j - 1], spec),
          q = net.contactPlane(b, edges[j], spec);
        assert.ok(
          Math.abs(p.grade - q.grade) < 0.003 &&
            Math.abs(p.bank - q.bank) < 0.003,
        );
      }
    }
    for (let z = north + 1; z < south - 1; z += 0.4) {
      const sec = net.bends.at(z, dir)!;
      const p = net.point(sec.edge, sec.t, true);
      const nearest = net.nearest(p, 26, false, sec.edge);
      assert.equal(net.way(nearest.edge)[0], way);
      assert.ok(!wallContact(net, vehicle(0, p), sec.edge));
      assert.ok((axis(p.z) - p.x) * dir > 1.31 * scale(p.z));
      assert.ok((p.x - border(p.z, -dir)) * dir > 1.3 * scale(p.z));
    }
  }
});

test("Peralte opuesto entre ambas curvas, bombeo en recta y dos carriles continuos bajo las ruedas", () => {
  assert.ok(corners[0].radius > 65 && corners[0].radius < 69);
  assert.ok(corners[1].radius > 71 && corners[1].radius < 75);
  for (const dir of [1, -1]) {
    const at = (z: number) =>
      net.contactPlane(lane(z, dir), net.bends.at(z, dir)!.edge, cars[0]);
    assert.ok(at(11575).bank * dir > 0.027);
    assert.ok(at(11660).bank * dir < -0.027);
    assert.ok(at(11710).bank < -0.012);
    let last = at(11460);
    for (let z = 11460; z < 11771; z += 0.25) {
      const plane = at(z);
      assert.ok(Math.abs(plane.bank) < 0.037 && Math.abs(plane.grade) < 0.068);
      assert.ok(
        Math.abs(plane.grade - last.grade) < 0.0025 &&
          Math.abs(plane.bank - last.bank) < 0.0025,
      );
      last = plane;
    }
  }
});

test("El área que abandona el asfalto coincide con integración numérica para cualquier orientación de la rueda", () => {
  for (const yaw of [0, 0.28, 0.785, 1.14, Math.PI / 2, 2.7]) {
    const a = 0.077 * Math.abs(Math.cos(yaw)),
      b = 0.11 * Math.abs(Math.sin(yaw));
    for (const d of [-0.16, -0.1, -0.04, 0, 0.026, 0.089, 0.118, 0.16]) {
      const q = beyond(d, a, b);
      let count = 0;
      for (let i = 0; i < 151; i++)
        for (let j = 0; j < 151; j++)
          if (d + ((i - 75) * 2 * a) / 151 + ((j - 75) * 2 * b) / 151 >= 0)
            count++;
      assert.ok(Math.abs(q - count / (151 * 151)) < 0.0035);
      assert.ok(Math.abs(q + beyond(-d, a, b) - 1) < 1e-8);
    }
  }
});

test("Pintura, árido suelto, película de agua y resistencia gradual por apoyo en la GC-340", () => {
  for (const dir of [1, -1]) {
    const z = dir > 0 ? 11575 : 11652;
    const side = -dir,
      x = shoulder(z, side),
      a = lane(z, dir);
    const patch = (d: number) => {
      const p: Patch = { material: "asphalt", height: 0 };
      verge({ x: x + side * d, z }, a.yaw, 0.21, p);
      return p;
    };
    assert.equal(patch(-0.23).gravelShare, undefined);
    assert.equal(patch(0).gravelShare, 0.5);
    assert.equal(patch(0.23).gravelShare, 1);
    const f = paintArea(border(z, side), z, a.yaw, 0.21);
    assert.ok(f > 0.59 && f < 0.73);
    let grip = 2,
      rumble = -1,
      v = 100,
      film = 1e5;
    for (const g of [0, 0.2, 0.4, 0.5, 0.65, 0.8, 1]) {
      const c = vehicle(0, a);
      c.v = 10;
      c.gear = 0;
      for (const t of c.tyres) t.omega = c.v / cars[0].wheel;
      const q = {
        material: g >= 0.5 ? "gravel" : "asphalt",
        height: 0,
        gravelShare: g,
      } as Patch;
      advance(
        c,
        pedals(),
        { grade: 0, bank: 0, twist: 0, patches: [q, q, q, q] },
        false,
      );
      const w = c.tyres[0];
      const water = filmDepth(2, 1, q.material, 0, 0, x, z, g);
      assert.ok(w.grip < grip && w.rumble > rumble && c.v < v && water < film);
      grip = w.grip;
      rumble = w.rumble;
      v = c.v;
      film = water;
    }
  }
});

test("La malla comparte cotas y obstáculos en el lado de la ladera y el lado del valle", () => {
  const b = new Batch(),
    p = new Batch();
  const mesh = countryRoad(b, p, net, () => true, false)!;
  pylons(p, net, () => true, false);
  assert.equal(towers.length, 5);
  assert.equal(hillside.length, 24);
  assert.ok(hillside.every((w) => w.length >= 7 && w[0] % 31 === 0));
  assert.equal(p.lamps.length, 15);
  assert.ok(p.xyz.every(Number.isFinite) && b.xyz.every(Number.isFinite));
  const lamps = mesh.geometry.getAttribute("valley");
  assert.equal(lamps.itemSize, 4);
  let dark = 100,
    lit = 0;
  for (let i = 0; i < lamps.count; i++) {
    dark = Math.min(dark, lamps.getW(i));
    lit = Math.max(lit, lamps.getW(i));
  }
  assert.ok(dark < 0.06 && lit > 0.8);
  assert.equal(mesh.geometry.getAttribute("valley").count, b.xyz.length / 3);
  for (let z = 11461; z < 11774; z += 7)
    for (const d of [-1, 1]) {
      const c = vehicle(0, {
        ...lane(z, -d),
        x: railing(z, d) - 0.6 * d * scale(z),
      });
      const hit = wallContact(net, c, net.bends.at(z, 1)!.edge);
      if (barrier(z, d)) assert.ok(hit && hit.nx * d < -0.8);
      if (z === 11608 || z === 11664) assert.equal(!!hit, d === -1);
    }
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test("No se valida el ejercicio con exceso de velocidad, marcha atrás, salto, choque ni invasión del otro carril", () => {
  for (const dir of [1, -1]) {
    for (const [delta, v, hit, reason] of [
      [0, 31, false, /30 km/],
      [0, -3, false, /retroceder/],
      [0, 10, true, /barreras/],
      [1, 0, false, /saltos/],
      [0.8, 0, false, /eje/],
      [-0.8, 0, false, /derecho/],
    ] as const) {
      const l = new BendLesson(net, dir);
      const { edge, t } = bendsSite(net, dir)!;
      const c = vehicle(0, net.point(edge, t, true));
      c.v = v / 3.6;
      for (let k = 0; k < 4; k++) {
        c.x += (dir * delta) / (delta === 1 ? 1 : 4);
        l.check(c, hit);
      }
      assert.match(l.attempt.error, reason);
      assert.equal(l.attempt.done, false);
    }
    const l = new BendLesson(net, dir);
    const z = dir > 0 ? 11472 : 11757;
    for (let j = 0; j < 1200 && !l.attempt.error; j++) {
      const c = vehicle(0, lane(z + dir * 0.1 * j, dir));
      c.v = 26 / 3.6;
      l.check(c);
    }
    assert.match(l.attempt.error, /25 km/);
  }
});

test("Encuentros con transmisión en marcha y cuatro neumáticos por turismo, en los dos sentidos", () => {
  const extended = !!process.env.BEND_SWEEP;
  const windModel = extended
    ? new Shelter(
        net,
        shelterTiles.map((k) =>
          JSON.parse(new TextDecoder().decode(binary("tiles/" + k))),
        ),
      )
    : undefined;
  for (const dir of [1, -1])
    for (const seed of extended ? [42, 165, 329] : [42])
      for (const wind of extended ? [0, 1, 2, 3, 4] : [0])
        for (const water of extended ? [0, 1, 2, 3] : [0, 3]) {
          const start = bendsSite(net, dir)!;
          const b = new BendLesson(net, dir),
            c = vehicle(0, net.point(start.edge, start.t, true)),
            u = pedals();
          let edge = start.edge,
            meeting = 0,
            nearest = Infinity,
            peak = 0;
          let j = 1;
          for (; j <= 120 * 56; j++) {
            if (b.drive(c, u, j * step)) break;
            if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
            b.move(c, water > 0, water, wind, seed);
            advance(
              c,
              u,
              net.contactPlane(c, edge, cars[0]),
              water > 0,
              false,
              false,
              windModel?.wind(wind, seed, j * step, c, edge),
              water,
            );
            const a = b.actors[0];
            if (a) {
              assert.ok(!wallContact(net, b.other, a.edge));
              assert.ok(!vehicleContact(c, a, cars[b.other.index]));
              const d = Math.abs(a.z - c.z);
              if (d < nearest) {
                nearest = d;
                meeting = c.z;
                if (d < 1)
                  assert.ok(
                    a.v > 4.5 &&
                      b.other.gear > 0 &&
                      a.chassis.rotation.length === 4,
                  );
              }
              peak = Math.max(
                peak,
                Math.abs(b.other.x - lane(b.other.z, -dir).x),
              );
            }
            b.check(c, !!wallContact(net, c, edge));
            assert.equal(b.attempt.error, "");
          }
          assert.ok(peak < 0.25 && meeting > 11594 && meeting < 11636);
          const a = b.attempt;
          assert.ok(
            a.done &&
              a.entries.length === 2 &&
              a.margin! > 0.29 &&
              a.clearance! > 1.1 &&
              a.maximum < 29,
          );
          assert.ok(a.entries.every((v) => v > 18 && v < 24));
          assert.equal(b.prompt(c), bendsSuccess);
          if (extended)
            console.log(
              JSON.stringify({
                dir,
                seed,
                wind,
                water,
                meeting,
                peak,
                time: j / 120,
                ...a,
              }),
            );
        }
});

test("Los siete arcos del acceso se unen a la misma cota, con giro común y sin saltos en la suspensión", () => {
  const a = net.bends.access;
  assert.equal(a.spans.size, 7);
  assert.ok(Math.abs(a.length - 98) < 0.1);
  let last = 0;
  for (const [edge] of a.spans) {
    const start = net.point(edge, 0, true);
    if (last) {
      const p = net.point(last, 1, true);
      assert.ok(
        distance(start, p) < 0.00001 &&
          Math.abs(angle(p.yaw - start.yaw)) < 0.00001,
      );
      assert.deepEqual(
        net.contactPlane(p, last, cars[0]),
        net.contactPlane(p, edge, cars[0]),
      );
    }
    for (let j = 0; j <= 100; j++) {
      const p = net.point(edge, j / 100, true),
        r = net.point(-edge, 1 - j / 100, true);
      assert.ok(distance(p, r) < 0.00001 && Math.cos(p.yaw - r.yaw) < -0.9999);
      const plane = net.contactPlane(p, edge, cars[0]);
      assert.ok(Math.abs(plane.grade) < 0.19 && Math.abs(plane.bank) < 0.04);
      assert.ok(!wallContact(net, vehicle(0, p), edge));
    }
    last = edge;
  }
  const p = net.point(188299, 0.5, true);
  for (const side of [-1, 1]) {
    const hit = wallContact(net, vehicle(0, offset(p, 0, 1.34 * side)), 188299);
    assert.ok(hit && hit.depth > 0.17 && hit.nx * side > 0.8);
  }
});
test("El compacto sube y baja la horquilla en seco y con 3 mm de agua sin contacto", () => {
  const a = net.bends.access;
  for (const dir of [1, -1])
    for (const water of [0, 3]) {
      let edge = dir > 0 ? 188297 : -188303;
      const c = vehicle(0, net.point(edge, dir > 0 ? 0.29 : 0.03, true)),
        s = cars[0],
        u = pedals();
      let peak = 0,
        lateral = 0,
        departure = 0,
        elapsed = 0;
      const seen = new Set<number>();
      for (let j = 0; j < 120 * 56; j++) {
        const { station, d } = a.project(c);
        departure = Math.max(departure, d);
        if (dir === 1 ? station > 97 : station < 2) {
          elapsed = j / 120;
          break;
        }
        if (j % 12 === 1) edge = net.nearest(c, 15, false, edge).edge;
        seen.add(Math.abs(edge));
        // Move the aim point towards the inside of the two opposite bends,
        // allowing for front overhang and the radius swept by the outer corner.
        const rear = offset(c, -s.staticFront * s.base, 0),
          t = station + dir * 2.7;
        const before = a.point(t - 1),
          after = a.point(t + 1);
        const yaw = Math.atan2(after.z - before.z, after.x - before.x);
        const shift =
          0.3 *
          (t < 32 ? 1 : -1) *
          clamp(
            Math.max(1.7 - Math.abs(t - 9) / 6, 2.8 - Math.abs(t - 65) / 6),
            0,
            1,
          );
        const goal = offset({ ...a.point(t), yaw }, 0, shift);
        const delta = angle(
          Math.atan2(goal.z - rear.z, goal.x - rear.x) - c.yaw,
        );
        u.steer = clamp(
          (Math.atan2(2 * s.base * Math.sin(delta), distance(goal, rear)) *
            (1 + 0.012 * c.v * c.v)) /
            s.steer,
          -1,
          1,
        );
        const target =
          station < 16 || (station > 47 && station < 81) ? 1.95 : 3.18;
        const p = net.contactPlane(c, edge, s),
          dv = target - c.v;
        u.gas = clamp(0.05 + 0.22 * dv + 1.6 * p.grade, 0, 0.68);
        u.brake = clamp(-dv * 0.22 - p.grade * 0.85, 0, 0.55);
        advance(c, u, p, water > 0, false, false, undefined, water);
        assert.ok(!wallContact(net, c, edge));
        lateral = Math.max(lateral, Math.abs(c.ay));
        peak = Math.max(peak, Math.abs(p.grade));
      }
      assert.ok(
        seen.size === 7 &&
          elapsed > 40 &&
          departure < 0.66 &&
          peak > 0.17 &&
          peak < 0.2 &&
          lateral < 1.6,
      );
      if (process.env.BEND_SWEEP)
        console.log("Acceso", dir, water, elapsed, peak, lateral, departure);
    }
});
