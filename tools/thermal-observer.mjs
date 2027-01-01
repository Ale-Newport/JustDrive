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
