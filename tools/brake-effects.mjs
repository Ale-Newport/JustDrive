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
    "const brake = (probe.channel?.[j] ?? modulated) +",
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
  const trials = [];
  for (let mask = 0; mask < 8; mask++) {
    const drag = depths[mask & 1],
      lift = depths[(mask >> 1) & 1];
    const channel = mask >> 2;
    const trace = channels[channel];
    lab.probe.drag = drag;
    // At rest the simulator resets all four limits. Hold the final
    // moving command for a longer stop in the crossed conditions.
    const last = trace.findLastIndex((row) => row.some((value) => value > 0));
    assert.ok(last > 384);
    let tick = 0,
      extraSteps = 0;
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
  // Average the marginal effects over all six possible switch orders.
  const permutations = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const shifts = [[], [], []];
  for (const order of permutations) {
    let before = 0;
    for (const bit of order) {
      const after = before | (1 << bit);
      shifts[bit].push(
        100 * (trials[after].distanceM - trials[before].distanceM),
      );
      before = after;
    }
  }
  const round = (x) => +x.toFixed(4);
  const cm = shifts.map((a) => ({
    mean: round(a.reduce((x, y) => x + y) / 6),
    min: round(Math.min(...a)),
    max: round(Math.max(...a)),
  }));
  const change = round(100 * (refs[1].distanceM - refs[0].distanceM));
  assert.ok(Math.abs(cm.reduce((n, v) => n + v.mean, 0) - change) < 0.0002);
  return {
    pedal,
    refs,
    trials,
    cm: { change, drag: cm[0], lift: cm[1], channel: cm[2] },
  };
}
