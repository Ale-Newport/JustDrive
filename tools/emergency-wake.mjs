// node --import tsx tools/emergency-wake.mjs
// Same map and contact model as the game. Compare the 10 Hz incident
// to the actual 30 Hz strips and an independent 120 Hz reference.
import assert from "node:assert/strict";
import { net } from "../tests/network-fixture.ts";
import { cars, advance, step, vehicle } from "../core/vehicle.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { at } from "../core/light-frame.ts";
import { WheelWake } from "../core/wheel-wake.ts";
import { ReplayWake } from "../apps/web/replay-wake.ts";
// --tunnels adds a stop across each mouth, in the mapped direction.
// --following runs the eight portals behind a moving car, with a
// steering correction straddling the start of braking.
// --merge adds a second car and variable speeds. --matched compares
// the two intermediate films from a common state at pedal application.
const merge = process.argv.includes("--merge");
// --yaw-routes repeats both steering signs at each entrance and exit.
// Zoom in on the outlier at the southbound Escaleritas entrance, or
// exercise all the car specifications at every portal.
const band = process.argv.includes("--yaw-band");
const fleet = process.argv.includes("--yaw-fleet");
assert.ok(!(band && fleet), "Elige la banda o la flota por separado");
const sweep = band || fleet || process.argv.includes("--yaw-routes");
const yaw = sweep || process.argv.includes("--yaw");
const effects = yaw || process.argv.includes("--effects");
const pressure = effects || process.argv.includes("--pressure");
const matched = pressure || process.argv.includes("--matched");
const following = merge || matched || process.argv.includes("--following");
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
  function position(distance) {
    const d = distance - until;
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
    return { ...pose, edge: road };
  }
  if (!merge)
    return (time) => [{ ...position(16 + 12 * time), slot: 2, v: 12 }];
  // A pair of independently moving cars. One follows the right lane
  // while a second one returns from the left over 3.2 s. The quintic
  // joins both lanes with zero lateral velocity and acceleration.
  function point(time, slot) {
    if (slot === 2)
      return position(15.8 + 13.7 * time + 1.6 * (1 - Math.cos(time)));
    const road = position(9.4 + 13.65 * time + 1.1 * Math.sin(time));
    const a = Math.min(1, Math.max(0, time / 3.2));
    const shift = -3.2 * (1 - a ** 3 * (10 + a * (-15 + 6 * a)));
    return { ...road, ...at(0, shift, road) };
  }
  return (time) =>
    [2, 4].map((slot) => {
      // Differentiate the offset path, including the rotation of its
      // normal on a bend. Independent of the selected sampling rate.
      const dt = 0.005;
      const p = point(time, slot),
        left = point(time - dt, slot),
        right = point(time + dt, slot);
      const dx = (right.x - left.x) / (2 * dt),
        dz = (right.z - left.z) / (2 * dt),
        v = Math.hypot(dx, dz);
      const ax = (right.x - 2 * p.x + left.x) / dt ** 2,
        az = (right.z - 2 * p.z + left.z) / dt ** 2;
      const wheel = Math.atan(
        (cars[trafficModel(slot)].base * (dx * az - dz * ax)) / v ** 3,
      );
      assert.ok(v > 10 && v < 17 && Math.abs(wheel) < 0.2);
      return { ...p, yaw: Math.atan2(dz, dx), slot, v, wheel };
    });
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
function pass(
  start,
  t,
  index,
  mm,
  diffs,
  pedal = 1,
  integrate = advance,
  steerSign = index % 2 ? -1 : 1,
) {
  const motorway = net.gc23.byEdge.get(start);
  let minExposure = 1,
    maxExposure = 0;
  const ahead = following ? leader(start, t) : undefined;
  let clearance = Infinity,
    between = Infinity,
    gap = Infinity,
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
  let waterImpulse = 0,
    liftImpulse = 0;
  const releases = [0, 0, 0, 0];
  const last = [false, false, false, false];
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
          ? steerSign * 0.04 * Math.sin((2 * Math.PI * (i - 360)) / 72)
          : 0,
      clutch: 1,
      brake: i >= 384 ? pedal : 0,
      gas: 0,
      hand: false,
    };
    const actors = ahead ? ahead(time) : [];
    if (ahead) {
      const centre = bodyCenter(c, spec);
      for (const car of actors) {
        gap = Math.min(gap, Math.hypot(car.x - centre.x, car.z - centre.z));
        clearance = Math.min(
          clearance,
          hullDistance(centre, spec, car, cars[trafficModel(car.slot)]),
        );
      }
      if (merge)
        between = Math.min(
          between,
          hullDistance(
            actors[0],
            cars[trafficModel(2)],
            actors[1],
            cars[trafficModel(4)],
          ),
        );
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
      // Only the live 30 Hz wake enters the integrator. The 10 and
      // 120 Hz comparisons are separate from the pressure experiment.
      if (!pressure) full.step(net, c, edge, road, time, actors);
      if (!pressure && !(i % 12)) {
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
    integrate(
      c,
      input,
      road,
      !!mm && (!matched || i >= 384),
      true,
      false,
      undefined,
      matched && i < 384 ? 0 : mm,
      undefined,
      mm && (!matched || i >= 384) ? live : undefined,
    );
    if (i >= 384) {
      if (c.abs) abs++;
      for (let j = 0; j < 4; j++) {
        waterImpulse += c.tyres[j].waterDrag * step;
        liftImpulse += c.tyres[j].waterLoad * step;
        const open = c.tyres[j].valve === -1;
        if (open && !last[j]) releases[j]++;
        last[j] = open;
      }
    }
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
  if (ahead)
    assert.ok(
      gap > 6 && peakSteer > 0 && clearance > 1 && between > 1,
      JSON.stringify({ start, index, mm, gap, clearance, between }),
    );
  return {
    ...(ahead
      ? {
          minCentresM: round(gap),
          minClearanceM: round(clearance),
          ...(merge ? { minTrafficClearanceM: round(between) } : {}),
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
    ...(pressure
      ? { pedal, waterNs: round(waterImpulse), liftNs: round(liftImpulse) }
      : {}),
    absSteps: abs,
    releases,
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
  if (pressure && !sweep && start !== 208424) continue;
  if (band && start !== 56649) continue;
  const section = net.gc23.byEdge.get(start);
  if (following && !section) continue;
  const diffs = [[], []],
    trials = [];
  if (effects) {
    const { separate } = await import("./brake-effects.mjs");
    const indices = fleet
      ? [...cars.keys()]
      : sweep && !band && start === 208424
        ? [2, 8, 10]
        : [2];
    const pedals = band
      ? Array.from({ length: 33 }, (_, i) => (312 + i) / 400)
      : sweep
        ? [0.82, 1]
        : [0.5, 0.74, 0.82, 1];
    for (const index of indices) {
      for (const steerSign of sweep ? [1, -1] : [1]) {
        const trial = (mm, pedal, integrate) =>
          pass(start, t, index, mm, diffs, pedal, integrate, steerSign);
        for (const pedal of pedals) {
          const outcome = await separate(trial, pedal, advance, yaw);
          if (!sweep) {
            trials.push(outcome);
            continue;
          }
          const { refs, history, cm, yawTrials } = outcome;
          trials.push({
            index,
            steerSign,
            pedal,
            refs,
            history,
            cm,
            extra: Math.max(...yawTrials.flatMap((t) => t.extraSteps)),
          });
        }
      }
    }
    result.push({ start, t, trials });
    continue;
  }
  if (pressure) {
    // At low pedal travel there are no ABS releases. At high travel the
    // hydraulic controller reacts to the slip at each wheel independently.
    for (const pedal of [0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.98, 1]) {
      const pair = [0.8, 1.5].map((mm) => pass(start, t, 2, mm, diffs, pedal));
      assert.equal(pair[0].kmhAtBrake, pair[1].kmhAtBrake);
      trials.push(...pair);
    }
    assert.ok(
      trials.some((t) => !t.absSteps) && trials.some((t) => t.absSteps),
    );
    result.push({ start, t, trials });
    continue;
  }
  for (const index of cars.keys())
    for (const mm of depths) {
      const trial = pass(start, t, index, mm, diffs);
      if (mm) {
        if (matched) assert.equal(trial.kmhAtBrake, trials.at(-1).kmhAtBrake);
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
