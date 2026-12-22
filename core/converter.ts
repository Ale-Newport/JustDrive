// Quasi-static fluid path near idle. K = rpm/sqrt(pump torque), with
// increasing capacity factor as the turbine approaches pump speed.
// Generic tuning shared by the simulated combustion automatics.
export function idleConverter(input: number, turbine: number, ratedNm: number) {
  if (input <= 0 || input <= turbine) return { pump: 0, output: 0, watts: 0 };
  const speedRatio = Math.max(-0.2, turbine / input);
  const pump = 0.089 * ratedNm * (input / 850) ** 2 * (1 - speedRatio) ** 1.65;
  const gain = 1 + 0.9 * Math.max(0, 1 - Math.max(0, speedRatio) / 0.85) ** 2;
  const output = pump * gain;
  const watts = ((pump * input - output * turbine) * Math.PI) / 30;
  return { pump, output, watts };
}
