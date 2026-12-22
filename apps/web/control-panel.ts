import {
  active,
  controlLabels,
  type ControlsLesson,
  type Control,
  type Panel,
} from "../../core/controls-lesson.ts";
import type { Settings } from "./state.ts";

export function controlPanel(
  root: HTMLElement,
  lesson: ControlsLesson,
  keys: Settings["keys"],
  demo: boolean,
) {
  root.classList.add("controls");
  const row = document.createElement("div");
  const buttons = (Object.keys(controlLabels) as Control[]).map((key) => {
    const button = document.createElement("button"),
      label = document.createElement("kbd");
    button.dataset.touch = key;
    button.textContent = controlLabels[key];
    label.textContent = keys[key].replace("Key", "");
    button.prepend(label);
    button.disabled = demo;
    row.append(button);
    return { key, button };
  });
  const readout = document.createElement("div"),
    gauge = document.createElement("meter"),
    energy = document.createElement("span");
  gauge.min = 0;
  gauge.max = 460;
  gauge.setAttribute("aria-label", "Potencia consumida en vatios");
  readout.append(gauge, energy);
  root.replaceChildren(row, readout);
  return (state: Panel) => {
    const goal = lesson.next(state);
    for (const { key, button } of buttons) {
      button.classList.toggle("suggested", goal === key);
      button.setAttribute("aria-pressed", String(active(state, key)));
    }
    const { starter, electrical } = lesson.car;
    gauge.value = electrical.watts;
    energy.textContent =
      starter.volts.toFixed(2) +
      " V · " +
      electrical.amperes.toFixed(1) +
      " A · " +
      Math.round(electrical.watts) +
      " W · " +
      (electrical.joules / 3600).toFixed(2) +
      " Wh";
  };
}
