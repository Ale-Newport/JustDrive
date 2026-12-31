import {
  escaleritas as circle,
  roundWays,
  radius,
  circlePaint,
} from "../core/escaleritas.ts";
import { escaleritasKerb } from "../core/gc23-contact.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  axis,
  firstZ,
  lastZ,
  edgeX,
  exposure,
  gcPaint,
  southbound,
  strip,
  rightX,
} from "../core/gc23.ts";
import { wallContact } from "../core/gc23-contact.ts";
import { overlapsLevel, resolveContact, RoadLevels } from "../core/contact.ts";
import { approach, venues } from "../core/venues.ts";
import { vehicle, advance, cars, step } from "../core/vehicle.ts";
import { surfaces } from "../core/surface.ts";
import {
  TunnelLesson,
  tunnelSite,
  sufficientGap,
  success,
} from "../core/tunnel-lesson.ts";
import { Batch, diazSamples } from "../apps/web/world.ts";
import { buildDiaz } from "../apps/web/diaz.ts";
import { StreetLighting } from "../apps/web/street-lighting.ts";
import { WetReflection } from "../apps/web/weather.ts";
import { DataTexture, Texture } from "three";
import { gallery } from "../apps/web/gc23.ts";

test("Al bajar desde Escaleritas se preparan las dos variantes reales de la luz de Díaz", () => {
  const lamps = new StreetLighting();
  const sky = new DataTexture(),
    ortho = new Texture();
  for (const q of [1, 2]) {
    const extended = q === 2;
    for (const wet of [false, true]) {
      const reflection = wet ? new WetReflection(q) : undefined;
      const road = new Batch(sky, lamps),
        posts = new Batch(sky, lamps);
      buildDiaz(road, posts, net, wet, true);
      // The ground grid follows the local deck in World.make.
      road.relief = () => [0, 0];
      road.tri([0, 0, 0], [1, 0, 0], [0, 0, 1], 0);
      const samples = diazSamples(sky, lamps, ortho, reflection, extended);
      const actual = [
        posts.mesh(undefined, undefined, false, extended),
        road.mesh(ortho, reflection, false, extended),
      ];
      for (const [i, sample] of samples.entries()) {
        const mesh = actual[i];
        assert.equal(
          sample.material.customProgramCacheKey(),
          mesh.material.customProgramCacheKey(),
        );
        assert.deepEqual(
          Object.keys(sample.geometry.attributes).sort(),
          Object.keys(mesh.geometry.attributes).sort(),
        );
        assert.equal(sample.layers.mask, i && wet ? 2 : 1);
        assert.equal(sample.geometry.getAttribute("position").count, 3);
        for (const m of [sample, mesh]) {
          m.geometry.dispose();
          m.material.dispose();
        }
      }
      reflection?.dispose();
    }
  }
  lamps.dispose();
  sky.dispose();
  ortho.dispose();
});

const idle = { gas: 0, brake: 0, clutch: 0, hand: false, steer: 0 };
test("Las dos salidas dan acceso a cuatro bocas por sentido con grafo dirigido", () => {
  assert.equal(net.gc23.byEdge.size, 12);
  assert.deepEqual(
    venues.slice(22, 24).map((v) => approach(net, v.name)?.edge),
    [56649, 208424],
  );
  for (const ids of [
    [56649, 7892, 208467, 208466, 208462],
    [208402, 208424, 208423, 84871, 208421, 208422, 22162],
  ]) {
    let prev = ids[0];
    for (const i of ids) {
      const s = net.gc23.byEdge.get(i)!;
      assert.equal(s.way, net.way(i)[0]);
      assert.equal(s.covered, net.way(i)[8] === -1);
      assert.equal(s.lanes, net.way(i)[5]);
      if (i !== prev) {
        assert.deepEqual(net.choices(prev), [i]);
        const p = net.point(prev, 1, true),
          q = net.point(i, 0, true);
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-6);
        assert.equal(net.roadHeight(p, prev), net.roadHeight(q, -i));
      }
      for (let j = 1; j < 100; j++) {
        const p = net.point(i, j / 100, true);
        assert.equal(net.nearest(p, 35, false, prev).edge, i);
        prev = i;
      }
    }
  }
});
test("La rasante es continua bajo ambas glorietas y limita la falsa rampa del terreno", () => {
  let grade = 0,
    raw = 0;
  for (const [i, s] of net.gc23.byEdge) {
    for (let j = 0; j <= 100; j++) {
      const p = net.point(i, j / 100, true);
      grade = Math.max(grade, Math.abs(net.grade(p, i)));
      const H = (u: number) =>
        net.height(p.x + Math.cos(p.yaw) * u, p.z + Math.sin(p.yaw) * u);
      if (!s.covered) raw = Math.max(raw, Math.abs((H(1.7) - H(-1.7)) / 3.4));
      assert.ok(Math.abs(net.contactPlane(p, i, cars[0]).bank) < 0.012);
      assert.equal(net.roadHeight(p, i), net.roadHeight(p, -i));
    }
  }
  assert.ok(raw > 0.5 && grade < 0.07);
  for (const z of [11320, 11670]) {
    for (const [i, s] of net.gc23.byEdge) {
      if (z < firstZ(s) || z > lastZ(s)) continue;
      const p = { x: axis(s, z), z, yaw: net.segment(i).yaw };
      assert.ok(net.height(p.x, p.z) - net.roadHeight(p, i) > 6);
      assert.ok(!overlapsLevel(net, p, i, p, 0));
      const levels = new RoadLevels();
      levels.place(net, 0, i);
      levels.place(net, 1, 0);
      assert.equal(levels.overlap(net, 0, p, 1, p), false);
      // The next car reaches the tunnel between pair comparisons.
      levels.place(net, 1, -i);
      assert.equal(levels.overlap(net, 1, p, 0, p), true);
      levels.place(net, 0, 0);
      assert.equal(levels.overlap(net, 1, p, 0, p), false);
    }
  }
});
test("El viaducto y las dos glorietas no capturan a quien circula por debajo ni al contrario", () => {
  for (const upper of [211557, 211561, 205951, 21756, 228442]) {
    for (let j = 1; j < 40; j++) {
      const p = net.point(upper, j / 40, true);
      const n = net.nearest(p, 35, false, upper);
      assert.ok(n.edge && !net.gc23.byEdge.has(n.edge));
    }
  }
  for (const [i, s] of net.gc23.byEdge) {
    const cuts = net.gc23.cuts([i], true);
    for (const j of [0.1, 0.5, 0.9]) {
      const p = net.point(i, j, true);
      const y = net.roadHeight(p, i);
      const inside = (rise: number) =>
        cuts[0].planes.every((f) => f([p.x, y + rise, p.z]) > 0);
      assert.ok(inside(2.4));
      assert.equal(inside(6.2), !s.covered);
    }
  }
});
test("El asfalto, la pintura, las barreras y la trayectoria usan la misma sección a ambos lados", () => {
  for (const [i, s] of net.gc23.byEdge) {
    for (let j = 0; j < cars.length; j++) {
      const spec = cars[j];
      for (let t = 0; t <= 20; t++) {
        const p = net.point(i, t / 20, true),
          car = vehicle(j, p);
        assert.ok(!wallContact(net, car, i));
        const { half, right, lane } = strip(s, p.z);
        assert.equal(right, southbound(s) ? -1 : 1);
        assert.ok(!gcPaint(s, p));
        assert.ok(gcPaint(s, { x: axis(s, p.z) + right * half, z: p.z }));
        assert.ok(
          Math.abs(half - Math.abs(p.x - axis(s, p.z)) - lane * 0.5) < 1e-6,
        );
        if (t !== 10) continue;
        car.x = edgeX(s, p.z, right) - right * (spec.width / 2 - 0.14);
        car.side = 2;
        const hit = wallContact(net, car, i)!;
        assert.ok(hit.nx * right < -0.97 && hit.depth > 0.08);
        assert.ok(resolveContact(car, hit, car) > 1.8);
        assert.ok(car.side < 2);
      }
    }
  }
});
test("Transición de mojado por rueda con la boca entre los dos ejes y sobre una marca", () => {
  const s = net.gc23.byEdge.get(7892)!;
  const z = firstZ(s),
    p = net.point(7892, 0, true);
  assert.equal(exposure(s, z), 1);
  assert.ok(Math.abs(exposure(s, z + 26) - 0.14) < 1e-6);
  assert.equal(exposure(s, lastZ(s) + 0.05), 1);
  const patches = net.contactPlane(p, 56649, cars[0]).patches!;
  assert.ok(patches[0].rain! < 1 && patches[1].rain! < 1);
  assert.deepEqual(
    patches.slice(2).map((p) => p.rain),
    [1, 1],
  );
  const spec = cars[0];
  const car = vehicle(0, {
    ...p,
    z: z + 50,
    x: rightX(s, z + 50) - strip(s, z + 50).lane * 0.5 + spec.track * 0.5,
  });
  const ground = net.contactPlane(car, 7892, spec);
  assert.equal(ground.patches![1].material, "paint");
  assert.equal(ground.patches![0].material, "asphalt");
  advance(car, idle, ground, true);
  assert.ok(
    car.tyres[1].grip < car.tyres[0].grip &&
      car.tyres[1].grip > surfaces.paint.wet,
  );
  advance(car, idle, ground, false);
  assert.equal(car.tyres[1].grip, surfaces.paint.dry);
});
test("Los dos niveles de detalle cubren el corredor sin triángulos duplicados entre sectores", () => {
  for (const detail of [false, true]) {
    const all = gallery(
      new Batch(),
      net,
      net.gc23.byEdge.keys(),
      () => true,
      detail,
    )!;
    const count = all.geometry.getAttribute("position").count;
    assert.ok(count > 100000 && count % 3 === 0);
    assert.equal(all.geometry.getAttribute("motorway").count, count);
    assert.ok(
      all.geometry.getAttribute("motorway").array.every(Number.isFinite),
    );
    let total = 0;
    for (const x of [46240, 46400])
      for (let z = 10880; z <= 11680; z += 160) {
        const mesh = gallery(
          new Batch(),
          net,
          net.near(x + 80, z + 80, 110),
          (a, b) => a >= x && a < x + 160 && b >= z && b < z + 160,
          detail,
        );
        if (mesh) total += mesh.geometry.getAttribute("position").count;
      }
    assert.equal(total, count);
  }
});
test("El demostrador completa el paso con luces de cruce y espacio al reducir el otro coche", () => {
  const start = tunnelSite(net)!;
  for (const wet of [false, true]) {
    const lesson = new TunnelLesson(net),
      c = vehicle(0, net.point(start.edge, start.t, true)),
      u = { ...idle };
    let edge = start.edge,
      slow = false;
    for (let j = 1; j <= 120 * 34 && !lesson.attempt.done; j++) {
      const t = j * step;
      lesson.drive(c, u, t);
      if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
      lesson.move();
      slow ||= lesson.actors[0].braking;
      advance(c, u, net.contactPlane(c, edge, cars[0]), wet);
      lesson.check(c, t > 0.68, !!wallContact(net, c, edge));
      assert.equal(lesson.attempt.error, "");
    }
    assert.ok(slow && lesson.attempt.done);
    assert.ok(Math.abs(lesson.attempt.lit - 143.6) < 0.01);
    assert.ok(lesson.attempt.seconds! > 5 && lesson.attempt.minimum! > 45);
    assert.equal(lesson.prompt(c, "L"), success);
  }
});
test("La luz se exige desde el primer extremo de la carrocería hasta el último y se comprueba la distancia", () => {
  assert.ok(sufficientGap(40, 10) && sufficientGap(100, 30));
  assert.ok(!sufficientGap(39.99, 10));
  for (const mode of [
    "late",
    "off",
    "tail",
    "contact",
    "gap",
    "lane",
    "speed",
  ]) {
    const l = new TunnelLesson(net);
    const c = vehicle(0, net.point(56649, 0.97, true));
    l.actors[0].z = 11490;
    l.check(c, mode !== "late");
    Object.assign(c, net.point(7892, 0.05, true));
    if (mode === "gap") {
      c.v = 10;
      l.actors[0].z = c.z + 30;
    }
    if (mode === "speed") c.v = 19;
    if (mode === "lane") c.x += 1.2;
    if (mode === "tail") Object.assign(c, net.point(208467, 0.004, true));
    l.check(c, mode !== "off" && mode !== "tail", mode === "contact");
    assert.ok(l.attempt.error && !l.attempt.done, mode);
    assert.match(
      l.attempt.error,
      mode === "gap"
        ? /4 s/
        : mode === "lane"
          ? /carril/
          : mode === "speed"
            ? /65 km/
            : mode === "contact"
              ? /barreras/
              : /luces/,
    );
  }
});
test("Escaleritas conserva el anillo superior, sus 30 discontinuas y el contacto limitado a la isleta", () => {
  assert.equal(approach(net, venues[24].name)?.edge, 60342);
  const { x, z, divider, outer, phase, count } = circle;
  const ids = new Set<number>();
  for (const i of net.near(x, z, 54)) {
    const id = net.way(i)[0];
    if (!roundWays.has(id)) continue;
    ids.add(id);
    for (let j = 0; j <= 10; j++) {
      const p = net.point(i, j / 10, true);
      assert.ok(Math.abs(radius(p) - (divider + outer) * 0.5) < 1e-5);
      assert.ok(!escaleritasKerb(vehicle(0, p), id));
      assert.ok(net.roadHeight(p, i) > 158);
      assert.ok(!net.gc23.byEdge.has(net.nearest(p, 35, false, i).edge));
    }
  }
  assert.deepEqual(ids, roundWays);
  for (let i = 0; i < 2 * count; i++) {
    const a = phase + (i * Math.PI) / count;
    assert.equal(
      circlePaint({
        x: x + divider * Math.cos(a),
        z: z + divider * Math.sin(a),
      }),
      i % 2 === 0,
    );
  }
  const car = vehicle(0, { x: x + circle.kerb + 0.7, z, yaw: -Math.PI / 2 });
  assert.ok(escaleritasKerb(car, 33549899)!.nx > 0.99);
  assert.equal(escaleritasKerb(car, 26242982), undefined);
});
