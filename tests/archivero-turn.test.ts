import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { cars } from "../core/vehicle.ts";
import { at, frame } from "../core/light-frame.ts";
import { archAxis } from "../core/archivero.ts";
import { profesorPavement } from "../core/profesor-road.ts";
import { archTurn } from "../core/archivero-turn.ts";
import { distance } from "../core/network.ts";
test("Albahaca · el enlace junto a 606 no corta los bordillos ni el talud en ninguno de los giros", (t) => {
  let checks = 0,
    grade = 0,
    bank = 0,
    twist = 0;
  for (const [edge, next] of [
    [-57046, -57045],
    [20883, 57045],
  ]) {
    const lane = archTurn(net, edge, next)!;
    let previous = net.point(edge, 0, true);
    for (const [index, link] of lane.edges.entries()) {
      if (index)
        assert.ok(net.choices(lane.edges[index - 1].edge).includes(link.edge));
      const n = Math.ceil(link.length / 0.14);
      for (let j = 0; j <= n; j++) {
        const p = link.position(j / n),
          { u, q } = frame(p, archAxis);
        assert.ok(
          distance(p, previous) < 0.16 &&
            Math.cos(p.yaw - previous.yaw) > 0.999,
        );
        previous = p;
        if (Math.abs(u + 37) > 20) continue;
        for (const spec of cars) {
          const plane = net.contactPlane(p, link.edge, spec);
          grade = Math.max(grade, Math.abs(plane.grade));
          bank = Math.max(bank, Math.abs(plane.bank));
          twist = Math.max(twist, Math.abs(plane.twist));
          checks++;
        }
        if (q > 7.7) continue;
        for (const f of [-2.56, -1.3, 0, 1.3, 2.56])
          for (const side of [-1.12, 1.12]) {
            const v = at(f, side, p);
            if (frame(v, archAxis).q < 8.4)
              assert.ok(profesorPavement(v), JSON.stringify({ u, q, v }));
          }
      }
    }
    assert.ok(
      distance(previous, net.point(lane.edges.at(-1)!.edge, 1, true)) < 0.001,
    );
  }
  t.diagnostic(JSON.stringify({ checks, grade, bank, twist }));
  assert.ok(checks > 6500 && grade < 0.14 && bank < 0.09 && twist < 0.012);
});
