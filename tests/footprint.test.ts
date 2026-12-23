import { test } from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { coverage, footprintScale, pavingArea } from "../core/paint-area.ts";
import {
  at,
  central,
  sites,
  slipSignal,
  signalArea,
  barHalf,
  signalMarks,
} from "../core/lights.ts";
import { homeArea, homeSite } from "../core/home.ts";
import { station, changeSite, frame } from "../core/fondos.ts";
import { offset } from "../core/parking.ts";
import { vehicle, cars, advance, step } from "../core/vehicle.ts";
import survey from "../core/hoya-axis.json";
import treeData from "../core/canopy.json";
import { crownEdge, crownShape } from "../apps/web/streets.ts";

function close(a: number, b: number, tol = 1e-7) {
  assert.ok(Math.abs(a - b) < tol, a + " / " + b);
}
test("Hoya y Siete Palmas · el arbolado comparte las medidas de las copas con la sombra ambiental", () => {
  assert.equal(treeData.hoya.length + treeData.segura.length, 127);
  assert.equal(treeData.avenida.length, 112);
  assert.equal(treeData.valeriano.length, 18);
  assert.equal(treeData.valeriano.filter((row) => row[1] === -1).length, 8);
  assert.equal(crownEdge.size, 257);
  const mapped = new Set(
    Object.values(net.palmas!.layers)
      .flat()
      .filter(([k]) => k === "tree")
      .map(([, id]) => id),
  );
  for (const [id, edge] of crownEdge) {
    assert.ok(mapped.has(id));
    assert.ok(
      edge >= (treeData.avenida.some(([key]) => key === id) ? 0.9 : 1) &&
        edge <= 7.8,
    );
    const a = crownShape(edge);
    assert.ok(
      a.reach <= 12 && a.radius < a.reach && a.shade > 0 && a.shade <= 0.42,
    );
  }
  const small = crownShape(1.8),
    wide = crownShape(6.5);
  assert.ok(
    wide.radius > small.radius * 3 &&
      wide.shade > small.shade &&
      wide.reach > small.reach,
  );
});
test("El crecimiento de la huella conserva el ancho, el área y los solapes aunque gire la rueda", () => {
  const ref = 4500;
  assert.equal(footprintScale(5400), 1);
  close(footprintScale(0, ref), 0.7);
  close(footprintScale(9800, ref), 1.3);
  const line = { a: [0, -2], b: [0, 2], width: 0.5 } as const;
  const area = coverage(
    [0, 1].map(() => ({ a: [...line.a], b: [...line.b], width: line.width })),
  );
  for (const { tread } of cars)
    for (const scale of [0.7, 0.84, 1, 1.14, 1.3]) {
      close(footprintScale(ref * scale ** 2, ref), scale);
      const d = 0.025,
        length = 0.7 * tread * scale;
      close(area(-0.25 - d, 0, 0, tread, 0, scale), 0.5 - d / length);
      close(area(-0.25 - d, 0, Math.PI / 2, tread, 0, scale), 0.5 - d / tread);
      close(pavingArea(-d, Math.PI / 2, tread, scale), 0.5 - d / length);
      for (const a of [-0.26, 0.64, 1.12]) {
        const f = area(-0.25 - d, 0, a, tread, 0, scale);
        close(f, area(-0.25 - d, 0, Math.PI + a, tread, 0, scale));
        close(f, 1 - area(-0.25 + d, 0, a, tread, 0, scale));
      }
    }
});
test("Las barras de los semáforos reciben la huella completa, incluida la unión con la calle del parque", () => {
  for (const site of [...sites, slipSignal]) {
    for (const m of signalMarks(site)) {
      const mid = at((m.lo + m.hi) / 2, (m.left + m.right) / 2, site);
      const area = signalArea(site, mid, mid.yaw, 0.21);
      assert.ok(area > 0.3 && area <= 1);
      if (site === central) close(area, homeArea(mid, mid.yaw, 0.21));
    }
    const p = at(site.stop - barHalf(site, 1), 1, site);
    const edge = net.nearest(p, 8).edge;
    assert.equal(net.way(edge)[0], site.way);
    const spec = cars[0],
      car = vehicle(
        0,
        offset(p, -spec.base * (1 - spec.staticFront), spec.track / 2),
      );
    close(net.contactPlane(car, edge, spec).patches![0].paintShare!, 0.5);
  }
  const p = at(25.5, 0);
  close(homeArea(p, p.yaw, 0.21), 0.146 / 0.21, 0.01);
  for (const [u, q, r, width] of survey.park.bands) {
    const p = at(u, (q + r) / 2, homeSite);
    close(homeArea(p, p.yaw, 0.21), 1);
    close(homeArea(offset(p, width / 2, 0), p.yaw, 0.21), 0.5);
  }
});
test("Cada neumático usa la reacción anterior en el borde de una banda de Hoya", () => {
  for (const [index, s] of cars.entries())
    for (let j = 0; j < 4; j++)
      for (const scale of [0.72, 1.28]) {
        const p = at(35.5 - 0.59 / 2 - 0.022, -1.92, homeSite);
        const pos = offset(
          p,
          -((j < 2 ? 1 : 0) - s.staticFront) * s.base,
          (j % 2 ? -0.5 : 0.5) * s.track,
        );
        const c = vehicle(index, pos);
        const patches = () => net.contactPlane(c, 20021, s).patches!;
        close(patches()[j].paintShare!, 0.5 - 0.022 / (s.tread * 0.7));
        c.tyres[j].load =
          s.mass *
          9.81 *
          0.5 *
          (j < 2 ? s.staticFront : 1 - s.staticFront) *
          scale ** 2;
        close(patches()[j].paintShare!, 0.5 - 0.022 / (s.tread * 0.7 * scale));
      }
});
test("Frenada ante el estadio con apoyo variable en las doce carrocerías", () => {
  const { edge } = changeSite(net)!;
  const tally = [];
  for (const [index, s] of cars.entries())
    for (const q of process.env.FOOTPRINT_SWEEP ? [1.5, 1.71, 1.92] : [1.71])
      for (const speed of process.env.FOOTPRINT_SWEEP ? [30, 39] : [39])
        for (const film of process.env.FOOTPRINT_SWEEP ? [-1, 0, 3] : [3]) {
          function stop(dynamic: boolean) {
            const c = vehicle(index, station(108, q));
            c.v = speed / 3.6;
            const u = { clutch: 1, brake: 1, steer: 0, gas: 0, hand: false };
            let split = 0,
              paint = 0,
              abs = 0;
            for (let j = 0; j < 120 * 7; j++) {
              const plane = net.contactPlane(
                c,
                edge,
                dynamic ? s : { ...s, mass: undefined },
              );
              advance(
                c,
                u,
                plane,
                film >= 0,
                false,
                false,
                undefined,
                Math.max(0, film),
              );
              if (c.abs) abs += step;
              const g = c.tyres.map((k) => k.grip);
              split = Math.max(
                split,
                Math.abs(g[0] - g[1]),
                Math.abs(g[2] - g[3]),
              );
              paint = Math.max(
                paint,
                ...plane.patches!.map((k) => k.paintShare || 0),
              );
              if (c.v < 0.01) break;
            }
            assert.ok(c.v < 0.01 && c.dist > 2 && c.dist < 24);
            return {
              distance: c.dist,
              drift: Math.abs(frame(c).q - q),
              split,
              abs,
              paint,
            };
          }
          const a = stop(true),
            b = stop(false);
          tally.push({ ...a, speed, film, delta: a.distance - b.distance });
        }
  assert.ok(tally.some((x) => x.paint > 0.94 && x.split > 0.09 && x.abs > 0));
  assert.ok(tally.some((x) => Math.abs(x.delta) > 0.001));
  if (process.env.FOOTPRINT_SWEEP)
    for (const speed of [30, 39])
      for (const film of [-1, 0, 3]) {
        const batch = tally.filter((x) => x.speed === speed && x.film === film);
        const span = (k: keyof (typeof batch)[number]) =>
          [
            Math.min(...batch.map((r) => r[k])),
            Math.max(...batch.map((r) => r[k])),
          ].map((x) => +x.toFixed(5));
        console.log({
          speed,
          film,
          n: batch.length,
          dist: span("distance"),
          drift: span("drift"),
          delta: span("delta"),
          split: span("split"),
        });
      }
});
