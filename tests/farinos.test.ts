import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { distance, angle } from "../core/network.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  farinos,
  farinosPaint,
  farinosPavement,
  farinosRing,
  farinosMarks,
  farinosSegments,
  farinosZebras,
  signalMount,
} from "../core/farinos.ts";
import { farinosLinks } from "../core/farinos-lanes.ts";
import { approach, venues } from "../core/venues.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { farinosCurb } from "../core/parking.ts";
import { signalPhase, pedestrianPhase, walker } from "../core/traffic.ts";
import { mallBars } from "../core/mall.ts";
import { buildFarinos } from "../apps/web/farinos.ts";
import { Batch } from "../apps/web/world.ts";

test("Dos accesos de Hoya de la Gallina, sin invadir el bordillo al salir en ningún modelo", () => {
  for (const [index, edge] of [
    [18, 234400],
    [19, -213487],
  ]) {
    const start = approach(net, venues[index].name)!;
    assert.equal(start.edge, edge);
    const p = net.point(edge, start.t, true);
    assert.ok(distance(p, farinos) > 60);
    for (const k of cars.keys())
      assert.equal(farinosCurb(vehicle(k, p)), undefined);
  }
});
test("Las ocho vías del anillo mantienen el radio de la pintura y una tangente continua durante la vuelta", () => {
  const [x, z, r] = farinos.lane;
  const ring = [...net.near(farinos.x, farinos.z, 74)].filter((i) =>
    farinosRing.has(net.way(i)[0]),
  );
  assert.equal(ring.length, 23);
  assert.equal(new Set(ring.map((i) => net.way(i)[0])).size, 8);
  let sweep = 0;
  for (const i of ring) {
    const next = net.choices(i).find((j) => ring.includes(j))!;
    const end = net.point(i, 1, true),
      start = net.point(next, 0, true);
    assert.ok(distance(end, start) < 0.00001);
    assert.ok(Math.abs(angle(end.yaw - start.yaw)) < 0.00001);
    sweep += angle(net.point(i, 0, true).yaw - end.yaw);
    for (let j = 0; j <= 10; j++) {
      const p = net.point(i, j / 10, true);
      assert.ok(Math.abs(distance(p, { x, z }) - r - 2.03) < 0.00001);
      assert.ok(farinosPavement(p));
      for (const k of cars.keys())
        assert.equal(farinosCurb(vehicle(k, p)), undefined);
    }
  }
  assert.ok(Math.abs(sweep - 2 * Math.PI) < 1e-7);
});
test("Los ocho enlaces se unen al carril exterior sin saltos ni contactos en las 12 configuraciones", () => {
  const links = farinosLinks(net);
  assert.equal(links.size, 19);
  assert.equal(new Set([...links.keys()].map((i) => net.way(i)[0])).size, 8);
  for (const [i, l] of links) {
    const next = net
      .choices(i)
      .find((j) => !links.has(j) || net.way(i)[0] === net.way(j)[0])!;
    const start = links.get(next)?.position(0) ?? net.point(next, 0, true);
    assert.ok(distance(start, l.position(1)) < 0.005, "extremo " + i);
    assert.ok(
      Math.abs(angle(start.yaw - l.position(1).yaw)) < 0.033,
      "tangente " + i,
    );
    for (let j = 0; j <= 24; j++) {
      const p = l.position(j / 24);
      for (const k of cars.keys())
        assert.equal(farinosCurb(vehicle(k, p)), undefined, "bordillo " + i);
      if (j)
        assert.ok(
          Math.abs(distance(p, l.position((j - 1) / 24)) - l.length / 24) <
            0.005,
        );
    }
  }
});
test("Choque de neumático con el anillo y con los cuatro retornos en la superficie renderizada", () => {
  const b = new Batch(),
    props = new Batch();
  buildFarinos(b, props, net, 0x47494c, true);
  assert.ok(
    b.xyz.every(Number.isFinite) &&
      props.xyz.every(Number.isFinite) &&
      props.lamps.length >= 5,
  );
  assert.equal(farinosPavement(farinos), false);
  for (const seg of farinosSegments.filter((_, i) => !(i % 21))) {
    const yaw = Math.atan2(seg.tz, seg.tx),
      p = { ...seg, yaw };
    const front = (1 - cars[0].staticFront) * cars[0].base;
    const c = vehicle(
      0,
      at(-front + seg.length / 2, cars[0].track * 0.5 + 0.03, p),
    );
    const h = farinosCurb(c);
    assert.ok(h && h.depth > 0 && h.nx * seg.nx + h.nz * seg.nz > 0.78);
  }
});
test("Huecos entre franjas y contacto de rueda en las 27 bandas de los dos pasos transversales", () => {
  assert.equal(farinosZebras.size, 3);
  assert.equal(farinosMarks.length, 168);
  for (const [k, c] of farinos.crossings.entries()) {
    const edge = [19715, 24456][k];
    for (let i = 0; i < c.count; i++) {
      const q = i - (c.count - 1) / 2;
      assert.equal(farinosPaint(at(0, q, c)), true);
      assert.equal(farinosPaint(at(0, q + 0.49, c)), false);
      const spec = cars[0];
      const p = at(-(1 - spec.staticFront) * spec.base, q + spec.track / 2, c);
      assert.equal(
        net.contactPlane(p, edge, spec).patches?.[0].material,
        "paint",
      );
    }
  }
});
test("Los peatones cruzan Hoya de la Gallina con las calzadas en rojo y postes fuera del recorrido de los coches", () => {
  for (const [k, edges] of [
    [19715, 234400],
    [24456, -213487],
  ].entries()) {
    const c = farinos.crossings[k];
    for (const i of edges) {
      const mount = signalMount(
        net.controls.get(net.to(i))![1],
        i,
        net.node(net.to(i)),
      )!;
      assert.ok(Math.abs(frame(mount, c).q) > c.count / 2);
    }
    let n = 0;
    for (let j = 0; j < 580; j++) {
      const t = j / 10;
      const person = walker(net, edges[0], t);
      assert.deepEqual(person, walker(net, edges[1], t));
      if (!person) continue;
      n++;
      assert.ok(Math.abs(frame(person, c).u) < 0.001);
      for (const edge of edges) {
        assert.equal(signalPhase(net, edge, t), "red");
        assert.equal(pedestrianPhase(net, edge, t), "green");
      }
    }
    assert.ok(n > 90);
  }
});

test("Dos medianas con entrada rebajada, superficie común y contacto orientado hacia el carril", async () => {
  const { refuges, refugeSegments } = await import("../core/farinos.ts");
  for (const path of refuges) {
    assert.ok(path.filter((p) => p.height === 0.023).length > 18);
    const cx = path.reduce((s, p) => s + p.x, 0) / path.length;
    const cz = path.reduce((s, p) => s + p.z, 0) / path.length;
    for (const [j, p] of path.entries()) {
      const n = path[(j + 1) % path.length];
      const seg = refugeSegments.find((s) => s.x === n.x && s.z === n.z);
      if ((n.height + p.height) / 2 <= 0.072) {
        assert.equal(seg, undefined);
        continue;
      }
      assert.ok(seg);
      assert.ok(seg.nx * (p.x - cx) + seg.nz * (p.z - cz) > 0);
      assert.ok(seg.length <= 0.601);
      const heading = { ...seg, yaw: Math.atan2(seg.tz, seg.tx) };
      const spec = cars[0];
      const c = vehicle(
        0,
        at(
          seg.length / 2 - spec.base * (1 - spec.staticFront),
          spec.track / 2 + 0.03,
          heading,
        ),
      );
      assert.ok(farinosCurb(c));
    }
  }
});
test("La mediana separa las dos decisiones y el paso sur cabe en verde peatonal", async () => {
  const { Traffic } = await import("../core/traffic.ts");
  const { boulevards } = await import("../core/mall.ts");
  const t = new Traffic(net, 1, 1);
  const observer = { ...farinos, yaw: 0, v: 0 };
  const halves = boulevards.map(
    (r, j) => r.crossings[j === 0 || j === 3 ? 1 : 0],
  );
  const seen = new Set<number>();
  let crossed = 0,
    waiting = 0;
  for (let j = 0; j < 90 * 30; j++) {
    const time = j / 30;
    t.tick(1 / 30, time, observer);
    for (const w of t.commercial.walkers) {
      if (!w.walking) waiting++;
      if (w.progress === 1) crossed++;
      for (const [i, p] of halves.entries()) {
        const { u, q } = frame(w, p);
        if (Math.abs(q) > 4.98 || Math.abs(u) > 1) continue;
        assert.ok(w.walking && Math.abs(u) < 0.01);
        seen.add(i);
        if (i >= 2) {
          const edge = i === 2 ? 230984 : 79976;
          assert.equal(signalPhase(net, edge, time), "red");
          assert.equal(pedestrianPhase(net, edge, time), "green");
        }
      }
    }
  }
  assert.equal(seen.size, 4);
  assert.ok(waiting > 300 && crossed >= 9);
});
test("Una persona deja pasar al coche comprometido y vuelve a comprobar al llegar a la mediana", async () => {
  const { AvenueCrossings } = await import("../core/avenue-crossings.ts");
  const { boulevards } = await import("../core/mall.ts");
  const north = new AvenueCrossings("mall"),
    observer = { ...farinos, yaw: 0 };
  const first = boulevards[0].crossings[1],
    last = boulevards[1].crossings[0];
  for (let j = 0; j < 900; j++) {
    const time = j / 30;
    const car =
      time < 4
        ? { ...at(6, 1, first), yaw: first.yaw + Math.PI, v: 5 }
        : at(0, 0, last);
    north.tick(time, observer, [car], []);
    if (time < 4) assert.ok(!north.walkers[0].walking);
  }
  assert.ok(north.requested.has(last.node) && !north.walkers[0].walking);
  north.tick(30, observer, [], []);
  assert.ok(north.walkers[0].walking);
});

test("Fariñós · las franjas, las líneas de detención y los trazos del anillo descansan sobre el asfalto triangulado", () => {
  const road = new Batch();
  buildFarinos(new Batch(), new Batch(), net, 0x444444, true, road);
  const pts = road.xyz;
  const inside = (x: number, z: number) => {
    for (let i = 0; i < pts.length; i += 9) {
      const side = (a: number, b: number) =>
        (pts[i + b] - pts[i + a]) * (z - pts[i + a + 2]) -
        (pts[i + b + 2] - pts[i + a + 2]) * (x - pts[i + a]);
      const u = side(0, 3),
        v = side(3, 6),
        w = side(6, 0);
      if (Math.abs(u + v + w) < 1e-8) continue;
      if (Math.max(u, v, w) < 1e-7 || Math.min(u, v, w) > -1e-7) return true;
    }
    return false;
  };
  let samples = 0;
  for (const [i, m] of farinosMarks.entries()) {
    if (mallBars.includes(m)) continue; // Tested across the shared mesh in park-front.mjs.
    const {
      a: [x, z],
      b: [X, Z],
      width,
    } = m;
    for (const t of [0.01, 0.5, 0.99])
      for (const q of [-0.47, 0, 0.47]) {
        const a = X - x,
          b = Z - z,
          d = (q * width) / Math.hypot(a, b);
        assert.ok(
          inside(x + a * t - d * b, z + b * t + d * a),
          JSON.stringify({ i, t, q }),
        );
        samples++;
      }
  }
  assert.equal(samples, 1494);
});
