// node --import tsx tools/emergency-wake.mjs --effects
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
    "probe.capture?.(j, requested, modulated, tyre.yawRelief, assistBrake); const brake = (probe.channel?.[j] ?? modulated) +",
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
export async function separate(run, pedal, advance) {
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
    inputs = [[], []];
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
        : (j, request, applied, relief, assist) => {
            const row = tick - 1;
            if (row > last) return;
            assert.equal(applied, trace[row][j]);
            assert.ok(applied >= 0 && applied <= request);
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
  const mixed = [];
  for (let k = 0; k < 2; k++) {
    const other = 1 - k;
    const commands = [];
    const last = Math.max(...history.map((h) => h.last));
    for (let t = 0; t <= last; t++) {
      const a = Math.min(t, history[k].last),
        b = Math.min(t, history[other].last);
      const request = inputs[k][a] ?? [0, 0, 0, 0];
      const reference = inputs[other][b] ?? [0, 0, 0, 0];
      commands.push(
        request.map((pressure, j) => {
          const out = channels[other][b][j],
            demand = reference[j];
          // An idle channel has no intervention to transfer.
          if (!demand) {
            assert.equal(out, 0);
            return pressure;
          }
          return pressure * (out / demand);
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
      mixed.push({
        drag,
        lift,
        request: depths[k],
        abs: depths[other],
        distanceM: result.distanceM,
        extraSteps,
      });
    }
  }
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
    abs = [];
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
      }
      before = after;
    }
  }
  const round = (x) => +x.toFixed(4);
  const [drag, lift, channel, request, absFraction] = [
    ...shifts,
    upstream,
    abs,
  ].map((a) => ({
    mean: round(a.reduce((x, y) => x + y) / a.length),
    min: round(Math.min(...a)),
    max: round(Math.max(...a)),
  }));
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
    cm: { change, drag, lift, channel, request, absFraction },
  };
}
