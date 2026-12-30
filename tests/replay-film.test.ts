import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { advance, cars, vehicle, step } from "../core/vehicle.ts";
import { at } from "../core/light-frame.ts";
import { bodyCenter } from "../core/contact.ts";
import { WheelWake } from "../core/wheel-wake.ts";
import { ReplayWake } from "../apps/web/replay-wake.ts";
import type { Incident } from "../apps/web/state.ts";

function summary(deltas: number[]) {
  deltas.sort((a, b) => a - b);
  return {
    count: deltas.length,
    mean: deltas.reduce((a, b) => a + b) / deltas.length,
    p95: deltas[Math.ceil(0.95 * deltas.length) - 1],
    max: deltas[deltas.length - 1],
  };
}

for (const [edge, from] of [
  [20018, 0.19],
  [19417, 0.65],
]) {
  test(
    "Agua · repetición a 10 Hz frente a conducción a 120 Hz en " +
      net.way(edge)[1],
    (t) => {
      const liveErrors: number[] = [],
        referenceErrors: number[] = [];
      for (const [index, s] of cars.entries()) {
        const c = vehicle(index, net.point(edge, from, true));
        c.v = 10;
        c.gear = 0;
        for (const wheel of c.tyres) wheel.omega = c.v / s.wheel;
        // Start mid-drive with the suspension carrying the car's weight.
        advance(
          c,
          { steer: 0, brake: 0, clutch: 1, gas: 0, hand: false },
          net.contactPlane(c, edge, s),
          true,
          true,
          false,
          undefined,
          3,
        );

        const live = new WheelWake(),
          reference = new WheelWake();
        const incident: Incident = {
          edge,
          time: 1,
          kind: "belt",
          note: "",
          grade: "L",
          frames: [],
        };
        const recorded = new ReplayWake(net, incident);
        // The game integrates at 120 Hz and stamps the moving contact on
        // the 30 Hz traffic tick. Also test a full-rate reference strip.
        for (let i = 0; i <= 180; i++) {
          const time = i * step;
          const input = {
            steer: 0.12 * Math.sin(time * 4),
            brake: time > 1 ? 0.28 : 0,
            clutch: 1,
            gas: 0,
            hand: false,
          };
          const road = net.contactPlane(c, edge, s);
          live.step(net, c, edge, road, time, i % 4 ? undefined : []);
          reference.step(net, c, edge, road, time, []);
          if (!(i % 12)) {
            incident.frames.push({
              time,
              car: structuredClone(c),
              actors: [],
              controls: {
                input,
                edge,
                turn: 0,
                lights: true,
                high: false,
                fog: false,
                wiper: true,
                belt: true,
              },
            });
            recorded.show(i / 12);
            const origin = bodyCenter(c, s);
            // Sample left and right tracks including their feathered edges
            // and clean asphalt. Compare only where at least one track exists.
            for (const side of [-0.5, 0.5])
              for (let j = 0; j <= 16; j++)
                for (const band of [-0.6, -0.3, 0, 0.3, 0.6]) {
                  const p = at(
                    -s.base * 0.5 - 0.3 - j * 0.25,
                    s.track * side + s.tread * band,
                    origin,
                  );
                  const h = net.roadHeight(p, edge);
                  const a = recorded.film.sample(p.x, p.z, h),
                    b = live.sample(p.x, p.z, h),
                    d = reference.sample(p.x, p.z, h);
                  if (Math.max(a, b, d) === 0) continue;
                  liveErrors.push(Math.abs(a - b));
                  referenceErrors.push(Math.abs(a - d));
                }
          }
          advance(
            c,
            input,
            road,
            true,
            true,
            false,
            undefined,
            3,
            undefined,
            live,
          );
        }
      }
      const live = summary(liveErrors),
        full = summary(referenceErrors);
      t.diagnostic(JSON.stringify({ edge, live, full }));
      assert.ok(live.count > 24000);
      for (const run of [live, full]) {
        assert.ok(run.mean < 0.0006 && run.p95 < 0.002 && run.max < 0.007);
      }
    },
  );
}

test("Las rodadas de una curva conservan los dos bordes al frenar en ambos sentidos", () => {
  for (const direction of [1, -1]) {
    const radius = 12;
    const run = (hz: number) => {
      const w = new WheelWake(0.101);
      for (let i = 0; i <= hz; i++) {
        const t = i / hz;
        const arc = (direction * (8 * t - 3.85 * t * t)) / radius;
        const v = direction * (8 - 7.7 * t);
        const x = radius * Math.sin(arc),
          z = radius * (1 - Math.cos(arc));
        w.begin(t, x, z, 85);
        w.stamp(
          0,
          x,
          z,
          85,
          0.22,
          v,
          1,
          1,
          v * Math.cos(arc),
          v * Math.sin(arc),
        );
      }
      return w;
    };
    const a = run(10),
      b = run(120);
    let largest = 0;
    for (let i = 0; i <= 420; i++)
      for (const r of [11.89, 11.94, 12, 12.06, 12.11]) {
        const angle = (direction * i * 0.01) / radius;
        const x = r * Math.sin(angle),
          z = radius - r * Math.cos(angle);
        largest = Math.max(largest, Math.abs(a.sample(x, z) - b.sample(x, z)));
      }
    assert.ok(largest < 0.008, String(largest));
  }
});

test("Al cambiar a marcha atrás o perder contacto no se unen las rodadas", () => {
  for (const cause of ["reverse", "lift", "dry", "stop"]) {
    const w = new WheelWake(0.101);
    for (let i = 0; i < 3; i++) {
      w.begin(i * 0.1, 0, 0, 80);
      const v =
        i === 1 && cause === "stop"
          ? 0
          : i === 1 && cause === "reverse"
            ? -3
            : 3;
      w.stamp(
        1,
        i * 0.3,
        0,
        80,
        0.2,
        v,
        i === 1 && cause === "lift" ? 0 : 1,
        i === 1 && cause === "dry" ? 0 : 1,
      );
    }
    assert.equal(w.size, 0, cause);
  }
});

test("Dos neumáticos barren la misma celda en un intervalo en distinto orden", () => {
  function cross(order: number[]) {
    const w = new WheelWake(0.101);
    w.begin(0, 0, 0, 100);
    for (const id of order) w.stamp(id, -id * 0.4, 0, 100, 0.21, 10, 1, 1);
    w.begin(0.1, 1, 0, 100);
    for (const id of order) w.stamp(id, 1 - id * 0.4, 0, 100, 0.21, 10, 1, 1);
    return w.sample(0.25, 0, 100);
  }
  const both = cross([0, 1]);
  assert.ok(both > cross([0]) && both > cross([1]));
  assert.equal(both, cross([1, 0]));
});

test("El tiempo de reposición de una rodada recta es independiente de la frecuencia de muestreo", () => {
  const strips = [10, 30, 120].map((hz) => {
    const w = new WheelWake(0.101);
    for (let i = 0; i <= hz; i++) {
      const x = (10 * i) / hz;
      w.begin(i / hz, x, 0, 100);
      w.stamp(0, x, 0, 100, 0.2, 10, 1, 1);
    }
    return w;
  });
  for (let i = 1; i < 100; i++) {
    const [a, b, c] = strips.map((w) => w.sample(i * 0.1, 0, 100));
    assert.ok(Math.abs(a - c) < 1e-10 && Math.abs(b - c) < 1e-10);
  }
});

test("Cruces de la GC-3 y la GC-23 · el tráfico simultáneo conserva ambas rodadas en el suelo y en el tablero", (t) => {
  for (const [top, lower, above, below] of [
    [7934, 227765, 0.5254672196986854, 0.237781048842995],
    [62398, 208413, 0.7247802488835773, 0.47455649652909465],
  ]) {
    const deck = net.point(top, above, true),
      road = net.point(lower, below, true);
    assert.ok(Math.hypot(deck.x - road.x, deck.z - road.z) < 0.001);
    const y = net.roadHeight(road, lower),
      Y = net.roadHeight(deck, top);
    assert.ok(Y - y > 6 && Y - y < 7);
    const observer = vehicle(0, deck);
    const plane = net.contactPlane(observer, top, cars[0]);
    const both = new WheelWake(),
      reversed = new WheelWake(),
      a = new WheelWake(),
      b = new WheelWake();
    for (let i = 0; i <= 24; i++) {
      const d = (i - 12) / 3;
      const p = {
        ...net.point(top, above + d / net.len(top), true),
        v: 10,
        edge: top,
        slot: 0,
      };
      const q = {
        ...net.point(lower, below + d / net.len(lower), true),
        v: 10,
        edge: lower,
        slot: 1,
      };
      both.step(net, observer, top, plane, i / 30, [p, q]);
      reversed.step(net, observer, top, plane, i / 30, [q, p]);
      a.step(net, observer, top, plane, i / 30, [p]);
      b.step(net, observer, top, plane, i / 30, [q]);
    }
    assert.ok(both.stacked && reversed.stacked);
    let common = 0;
    for (let i = -36; i <= 36; i++)
      for (let j = -36; j <= 36; j++) {
        const x = deck.x + i / 16,
          z = deck.z + j / 16;
        const lowerFilm = b.sample(x, z, y),
          upperFilm = a.sample(x, z, Y);
        if (upperFilm > 0.1 && lowerFilm > 0.1) common++;
        for (const layers of [both, reversed]) {
          assert.equal(layers.sample(x, z, y), lowerFilm);
          assert.equal(layers.sample(x, z, Y), upperFilm);
          assert.equal(layers.sample(x, z, (y + Y) / 2), 0);
        }
      }
    assert.ok(common > 20);
    const size = 512 * 512 * 4;
    for (const level of [y, Y]) {
      const low = new Uint8Array(size),
        high = new Uint8Array(size);
      both.write(low, deck.x, deck.z, level, high);
      let over = 0;
      for (let k = 0; k < low.length; k += 4)
        if (low[k] && high[k]) {
          assert.ok(high[k + 1] > low[k + 1]);
          over++;
        }
      assert.ok(over > 20);
    }
    t.diagnostic(JSON.stringify({ top, lower, height: Y - y, common }));
  }
});
