import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  approaches,
  feriaArea,
  feriaMarks,
  feriaPaint,
  feriaRamp,
  feria,
  radial,
  kerb,
  ramp,
  openHalf,
  walkCuts,
  southernJoin,
} from "../core/feria.ts";
import { centralLip, at, frame } from "../core/light-frame.ts";
import {
  homeArea,
  homePaint,
  homeSite,
  northStrokes,
  signalStart,
} from "../core/home.ts";
import { offset } from "../core/parking.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { feriaMask } from "../apps/web/feria.ts";
import { homeMask } from "../apps/web/home-mask.ts";
import { Traffic } from "../core/traffic.ts";
import { distance } from "../core/network.ts";
import { cars } from "../core/vehicle.ts";
import { trafficModel, hullContact } from "../core/contact.ts";

const near = (x: number, y: number, epsilon = 1e-6) =>
  assert.ok(Math.abs(x - y) < epsilon, x + " ≠ " + y);
const edges = [20013, -20014, 30857, -222415];

test("La Feria conserva la procedencia de las franjas y sus intervalos interpolados", () => {
  const stripes = approaches.flatMap((a) => a.stripes);
  assert.deepEqual(
    ["MA", "2021", "2018", "model"].map(
      (k) => stripes.filter((s) => s.source === k).length,
    ),
    [22, 7, 1, 10],
  );
  assert.equal(stripes.filter((s) => s.partial).length, 5);
  assert.equal(
    approaches.flatMap((a) => a.bars).filter((s) => s.source !== "model")
      .length,
    4,
  );
  assert.equal(approaches[3].bars.length, 0);
  const tex = feriaMask();
  const { width: w, height: h, data } = tex.image;
  assert.ok(data);
  const read = (x: number, z: number) =>
    data[
      Math.floor(((x + 42) * w) / 80) + w * Math.floor(((z + 89) * h) / 136)
    ];
  for (const { a, b } of feriaMarks) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    assert.ok(read(x, z) > 200);
    assert.ok(feriaPaint({ x: x + feria.x, z: z + feria.z }));
  }
  tex.dispose();
});

test("Las 40 franjas dejan media huella en cada borde con dirección oblicua", () => {
  for (const a of approaches) {
    for (const { start, end, q, width } of a.stripes) {
      const u = (start + end) / 2;
      near(feriaArea(radial(a, u, q), a.yaw, 0.24, 1.3), 1);
      for (const side of [-1, 1]) {
        const p = radial(a, u, q + side * width * 0.5);
        const pose = { ...p, yaw: a.yaw + 0.37 };
        const wheel = net.contactPlane(offset(pose, -1, 1), edges[a.i], {
          base: 2,
          track: 2,
          tread: 0.22,
          staticFront: 0.5,
        }).patches![0];
        near(wheel.paintShare!, 0.5);
        near(wheel.height - (wheel.rise ?? 0), 0.0005);
        near(patchGrip(wheel, true), 0.525);
        near(feriaArea(p, pose.yaw, 0.18, 0.7), 0.5);
        near(
          feriaArea(radial(a, u, q + side * (width * 0.5 + 0.17)), a.yaw, 0.24),
          0,
        );
      }
    }
  }
});

test("Los ocho rebajes comparten cortes, apoyo, pendiente y cambio de material", () => {
  for (const a of approaches) {
    const u = a.station;
    for (const sign of [-1, 1]) {
      assert.ok(walkCuts(a).includes(u + sign * openHalf));
      near(ramp(a, u + sign * openHalf), 0.027);
      const tyre = (d: number, reverse = false) => {
        const patch: Patch = { height: 0, material: "asphalt" };
        feriaRamp(
          radial(a, u, kerb(a, u, sign) + sign * d),
          a.yaw + Math.PI * (reverse ? 1 : 0),
          patch,
          0.224,
          0.4,
          1.24,
        );
        return patch;
      };
      const lip = tyre(0);
      near(lip.pavingShare!, 0.5);
      // The outside of the tread is already over the drainage chamfer.
      assert.ok(lip.rise! < 0.0135 && lip.rise! > 0.0132);
      near(lip.bank!, -tyre(0, true).bank!);
      assert.ok(lip.bank! * sign > 0.07);
      near(tyre(0.48).rise!, 0.015);
      near(tyre(1.67).rise!, 0.075);
      assert.ok(tyre(2.52).rise! < 0.135 && tyre(2.52).rise! > 0.132);
      near(tyre(2.52).pavingShare!, 0.5);
      assert.equal(tyre(0.6).material, "paving");
      assert.equal(tyre(-0.36).rise, undefined);
      assert.equal(tyre(5.7).rise, undefined);
    }
  }
});

test("La línea continua de Hoya se une a la glorieta y a los paneles de cada sector", () => {
  const a = approaches[1],
    joint = frame(southernJoin, homeSite);
  near(signalStart, frame(southernJoin).u);
  near(northStrokes[0].a[0], joint.u);
  near(northStrokes[0].a[1], joint.q);
  for (const side of [-1, 1]) {
    const p = radial(a, a.end, kerb(a, a.end, side));
    near(frame(p).q, side * centralLip(signalStart, side), 0.002);
  }
  near(
    feriaArea(southernJoin, a.yaw, 0.2) + homeArea(southernJoin, a.yaw, 0.2),
    0.7,
    0.002,
  );
  assert.equal(northStrokes.length, 34);
  const maps = new Map<number, ReturnType<typeof homeMask>>();
  for (const { a, b } of northStrokes) {
    const u = (a[0] + b[0]) / 2,
      q = (a[1] + b[1]) / 2;
    const p = at(u, q, homeSite);
    assert.ok(homePaint(p));
    assert.ok(homeArea(p, p.yaw, 0.21) > 0.6);
    const id = Math.floor(p.z / 160) * 160;
    if (!maps.has(id)) maps.set(id, homeMask(id, 160));
    const tex = maps.get(id)!;
    const { width: w, data } = tex.image;
    const k =
      Math.floor((u - tex.userData.bounds.x) * 22) +
      w * Math.floor((q + 6.5) * 22);
    assert.ok(data && data[2 * k] > 200);
  }
  assert.equal(maps.size, 2);
  for (const map of maps.values()) map.dispose();
});

test("La cola de salida y el turismo que circula por la isleta conservan el paso", () => {
  const p = { x: feria.x, z: feria.z, yaw: 0, v: 0 };
  for (const seed of [2, 40]) {
    const sim = new Traffic(net, (seed % 3) + 1, seed);
    const seen = new Set<number>();
    for (let n = 0; n < 2700; n++) {
      if (n % 30 === 0) sim.populate(p);
      sim.tick(1 / 30, n / 30, p, 0);
      for (const [i, a] of sim.agents.entries()) {
        if (distance(p, a) > 18) continue;
        seen.add(a.slot ?? i);
        for (let j = i + 1; j < sim.agents.length; j++) {
          const b = sim.agents[j];
          if (distance(a, b) > 7) continue;
          assert.equal(
            hullContact(
              a,
              cars[trafficModel(a.slot ?? i)],
              b,
              cars[trafficModel(b.slot ?? j)],
            ),
            undefined,
            "semilla " + seed + " paso " + n,
          );
        }
      }
    }
    assert.ok(seen.size >= 3);
  }
});
