import assert from "node:assert/strict";
import test from "node:test";
import {
  armCount,
  crossroadsGap,
  givesWay,
  rank,
  setback,
  turnBetween,
  type Approach,
} from "../core/crossroads.ts";
import { angle, distance } from "../core/network.ts";
import { exits } from "../core/exits.ts";
import { net } from "./network-fixture.ts";

const approach = (
  into: number,
  out: number,
  d: number,
  v: number,
  id: number,
  held = 0,
): Approach => ({
  car: net.point(into, Math.max(0, 1 - d / net.len(into)), true),
  into,
  out,
  d,
  v,
  held,
  id,
});
// Guanarteme: Pizarro leaves Fernando Guanarteme, which is two-way there.
const left = -22375,
  through = 131887,
  exit = 131894;

test("las curvas de los cruces enlazan los dos carriles sin saltos", () => {
  let turns = 0;
  for (let i = 1; i < net.edges.length / 3 && turns < 400; i += 397) {
    if (net.way(i)[8] || net.way(i)[3] > 7 || net.len(i) < 4) continue;
    for (const j of exits(net, i)) {
      const t = turnBetween(net, i, j),
        a = net.point(i, 1 - t.before / net.len(i), true),
        b = net.point(j, t.after / net.len(j), true);
      assert.ok(distance(t.at(0), a) < 0.01, i + " " + j);
      assert.ok(distance(t.at(t.length), b) < 0.01, i + " " + j);
      let last = t.at(0);
      for (let s = 0.5; s < t.length; s += 0.5) {
        const p = t.at(s);
        assert.ok(distance(p, last) < 0.8);
        last = p;
      }
      turns++;
    }
  }
  assert.ok(turns > 200, String(turns));
});

test("el STOP y el ceda pesan más que la categoría de la calle", () => {
  let stops = 0;
  for (const [node, c] of net.controls)
    if (c[2] === "stop" && !c[4]) {
      for (const i of net.near(net.node(node).x, net.node(node).z, 5))
        for (const e of [i, -i])
          if (net.to(e) === node && (e > 0 || !net.way(i)[4])) {
            assert.equal(rank(net, e), 100);
            stops++;
          }
      if (stops > 40) break;
    }
  assert.ok(stops > 20, String(stops));
});

test("quien gira a la izquierda cede, pero no espera para siempre", () => {
  assert.ok(armCount(net, net.to(left)) > 2);
  assert.ok(
    Math.abs(angle(net.segment(through).yaw - net.segment(left).yaw)) > 1.5,
  );
  const line = setback(net, left);
  const waiting = approach(left, exit, line + 0.2, 0, 1, 3),
    coming = approach(through, exit, setback(net, through) + 9, 5, 2);
  if (!givesWay(net, waiting, coming)) assert.fail("no cede");
  assert.notEqual(crossroadsGap(net, waiting, [waiting, coming]), undefined);
  waiting.held = 30;
  const far = { ...coming, d: setback(net, through) + 14 };
  assert.equal(crossroadsGap(net, waiting, [waiting, far]), undefined);
  // Never in front of a car that cannot brake.
  const close = { ...coming, d: setback(net, through) + 4, v: 8 };
  assert.notEqual(crossroadsGap(net, waiting, [waiting, close]), undefined);
});
