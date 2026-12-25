import { density, type Settings } from "./state.ts";

// Percentages behind each of the four quick settings.
export const presets = [0, 30, 60, 100];
// The rules of the junctions only know four levels of traffic.
export const level = (percent: number) =>
  percent <= 0 ? 0 : percent <= 45 ? 1 : percent < 90 ? 2 : 3;
export const flowName = (s: Pick<Settings, "vehicles" | "walkers">) =>
  s.vehicles === s.walkers && presets.includes(s.vehicles)
    ? density[presets.indexOf(s.vehicles)]
    : s.vehicles + " % · " + s.walkers + " %";
const slider = (key: "vehicles" | "walkers", name: string, value: number) =>
  '<label class="slide"><span>' +
  name +
  '</span><output data-of="' +
  key +
  '">' +
  value +
  ' %</output><input type="range" min="0" max="100" step="5" data-key="' +
  key +
  '" value="' +
  value +
  '"></label>';
export const flowControls = (s: Settings) =>
  slider("vehicles", "Coches en circulación", s.vehicles) +
  slider("walkers", "Peatones", s.walkers);
export function setFlow(s: Settings, key: string, value: number) {
  if (key !== "vehicles" && key !== "walkers") return;
  s[key] = Math.max(0, Math.min(100, Math.round(value)));
  s.density = level(s.vehicles);
}
export const showFlow = (root: ParentNode, s: Settings) => {
  for (const key of ["vehicles", "walkers"] as const) {
    const out = root.querySelector('output[data-of="' + key + '"]');
    if (out) out.textContent = s[key] + " %";
  }
};
