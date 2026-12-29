import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  frontages,
  garageOf,
  houseFront,
  housePaint,
  houseStyle,
  type Garage,
} from "../apps/web/house.ts";
import { wallLayout } from "../apps/web/street-wall.ts";
import { Batch } from "../apps/web/world.ts";

function front(
  key: number,
  width: number,
  height: number,
  whole = false,
  parked = false,
) {
  const b = new Batch(),
    layout = wallLayout(width, height, height),
    garage: Garage | undefined = parked
      ? garageOf(
          { ...houseStyle(key, 0), garage: true },
          layout,
          width,
          () => 0,
        )
      : undefined;
  if (parked) assert.ok(garage, `casa ${key} sin garaje`);
  houseFront(
    b,
    houseStyle(key, housePaint(key)),
    (x, y, out = 0) => [x, y, out],
    {
      width,
      ground: 0,
      top: height,
      street: 0,
      layout,
      ends: [0, 0],
      exterior: 1,
      index: key % 5,
      roomSeed: (key + 307) & 1023,
      entrance: false,
      trade: false,
      whole,
      garage,
      dx: 1,
      dz: 0,
    },
  );
  return { b, layout };
}
// Whether something of the wall is seen from the street at a point.
function covered(xyz: ArrayLike<number>, x: number, y: number) {
  for (let k = 0; k < xyz.length; k += 9) {
    const side = (i: number, j: number) =>
      (xyz[k + j] - xyz[k + i]) * (y - xyz[k + i + 1]) -
      (xyz[k + j + 1] - xyz[k + i + 1]) * (x - xyz[k + i]);
    const [a, b, c] = [side(0, 3), side(3, 6), side(6, 0)];
    if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) {
      const area =
        (xyz[k + 3] - xyz[k]) * (xyz[k + 7] - xyz[k + 1]) -
        (xyz[k + 4] - xyz[k + 1]) * (xyz[k + 6] - xyz[k]);
      if (Math.abs(area) > 1e-9) return true;
    }
  }
  return false;
}

test("las fachadas con huecos no dejan agujeros ni salen de la pared", () => {
  for (const [key, width, height] of [
    [3, 5.4, 6.2],
    [118, 8.7, 9.4],
    [407, 14.2, 12.6],
    [866, 6.1, 3.3],
    [951, 22.8, 18.7],
  ])
    for (const whole of [false, true]) {
      const { b } = front(key, width, height, whole),
        xyz = b.xyz;
      assert.ok(xyz.length > 0 && xyz.length % 9 === 0);
      assert.equal(b.rgb.length, xyz.length);
      for (let k = 0; k < xyz.length; k++) assert.ok(Number.isFinite(xyz[k]));
      // In a wall that crosses a tunnel the caller keeps the whole wall.
      if (!whole)
        for (let x = 0.137; x < width; x += 0.313)
          for (let y = 0.111; y < height; y += 0.287)
            assert.ok(
              covered(xyz, x, y),
              `casa ${key}: hueco en ${x.toFixed(2)}, ${y.toFixed(2)}`,
            );
      // Balconies and sills stand out less than the pavement is wide.
      for (let k = 2; k < xyz.length; k += 3) assert.ok(Math.abs(xyz[k]) < 1.3);
    }
});

test("la puerta del garaje deja la pared entera a su alrededor", () => {
  for (const [key, width, height] of [
    [3, 8.7, 3.2],
    [118, 8.7, 6.4],
    [407, 9.6, 9.6],
    [866, 12.4, 6.2],
  ])
    for (const whole of [false, true]) {
      const { b } = front(key, width, height, whole, true);
      for (const v of b.xyz) assert.ok(Number.isFinite(v));
      if (!whole)
        for (let x = 0.137; x < width; x += 0.213)
          for (let y = 0.111; y < height; y += 0.187)
            assert.ok(
              covered(b.xyz, x, y),
              `casa ${key}: hueco en ${x.toFixed(2)}, ${y.toFixed(2)}`,
            );
    }
  // Not on a slope, nor over the entrance.
  const house = { ...houseStyle(3, 0), garage: true },
    layout = wallLayout(8.7, 6.4, 6.4);
  assert.equal(
    garageOf(house, layout, 8.7, (t) => 0.2 * t),
    undefined,
  );
  const g = garageOf(house, layout, 8.7, () => 0)!;
  assert.ok(g.r < 8.7 / 2 - 1.2 || g.l > 8.7 / 2 + 1.2);
});

test("una manzana se reparte en casas que cubren todo su contorno", () => {
  const block = [
      { x: 0, y: 0 },
      { x: 62, y: 0 },
      { x: 62, y: 9 },
      { x: 0, y: 9 },
    ],
    seed = [...Array(99).keys()].find(
      (k) => frontages(block, 6.2, k).length > 4,
    )!;
  const list = frontages(block, 6.2, seed);
  assert.deepEqual(frontages(block, 6.2, seed), list);
  for (const [side, w] of [62, 9, 62, 9].entries()) {
    const own = list.filter((o) => o.side === side);
    assert.equal(own[0].from, 0);
    assert.ok(Math.abs(own.at(-1)!.to - w) < 1e-9);
    own.slice(1).forEach((o, k) => assert.equal(o.from, own[k].to));
    for (const o of own) assert.ok(o.to - o.from > 5 && o.to - o.from < 13);
  }
  // The house at each end has the same paint on its three sides.
  const at = (side: number) => list.filter((o) => o.side === side);
  assert.equal(at(1)[0].house, at(0).at(-1)!.house);
  assert.equal(at(1)[0].house, at(2)[0].house);
  assert.notEqual(at(0)[1].house, at(0)[2].house);
  // A tall block keeps its paint and a small house stays whole.
  assert.equal(new Set(frontages(block, 24, 5).map((o) => o.house)).size, 1);
  assert.ok(frontages(block, 24, 5).length > 4);
  assert.equal(
    frontages(
      block.map((p) => ({ x: p.x / 5, y: p.y })),
      6.2,
      seed,
    ).length,
    4,
  );
});

test("cada casa conserva su pintura y no todas son iguales", () => {
  const paints = new Set<number>();
  for (let key = 0; key < 1024; key++) {
    assert.equal(housePaint(key), housePaint(key));
    assert.deepEqual(houseStyle(key, 1), houseStyle(key, 1));
    paints.add(housePaint(key));
  }
  assert.ok(paints.size >= 12);
});

test("el revoco lleva su altura sobre la calle en cada vértice", () => {
  const { b } = front(951, 22.8, 18.7),
    g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(b.xyz, 3));
  assert.ok(b.plaster.bind(g));
  const wall = g.getAttribute("plaster");
  let painted = 0;
  for (let k = 0; k < wall.count; k++) {
    if (!wall.getW(k)) continue;
    painted++;
    assert.ok(Math.abs(wall.getX(k) / 100 - b.xyz[3 * k]) < 0.02);
    assert.ok(Math.abs(wall.getY(k) / 100 - 20 - b.xyz[3 * k + 1]) < 0.02);
  }
  assert.ok(painted > 100);
});
