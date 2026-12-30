// node --import tsx tools/emergency-wake.mjs
// Same map and contact model as the game. Compare the 10 Hz incident
// to the actual 30 Hz strips and an independent 120 Hz reference.
import assert from "node:assert/strict";
import { net } from "../tests/network-fixture.ts";
import { cars, advance, step, vehicle } from "../core/vehicle.ts";
import { bodyCenter } from "../core/contact.ts";
import { at } from "../core/light-frame.ts";
import { WheelWake } from "../core/wheel-wake.ts";
import { ReplayWake } from "../apps/web/replay-wake.ts";
// --tunnels adds a stop across each mouth, in the mapped direction.
// --following runs the eight portals behind a moving car, with a
// steering correction straddling the start of braking.
const following = process.argv.includes("--following");
const tunnels = following || process.argv.includes("--tunnels");
const depths = following ? [0, 0.8, 1.5, 2.4, 3] : [0, 3];
function leader(start, t) {
  const edge = net.head[net.to(start)];
  assert.ok(net.gc23.byEdge.has(edge));
  assert.equal(net.to(start), net.from(edge));
  const until = net.len(start) * (1 - t);
  // Turn along the tangent of a quadratic transition, so the actor's
  // rear axle cannot jump sideways at the polyline vertex.
  const blend = 14;
  const a = net.point(start, 1 - blend / net.len(start), true);
  const b = net.point(start, 1, true);
  const c = net.point(edge, blend / net.len(edge), true);
  return (time) => {
    const v = 12;
    const d = 16 + v * time - until;
    const road = d < 0 ? start : edge;
    const fraction = (d < 0 ? 1 : 0) + d / net.len(road);
    assert.ok(fraction >= 0 && fraction <= 1);
    const pose = net.point(road, fraction, true);
    if (Math.abs(d) < blend) {
      const t = (d + blend) / (2 * blend),
        s = 1 - t;
      const at = (k) => s * s * a[k] + 2 * s * t * b[k] + t * t * c[k];
      const tangent = (k) => s * (b[k] - a[k]) + t * (c[k] - b[k]);
      pose.x = at("x");
      pose.z = at("z");
      pose.yaw = Math.atan2(tangent("z"), tangent("x"));
    }
    return { ...pose, edge: road, slot: 2, v };
  };
}
const round = (x) => Number(x.toFixed(5));
function stats(v) {
  assert.ok(v.length);
  v.sort((a, b) => a - b);
  return {
    samples: v.length,
    mean: round(v.reduce((a, b) => a + b) / v.length),
    p95: round(v[Math.ceil(0.95 * v.length) - 1]),
    max: round(v.at(-1)),
  };
}
function pass(start, t, index, mm, diffs) {
  const motorway = net.gc23.byEdge.get(start);
  let minExposure = 1,
    maxExposure = 0;
  const ahead = following ? leader(start, t) : undefined;
  let gap = Infinity,
    peakSteer = 0,
    offset = 0;
  const spec = cars[index],
    c = vehicle(index, net.point(start, t, true));
  c.v = 50 / 3.6;
  c.gear = 0;
  for (const w of c.tyres) w.omega = c.v / spec.wheel;
  const live = new WheelWake(),
    full = new WheelWake();
  const incident = {
    edge: start,
    time: 3.2,
    kind: "belt",
    note: "",
    grade: "L",
    frames: [],
  };
  const replay = new ReplayWake(net, incident);
  let edge = start,
    atBrake,
    initial,
    abs = 0,
    stop,
    frames = 0;
  const roadName = net.way(edge)[1],
    touched = new Set();
  for (let i = 0; i < 1200; i++) {
    const time = i * step;
    const input = {
      steer:
        following && i >= 360 && i < 432
          ? (index % 2 ? -1 : 1) *
            0.04 *
            Math.sin((2 * Math.PI * (i - 360)) / 72)
          : 0,
      clutch: 1,
      brake: i >= 384 ? 1 : 0,
      gas: 0,
      hand: false,
    };
    const actors = ahead ? [ahead(time)] : [];
    if (ahead) {
      const centre = bodyCenter(c, spec);
      const car = actors[0];
      gap = Math.min(gap, Math.hypot(car.x - centre.x, car.z - centre.z));
      peakSteer = Math.max(peakSteer, Math.abs(c.wheel));
    }
    if (i === 384) {
      atBrake = c.dist;
      initial = c.v * 3.6;
    }
    if (i % 4 === 0) {
      const near = net.nearest(c, 14, false, edge);
      if (motorway) {
        // The OSM axis can run several metres from our right lane.
        // Check the latter directly and stay on this carriageway.
        assert.ok(net.gc23.byEdge.has(near.edge));
        const right = net.point(near.edge, near.t, true);
        offset = Math.max(offset, Math.hypot(right.x - c.x, right.z - c.z));
        assert.ok(offset < 1.9, JSON.stringify({ start, index, mm, offset }));
      } else {
        assert.ok(near.edge && near.d < 3.0);
        assert.equal(net.way(near.edge)[1], roadName);
      }
      edge = near.edge;
      touched.add(edge);
    }
    const road = net.contactPlane(c, edge, spec);
    if (motorway) {
      for (const wheel of road.patches) {
        minExposure = Math.min(minExposure, wheel.rain);
        maxExposure = Math.max(maxExposure, wheel.rain);
      }
    }
    if (mm) {
      live.step(net, c, edge, road, time, i % 4 ? undefined : actors);
      full.step(net, c, edge, road, time, actors);
      if (!(i % 12)) {
        incident.frames.push({
          time,
          car: structuredClone(c),
          actors,
          controls: {
            input,
            edge,
            turn: 0,
            lights: true,
            high: false,
            fog: false,
            wiper: true,
            belt: true,
          },
        });
        replay.show(frames++);
        const origin = bodyCenter(c, spec);
        if (i >= 384)
          for (const side of [-0.5, 0.5])
            for (let j = 0; j <= 16; j++)
              for (const band of [-0.6, -0.3, 0, 0.3, 0.6]) {
                const p = at(
                  -spec.base * 0.5 - 0.3 - j * 0.25,
                  spec.track * side + spec.tread * band,
                  origin,
                );
                const h = net.roadHeight(p, edge);
                const a = replay.film.sample(p.x, p.z, h),
                  b = live.sample(p.x, p.z, h),
                  d = full.sample(p.x, p.z, h);
                if (!Math.max(a, b, d)) continue;
                diffs[0].push(Math.abs(a - b) * 100);
                diffs[1].push(Math.abs(a - d) * 100);
              }
      }
    }
    advance(
      c,
      input,
      road,
      !!mm,
      true,
      false,
      undefined,
      mm,
      undefined,
      mm ? live : undefined,
    );
    if (c.abs && i >= 384) abs++;
    if (i >= 384 && Math.abs(c.v) < 0.02 && Math.abs(c.side) < 0.02) {
      stop ??= i;
      if (i - stop >= 24) break;
    } else stop = undefined;
  }
  assert.ok(stop !== undefined && c.dist > atBrake && Math.abs(c.v) < 0.02);
  if (motorway) {
    assert.ok(
      touched.size === 2 && minExposure < 0.68 && maxExposure === 1,
      JSON.stringify({
        start,
        index,
        mm,
        minExposure,
        maxExposure,
        edges: [...touched],
      }),
    );
    const [a, b] = touched;
    assert.notEqual(
      net.gc23.byEdge.get(a).covered,
      net.gc23.byEdge.get(b).covered,
    );
  }
  if (ahead) assert.ok(gap > 6 && peakSteer > 0);
  return {
    ...(ahead
      ? {
          minCentresM: round(gap),
          maxOffsetM: round(offset),
          maxSteerRad: round(peakSteer),
        }
      : {}),
    ...(motorway ? { exposure: [round(minExposure), round(maxExposure)] } : {}),
    index,
    car: spec.name,
    mm,
    edges: [...touched],
    kmhAtBrake: round(initial),
    distanceM: round(c.dist - atBrake),
    seconds: round((stop - 383) * step),
    absSteps: abs,
    totalM: round(c.dist),
  };
}
const result = [];
for (const [start, t] of [
  [20018, 0.19],
  [19417, 0.65],
  ...(tunnels
    ? [
        [56649, 0.817],
        [208421, 0.544],
        [208467, 0.785],
        [208424, 0.225],
        [7892, 0.635],
        [208422, 0.676],
        [208466, 0.651],
        [208423, 0.61],
      ]
    : []),
]) {
  const section = net.gc23.byEdge.get(start);
  if (following && !section) continue;
  const diffs = [[], []],
    trials = [];
  for (const index of cars.keys())
    for (const mm of depths) {
      const trial = pass(start, t, index, mm, diffs);
      if (mm) {
        assert.ok(trial.absSteps > 0);
        // Compare dry to heavy rain, as in --tunnels. Individual ABS
        // cycles can change the order of the intermediate stopping distances.
        if (mm === 3) {
          const dry = trials.at(1 - depths.length);
          assert.equal(dry.index, trial.index);
          assert.ok(
            dry.distanceM < trial.distanceM,
            JSON.stringify([dry, trial]),
          );
        }
      }
      trials.push(trial);
    }
  for (const diff of diffs) {
    const { samples, mean, p95, max } = stats(diff);
    assert.ok(
      samples > (section ? 38000 : 45000) &&
        mean < 0.08 &&
        p95 < 0.3 &&
        max < 1,
      JSON.stringify({ start, samples, mean, p95, max }),
    );
  }
  result.push({
    start,
    t,
    street: section
      ? "GC-23 · " + (section.covered ? "salida" : "entrada")
      : net.way(start)[1],
    trials,
    replay10vsLive30pp: stats(diffs[0]),
    replay10vsFull120pp: stats(diffs[1]),
  });
}
console.log(JSON.stringify(result, null, 2));
