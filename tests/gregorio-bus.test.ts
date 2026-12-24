import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { busPaths, busBody, Bus } from "../core/transit.ts";
import { at, frame } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import {
  gregorio,
  gregorioWalk,
  gregorioPosition,
  gregorioPavement,
} from "../core/gregorio.ts";
import { archWalk } from "../core/archivero.ts";
import { profesorPavement } from "../core/profesor-road.ts";
import { cars } from "../core/vehicle.ts";
import { hullDistance, bodyCenter } from "../core/contact.ts";

const paths = busPaths(net);
const remote = { x: 0, z: 0, yaw: 0, index: 0, v: 0 };
test("La 35 enlaza las dos calzadas completas de Juan Carlos I y deja margen para ambos voladizos en Gregorio Toledo", (t) => {
  assert.ok(paths[0].edges.includes(100017));
  assert.equal(paths[0].edges.at(-1), 56863);
  assert.ok(paths[1].edges.includes(19385));
  assert.equal(paths[1].edges[0], -56863);
  for (const path of paths) {
    const g = path.gregorio!;
    assert.ok(g && path.entries.some((c) => c.edge === g.edge));
    const edges = path.direction
      ? [19388, 19390, 20882]
      : [20889, 100011, 100014];
    assert.deepEqual(
      path.crossings.filter((c) => edges.includes(c.edge)).map((c) => c.edge),
      edges,
    );
    let checks = 0;
    for (let s = 1; s < path.length - 1; s += 0.1) {
      const p = path.at(s);
      if (distance(p, gregorio) > 57) continue;
      for (let i = -13; i <= 13; i++)
        for (const q of [-1, 1]) {
          const v = at(i * 0.4, q * (busBody.width / 2 + 0.15), p);
          if (distance(v, gregorio) > 51) continue;
          assert.ok(
            gregorioPavement(v) || profesorPavement(v),
            JSON.stringify({ s, p, i, q }),
          );
          checks++;
        }
    }
    t.diagnostic(JSON.stringify({ direction: path.direction, checks }));
    assert.ok(checks > (path.direction ? 88000 : 32000));
  }
});
test("La 35 espera antes del paso si hay cola o circula un vehículo, sin bloquear el refugio, y arranca al despejarse", (t) => {
  let runs = 0,
    margin = Infinity,
    clear = Infinity,
    brake = 0;
  for (const path of paths)
    for (const edge of path.direction ? [19390, 20882] : [20889, 100011]) {
      const g = path.gregorio!,
        inbound = edge === g.inlet;
      const c = path.crossings.find((c) => c.edge === edge)!;
      const node = net.controls.get(net.to(edge))![1];
      const arch = archWalk(node),
        w = arch ?? gregorioWalk(node)!;
      for (const hz of [30, 60])
        for (const wet of [false, true])
          for (const offset of [
            6,
            10,
            14,
            ...(inbound ? [0] : []),
            ...(inbound && !path.direction ? [g.exit - c.station + 9] : []),
          ]) {
            const blocker = {
              ...(offset
                ? path.at(c.station + offset)
                : gregorioPosition(g.merge + 0.34)),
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
                    -(arch?.direction ?? 1) * frame(corner, w.axis).u -
                      w.setback,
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
  assert.ok(runs === 60 && brake < 4.8);
});
