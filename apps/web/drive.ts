import { mimosaPavement } from "../../core/mimosa.ts";
import { profesorPavement } from "../../core/profesor-road.ts";
import { doblePavement } from "../../core/diego-norte.ts";
import { FreeCamera } from "./free-camera.ts";
import {
  Preparation,
  dwell,
  shortcuts,
  views,
} from "../../core/preparation.ts";
import { controlPanel } from "./control-panel.ts";
import {
  ControlsLesson,
  controlsSite,
  tourEnd,
  duration as switchDuration,
} from "../../core/controls-lesson.ts";
import { MergeLesson, mergeSite } from "../../core/merge.ts";
import { boulevard, kerbWidth } from "../../core/mall.ts";
import { westLip, eastLip, parkAccess, signalAccess } from "../../core/home.ts";
import { coaches } from "../../core/ramal.ts";
import { Rehearsal, rehearsalSite } from "../../core/rehearsal.ts";
import { OvertakeLesson } from "../../core/overtake.ts";
import { BendLesson, bendsSite } from "../../core/bend-lesson.ts";
import { motorwayPlan, bendPlan, passPlan } from "./motorway-plan.ts";
import { MotorwayLesson, motorwaySite } from "../../core/motorway.ts";
import { TunnelLesson, tunnelSite } from "../../core/tunnel-lesson.ts";
import {
  escaleritas,
  upperWay,
  radius as roundRadius,
} from "../../core/escaleritas.ts";
import { diazPavement } from "../../core/diaz.ts";
import { miniPavement } from "../../core/mini.ts";
import { paradaPavement } from "../../core/parada.ts";
import { diegoPavement } from "../../core/diego.ts";
import { sackPavement } from "../../core/fondo-saco.ts";
import { escaleritasKerb, wallContact } from "../../core/gc23-contact.ts";
import {
  reverseSite,
  reversePose,
  ReverseBayLesson,
} from "../../core/reverse-bay.ts";
import { terraceWay, terracePavement } from "../../core/alferez-terrace.ts";
import { meetingDriver } from "../../core/terrace-meeting.ts";
import { hillWalker } from "../../core/hill-walker.ts";
import { northPavement } from "../../core/alferez-norte.ts";
import { barryStop, BarryStop } from "../../core/barry.ts";
import { AcaciaStop } from "../../core/acacia.ts";
import { CocoteroStop } from "../../core/cocotero.ts";
import { nearNorth, northSurvey, NorthStop } from "../../core/norte-frame.ts";
import { mouthPavement } from "../../core/alferez-mouth.ts";
import { forkPavement, nearFork } from "../../core/pirez-fork.ts";
import { palmWay, palmPavement, nearPalm } from "../../core/palm-crossing.ts";
import { schoolWay } from "../../core/saramago.ts";
import { fixtures, nearPad, padPavement, slot } from "../../core/forecourt.ts";
import { StartLesson } from "../../core/start-lesson.ts";
import { StartPlot } from "./start-plot.ts";
import { ignition } from "../../core/starter.ts";
import { GearLesson, gearSite } from "../../core/gear-lesson.ts";
import { clutchSite, ClutchLesson } from "../../core/clutch-lesson.ts";
import { digitalClutch } from "../../core/clutch.ts";
import { timeLabel } from "../../core/daylight.ts";
import { farinosPavement } from "../../core/farinos.ts";
import { JunctionLesson, junctionSite } from "../../core/junction-lesson.ts";
import { haraldPavement } from "../../core/harald.ts";
import { upperFrame, upperIndex, upperLip } from "../../core/alferez-sur.ts";
import { alferezPavement } from "../../core/alferez.ts";
import { feriaSite } from "../../core/feria-lanes.ts";
import { YieldLesson } from "../../core/yield-lesson.ts";
import { feriaPavement } from "../../core/feria.ts";
import { courtPavement } from "../../core/pirez-court.ts";
import { avenuePavement } from "../../core/avenue.ts";
import {
  SignalLesson,
  signalOffset,
  lightPosition,
} from "../../core/light-lesson.ts";
import { signalSite, signalPlan, central } from "../../core/lights.ts";
import {
  centralCurb,
  avenueCurb,
  padCurb,
  farinosCurb,
  feriaCurb,
  alferezCurb,
  diazCurb,
} from "../../core/parking.ts";
import { ChangeLesson } from "../../core/change.ts";
import { changeSite, fondosWay } from "../../core/fondos.ts";
import { fondosCurb, sackCurb } from "../../core/parking.ts";
import { RainLesson, riderSize, riderStep } from "../../core/cycling.ts";
import { arenaSite, arenaWay } from "../../core/matias.ts";
import { sharedWay } from "../../core/network.ts";
import { busSite, BusLesson } from "../../core/bus-lesson.ts";
import { busBody } from "../../core/transit.ts";
import type { Participant } from "../../core/traffic.ts";
import { TrafficMotion } from "../../core/traffic-motion.ts";
import { footstep } from "../../core/walker-motion.ts";
import { Fleet } from "../../core/fleet.ts";
import { loadLoops } from "../../core/loops.ts";
import { brakingSite, BrakingLesson } from "../../core/braking.ts";
import { localPavement } from "../../core/lazaro.ts";
import {
  constrainIsland,
  itineraryExit,
  RingLesson,
  ringSite,
} from "../../core/roundabout.ts";
import { lateralSpace } from "../../core/formation.ts";
import {
  crossingAttempt,
  crossingPrompt,
  crossingSite,
  demonstrateCrossing,
  practiceCrossing,
} from "../../core/crossing.ts";
import {
  vehicleContact,
  trunkContact,
  bodyCenter,
  resolveContact,
  trafficModel,
  overlapsLevel,
} from "../../core/contact.ts";
import { hillAssistEnabled } from "../../core/hill-assist.ts";
import { practiceLoad } from "../../core/payload.ts";
import { wheelDegrees, steeringTorque } from "../../core/steering.ts";
import {
  hShift,
  readControl,
  WheelLink,
  type Bindings,
} from "../../core/hardware.ts";
import { ahead, pathAhead } from "../../core/ahead.ts";
import { Coach } from "../../core/coach.ts";
import { Examiner, type Control } from "../../core/examiner.ts";
import { result } from "../../core/exam.ts";
import { Watch, type Sample } from "../../core/watch.ts";
import { Tutor } from "./tutor.ts";
import { flowControls, setFlow, showFlow } from "./flow.ts";
import "./drive.css";
import {
  advance,
  restoreVehicle,
  vehicle,
  drivingSpec,
  cars,
  gearRPM,
  shift as shiftGear,
  step,
  type Input,
} from "../../core/vehicle.ts";
import {
  Network,
  clamp,
  distance,
  nameOf,
  angle,
  width,
  type Pose,
} from "../../core/network.ts";
import {
  Traffic,
  controlled,
  signalPhase,
  applies,
} from "../../core/traffic.ts";
import { grade, rules, type EventKind } from "../../core/exam.ts";
import {
  $,
  esc,
  clock,
  modes,
  labels,
  save,
  settings,
  type Settings,
  type Report,
  type Incident,
  type Frame,
} from "./state.ts";
import { View, cameras } from "./view.ts";
import { windSite, WindLesson } from "../../core/wind-lesson.ts";
import { ReplayWake } from "./replay-wake.ts";
import { FrameBudget, FrameHistory } from "./frame-budget.ts";
import { PhysicsClock } from "./physics-clock.ts";
import { WheelWake } from "../../core/wheel-wake.ts";
import { filmSetting } from "../../core/water.ts";
import { relativeAir, windAt } from "../../core/wind.ts";
import { Engine } from "./sound.ts";
import {
  hoyaBay,
  local,
  constrainCurb,
  schoolCurb,
  arenaCurb,
  ParkingDriver,
  parkingAttempt,
  practiceParking,
} from "../../core/parking.ts";
import { demonstrateHill } from "../../core/academy.ts";
import { mergePlan, bayPlan, parkingPlan, parkingPrompt } from "./parking.ts";

function navigation(net: Network, route: number[], index: number, t: number) {
  let remaining = net.len(route[index]) * (1 - t);
  for (let j = index; j < route.length - 1 && remaining < 170; j++) {
    const a = route[j],
      b = route[j + 1],
      turn = angle(net.segment(b).yaw - net.segment(a).yaw);
    if (net.way(a)[9] && !net.way(b)[9])
      return {
        text: "Sal de la glorieta hacia " + nameOf(net.way(b)),
        remaining,
      };
    if (!net.way(a)[9] && net.way(b)[9]) {
      const exit = itineraryExit(net, route, j + 1);
      return {
        text: exit?.number
          ? "Glorieta · " + exit.number + ".ª salida hacia " + nameOf(exit.road)
          : "Entra en la glorieta",
        remaining,
      };
    }
    if (net.way(a)[9]) {
      remaining += net.len(b);
      continue;
    }
    if (net.choices(a).length > 1 && Math.abs(turn) > 0.41)
      return {
        text:
          "Gira a la " +
          (turn > 0 ? "derecha" : "izquierda") +
          " hacia " +
          nameOf(net.way(b)),
        remaining,
      };
    remaining += net.len(b);
  }
  return {
    text: remaining < 170 ? "Fin del tramo guiado" : "Continúa de frente",
    remaining,
  };
}
export async function drive(
  net: Network,
  s: Settings,
  start: Report["start"],
  route: number[],
  incident?: Incident,
  type = "",
) {
  if (s.wind) await net.loadShelter();
  const straight =
    s.mode === 2 && (s.lesson === 14 || (s.lesson === 21 && s.car === 0))
      ? changeSite(net)
      : undefined;
  const circuit =
    straight &&
    start.edge === straight.edge &&
    Math.abs(start.t - straight.t) < 0.001;
  if (circuit) net = net.withPassingCourse();
  const pass =
    circuit && !incident && s.lesson === 21
      ? new OvertakeLesson(net, straight.edge)
      : undefined;
  const shift =
    circuit && !incident && !s.courseTraffic && !pass
      ? new ChangeLesson(straight.edge)
      : undefined;
  const sim = $("sim"),
    demo =
      type === "rehearsalDemo" ||
      type === "overtakeDemo" ||
      type === "bendDemo" ||
      type === "bendReturn" ||
      type === "motorDemo" ||
      type === "tunnelDemo" ||
      type === "controlsDemo" ||
      type === "prepDemo" ||
      type === "bayDemo" ||
      type === "mergeDemo" ||
      type === "startDemo" ||
      type === "gearDemo" ||
      type === "clutchDemo" ||
      type === "windDemo" ||
      type === "rainDemo" ||
      type === "busDemo" ||
      type === "brakingDemo" ||
      type === "nightDemo" ||
      type === "signalDemo" ||
      type === "changeDemo" ||
      type === "junctionDemo" ||
      type === "yieldDemo" ||
      type === "ringDemo" ||
      type === "parkDemo" ||
      type === "hillDemo" ||
      type === "crossDemo",
    review = !!incident && type !== "retry";
  const itinerary =
    !incident && s.mode === 2 && s.lesson === 24 && s.car === 0
      ? rehearsalSite(net)
      : undefined;
  const rehearsal =
    itinerary &&
    itinerary.edge === start.edge &&
    Math.abs(start.t - itinerary.t) < 0.001
      ? new Rehearsal(net, itinerary)
      : undefined;
  const seated =
    !!rehearsal || (s.mode === 3 && s.examCabin !== false && !incident);
  const explore = !seated && !demo;
  const shortcut = (key: string) => !Object.values(s.keys).includes(key);
  sim.hidden = false;
  sim.innerHTML =
    '<div id="top"><div><b id="streetNow"></b><span id="modeNow"></span></div><div id="nav"></div><div class="buttons"><button id="cycle">C · Exterior</button><button id="pause" aria-label="Pausa">Ⅱ</button></div></div><canvas id="mini" width="360" height="360"></canvas><div id="meter"><div id="gear"></div><div><strong id="speed">0</strong><small> km/h</small><div id="rpm"></div></div><div id="limit"></div></div><div id="status"></div><div id="warning"></div><div id="keys">W / S · Pedales　 A / D · Dirección　 C · Vista　 Esc · Pausa</div><div id="touch"><button data-touch="left">◀</button><button data-touch="right">▶</button><button data-touch="brake">Freno</button><button data-touch="gas">Gas</button></div><section id="paused" hidden><div><div class="menu"><h2>Sesión en pausa</h2><button class="primary" id="resume">Continuar</button><button class="secondary" id="finish">' +
    (demo
      ? "Volver a la lección"
      : review
        ? "Volver al informe"
        : "Finalizar y ver informe") +
    '</button></div><div class="state"><h3>Controles</h3><div id="bindings">' +
    Object.entries(s.keys)
      .map(
        ([, value], i) =>
          "<span>" +
          labels[i] +
          " <kbd>" +
          esc(value.replace("Key", "")) +
          "</kbd></span>",
      )
      .join("") +
    "</div><p>N · Punto muerto　 P · Aparcar　 1 / 3 · Mirar a los lados　 " +
    (shortcut("KeyT") ? "T · Asomarse　 " : "") +
    '2 · Mirar la palanca　 7 · Mirar el navegador　 M · Otra pantalla　 J · Freno instructor　 K · Anotar</p><h3>Estado del coche</h3><p id="telemetry"></p></div></div></section>';
  if (explore) {
    const hint = document.createElement("div");
    hint.id = "cameraHint";
    hint.hidden = true;
    hint.textContent =
      "Cámara libre · Flechas para desplazarte · Arrastra para girar · Re Pág y Av Pág para subir y bajar · 0 para volver";
    sim.append(hint);
    $("bindings").insertAdjacentHTML(
      "afterend",
      "<p>0 · Cámara libre con el tiempo en pausa　9 · Puesto del instructor</p>",
    );
  }
  const engine = new Engine(s.sound, s.car);
  const switchSite =
    !incident && s.mode === 2 && s.lesson === 0 && s.car === 0
      ? controlsSite(net)
      : undefined;
  const place =
    switchSite &&
    start.edge === switchSite.edge &&
    Math.abs(start.t - switchSite.t) < 0.001
      ? hoyaBay(net)
      : undefined;
  const switches = place ? new ControlsLesson(place) : undefined;
  const panel = switches
    ? controlPanel($("keys"), switches, s.keys, demo)
    : undefined;
  const prepared =
    !incident &&
    s.mode === 2 &&
    (s.lesson === 16 || s.lesson === 2) &&
    s.car === 0
      ? reverseSite(net)
      : undefined;
  const dir = start.edge < 0 ? 1 : -1;
  const bendStart =
    !incident && s.mode === 2 && s.lesson === 18 && s.car === 0
      ? bendsSite(net, dir)
      : undefined;
  const bends =
    bendStart &&
    bendStart.edge === start.edge &&
    Math.abs(start.t - bendStart.t) < 0.001
      ? new BendLesson(net, dir)
      : undefined;
  const rampStart =
    !incident && s.mode === 2 && s.lesson === 19 && s.car === 0
      ? motorwaySite(net)
      : undefined;
  const motor =
    rampStart &&
    rampStart.edge === start.edge &&
    Math.abs(start.t - rampStart.t) < 0.001
      ? new MotorwayLesson(net)
      : undefined;
  let motorEnd = false;
  const entrance =
    !incident && s.mode === 2 && s.lesson === 20 && s.car === 0
      ? tunnelSite(net)
      : undefined;
  const tunnel =
    entrance &&
    entrance.edge === start.edge &&
    Math.abs(start.t - entrance.t) < 0.001
      ? new TunnelLesson(net)
      : undefined;
  const aligned =
    prepared &&
    start.edge === prepared.edge &&
    Math.abs(start.t - prepared.t) < 0.001;
  const back = aligned && s.lesson === 16 ? new ReverseBayLesson() : undefined;
  const prep = aligned && s.lesson === 2 ? new Preparation() : undefined;
  let tour: ReturnType<Preparation["demo"]> | undefined;
  const departure =
    !incident && s.mode === 2 && s.lesson === 8 && s.car === 0
      ? mergeSite(net)
      : undefined;
  const row =
    departure &&
    start.edge === departure.edge &&
    Math.abs(start.t - departure.t) < 0.001
      ? hoyaBay(net)
      : undefined;
  const merge = row ? new MergeLesson(net, row) : undefined;
  let c = incident
    ? restoreVehicle(incident.frames[0].car)
    : (switches?.car ??
      prep?.car ??
      merge?.player ??
      vehicle(
        s.car,
        back ? reversePose() : net.point(start.edge, start.t, true),
        practiceLoad(s),
      ));
  const initialDistance = c.dist;
  const spec = drivingSpec(c),
    view = new View(net, seated ? { ...s, parkingAid: false } : s, c);
  const departureHour =
    !demo &&
    !incident &&
    !circuit &&
    (s.mode === 0 || s.mode === 1 || s.mode === 4)
      ? view.solar.hour + view.solar.minute / 60
      : undefined;
  view.world.districtHour =
    review && incident ? incident.frames[0].districtHour : departureHour;
  if (review && incident)
    view.world.crowdLevel = incident.frames[0].crowdLevel ?? 0;
  const entry = document.createElement("section");
  entry.id = "entry";
  entry.setAttribute("role", "status");
  entry.innerHTML =
    "<div><span></span><strong></strong><div><i></i></div><small>Preparando el entorno…</small></div>";
  entry.querySelector("span")!.textContent = spec.name;
  entry.querySelector("strong")!.textContent = nameOf(net.way(start.edge));
  sim.append(entry);
  if (switches) {
    view.mode = 1;
    $("cycle").textContent = "C · " + cameras[1];
    if (demo) $<HTMLButtonElement>("cycle").disabled = true;
  }
  if (seated) {
    view.mode = 1;
    const label = $<HTMLButtonElement>("cycle");
    label.disabled = true;
    label.textContent = "Solo conductor";
    $("mini").style.visibility = "hidden";
    $("keys").textContent = "1 / 3 · Mirar a los lados　 Esc · Pausa";
  }
  if (prep) {
    view.mode = 1;
    $("cycle").textContent = "C · " + cameras[1];
    if (demo) $<HTMLButtonElement>("cycle").disabled = true;
    $("keys").classList.add("inspection");
    $("keys").innerHTML =
      "<div>" +
      shortcuts
        .map((n, i) => '<span title="' + views[i] + '">' + n + "</span>")
        .join("") +
      '</div><small id="foot"></small>';
  }
  if (incident) {
    view.mode = type === "inside" ? 1 : 0;
    $("cycle").textContent = "C · " + cameras[view.mode];
    start = { edge: incident.edge, t: net.project(c, incident.edge).t };
  }
  try {
    view.world.departure.prepare(
      c,
      view.world.quality === 2 && net.gc23.byEdge.has(Math.abs(start.edge)),
      net.gc23.byEdge.values(),
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    );
    await view.world.update(c);
  } catch (e) {
    engine.close();
    view.destroy();
    throw e;
  }
  if (
    !incident &&
    view.world.blocked(bodyCenter(c, spec), spec.width, spec.length)
  ) {
    const candidate = [0.5, 0.25, 0.75, 0.1, 0.9].find(
      (v) =>
        !view.world.blocked(
          bodyCenter(net.point(start.edge, v, true), cars[s.car]),
          spec.width,
          spec.length,
        ),
    );
    if (switches || prep || merge || back || candidate === undefined) {
      view.destroy();
      engine.close();
      throw new Error(
        "La salida cruza un edificio cartografiado. Elige otro tramo.",
      );
    }
    start = { ...start, t: candidate };
    c = vehicle(s.car, net.point(start.edge, candidate, true), practiceLoad(s));
  }
  let safe = { x: c.x, z: c.z, yaw: c.yaw };
  const station =
    !incident && s.mode === 2 && s.lesson === 9 ? busSite(net) : undefined;
  const transit =
    station &&
    station.edge === start.edge &&
    Math.abs(start.t - station.t) < 0.001
      ? new BusLesson(station, c)
      : undefined;
  const avenue =
    !incident && s.mode === 2 && s.lesson === 23 && s.weather === 2
      ? arenaSite(net)
      : undefined;
  const rain =
    avenue && avenue.edge === start.edge && Math.abs(start.t - avenue.t) < 0.001
      ? new RainLesson()
      : undefined;
  const road =
    !incident && s.mode === 2 && s.lesson === 6 && !spec.auto && !s.assist
      ? gearSite(net)
      : undefined;
  const gears =
    road && start.edge === road.edge && Math.abs(start.t - road.t) < 0.001
      ? new GearLesson()
      : undefined;
  if (gears) {
    $("keys").classList.add("bite", "gears");
    $("keys").innerHTML =
      '<div><b id="stroke"></b><span id="sliding"></span></div><div class="travel"><i id="targetRPM"></i><i id="shaftRPM"></i></div><div><span id="load"></span><span id="loss"></span></div>';
  }
  const practice =
    !incident &&
    s.mode === 2 &&
    (s.lesson === 4 || s.lesson === 3) &&
    !spec.auto &&
    !s.assist
      ? clutchSite(net)
      : undefined;
  const atPark =
    practice &&
    start.edge === practice.edge &&
    Math.abs(start.t - practice.t) < 0.001;
  const bite = atPark && s.lesson === 4 ? new ClutchLesson() : undefined;
  const startup = atPark && s.lesson === 3 ? new StartLesson(c) : undefined;
  let plot: StartPlot | undefined;
  if (startup) {
    $("keys").classList.add("bite", "gears", "startup");
    $("keys").innerHTML =
      '<div><b id="stroke"></b><span id="sliding"></span></div><canvas id="ignitionChart" width="600" height="94" aria-label="Régimen y tensión durante los primeros 2,5 s"></canvas><div><span id="load"></span><span id="loss"></span></div>';
    plot = new StartPlot($<HTMLCanvasElement>("ignitionChart"));
  }
  if (bite) {
    $("keys").classList.add("bite");
    $("keys").innerHTML =
      '<div><b id="stroke"></b><span id="sliding"></span></div><div class="travel"><i id="position"></i></div><div><span id="load"></span><span id="loss"></span></div>';
  }
  const stretch =
    !incident && s.mode === 2 && s.lesson === 5 && s.wind
      ? windSite(net)
      : undefined;
  const steering =
    stretch &&
    start.edge === stretch.edge &&
    Math.abs(start.t - stretch.t) < 0.001
      ? new WindLesson()
      : undefined;
  const scripted =
    switches ||
    merge ||
    rehearsal ||
    pass ||
    bends ||
    motor ||
    tunnel ||
    back ||
    prep ||
    transit ||
    rain ||
    steering ||
    bite ||
    gears ||
    startup;
  const traffic = new Traffic(
    net,
    scripted ? 0 : s.density,
    s.seed,
    s.weather === 2,
    departureHour,
  );
  traffic.walkerShare(s.walkers / 100);
  view.world.landingDelay =
    review && incident ? incident.frames[0].landingDelay : traffic.landingDelay;
  view.world.landingSteps =
    review && incident ? incident.frames[0].landingSteps : traffic.landingSteps;
  if (rain) traffic.cycles.lesson = rain;
  if (transit) traffic.service.runs = [transit.lead, transit.opposite];
  const junction =
    !incident && s.mode === 2
      ? s.lesson === 10
        ? junctionSite(net)
        : s.lesson === 12
          ? feriaSite(net)
          : s.lesson === 13
            ? ringSite(net)
            : undefined
      : undefined;
  const ring =
    junction &&
    start.edge === junction.edge &&
    Math.abs(start.t - junction.t) < 0.001
      ? s.lesson === 10
        ? new JunctionLesson(net)
        : s.lesson === 12
          ? new YieldLesson()
          : new RingLesson()
      : undefined;
  const night = s.lesson === 22 && view.solar.dipped;
  const site =
    !incident && s.mode === 2 && (s.lesson === 11 || night)
      ? signalSite(net, night)
      : undefined;
  const signals =
    site && start.edge === site.edge && Math.abs(start.t - site.t) < 0.001
      ? new SignalLesson(net, night)
      : undefined;
  // The lessons with their own cars decide who is on the road.
  const openRoad =
    !scripted && !ring && !signals && !shift && !incident && !demo;
  // The examiner and the teacher look at the same things.
  const examiner =
      s.mode === 3 && openRoad
        ? new Examiner(net, s.minutes * 60, s.seed, route)
        : undefined,
    coach = s.mode === 5 && openRoad ? new Coach(s.detail) : undefined,
    watch = examiner || coach ? new Watch(net) : undefined;
  view.world.signalOffset =
    signals || rehearsal
      ? signalOffset
      : (incident?.frames[0].signalOffset ?? 0);
  if (merge) traffic.agents = merge.actors;
  else if (rehearsal) traffic.agents = rehearsal.signal.actors;
  else if (pass) traffic.agents = pass.actors;
  else if (bends) traffic.agents = bends.actors;
  else if (motor) traffic.agents = motor.actors;
  else if (tunnel) traffic.agents = tunnel.actors;
  else if (signals) traffic.agents = signals.actors;
  else if (shift) traffic.agents = shift.actors;
  else if (ring instanceof JunctionLesson) traffic.service.runs = [ring.lead];
  else if (ring) traffic.agents = [ring.actor];
  else {
    const loops =
      !incident && traffic.density ? await loadLoops(net) : undefined;
    if (loops) {
      traffic.fleet = new Fleet(
        net,
        loops,
        traffic.density,
        s.seed % 86400,
        departureHour,
      );
      traffic.fleet.fill(s.vehicles / 100);
    }
    const oncoming =
      !incident &&
      traffic.density &&
      !traffic.fleet &&
      meetingDriver(net, start);
    if (oncoming) traffic.agents.push(oncoming);
    traffic.populate(c);
  }
  const motion = openRoad ? new TrafficMotion() : undefined;
  const trafficFrame = () => {
    const all = traffic.participants;
    return motion ? motion.frame(all, ticks) : all;
  };
  const coachFaults: import("../../core/watch.ts").Fault[] = [];
  const tutor = watch ? new Tutor(sim, (n) => answer(n)) : undefined;
  function answer(n: number) {
    if (examiner?.answer(n) !== undefined) engine.click(1900, 0.05);
  }
  const report: Report = {
    id: Date.now(),
    time: 0,
    start,
    config: {
      ...s,
      loadout: c.loadout ?? 0,
      hillAssist: !demo && hillAssistEnabled(s),
      examCabin: s.mode === 3 ? seated : s.examCabin,
      solarDate: view.solar.date,
      hour: view.solar.hour,
      minute: view.solar.minute,
      profiles: [s.profile],
      favorites: [],
      edited: [],
      last: null,
    },
    route: [...route],
    street: nameOf(net.way(start.edge)),
    distance: 0,
    vmax: 0,
    events: [],
    brakes: 0,
    accels: 0,
    shifts: 0,
    track: [],
    version: [net.meta.stamp, net.layerVersion].join("/"),
  };
  const platform =
    !incident && s.mode === 2 && s.lesson === 7 ? brakingSite(net) : undefined;
  const braking =
    platform &&
    start.edge === platform.edge &&
    Math.abs(start.t - platform.t) < 0.001
      ? new BrakingLesson(platform, c)
      : undefined;
  if (bends) report.bends = bends.attempt;
  if (motor) report.motorway = motor.attempt;
  if (tunnel) report.tunnel = tunnel.attempt;
  if (merge) {
    report.merge = merge.attempt;
    view.parkingCamera = true;
  }
  if (switches) report.switches = switches.attempt;
  if (prep) report.preparation = prep.attempt;
  if (back) report.reverseBay = back.attempt;
  if (startup) report.startup = startup.attempt;
  if (gears) report.gears = gears.attempt;
  if (bite) report.bite = bite.attempt;
  if (steering) report.steering = steering.attempt;
  if (rain) report.rain = rain.attempt;
  if (transit) report.transit = transit.attempt;
  if (braking) report.braking = braking.attempt;
  if (signals) report.signals = signals.attempt;
  if (rehearsal) report.rehearsal = rehearsal.attempt;
  if (pass) report.overtake = pass.attempt;
  if (shift) report.change = shift.attempt;
  if (ring instanceof JunctionLesson) report.junction = ring.attempt;
  else if (ring instanceof YieldLesson) report.yield = ring.attempt;
  else if (ring) report.ring = ring.attempt;
  const hillStart = { x: c.x, z: c.z, yaw: c.yaw };
  let hold =
      (!!prep ||
        !!startup ||
        !!rehearsal ||
        !!pass ||
        !!bends ||
        !!motor ||
        !!tunnel ||
        !!merge ||
        !!back ||
        !!signals?.attempt.night) &&
      !demo,
    furthest = 0;
  const bay = view.world.bay;
  const cross = rehearsal?.crossing ?? traffic.crossing,
    approach = crossingSite(net);
  if (
    !review &&
    cross &&
    approach &&
    s.mode === 2 &&
    s.lesson === 9 &&
    start.edge === approach.edge &&
    Math.abs(start.t - approach.t) < 0.001
  ) {
    report.crossing = cross.attempt = crossingAttempt();
    practiceCrossing(report.crossing, c, cross.at);
  }
  if (
    bay &&
    s.mode === 2 &&
    s.lesson === 15 &&
    !review &&
    start.edge === bay.edge &&
    Math.abs(start.t - bay.t) < 0.001
  ) {
    report.parking = parkingAttempt(c, bay);
    hold = true;
    view.world.markBay(bay);
    view.parkingCamera = true;
  }
  const parkingDriver =
    type === "parkDemo" && bay ? new ParkingDriver(bay) : undefined;
  let demonstrationStep = "";
  if (s.mode === 2 && s.lesson === 17 && !review) {
    const slope = net.contactPlane(c, start.edge, spec).grade;
    if (slope >= 0.04) {
      report.hill = { grade: slope, progress: 0, rollback: 0, done: false };
      hold = true;
    }
  }
  if (demo || review) $("touch").hidden = true;
  else if (
    report.preparation ||
    report.merge ||
    report.rehearsal ||
    report.overtake ||
    report.bends ||
    report.motorway ||
    report.tunnel ||
    report.startup ||
    report.gears ||
    report.bite ||
    report.steering ||
    report.rain ||
    report.transit ||
    report.braking ||
    report.hill ||
    report.parking ||
    report.signals ||
    report.change ||
    report.junction ||
    report.yield ||
    report.ring ||
    report.crossing ||
    (s.mode === 2 && s.lesson === 16)
  ) {
    const pad = document.createElement("div");
    pad.id = "manoeuvre";
    const manual = !spec.auto && !s.assist;
    pad.innerHTML =
      (manual ? '<button data-touch="clutch">Embrague</button>' : "") +
      '<button data-touch="up">' +
      (manual ? "＋" : "D") +
      "</button>" +
      '<button data-touch="reverse">R</button>' +
      '<button data-touch="hand">F. mano</button>' +
      '<button data-touch="rightTurn" aria-label="Intermitente derecho">↱</button>';
    if (startup)
      pad.innerHTML =
        '<button data-touch="clutch">Embrague</button><button data-touch="down">−</button><button data-touch="start">Contacto</button><button data-touch="up">＋</button><button data-touch="hand">F. mano</button>';
    if (bite || gears)
      pad.innerHTML =
        '<button data-touch="clutch">Embrague</button><button data-touch="up">＋</button><button data-touch="down">−</button>';
    if (shift || merge)
      pad.innerHTML = pad.innerHTML
        .replace("rightTurn", "leftTurn")
        .replace("derecho", "izquierdo")
        .replace("↱", "↰");
    if (rain || (steering && s.weather === 2) || signals?.attempt.night)
      pad.innerHTML =
        (manual
          ? '<button data-touch="clutch">Embrague</button><button data-touch="up">＋</button>'
          : "") +
        (signals?.attempt.night
          ? '<button data-touch="hand">F. mano</button>'
          : "") +
        '<button data-touch="lights">Luces</button><button data-touch="wiper">Limpia</button>';
    if (tunnel || motor || bends || rehearsal)
      pad.innerHTML =
        '<button data-touch="hand">F. mano</button><button data-touch="lights">Luces</button>';
    if (pass)
      pad.innerHTML =
        '<button data-touch="hand">F. mano</button><button data-touch="leftTurn" aria-label="Intermitente izquierdo">↰</button><button data-touch="rightTurn" aria-label="Intermitente derecho">↱</button><button data-touch="lights">Luces</button>';
    if ((bends || pass || rehearsal) && s.weather === 2)
      pad.innerHTML += '<button data-touch="wiper">Limpia</button>';
    if (prep) {
      pad.classList.add("prepare");
      pad.innerHTML =
        shortcuts
          .map(
            (n, i) =>
              '<button data-touch="Digit' +
              n +
              '" aria-label="' +
              views[i] +
              '">' +
              n +
              "</button>",
          )
          .join("") +
        '<button data-touch="belt">Cinturón</button><button data-touch="start">Contacto</button><button data-touch="up">D</button><button data-touch="hand">F. mano</button><button data-touch="KeyP">P</button>';
    }
    $("touch").append(pad);
  } else if (openRoad) {
    // Everything that a drive needs without a keyboard. The second row holds
    // what is used now and then, and the examiner asks for it at the start.
    const manual = !spec.auto && !s.assist,
      row = (cls: string, list: [string, string, string?][]) =>
        '<div class="' +
        cls +
        '">' +
        list
          .map(
            ([key, text, name]) =>
              '<button data-touch="' +
              key +
              '"' +
              (name ? ' aria-label="' + name + '"' : "") +
              ">" +
              text +
              "</button>",
          )
          .join("");
    $("touch").insertAdjacentHTML(
      "beforeend",
      '<div id="manoeuvre" class="road' +
        (examiner ? " open" : "") +
        '">' +
        row("more", [
          ["belt", "Cinturón"],
          ["lights", "Luces"],
          ["high", "Largas"],
          ["fog", "Niebla"],
          ["wiper", "Limpia"],
          ["horn", "Claxon"],
          ["hazard", "Avería"],
          ["start", "Contacto"],
        ]) +
        "</div>" +
        row("often", [
          ["leftTurn", "↰", "Intermitente izquierdo"],
          ["hand", "F. mano"],
          ...((manual
            ? [
                ["clutch", "Embrague"],
                ["down", "−", "Bajar marcha"],
                ["up", "＋", "Subir marcha"],
              ]
            : [
                ["KeyP", "P", "Aparcar"],
                ["up", "D", "Marcha adelante"],
              ]) as [string, string, string?][]),
          ["reverse", "R", "Marcha atrás"],
          ["rightTurn", "↱", "Intermitente derecho"],
        ]) +
        '<button data-touch="Peek" aria-label="Mantén para asomarte">Asomarse</button><button class="fold" aria-label="Más mandos">Mandos</button></div></div>',
    );
    sim.querySelector<HTMLElement>("#manoeuvre .fold")!.onclick = () =>
      $("manoeuvre").classList.toggle("open");
  }
  if (s.mode === 4) {
    $("keys").style.display = "block";
  }
  const abort = new AbortController(),
    opt = { signal: abort.signal };
  const keys = new Set<string>(),
    u: Input = { gas: 0, brake: 0, clutch: 0, steer: 0, hand: false };
  let edge = start.edge,
    rough = false,
    paused = false,
    // The examiner asks for the belt, so there it starts unfastened.
    belt = !prep && !examiner,
    lights =
      !switches && !tunnel && !signals?.attempt.night && view.solar.dipped,
    turn = 0,
    wiper = false,
    high = false,
    fog = false,
    hornUntil = 0,
    mouse = 0,
    last = performance.now(),
    t = 0,
    ticks = 0,
    lastWarning = -5,
    rollback = 0,
    stopped = false,
    limitTimer = 0,
    wet = s.weather === 2,
    water = wet ? filmSetting(s.water) : 0;
  const panelState = () => ({
    lights,
    high,
    fog,
    turn,
    wiper,
    brake: u.brake > 0.55 || c.hillHolding,
  });
  const physicsClock = new PhysicsClock(step);
  const budget = new FrameBudget(),
    historyFrames = new FrameHistory();
  const playback =
    water && review && incident ? new ReplayWake(net, incident) : undefined;
  const wake = playback?.film ?? (water ? new WheelWake() : undefined);
  if (view.world.reflection) view.world.reflection.wake = wake;
  if (water) report.water = { depth: 0, share: 0, drag: 0 };
  let aux: Window | null = null,
    previousBrake = false,
    previousGas = false,
    instructor = false,
    navIndex = 0,
    said = "",
    colliding = false,
    frame = 0,
    lastFrame = 0,
    done = false,
    looking = false,
    consoleView = false,
    drag = false;
  let finish: () => void;
  const ended = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const recent: Frame[] = [],
    cooldown = new Map<EventKind, number>(),
    ctx = $<HTMLCanvasElement>("mini").getContext("2d")!;
  const snapshot = (): Frame => ({
    time: t,
    car: {
      ...c,
      clutch: { ...c.clutch },
      shaft: { ...c.shaft },
      starter: { ...c.starter },
      electrical: { ...c.electrical },
      tyres: c.tyres.map((t) => ({ ...t })),
    },
    signalOffset: view.world.signalOffset || undefined,
    districtHour: view.world.districtHour,
    landingDelay:
      traffic.landingDelay[0] ||
      traffic.landingDelay[1] ||
      traffic.landingSteps.some(Boolean)
        ? [...traffic.landingDelay]
        : undefined,
    landingSteps: traffic.landingSteps.some(Boolean)
      ? [...traffic.landingSteps]
      : undefined,
    crowdLevel: view.world.crowdLevel,
    walker: view.world.parkWalker,
    junctionWalker: view.world.junctionWalker,
    riders: view.world.riders.length
      ? view.world.riders.map((r) => ({ ...r }))
      : undefined,
    arenaWalker: view.world.arenaWalker,
    avenueWalkers: view.world.avenueWalkers.length
      ? view.world.avenueWalkers
      : undefined,
    actors: trafficFrame().map((a) => {
      // Vehicle poses between traffic decisions use reusable wheel buffers.
      const chassis = a.chassis && {
        ...a.chassis,
        rotation: a.chassis.rotation.slice(),
      };
      if (a.bus !== undefined) return { ...a, chassis };
      const { x, z, yaw, edge, v, braking, indicator, reversing, wheel, slot } =
        a;
      return {
        x,
        z,
        yaw,
        edge,
        v,
        braking,
        indicator,
        reversing,
        wheel,
        chassis,
        slot,
      };
    }),
    controls: { input: { ...u }, edge, turn, lights, high, fog, wiper, belt },
  });
  let shownState = "",
    cockpit: boolean | undefined;
  const meter = $("meter"),
    limit = $("limit"),
    keysHint = $("keys");
  limit.title = "Límite OSM sin verificar";
  // A read of textContent doesn't force layout. Keep each text node until
  // its value really changes, including in the hidden external speedometer.
  function showText(node: HTMLElement, value: string) {
    if (node.textContent !== value) node.textContent = value;
  }
  function hide(node: HTMLElement, value: boolean) {
    if (node.hidden !== value) node.hidden = value;
  }
  // A fault says first how serious it is. The rest are plain notices.
  function warn(text: string, score?: string) {
    const el = $("warning");
    el.textContent = text;
    if (score) {
      const label = document.createElement("small");
      label.textContent =
        { L: "Falta leve", D: "Falta deficiente", E: "Falta eliminatoria" }[
          score
        ] ?? "Aviso";
      el.prepend(label);
    }
    el.dataset.grade = score ?? "";
    lastWarning = t;
  }
  function log(kind: EventKind, note = "") {
    if (
      review ||
      ((!note || kind === "off") &&
        t - (cooldown.get(kind) ?? -10) < (kind.includes("tall") ? 1 : 6))
    )
      return;
    cooldown.set(kind, t);
    // The lesson and the exam do count what happens with the simulated signs.
    // Whoever is hit while standing still is not to blame.
    if (watch && kind === "stop") kind = "halt";
    else if (watch && kind === "off" && note.startsWith("Contacto"))
      kind = "crash";
    const score = grade(kind, {
      assist: spec.auto || s.assist,
      verified: !!watch && (kind !== "crash" || pace > 0.4),
    });
    report.events.push({
      time: t,
      edge,
      kind,
      note,
      grade: score,
      frames: [...recent, snapshot()],
    });
    if (coach && kind !== "off") coachFaults.push({ kind, note });
    if (coach || (examiner && !s.examLive)) return;
    warn(note || rules.events[kind][2], score);
  }
  function pause() {
    if (done) return;
    paused = !paused;
    historyFrames.interrupt();
    budget.interrupt();
    $("paused").hidden = !paused;
    keys.clear();
    last = performance.now();
    if (paused) {
      engine.ctx?.suspend();
      $("telemetry").textContent =
        clock(t) +
        " · " +
        (c.dist / 1000).toFixed(2) +
        " km · " +
        historyFrames.label() +
        " · Escena " +
        ((view.lighting && view.renderer.domElement.dataset.sceneSize) ||
          view.renderer.domElement.width +
            "x" +
            view.renderer.domElement.height) +
        " · Volante " +
        Math.round(wheelDegrees(c, s.steeringDegrees)) +
        "° · Par estimado antes de asistencia " +
        steeringTorque(c, s.steeringDegrees).toFixed(1) +
        " N·m · Presión " +
        Math.round(100 * c.pressure) +
        " %" +
        (!spec.ev
          ? " · Reserva del servofreno " +
            Math.round((c.servoReserve ?? 1) * 100) +
            " %"
          : "") +
        " · Frenos estimados (DI / DD / TI / TD) " +
        c.tyres.map((t) => Math.round(t.brakeTemp ?? 20)).join(" / ") +
        " °C" +
        " · Batería auxiliar " +
        c.starter.volts.toFixed(2) +
        " V · " +
        (c.starter.charge * 100).toFixed(2) +
        " % · " +
        (c.electrical.amperes < 0 ? "Recarga " : "Descarga ") +
        Math.abs(c.electrical.amperes).toFixed(1) +
        " A · Accesorios " +
        Math.round(c.electrical.watts) +
        " W" +
        (water
          ? " · Agua por rueda " +
            c.tyres.map((t) => (t.film ?? 0).toFixed(2)).join(" / ") +
            " mm · Resistencia " +
            c.tyres.reduce((sum, t) => sum + (t.waterDrag ?? 0), 0).toFixed(1) +
            " N"
          : "") +
        (spec.auto && !spec.ev
          ? " · Convertidor al ralentí · " +
            Math.round(c.converterWatts) +
            " W · " +
            (c.converterJoules / 1000).toFixed(1) +
            " kJ estimados"
          : !spec.auto && !s.assist
            ? " · Embrague estimado " +
              Math.round(c.clutch.lining) +
              " °C · " +
              (c.clutch.joules / 1000).toFixed(1) +
              " kJ · Eje primario " +
              Math.round(c.shaft.rpm) +
              " rpm · Sincronizador " +
              Math.round(c.shaft.joules) +
              " J"
            : "");
      window.speechSynthesis?.cancel();
    } else engine.ctx?.resume();
  }
  let previousCamera = 0;
  let stillActors: Participant[] = [];
  let stillTime = 0;
  function free() {
    if (!explore || paused || entry.isConnected) return;
    const leaving = !!view.free;
    keys.clear();
    drag = looking = consoleView = false;
    view.look = view.tilt = 0;
    sim.classList.toggle("exploring", !leaving);
    $("cameraHint").hidden = leaving;
    if (leaving) {
      view.free = undefined;
      view.mode = previousCamera;
      engine.ctx?.resume();
    } else {
      engine.ctx?.suspend();
      previousCamera = view.mode;
      view.free = new FreeCamera(c.yaw);
      view.mode = 7;
      view.glance(undefined, 0);
    }
    $("cycle").textContent = leaving ? "C · " + cameras[view.mode] : "Volver";
    last = performance.now();
  }
  function cycle(target?: number) {
    if (entry.isConnected || seated || paused || (demo && (prep || switches)))
      return;
    if (view.free) return free();
    view.mode = target ?? (view.mode + 1) % cameras.length;
    view.look = view.tilt = 0;
    $("cycle").textContent = "C · " + cameras[view.mode];
  }
  function change(n: number) {
    if (switches) return;
    const prev = c.gear;
    if (!shiftGear(c, n, u.clutch, s.assist))
      warn(
        !spec.auto && !s.assist && n > 0 && gearRPM(c, n) > 6600
          ? "Reduce la velocidad · superarías las 6600 rpm"
          : "Pisa el embrague o detén el coche para cambiar",
      );
    else if (prev !== c.gear) report.shifts++;
  }
  function button(code: string) {
    const k = s.keys;
    if (code === "Digit0" && shortcut(code)) return free();
    if (view.free) return;
    if (code === "Digit9" && shortcut(code) && explore) return cycle(8);
    if (code === k.camera) cycle();
    if (review || demo) return;
    // A tap may start and finish between two animation frames. Release the
    // initial latch on the event, then keep braking only while held.
    if (switches && (code === k.start || code === k.hand)) return;
    if (code === k.hand) hold = false;
    if (code === k.start) {
      const issue = prep
        ? prep.key(u, belt)
        : startup
          ? startup.key(c, u)
          : ignition(c, spec, u.clutch, s.assist);
      if (issue) warn(issue);
    }
    if (code === k.up) change(spec.auto || s.assist ? 1 : c.gear + 1);
    if (code === k.down) change(spec.auto || s.assist ? 0 : c.gear - 1);
    if (code === k.reverse) change(-1);
    if (code === "KeyN") change(0);
    if (code === "KeyP" && spec.auto && Math.abs(c.v) < 0.2) {
      change(0);
      c.park = true;
    }
    if (code === k.belt) {
      belt = !belt;
      engine.click(belt ? 2480 : 1520, belt ? 0.065 : 0.093);
      warn(belt ? "Cinturón abrochado" : "Cinturón desabrochado");
    }
    if (code === k.lights) {
      lights = !lights;
      if (!switches) warn(lights ? "Luces de cruce" : "Luces apagadas");
    }
    if (code === k.horn && c.electrical.intensity) {
      engine.beep(365, 0.55);
      hornUntil = t + 0.55;
    }
    if (code === k.high) {
      high = !high;
      if (high) lights = true;
    }
    if (code === k.fog) {
      fog = !fog;
      if (fog) lights = true;
    }
    if (!lights) high = fog = false;
    if (code === k.wiper) wiper = !wiper;
    if (code === k.leftTurn) turn = turn === -1 ? 0 : -1;
    if (code === k.rightTurn) turn = turn === 1 ? 0 : 1;
    if (code === k.hazard) turn = turn === 2 ? 0 : 2;
    const control = (
      [
        [k.lights, "lights"],
        [k.high, "high"],
        [k.horn, "horn"],
        [k.wiper, "wiper"],
        [k.hazard, "hazard"],
        [k.fog, "fog"],
      ] as [string, Control][]
    ).find(([key]) => key === code);
    if (control) examiner?.operate(control[1]);
    if (/^Digit[123]$/.test(code)) answer(Number(code[5]) - 1);
    if (code === "KeyK") {
      pause();
      const message = window.prompt("Observación del instructor");
      if (message) log("help", message);
    }
    if (code === "KeyM") {
      aux = window.open("", "JustDriveInstrumentos", "width=640,height=320");
      if (aux) {
        aux.document.title = "JustDrive · Instrumentos";
        aux.document.body.style.cssText =
          "font:600 5vw system-ui;color:#ffcd38;background:#10171d;text-align:center;padding:8vh 0;white-space:pre-line";
      }
    }
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.repeat || entry.isConnected) return;
      if (e.code === "Escape") {
        if (view.free) return free();
        pause();
        return;
      }
      if (paused) return;
      keys.add(e.code);
      button(e.code);
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    },
    opt,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opt);
  window.addEventListener(
    "blur",
    () => {
      keys.clear();
      if (view.free) free();
      if (!entry.isConnected && !paused && !aux && !review) pause();
    },
    opt,
  );
  // The mirrors on the screen keep clear of the teacher and the examiner,
  // whose panel grows with the text. Free driving has no panel.
  const tutorBox = document.getElementById("tutor");
  const uncover = () => {
    const box = tutorBox?.getBoundingClientRect(),
      { height } = sim.getBoundingClientRect();
    view.covered = box?.height
      ? {
          left: box.left / height,
          right: box.right / height,
          bottom: box.bottom / height,
        }
      : undefined;
  };
  if (tutorBox) {
    const size = new ResizeObserver(uncover);
    size.observe(tutorBox);
    abort.signal.addEventListener("abort", () => size.disconnect());
  }
  window.addEventListener(
    "resize",
    () => {
      view.resize();
      uncover();
    },
    opt,
  );
  $("view").onpointerdown = (e) => {
    drag = true;
    $("view").setPointerCapture(e.pointerId);
  };
  $("view").onpointermove = (e) => {
    if (view.free) {
      if (drag) view.free.rotate(e.movementX, e.movementY);
      return;
    }
    if (drag) {
      view.look += e.movementX * 0.006;
      view.tilt = clamp(view.tilt - e.movementY * 0.004, -1.32, 0.55);
    } else if (s.mouse)
      mouse = clamp((e.clientX / innerWidth - 0.5) * 2, -1, 1);
  };
  $("view").onpointerup = () => {
    drag = false;
    view.look = view.tilt = 0;
  };
  $("pause").onclick = $("resume").onclick = pause;
  $("cycle").onclick = () => cycle();
  $("finish").onclick = () => finish();
  if (openRoad && s.mode !== 3) {
    sim
      .querySelector("#paused .state")!
      .insertAdjacentHTML(
        "afterbegin",
        '<h3>Tráfico</h3><div class="flow">' + flowControls(s) + "</div>",
      );
    $("paused").oninput = (e) => {
      const el = e.target as HTMLInputElement;
      if (!el.dataset.key) return;
      setFlow(s, el.dataset.key, +el.value);
      showFlow($("paused"), s);
    };
    $("paused").onchange = async () => {
      if (!traffic.fleet && s.vehicles) {
        const loops = await loadLoops(net);
        if (loops)
          traffic.fleet = new Fleet(
            net,
            loops,
            3,
            s.seed % 86400,
            departureHour,
          );
      }
      traffic.walkerShare(s.walkers / 100);
      traffic.flood(s.density, s.vehicles / 100, c, t);
      Object.assign(settings, {
        density: s.density,
        vehicles: s.vehicles,
        walkers: s.walkers,
      });
      save();
    };
  }
  sim.querySelectorAll<HTMLButtonElement>("[data-touch]").forEach((el) => {
    const code =
      s.keys[el.dataset.touch as keyof Settings["keys"]] ?? el.dataset.touch!;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      keys.add(code);
      if (
        !entry.isConnected &&
        !paused &&
        (el.closest("#manoeuvre") || el.closest(".controls"))
      )
        button(code);
    };
    el.onpointercancel =
      el.onlostpointercapture =
      el.onpointerup =
        () => keys.delete(code);
  });
  function minimap() {
    const showPlan = !!(bay && report.parking && distance(c, bay.center) < 10);
    const nearBay = back && distance(c, slot) < 9;
    const pullingOut = merge && distance(c, merge.bay.center) < 23;
    ctx.canvas.classList.toggle(
      "parking",
      !!nearBay || showPlan || !!pullingOut,
    );
    if (pullingOut) return mergePlan(ctx, c, merge);
    if (nearBay) return bayPlan(ctx, c, back.attempt);
    if (showPlan)
      return parkingPlan(ctx, bay!, c, traffic.agents, report.parking!);
    if (pass) return passPlan(ctx, c, pass);
    if (bends) return bendPlan(ctx, c, bends);
    if (motor) return motorwayPlan(ctx, c, motor.actors);
    const scale = 1.36;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#2b3033";
    ctx.fillRect(0, 0, 360, 360);
    ctx.translate(180, 197);
    ctx.rotate(-c.yaw - Math.PI / 2);
    ctx.scale(scale, scale);
    const aerial = view.world.ortho.image;
    if (
      aerial?.width &&
      c.x >= 43800 &&
      c.x <= 47400 &&
      c.z >= 9400 &&
      c.z <= 13000
    ) {
      ctx.globalAlpha = 0.53;
      ctx.drawImage(aerial, 44000 - c.x, 9600 - c.z, 3200, 3200);
      ctx.globalAlpha = 1;
    }
    const draw = (j: number) => {
      const a = net.node(net.from(j)),
        b = net.node(net.to(j));
      ctx.moveTo(a.x - c.x, a.z - c.z);
      ctx.lineTo(b.x - c.x, b.z - c.z);
    };
    ctx.beginPath();
    for (const j of net.near(c.x, c.z, 170)) draw(j);
    ctx.lineCap = "round";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#9aa09f";
    ctx.stroke();
    ctx.beginPath();
    route.slice(navIndex, navIndex + 90).forEach(draw);
    ctx.strokeStyle = "#ff5a36";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#f5a81c";
    ctx.strokeStyle = "#191c1e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(180, 170);
    ctx.lineTo(165, 212);
    ctx.lineTo(180, 205);
    ctx.lineTo(195, 212);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  const northStop = new NorthStop(),
    barryCheck = new BarryStop(),
    acaciaCheck = new AcaciaStop(),
    islandCheck = new CocoteroStop();
  let lastBar: { edge: number; gap: number } | undefined;
  function followStreet() {
    const closest = net.nearest(
      c,
      courtPavement(net.way(edge)[0], c) ? 46 : 35,
      false,
      edge,
    );
    if (closest.edge) edge = closest.edge;
    return closest;
  }
  function roadCheck() {
    const closest = followStreet();
    const r = net.way(edge),
      v = Math.abs(c.v) * 3.6;
    const park =
      bay && Math.abs(edge) === Math.abs(bay.edge)
        ? local(c, bay.origin)
        : undefined;
    const shops = boulevard(r[0], c);
    const coords = shops ? local(c, shops) : undefined;
    const hillside =
      upperIndex(r[0], net.node(net.from(Math.abs(edge))).z) >= 0
        ? upperFrame(c)
        : undefined;
    const paved = hillside
      ? upperLip(hillside.u, hillside.q)
      : shops && coords
        ? kerbWidth(shops, coords.along, coords.right)
        : park
          ? park.right < 0
            ? eastLip(park.along)
            : westLip(park.along)
          : width(r) / 2 +
            lateralSpace(
              r,
              net.len(edge),
              net.node(net.from(Math.abs(edge))).z,
            );
    const flare =
      mimosaPavement(c) ||
      profesorPavement(c) ||
      doblePavement(c) ||
      miniPavement(r[0], c) ||
      paradaPavement(r[0], c) ||
      diegoPavement(r[0], c) ||
      sackPavement(r[0], c) ||
      terracePavement(r[0], c) ||
      palmPavement(r[0], c) ||
      forkPavement(r[0], c) ||
      mouthPavement(r[0], c) ||
      northPavement(r[0], c) ||
      courtPavement(r[0], c) ||
      haraldPavement(c) ||
      (net.diaz.size > 0 && diazPavement(r[0], c)) ||
      (upperWay(r[0]) && roundRadius(c) < escaleritas.outer + 0.28) ||
      net.gc23.byEdge.has(Math.abs(edge)) ||
      net.ramp.byEdge.has(Math.abs(edge)) ||
      localPavement(r[0], c) ||
      padPavement(c) ||
      farinosPavement(c) ||
      feriaPavement(r[0], c) ||
      alferezPavement(r[0], c) ||
      avenuePavement(r[0], c);
    const shared = r[0] === sharedWay;
    const lateral = hillside
      ? Math.abs(hillside.q)
      : coords
        ? Math.abs(coords.right)
        : shared
          ? distance(c, net.point(edge, closest.t, true))
          : closest.d;
    const outside = !flare && lateral > paved + 0.8;
    if (outside && !rough && !watch) log("off");
    rough = outside;
    if (!flare && lateral > paved + 2.2) {
      const point = net.point(edge, closest.t, shared);
      const d = distance(point, c),
        k = (paved + 2.1) / d;
      if (d > 0) {
        c.x = point.x + (c.x - point.x) * k;
        c.z = point.z + (c.z - point.z) * k;
      }
      c.v *= 0.22;
      c.side = c.spin = 0;
    }
    if (r[7] && v > r[7] + 3 && !watch) {
      limitTimer += 0.1;
      if (limitTimer > 2) {
        log("fast");
        limitTimer = -25;
      }
    } else limitTimer = 0;
    const directed =
      Math.abs(angle(c.yaw - net.segment(edge).yaw)) < Math.PI / 2
        ? edge
        : -edge;
    const d = net.len(edge) * (directed > 0 ? 1 - closest.t : closest.t),
      control = applies(net, directed);
    if (d > 12) stopped = false;
    if (d < 9 && v < 0.5) stopped = true;
    const measured = signalPlan(control?.[1]);
    const body = bodyCenter(c, spec);
    if (northStop.check(directed, body, spec.length, spec.width, v))
      log("stop");
    if (barryCheck.check(directed, body, spec.length, spec.width, v))
      log("stop");
    if (acaciaCheck.check(directed, body, spec.length, spec.width, v))
      log("stop");
    if (islandCheck.check(body, spec.length, spec.width, v)) log("stop");
    if (measured) {
      const gap = lightPosition(c, measured, directed).gap;
      if (
        gap < 0 &&
        lastBar?.edge === directed &&
        lastBar.gap >= 0 &&
        signalPhase(net, directed, t + view.world.signalOffset) === "red"
      )
        log("red");
      lastBar = { edge: directed, gap };
    } else lastBar = undefined;
    if (
      d < 2.1 &&
      v > 3 &&
      !stopped &&
      control &&
      !measured &&
      control[1] !== northSurvey.stop &&
      control[1] !== barryStop
    ) {
      if (control[2] === "stop" && !watch) log("stop");
      if (
        !watch &&
        controlled(control) &&
        signalPhase(net, directed, t + view.world.signalOffset) === "red"
      )
        log("red");
    }
    if (watch)
      attend(directed, directed > 0 ? closest.t : 1 - closest.t, control);
    if (route.length && !examiner) {
      const j = route.slice(navIndex, navIndex + 12).indexOf(directed);
      if (j !== -1) navIndex += j;
      const nav = navigation(
        net,
        route,
        navIndex,
        directed > 0 ? closest.t : 1 - closest.t,
      );
      const msg = j < 0 ? "Fuera del itinerario" : nav.text;
      $("nav").textContent =
        msg +
        (j !== -1 && nav.remaining < 170
          ? " · " + Math.round(nav.remaining) + " m"
          : "");
      if (nav.remaining < 100 && !coach) speak(msg);
    }
  }
  function attend(
    way: number,
    at: number,
    control: ReturnType<typeof applies>,
  ) {
    const next = route.slice(navIndex, navIndex + 30).indexOf(way);
    if (next !== -1) navIndex += next;
    const alone = examiner && examiner.phase !== "guided";
    const { path, guided } = pathAhead(
      net,
      way,
      alone ? [] : route,
      navIndex,
      280,
    );
    const colour =
      controlled(control) && signalPhase(net, way, t + view.world.signalOffset);
    const sample: Sample = {
      t,
      car: { x: c.x, z: c.z, yaw: c.yaw },
      v: c.v,
      edge: way,
      at,
      turn,
      lights,
      high,
      wiper,
      hand: u.hand,
      brake: u.brake,
      gear: c.gear,
      rpm: c.rpm,
      redline: spec.ev ? 16000 : 6200,
      auto: spec.auto || s.assist,
      outside: rough,
      kerb: net.way(edge)[3] >= 5 || (net.way(edge)[7] || 90) <= 50,
      dark: view.solar.dipped,
      murk: s.weather === 3 || s.weather === 4,
      rain: wet,
      // Surveyed stop lines have a check of their own.
      measured: control?.[1] === northSurvey.stop || control?.[1] === barryStop,
      others: traffic.participants,
      people: view.world.pedestrians(t, c, 42),
      signal:
        colour === "green" || colour === "amber" || colour === "red"
          ? colour
          : undefined,
      cues: ahead(net, path, at, 260, guided),
    };
    for (const f of watch!.tick(sample)) log(f.kind, f.note);
    if (coach) {
      const words = coach.tick(sample, coachFaults.splice(0));
      if (words) say(words);
      tutor!.lesson(coach);
      report.lesson = { zone: s.zone, met: coach.summary().met };
      return;
    }
    const { lines, faults } = examiner!.tick(sample, route, navIndex, c.on);
    for (const f of faults) log(f.kind, f.note);
    for (const l of lines) say(l.text);
    if (examiner!.lost && examiner!.phase === "guided") {
      // Go on from here with another route of the same kind.
      const more = net.practice(
        way,
        s.seed + Math.round(t),
        Math.max(1500, (s.minutes * 60 - t) * 11),
        [0.25, 1, 2.1][s.difficulty],
      );
      route.splice(navIndex, Infinity, ...more);
      examiner!.lost = false;
    }
    const marks = result(report.events);
    report.exam = {
      over: examiner!.phase === "over",
      missed: examiner!.missed,
      check: examiner!.check.ask,
    };
    tutor!.exam(
      examiner!,
      sample,
      s.minutes * 60,
      s.examLive
        ? "Leves " +
            marks.L +
            " · Deficientes " +
            marks.D +
            " · Eliminatorias " +
            marks.E
        : "",
    );
    if (s.examStop && marks.fail && !failed) {
      failed = t;
      say("La prueba se interrumpe aquí. Detenga el vehículo a la derecha.");
    }
    if (
      (examiner!.phase === "over" && (overAt ||= t) && t - overAt > 5) ||
      (failed && (Math.abs(c.v) < 0.3 || t - failed > 40) && t - failed > 5)
    )
      finish();
  }
  let failed = 0,
    overAt = 0;
  // The words of the teacher may repeat. The voice of the itinerary does not.
  function say(text: string) {
    said = "";
    speak(text);
  }
  function speak(msg: string) {
    if (s.voice && msg !== said && window.speechSynthesis) {
      const voice = speechSynthesis
        .getVoices()
        .find((v) => v.localService && v.lang.startsWith("es"));
      if (voice) {
        const line = new SpeechSynthesisUtterance(msg);
        line.voice = voice;
        line.lang = "es-ES";
        speechSynthesis.cancel();
        speechSynthesis.speak(line);
        said = msg;
      }
    }
  }
  const down = (key: string, alias = "") =>
    Number(keys.has(key) || keys.has(alias));
  const axis = (v: number) =>
    Math.abs(v) < s.dead
      ? 0
      : (Math.sign(v) * (Math.abs(v) - s.dead)) / (1 - s.dead);
  let lastButtons: number[] = [],
    digitalPedal = 0,
    analogButton = false,
    lastH: number | undefined;
  const wheelLink = new WheelLink();
  function readInputs() {
    const pads = Array.from(navigator.getGamepads?.() || []).filter(
        (p): p is Gamepad => !!p,
      ),
      p = pads[0],
      k = s.keys;
    const buttonVal = (n: number) => p?.buttons[n]?.value || 0;
    const bindings = s.bindings || {};
    const custom = Object.keys(bindings).length > 0;
    const value = (key: keyof Bindings, legacy: number) =>
      bindings[key]
        ? readControl(bindings[key]!, pads, key === "steer")
        : custom
          ? 0
          : legacy;
    const buttons = [
      value("up", buttonVal(0)),
      value("down", buttonVal(1)),
      value("camera", buttonVal(2)),
      spec.auto || s.assist
        ? value("reverse", buttonVal(3))
        : custom
          ? 0
          : buttonVal(3),
      value("leftTurn", p?.mapping === "standard" ? buttonVal(14) : 0),
      value("rightTurn", p?.mapping === "standard" ? buttonVal(15) : 0),
    ];
    buttons.forEach((v, i) => {
      if (v > 0.5 && !lastButtons.includes(i))
        button([k.up, k.down, k.camera, k.reverse, k.leftTurn, k.rightTurn][i]);
    });
    lastButtons = buttons.flatMap((v, i) => (v > 0.5 ? [i] : []));
    if (!drag && !looking && p && !custom)
      view.look = axis(p.axes[2] || 0) * 2.22;
    const instructorBrake = Math.max(
      down("KeyJ"),
      value("teacher", pads[1]?.buttons[s.brake]?.value || 0),
    );
    if (!instructor && instructorBrake > 0.1)
      log("help", "Intervención de freno");
    instructor = instructorBrake > 0.1;
    const approach = (v: number, target: number, rate: number) =>
      v + clamp(target - v, -step * rate, step * rate);
    u.gas = approach(
      u.gas,
      Math.max(down(k.gas, "ArrowUp"), value("gas", buttonVal(s.throttle))),
      3.1,
    );
    u.brake = approach(
      u.brake,
      Math.max(
        down(k.brake, "ArrowDown"),
        value("brake", buttonVal(s.brake)),
        instructorBrake,
      ),
      4.8,
    );
    const pedal = value("clutch", buttonVal(s.clutch));
    // A pressure-sensitive button may report the same full stroke as a
    // switch. Preserve continuous values after the first partial reading.
    if (pedal > 0 && pedal < 1 && !bindings.clutch?.axis) analogButton = true;
    const axisPedal = bindings.clutch?.axis || analogButton;
    if (axisPedal && !down(k.clutch)) digitalPedal = 0;
    digitalPedal = digitalClutch(
      digitalPedal,
      !!down(k.clutch) || (!axisPedal && pedal > 0.5),
      c.gear,
      c.v,
      u.gas,
      step,
    );
    u.clutch = Math.max(digitalPedal, axisPedal ? pedal : 0);
    if (pedal === 0) analogButton = false;
    const digital = down(k.right, "ArrowRight") - down(k.left, "ArrowLeft");
    const direct = wheelLink.read(bindings.steer, pads, digital);
    const assisted =
      wheelLink.mode === "assisted"
        ? value("steer", axis(p?.axes[s.steer] || 0) * (s.invert ? -1 : 1))
        : 0;
    u.direct = direct !== undefined;
    u.steer = direct ?? approach(u.steer, digital || assisted || mouse, 3.8);
    const lever = !!down(k.hand) || value("hand", 0) > 0.55;
    if (lever) hold = false;
    u.hand = lever || hold;
    const h = hShift(bindings, pads);
    if (
      !spec.auto &&
      !s.assist &&
      h !== undefined &&
      (h !== lastH || (h !== c.gear && u.clutch >= 0.7))
    )
      change(h);
    lastH = h;
  }
  let pace = 0;
  function physics() {
    t += step;
    ticks++;
    pace = Math.abs(c.v);
    if (type === "controlsDemo" && switches) {
      const state = switches.demo(t);
      ({ lights, high, fog, wiper, turn } = state);
      u.brake = state.brake ? 1 : 0;
    } else if (demo && rehearsal) {
      motorEnd = rehearsal.drive(c, u);
    } else if (demo && pass) {
      const command = pass.drive(c, u, t);
      motorEnd = command.end;
      turn = command.turn;
    } else if (demo && bends) {
      motorEnd = bends.drive(c, u, t);
    } else if (type === "motorDemo" && motor) {
      motorEnd = motor.drive(c, u, t);
    } else if (type === "tunnelDemo" && tunnel) {
      lights = t > 0.68;
      tunnel.drive(c, u, t);
    } else if (type === "prepDemo" && prep) {
      tour = prep.demo(u, t);
      belt = tour.belt;
    } else if (type === "mergeDemo" && merge) turn = merge.drive(c, u, t);
    else if (type === "bayDemo" && back) back.drive(c, u, t);
    else if (type === "startDemo" && startup) startup.drive(c, u, t);
    else if (type === "gearDemo" && gears) gears.drive(c, u, t);
    else if (type === "clutchDemo" && bite) bite.drive(c, u, t);
    else if (type === "windDemo" && steering) steering.drive(c, u, t);
    else if (type === "rainDemo" && rain) {
      lights = t > 0.52;
      wiper = t > 1.17;
      rain.drive(c, u, t);
    } else if (type === "busDemo" && transit) transit.drive(c, u, t);
    else if (type === "brakingDemo" && braking) braking.drive(c, u, t);
    else if ((type === "signalDemo" || type === "nightDemo") && signals) {
      if (night) lights = t > 0.71;
      signals.drive(c, u, t);
    } else if (type === "changeDemo" && shift) turn = shift.drive(c, u, t);
    else if (
      (type === "junctionDemo" ||
        type === "ringDemo" ||
        type === "yieldDemo") &&
      ring
    )
      turn = ring.drive(c, u, t);
    else if (type === "crossDemo" && cross && report.crossing) {
      demonstrateCrossing(c, u, t, report.crossing, cross.at);
    } else if (type === "hillDemo") {
      demonstrationStep = demonstrateHill(c, u, t, report.hill?.progress || 0);
    } else if (parkingDriver) {
      turn = report.parking?.done ? 0 : 1;
      demonstrationStep = parkingDriver.drive(c, u, t);
    } else readInputs();
    if (switches) {
      u.hand = true;
      u.gas = 0;
    }
    if (rehearsal) {
      if (hold) {
        u.gas = 0;
        u.brake = 1;
      }
      rehearsal.move(c, hold);
      view.world.signalOffset = signalOffset + rehearsal.elapsed - t;
    }
    if (!previousBrake && u.brake > 0.1) report.brakes++;
    if (!previousGas && u.gas > 0.1) report.accels++;
    previousBrake = u.brake > 0.1;
    previousGas = u.gas > 0.1;
    if (ticks % 12 === 1) roadCheck();
    else if (net.changesLevel(c, edge)) followStreet();
    if (ticks % 120 === 1) {
      if (
        !merge &&
        !rehearsal &&
        !pass &&
        !bends &&
        !motor &&
        !tunnel &&
        !ring &&
        !shift &&
        !signals
      )
        traffic.populate(c, t);
      report.track.push({ x: c.x, z: c.z, yaw: c.yaw });
    }
    transit?.waitForDriver();
    if (merge) merge.move(t, wet, water);
    else if (pass) pass.move(c, wet, water, s.wind, s.seed);
    else if (bends) bends.move(c, wet, water, s.wind, s.seed);
    else if (motor) motor.move(wet, water);
    else if (tunnel) tunnel.move();
    else if (signals) signals.move(t);
    else if (shift) shift.move(c);
    else if (ring) ring.move(c);
    else if (!rehearsal && ticks % 4 === 0) {
      traffic.tick(step * 4, t, c, edge);
      motion?.record(traffic.participants, ticks);
      for (const h of traffic.horns.splice(0))
        engine.horn(h.slot, Math.hypot(h.x - c.x, h.z - c.z));
    }
    const on = c.on,
      gear = c.gear;
    const wind =
      net.shelter?.bodyWind(s.wind, s.seed, t, c, edge, spec.length) ??
      windAt(s.wind, s.seed, t, c, net.way(edge)[8] < 0);
    const surface = net.contactPlane(c, edge, spec);
    wake?.step(
      net,
      c,
      edge,
      surface,
      t,
      ticks % 4 === 0 ? traffic.participants : undefined,
    );
    const wasHolding = c.hillHolding;
    u.hillAssist = report.config.hillAssist;
    advance(
      c,
      u,
      surface,
      wet,
      s.assist,
      rough,
      wind,
      water,
      {
        lights,
        high,
        fog,
        wiper,
        horn: t < hornUntil,
        blink: t % 1 < 0.52 ? turn : 0,
      },
      wake,
    );
    if (c.hillHolding) {
      const holds = (report.hillHolds ??= { uses: 0, steps: 0 });
      if (!wasHolding || !holds.steps) holds.uses++;
      holds.steps++;
    }
    const power = (report.electrics ??= { peak: 0, wh: 0, charge: 1 });
    power.peak = c.electrical.peak;
    power.wh = c.electrical.joules / 3600;
    power.charge = c.starter.charge;
    if (u.direct) {
      const samples = (report.wheel ??= { seconds: 0, angle: 0, torque: 0 });
      samples.seconds += step;
      samples.angle = Math.max(
        samples.angle,
        Math.abs(wheelDegrees(c, s.steeringDegrees)),
      );
      samples.torque = Math.max(
        samples.torque,
        Math.abs(steeringTorque(c, s.steeringDegrees)),
      );
    }
    if (report.water) {
      let load = 0,
        lift = 0,
        drag = 0;
      for (const wheel of c.tyres) {
        load += wheel.load;
        lift += wheel.waterLoad;
        drag += wheel.waterDrag;
        report.water.depth = Math.max(report.water.depth, wheel.film);
      }
      report.water.share = Math.max(
        report.water.share,
        lift / Math.max(1, load),
      );
      report.water.drag = Math.max(report.water.drag, drag);
    }
    const way = net.way(edge)[0];
    const wall = wallContact(net, c, edge);
    const kerbHit =
      wall ??
      sackCurb(c, way) ??
      escaleritasKerb(c, way) ??
      (net.diaz.size ? diazCurb(c, way) : undefined) ??
      padCurb(c) ??
      farinosCurb(c) ??
      feriaCurb(c) ??
      alferezCurb(c) ??
      (way === central.way || way === signalAccess
        ? centralCurb(c)
        : way === fondosWay
          ? fondosCurb(c, net.twoLaneCourse)
          : way === terraceWay ||
              schoolWay(way) ||
              (way === palmWay && (nearPalm(c) || nearFork(c) || nearNorth(c)))
            ? schoolCurb(c)
            : way === arenaWay
              ? arenaCurb(c)
              : avenueCurb(c, way));
    const curb = kerbHit
      ? resolveContact(c, kerbHit, c)
      : bay && (way === parkAccess || way === central.way)
        ? constrainCurb(c, bay)
        : undefined;
    if (curb !== undefined && curb > 0.15 && !report.parking)
      log(
        "off",
        wall
          ? net.bends.byEdge.has(Math.abs(edge)) ||
            net.bends.accessRoad(Math.abs(edge))
            ? "Contacto con barrera de la GC-340"
            : "Contacto con barrera de la GC-23"
          : "Contacto con bordillo simulado",
      );
    const island = constrainIsland(c);
    if (island !== undefined && island > 0.15 && !colliding)
      log("off", "Contacto con isleta simulada");
    let contact = island !== undefined;
    if (!net.way(edge)[8] && !net.gc23.byEdge.has(Math.abs(edge)))
      for (const sector of [...view.world.trunks.values(), view.world.grove])
        for (const tree of sector) {
          const hit = trunkContact(c, tree);
          if (!hit) continue;
          contact = true;
          const speed = resolveContact(c, hit, c);
          if (!colliding && speed > 0.15 && tree.fixture === "shelter")
            warn("Contacto con parada simulada");
          else if (!colliding && speed > 0.15 && tree.fixture === "hydrant")
            warn("Contacto con hidrante simulado");
          else if (!colliding && speed > 0.15)
            log(
              "off",
              tree.fixture === "lamp"
                ? "Contacto con farola simulada"
                : tree.fixture === "bollard"
                  ? "Contacto con bolardo simulado"
                  : tree.fixture === "bin"
                    ? "Contacto con contenedor simulado"
                    : tree.fixture === "sign" || tree.fixture === "yield"
                      ? "Contacto con señal simulada"
                      : tree.fixture === "stop"
                        ? "Contacto con poste de parada simulado"
                        : "Contacto con árbol simulado",
            );
        }
    for (const sector of view.world.barriers.values())
      for (const rail of sector) {
        if (Math.abs(rail.x - c.x) > 7 || Math.abs(rail.z - c.z) > 7) continue;
        const hit = vehicleContact(c, rail, rail);
        // Not that of another road above or below.
        if (!hit || Math.abs(net.roadHeight(c, edge) - rail.y) > 1.6) continue;
        contact = true;
        const speed = resolveContact(c, hit, c);
        if (!colliding && speed > 0.15) {
          // Canopy posts are reconstructed. Never treat their estimated
          // position as a verified incident in the instructor's report.
          if (rail.fixture === "column") warn("Contacto con pilar simulado");
          else log("off", "Contacto con barrera simulada");
        }
      }
    if (
      net.ramp.byEdge.size &&
      c.x > 46345 &&
      c.x < 46377 &&
      c.z > 11739 &&
      c.z < 11800
    )
      for (const bus of coaches) {
        const hit = vehicleContact(c, bus, bus);
        if (!hit || !overlapsLevel(net, c, edge, bus, 0)) continue;
        contact = true;
        const speed = resolveContact(c, hit, bus);
        if (!colliding && speed > 0.2)
          log("off", "Contacto con guagua estacionada");
      }
    if (nearPad(c))
      for (const prop of fixtures) {
        const hit = vehicleContact(c, prop, prop);
        if (!hit) continue;
        contact = true;
        const speed = resolveContact(c, hit, prop);
        if (!colliding && speed > 0.15)
          log("off", "Contacto con elemento fijo de la estación");
      }
    for (const parked of view.world.nearbyParking.contacts(c, view.world)) {
      const hit = vehicleContact(c, parked, cars[parked.index]);
      if (!hit || !overlapsLevel(net, c, edge, parked, 0)) continue;
      contact = true;
      const speed = resolveContact(c, hit, parked);
      if (!colliding && speed > 0.2)
        log("off", "Contacto con vehículo estacionado simulado");
    }
    for (const [j, source] of traffic.participants.entries()) {
      const a = motion ? motion.at(source, ticks) : source;
      const hit = vehicleContact(
        c,
        a,
        a.bus !== undefined ? busBody : cars[trafficModel(a.slot ?? j)],
      );
      if (!hit || !overlapsLevel(net, c, edge, a, a.edge ?? 0)) continue;
      contact = true;
      const speed = resolveContact(c, hit, a, a.v);
      if (!colliding && speed > 0.2) {
        log("crash");
        engine.beep(90, 0.32);
      }
    }
    const riders = traffic.cycles.riders;
    view.world.riders =
      motion && ticks % 4 && riders.length
        ? riders.map((r) => riderStep(r, ticks))
        : riders;
    view.world.crowdLevel = openRoad ? (3 * s.walkers) / 100 : traffic.density;
    if (!motion || ticks <= 1 || ticks % 4 === 0)
      view.world.resting = traffic.resting(cross);
    view.world.arenaWalker = traffic.cycles.person;
    view.world.avenueWalkers = traffic.commercial.walkers.length
      ? [...traffic.avenue.walkers, ...traffic.commercial.walkers]
      : traffic.avenue.walkers;
    if (traffic.school.walkers.length)
      view.world.avenueWalkers = [
        ...view.world.avenueWalkers,
        ...traffic.school.walkers,
      ];
    if (
      traffic.density &&
      net.palmas &&
      Math.abs(c.x - 46094) < 115 &&
      Math.abs(c.z - 10670) < 154
    )
      view.world.avenueWalkers = [
        ...view.world.avenueWalkers,
        hillWalker(net, t),
      ];
    if (traffic.cycles.outer.person)
      view.world.avenueWalkers = [
        ...view.world.avenueWalkers,
        traffic.cycles.outer.person,
      ];
    if (traffic.stadium?.person)
      view.world.avenueWalkers = [
        ...view.world.avenueWalkers,
        traffic.stadium.person,
      ];
    for (const rider of view.world.riders) {
      if (distance(rider, c) > 5) continue;
      const hit = vehicleContact(c, rider, riderSize);
      if (!hit || !overlapsLevel(net, c, edge, rider, 0)) continue;
      contact = true;
      const speed = resolveContact(c, hit, rider, rider.v);
      c.v = c.side = c.spin = 0;
      if (!colliding && speed > 0.15)
        log("crash", "Contacto con ciclista simulado");
    }
    view.world.parkWalker = cross?.person;
    if (motion && ticks % 4) {
      if (view.world.arenaWalker)
        view.world.arenaWalker = footstep(view.world.arenaWalker, ticks);
      if (view.world.parkWalker)
        view.world.parkWalker = footstep(view.world.parkWalker, ticks);
      const walkers = view.world.avenueWalkers;
      if (walkers.length)
        view.world.avenueWalkers = walkers.map((p) => footstep(p, ticks));
    }
    if (ring instanceof JunctionLesson) view.world.junctionWalker = ring.person;
    for (const p of view.world.pedestrians(t, c, 12)) {
      const hit = vehicleContact(c, p, { length: 0.39, width: 0.46 });
      if (!hit || !overlapsLevel(net, c, edge, p, 0)) continue;
      contact = true;
      const speed = resolveContact(c, hit, p);
      if (speed > 0.2) {
        c.v = c.side = c.spin = 0;
        if (!colliding) {
          log("crash");
          engine.beep(90, 0.32);
        }
      }
    }
    colliding = contact;
    if (ticks % 4 === 0) {
      if (
        net.way(edge)[8] === 0 &&
        !net.gc23.byEdge.has(Math.abs(edge)) &&
        view.world.blocked(bodyCenter(c, spec), spec.width, spec.length)
      ) {
        Object.assign(c, safe, { v: 0, spin: 0, side: 0 });
        contact = true;
        log("off", "Límite de edificio cartografiado");
      } else safe = { x: c.x, z: c.z, yaw: c.yaw };
    }
    const parking = report.parking;
    if (parking && bay && !parking.done) {
      practiceParking(parking, c, bay, u.hand, contact || curb !== undefined);
      if (parking.done || ticks % 12 === 1) {
        $("nav").textContent =
          demo && !parking.done
            ? demonstrationStep
            : parkingPrompt(parking, c, hold);
      }
    }
    if (rehearsal) {
      rehearsal.check(c, contact || curb !== undefined);
      if (ticks % 12 === 1) {
        $("nav").textContent = hold
          ? "Suelta el freno de mano · " + s.keys.hand.replace("Key", "")
          : rehearsal.prompt();
        if (!hold) speak(rehearsal.instruction());
      }
    }
    const guided = motor ?? bends;
    if (guided || pass) {
      guided?.check(c, contact || curb !== undefined);
      pass?.check(c, turn, contact || curb !== undefined);
      if (ticks % 12 === 1)
        $("nav").textContent = hold
          ? "Suelta el freno de mano · " + s.keys.hand.replace("Key", "")
          : (guided ?? pass!).prompt(c);
    }
    if (tunnel) {
      tunnel.check(c, lights && !high && !fog, contact || curb !== undefined);
      if (ticks % 12 === 1) {
        const key = (k: string) => k.replace("Key", "");
        $("nav").textContent =
          hold && lights
            ? "Suelta el freno de mano · " + key(s.keys.hand)
            : tunnel.prompt(c, key(s.keys.lights));
      }
    }
    if (merge) {
      merge.check(c, turn, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = merge.prompt();
    }
    if (switches) {
      const state = panelState();
      switches.check(state);
      if (ticks % 12 === 1)
        $("nav").textContent = switches.prompt(
          state,
          s.keys,
          demo ? t : undefined,
        );
    }
    if (prep) {
      prep.check(
        u,
        belt,
        {
          driver: view.mode === 1,
          mirror: view.viewedMirror,
          look: view.look,
          tilt: view.tilt,
        },
        contact || curb !== undefined,
      );
      if (ticks % 12 === 1) {
        const label = (key: string) =>
          key === "Space" ? "Espacio" : key.replace("Key", "");
        const k = s.keys;
        $("nav").textContent = prep.prompt(u, belt, view.mode === 1, {
          camera: label(k.camera),
          up: label(k.up),
          belt: label(k.belt),
          brake: label(k.brake),
          start: label(k.start),
          hand: label(k.hand),
        });
      }
    }
    if (back) {
      back.check(c, u, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = back.prompt(c, u);
    }
    if (startup) {
      startup.check(c, u, contact || curb !== undefined);
      plot?.tick(c);
      if (ticks % 12 === 1)
        $("nav").textContent = startup.prompt(
          c,
          u,
          s.keys.start.replace("Key", ""),
        );
    }
    if (gears) {
      gears.check(c, u, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = gears.prompt(c, u);
    }
    if (bite) {
      bite.check(c, u, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = bite.prompt(c, u);
    }
    if (steering) {
      steering.check(c, wind, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = steering.prompt();
    }
    if (signals) {
      signals.check(c, t, contact || curb !== undefined, lights, high, fog);
      if (ticks % 12 === 1)
        $("nav").textContent = signals.prompt(
          t,
          lights && !high && !fog,
          u.hand,
          s.keys.lights.replace("Key", ""),
        );
    }
    if (shift) {
      shift.check(c, turn, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = shift.prompt();
    }
    if (ring) {
      ring.check(c, turn, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = ring.prompt(c);
    }
    if (transit) {
      transit.check(c, contact || curb !== undefined);
      if (ticks % 12 === 1) $("nav").textContent = transit.prompt();
    }
    if (rain) {
      rain.check(c, lights && !high, wiper, contact);
      if (ticks % 12 === 1) $("nav").textContent = rain.prompt();
    }
    if (braking) {
      braking.check(c, u, contact);
      if (ticks % 12 === 1) $("nav").textContent = braking.prompt();
    }
    const hill = report.hill;
    if (cross && report.crossing) {
      practiceCrossing(report.crossing, c, cross.at);
      if (ticks % 12 === 1)
        $("nav").textContent = crossingPrompt(report.crossing);
    }
    if (
      demo &&
      (motorEnd ||
        t >
          (rehearsal
            ? 110
            : bends || pass
              ? 64
              : motor
                ? 42
                : switches
                  ? tourEnd
                  : prep
                    ? 23
                    : merge
                      ? 26
                      : tunnel
                        ? 35
                        : back
                          ? 14
                          : startup
                            ? 16
                            : gears
                              ? 19
                              : bite
                                ? 13
                                : steering
                                  ? 26
                                  : signals
                                    ? 36
                                    : shift
                                      ? 29
                                      : rain
                                        ? 33
                                        : transit
                                          ? 38
                                          : braking
                                            ? 18
                                            : ring instanceof JunctionLesson
                                              ? 37
                                              : ring
                                                ? 31
                                                : hill
                                                  ? 11
                                                  : report.crossing
                                                    ? 27
                                                    : 16) ||
        (!switches &&
          !rehearsal &&
          !pass &&
          !bends &&
          !motor &&
          !tunnel &&
          !merge &&
          !prep &&
          !back &&
          !startup &&
          !gears &&
          !bite &&
          !steering &&
          !signals &&
          !shift &&
          !rain &&
          !transit &&
          !braking &&
          !parking &&
          !hill &&
          !report.crossing &&
          !ring))
    )
      finish();
    if (hill && !hill.done) {
      hill.progress =
        (c.x - hillStart.x) * Math.cos(hillStart.yaw) +
        (c.z - hillStart.z) * Math.sin(hillStart.yaw);
      hill.rollback = Math.max(hill.rollback, furthest - hill.progress);
      furthest = Math.max(furthest, hill.progress);
      hill.done = hill.progress >= 10;
      if (ticks % 12 === 1 || hill.done) {
        const prompt = hill.done
          ? "10 m completados"
          : !c.on
            ? "Embrague y contacto"
            : !c.gear
              ? "Pisa el embrague y selecciona primera"
              : hold
                ? "Acciona y suelta el freno de mano"
                : u.hand
                  ? "Freno de mano accionado"
                  : Math.max(0, hill.progress).toFixed(1) + " / 10 m";
        $("nav").textContent =
          (demo && !hill.done ? demonstrationStep : prompt) +
          " · Retroceso " +
          Math.round(hill.rollback * 100) +
          " cm";
      }
    }
    if (c.gear !== gear) report.shifts++;
    if (on && !c.on && c.energy > 0)
      log(u.brake > 0.1 ? "brakeStall" : "stall");
    if (c.gear === 1 && c.v < 0 && !spec.auto && !s.assist) {
      rollback -= c.v * step;
      if (rollback > 0.5 && rollback < 50) {
        log("rollback");
        rollback = 100;
      }
    } else rollback = 0;
    if (!belt && c.dist > 0.5 && !report.events.some((e) => e.kind === "belt"))
      log("belt");
    report.vmax = Math.max(report.vmax, Math.abs(c.v) * 3.6);
    if (ticks % 12 === 0) {
      const snap = snapshot();
      recent.push(snap);
      if (recent.length > 60) recent.shift();
      for (const e of report.events) if (t - e.time < 1.6) e.frames.push(snap);
    }
    // An exam at one of the scripted places has no examiner.
    if (s.mode === 3 && !examiner && t >= s.minutes * 60) finish();
  }
  function render(now: number) {
    if (done) return;
    frame = requestAnimationFrame(render);
    if (paused) return;
    if (entry.isConnected) {
      // The physics clock starts with the first usable frame.
      last = now;
      lastFrame = now - 80;
      entry.remove();
    }
    const dt = Math.min(0.18, (now - last) / 1000);
    last = now;
    if (view.free) {
      historyFrames.interrupt();
      budget.interrupt();
      view.free.move(keys, dt);
      view.render(c, stillActors, stillTime, lights);
      return;
    }
    let actors: Participant[];
    if (review && incident) {
      t += dt;
      const frameIndex = incident.frames.findIndex(
        (f) => f.time >= incident.frames[0].time + t,
      );
      const current = incident.frames[frameIndex];
      if (!current) {
        finish();
        return;
      }
      c =
        current.car.pressure === undefined ||
        !current.car.clutch ||
        !current.car.shaft ||
        !current.car.starter ||
        !current.car.electrical
          ? restoreVehicle(current.car)
          : current.car;
      playback?.show(frameIndex);
      actors = current.actors;
      view.world.riders = current.riders ?? [];
      view.world.crowdLevel = current.crowdLevel ?? 0;
      view.world.landingDelay = current.landingDelay;
      view.world.landingSteps = current.landingSteps;
      view.world.arenaWalker = current.arenaWalker;
      view.world.avenueWalkers = current.avenueWalkers ?? [];
      view.world.parkWalker = current.walker;
      view.world.junctionWalker = current.junctionWalker;
      if (current.controls) {
        ({ edge, turn, lights, high, fog, wiper, belt } = current.controls);
        Object.assign(u, current.controls.input);
      } else edge = net.nearest(c, 50, false, edge).edge || edge;
    } else {
      const count = physicsClock.take(dt);
      for (let i = 0; i < count; i++) physics();
      // populate() may replace the near fleet during this very step.
      // Snapshot it at the same instant as the distant cars below.
      actors = trafficFrame();
    }
    const sceneTime = review && incident ? incident.frames[0].time + t : t;
    view.flash = c.electrical.available && !!turn && sceneTime % 1 < 0.52;
    view.indicator = turn;
    view.braking = c.electrical.available && (u.brake > 0.1 || c.hillHolding);
    const powered = c.electrical.intensity > 0;
    view.wiping = powered && wiper;
    view.high = powered && high;
    view.fogLights = powered && fog;
    view.belt = belt;
    view.pedals = u;
    view.edge = edge;
    const glance = (key: string) =>
      !drag && keys.has(key) && !Object.values(s.keys).includes(key);
    view.glance(
      tour
        ? tour.mirror
        : glance("Digit4")
          ? -1
          : glance("Digit5")
            ? 0
            : glance("Digit6")
              ? 1
              : glance("Digit7")
                ? "navigation"
                : undefined,
      dt,
    );
    view.reach.update(
      keys.has("Peek") || (keys.has("KeyT") && shortcut("KeyT")),
      dt,
      view.mode === 1 && !view.free,
    );
    if (!drag && (view.mode === 1 || view.mode === 4)) {
      const assigned = Object.values(s.keys);
      const direction =
        Number(keys.has("Digit3") && !assigned.includes("Digit3")) -
        Number(keys.has("Digit1") && !assigned.includes("Digit1"));
      const lower = keys.has("Digit2") && !assigned.includes("Digit2");
      if (lower || consoleView) {
        view.tilt += clamp((lower ? -0.65 : 0) - view.tilt, -dt * 4, dt * 4);
        consoleView = lower || Math.abs(view.tilt) > 0.001;
      }
      if (direction || looking || lower) {
        const target = lower
          ? view.mode === 1
            ? 0.91
            : -0.86
          : direction * (keys.has("AltLeft") ? 2.16 : 0.92);
        view.look += clamp(target - view.look, -dt * 6, dt * 6);
        looking = lower || !!direction || Math.abs(view.look) > 0.001;
      }
    }
    if (tour && !drag && !looking)
      view.look += clamp(tour.look - view.look, -dt * 3.1, dt * 3.1);
    if (type === "controlsDemo" && switches) {
      const stage = (t - 0.8) / switchDuration;
      const front = stage >= 3 && stage < 5;
      const external = front || (stage >= 5 && stage < 9) || stage >= 11;
      view.mode = external ? 0 : 1;
      view.look = external
        ? (front ? Math.PI - 0.65 : 0.59) + 0.08 * Math.sin(t * 0.87)
        : 0;
      view.tilt = 0;
      $("cycle").textContent = cameras[view.mode];
    }
    const autoLook = !s.steadyCamera && !drag && !looking;
    if (type === "rainDemo" && autoLook) {
      const look = clamp((t - 8) / 4, 0, 1) * clamp((21 - t) / 4, 0, 1);
      view.look +=
        (look * (view.mode === 0 ? 0.34 : 0.53) - view.look) *
        Math.min(1, dt * 4);
    }
    if (type === "busDemo" && autoLook) {
      const look = clamp((t - 11) / 2, 0, 1) * clamp((22 - t) / 2, 0, 1);
      view.look += (0.27 * look - view.look) * Math.min(1, dt * 4);
    }
    if (type === "mergeDemo" && autoLook) {
      const look = (from: number, to: number) =>
        clamp((t - from) * 1.8, 0, 1) * clamp((to - t) * 1.8, 0, 1);
      const target =
        view.mode === 1
          ? -0.61 * look(3.1, 7.6) -
            1.51 * look(7.5, 9.85) -
            1.9 * look(10.24, 12.12)
          : view.mode === 0
            ? 0.16 * look(2.4, 8.2)
            : 0;
      view.look += clamp(target - view.look, -dt * 2.7, dt * 2.7);
    }
    if (demo && rehearsal && autoLook) {
      const { signal, zebra } = rehearsal.attempt;
      const wait = signal.done ? zebra.waiting : signal.waiting;
      const glance = (a: number, b: number) =>
        clamp((wait - a) * 2, 0, 1) * clamp((b - wait) * 2, 0, 1);
      const target = signal.done
        ? -0.55 * glance(0.7, 2.4) + 0.5 * glance(7.5, 9.3)
        : -0.6 * glance(2, 4) + 0.52 * glance(11, 13);
      view.look += clamp(target - view.look, -dt * 1.6, dt * 1.6);
    }
    if (type === "overtakeDemo" && autoLook) {
      const glance = (a: number, b: number) =>
        clamp((t - a) * 1.8, 0, 1) * clamp((b - t) * 1.8, 0, 1);
      const target =
        -0.77 * glance(3.1, 4.7) -
        1.21 * glance(5, 6.45) +
        0.84 * glance(18.34, 20.45) +
        1.2 * glance(21.3, 22.94);
      view.look += clamp(target - view.look, -dt * 1.95, dt * 1.95);
    }
    if (type === "changeDemo" && autoLook) {
      const windowAt = (a: number, b: number) =>
        clamp((t - a) * 1.3, 0, 1) * clamp((b - t) * 1.3, 0, 1);
      const target =
        -0.52 * windowAt(6.6, 10.6) -
        0.88 * windowAt(10.3, 13.7) -
        1.21 * windowAt(16.03, 18.13);
      view.look += clamp(target - view.look, -dt * 1.65, dt * 1.65);
    }
    if (type === "junctionDemo" && autoLook) {
      const look = (a: number, b: number) =>
        clamp((t - a) / 1.32, 0, 1) * clamp((b - t) / 1.32, 0, 1);
      const target = -1.23 * look(11.9, 18.75) + 0.68 * look(18.9, 21.9);
      view.look += clamp(target - view.look, -dt * 1.25, dt * 1.25);
    }
    if ((type === "ringDemo" || type === "yieldDemo") && autoLook) {
      const look =
        clamp((t - 8.1) / 1.8, 0, 1) *
        clamp(((type === "yieldDemo" ? 13.95 : 15.2) - t) / 2.3, 0, 1);
      const target =
        -(view.mode === 0 ? 0.73 : 1.04) * look * look * (3 - 2 * look);
      view.look += clamp(target - view.look, -dt * 1.2, dt * 1.2);
    }
    const wind =
      net.shelter?.wind(s.wind, s.seed, sceneTime, c, edge) ??
      windAt(s.wind, s.seed, sceneTime, c, net.way(edge)[8] < 0);
    if (!review) traffic.distant(c, t, view.distant);
    stillActors = actors;
    stillTime = sceneTime;
    historyFrames.frame(now);
    if (view.lighting && s.adaptiveResolution) {
      view.lighting.scale = budget.frame(now);
      const limited = s.quality === 2 && budget.limitReflections;
      if (view.limitReflections !== limited) {
        view.limitReflections = limited;
        view.renderer.domElement.dataset.reflectionRate = limited
          ? "reduced"
          : "normal";
      }
    }
    view.render(c, actors, sceneTime, powered && lights, wind);
    if (cockpit !== (view.mode === 1)) {
      cockpit = view.mode === 1;
      hide(meter, cockpit);
      sim.classList.toggle("cockpit", cockpit);
    }

    if (now - lastFrame < 75) return;
    const r = net.way(edge);
    showText(
      $("streetNow"),
      (circuit ? "Circuito simulado · " : "") + nameOf(r),
    );
    let trip =
      (demo ? "Demostración" : review ? "Repetición" : modes[s.mode]) +
      " · " +
      clock(t) +
      " · " +
      (c.dist / 1000).toFixed(2) +
      " km";
    if (wind.x || wind.z) {
      const { along, across } = relativeAir(c, wind);
      const arrow = "↑↗→↘↓↙←↖"[
        (Math.round((Math.atan2(across + c.side, along + c.v) * 4) / Math.PI) +
          8) %
          8
      ];
      trip +=
        " · " +
        arrow +
        " " +
        Math.round(Math.hypot(wind.x, wind.z) * 3.6) +
        " km/h";
    }
    if (water) {
      const depth = Math.max(...c.tyres.map((w) => w.film ?? 0));
      trip += " · Agua " + depth.toFixed(1) + " mm";
    }
    showText($("modeNow"), trip);
    showText($("speed"), Math.round(Math.abs(c.v) * 3.6) + "");
    showText(
      $("gear"),
      c.park
        ? "P"
        : c.gear === 0
          ? "N"
          : c.gear < 0
            ? "R"
            : spec.auto || s.assist
              ? "D" + c.gear
              : String(c.gear),
    );
    showText(
      $("rpm"),
      Math.round(c.rpm) +
        " rpm · " +
        Math.ceil((c.energy / spec.tank) * 100) +
        "%",
    );
    showText(limit, r[7] ? r[7] + "" : "");
    hide(limit, !!bends || !!pass || !!rehearsal || !r[7]);
    const flash = c.electrical.available && turn && sceneTime % 1 < 0.52;
    if (flash && Math.floor(t) !== Math.floor(t - (now - lastFrame) / 1000))
      engine.beep(860);
    const state = [
      u.direct
        ? "Directo · " + Math.round(wheelDegrees(c, s.steeringDegrees)) + "°"
        : wheelLink.mode === "center"
          ? "Centra el volante"
          : wheelLink.mode === "disconnected"
            ? "Volante desconectado"
            : "",
      s.solarRate ? timeLabel(view.solar) : "",
      view.solar.dipped && !lights && !switches && !review && !demo
        ? "Poca luz · Activa el cruce"
        : "",
      flash && turn !== 1 ? "◀" : "",
      u.hand ? "FRENO" : "",
      c.starter.active
        ? (c.starter.firing ? "Encendido" : "Arrancando") +
          " · " +
          Math.round(c.rpm) +
          " rpm"
        : switches
          ? "Motor apagado"
          : !c.on
            ? (c.starter.fault || "Motor parado") +
              " · " +
              s.keys.start.replace("Key", "") +
              " para arrancar"
            : "",
      !c.electrical.available
        ? "Sin batería auxiliar"
        : !powered
          ? ""
          : high
            ? "Largas"
            : lights
              ? "Cruce"
              : "",
      powered && fog ? "Antiniebla" : "",
      c.clutch.lining > 180 ? "EMBRAGUE CALIENTE" : "",
      c.servoReserve < 0.65
        ? "SERVO " + Math.round(100 * c.servoReserve) + " %"
        : "",
      c.abs ? "ABS" : "",
      c.tyres.some((t) => t.brakeTemp > 340) ? "FRENOS CALIENTES" : "",
      c.tc ? "Tracción" : "",
      c.esc ? "ESC" : "",
      !belt ? "Sin cinturón" : "",
      s.assist ? "Asistencia" : "",
      c.hillHolding ? "Freno en pendiente" : "",
      powered && wiper ? "Limpia" : "",
      flash && turn !== -1 ? "▶" : "",
    ].filter(Boolean);
    // Rebuilt only when it changes: this runs many times a second.
    const labels = state.join();
    if (labels !== shownState) {
      shownState = labels;
      $("status").replaceChildren(
        ...state.map((text) => {
          const el = document.createElement("span");
          el.textContent = text;
          if (text === "◀" || text === "▶") el.className = "turn";
          else if (/^(FRENO|EMBRAGUE|SERVO|Sin |Motor p)/.test(text))
            el.className = "alert";
          return el;
        }),
      );
    }
    hide(
      keysHint,
      review ||
        (view.mode !== 8 &&
          !switches &&
          !prep &&
          !startup &&
          !gears &&
          !bite &&
          !demo &&
          (!!report.parking || (s.mode !== 4 && (t > 8 || view.mode === 1)))),
    );
    if (panel) panel(panelState());
    else if (prep) {
      const a = prep.attempt;
      $("keys")
        .querySelectorAll("span")
        .forEach((el, i) => {
          el.classList.toggle("checked", a.seconds[i] >= dwell);
          el.classList.toggle("current", prep.looking === i);
        });
      $("foot").textContent =
        (prep.moving
          ? Math.max(0, a.distance).toFixed(2) + " m"
          : belt
            ? "Cinturón ✓"
            : "Sin cinturón") +
        " · " +
        (c.park ? "P" : c.gear ? "D" : "N") +
        " · Freno " +
        Math.round(100 * c.pressure) +
        " %" +
        (u.hand ? " · F. mano" : "");
    } else if (startup) {
      plot?.draw();
      $("stroke").textContent = Math.round(c.rpm) + " rpm";
      $("sliding").textContent =
        c.starter.volts.toFixed(1) +
        " V · " +
        Math.round(c.starter.amps) +
        " A";
      $("load").textContent = "Freno " + Math.round(100 * u.brake) + " %";
      $("loss").textContent = "Embrague " + Math.round(100 * u.clutch) + " %";
    } else if (gears) {
      const shaft = c.shaft;
      $("stroke").textContent = "Eje " + Math.round(shaft.rpm) + " rpm";
      $("sliding").textContent = shaft.active
        ? "Sincronizando"
        : c.gear
          ? "Objetivo " + Math.round(shaft.target)
          : "Punto muerto";
      $("shaftRPM").style.left = clamp(shaft.rpm / 40, 0, 100) + "%";
      $("targetRPM").style.left = clamp(shaft.target / 40, 0, 100) + "%";
      $("load").textContent =
        "Gas " +
        Math.round(100 * u.gas) +
        " % · Freno " +
        Math.round(100 * u.brake) +
        " %";
      $("loss").textContent = "Embrague " + Math.round(100 * u.clutch) + " %";
    } else if (bite) {
      $("stroke").textContent = "Pedal " + Math.round(u.clutch * 100) + " %";
      $("position").style.left = 100 * u.clutch + "%";
      $("sliding").textContent =
        c.clutch.watts > 12
          ? "Desliza"
          : !c.gear
            ? "Punto muerto"
            : u.clutch >= 0.81
              ? "Desacoplado"
              : "Acoplado";
      $("load").textContent =
        Math.round(c.clutch.torque) +
        " Nm · " +
        Math.round(Math.abs(c.clutch.rpm)) +
        " rpm de deslizamiento";
      $("loss").textContent = (c.clutch.joules / 1000).toFixed(1) + " kJ";
    } else if (s.mode === 4 || view.mode === 8 || demo)
      $("keys").textContent =
        "Gas " +
        Math.round(u.gas * 100) +
        "% · Freno " +
        Math.round(u.brake * 100) +
        (spec.auto
          ? u.hand
            ? "% · F. mano"
            : "%"
          : "% · Embrague " + Math.round(u.clutch * 100) + "%") +
        " · Giro " +
        (u.steer > 0 ? "→ " : u.steer < 0 ? "← " : "") +
        Math.round(Math.abs(u.steer) * 100) +
        "%";
    if (t - lastWarning > 4) showText($("warning"), "");
    if (aux && !aux.closed)
      aux.document.body.textContent =
        $("speed").textContent +
        " km/h   " +
        $("gear").textContent +
        "\n" +
        $("rpm").textContent +
        "\n" +
        nameOf(r);
    engine.tick(
      c,
      u,
      wet,
      view.mode === 1 || view.mode === 4 || view.mode === 8,
      actors,
      view.scan,
      wind,
    );
    minimap();
    lastFrame = now;
  }
  try {
    view.edge = edge;
    const fleet = !review && s.quality === 2 ? traffic.fleet : undefined;
    if (fleet) traffic.distant(c, t, view.distant);
    await view.prepareCameras(
      c,
      review && incident ? incident.frames[0].actors : traffic.participants,
      lights,
      (label, fraction) => {
        entry.querySelector("small")!.textContent = label;
        entry.querySelector("i")!.style.transform = "scaleX(" + fraction + ")";
      },
      fleet ? (slot, seconds) => fleet.pose(slot, t + seconds) : undefined,
    );
    frame = requestAnimationFrame(render);
    await ended;
    report.time = t;
    report.distance = c.dist - initialDistance;
    report.track.push({ x: c.x, z: c.z, yaw: c.yaw });
    return review || demo ? undefined : report;
  } finally {
    done = true;
    cancelAnimationFrame(frame);
    abort.abort();
    engine.close();
    view.destroy();
    (aux as Window | null)?.close();
    sim.innerHTML = "";
    sim.hidden = true;
  }
}

export { fit } from "./fitting.ts";
