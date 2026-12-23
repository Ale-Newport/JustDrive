import assert from "node:assert/strict";
import test from "node:test";
import { net } from "./network-fixture.ts";
import { exitPace } from "../core/valeriano-queue.ts";
import { valerianoLink } from "../core/valeriano-lanes.ts";
test("Valeriano · previsión continua al pasar el coche delantero al otro lado de cada paso", () => {
  for (const edge of [56491, 19412, 26572, 56554]) {
    assert.deepEqual(net.choices(edge), [edge + 1]);
    const a = (t: number, v: number) => ({ edge, t, v });
    const b = (s: number, v: number) => ({
      edge: edge + 1,
      t: s / net.len(edge + 1),
      v,
    });
    const pace = (p: ReturnType<typeof a>) => exitPace(net, edge, 11, p);
    assert.equal(pace(a(1, 2)), pace(b(0, 2)));
    assert.ok(pace(b(0, 2)) < pace(b(4, 2)) && pace(b(4, 2)) < pace(b(8, 2)));
    assert.ok(pace(b(2, 0)) < pace(b(2, 5)));
    assert.ok(pace(a(0.84, 0)) >= 0.68);
    assert.equal(pace(b(11.51, 0)), Infinity);
    const length = valerianoLink(net, edge)?.length ?? net.len(edge);
    assert.equal(pace(a(1 - 11.1 / length, 0)), Infinity);
    assert.equal(pace({ ...b(1, 0), edge: -edge }), Infinity);
    assert.equal(exitPace(net, edge, 6.1, a(0.9, 0)), Infinity);
    assert.equal(exitPace(net, edge, 25.1, a(0.95, 0)), Infinity);
  }
  assert.equal(
    exitPace(net, 224661, 12, { edge: 224662, v: 0, t: 0.21 }),
    Infinity,
  );
});
