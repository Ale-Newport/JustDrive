import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { ledges, ledgeStep, slitHeight } from "../core/ledges.ts";
import { width } from "../core/network.ts";

test("un murete separa las dos calzadas de Arguineguín que van a distinta altura", () => {
  const list = ledges(net, 140952);
  assert.ok(list.length >= 4);
  assert.equal(new Set(list.map((o) => o.side)).size, 1);
  const l = net.len(140952);
  for (const o of list) {
    assert.ok(o.from >= 0 && o.to <= l + 1e-6 && o.to > o.from);
    assert.ok(Math.max(...o.drop) > ledgeStep && Math.max(...o.drop) < 4);
    assert.ok(o.gap > -0.5 && o.gap < 1.5);
  }
  // Only the upper carriageway builds it. The one below has its own wall at
  // the other side, over a third carriageway.
  assert.ok(ledges(net, 140988).every((o) => o.side === 1));
});

test("el asfalto entre dos calzadas queda con la más baja y no tapa su línea", () => {
  const p = { x: 19109, z: 46275 },
    h = net.height(p.x, p.z),
    low = slitHeight(net, p.x, p.z, h);
  assert.ok(h - net.roadHeight(p, 140988) > 0.4);
  assert.ok(Math.abs(low - net.roadHeight(p, 140988)) < 0.05);
  // In the middle of a street nothing changes.
  const s = net.segment(140952),
    m = { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 },
    k = net.height(m.x, m.z);
  assert.equal(slitHeight(net, m.x, m.z, k), k);
});

test("ningún murete cierra una calle que cruza ni invade el carril", () => {
  let total = 0;
  for (let i = 1; i < net.edges.length / 3; i += 23)
    for (const o of ledges(net, i)) {
      total++;
      const { a, yaw } = net.segment(i),
        d = (o.from + o.to) / 2,
        q = o.side * (width(net.way(i)) / 2 + Math.max(-0.05, o.gap / 2)),
        p = {
          x: a.x + Math.cos(yaw) * d - Math.sin(yaw) * q,
          z: a.z + Math.sin(yaw) * d + Math.cos(yaw) * q,
        };
      for (const j of net.near(p.x, p.z, 6)) {
        const r = net.way(j);
        if (j === i || r[8] || r[3] >= 14 || r[3] === 8 || net.len(j) <= 0.5)
          continue;
        if (Math.abs(Math.cos(net.segment(j).yaw - yaw)) > 0.94) continue;
        if (net.levels?.spans.has(j)) continue;
        assert.ok(
          net.project(p, j).d > width(r) / 2 - 0.6,
          `murete de ${i} sobre ${j}`,
        );
      }
    }
  assert.ok(total > 50, `${total}`);
});
