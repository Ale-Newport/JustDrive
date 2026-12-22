import {
  controls,
  readControl,
  validStops,
  type Binding,
} from "../../core/hardware.ts";
import { settings as s, save, esc } from "./state.ts";

export function calibrate(panel: HTMLElement) {
  const pads = () =>
    Array.from(navigator.getGamepads?.() || []).filter(
      (p): p is Gamepad => !!p,
    );
  const el = <T extends HTMLElement>(id: string) =>
    panel.querySelector<T>("#" + id)!;
  const keys = Object.keys(controls) as (keyof typeof controls)[];
  panel.innerHTML = `<p>Conecta el dispositivo y pulsa un botón. Selecciona la función y la entrada que se mueve. Guarda la posición de reposo y el recorrido máximo. Para el volante registra el centro y los dos topes.</p>
    <label>Función<select id="function">${keys.map((k) => '<option value="' + k + '">' + controls[k] + "</option>").join("")}</select></label>
    <label>Entrada<select id="device"></select></label>
    <p id="live"></p><div class="row"><button id="rest" class="secondary">En reposo</button><button id="end" class="secondary">A fondo</button></div>
    <div id="wheelSetup"><button class="secondary" id="left">Tope izquierdo</button>
    <label>Volante directo<input type="checkbox" id="direct"></label>
    <p>Solo para un volante con eje y dos topes. Se desactiva la reducción del giro con la velocidad. Para seguir el ángulo físico elige zona muerta 0, exponente 1 y el giro total de tu volante. Centra el volante al empezar o reconectar.</p></div>
    <label>Zona muerta (%)<input type="number" min="0" max="60" id="dead"></label>
    <label>Exponente de respuesta<input type="number" step=".1" min=".4" max="3" id="curve"></label>
    <p id="preview"></p><div class="row"><button id="assign" class="secondary">Asignar</button><button id="forget" class="secondary">Quitar</button></div>
    <p id="notice"></p><div id="assigned"></div>`;
  const fn = el<HTMLSelectElement>("function"),
    input = el<HTMLSelectElement>("device"),
    dead = el<HTMLInputElement>("dead"),
    curve = el<HTMLInputElement>("curve"),
    direct = el<HTMLInputElement>("direct");
  let draft: Binding | undefined,
    last = "";
  const selected = () => fn.value as keyof typeof controls;
  function refresh() {
    el("assigned").innerHTML = keys
      .map((k) => {
        const v = s.bindings[k];
        return v
          ? "<p>" +
              controls[k] +
              " · " +
              esc(v.device) +
              " · " +
              (v.axis ? "Eje " : "Botón ") +
              v.input +
              (k === "steer" && v.direct ? " · Directo" : "") +
              "</p>"
          : "";
      })
      .join("");
  }
  function values() {
    const table: { d: Gamepad; axis: boolean; i: number; x: number }[] = [];
    for (const d of pads()) {
      d.axes.forEach((x, i) => table.push({ d, axis: true, i, x }));
      d.buttons.forEach((b, i) =>
        table.push({ d, axis: false, i, x: b.value }),
      );
    }
    return table;
  }
  function choose(initial = false) {
    const wheel = selected() === "steer";
    el("wheelSetup").hidden = !wheel;
    el("rest").textContent = wheel ? "Centro" : "En reposo";
    el("end").textContent = wheel ? "Tope derecho" : "A fondo";
    direct.checked = false;
    const assigned = s.bindings[selected()],
      rows = values();
    if (initial) {
      const i = rows.findIndex(
        (o) =>
          o.d.id === assigned?.device &&
          o.axis === assigned.axis &&
          o.i === assigned.input,
      );
      input.selectedIndex = Math.max(0, i);
      if (i >= 0) draft = { ...assigned! };
      else draft = undefined;
    } else draft = undefined;
    const row = rows[input.selectedIndex];
    if (!row) {
      draft = undefined;
      return;
    }
    draft ??= {
      device: row.d.id,
      axis: row.axis,
      input: row.i,
      rest: 0,
      end: 1,
      dead: 0.04,
      curve: 1,
    };
    dead.value = String(draft.dead * 100);
    curve.value = String(draft.curve);
    direct.checked = !!draft.direct;
  }
  input.onchange = () => choose();
  fn.onchange = () => choose(true);
  for (const name of ["rest", "end", "left"] as const)
    el(name).onclick = () => {
      const x = values()[input.selectedIndex]?.x;
      if (draft && x !== undefined) draft[name] = x;
    };
  el("assign").onclick = () => {
    if (!draft || Math.abs(draft.end - draft.rest) < 0.02) {
      el("notice").textContent = "Comprueba el recorrido y la conexión.";
      return;
    }
    if (selected() === "steer") {
      draft.direct = direct.checked;
      if ((draft.direct || draft.left !== undefined) && !validStops(draft)) {
        el("notice").textContent =
          "Usa un eje y vuelve a registrar centro, tope izquierdo y tope derecho.";
        return;
      }
    }
    tune();
    s.bindings[selected()] = { ...draft };
    save();
    refresh();
    el("notice").textContent = "Asignación guardada en este dispositivo.";
  };
  el("forget").onclick = () => {
    delete s.bindings[selected()];
    save();
    refresh();
    choose(true);
    el("notice").textContent = "Asignación eliminada.";
  };
  refresh();
  function tune() {
    if (!draft) return;
    draft.dead = Math.min(0.6, Math.max(0, +dead.value / 100));
    draft.curve = Math.min(3, Math.max(0.4, +curve.value));
  }
  function tick() {
    if (!panel.isConnected || !panel.closest("dialog[open]")) return;
    const rows = values(),
      sig = JSON.stringify(
        pads().map((p) => [p.id, p.buttons.length, p.axes.length]),
      );
    if (last !== sig) {
      input.innerHTML = rows
        .map(
          ({ d, axis, i }) =>
            "<option>" +
            esc(d.id) +
            " · " +
            (axis ? "Eje " : "Botón ") +
            i +
            "</option>",
        )
        .join("");
      last = sig;
      choose(true);
    }
    el("live").textContent = rows.length
      ? rows
          .filter((v) => Math.abs(v.x) > 0.08)
          .map((v) => (v.axis ? "E" : "B") + v.i + " " + v.x.toFixed(2))
          .join(" · ") || "Sin movimiento"
      : "Sin dispositivos detectados";
    if (draft) {
      tune();
      const wheel = selected() === "steer";
      const value = readControl(draft, pads(), wheel);
      el("preview").textContent =
        "Señal " +
        (rows[input.selectedIndex]?.x ?? 0).toFixed(2) +
        (wheel
          ? " · Izquierda " + (draft.left?.toFixed(2) ?? "—") + " · Centro "
          : " · Reposo ") +
        draft.rest.toFixed(2) +
        (wheel ? " · Derecha " : " · Máximo ") +
        draft.end.toFixed(2) +
        " · Salida " +
        Math.round(100 * value) +
        " %" +
        (wheel
          ? " · " + Math.round((value * s.steeringDegrees) / 2) + "°"
          : "");
    } else el("preview").textContent = "";
    setTimeout(tick, 90);
  }
  tick();
}
