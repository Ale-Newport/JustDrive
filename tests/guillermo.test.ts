import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import access from "../core/guillermo-access.json";
import { patchGrip } from "../core/surface.ts";
import survey from "../core/guillermo.json";
import {
  paseoMarks,
  paseo,
  guillermoWalk,
  guillermoSetback,
} from "../core/guillermo.ts";
import { pilarContact, pilarPoint } from "../core/pilar.ts";
import { type Patch } from "../core/surface.ts";
import { at, frame } from "../core/light-frame.ts";
import { applies, Traffic } from "../core/traffic.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel } from "../core/contact.ts";

test("Guillermo · los dos sentidos usan las siete franjas y las líneas de detención de máxima actualidad", () => {
  assert.deepEqual(
    survey.images.map((row) => row.zebra.bands.length),
    [7, 7, 6],
  );
  for (const edge of [76364, -76365]) {
    assert.equal(applies(net, edge)?.[1], guillermoWalk.node);
    assert.equal(net.to(edge), 76579);
    const p = net.node(net.to(edge));
    assert.ok(Math.hypot(p.x - 46472.1, p.z - 10199.8) < 0.001);
  }
  assert.equal(paseoMarks.length, 22);
  const contact = (u: number, q: number) => {
    const p = pilarPoint(...paseo(u, q));
    const patch: Patch = { height: 0, material: "asphalt" };
    pilarContact(p, guillermoWalk.axis.yaw, patch);
    return patch;
  };
  for (const [
    j,
    [lo, hi, q, width],
  ] of survey.images[0].zebra.bands.entries()) {
    assert.ok(hi - lo > 3.9 && hi - lo < 4.2 && width > 0.44 && width < 0.56);
    assert.equal(contact((lo + hi) / 2, q).material, "paint");
    if (j < 6) assert.equal(contact(0, q + 0.5).material, "asphalt");
  }
  for (const s of [-1, 1]) {
    const d = -s * guillermoSetback(s);
    assert.equal(contact(d, s * 1.8).material, "paint");
    assert.equal(contact(d, -s * 1.8).material, "asphalt");
  }
});

test("Guillermo · pintura y adherencia en el acceso al aparcamiento", () => {
  const { slope, offset, gaps } = access.flights[0];
  assert.deepEqual(
    access.flights.map((f) => f.gaps.length),
    [8, 0, 0],
  );
  const paint = (u: number) => {
    const patch: Patch = { height: 0, material: "asphalt" };
    pilarContact(
      pilarPoint(...paseo(u, offset + slope * u)),
      guillermoWalk.axis.yaw,
      patch,
    );
    return patch.paintShare ?? 0;
  };
  for (const [a, b] of [...gaps, access.fourth]) {
    assert.equal(paint((a + b) / 2), 0);
    assert.ok(paint(a - 0.27) > 0.65 && paint(b + 0.27) > 0.65);
  }
  assert.equal(applies(net, 224648)?.[1], 12047756776);
  const [a, b, q] = access.entry;
  const centre = {
    ...pilarPoint(...paseo((a + b) / 2, q)),
    yaw: guillermoWalk.axis.yaw - Math.PI / 2,
  };
  for (const spec of cars) {
    const atBar = at(-(1 - spec.staticFront) * spec.base, 0, centre);
    const wheels = net.contactPlane(atBar, 224648, spec).patches!;
    for (const p of wheels.slice(0, 2)) {
      assert.ok(p.paintShare! > 0.8);
      assert.ok(patchGrip(p, true) < patchGrip(wheels[2], true));
    }
    assert.ok(!wheels[2].paintShare && !wheels[3].paintShare);
  }
});
test("Guillermo · el empalme entre el carril, la salida y el arcén no crea un escalón en la barra", () => {
  const [a, b, q] = access.entry;
  for (const side of [-0.18, 0, 0.18]) {
    let last: number | undefined;
    for (let u = a; u < b; u += 0.025) {
      const p = pilarPoint(...paseo(u, q + side));
      const height = net.height(p.x, p.z);
      for (const edge of [76366, 224648, 224649])
        assert.ok(Math.abs(net.roadHeight(p, edge) - height) < 0.00001);
      if (last !== undefined) assert.ok(Math.abs(last - height) < 0.002);
      last = height;
    }
  }
});

test("Guillermo · los coches ceden a ambos lados de los rebajes y reanudan la marcha", () => {
  const { node, axis } = guillermoWalk;
  const watch = { ...at(8, -16, axis), index: 10, v: 0 };
  for (const wet of [false, true]) {
    const tr = new Traffic(net, 1, 527, wet);
    tr.school.tick(-4, watch, [], []);
    function agent(edge: number, t: number, next: number, slot: number) {
      return {
        ...net.point(edge, t, true),
        edge,
        t,
        next,
        v: 7,
        slot,
        target: 0.91,
        indicator: 0,
        braking: false,
        wait: 0,
        done: false,
      };
    }
    const a = agent(76364, 0.58, 76365, 0),
      b = agent(-76366, 0.05, -76365, 1);
    tr.agents.push(a, b);
    let waiting = 0;
    for (let n = 0; n < 18 * 30; n++) {
      tr.tick(1 / 30, n / 30, watch, 0);
      const w = tr.school.walkers.find((p) => p.crossingNode === node);
      if (!w?.walking) continue;
      assert.ok(tr.school.reinaOccupied.has(node));
      for (const [j, v] of [a, b].entries()) {
        const sign = j ? -1 : 1;
        const gap = -sign * frame(v, axis).u - cars[trafficModel(j)].length / 2;
        assert.ok(gap >= guillermoSetback(sign), JSON.stringify({ j, n, gap }));
      }
      if (a.v < 0.03 && b.v < 0.03) waiting++;
    }
    assert.ok(waiting > 15);
    assert.ok(frame(a, axis).u > 4 && frame(b, axis).u < -4);
  }
});
