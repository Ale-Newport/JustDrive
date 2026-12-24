import assert from "node:assert/strict";
import test from "node:test";
import { distance } from "../core/network.ts";
import { resident } from "../core/traffic.ts";
import { net } from "./network-fixture.ts";

test("cada persona de un paso cruza, espera y vuelve sin cambiar ni saltar", () => {
  let people = 0,
    crossings = 0;
  for (const [node, c] of net.controls) {
    if (c[2] !== "crossing" || node % 37) continue;
    const p = net.node(node);
    const edge = [...net.near(p.x, p.z, 5)].find((i) => net.to(i) === node);
    if (!edge || net.way(edge)[3] > 7) continue;
    let last: ReturnType<typeof resident>,
      walked = 0;
    for (let t = 0; t < 240; t += 0.1) {
      const now = resident(net, edge, t, () => 0);
      if (last && now) {
        assert.equal(now.style, last.style);
        assert.ok(distance(now, last) < 0.35, node + " en " + t.toFixed(1));
        if (now.walking) walked++;
      }
      if (last && !now) assert.fail("desaparece en " + node);
      last = now;
    }
    if (!last) continue;
    people++;
    if (walked) crossings++;
    if (people > 25) break;
  }
  assert.ok(people > 8, String(people));
  assert.ok(crossings > 5, String(crossings));
});
