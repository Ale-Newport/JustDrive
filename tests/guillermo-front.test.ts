import test from "node:test";
import assert from "node:assert/strict";
import { binary, net } from "./network-fixture.ts";
import survey from "../core/guillermo-roof.json";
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
      const roof = survey.roofs.find((r) => r.side === i);
      let tagged = 0,
        rails = 0;
      for (let j = first; j < b.xyz.length; j += 3) {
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
