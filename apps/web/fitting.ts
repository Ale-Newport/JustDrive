import * as T from "three";
import { type Network, nameOf } from "../../core/network.ts";
import { fittingSite, type FittingSite } from "../../core/mirrors.ts";
import {
  Fitting,
  dials,
  names,
  walkthrough,
  duration,
  type Dial,
} from "../../core/fitting.ts";
import { hoyaBay } from "../../core/parking.ts";
import { vehicle, cars } from "../../core/vehicle.ts";
import { View } from "./view.ts";
import { $, type Settings, type Report } from "./state.ts";
import { box } from "./car.ts";
import "./fitting.css";

function markers(root: T.Group, site: FittingSite) {
  const rubber = new T.MeshStandardMaterial({
    color: 0x242529,
    roughness: 0.89,
  });
  const film = new T.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.4 });
  const orange = new T.MeshStandardMaterial({
    color: 0xfa4908,
    roughness: 0.56,
  });
  for (const { point, side, base } of site.targets) {
    if (!side) continue;
    const g = new T.Group();
    root.add(g);
    g.position.set(point.x, base, point.z);
    g.rotation.y = -point.yaw;
    box(g, rubber, 0, 0.027, 0, 0.4, 0.054, 0.4, 0.014);
    const radius = (y: number) => 0.166 - 0.191 * y;
    let foot = 0.05;
    for (const [i, top] of [0.26, 0.354, 0.48, 0.59, 0.731].entries()) {
      const shell = new T.Mesh(
        new T.CylinderGeometry(radius(top), radius(foot), top - foot, 24),
        i % 2 ? film : orange,
      );
      g.add(shell);
      shell.position.y = (top + foot) * 0.5;
      shell.castShadow = shell.receiveShadow = true;
      foot = top;
    }
  }
}

function dashboard() {
  const c = $<HTMLCanvasElement>("mini").getContext("2d")!;
  c.fillStyle = "#2a3a43";
  c.fillRect(0, 0, 320, 320);
  c.fillStyle = "#8b9b9f";
  c.fillRect(217, 0, 103, 320);
  c.fillStyle = "#dce8ee";
  c.fillRect(99, 0, 2, 320);
  for (const y of [26, 148, 270]) {
    c.fillStyle = y === 148 ? "#ffca3c" : "#97afb7";
    c.beginPath();
    c.roundRect(138, y - 41, 42, 82, 10);
    c.fill();
    c.fillStyle = "#334151";
    c.fillRect(141, y - 22, 36, 37);
  }
  for (const x of [115, 203]) {
    c.fillStyle = "#fa602e";
    c.beginPath();
    c.arc(x, 254, 6, 0, Math.PI * 2);
    c.fill();
  }
}

const instructions = [
  "Busca una posición cómoda desde la que veas la calle y los instrumentos.",
  "Centra la parte alta del parabrisas del turismo aparcado detrás.",
  "Centra la banda blanca superior del cono de la calzada.",
  "Centra la banda blanca superior del cono de la acera.",
  "Comprueba la posición del asiento. Puedes volver a ajustar cada espejo antes de guardar.",
];

export async function fit(
  net: Network,
  options: Settings,
  demo: boolean,
): Promise<Report | undefined> {
  const bay = hoyaBay(net);
  if (!bay) throw new Error("No se encontró la plaza de Hoya");
  const site = fittingSite(net, bay, options.car);
  const car = vehicle(options.car, site.driver);
  const spec = cars[car.index];
  car.park = spec.auto;
  car.gear = 0;
  car.on = false;
  car.rpm = 0;
  const config = {
    ...options,
    loadout: 0,
    mode: 2,
    lesson: 1,
    weather: 0,
    water: 0,
    wind: 0,
    density: 0,
    hour: 12,
    minute: 0,
    solarRate: 0,
  };
  const street = nameOf(net.way(bay.edge));
  const sim = $("sim");
  const background = document.querySelectorAll<HTMLElement>(
    "body>header,body>main",
  );
  const cancel = new AbortController();
  const { signal } = cancel;
  let active: View | undefined;
  let frame = 0;
  try {
    sim.hidden = false;
    sim.classList.add("fitting");
    background.forEach((el) => (el.inert = true));
    sim.innerHTML = `
      <section id="entry" role="status"><div><span>Asiento y espejos</span><strong></strong><div><i></i></div><small>Preparando la cabina…</small></div></section>
      <canvas hidden id="mini" width="320" height="320"></canvas>
      <section id="fitPanel" aria-labelledby="fitName">
        <div class="fitHeader"><span>${demo ? "Demostración" : "Academia · 02"}</span><button id="leaveFit">${demo ? "Salir" : "Cancelar"}</button></div>
        <div id="fitRoute"><strong id="streetNow"></strong><small id="nav"></small></div>
        <div id="fitSteps" aria-hidden="true">${names.map(() => "<i></i>").join("")}</div>
        <h2 tabindex="-1" id="fitName"></h2>
        <p id="fitTask"></p>
        <div id="fitControls"></div>
        <p id="fitStatus" role="status"></p>
        <div class="fitButtons"><button id="fitBack" class="secondary">Atrás</button><button id="fitNext" class="primary"></button></div>
      </section>`;
    $("streetNow").textContent = street;
    $("nav").textContent = spec.name;
    const entry = $("entry");
    entry.querySelector("strong")!.textContent = street;
    dashboard();
    const view = (active = new View(net, config, car));
    view.edge = bay.edge;
    view.mode = 1;
    await view.world.update(car);
    markers(view.root, site);
    await view.prepareCameras(car, [], false, (name, f) => {
      entry.querySelector("i")!.style.transform = "scaleX(" + f + ")";
      entry.querySelector("small")!.textContent = name;
    });
    view.resize();
    window.addEventListener("resize", () => view.resize(), { signal });
    const walk = demo ? walkthrough(site, config) : undefined;
    let lesson = walk?.(0) ?? new Fitting(site, config);
    const status = $("fitStatus"),
      next = $<HTMLButtonElement>("fitNext"),
      back = $<HTMLButtonElement>("fitBack");
    const start = performance.now();
    let elapsed = 0,
      paused = false,
      last = start,
      step = -1;
    const sync = () => {
      const k = lesson.step;
      if (step !== k) {
        step = k;
        $("fitName").textContent = names[k];
        $("fitTask").textContent =
          demo && k === 4
            ? "Las tres referencias están centradas. La demostración conserva tus ajustes."
            : instructions[k];
        Array.from($("fitSteps").children).forEach((el, i) =>
          el.classList.toggle("filled", i <= k),
        );
        back.hidden = demo || !k;
        if (!demo)
          next.textContent =
            k === 4
              ? "Aplicar y guardar"
              : k === 0
                ? "Ajustar espejos"
                : k === 3
                  ? "Revisar"
                  : "Siguiente";
        $("fitControls").innerHTML = lesson.fields
          .map((key) => {
            const [name, , min, max] = dials[key];
            return `<label>${name}<output id="value-${key}" for="fit-${key}"></output><input type="range" id="fit-${key}" min="${min}" max="${max}" step="1" ${demo ? "disabled" : ""}></label>`;
          })
          .join("");
        if (k === 4) {
          const p = lesson.draft;
          $("fitControls").innerHTML =
            `<dl><dt>Asiento</dt><dd>${p.seat} cm · ${p.seatBack} cm</dd><dt>Campo visual</dt><dd>${p.fov}°</dd><dt>Central</dt><dd>${p.mirrorCenter}° / ${p.mirrorPitchCenter}°</dd><dt>Izquierdo</dt><dd>${p.mirrorL}° / ${p.mirrorPitch}°</dd><dt>Derecho</dt><dd>${p.mirrorR}° / ${p.mirrorPitchR}°</dd></dl>`;
        }
        $("fitPanel").scrollTop = 0;
        if (!demo) $("fitName").focus({ preventScroll: true });
      }
      Object.assign(config, lesson.draft);
      for (const key of lesson.fields) {
        const v = lesson.draft[key];
        $<HTMLInputElement>("fit-" + key).valueAsNumber = v;
        $("value-" + key).textContent =
          v + (dials[key][1] === "cm" ? " cm" : "°");
      }
      const ready = lesson.ready;
      next.disabled = !demo && !ready;
      const hint = lesson.hint();
      let text =
        k === 0
          ? "Coche inmóvil · Motor apagado"
          : k === 4
            ? "3 de 3 referencias centradas"
            : ready
              ? "Referencia centrada"
              : hint
                ? (hint.increase ? "Aumenta" : "Reduce") +
                  " el valor de «" +
                  dials[hint.key][0] +
                  "»."
                : "Busca la referencia entre las marcas.";
      if (demo) {
        next.textContent = paused ? "Continuar" : "Pausa";
        if (!ready) text = "Ajustando el encuadre…";
      }
      status.classList.toggle("aligned", k > 0 && ready);
      if (status.textContent !== text) status.textContent = text;
      view.focus = lesson.side;
      for (const [side, guide] of view.guides)
        guide.value = side === view.focus ? (ready ? 2 : 1) : 0;
      view.lastMirror = -1;
    };
    return await new Promise<Report | undefined>((resolve, reject) => {
      function leave() {
        resolve(undefined);
      }
      $("leaveFit").onclick = leave;
      window.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            leave();
          }
        },
        { signal },
      );
      $("fitControls").oninput = (event) => {
        if (demo) return;
        const el = event.target as HTMLInputElement;
        lesson.change(el.id.slice(4) as Dial, el.valueAsNumber);
        sync();
      };
      back.onclick = () => {
        lesson.back();
        sync();
      };
      next.onclick = () => {
        if (demo) {
          paused = !paused;
          sync();
          return;
        }
        if (lesson.step !== 4) {
          lesson.next();
          sync();
          return;
        }
        const fitting = lesson.result();
        if (fitting)
          resolve({
            fitting,
            config,
            id: Date.now(),
            time: elapsed,
            start: { edge: bay.edge, t: net.project(site.driver, bay.edge).t },
            route: [],
            events: [],
            distance: 0,
            vmax: 0,
            brakes: 0,
            shifts: 0,
            accels: 0,
            street,
            version: [net.meta.stamp, net.layerVersion].join("/"),
            track: [site.driver],
          });
      };
      function render(now: number) {
        try {
          if (!paused && !document.hidden)
            elapsed += Math.min(0.2, Math.max(0, now - last) / 1000);
          last = now;
          if (walk && !paused) {
            if (elapsed >= duration) return leave();
            const previous = lesson.step;
            const prior = lesson.fields.map((k) => lesson.draft[k]);
            lesson = walk(elapsed);
            if (
              previous !== lesson.step ||
              lesson.fields.some((k, i) => lesson.draft[k] !== prior[i])
            )
              sync();
          }
          if (!paused) view.render(car, [], elapsed, false);
          frame = requestAnimationFrame(render);
        } catch (e) {
          reject(e);
        }
      }
      entry.remove();
      sync();
      if (demo) next.focus();
      render(start);
    });
  } finally {
    cancel.abort();
    cancelAnimationFrame(frame);
    active?.destroy();
    sim.replaceChildren();
    sim.hidden = true;
    sim.classList.remove("fitting");
    background.forEach((el) => (el.inert = false));
  }
}
