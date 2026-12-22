import { net } from "./load-network.mjs";
import { advance, cars, vehicle, step } from "../core/vehicle.ts";
import { wheelDegrees, steeringTorque } from "../core/steering.ts";
import { WheelLink } from "../core/hardware.ts";
import { gearSite } from "../core/gear-lesson.ts";
import { changeSite } from "../core/fondos.ts";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";

const cases = [];
for (const [street, { edge, t }] of [
  ["Hoya del Enamorado", gearSite(net)],
  ["Fondos del Segura", changeSite(net)],
]) {
  const start = net.point(edge, t, true);
  for (const [index, spec] of cars.entries()) {
    for (const rain of [false, true])
      for (const speed of [20, 30, 40])
        for (const sign of [-1, 1]) {
          const b = {
            device: "virtual",
            axis: true,
            input: 0,
            rest: 0.065,
            left: 0.96,
            end: -0.89,
            curve: 1,
            dead: 0,
            direct: true,
          };
          const pad = { id: b.device, axes: [b.rest], buttons: [], index: 0 };
          const link = new WheelLink();
          const c = vehicle(index, start);
          c.gear = 0;
          c.on = false;
          c.v = speed / 3.6;
          let moment = 0,
            maxAngle = 0,
            lateral = 0,
            yaw = 0,
            grade = 0,
            bank = 0,
            deviation = 0;
          for (let i = 0; i < 240; i++) {
            const time = i * step;
            // One full steering cycle in a straight section. No target trajectory
            // or feedback from the simulated lateral displacement.
            const angle = sign * 18 * Math.sin(Math.PI * time);
            pad.axes[0] =
              b.rest +
              ((angle < 0 ? b.rest - b.left : b.end - b.rest) * angle) / 450;
            const steer = link.read(b, [pad], 0);
            assert.equal(link.mode, "direct");
            const plane = net.contactPlane(c, edge, spec);
            advance(
              c,
              { steer, direct: true, brake: 0, gas: 0, hand: false, clutch: 1 },
              plane,
              rain,
              false,
              false,
              undefined,
              rain ? 2 : 0,
            );
            const measured = wheelDegrees(c, 900);
            assert.ok(Math.abs(measured - angle) < 1e-8);
            maxAngle = Math.max(Math.abs(measured), maxAngle);
            grade = Math.max(grade, Math.abs(plane.grade));
            bank = Math.max(bank, Math.abs(plane.bank));
            yaw = Math.max(yaw, Math.abs(c.spin));
            lateral = Math.max(lateral, Math.abs(c.ay));
            moment = Math.max(moment, Math.abs(steeringTorque(c, 900)));
            deviation = Math.max(
              deviation,
              Math.abs(
                (c.z - start.z) * Math.cos(start.yaw) -
                  (c.x - start.x) * Math.sin(start.yaw),
              ),
            );
            for (const tyre of c.tyres)
              assert.ok(
                Math.hypot(tyre.lateral, tyre.force) <=
                  tyre.load * tyre.grip + 1e-5,
              );
          }
          assert.ok(moment > 0 && Number.isFinite(moment));
          cases.push({
            street,
            edge,
            t,
            index,
            rain,
            speed,
            sign,
            maxAngle,
            moment,
            lateral,
            yaw,
            grade,
            bank,
            deviation,
          });
        }
  }
}
assert.equal(cases.length, 288);
mkdirSync(".cache", { recursive: true });
writeFileSync(".cache/wheel-sweep.json", JSON.stringify(cases, null, 2));
for (const street of new Set(cases.map((c) => c.street))) {
  for (const rain of [false, true]) {
    const rows = cases.filter((c) => c.street === street && c.rain === rain);
    const max = (key) => Math.max(...rows.map((r) => r[key])).toFixed(4);
    console.log(
      street,
      rain ? "2 mm" : "seco",
      rows.length,
      "casos",
      ["maxAngle", "moment", "lateral", "yaw", "deviation", "grade", "bank"]
        .map((k) => max(k))
        .join(" "),
    );
  }
}
