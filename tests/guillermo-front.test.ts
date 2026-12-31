import test from "node:test";
import assert from "node:assert/strict";
import { binary, net } from "./network-fixture.ts";
import survey from "../core/guillermo-roof.json";
import { streetLens } from "../apps/web/street-lighting.ts";
import { lightPortal, portalFittings } from "../apps/web/guillermo-door.ts";
import { guillermoBlock, guillermoFront } from "../apps/web/guillermo-front.ts";
import { Batch, type V } from "../apps/web/world.ts";
import { packPanels } from "../apps/web/pack-panels.ts";
import { at, frame } from "../core/light-frame.ts";
import { parkingRamps } from "../core/guillermo-parking.ts";
import { pilarPoint } from "../core/pilar.ts";
import { distance } from "../core/network.ts";

test("Guillermo · los dos niveles de detalle comparten las tres cubiertas y la distribución de los huecos", () => {
  const tile: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  const matches = tile.filter(guillermoBlock);
  assert.equal(matches.length, 1);
  const [raw] = matches;
  for (let i = 175; i < 239; i++) {
    const copy = raw.slice();
    copy[i]++;
    assert.equal(guillermoBlock(copy), false);
  }
  const corner = (j: number) => ({
    x: raw[1 + 2 * j] / 10,
    z: raw[2 + 2 * j] / 10,
  });
  const height = (j: number) => {
    const { x, z } = corner(j);
    return net.height(x, z);
  };
  const levels = Array.from({ length: 152 }, (_, j) => height(j));
  const top = Math.max(...levels) + 15.5;
  const bottom = Math.min(...levels) - 1;
  const variants = [];
  for (const near of [false, true]) {
    const b = new Batch();
    let lenses = 0,
      guards = 0;
    const counts = [];
    const ends = new Map<number, V>();
    let checked = 0;
    for (let i = 87; i <= 117; i++) {
      const a = corner(i),
        c = corner(i + 1),
        w = distance(a, c);
      const axis = { ...a, yaw: Math.atan2(c.z - a.z, c.x - a.x) };
      const pos = (u: number, y: number, d = 0): V => {
        const p = at(u, -d, axis);
        return [p.x, y, p.z];
      };
      const first = b.xyz.length;
      assert.ok(
        guillermoFront(
          b,
          i,
          w,
          top,
          bottom,
          levels[i],
          levels[i + 1],
          pos,
          near,
          0xc0ad98,
        ),
      );
      // Measure actual generated points on the two external courses,
      // including inside and outside corners of the entrance cores.
      for (const [depth, y0, y1] of [
        [0.033, levels[i] + 0.61, levels[i + 1] + 0.61],
        [0.048, top - 0.24, top - 0.24],
      ] as const) {
        let start: V | undefined, end: V | undefined;
        for (let v = first; v < b.xyz.length; v += 3) {
          const p = b.xyz.slice(v, v + 3) as V;
          const { u, q } = frame({ x: p[0], z: p[2] }, axis);
          if (Math.abs(q - depth) > 1e-7) continue;
          if (Math.abs(p[1] - y0) < 1e-7 && Math.abs(u) < 0.06) start = p;
          if (Math.abs(p[1] - y1) < 1e-7 && Math.abs(u - w) < 0.06) end = p;
        }
        assert.ok(start && end);
        const previous = ends.get(depth);
        if (previous) {
          const gap = Math.hypot(
            previous[0] - start[0],
            previous[1] - start[1],
            previous[2] - start[2],
          );
          assert.ok(gap < 1e-7);
          for (let k = 0; k < 3; k++)
            assert.equal(Math.fround(previous[k]), Math.fround(start[k]));
          checked++;
        }
        ends.set(depth, end);
      }
      const roof = survey.roofs.find((r) => r.side === i);
      let spill = 0;
      let tagged = 0,
        rails = 0;
      for (let j = first; j < b.xyz.length; j += 3) {
        if (b.rgb[j] < 0) spill++;
        if (b.rgb[j] < 2 && (b.xyz[j + 1] > top - 14.8 || roof)) continue;
        const { u, q } = frame({ x: b.xyz[j], z: b.xyz[j + 2] }, axis);
        if (b.rgb[j] >= 2) {
          tagged++;
          assert.ok(
            near && roof && Math.abs(u - w / 2) < 0.23 && q < 0 && q > -0.16,
          );
          const floor = Math.max(levels[i], levels[i + 1]) + 0.17;
          assert.ok(b.xyz[j + 1] > floor + 2.55 && b.xyz[j + 1] < floor + 2.67);
        } else if (Math.abs(q - 0.098) < 1e-6) {
          rails++;
          assert.ok(near && u > 0 && u < w);
        }
      }
      assert.equal(spill > 0, Boolean(near && roof));
      assert.equal(tagged, near && roof ? 12 : 0);
      lenses += tagged;
      if (rails) {
        assert.equal(rails, i === 90 ? 72 : 36);
        guards += rails / 36;
      }
      if (!roof) continue;
      let end = 0;
      for (let j = first; j < b.xyz.length; j += 3) {
        if (b.xyz[j + 1] < top + 1) continue;
        const { u, q } = frame({ x: b.xyz[j], z: b.xyz[j + 2] }, axis);
        assert.ok(u > -0.001 && u < w + 0.001);
        end = Math.max(end, -q);
      }
      assert.equal(roof.length, [...roof.flights].sort((a, b) => a - b)[1]);
      assert.ok(Math.abs(end - roof.length - 0.03) < 0.00001);
    }
    assert.equal(checked, 60);
    assert.equal(lenses, near ? 36 : 0);
    assert.equal(guards, near ? 18 : 0);
    const mesh = b.mesh(),
      g = mesh.geometry;
    packPanels(g);
    const pane = g.attributes.pane;
    const pos = g.attributes.position;
    for (let i = 0; i < (g.index?.count ?? pos.count); i += 3) {
      const k = g.index?.getX(i) ?? i;
      if (pane.getX(k) >= 0 || !pane.getZ(k)) continue;
      counts.push([pane.getX(k), pane.getY(k), pane.getZ(k), pos.getY(k)]);
    }
    assert.equal(counts.filter((v) => v[2] < 0).length, 3);
    assert.equal(counts.filter((v) => v[2] > 0).length, 102);
    variants.push(counts);
    mesh.material.dispose();
    g.dispose();
  }
  assert.deepEqual(variants[0], variants[1]);
});

test("Guillermo · los herrajes de las tres hojas quedan dentro del retranqueo y por encima del umbral", () => {
  const b = new Batch();
  portalFittings(b, (u, h, d) => [u, h - 0.16, d - 0.36]);
  const mounts = new Set<number>();
  for (let i = 0; i < b.xyz.length; i += 3) {
    const [u, h, d] = b.xyz.slice(i, i + 3);
    assert.ok(
      Math.abs(u) < 0.8 && h > 0.008 && h < 2.1 && d < -0.18 && d >= -0.28,
    );
    if (u > 0.61 && u < 0.66 && d > -0.211 && d < -0.207)
      mounts.add(Math.round((h + 0.16) * 1000));
  }
  assert.ok([673, 707, 1533, 1567].every((k) => mounts.has(k)));
});

test("Guillermo · la luz del portal se atenúa hacia el suelo y conserva los colores de día", () => {
  const b = new Batch();
  const panel = (h: number, color: number) =>
    b.quad(
      [-0.06, h, 0],
      [0.06, h, 0],
      [0.06, h + 0.05, 0],
      [-0.06, h + 0.05, 0],
      color,
    );
  const entrance = b.xyz.length;
  for (const y of [0, 0.9, 1.8, 2.4, 2.9]) panel(y, 0x806339);
  panel(2.5, streetLens(0xf8ebd3));
  const original = b.rgb.slice();
  lightPortal(b, entrance, [0, 2.565, -0.1]);
  const power: number[] = [];
  for (let i = 0; i < b.rgb.length; i += 3) {
    const red = Math.fround(b.rgb[i]),
      tag = Math.floor(red * 0.5);
    if (i < 90) {
      assert.ok(Math.abs(red - 2 * tag - original[i]) < 0.000004);
      if (i % 18 === 0) power.push(-tag / 32);
    } else assert.equal(tag, 1);
    assert.deepEqual(b.rgb.slice(i + 1, i + 3), original.slice(i + 1, i + 3));
  }
  assert.ok(
    power[0] > 0 &&
      power[0] < power[1] &&
      power[1] < power[2] &&
      power[2] < power[3],
  );
  assert.ok(power[4] === 0);
});

test("Guillermo · los dos extremos prolongados del bordillo siguen las tangentes del pasillo", () => {
  const rim = parkingRamps[1].rim;
  for (const [vertex, edge] of [
    [0, 188699],
    [1, 188700],
    [2, 188701],
    [3, 188702],
    [-3, 188706],
    [-2, 188707],
    [-1, 188708],
  ]) {
    const p = pilarPoint(...rim.at(vertex)!);
    for (const i of [edge - 1, edge]) {
      const { q } = frame(p, net.point(i, 0));
      assert.ok(Math.abs(q + 1.95) < 0.001);
    }
  }
  const length = rim
    .slice(1)
    .reduce(
      (sum, p, i) => sum + distance(pilarPoint(...p), pilarPoint(...rim[i])),
      0,
    );
  assert.ok(Math.abs(length - 66.89) < 0.01);
});
