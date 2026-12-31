import assert from "node:assert/strict";
import test from "node:test";
import {
  armCount,
  crossroadsGap,
  givesWay,
  rank,
  setback,
  turnBetween,
  turnSpeed,
  type Approach,
} from "../core/crossroads.ts";
import { angle, distance } from "../core/network.ts";
import { exits } from "../core/exits.ts";
import { net } from "./network-fixture.ts";
import { arrivals } from "../core/ahead.ts";

test("la IA y los avisos comparten todas las entradas legales, incluida la última arista", () => {
  const size = net.pos.length / 2;
  const degree = new Uint32Array(size),
    cursor = new Uint32Array(size);
  const check = (edge: number) => {
    const node = net.to(edge);
    assert.equal(arrivals(net, node)[cursor[node]++], edge);
  };
  for (let i = 1; i <= net.edges.length / 3; i++) {
    degree[net.from(i)]++;
    degree[net.to(i)]++;
    check(i);
    if (!net.way(i)[4]) check(-i);
  }
  for (let n = 0; n < size; n++) {
    assert.equal(armCount(net, n), degree[n]);
    assert.equal(net.arrivals(n).length, cursor[n]);
  }
  assert.equal(net.arrivals(size).length, 0);
  assert.equal(net.arrivals(-1).length, 0);
});

test("consultar una entrada no vuelve a recorrer la isla durante la marcha", () => {
  const last = net.edges.length / 3,
    node = net.to(last);
  const course = net.withPassingCourse();
  course.way = () => assert.fail("se volvió a consultar una vía");
  course.to = () => assert.fail("se volvió a consultar un extremo");
  assert.ok(arrivals(course, node).includes(last));
  assert.equal(armCount(course, node), armCount(net, node));
});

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

test("dos coches que se rozarían en un brazo estrecho no pasan a la vez", () => {
  // María Zambrano: one leaves the arm while the other goes into it. Neither
  // has preference, so the first to arrive goes on.
  const a = approach(8200, 219352, 9.9, 5.6, 1),
    b = approach(219351, -8200, 5, 4.8, 2);
  b.d = 7.4;
  assert.equal(givesWay(net, a, b) || givesWay(net, b, a), false);
  const gaps = [crossroadsGap(net, a, [a, b]), crossroadsGap(net, b, [a, b])];
  assert.equal(gaps.filter((g) => g !== undefined).length, 1, String(gaps));
  assert.ok(gaps.find((g) => g !== undefined)! < 8);
  // The one that waits too long goes on, so nobody blocks the arm for ever.
  assert.equal(
    crossroadsGap(net, { ...a, v: 0, held: 7 }, [a, { ...b, v: 0 }]),
    undefined,
  );
});

test("donde se juntan dos ramales con el cambio de sentido prohibido caben ambos", () => {
  // Orilla Alta: the two halves used to lie on top of each other.
  const a = approach(94419, 234953, 9.9, 5.6, 1),
    b = approach(234961, -94419, 5, 4.8, 2);
  b.d = 7.4;
  assert.equal(crossroadsGap(net, a, [a, b]), undefined);
  assert.equal(crossroadsGap(net, b, [a, b]), undefined);
  for (let s = 0; s <= 4; s++) {
    const p = net.point(234953, s / net.len(234953), true),
      { t } = net.project(p, 234961);
    assert.ok(distance(p, net.point(234961, t, true)) > 2.5, s + " m");
  }
});

test("la autopista deja sitio a quien ya se incorpora", () => {
  // GC-1: the slip road is inside the merge, 30 m ahead and slower.
  const main = approach(605, 606, 78, 22, 1),
    slip = approach(589, 606, 46, 13, 2);
  assert.ok(setback(net, 589) > 30);
  const gap = crossroadsGap(net, main, [main, slip])!;
  assert.ok(gap > 15 && gap < 60, String(gap));
  assert.equal(crossroadsGap(net, slip, [main, slip]), undefined);
  // Before it, the slip road waits for a fast car that comes close behind.
  const early = approach(589, 606, 47, 12, 2);
  early.d = 60;
  const near = approach(605, 606, 80, 25, 1);
  assert.ok(crossroadsGap(net, early, [near, early])! < 12);
});

test("los ramales de autopista no frenan como una esquina", () => {
  assert.ok(turnSpeed(96, false, true) * 3.6 > 65);
  assert.ok(turnSpeed(96, true, true) < turnSpeed(96, false, true));
  assert.ok(turnSpeed(12, false) * 3.6 < 21);
});

test("los dos sentidos no se pisan donde se unen sus calzadas", () => {
  // Autopista del Sur in Mogán: both carriageways end on the axis of the street.
  for (let s = 0; s <= 40; s += 2) {
    const p = net.point(59189, s / net.len(59189), true),
      { t } = net.project(p, 84198),
      q = net.point(84198, t, true);
    assert.ok(distance(p, q) > 2.5, s + " m: " + distance(p, q).toFixed(2));
  }
  // It joins the lane of the two-way street without a sideways step.
  const step = distance(net.point(84198, 1, true), net.point(59188, 0, true));
  assert.ok(step < 0.5, String(step));
});

test("quien espera en un cruce agudo no tapa el carril contrario", () => {
  // Agustín Millares meets the Telde - Valsequillo road at 37 degrees.
  assert.ok(setback(net, -63002) > 9, String(setback(net, -63002)));
});
