import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  streetGait,
  cycleLength,
  legLength,
  crossingGround,
} from "../apps/web/street-gait.ts";
import { Pedestrian } from "../apps/web/pedestrian.ts";
import { net } from "./network-fixture.ts";
import { pilarContact, pilarKerbs, pilarWalks } from "../core/pilar.ts";
import type { Patch } from "../core/surface.ts";
import { westSlab, westNode } from "../core/pilar-west.ts";
import { reinaSlab } from "../core/reina.ts";
import { SchoolCrossings } from "../core/school-crossings.ts";
import { at, frame } from "../core/light-frame.ts";
import { distance } from "../core/network.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";

test("Marcha · doble apoyo, contacto sin arrastre y rodilla sin hiperextensión", () => {
  let doubles = 0;
  let previous = streetGait(0, false, 1, 1);
  for (let n = 0; n < 12800; n++) {
    const d = n / 1000;
    const g = streetGait(d, true, 1, 1);
    let touches = 0;
    for (const side of ["left", "right"] as const) {
      const shoe = g[side],
        last = previous[side];
      const reach = Math.hypot(g.hip - shoe.ankleY, shoe.ankleZ);
      assert.ok(reach <= legLength - 0.0019 && reach > 0.61);
      const boot = Math.hypot(
        shoe.ankleZ - shoe.soleZ,
        shoe.ankleY - shoe.soleY,
      );
      assert.ok(Math.abs(boot - Math.hypot(0.046, 0.072)) < 1e-10);
      const air =
        shoe.soleY -
        Math.hypot(0.023 * Math.cos(shoe.pitch), 0.15 * Math.sin(shoe.pitch));
      assert.ok(air >= -1e-10 && air < 0.085);
      if (air < 1e-10) {
        touches++;
        if (n && Math.abs(last.soleY - 0.023) < 1e-10)
          assert.ok(Math.abs(shoe.soleZ - last.soleZ - 0.001) < 1e-8);
      }
      assert.ok(
        Math.abs(shoe.soleZ - last.soleZ) < 0.004 &&
          Math.abs(shoe.soleY - last.soleY) < 0.002,
      );
    }
    assert.ok(touches >= 1);
    if (touches === 2) doubles++;
    previous = g;
  }
  assert.ok(doubles > 1190 && doubles < 1330);
  assert.equal(cycleLength, 1.28);
});

test("Hoya · la suela conserva su posición en dos sentidos, trece pasos y los rebajes, incluso al cambiar de detalle", () => {
  const rig = new Pedestrian(0),
    mat = new T.Matrix4(),
    color = new T.Color();
  const height = (x: number, z: number) => net.height(x, z);
  let samples = 0,
    contacts = 0,
    onRamp = 0,
    maxDrift = 0,
    maxHeight = 0;
  for (const [j, w] of pilarWalks.entries()) {
    // Independent intersection with the actual kerb segment under the shoe.
    const line = pilarKerbs
      .map((k) => {
        const a = frame(k, w.axis);
        const b = frame(
          { x: k.x + k.tx * k.length, z: k.z + k.tz * k.length },
          w.axis,
        );
        return { a, b };
      })
      .filter(
        ({ a }) =>
          Math.abs(a.u - w.u) < 1 && Math.abs(Math.abs(a.q) - w.half) < 0.2,
      );
    const sim = new SchoolCrossings();
    const watch = at(w.u + 24, 0, w.axis);
    const prev: (T.Vector3 | undefined)[] = [];
    const directions = new Set<number>();
    let crossings = 0;
    for (let n = 0; n < 190 * 60 && crossings < 2; n++) {
      const time = n / 60;
      sim.tick(time, watch, [], []);
      const p = sim.walkers.find((p) => p.crossingNode === w.node);
      if (!p?.walking) continue;
      directions.add(Math.sign(Math.sin(p.yaw - w.axis.yaw)));
      const d = p.distanceWalked!;
      assert.ok(Math.abs(d - p.progress * 2 * (w.half + 0.82)) < 1e-9);
      const y = height(p.x, p.z) + (p.elevation ?? 0) + 0.018;
      const footing = crossingGround(p, height, y);
      assert.ok(footing);
      p.style = [5, 9, 1, 0, 7, 13, 2, 4, 3, 10, 8, 6, 12][j];
      rig.move(p, y, time, 0, n % 2 === 0, footing);
      rig.mesh.updateMatrixWorld(true);
      samples++;
      let soles = 0,
        touch = 0;
      for (let i = 0; i < rig.mesh.count; i++) {
        rig.mesh.getColorAt(i, color);
        if (color.getHex() !== 0xe4ddca) continue;
        rig.mesh.getMatrixAt(i, mat);
        const side = soles++;
        if (Math.abs(mat.elements[6]) > 1e-10) {
          prev[side] = undefined;
          continue;
        }
        const foot = new T.Vector3(0, -1, 0)
          .applyMatrix4(mat)
          .applyMatrix4(rig.mesh.matrixWorld);
        const { u, q } = frame(foot, w.axis);
        const segment = line.find(
          ({ a, b }) => a.q * q > 0 && (u - a.u) * (u - b.u) <= 0,
        );
        assert.ok(segment);
        const { a, b } = segment;
        const lip = a.q + ((b.q - a.q) * (u - a.u)) / (b.u - a.u);
        const depth = Math.abs(q) - Math.abs(lip);
        const patch: Patch = { material: "asphalt", height: 0 };
        pilarContact(foot, p.yaw, patch, 0.001);
        const paint = depth > -0.065 || (patch.paintShare ?? 0) > 0.5;
        const expected =
          height(foot.x, foot.z) +
          (depth >= 0
            ? w.node === westNode
              ? westSlab(u, depth)
              : reinaSlab(Math.abs(u - w.u), depth)
            : paint
              ? 0.018
              : 0.002);
        maxHeight = Math.max(maxHeight, Math.abs(foot.y - expected));
        if (depth > 0) onRamp++;
        if (prev[side]) {
          maxDrift = Math.max(maxDrift, foot.distanceTo(prev[side]!));
          contacts++;
        }
        prev[side] = foot;
        touch++;
      }
      assert.equal(soles, 2);
      assert.ok(touch > 0);
      if (p.progress === 1) {
        crossings++;
        prev.length = 0;
      }
    }
    assert.equal(directions.size, 2);
    assert.equal(crossings, 2);
  }
  console.log({ samples, contacts, onRamp, maxDrift, maxHeight });
  assert.ok(samples > 6400 && contacts > 6700 && onRamp > 1100);
  assert.ok(maxDrift < 1e-5 && maxHeight < 1e-5);
});

test("Ropa y brazos · giro opuesto a la pierna, malla continua y retirada al alejarse", () => {
  const actor = new Pedestrian(0);
  for (let style = 0; style < 15; style++) {
    const p = {
      x: 0,
      z: 0,
      yaw: 0,
      walking: true,
      progress: 0.4,
      style,
      distanceWalked: 0.32,
    };
    actor.move(p, 0, 0.4);
    const cloth = actor.mesh.children[0].children[0] as T.Mesh;
    assert.ok(cloth.visible && cloth.castShadow);
    const xyz = cloth.geometry.getAttribute("position");
    assert.ok(xyz.array.every(Number.isFinite));
    const normals = cloth.geometry.getAttribute("normal");
    const v = new T.Vector3();
    for (let i = 0; i < normals.count; i++) {
      assert.ok(
        Math.abs(v.fromBufferAttribute(normals, i).length() - 1) < 1e-5,
      );
    }
    const a = new T.Matrix4(),
      color = new T.Color();
    let hands = 0;
    for (let i = 0; i < actor.mesh.count; i++) {
      actor.mesh.getMatrixAt(i, a);
      actor.mesh.getColorAt(i, color);
      const [x, , z] = new T.Vector3().setFromMatrixPosition(a).toArray();
      if (color.getHex() === 0xe4ddca) assert.ok(x * z < 0);
      if (Math.abs(a.elements[0] - 0.035) < 1e-6 && Math.abs(x) > 0.2) {
        assert.ok(x * z > 0);
        hands++;
      }
    }
    assert.equal(hands, 2);
    actor.move(p, 0, 0.4, 0, false);
    assert.ok(!cloth.visible);
    actor.move(p, 0, 0.4);
    actor.prepare(true);
    actor.standby();
    assert.ok(!cloth.visible);
    actor.prepare(false);
  }
});

test("Siete Palmas · el peatón del frente comercial conserva los metros acumulados al cruzar el refugio", () => {
  const sim = new AvenueCrossings("mall");
  const watch = { x: 45249, z: 12045, yaw: 0 };
  let frames = 0,
    legs = 0,
    length = 0;
  let prev: (typeof sim.walkers)[number] | undefined;
  for (let i = 0; i < 1800; i++) {
    sim.tick(i / 60, watch, [], [], () => true);
    const p = sim.walkers[0];
    assert.ok(p);
    if (prev) {
      const step = p.distanceWalked! - prev.distanceWalked!;
      assert.ok(Math.abs(step - distance(p, prev)) < 1e-7);
      length += step;
      frames++;
    }
    prev = p;
    if (p.progress === 1 && ++legs === 3) break;
  }
  assert.equal(legs, 3);
  assert.ok(frames > 1700 && Math.abs(length - 34.26046) < 0.00001);
});

test("Siete Palmas · ambos pies llegan juntos al refugio, mantienen el apoyo en la espera y orientan el siguiente paso", async () => {
  const { boulevards, mallFoot } = await import("../core/mall.ts");
  const rig = new Pedestrian(0),
    mat = new T.Matrix4(),
    color = new T.Color();
  const height = (x: number, z: number) => net.height(x, z);
  let joins = 0,
    poses = 0,
    waits = 0,
    contacts = 0,
    drift = 0,
    vertical = 0,
    peakYaw = 0;
  for (let j = 0; j < 4; j++) {
    const sim = new AvenueCrossings("mall");
    const site =
      boulevards[2 * (j % 2)].crossings[j < 2 === (j % 2 === 0) ? 1 : 0];
    const watch = at(24, 0, site);
    let legs = 0;
    let before: (T.Vector3 | undefined)[] = [];
    let yaw: number | undefined;
    for (let i = 0; i < 8500 && legs < 6; i++) {
      sim.tick(i / 60, watch, [], [], () => true);
      const p = sim.walkers.find((p) => p.style === 3 + j);
      if (!p) {
        before = [];
        yaw = undefined;
        continue;
      }
      const y = height(p.x, p.z) + 0.018;
      rig.move(p, y, i / 60, 0, i % 2 === 0, crossingGround(p, height, y));
      rig.mesh.updateMatrixWorld(true);
      if (yaw !== undefined)
        peakYaw = Math.max(
          peakYaw,
          Math.abs(
            Math.atan2(
              Math.sin(rig.mesh.rotation.y - yaw),
              Math.cos(rig.mesh.rotation.y - yaw),
            ),
          ),
        );
      yaw = rig.mesh.rotation.y;
      poses++;
      let soles = 0,
        touch = 0;
      for (let k = 0; k < rig.mesh.count; k++) {
        rig.mesh.getColorAt(k, color);
        if (color.getHex() !== 0xe4ddca) continue;
        rig.mesh.getMatrixAt(k, mat);
        const side = soles++;
        if (Math.abs(mat.elements[6]) > 1e-10) {
          before[side] = undefined;
          continue;
        }
        const foot = new T.Vector3(0, -1, 0)
          .applyMatrix4(mat)
          .applyMatrix4(rig.mesh.matrixWorld);
        const h = height(foot.x, foot.z) + mallFoot(foot, p.leg!.boulevard!);
        vertical = Math.max(vertical, Math.abs(foot.y - h));
        if (before[side]) {
          drift = Math.max(drift, foot.distanceTo(before[side]!));
          contacts++;
        }
        before[side] = foot;
        touch++;
      }
      assert.equal(soles, 2);
      assert.ok(touch >= 1);
      if (!p.walking || p.progress === 1) assert.equal(touch, 2);
      if (!p.walking && legs % 3 === 2) waits++;
      if (p.progress === 1) {
        joins++;
        legs++;
      }
    }
    assert.equal(legs, 6);
  }
  console.log({ joins, poses, waits, contacts, drift, vertical, peakYaw });
  assert.ok(waits > 400 && poses > 13000 && contacts > 13000);
  assert.ok(drift < 1e-5 && vertical < 1e-5 && peakYaw < 0.025);
});
