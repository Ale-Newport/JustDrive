import test from "node:test";
import * as T from "three";
import { Pedestrian } from "../apps/web/pedestrian.ts";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { angle, distance } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
import {
  hillProfile,
  hillPoint,
  upperLine,
  upperRoute,
  hillSurvey,
  courtLayout,
  stepTotal,
  flights,
} from "../core/graderio.ts";
import { hillWalker } from "../core/hill-walker.ts";
import { northWalk } from "../core/norte-frame.ts";
import { Batch } from "../apps/web/world.ts";
import { schoolHill } from "../apps/web/graderio.ts";

test("Hoya · la escalera y los dos caminos de la plaza comparten los extremos de la cartografía", () => {
  const layers = Object.values(net.palmas!.layers).flat();
  const { stairs, route, walk, wall, court } = hillSurvey;
  for (const group of [stairs, route, walk]) {
    for (let i = 1; i < group.path.length; i++) {
      const coords = [...group.path[i - 1], ...group.path[i]];
      assert.ok(
        layers.some(
          (p) => p[1] === group.id && coords.every((x, j) => p[j + 2] === x),
        ),
      );
    }
  }
  assert.deepEqual(
    layers.find((p) => p[1] === court.id)?.slice(2),
    court.path.flat(),
  );
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/46_10")),
  );
  const edge = wall.flat();
  assert.ok(
    rows.some((r) => r.some((_, i) => edge.every((n, j) => n === r[i + j]))),
  );
  assert.deepEqual(stairs.path.at(-1), route.path[0]);
  assert.deepEqual(walk.path.at(-1), route.path.at(-1));
  assert.ok(distance(upperLine[0], northWalk.at(-1)!) < 1e-6);
  assert.ok(
    distance(northWalk[0], {
      x: stairs.path[0][0] / 10,
      z: stairs.path[0][1] / 10,
    }) < 1e-6,
  );
});

test("Hoya · se distingue la única medida del extremo occidental y los pares de sombras de la plaza", () => {
  const { fit, views } = hillSurvey;
  for (const key of ["u", "q", "seams"] as const)
    for (const [i, x] of fit[key].entries()) {
      if (x === null) continue;
      const lines = views.flatMap((v) => (v[key][i] ? [v[key][i]![0]] : []));
      assert.ok(
        lines.length >= 2 && Math.max(...lines) - Math.min(...lines) < 0.39,
      );
      assert.ok(lines.every((n) => Math.abs(x - n) < 0.39));
    }
  assert.equal(fit.seams.filter((n) => n !== null).length, 15);
  assert.equal(views.filter((v) => v.sides.every(Boolean)).length, 1);
  assert.equal(views.filter((v) => v.u[0]).length, 1);
  assert.equal(courtLayout.west, views[0].u[0]![0]);
  assert.ok(
    Math.abs((courtLayout.east + courtLayout.west) * 0.5 - courtLayout.centre) <
      0.05,
  );
});

test("Hoya · trazado de los descansillos y subida continua por las dos ramas sin saltos del terreno", () => {
  const { low, high, rise } = hillProfile(net);
  assert.equal(stepTotal, 28);
  assert.ok(
    Math.abs(high - low - stepTotal * rise) < 1e-6 &&
      rise > 0.17 &&
      rise < 0.19,
  );
  for (const f of flights) {
    for (let j = 0; j <= 64; j++) {
      const t = j / 64,
        p = hillPoint(f.x + f.dx * f.run * t, f.v + f.dv * f.run * t);
      const h = net.height(p.x, p.z);
      assert.ok(Math.abs(h - low - rise * (f.before + t * f.count)) < 1e-5);
    }
  }
  for (const chain of [upperLine, upperRoute]) {
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1],
        b = chain[i],
        d = distance(a, b);
      let last = net.height(a.x, a.z);
      for (let j = 1; j <= 256; j++) {
        const y = net.height(
          a.x + ((b.x - a.x) * j) / 256,
          a.z + ((b.z - a.z) * j) / 256,
        );
        const grade = ((y - last) * 256) / d;
        assert.ok(grade >= -0.00001 && grade < 0.11);
        last = y;
      }
    }
  }
  const b = new Batch(),
    props = new Batch(),
    walls: number[][] = [];
  schoolHill(
    b,
    props,
    net,
    () => true,
    (a) => walls.push(a),
  );
  assert.ok(walls.length >= 5 && props.lamps.length === 2);
  for (const mesh of [b, props]) {
    assert.ok(mesh.xyz.length > 4000 && mesh.xyz.every(Number.isFinite));
    assert.equal(mesh.rgb.length, mesh.xyz.length);
  }
});

test("Hoya · 268 apoyos durante una vuelta, sin deslizar el pie plantado ni estirar la rodilla más que la longitud de ambas piernas", () => {
  const pose = (i: number) => hillWalker(net, i * 0.49);
  const start = pose(0);
  let prev = start;
  for (let j = 0; j < 268; j++) {
    const side = j % 2 ? "right" : "left";
    const foot = (p: typeof start) => {
      const s = p.stride![side];
      return {
        ...at(s.u, s.q, p),
        y: net.height(p.x, p.z) + p.elevation! + s.h,
      };
    };
    const stance = foot(pose(j + 0.5));
    for (let k = 0; k < 32; k++) {
      const p = pose(j + k / 32),
        contact = foot(p);
      assert.ok(
        distance(prev, p) < 0.024 && Math.abs(angle(prev.yaw - p.yaw)) < 0.04,
      );
      assert.ok(
        distance(contact, stance) < 0.00001 &&
          Math.abs(contact.y - stance.y) < 0.00001,
      );
      const { left, right, cycle } = p.stride!;
      const hip =
        0.894 -
        0.058 * Math.min(1, Math.abs(left.h - right.h) * 3.2) -
        0.023 * Math.cos(4 * Math.PI * cycle);
      for (const s of [left, right])
        assert.ok(Math.hypot(s.u - 0.046, hip - 0.095 - s.h) < 0.892);
      prev = p;
    }
  }
  assert.ok(distance(prev, start) < 0.024 && distance(start, pose(268)) < 1e-6);
});

test("Hoya · la suela dibujada conserva el punto de apoyo al cambiar de detalle en cada escalón y en los giros de la rampa", () => {
  const person = new Pedestrian(0);
  const local = new T.Matrix4(),
    foot = new T.Vector3(),
    tint = new T.Color();
  for (let j = 0; j < 268; j++) {
    const stance = hillWalker(net, (j + 0.5) * 0.49);
    const target = j % 2 ? stance.stride!.right : stance.stride!.left;
    const p = at(target.u, target.q, stance);
    const h = net.height(stance.x, stance.z) + stance.elevation! + target.h;
    for (const k of [0, 0.25, 0.5, 0.75, 0.999]) {
      const t = (j + k) * 0.49,
        w = hillWalker(net, t);
      person.move(w, net.height(w.x, w.z) + w.elevation!, t, 0, k < 0.5);
      const { mesh } = person;
      mesh.updateMatrixWorld(true);
      let shoe = 0;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getColorAt(i, tint);
        if (tint.getHex() !== 0xe4ddca || shoe++ !== j % 2) continue;
        mesh.getMatrixAt(i, local);
        foot.set(0, -1, 0).applyMatrix4(local).applyMatrix4(mesh.matrixWorld);
        assert.ok(distance(p, foot) < 1e-5 && Math.abs(foot.y - h) < 1e-5);
      }
      assert.equal(shoe, 2);
    }
  }
});
