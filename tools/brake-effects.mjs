// node --import tsx tools/emergency-wake.mjs --effects
// --yaw additionally separates the demand before yaw control from
// the fraction retained during pressure relief and refilling.
// Run the actual integrator in memory. Keep the two interventions out
// of production and fail if either site in the source changes.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import assert from "node:assert/strict";

async function laboratory() {
  const file = new URL("../core/vehicle.ts", import.meta.url);
  let src = readFileSync(file, "utf8");
  function change(from, to) {
    assert.equal(src.split(from).length, 2, from);
    src = src.replace(from, to);
  }
  change(
    "tyre.film = wheelFilm(\n        filmMM,",
    "const atDepth = (mm: number) => wheelFilm(\n        mm,",
  );
  change(
    "if (!atRest && load > 0 && tyre.film > 0)",
    "tyre.film=atDepth(filmMM); if (!atRest && load > 0 && tyre.film > 0)",
  );
  change(
    "const { lift, drag } = waterContact(",
    "const { lift } = waterContact(",
  );
  change(
    "tyre.waterLoad = lift;",
    "const {drag} = waterContact(load,nominal,s.tread,v2,atDepth(probe.drag)); tyre.waterLoad = lift;",
  );
  change(
    "const brake = modulated +",
    "probe.capture?.(j, requested, modulated, tyre.yawRelief, assistBrake, demandBrake); const brake = (probe.channel?.[j] ?? modulated) +",
  );
  src += "\nexport const probe = {drag:0,channel:undefined};";
  const js = stripTypeScriptTypes(src).replace(
    /from "(\.\/[^"]+)"/g,
    (_, name) => 'from "' + new URL(name, file).href + '"',
  );
  return import(
    "data:text/javascript;base64," + Buffer.from(js).toString("base64")
  );
}

// Replay both hydraulic histories in an open loop. Preserve the actual
// force limits, wheel inertia, steering, grade, wake and stopping rule.
// Recompute the two water reactions at the current speed and load.
export async function separate(run, pedal, advance, splitYaw = false) {
  const depths = [0.8, 1.5],
    refs = [],
    channels = [];
  for (const mm of depths) {
    const trace = [];
    const result = run(mm, pedal, (...args) => {
      advance(...args);
      trace.push(args[0].tyres.map((t) => t.brakeLimit));
    });
    channels.push(trace);
    refs.push(result);
  }
  assert.equal(refs[0].kmhAtBrake, refs[1].kmhAtBrake);
  const lab = await laboratory();
  const trials = [],
    inputs = [[], []],
    gross = [[], []];
  const lastMoving = (trace) =>
    trace.findLastIndex((row) => row.some((value) => value > 0));
  const history = channels.map((trace) => ({
    last: lastMoving(trace),
    yawSamples: 0,
    assistSamples: 0,
    limitedSamples: 0,
  }));
  for (let mask = 0; mask < 8; mask++) {
    const drag = depths[mask & 1],
      lift = depths[(mask >> 1) & 1];
    const channel = mask >> 2;
    const trace = channels[channel];
    lab.probe.drag = drag;
    // At rest the simulator resets all four limits. Hold the final
    // moving command for a longer stop in the crossed conditions.
    const { last } = history[channel];
    assert.ok(last > 384);
    let tick = 0,
      extraSteps = 0;
    // At the matched endpoints, retain both sides of the ABS regulator.
    lab.probe.capture =
      mask !== 0 && mask !== 7
        ? undefined
        : (j, request, applied, relief, assist, demand) => {
            const row = tick - 1;
            if (row > last) return;
            assert.equal(applied, trace[row][j]);
            assert.ok(applied >= 0 && applied <= request);
            assert.equal(demand - relief, request);
            assert.ok(relief >= 0);
            if (splitYaw) (gross[channel][row] ??= [0, 0, 0, 0])[j] = demand;
            if (relief > 0) history[channel].yawSamples++;
            if (assist > 0) history[channel].assistSamples++;
            if (applied < request) history[channel].limitedSamples++;
            (inputs[channel][row] ??= [0, 0, 0, 0])[j] = request;
          };
    const trial = run(lift, pedal, (...args) => {
      if (tick > last && Math.abs(args[0].v) > 0.028) extraSteps++;
      lab.probe.channel = trace[Math.min(tick++, last)];
      lab.advance(...args);
    });
    trials.push({
      drag,
      lift,
      channel: depths[channel],
      distanceM: trial.distanceM,
      extraSteps,
    });
    if (mask === 0 || mask === 7) assert.deepEqual(trial, refs[channel]);
  }
  // Within the brake channel switch the upstream request and the
  // fraction retained by the ABS valve independently, in both orders.
  // This preserves the first decomposition and keeps each mixed signal
  // between zero and the pressure requested by its donor.
  lab.probe.capture = undefined;
  const mixed = [],
    yawTrials = [];
  function retained(output, input) {
    assert.ok(output >= 0 && output <= input);
    return input ? output / input : 1;
  }
  // The three donors specify pre-relief demand, yaw compensation and
  // ABS modulation. Hold each history at its own last moving sample.
  function replay(base, yaw, valve, list) {
    const commands = [];
    const last = Math.max(...history.map((h) => h.last));
    for (let t = 0; t <= last; t++) {
      const row = (d) => Math.min(t, history[d].last);
      const request = inputs[yaw][row(yaw)] ?? [0, 0, 0, 0];
      commands.push(
        request.map((pressure, j) => {
          if (yaw !== base) {
            const donor = gross[yaw][row(yaw)]?.[j] ?? 0;
            const source = gross[base][row(base)]?.[j] ?? 0;
            pressure = source * retained(pressure, donor);
          }
          const limit = channels[valve][row(valve)][j];
          return (
            pressure * retained(limit, inputs[valve][row(valve)]?.[j] ?? 0)
          );
        }),
      );
    }
    for (let mask = 0; mask < 4; mask++) {
      const drag = depths[mask & 1],
        lift = depths[mask >> 1];
      lab.probe.drag = drag;
      let tick = 0;
      const extraSteps = [0, 0];
      const result = run(lift, pedal, (...args) => {
        if (Math.abs(args[0].v) > 0.028)
          for (let d = 0; d < 2; d++)
            if (tick > history[d].last) extraSteps[d]++;
        lab.probe.channel = commands[Math.min(tick++, last)];
        lab.advance(...args);
      });
      list.push({
        drag,
        lift,
        ...(base === yaw
          ? { request: depths[base] }
          : { demand: depths[base], yaw: depths[yaw] }),
        abs: depths[valve],
        distanceM: result.distanceM,
        extraSteps,
      });
    }
  }
  for (const k of [0, 1]) replay(k, k, 1 - k, mixed);
  if (splitYaw)
    for (const valve of [0, 1])
      for (const k of [0, 1]) replay(k, 1 - k, valve, yawTrials);
  // Average the marginal effects over all six possible switch orders.
  const permutations = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const shifts = [[], [], []],
    upstream = [],
    abs = [],
    demand = [],
    relief = [];
  for (const order of permutations) {
    let before = 0;
    for (const bit of order) {
      const after = before | (1 << bit);
      shifts[bit].push(
        100 * (trials[after].distanceM - trials[before].distanceM),
      );
      if (bit === 2) {
        const lo = trials[before].distanceM,
          hi = trials[after].distanceM;
        const requestFirst = mixed[4 + before].distanceM,
          valveFirst = mixed[before].distanceM;
        upstream.push(100 * (requestFirst - lo), 100 * (hi - valveFirst));
        abs.push(100 * (valveFirst - lo), 100 * (hi - requestFirst));
        // Split each request increment again, keeping the ABS donor
        // fixed at either endpoint. Average both orders within each.
        if (splitYaw)
          for (const valve of [0, 1]) {
            const a = valve ? valveFirst : lo;
            const b = valve ? hi : requestFirst;
            const row = valve * 8 + before;
            const yawFirst = yawTrials[row].distanceM;
            const demandFirst = yawTrials[row + 4].distanceM;
            demand.push(100 * (demandFirst - a), 100 * (b - yawFirst));
            relief.push(100 * (yawFirst - a), 100 * (b - demandFirst));
          }
      }
      before = after;
    }
  }
  const round = (x) => +x.toFixed(4);
  const stats = (a) => ({
    mean: round(a.reduce((x, y) => x + y) / a.length),
    min: round(Math.min(...a)),
    max: round(Math.max(...a)),
  });
  const [drag, lift, channel, request, absFraction] = [
    ...shifts,
    upstream,
    abs,
  ].map(stats);
  if (splitYaw) {
    assert.equal(yawTrials.length, 16);
    assert.ok(
      Math.abs(stats(demand).mean + stats(relief).mean - request.mean) < 0.0002,
    );
    if (history.every((h) => !h.yawSamples))
      assert.deepEqual(stats(relief), { mean: 0, min: 0, max: 0 });
  }
  const change = round(100 * (refs[1].distanceM - refs[0].distanceM));
  assert.ok(Math.abs(drag.mean + lift.mean + channel.mean - change) < 0.0002);
  assert.ok(Math.abs(request.mean + absFraction.mean - channel.mean) < 0.0002);
  if (pedal === 0.5) assert.equal(absFraction.mean, 0);
  return {
    pedal,
    refs,
    trials,
    history,
    mixed,
    ...(splitYaw ? { yawTrials } : {}),
    cm: {
      change,
      drag,
      lift,
      channel,
      request,
      absFraction,
      ...(splitYaw ? { demand: stats(demand), yawRelief: stats(relief) } : {}),
    },
  };
}
