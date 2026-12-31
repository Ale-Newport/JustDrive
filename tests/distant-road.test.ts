import test from "node:test";
import assert from "node:assert/strict";
import type { Network, Point } from "../core/network.ts";
import type { Ghost } from "../core/fleet.ts";
import { DistantRoad } from "../apps/web/distant-road.ts";
function scene() {
  const road = new DistantRoad();
  const p: Ghost = {
    x: 200,
    z: 0,
    yaw: 0,
    edge: 1,
    t: 0.5,
    v: 5,
    slot: 0,
    leg: 0,
  };
  const relief = { revision: 1 };
  let calls = 0;
  const ground = {
    relief,
    len: () => 24,
    point: (edge: number, t: number) => ({ x: 188 + 24 * t, z: 0, yaw: 0 }),
    roadHeight: (v: Point, i: number) => {
      calls++;
      return 0.125 * v.x + i + relief.revision;
    },
    grade: () => 0.125,
  };
  const begin = () => road.begin(ground as unknown as Network);
  begin();
  return { road, p, ground, begin, calls: () => calls };
}
const eye = { x: 0, z: 0 };
test("Perfil lejano · aprovecha la muestra compartida sin saltar de rasante al cambiar de vía o de modelo de terreno", () => {
  const { road, p, begin, ground, calls } = scene();
  for (let i = 0; i < 8; i++) {
    p.x = 200 + i * 0.12;
    p.t = (p.x - 188) / 24;
    road.place(p, eye, true);
    assert.ok(Math.abs(road.height - p.x * 0.125 - 2) < 1e-10);
    assert.equal(road.grade, 0.125);
  }
  assert.equal(calls(), 3);
  p.edge = -1;
  road.place(p, eye, true);
  assert.equal(calls(), 5);
  assert.ok(Math.abs(road.height - p.x * 0.125) < 1e-10);
  ground.relief.revision++;
  begin();
  road.place(p, eye, true);
  assert.equal(calls(), 7);
  assert.ok(Math.abs(road.height - p.x * 0.125 - 1) < 1e-10);
});
test("Perfil lejano · nunca interpola el coche activo, el cercano ni una discontinuidad de altura", () => {
  const { road, p, ground } = scene();
  ground.roadHeight = (v) => (v.x < 200.2 ? 3 : 12);
  p.t = 0.505;
  p.x = 188 + 24 * p.t;
  road.place(p, eye, true);
  assert.equal(road.height, 3);
  p.x += 0.12;
  p.t += 0.005;
  road.place(p, eye, true);
  assert.equal(road.height, 12);
  ground.roadHeight = () => 17;
  road.place(p, eye, false);
  assert.equal(road.height, 17);
  ground.roadHeight = () => 18;
  road.place(p, { x: 11, z: 0 }, true);
  assert.equal(road.height, 18);
});
