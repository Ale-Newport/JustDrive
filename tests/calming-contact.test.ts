import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { at } from "../core/light-frame.ts";
import {
  devicePatch,
  lift,
  profileContact,
  type Device,
} from "../core/calming.ts";
import { patchGrip } from "../core/surface.ts";
import { cars } from "../core/vehicle.ts";
import { patchHalfLength } from "../core/paint-area.ts";

const all = [...net.devices.nodes.values()];
test("Los cuatro márgenes recuperados no cruzan intersecciones y comparten el relieve de la misma vía", () => {
  const extra: number[] = [];
  for (const [key, list] of net.devices.edges) {
    for (const d of list) {
      if (net.from(key) === d.node || net.to(key) === d.node) continue;
      for (const sign of [-1, 1]) {
        const arm = [...net.devices.edges].find(
          ([k, devices]) =>
            k !== key &&
            devices.includes(d) &&
            [net.from(k), net.to(k)].includes(net.from(sign * key)),
        );
        if (!arm) continue;
        extra.push(d.id);
        assert.equal(net.way(key)[0], net.way(arm[0])[0]);
        const joined = net.node(net.from(sign * key));
        const links = [...net.near(joined.x, joined.z, 1)].filter((k) =>
          [net.from(k), net.to(k)].includes(net.from(sign * key)),
        );
        assert.equal(links.length, 2);
        for (let i = 0; i < cars.length; i++) {
          const pose = { ...joined, yaw: net.segment(sign * key).yaw };
          const wheel = (edge: number) =>
            net
              .contactPlane(pose, edge, cars[i])
              .patches?.map((p) => p.rise ?? 0);
          assert.deepEqual(wheel(key), wheel(arm[0]));
        }
      }
    }
  }
  assert.deepEqual(
    extra.sort((a, b) => a - b),
    [3709344666, 14188737183, 12099639982, 12099639983].sort((a, b) => a - b),
  );
  assert.equal(net.devices.omitted.size, 13);
  assert.equal(net.devices.omitted.get(11494503119), "arms");
  assert.equal(net.devices.omitted.get(301959673), "junction");
  assert.equal(net.devices.omitted.get(4315508125), "margin");
});
function sampled(
  d: Device,
  u: number,
  heading: number,
  tread: number,
  scale: number,
) {
  const n = 160;
  const x = patchHalfLength(tread / 2, scale) * Math.cos(heading);
  const z = (tread / 2) * Math.sin(heading);
  let h = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      h += lift(d, u + x * ((2 * i + 1) / n - 1) + z * ((2 * j + 1) / n - 1));
  return h / (n * n);
}
test("Altura y pendiente sobre mesetas, lomos, bandas y resaltos coinciden con la integral de contacto", () => {
  for (const kind of ["table", "hump", "rumble_strip", "bump"]) {
    const d = all.find((p) => p.kind === kind)!;
    for (const heading of [0, 0.001, 0.36, 0.78, Math.PI / 2, Math.PI + 0.21])
      for (const scale of [0.7, 1.3])
        for (const u of [
          0,
          d.half - 0.02,
          d.half + 0.03,
          kind === "table" ? d.top : 0.07,
        ]) {
          const f = (t: number) => profileContact(d, t, heading, 0.225, scale);
          const { height, slope } = f(u);
          assert.ok(
            Math.abs(sampled(d, u, heading, 0.225, scale) - height) < 0.000003,
            [kind, heading, u, height].join(" "),
          );
          assert.ok(
            Math.abs(
              (f(u + 0.000001).height - f(u - 0.000001).height) / 0.000002 -
                slope,
            ) < 0.00001,
          );
          assert.ok(Math.abs(height - f(-u).height) < 1e-10);
          assert.ok(Math.abs(slope + f(-u).slope) < 1e-10);
        }
  }
});
test("Manuel de Falla reparte la adherencia entre pintura y asfalto y conserva la exposición de la rueda", () => {
  const d = net.devices.edges.get(20933)![0],
    q = d.stripes[3];
  const wheel = (u: number, v: number, steer = 0, scale = 1) =>
    devicePatch(
      [d],
      at(u, v, d),
      d.yaw,
      { height: 0, material: "asphalt", rain: 0.8 },
      0.2,
      steer,
      scale,
    );
  for (const angle of [0, 0.46, Math.PI / 2]) {
    const p = wheel(0, q + 0.25, angle);
    assert.ok(Math.abs(p.paintShare! - 0.5) < 1e-8);
    assert.equal(p.rain, 0.8);
    assert.ok(
      Math.abs(patchGrip(p, true) - (0.915 * 0.2 + 0.525 * 0.8)) < 1e-7,
    );
  }
  assert.ok(
    wheel(d.top + 0.03, q, 0, 1.3).paintShare! >
      wheel(d.top + 0.03, q, 0, 0.7).paintShare!,
  );
  assert.ok(wheel(-d.half, q).grade! > 0);
  assert.ok(wheel(d.half, q).grade! < 0);
});
