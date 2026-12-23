import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/alferez-walk.json";
import {
  alferez,
  alferezMarks,
  alferezGrates,
  alferezPavement,
  alferezWalk,
  alferezContact,
  alferezArea,
  westAxis,
  eastAxis,
  northAxis,
  stopLine,
  stopHalf,
} from "../core/alferez.ts";
import { alferezLane, mergeGap, oppositeSlip } from "../core/alferez-lanes.ts";
import { at, frame } from "../core/light-frame.ts";
import { stopGap } from "../core/junction-lesson.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { offset } from "../core/parking.ts";
import { bodyCenter } from "../core/contact.ts";
import { patchGrip, type Patch } from "../core/surface.ts";
import { Formation } from "../core/formation.ts";

const near = (x: number, y: number, tol = 1e-6) =>
  assert.ok(Math.abs(x - y) < tol, JSON.stringify({ x, y }));
test("Alférez · medidas independientes, recorte del paso y cobertura de pintura a ambos lados de cada borde", () => {
  assert.deepEqual(
    survey.walks.map((w) => [w.matches, w.bars.length]),
    [
      [20, 2],
      [10, 2],
      [7, 2],
      [1, 0],
    ],
  );
  assert.equal(alferezMarks.length, 884);
  let j = 0;
  for (const [i, s] of alferez.stripes.entries()) {
    for (const stripe of survey.walks[i].stripes) {
      const { a, b, width } = alferezMarks[j++];
      const read = ([x, z]: number[]) =>
        frame({ x: x + alferez.x, z: z + alferez.z }, s);
      const start = read(a),
        end = read(b);
      near(start.q, stripe.q);
      near(end.q, stripe.q);
      near(width, stripe.width);
      assert.ok(
        start.u > stripe.start - 0.001 &&
          end.u < stripe.end + 0.001 &&
          end.u - start.u > 0.4,
      );
      const u = (start.u + end.u) * 0.5;
      for (const side of [-1, 1]) {
        const atEdge = (d: number) =>
          alferezArea(
            at(u, stripe.q + side * (width * 0.5 + d), s),
            s.yaw,
            0.2,
          );
        near(atEdge(-0.1), 1);
        near(atEdge(0), 0.5);
        near(atEdge(0.1), 0);
      }
    }
  }
  assert.ok(Math.abs(survey.paving[0].pitch - survey.paving[1].pitch) < 0.02);
});

test("Alférez · el STOP usa la esquina más adelantada y el borde próximo en los doce modelos", () => {
  const bar = survey.walks[0].bars[0],
    s = alferez.stripes[0];
  for (const q of [-3, 0, 3])
    near(frame(at(bar.b + q * bar.m, q, s), stopLine).u, 0);
  for (const [i, spec] of cars.entries())
    for (const delta of [-0.21, 0, 0.2]) {
      const c = vehicle(i, {
        ...at(-4.3, 0.5, stopLine),
        yaw: northAxis.yaw + delta,
      });
      const centre = bodyCenter(c, spec);
      const corners = [-1, 1].map(
        (side) =>
          frame(
            offset(centre, spec.length / 2, (side * spec.width) / 2),
            stopLine,
          ).u,
      );
      near(stopGap(c), -Math.max(...corners) - stopHalf);
      Object.assign(c, at(stopGap(c), 0, { ...c, yaw: stopLine.yaw }), {
        yaw: northAxis.yaw + delta,
      });
      near(stopGap(c), 0);
    }
});

test("Alférez · apoyo centrado y mixto en las dos orillas de las 31 rejillas", () => {
  assert.equal(alferezGrates.length, 31);
  for (const { a, b, width } of alferezGrates) {
    const origin = {
      x: alferez.x + (a[0] + b[0]) / 2,
      z: alferez.z + (a[1] + b[1]) / 2,
      yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
    };
    const patch = (q: number) => {
      const p: Patch = { height: 0, material: "asphalt" };
      alferezContact(offset(origin, 0, q), origin.yaw, p);
      return p;
    };
    const full = patch(0),
      asphalt = patch(0.31);
    near(full.drainShare!, 1);
    near(full.rise!, -0.008);
    assert.equal(asphalt.drainShare, undefined);
    for (const side of [-1, 1]) {
      const edge = patch((side * width) / 2);
      near(edge.drainShare!, 0.5);
      near(edge.rise!, -0.004);
      near(edge.bank!, side * 0.04);
      assert.ok(
        patchGrip(full, true) < patchGrip(edge, true) &&
          patchGrip(edge, true) < patchGrip(asphalt, true),
      );
    }
  }
});

test("Alférez · continuidad al cambiar la normal más próxima detrás del rebaje noreste", () => {
  const s = alferez.stripes[0];
  const centre = alferezWalk[1].find(
    (p) => Math.abs(frame(p, s).u) < 0.04 && frame(p, s).q > 10,
  )!;
  const pose = { ...centre, yaw: Math.atan2(centre.nz, centre.nx) };
  for (let i = -9; i <= 9; i++) {
    let prior = 0;
    for (let j = -22; j <= 390; j++) {
      const patch: Patch = { height: 0, material: "asphalt" };
      alferezContact(offset(pose, j / 100, i * 0.1), pose.yaw, patch);
      const h = patch.rise ?? 0;
      assert.ok(
        Math.abs(h - prior) < 0.006,
        JSON.stringify({ i, j, h, prior }),
      );
      prior = h;
    }
  }
});

test("La Feria · firme sin el escalón entre peraltes de Alférez en la zona del giro", () => {
  const formation = new Formation(net);
  const previous = (x: number, z: number) =>
    formation.height(x, z, net.groundHeight(x, z));
  const height = (x: number, z: number) => net.height(x, z);
  let count = 0;
  const stats = [previous, height].map(() => ({
    maxSlope: 0,
    maxTwist: 0,
    above: 0,
    clipped: 0,
  }));
  for (let i = -180; i <= 180; i++)
    for (let j = -180; j <= 180; j++) {
      const x = alferez.x + i / 4,
        z = alferez.z + j / 4,
        d = Math.hypot(i, j) / 4;
      if (d > 45 || !alferezPavement(alferez.ways[0], { x, z })) continue;
      count++;
      if (d === 45) near(height(x, z), previous(x, z));
      if (d <= 22) near(height(x, z), net.groundHeight(x, z));
      for (const [k, h] of [previous, height].entries()) {
        const stat = stats[k];
        const slope =
          2 *
          Math.hypot(
            h(x + 0.25, z) - h(x - 0.25, z),
            h(x, z + 0.25) - h(x, z - 0.25),
          );
        stat.maxSlope = Math.max(stat.maxSlope, slope);
        if (slope > 0.15) stat.above++;
        for (const { yaw } of [northAxis, westAxis, eastAxis]) {
          const sample = (u: number, q: number) => {
            const a = at(u, q, { x, z, yaw });
            return h(a.x, a.z);
          };
          const t =
            Math.abs(
              sample(1.3, -0.77) +
                sample(-1.3, 0.77) -
                sample(1.3, 0.77) -
                sample(-1.3, -0.77),
            ) / 4;
          stat.maxTwist = Math.max(stat.maxTwist, t);
          if (t > 0.045) stat.clipped++;
        }
      }
    }
  if (process.env.GRADE_REPORT) console.log({ count, stats });
  assert.ok(
    count > 24000 && stats[0].maxSlope > 0.45 && stats[0].clipped > 2000,
  );
  assert.ok(
    stats[1].maxSlope < 0.18 &&
      stats[1].maxTwist < 0.021 &&
      stats[1].clipped === 0,
  );
});

test("La Feria · cola en la curva y al incorporarse al sur, semillas 52 y 116", () => {
  function approach(edge: number, metres: number) {
    const lane = alferezLane(net, edge, 56421)!;
    const [entry, exit] = lane.edges;
    lane.index = metres > exit.length ? 0 : 1;
    const segment = lane.edges[lane.index];
    const t = 1 - (metres - (lane.index ? 0 : exit.length)) / segment.length;
    return {
      ...segment.position(t),
      edge: segment.edge,
      t,
      v: 0,
      lane,
      next: segment.next,
    };
  }
  const turning = approach(-20004, 10.2),
    queue = approach(-20004, 16.75),
    through = approach(56680, 16.75);
  assert.ok(mergeGap(queue, [turning]) < 3.1);
  assert.ok(mergeGap(through, [turning]) < 3.1);
  assert.ok(oppositeSlip(turning, -56421));
  assert.ok(!oppositeSlip(through, -56421));
  assert.ok(!oppositeSlip(queue, -56421));
  assert.equal(mergeGap(turning, [through, queue]), Infinity);
  assert.equal(mergeGap(through, [queue]), Infinity);
  assert.ok(mergeGap(approach(-20004, 14.4), [through]) < 3.1);
});
