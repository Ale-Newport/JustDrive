// Runs in the Electron main process. Do not query the OS inside the
// renderer's animation loop. The events describe system policy, not GPU
// frequency, CPU usage or a calibrated reading of the chip temperature.
export function beginPressure({ powerMonitor: power }) {
  const snapshot = () => ({
    state: power.getCurrentThermalState(),
    battery: power.isOnBatteryPower(),
  });
  const start = snapshot();
  const events = [];
  const first = performance.now();
  function record(data) {
    events.push({ ms: Math.round(performance.now() - first), ...data });
  }
  const listeners = [
    ["thermal-state-change", ({ state }) => record({ state })],
    ["speed-limit-change", ({ limit }) => record({ limit })],
    ["on-ac", () => record({ battery: false })],
    ["on-battery", () => record({ battery: true })],
  ];
  for (const [event, fn] of listeners) power.on(event, fn);
  return () => {
    for (const [event, fn] of listeners) power.off(event, fn);
    return {
      start,
      end: snapshot(),
      ms: Math.round(performance.now() - first),
      events,
    };
  };
}

// Sample cumulative OS times in the benchmark driver, outside Electron.
// This is host-wide load including the game. Do not collect commands,
// process names, per-process information or identifiers.
export function hostUsage(before, after) {
  if (!before?.length || before.length !== after.length) return null;
  let busy = 0,
    total = 0;
  for (let i = 0; i < before.length; i++) {
    for (const key of ["user", "nice", "sys", "idle", "irq"]) {
      const dt = after[i].times[key] - before[i].times[key];
      if (!Number.isFinite(dt) || dt < 0) return null;
      total += dt;
      if (key !== "idle") busy += dt;
    }
  }
  return total ? Math.round((busy * 1000) / total) / 10 : null;
}

export function observeHost(cpus) {
  const started = performance.now();
  const intervals = [];
  let previous = cpus(),
    last = 0;
  function sample() {
    const ms = Math.round(performance.now() - started);
    if (ms - last < 100) return;
    const current = cpus();
    intervals.push({ ms, busyPercent: hostUsage(previous, current) });
    previous = current;
    last = ms;
  }
  const timer = setInterval(sample, 1000);
  timer.unref();
  return () => {
    clearInterval(timer);
    sample();
    return { ms: Math.round(performance.now() - started), intervals };
  };
}
