import {
  controlsSite,
  success as controlsSuccess,
} from "../../core/controls-lesson.ts";
import {
  success as preparationSuccess,
  dwell,
} from "../../core/preparation.ts";
import { mergeSite } from "../../core/merge.ts";
import { adjustment } from "../../core/mirrors.ts";
import { success as startSuccess } from "../../core/start-lesson.ts";
import { gearSite, success as gearSuccess } from "../../core/gear-lesson.ts";
import { rehearsalSite, rehearsalSuccess } from "../../core/rehearsal.ts";
import { examRoute } from "../../core/examiner.ts";
import { zoneRoute, zones } from "../../core/zones.ts";
import {
  brief,
  dashboard,
  examPage,
  examSheet,
  hello,
  learnPage,
  lessonSheet,
  welcome,
  zonePage,
} from "./home.ts";
import { overtakeSuccess } from "../../core/overtake.ts";
import { bendsSite, bendsSuccess } from "../../core/bend-lesson.ts";
import { motorwaySite, success as motorSuccess } from "../../core/motorway.ts";
import {
  tunnelSite,
  success as tunnelSuccess,
} from "../../core/tunnel-lesson.ts";
import {
  reverseSite,
  success as reverseSuccess,
} from "../../core/reverse-bay.ts";
import {
  clutchSite,
  success as clutchSuccess,
} from "../../core/clutch-lesson.ts";
import {
  solarRates,
  validDate,
  sunlight,
  timeLabel,
  lowSun,
} from "../../core/daylight.ts";
import { junctionSite } from "../../core/junction-lesson.ts";
import { feriaSite } from "../../core/feria-lanes.ts";
import { winds } from "../../core/wind.ts";
import { success as windSuccess, windSite } from "../../core/wind-lesson.ts";
import { signalSite } from "../../core/lights.ts";
import { changeSite } from "../../core/fondos.ts";
import { arenaSite } from "../../core/matias.ts";
import { busSite } from "../../core/bus-lesson.ts";
import { brakingSite } from "../../core/braking.ts";
import { ringSite } from "../../core/roundabout.ts";
import { crossingSite } from "../../core/crossing.ts";
import { venues, approach } from "../../core/venues.ts";
import { nearbySite, requiresSite } from "../../core/academy.ts";
import { hoyaBay } from "../../core/parking.ts";
import { calibrate } from "./calibrate.ts";
import "./style.css";
import {
  createIcons,
  Search,
  Maximize,
  Settings,
  Menu,
  SteeringWheel,
  GraduationCap,
  ClipboardCheck,
  ChartNoAxesColumnIncreasing,
  UserRound,
  Layers3,
  LocateFixed,
  Plus,
  Minus,
  Scan,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MapPin,
  Star,
  Clock3,
  Sun,
  CarFront,
  ArrowRight,
  Navigation2,
  Info,
  X,
  Cloud,
  CloudRain,
  CloudFog,
  Haze,
} from "lucide";
import { Network, load, nameOf, lanes, width } from "../../core/network.ts";
import { cars, step as physicsStep } from "../../core/vehicle.ts";
import {
  loadId,
  loadedSpec,
  payloadLabels,
  practiceLoad,
} from "../../core/payload.ts";
import { rules, result } from "../../core/exam.ts";
import { Island } from "./map.ts";
import {
  settings as s,
  save,
  actions,
  labels,
  density,
  weather,
  modes,
  $,
  esc,
  clock,
  toast,
  history,
  type Report,
  type Settings as Options,
} from "./state.ts";
import { flowControls, flowName, presets, setFlow, showFlow } from "./flow.ts";
const icons = () =>
  createIcons({
    icons: {
      Search,
      Maximize,
      Settings,
      Menu,
      SteeringWheel,
      GraduationCap,
      ClipboardCheck,
      ChartNoAxesColumnIncreasing,
      UserRound,
      Layers3,
      LocateFixed,
      Plus,
      Minus,
      Scan,
      ChevronDown,
      ChevronLeft,
      ChevronRight,
      ChevronUp,
      MapPin,
      Star,
      Clock3,
      Sun,
      CarFront,
      ArrowRight,
      Navigation2,
      Info,
      X,
      Cloud,
      CloudRain,
      CloudFog,
      Haze,
    },
  });
icons();
const dlg = $<HTMLDialogElement>("dialog"),
  query = $<HTMLInputElement>("query");
let busy = false;
let map: Island,
  net: Network,
  choosingGoal = false,
  preview: ((i: number) => void) | undefined;
const show = (title: string, body: string, wide = false) => {
  dlg.classList.toggle("wide", wide);
  dlg.innerHTML =
    '<div class="head"><h2>' +
    esc(title) +
    '</h2><button aria-label="Cerrar" data-go="close"><i data-lucide="x"></i></button></div>' +
    body;
  icons();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
};
const btn = (to: string, title: string, cls = "primary") =>
  '<button class="' +
  cls +
  '" data-go="' +
  to +
  '">' +
  esc(title) +
  "</button>";
const item = (to: string, title: string, desc = "") =>
  '<button data-go="' +
  to +
  '"><div><b>' +
  esc(title) +
  "</b>" +
  (desc ? "<span>" + esc(desc) + "</span>" : "") +
  '</div><i data-lucide="chevron-right"></i></button>';
const list = (html: string) => '<div class="list">' + html + "</div>";
const num = (n: number) =>
  n.toLocaleString("es-ES", { maximumFractionDigits: 1 });
const km = (m: number) =>
  m < 1000
    ? Math.round(m) + " m"
    : (m / 1000).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " km";
const label = (
  k: keyof Options,
  name: string,
  opts?: string[],
  min = 0,
  max = 100,
  step = 1,
) =>
  "<label>" +
  name +
  (opts
    ? '<select data-key="' +
      k +
      '">' +
      opts
        .map(
          (v, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === s[k] ? "selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      "</select>"
    : typeof s[k] === "boolean"
      ? '<input type="checkbox" data-key="' +
        k +
        '" ' +
        (s[k] ? "checked" : "") +
        ">"
      : '<input type="number" data-key="' +
        k +
        '" min="' +
        min +
        '" max="' +
        max +
        '" step="' +
        step +
        '" value="' +
        s[k] +
        '">') +
  "</label>";
const road = () => net.way(map.start.edge);
const origin = () => map && net.point(map.start.edge, map.start.t);
const departure = () => sunlight(s.solarDate, s.hour, s.minute, origin());
const hour = () => timeLabel(departure());
const vehicle = (i: number) =>
  cars[i].box + " · " + Math.round(cars[i].kw * 1.35962) + " CV";
const describeLoad = (model: number, loadout?: number) => {
  const id = loadId(loadout);
  return id
    ? " · " +
        payloadLabels[id] +
        " · " +
        loadedSpec(cars[model], id).mass +
        " kg en total"
    : "";
};
const garageDescription = (ref: (typeof cars)[number], i: number) =>
  vehicle(i) +
  " · " +
  loadedSpec(ref, s.loadout).mass +
  " kg · " +
  ref.torque +
  " Nm";
function loadPreview() {
  const ref = cars[s.car],
    full = loadedSpec(ref, s.loadout);
  const front = Math.round(full.staticFront * 1000) / 10;
  const bias = full.laden?.balance;
  const right = bias
    ? Math.round(1000 * (0.5 + bias.offset / full.track)) / 10
    : 50;
  const note =
    practiceLoad(s) === loadId(s.loadout)
      ? "Se conserva al cambiar de coche. Disponible en conducción libre, ruta personalizada y modo instructor."
      : "Tu selección se guarda para conducción libre, ruta personalizada y modo instructor. Este modo usa el coche sin carga adicional.";
  $("loadPreview").innerHTML =
    "<div><b>" +
    esc(ref.name) +
    "</b><strong>" +
    full.mass +
    " kg</strong></div>" +
    '<div class="axle"><i></i></div>' +
    "<div><span>Delante " +
    num(front) +
    " %</span><span>Detrás " +
    num(100 - front) +
    " %</span></div>" +
    (bias
      ? "<div><span>Izquierda " +
        num(100 - right) +
        " %</span><span>Derecha " +
        num(right) +
        " %</span></div>"
      : "") +
    "<p>" +
    note +
    "</p>";
  $("loadPreview").querySelector("i")!.style.width = front + "%";
  for (const [i, ref] of cars.entries()) {
    const row = dlg.querySelector<HTMLElement>('[data-go="car:' + i + '"]')!;
    if (i === s.car) row.setAttribute("aria-current", "true");
    row.querySelector("span")!.textContent = garageDescription(ref, i);
  }
}
let lastCar = -1;
function update() {
  document.body.classList.toggle("light", s.light);
  document.documentElement.style.fontSize = (15 * s.scale) / 100 + "px";
  const zone = zones.find((z) => z.id === s.zone),
    page = ["drive", "drive", "academy", "exam", "", "academy"][s.mode];
  $("title").textContent = s.mode === 5 && zone ? zone.name : modes[s.mode];
  for (const b of document.querySelectorAll<HTMLElement>("nav [data-go]")) {
    b.classList.toggle("active", b.dataset.go === page);
    if (b.dataset.go === page) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  }
  if (!busy) $("go").firstChild!.textContent = goText();
  const initial = $("initial");
  initial.textContent =
    s.about[s.profile] === undefined ? "?" : s.profile.trim()[0].toUpperCase();
  $("driver").children[0].textContent = hello();
  $("driver").children[1].textContent = s.profile;
  $("zones").hidden = s.mode !== 5;
  $("hour").textContent = hour();
  $("traffic").textContent = flowName(s);
  $("weather").textContent =
    weather[s.weather] +
    (s.weather === 3 ? " · " + s.fogRange + " m" : "") +
    (s.weather === 2 && s.water ? " · " + s.water + " mm" : "") +
    (winds[s.wind]?.code ? " · " + winds[s.wind].code : "");
  $("skyIcon").setAttribute(
    "data-lucide",
    ["sun", "cloud", "cloud-rain", "cloud-fog", "haze"][s.weather],
  );
  icons();
  $("model").children[0].textContent = cars[s.car].name;
  const load = practiceLoad(s);
  $("model").children[1].textContent = load
    ? cars[s.car].box + " · " + loadedSpec(cars[s.car], load).mass + " kg"
    : vehicle(s.car);
  $("model").title = cars[s.car].name + describeLoad(s.car, load);
  if (preview && lastCar !== s.car) {
    lastCar = s.car;
    preview(s.car);
  }
  if (!map) return;
  const r = road();
  $("street").textContent = nameOf(r);
  $("town").textContent =
    (r[1].includes("Hoya del Enamorado") ? "Siete Palmas · " : "") +
    (net.towns[r[10]] || "Gran Canaria");
  $("star").classList.toggle(
    "saved",
    s.favorites.some((f) => f.edge === map.start.edge),
  );
  $("route").hidden = !s.mode;
  $("route").textContent =
    s.mode === 1
      ? map.dest && map.route.length
        ? "Hasta " + nameOf(net.way(map.dest)) + " · " + km(size(map.route))
        : "Elegir destino"
      : s.mode === 2
        ? lessons[s.lesson][0]
        : s.mode === 3
          ? map.route.length
            ? s.minutes + " min · Recorrido de " + km(size(map.route))
            : "Preparar el recorrido"
          : s.mode === 5
            ? zone && map.route.length
              ? "Clase de " + km(size(map.route)) + " · " + zone.level
              : "Clase libre · Elegir una zona"
            : "Alumno · " + s.profile;
  map.draw();
  save();
}
const size = (route: number[]) => route.reduce((n, i) => n + net.len(i), 0);
const goText = () =>
  s.mode === 3
    ? "Empezar el examen"
    : s.mode === 5 || s.mode === 2
      ? "Empezar la clase"
      : "Iniciar conducción";
// The person who drives, under the menu.
async function person() {
  try {
    reports = await history();
  } catch {
    reports = [];
  }
  const known = s.about[s.profile] !== undefined,
    el = $("person");
  el.innerHTML = known ? dashboard(s, reports) : welcome(s);
  el.classList.toggle("first", !known);
  el.hidden = false;
  const line = brief(s, reports),
    short = $("brief");
  short.dataset.go = line.go;
  short.innerHTML =
    "<b>" + esc(line.title) + "</b><span>" + esc(line.text) + "</span>";
  short.hidden = false;
}
function select(edge: number, t: number, focus = true) {
  if (choosingGoal) {
    map.dest = edge;
    map.route = net.route(map.start.edge, edge);
    if (!map.route.length) {
      map.dest = 0;
      toast("Sin conexión dirigida conocida. Elige otro destino.");
      return;
    }
    choosingGoal = false;
    map.fit();
  } else {
    map.start = { edge, t };
    map.dest = 0;
    map.route = [];
    map.track = [];
    // A lesson that starts somewhere else has no guided route.
    if (s.mode === 5) s.zone = "";
    if (focus) map.focus(net.point(edge, t), 0.78);
  }
  query.placeholder = "Buscar calle o lugar";
  query.value = "";
  $("matches").innerHTML = "";
  $("panel").hidden = false;
  $("restore").hidden = true;
  update();
}
function choose(goal = false) {
  dlg.close();
  choosingGoal = goal;
  query.placeholder = goal ? "Buscar destino" : "Buscar punto de partida";
  query.focus();
  $("panel").hidden = true;
  $("restore").hidden = false;
  toast(
    goal
      ? "Selecciona el destino en el mapa"
      : "Selecciona una carretera del mapa",
  );
}
const lessons = [
  [
    "Conocer los mandos",
    "Usa W para acelerar y S para frenar. Pulsa Esc para consultar tus controles.",
  ],
  [
    "Asiento y espejos",
    "Ajusta altura y campo visual en Configuración. Usa C para entrar en la cabina.",
  ],
  [
    "Preparación",
    "Comprueba el cinturón con B y observa ambos lados arrastrando el ratón.",
  ],
  [
    "Arranque",
    "Con el embrague pisado, selecciona primera con E. Usa I para arrancar tras un calado.",
  ],
  [
    "Embrague",
    "Mantén Mayús, engrana primera y acelera ligeramente mientras sueltas Mayús.",
  ],
  [
    "Dirección",
    "Alterna pulsaciones breves de A y D. Endereza el volante antes de acelerar.",
  ],
  [
    "Marchas",
    "Usa Mayús y E para subir de marcha. Prueba Mayús y Q para reducir.",
  ],
  [
    "Frenada progresiva",
    "Levanta el acelerador, anticipa la frenada y detente suavemente.",
  ],
  [
    "Incorporación",
    "Observa el tráfico, indica con Z o X y adapta la velocidad al hueco.",
  ],
  [
    "Tráfico urbano",
    "Mantén espacio lateral y anticipa los pasos de peatones.",
  ],
  [
    "Intersecciones",
    "Reduce antes de llegar al cruce y comprueba la prioridad.",
  ],
  [
    "Semáforos",
    "Identifica la luz del sentido de marcha. Las fases aquí son estimadas.",
  ],
  [
    "Ceda el paso",
    "Busca visibilidad y espera un hueco suficiente antes de incorporarte.",
  ],
  ["Glorietas", "Planifica la salida y observa el carril exterior."],
  [
    "Cambio de carril",
    "Comprueba el espejo y el ángulo muerto antes de señalizar.",
  ],
  ["Estacionamiento", "Busca una zona adecuada y maniobra a baja velocidad."],
  [
    "Marcha atrás",
    "Detén el vehículo y selecciona R. Observa el entorno antes de moverte.",
  ],
  [
    "Salida en pendiente",
    "Coordina embrague y freno de mano para evitar el retroceso.",
  ],
  ["Carreteras secundarias", "Adapta la velocidad antes de cada curva."],
  ["Autovías", "Ajusta la velocidad de incorporación y mantén la separación."],
  ["Túneles", "Activa las luces con L y aumenta la distancia de seguridad."],
  [
    "Adelantamientos",
    "Comprueba que hay visibilidad y espacio para volver al carril.",
  ],
  [
    "Conducción nocturna",
    "Enciende las luces y adapta la marcha al espacio visible.",
  ],
  [
    "Visibilidad reducida",
    "Activa el limpiaparabrisas con V y evita frenadas bruscas.",
  ],
  [
    "Preparación del examen",
    "Practica una ruta guiada y revisa el informe al terminar.",
  ],
];
async function setLesson(i: number, local = false) {
  const origin = net.point(map.start.edge, map.start.t);
  const bay = i === 15 && !local ? hoyaBay(net) : undefined;
  if (i === 0 && !local && controlsSite(net)) {
    show(
      "Conocer los mandos",
      "<p>Hoya del Enamorado · Práctica en parado junto al parque Juan Pablo II.</p>" +
        "<p>Desde el asiento del conductor, compara el reflejo del cruce y las largas en la niebla. Observa los intermitentes, los limpias y las luces de freno. El panel muestra qué consume la batería con el motor apagado.</p>" +
        "<p>El compacto queda en P con el freno de mano puesto. Mantén cada ajuste hasta que cambie la indicación. Puedes usar el teclado o los botones de la pantalla. La demostración se realiza a las 22 h con 75 m de niebla simulada.</p>" +
        btn("controlsPractice", "Practicar en el coche") +
        btn("controlsDemo", "Ver demostración en 3D", "secondary") +
        btn("controlsLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 1 && !local && hoyaBay(net)) {
    show(
      "Asiento y espejos",
      "<p>Hoya del Enamorado · Junto al parque Juan Pablo II, en el " +
        esc(cars[s.car].name) +
        ".</p>" +
        "<p>El coche está aparcado y el motor apagado. Elige la posición del asiento. Después, centra el coche de detrás y los dos conos en sus respectivos espejos.</p>" +
        "<p>Empezarás con los espejos desajustados. Solo se guardan los cambios al confirmar la vista de conjunto. La demostración no modifica tu configuración.</p>" +
        btn("fitPractice", "Ajustar en la cabina") +
        btn("fitDemo", "Ver demostración en 3D", "secondary") +
        btn("fitLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 18 && !local && bendsSite(net)) {
    show(
      "Curvas en la GC-340",
      "<p>Carretera General a Tamaraceite · Practica dos curvas enlazadas junto a Siete Palmas. Viene un turismo de frente. Mantén todo el coche en tu carril.</p>" +
        "<p>Con los mandos iniciales, pulsa y suelta Espacio. Acelera con W y frena con S antes de girar. Da toques cortos de A y D. El plano indica por dónde seguir y destaca las curvas en ámbar.</p>" +
        "<p>Máximo de 30 km/h en la práctica y 25 km/h en ambas curvas. Son objetivos del ejercicio. Los peraltes y los márgenes son aproximados.</p>" +
        btn("bendPractice", "Preparar sentido sur") +
        btn("bendNorth", "Preparar sentido norte", "secondary") +
        btn("bendDemo", "Ver demostración en 3D", "secondary") +
        btn("bendReturn", "Ver el regreso en 3D", "secondary") +
        btn("bendLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 19 && !local && motorwaySite(net)) {
    show(
      "Autovías · Ramal de la GC-23",
      "<p>Desde la rotonda Doctor Juan Díaz Rodríguez, sigue en sentido sur bajo la avenida Cronista Martín Moreno. El ramal se convierte en el carril derecho. Un turismo llega por la izquierda y el coche de delante reduce la velocidad.</p>" +
        "<p>Con los mandos iniciales, pulsa y suelta Espacio. Acelera con W y regula la velocidad con S. Usa toques cortos de A y D. Mira el espejo izquierdo y mantén todo el coche entre las líneas.</p>" +
        "<p>Respeta los 60 km/h del primer tramo. Pasa el final del cebreado a 50–80 km/h y deja dos segundos o más al coche de delante hasta completar la curva.</p>" +
        "<p>Compacto automático, de día y en seco. Los umbrales son del ejercicio. La rasante, el tráfico y las marcas ocultas por el puente son aproximados.</p>" +
        btn("motorPractice", "Preparar ramal sur") +
        btn("motorDemo", "Ver demostración en 3D", "secondary") +
        btn("motorLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 20 && !local && tunnelSite(net)) {
    show(
      "Luces y distancia en la GC-23",
      "<p>Escaleritas · Entra en el paso inferior detrás del turismo. Usa las luces de cruce antes de entrar y mantenlas hasta que haya salido todo el coche.</p>" +
        "<p>Con los controles iniciales pulsa L para las luces y Espacio para soltar el freno de mano. Acelera con W y frena con S. Sigue el carril derecho con A y D. Verás la separación entre parachoques y el intervalo estimado a tu velocidad actual.</p>" +
        "<p>Sin adelantar, conserva al menos cuatro segundos o cien metros dentro del paso. El turismo reduce la velocidad. Levanta el pie con tiempo y continúa 24 m más tras la salida.</p>" +
        "<p>Compacto automático, de día y en seco. El tope de 65 km/h es del ejercicio. La pendiente, las luces y el tráfico son simulados.</p>" +
        btn("tunnelPractice", "Preparar paso inferior") +
        btn("tunnelDemo", "Ver demostración en 3D", "secondary") +
        btn("tunnelLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 8 && !local && mergeSite(net)) {
    show(
      "Incorporación desde el estacionamiento",
      "<p>Hoya del Enamorado · Frente al parque Juan Pablo II. El compacto automático está estacionado en línea. Otro conductor sale desde una plaza detrás de ti.</p>" +
        "<p>Con las teclas iniciales, pulsa C para entrar en cabina y 1 para mirar a la izquierda. Comprueba los espejos y señaliza con Z. Espera a que el turismo pase y deje al menos 9 m. Vuelve a mirar hacia el ángulo muerto con Alt izquierda y 1.</p>" +
        "<p>Gira con A, pulsa y suelta Espacio y modula los pedales con W y S. Vigila la esquina delantera derecha. Endereza con D sin invadir el sentido contrario. Avanza centrado un segundo y cancela el intermitente con Z.</p>" +
        "<p>La separación, la antelación mínima de 0,8 s y el límite de 12 km/h son criterios de la práctica. El tráfico y el hueco son simulados.</p>" +
        btn("mergePractice", "Preparar incorporación") +
        btn("mergeDemo", "Ver demostración en 3D", "secondary") +
        btn("mergeLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 2 && !local && reverseSite(net)) {
    show(
      "Preparación antes de la marcha",
      "<p>Siete Palmas · Estás en la tercera plaza de la estación de Hoya de la Gallina. Empiezas en P con el motor apagado y el freno de mano puesto.</p>" +
        "<p>Abrocha el cinturón con B. Mantén 4, 5 y 6 por separado para consultar los tres espejos. Cada vista se marca en verde al mantenerla 0,4 s. Desde ahora mantén pisado el freno con S. Pulsa I una vez y espera al ralentí.</p>" +
        "<p>Selecciona D con E. Mira a ambos lados con 1 y 3. Vuelve al frente y pulsa y suelta Espacio. Suelta S para avanzar al ralentí hasta el aviso de frenada. Detente con S, mantén también Espacio y pulsa P cuando se indique.</p>" +
        "<p>Teclas iniciales y compacto automático sin tráfico. Se registra la vista en pantalla. El ejercicio termina antes de cruzar el pasillo.</p>" +
        btn("prepPractice", "Preparar la salida") +
        btn("prepDemo", "Ver demostración en 3D", "secondary") +
        btn("prepLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 16 && !local && reverseSite(net)) {
    show(
      "Marcha atrás en batería",
      "<p>Siete Palmas · Aparcamiento junto a la estación de la avenida Hoya de la Gallina.</p><p>El compacto automático empieza alineado con la tercera plaza. Comprueba los espejos y el entorno. Pisa el freno, selecciona R y pulsa y suelta el freno de mano. Con las teclas iniciales usa S, R y Espacio. La cámara de cabina se activa con C.</p>" +
        "<p>Retrocede sin acelerar. Modula el freno en la bajada y mantente por debajo de 10 km/h. El plano indica la distancia entre el parachoques y la línea de fondo. Detente dentro de la plaza sin tocar las líneas y selecciona P o mantén el freno de mano un segundo.</p>" +
        "<p>Ejercicio simulado en calma y sin tráfico. Las plazas y la pendiente son aproximaciones.</p>" +
        btn("bayPractice", "Preparar marcha atrás") +
        btn("bayDemo", "Ver demostración en 3D", "secondary") +
        btn("bayLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 3 && !local && clutchSite(net)) {
    show(
      "Arranque tras un calado",
      "<p>Hoya del Enamorado · Compacto manual junto al parque Juan Pablo II.</p><p>El motor está parado, en primera y con el freno de mano puesto. Mantén pisados el freno y el embrague. Pon punto muerto y pulsa el contacto una sola vez.</p>" +
        "<p>Observa la caída de tensión en amarillo y las revoluciones en verde. Espera al ralentí con ambos pedales pisados. Selecciona primera y libera el freno de mano. Suelta el freno y después el embrague con suavidad. Avanza 4 m sin acelerar.</p>" +
        "<p>Teclas iniciales · S para frenar, Mayús izquierda para el embrague, N para punto muerto, I para el contacto, E para primera y Espacio para el freno de mano. Valores simulados en seco y sin tráfico.</p>" +
        btn("startPractice", "Preparar arranque") +
        btn("startDemo", "Ver demostración en 3D", "secondary") +
        btn("startLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 6 && !local && gearSite(net)) {
    show(
      "De primera a segunda y vuelta",
      "<p>Hoya del Enamorado · Compacto manual junto al parque Juan Pablo II.</p><p>Pisa el embrague, engrana primera y suéltalo con suavidad. Avanza 3 m con el pedal suelto. Acelera hasta 20 km/h. Suelta el gas, pisa a fondo el embrague y selecciona segunda entre 18 y 31 km/h.</p>" +
        "<p>Suelta el embrague y acelera hasta 25 km/h. Mantén al menos 23 km/h durante 4 m. Levanta el pie y frena con toques suaves. Reduce a primera entre 10 y 20 km/h y recorre 3 m con el pedal suelto.</p>" +
        "<p>Teclas iniciales · Mayús izquierda para el embrague, E para subir, Q para reducir, W y S para acelerar y frenar. La barra compara el eje primario con el régimen de la marcha elegida.</p>" +
        "<p>Ejercicio de 140 m en seco, sin tráfico y con un máximo de 36 km/h. Los umbrales son orientativos.</p>" +
        btn("gearPractice", "Preparar cambio manual") +
        btn("gearDemo", "Ver demostración en 3D", "secondary") +
        btn("gearLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 4 && !local && clutchSite(net)) {
    show(
      "Salida al ralentí",
      "<p>Hoya del Enamorado · Compacto manual junto al parque Juan Pablo II.</p><p>Pisa el embrague a fondo, engrana primera y suéltalo poco a poco. Mantén el pie fuera del acelerador. Fíjate en cómo caen las revoluciones y el coche empieza a avanzar cuando el disco transmite par.</p>" +
        "<p>Recorre al menos 3 m con el embrague suelto. Entre los 6 y los 11 m, pisa embrague y freno, detente, pon punto muerto y mantén el freno. Con las teclas iniciales usa Mayús izquierda, E, S y N. En teclado y pantalla, soltar el botón reduce la presión de forma gradual.</p>" +
        "<p>La práctica prepara el compacto manual en calma y sin tráfico. Las medidas son orientativas.</p>" +
        btn("clutchPractice", "Preparar salida manual") +
        btn("clutchDemo", "Ver demostración en 3D", "secondary") +
        btn("clutchLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 5 && !local && windSite(net)) {
    show(
      "Dirección con viento",
      "<p>Hoya del Enamorado · Tramo de 110 m junto al parque Juan Pablo II.</p><p>Las rachas del oeste empujan el coche hacia la línea central. Mira al fondo del carril y compensa con pequeños movimientos. La flecha indica hacia dónde sopla el viento.</p>" +
        "<p>Conserva toda la carrocería en tu carril y recorre al menos 70 m entre 18 y 30 km/h. Superar los 30 km/h o tocar un obstáculo interrumpe el ejercicio. El viento y los umbrales son simulados. En este ejercicio se desactiva el tráfico aleatorio.</p>" +
        btn("windPractice", "Preparar salida con rachas") +
        btn("windDemo", "Ver demostración en 3D", "secondary") +
        btn("windLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 23 && !local && arenaSite(net)) {
    show(
      "Lluvia junto al Arena",
      "<p>Siete Palmas · Calle Matías Vega Guerra</p><p>Antes de arrancar, enciende las luces de cruce y activa el limpiaparabrisas. Con las teclas iniciales, usa L y V. Observa el carril bici a la derecha y el paso que cruza ambas vías.</p>" +
        "<p>Frena con suavidad y detente en tu carril a menos de 7 m de las franjas. Espera al peatón y comprueba los dos lados antes de avanzar. Dos ciclistas y un peatón sustituyen al tráfico aleatorio. Es un ejercicio de observación sin calificación oficial.</p>" +
        btn("rainPractice", "Preparar salida con lluvia") +
        btn("rainDemo", "Ver demostración en 3D", "secondary") +
        btn("rainLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 7 && !local && brakingSite(net)) {
    return show(
      lessons[i][0],
      "<p>Siete Palmas · Calle Manuel de Falla</p>" +
        "<p>Acelera hasta unos 18 km/h y frena de forma progresiva. Detente un segundo entre 0,5 y 5,5 m antes de la rampa. Mira a ambos lados y cruza a 17 km/h o menos.</p>" +
        "<p>El ejercicio admite entre 14 y 25 km/h de aproximación y hasta 4,5 m/s² de deceleración media en medio segundo. Con teclado, da pulsaciones cortas de S.</p>" +
        "<p>Son objetivos de entrenamiento sin puntuación oficial. La altura es estimada. La demostración usa el compacto automático en seco y sin tráfico.</p>" +
        btn("brakingPractice", "Preparar salida") +
        btn("brakingDemo", "Ver demostración en 3D", "secondary") +
        btn("brakingLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 22 && !local && signalSite(net, true)) {
    return show(
      lessons[i][0],
      "<p>Siete Palmas · Hoya del Enamorado hacia La Feria · 22:00</p>" +
        "<p>Empiezas con el freno de mano puesto. Enciende las luces de cruce con " +
        esc(s.keys.lights.replace("Key", "")) +
        " antes de iniciar la marcha. Evita las largas y el antiniebla durante todo el ejercicio. Suelta el freno de mano pulsando y soltando " +
        esc(
          s.keys.hand === "Space" ? "Espacio" : s.keys.hand.replace("Key", ""),
        ) +
        ".</p>" +
        "<p>Acércate a unos 24 km/h y observa al peatón y al turismo de frente. Detente en rojo entre 0,45 y 5 m antes de la línea durante al menos 1,5 s. Espera al verde y despeja el paso. Máximo de 30 km/h en este ejercicio. Tráfico y ciclo simulados, sin calificación oficial.</p>" +
        btn("nightPractice", "Preparar salida nocturna") +
        btn("nightDemo", "Ver demostración en 3D", "secondary") +
        btn("nightLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 11 && !local && signalSite(net)) {
    return show(
      "Semáforos",
      "<p>Siete Palmas · Calle Hoya del Enamorado</p><p>Sal por el carril derecho a unos 24 km/h. Al cambiar la luz, frena con suavidad. Deja entre 0,45 y 5 m desde el paragolpes hasta la línea y detente al menos 1,5 s en rojo. Mantén el freno hasta el verde y comprueba que el paso está libre antes de avanzar.</p>" +
        "<p>Máximo de 30 km/h en esta práctica. El ciclo, el peatón y el coche de frente son simulados. Los tiempos y márgenes son educativos, sin calificación oficial.</p>" +
        btn("signalPractice", "Preparar salida") +
        btn("signalDemo", "Ver demostración en 3D", "secondary") +
        btn("signalLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 24 && !local && rehearsalSite(net)) {
    return show(
      "Preparación del examen",
      "<p>Hoya del Enamorado · Desde el asiento del conductor</p>" +
        "<p>Práctica abreviada con dos paradas en una misma subida. Las fases, los demás usuarios y los criterios son simulados. Sin calificación oficial.</p>" +
        "<p>Pulsa y suelta " +
        esc(s.keys.hand.replace("Key", "")) +
        " para empezar. Sigue recto por el carril derecho a unos 24 km/h, sin superar 30. Observa los laterales con 1 y 3.</p>" +
        "<p>Detente entre 0,45 y 5 m antes de la línea del semáforo durante al menos 1,5 s en rojo. Espera al verde. Junto al parque Juan Pablo II deja hasta 8 m antes de la segunda línea y espera a que el peatón termine de cruzar.</p>" +
        "<p>Evita retroceder más de medio metro. Termina de pasar con la parte trasera del coche y abre el informe desde la pausa.</p>" +
        btn("rehearsalPractice", "Preparar salida") +
        btn("rehearsalDemo", "Ver demostración en 3D", "secondary") +
        btn("rehearsalLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 21 && !local && changeSite(net)) {
    const key = (x: string) => esc(x.replace("Key", ""));
    return show(
      "Adelantamientos",
      "<p>Siete Palmas · Fondos del Segura · <b>Circuito cerrado ficticio</b></p>" +
        "<p>El ejercicio sustituye las plazas en espiga y el paso peatonal por dos carriles de entrenamiento. La calle real tiene otra configuración. No practiques este adelantamiento allí.</p>" +
        "<p>Libera el freno de mano con " +
        key(s.keys.hand) +
        ". Mantén unos 28 km/h, sin superar 35. El turismo marcado en azul en el plano reduce la velocidad y luego acelera. Mira el espejo y comprueba el ángulo muerto antes de cada cambio.</p>" +
        "<p>Señaliza con " +
        key(s.keys.leftTurn) +
        " a la izquierda y " +
        key(s.keys.rightTurn) +
        " a la derecha al menos 0,8 s antes de tocar la línea. Cancela con la misma tecla cuando todo el coche esté en el nuevo carril.</p>" +
        "<p>Vuelve a la derecha con al menos 14 m libres y centra el coche durante 1,2 s. Son objetivos de práctica. La mirada no se evalúa.</p>" +
        btn("overtakePractice", "Preparar salida") +
        btn("overtakeDemo", "Ver demostración en 3D", "secondary") +
        btn("overtakeLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 14 && !local && changeSite(net)) {
    return show(
      "Cambio de carril",
      "<p>Siete Palmas · Fondos del Segura · <b>Circuito simulado</b></p><p>El circuito sustituye el aparcamiento en espiga y el paso peatonal por dos carriles de entrenamiento. No practiques esta maniobra en la calle real.</p><p>Un coche está detenido en tu carril. Circula a unos 24 km/h y observa el espejo izquierdo. Deja que pase el turismo y espera a tener 12 m libres entre ambos coches. Deja más espacio si te acercas a él.</p>" +
        "<p>Señaliza con " +
        esc(s.keys.leftTurn.replace("Key", "")) +
        " al menos 0,8 s antes de cruzar la línea. Comprueba el ángulo muerto y cambia suavemente. Centra el coche durante un segundo y cancela el intermitente con la misma tecla.</p>" +
        "<p>Los dos coches sustituyen al tráfico aleatorio. Los umbrales son del ejercicio. La mirada queda a tu criterio y la práctica carece de calificación oficial.</p>" +
        btn("changePractice", "Preparar salida") +
        btn("changeDemo", "Ver demostración en 3D", "secondary") +
        btn("changeTraffic", "Circuito libre con tráfico", "secondary") +
        btn("changeLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 10 && !local && junctionSite(net)) {
    return show(
      "Intersecciones",
      "<p>Alférez Provisional · Avenida de La Feria</p><p>Detente un segundo antes del paso. Deja hasta 3,5 m entre el frontal y la línea oblicua de STOP. Espera al peatón y a que la guagua 35 de la izquierda termine de pasar.</p>" +
        "<p>Comprueba ambos lados, indica a la derecha con " +
        esc(s.keys.rightTurn.replace("Key", "")) +
        " y gira hacia Hoya del Enamorado. Cruza la línea a un máximo de 20 km/h. Al salir cancela el intermitente con la misma tecla y sigue un segundo en tu carril entre 6 y 24 km/h.</p>" +
        "<p>El peatón y la guagua sustituyen al tráfico aleatorio. La marca se ha estimado sobre ortofoto. Los tiempos y márgenes son propios del ejercicio. Sin calificación oficial.</p>" +
        btn("junctionPractice", "Preparar salida") +
        btn("junctionDemo", "Ver demostración en 3D", "secondary") +
        btn("junctionLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 12 && !local && feriaSite(net)) {
    return show(
      "Ceda el paso",
      "<p>Hoya del Enamorado · Avenida de La Feria</p><p>Acércate despacio al paso de peatones. Mira a la izquierda y deja pasar al turismo que circula por la glorieta. Mantén el morro detrás de la línea discontinua mientras pasa.</p>" +
        "<p>Cuando tengas hueco, indica a la derecha con " +
        esc(s.keys.rightTurn.replace("Key", "")) +
        " y toma la primera salida. Detente un segundo entre 0,5 y 5 m antes del paso de La Feria.</p>" +
        "<p>La parada final es un objetivo de esta práctica. Las marcas son aproximadas y el turismo sustituye al tráfico aleatorio. Demostración en seco con el compacto automático. Sin calificación oficial.</p>" +
        btn("yieldPractice", "Preparar salida") +
        btn("yieldDemo", "Ver demostración en 3D", "secondary") +
        btn("yieldLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
  }
  if (i === 13 && !local && ringSite(net)) {
    show(
      "Glorietas",
      "<p>Hoya del Enamorado · Lomo San Lázaro</p><p>Modera la velocidad y mira a la izquierda. Para practicar la cesión, espera a que pase el turismo. Entra por el carril exterior y deja atrás la primera salida. Comprueba los espejos, indica a la derecha con " +
        esc(s.keys.rightTurn.replace("Key", "")) +
        " y toma la segunda salida hacia Hoya del Enamorado.</p>" +
        "<p>Un vehículo simulado sustituye al tráfico aleatorio. Las marcas son aproximadas. Ejercicio sin calificación oficial. La demostración usa el compacto automático en seco.</p>" +
        btn("ringPractice", "Preparar salida") +
        btn("ringDemo", "Ver demostración en 3D", "secondary") +
        btn("ringLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 9 && !local && crossingSite(net)) {
    show(
      "Paso de peatones",
      "<p>Parque Juan Pablo II · Calle Hoya del Enamorado</p><p>Observa las dos aceras y frena de forma progresiva. En esta práctica, detente en tu carril a menos de 8 m de la línea blanca y espera hasta que el peatón termine de cruzar. Comprueba los dos lados antes de reanudar la marcha.</p>" +
        "<p>Las franjas se han estimado a partir de la ortofoto. Es un ejercicio simulado sin calificación oficial. La demostración usa el compacto automático en seco y sin otros coches.</p>" +
        btn("crossPractice", "Preparar salida") +
        btn("crossDemo", "Ver demostración en 3D", "secondary") +
        (busSite(net)
          ? btn("busInfo", "Otra práctica · Salida de una guagua", "secondary")
          : "") +
        btn("crossLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  if (i === 17) {
    show(
      lessons[i][0],
      "<p>Buscando una pendiente próxima en el modelo de terreno…</p>",
    );
    const loading = dlg.querySelector(".head");
    try {
      await net.loadSurface();
      await net.prepareTerrain(origin);
    } catch {
      if (dlg.open && loading?.isConnected)
        show(
          lessons[i][0],
          "<p>No se pudo cargar el terreno.</p>" +
            btn("lesson:17", "Reintentar"),
        );
      return;
    }
    if (!dlg.open || !loading?.isConnected) return;
  }
  const site = bay ? { edge: bay.edge, t: bay.t } : nearbySite(net, origin, i);
  if (requiresSite(i) && !site) {
    show(
      lessons[i][0],
      "<p>No hay una aproximación adecuada cerca de la salida elegida. Prueba en otra zona.</p>" +
        btn("choose", "Elegir otra zona") +
        btn("academy", "Volver a la academia", "secondary"),
    );
    return;
  }
  choosingGoal = false;
  if (bay) {
    show(
      "Estacionamiento en línea",
      "<p>Siete Palmas · Calle Hoya del Enamorado</p><p>Practica en un hueco simulado de 8 m a tu derecha. La demostración usa el vehículo y el clima elegidos, sin tráfico y con su transmisión original. Al practicar conservarás tus ajustes.</p>" +
        "<p>Señaliza, comprueba los espejos y selecciona R con el freno pisado. Pulsa y suelta el freno de mano. El automático de combustión retrocede al soltar el freno.</p>" +
        "<p>Con C puedes ver la cámara de marcha atrás en la cabina. El aviso sonoro solo detecta vehículos simulados. Gira a la derecha para introducir la parte trasera. Vigila el frontal, gira a la izquierda y endereza. Deja toda la carrocería dentro. Detente y mantén el freno de mano un segundo o usa P en un automático.</p>" +
        btn("parkPractice", "Preparar salida") +
        btn("parkDemo", "Ver demostración en 3D", "secondary") +
        btn("parkLocal", "Práctica libre cerca de mi salida", "secondary"),
    );
    return;
  }
  s.lesson = i;
  s.mode = 2;
  map.route = [];
  map.dest = 0;
  map.track = [];
  if ([3, 4, 6, 17].includes(i)) {
    s.car = 1;
    s.assist = false;
  }
  if (i === 22) {
    s.hour = 22;
    s.minute = 0;
  }
  if (i === 23) s.weather = 2;
  if (site) select(site.edge, site.t);
  const ramp =
    site?.grade !== undefined
      ? "<p>Subida estimada del " +
        num(site.grade * 100) +
        " %. El freno de mano empieza accionado. Mantén el embrague, engrana primera y acelera suavemente. Pulsa y suelta el freno de mano al iniciar el avance. Se medirán los primeros 10 m y el retroceso máximo. La demostración se realiza en seco y sin tráfico.</p>"
      : "";
  show(
    lessons[i][0],
    "<p>" +
      lessons[i][1] +
      "</p>" +
      ramp +
      "<p>" +
      esc(nameOf(road())) +
      " · Práctica guiada. Revisa las incidencias al finalizar.</p>" +
      btn("close", "Preparar salida") +
      (ramp ? btn("hillDemo", "Ver demostración en 3D", "secondary") : ""),
  );
  update();
}
let reports: Report[] = [],
  report: Report;
async function menu(key: string) {
  const [k, v] = key.split(":"),
    i = Number(v);
  if (k === "close") return dlg.close();
  if (!map) return;
  const r = road(),
    town = net.towns[r[10]],
    stats = net.meta.stats;
  switch (k) {
    case "resetPlace":
      select(20021, 0.23);
      map.fit();
      dlg.close();
      break;
    case "drive":
      s.mode = 0;
      choosingGoal = false;
      $("panel").hidden = false;
      $("restore").hidden = true;
      query.value = "";
      query.placeholder = "Buscar calle o lugar";
      map.route = [];
      map.dest = 0;
      map.track = [];
      map.fit();
      dlg.close();
      break;
    case "modes":
      show(
        "Tipo de sesión",
        list(
          modes
            .map((m, i) =>
              item(
                [
                  "drive",
                  "destination",
                  "academy",
                  "exam",
                  "instructor",
                  "learnHere",
                ][i],
                m,
              ),
            )
            .join(""),
        ),
      );
      break;
    case "more":
      show(
        "JustDrive",
        list(
          item("choose", "Mapa de Gran Canaria") +
            item("garage", "Mis vehículos") +
            item("instructor", "Modo instructor") +
            item("edit", "Editor del mapa") +
            item("layers", "Fidelidad cartográfica") +
            item("controls", "Controles y hardware") +
            item("about", "Datos y descargas"),
        ),
      );
      break;
    case "garage":
      show(
        "Mis vehículos",
        '<div class="cargo">' +
          label("loadout", "Carga adicional", payloadLabels) +
          '</div><div id="loadPreview" aria-live="polite"></div>' +
          list(
            cars
              .map((c, i) => item("car:" + i, c.name, garageDescription(c, i)))
              .join(""),
          ),
      );
      loadPreview();
      break;
    case "car":
      s.car = i;
      dlg.close();
      break;
    case "dawn":
    case "dusk":
      Object.assign(s, lowSun(s.solarDate, k === "dusk", origin()));
      update();
      return menu("time");
    case "time":
      show(
        "Hora de salida",
        label("hour", "Hora de Canarias", undefined, 0, 23) +
          label("minute", "Minuto", undefined, 0, 59) +
          label("solarRate", "Paso del tiempo solar", [
            "Hora fija",
            "Tiempo real",
            "10×",
            "60×",
          ]) +
          '<label>Fecha<input id="solarDate" type="date" min="2000-01-01" max="2099-12-31" value="' +
          (validDate(s.solarDate) ? s.solarDate : "") +
          '"></label><p>La fecha vacía usa el día actual en Canarias. La velocidad solo cambia el reloj y la luz.</p><p id="sunInfo"></p>' +
          btn("dawn", "Amanecer", "secondary") +
          btn("dusk", "Atardecer", "secondary") +
          btn("close", "Aplicar"),
      );
      showSun();
      break;
    case "weather":
    case "traffic":
      show(
        k === "weather" ? "Clima" : "Tráfico estimado",
        list(
          (k === "weather" ? weather : density)
            .map((w, j) => item(k + "Set:" + j, w))
            .join("") +
            (k === "weather"
              ? item(
                  "water",
                  "Agua acumulada",
                  s.water && s.weather === 2
                    ? "Hasta " + s.water + " mm"
                    : "Sin acumulación",
                ) +
                item("mist", "Alcance de la niebla", s.fogRange + " m") +
                item("wind", "Viento", winds[s.wind]?.title ?? "Calma")
              : ""),
        ) +
          (k === "traffic"
            ? '<h3>Ajuste fino</h3><div class="flow">' +
              flowControls(s) +
              "</div><p>Coches y peatones se regulan por separado. En marcha puedes cambiarlos desde la pausa.</p>" +
              btn("close", "Aplicar")
            : ""),
      );
      break;
    case "mist":
      show(
        "Alcance de la niebla",
        "<p>Elige a qué distancia se funde la calle con el fondo. En calidad media o alta puedes ver cómo la niebla dispersa la luz de tus faros.</p>" +
          list(
            [40, 75, 120, 180]
              .map((m, j) =>
                item(
                  "mistSet:" + m,
                  m +
                    " m" +
                    (s.weather === 3 && s.fogRange === m ? " · Actual" : ""),
                  ["Muy densa", "Densa", "Moderada", "Ligera"][j],
                ),
              )
              .join(""),
          ),
      );
      break;
    case "mistSet":
      s.weather = 3;
      s.water = 0;
      s.fogRange = i;
      dlg.close();
      break;
    case "water":
      show(
        "Agua acumulada",
        "<p>Escenarios de lluvia simulada. Cada rueda encuentra una profundidad distinta según la calzada y la pendiente. A mayor velocidad, el agua puede reducir el agarre.</p>" +
          list(
            [0, 1, 2, 3]
              .map((mm) =>
                item(
                  "waterSet:" + mm,
                  (mm ? "Hasta " + mm + " mm" : "Solo lluvia") +
                    (s.weather === 2 && s.water === mm ? " · Actual" : ""),
                  mm
                    ? "Charcos y resistencia al avance"
                    : "Firme mojado sin acumulación",
                ),
              )
              .join(""),
          ),
      );
      break;
    case "waterSet":
      s.weather = 2;
      s.water = i;
      dlg.close();
      break;
    case "wind":
      show(
        "Viento",
        "<p>Escenarios simulados. Las rachas afectan a la dirección y al ruido del aire. La flecha en carretera indica hacia dónde empuja el viento.</p>" +
          list(
            winds
              .map((w, j) =>
                item(
                  "windSet:" + j,
                  w.title + (j === s.wind ? " · Actual" : ""),
                  w.speed
                    ? Math.round(w.speed * 3.6) +
                        " km/h de base · rachas de hasta " +
                        Math.round(3.6 * (w.speed + w.gust)) +
                        " km/h"
                    : "Solo el aire debido al avance",
                ),
              )
              .join(""),
          ),
      );
      break;
    case "windSet":
      s.wind = i;
      dlg.close();
      break;
    case "weatherSet":
      s.weather = i;
      if (i !== 2) s.water = 0;
      dlg.close();
      break;
    case "trafficSet":
      s.density = i;
      s.vehicles = s.walkers = presets[i];
      dlg.close();
      break;
    case "venue": {
      const n = approach(net, venues[i].name);
      if (!n) break;
      choosingGoal = false;
      select(n.edge, n.t);
      dlg.close();
      break;
    }
    case "place":
      show(
        "Punto de partida",
        "<p>" +
          esc(nameOf(r)) +
          " · " +
          esc(town) +
          "</p>" +
          list(
            item("choose", "Buscar o elegir en el mapa") +
              item(
                "resetPlace",
                "Siete Palmas · Hoya del Enamorado",
                "Referencia de práctica sin verificar",
              ) +
              venues
                .map((v, j) => {
                  const site = approach(net, v.name);
                  return site
                    ? item(
                        "venue:" + j,
                        v.name,
                        /^(Siete Palmas|Hoya del Enamorado) · /.test(
                          nameOf(net.way(site.edge)),
                        )
                          ? nameOf(net.way(site.edge))
                          : (v.area ?? "Siete Palmas") +
                              " · " +
                              nameOf(net.way(site.edge)),
                      )
                    : "";
                })
                .join("") +
              (!r[4]
                ? item("flip", "Invertir sentido de salida")
                : item("center", "Sentido único · Ver salida")) +
              item("favorite", "Guardar o quitar favorito") +
              item("destination", "Añadir destino") +
              (s.last
                ? item("last", "Continuar desde la última ubicación")
                : "") +
              item("edit", "Revisar datos de la vía"),
          ) +
          list(
            s.favorites
              .map((f, j) => item("fav:" + j, nameOf(net.way(f.edge))))
              .join(""),
          ),
      );
      break;
    case "flip":
      select(-map.start.edge, 1 - map.start.t);
      dlg.close();
      break;
    case "favorite":
      $("star").click();
      dlg.close();
      break;
    case "fav":
    case "last": {
      const f = k === "fav" ? s.favorites[i] : s.last!;
      select(f.edge, f.t);
      dlg.close();
      break;
    }
    case "center":
      $("center").click();
      dlg.close();
      break;
    case "choose":
      choose();
      break;
    case "destination":
      s.mode = 1;
      map.route = [];
      map.dest = 0;
      map.track = [];
      choose(true);
      break;
    case "settings":
      show(
        "Configuración",
        label("light", "Tema claro") +
          label("scale", "Interfaz (%)", undefined, 80, 130) +
          label("quality", "Calidad", ["Baja", "Media", "Alta"]) +
          label(
            "adaptiveResolution",
            "Ajustar resolución de la escena para buscar 60 FPS",
          ) +
          label("fov", "Campo visual (°)", undefined, 42, 100) +
          label("seat", "Altura del asiento (cm)", undefined, -20, 20) +
          label("seatBack", "Asiento hacia atrás (cm)", undefined, -12, 18) +
          label("mirrorHud", "Retrovisores en pantalla", [
            "Ninguno",
            "El derecho",
            "Los dos",
          ]) +
          item("mirrors", "Ajustar retrovisores") +
          label("headMotion", "Movimiento de cabeza por aceleración") +
          label(
            "steadyCamera",
            "Estabilizar la cabina y reducir giros automáticos",
          ) +
          label("voice", "Instrucciones de voz local") +
          label("sound", "Sonido") +
          label("parkingAid", "Cámara de marcha atrás y aviso de vehículos") +
          label("assist", "Cambio y embrague asistidos") +
          label("hillAssist", "Ayuda de arranque en pendiente") +
          "<p>Con el coche parado en primera o marcha atrás cuesta arriba, mantiene el freno hasta 1,5 s al soltar el pedal. Disponible en conducción libre, ruta personalizada y modo instructor.</p>" +
          label("mouse", "Dirección con ratón") +
          list(
            item("controls", "Teclado, volante y mando") +
              item("screen", "Multi-Screen Studio"),
          ) +
          btn("close", "Listo"),
      );
      break;
    case "mirrors":
      show(
        "Retrovisores",
        label("mirrorL", "Izquierdo hacia fuera (°)", undefined, -10, 46) +
          label("mirrorR", "Derecho hacia fuera (°)", undefined, -10, 46) +
          label("mirrorCenter", "Giro del central (°)", undefined, -24, 24) +
          label(
            "mirrorPitch",
            "Inclinación izquierda (°)",
            undefined,
            -32,
            32,
          ) +
          label("mirrorPitchR", "Inclinación derecha (°)", undefined, -32, 32) +
          label(
            "mirrorPitchCenter",
            "Inclinación central (°)",
            undefined,
            -32,
            32,
          ) +
          btn("lesson:1", "Practicar en la cabina", "secondary") +
          btn("settings", "Listo"),
      );
      break;
    case "calibrate":
      show(
        "Volante, pedales y palanca",
        '<section id="calibrator"></section>' +
          label(
            "steeringDegrees",
            "Giro total del volante (°)",
            undefined,
            180,
            1440,
            30,
          ) +
          btn("controls", "Volver a controles"),
      );
      calibrate($("calibrator"));
      break;
    case "controls":
      show(
        "Controles",
        "<p>Pulsa una tecla de la lista para reasignarla. Las flechas también sirven para conducir. N selecciona punto muerto y P aparcamiento en automáticos. Arrastra para mirar. Desde el asiento, mantén 1 o 3 para consultar los lados. Mantén T para asomarte si no la has asignado a otra función. Con Alt izquierdo también puedes mirar sobre el hombro. Mantén 4, 5 o 6 para ampliar el espejo izquierdo, central o derecho.</p>" +
          btn("calibrate", "Calibrar dispositivos y palanca en H") +
          list(
            Object.entries(s.keys)
              .map(([a, b], j) => item("key:" + a, labels[j] + " · " + b))
              .join(""),
          ) +
          "<h3>Gamepad API</h3><p>" +
          esc(
            Array.from(navigator.getGamepads?.() || [])
              .filter(Boolean)
              .map((g) => g!.id)
              .join(", ") ||
              "Sin dispositivos activos. Pulsa un botón para detectar.",
          ) +
          "</p>" +
          label("dead", "Zona muerta", undefined, 0, 0.7, 0.01) +
          label("invert", "Invertir dirección") +
          label("steer", "Eje de dirección", undefined, 0, 24) +
          label("throttle", "Botón acelerador", undefined, 0, 40) +
          label("brake", "Botón freno", undefined, 0, 40) +
          label("clutch", "Botón embrague", undefined, 0, 40) +
          btn("reset", "Restaurar teclado", "secondary") +
          btn("close", "Listo"),
      );
      break;
    case "reset":
      s.keys = { ...actions };
      menu("controls");
      break;
    case "key":
      show("Pulsa una tecla", "<p>Esc para cancelar</p>");
      window.addEventListener(
        "keydown",
        (e) => {
          if (e.code !== "Escape" && dlg.open) {
            e.preventDefault();
            s.keys[v as keyof typeof actions] = e.code;
            save();
            menu("controls");
          }
        },
        { once: true },
      );
      break;
    case "screen":
      show(
        "Multi-Screen Studio",
        "<p>Inicia la marcha y pulsa M para abrir el cuadro auxiliar. Arrastra la ventana a otro monitor. Comparte la simulación original.</p>" +
          btn("close", "Entendido"),
      );
      break;
    case "academy":
      show(
        "Aprender",
        learnPage(
          reports,
          label("detail", "Cuánto te explica", [
            "Solo mis errores",
            "Lo nuevo y mis errores",
            "Todo, siempre",
          ]),
          list(
            lessons
              .map(([t], i) => item("lesson:" + i, i + 1 + ". " + t))
              .join(""),
          ),
        ),
        true,
      );
      break;
    case "zone": {
      const z = zones[i],
        way = zoneRoute(net, z);
      show(z.name, zonePage(z, reports, km(way ? size(way.route) : 0)));
      break;
    }
    case "zoneGo":
    case "zoneExam": {
      const z = zones[i],
        way = zoneRoute(net, z);
      if (!way) return toast("No hay un recorrido conectado en esta zona");
      s.mode = 5;
      choosingGoal = false;
      select(way.edge, way.t);
      if (k === "zoneExam") return menu("generate");
      s.zone = z.id;
      map.route = way.route;
      map.focus({ x: z.at[0], z: z.at[1] }, 420 / (z.radius * 2.4));
      dlg.close();
      break;
    }
    case "learnHere":
      s.mode = 5;
      s.zone = "";
      map.route = [];
      map.dest = 0;
      map.track = [];
      dlg.close();
      break;
    case "who":
      // The form of the card, which is out of sight on a small screen.
      return show("¿Quién conduce?", welcome(s).replace(/<h2>.*?<\/h2>/, ""));
    case "level": {
      // The same form is in the card and in the dialog of small screens.
      const form = dlg.open ? dlg : $("person"),
        name = form.querySelector<HTMLInputElement>("#who")!.value.trim();
      dlg.close();
      if (name && name !== s.profile) {
        s.profiles = [
          ...new Set([...s.profiles.filter((p) => p !== "Conductor"), name]),
        ];
        s.profile = name;
      }
      s.about[s.profile] = i;
      s.detail = [2, 1, 0][i];
      if (i === 0) {
        s.assist = true;
        setFlow(s, "vehicles", 30);
        setFlow(s, "walkers", 30);
      }
      await person();
      break;
    }
    case "lesson":
      return setLesson(i);
    case "fitLocal":
      return setLesson(1, true);
    case "fitDemo":
    case "fitPractice":
      return runFitting(k === "fitDemo");
    case "hillDemo":
      dlg.close();
      await start(-1, "hillDemo");
      return setLesson(17);
    case "rainLocal":
      return setLesson(23, true);
    case "rainPractice":
    case "rainDemo": {
      const site = arenaSite(net);
      if (!site) return setLesson(23, true);
      dlg.close();
      if (k === "rainDemo") {
        await start(-1, "rainDemo");
        return setLesson(23);
      }
      choosingGoal = false;
      s.lesson = 23;
      s.mode = 2;
      s.weather = 2;
      select(site.edge, site.t);
      break;
    }
    case "brakingLocal":
      return setLesson(7, true);
    case "brakingPractice":
    case "brakingDemo": {
      const site = brakingSite(net);
      if (!site) return setLesson(7, true);
      dlg.close();
      if (k === "brakingDemo") {
        await start(-1, "brakingDemo");
        return setLesson(7);
      }
      choosingGoal = false;
      s.lesson = 7;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "overtakeLocal":
      return setLesson(21, true);
    case "bendLocal":
      return setLesson(18, true);
    case "rehearsalLocal":
      return setLesson(24, true);
    case "rehearsalPractice":
    case "rehearsalDemo":
    case "overtakePractice":
    case "overtakeDemo":
    case "bendPractice":
    case "bendNorth":
    case "bendDemo":
    case "bendReturn":
    case "motorPractice":
    case "motorDemo":
    case "tunnelPractice":
    case "tunnelDemo": {
      const bends = k.startsWith("bend");
      const motor = k.startsWith("motor");
      const pass = k.startsWith("overtake");
      const rehearsal = k.startsWith("rehearsal");
      const lesson = rehearsal ? 24 : pass ? 21 : bends ? 18 : motor ? 19 : 20;
      const site = rehearsal
        ? rehearsalSite(net)
        : pass
          ? changeSite(net)
          : bends
            ? bendsSite(net, k === "bendNorth" || k === "bendReturn" ? -1 : 1)
            : motor
              ? motorwaySite(net)
              : tunnelSite(net);
      if (!site) return setLesson(lesson, true);
      dlg.close();
      if (k.endsWith("Demo") || k === "bendReturn") {
        await start(-1, k);
        return setLesson(lesson);
      }
      choosingGoal = false;
      Object.assign(s, {
        lesson,
        mode: 2,
        car: 0,
        assist: false,
        wind: 0,
        weather: 0,
        hour: rehearsal ? 16 : 13,
        minute: 0,
        solarRate: 1,
      });
      select(site.edge, site.t);
      break;
    }
    case "motorLocal":
      return setLesson(19, true);
    case "tunnelLocal":
      return setLesson(20, true);
    case "bayLocal":
      return setLesson(16, true);
    case "controlsLocal":
      return setLesson(0, true);
    case "controlsPractice":
    case "controlsDemo": {
      const site = controlsSite(net);
      if (!site) return setLesson(0, true);
      dlg.close();
      if (k === "controlsDemo") {
        await start(-1, k);
        return setLesson(0);
      }
      choosingGoal = false;
      Object.assign(s, {
        lesson: 0,
        mode: 2,
        car: 0,
        assist: false,
        wind: 0,
        hour: 22,
        minute: 0,
        solarRate: 0,
        weather: 3,
        fogRange: 75,
        water: 0,
      });
      select(site.edge, site.t);
      break;
    }
    case "prepLocal":
      return setLesson(2, true);
    case "mergeLocal":
      return setLesson(8, true);
    case "prepDemo":
    case "prepPractice":
    case "mergePractice":
    case "mergeDemo":
    case "bayPractice":
    case "bayDemo": {
      const lesson = k.startsWith("merge") ? 8 : k.startsWith("prep") ? 2 : 16;
      const site = lesson === 8 ? mergeSite(net) : reverseSite(net);
      if (!site) return setLesson(lesson, true);
      dlg.close();
      if (k.endsWith("Demo")) {
        await start(-1, k);
        return setLesson(lesson);
      }
      choosingGoal = false;
      s.lesson = lesson;
      s.mode = 2;
      s.car = 0;
      s.assist = false;
      s.wind = 0;
      select(site.edge, site.t);
      break;
    }
    case "startLocal":
      return setLesson(3, true);
    case "startPractice":
    case "startDemo":
    case "gearPractice":
    case "gearDemo": {
      const lesson = k.startsWith("start") ? 3 : 6;
      const site = lesson === 3 ? clutchSite(net) : gearSite(net);
      if (!site) return setLesson(lesson, true);
      dlg.close();
      if (k.endsWith("Demo")) {
        await start(-1, k);
        return setLesson(lesson);
      }
      choosingGoal = false;
      s.lesson = lesson;
      s.mode = 2;
      s.car = 1;
      s.assist = false;
      s.wind = 0;
      s.weather = 0;
      select(site.edge, site.t);
      break;
    }
    case "gearLocal":
      return setLesson(6, true);
    case "clutchLocal":
      return setLesson(4, true);
    case "clutchPractice":
    case "clutchDemo": {
      const site = clutchSite(net);
      if (!site) return setLesson(4, true);
      dlg.close();
      if (k === "clutchDemo") {
        await start(-1, k);
        return setLesson(4);
      }
      choosingGoal = false;
      s.lesson = 4;
      s.mode = 2;
      s.car = 1;
      s.assist = false;
      s.wind = 0;
      select(site.edge, site.t);
      break;
    }
    case "windLocal":
      return setLesson(5, true);
    case "windPractice":
    case "windDemo": {
      const site = windSite(net);
      if (!site) return setLesson(5, true);
      dlg.close();
      if (k === "windDemo") {
        await start(-1, k);
        return setLesson(5);
      }
      choosingGoal = false;
      s.lesson = 5;
      s.mode = 2;
      s.wind = 3;
      select(site.edge, site.t);
      break;
    }
    case "nightLocal":
      return setLesson(22, true);
    case "signalLocal":
      return setLesson(11, true);
    case "nightPractice":
    case "nightDemo":
    case "signalPractice":
    case "signalDemo": {
      const night = k.startsWith("night"),
        topic = night ? 22 : 11;
      const site = signalSite(net, night);
      if (!site) return setLesson(topic, true);
      dlg.close();
      if (k.endsWith("Demo")) {
        await start(-1, k);
        return setLesson(topic);
      }
      choosingGoal = false;
      s.lesson = topic;
      if (night) {
        s.hour = 22;
        s.minute = 0;
      }
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "changeLocal":
      return setLesson(14, true);
    case "changeTraffic":
    case "changePractice":
    case "changeDemo": {
      const site = changeSite(net);
      if (!site) return setLesson(14, true);
      dlg.close();
      if (k === "changeTraffic") {
        await start(-1, k);
        break;
      }
      if (k === "changeDemo") {
        await start(-1, "changeDemo");
        return setLesson(14);
      }
      choosingGoal = false;
      s.lesson = 14;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "junctionLocal":
      return setLesson(10, true);
    case "junctionPractice":
    case "junctionDemo": {
      const site = junctionSite(net);
      if (!site) return setLesson(10, true);
      dlg.close();
      if (k === "junctionDemo") {
        await start(-1, "junctionDemo");
        return setLesson(10);
      }
      choosingGoal = false;
      s.lesson = 10;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "yieldLocal":
      return setLesson(12, true);
    case "yieldPractice":
    case "yieldDemo": {
      const site = feriaSite(net);
      if (!site) return setLesson(12, true);
      dlg.close();
      if (k === "yieldDemo") {
        await start(-1, "yieldDemo");
        return setLesson(12);
      }
      choosingGoal = false;
      s.lesson = 12;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "ringLocal":
      return setLesson(13, true);
    case "ringPractice":
    case "ringDemo": {
      const site = ringSite(net);
      if (!site) return setLesson(13, true);
      dlg.close();
      if (k === "ringDemo") {
        await start(-1, "ringDemo");
        return setLesson(13);
      }
      choosingGoal = false;
      s.lesson = 13;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "busInfo":
      return show(
        "Salida de una guagua",
        "<p>Tráfico urbano · Calle Albahaca · Línea 35 hacia La Ballena</p><p>Observa la guagua amarilla de tu derecha. Acércate a unos 20 km/h y detente en tu carril entre 2 y 10 m detrás de ella. Espera sin avanzar mientras cierra las puertas, señaliza y se incorpora.</p>" +
          "<p>Cuando salga, avanza despacio y detente un segundo entre 0,5 y 5 m antes del paso de peatones. Comprueba los dos lados.</p>" +
          "<p>Dos guaguas simuladas sustituyen al tráfico aleatorio. El tiempo de espera se adapta a tu llegada. Las dos paradas son objetivos del ejercicio sin calificación oficial.</p>" +
          btn("busPractice", "Preparar salida") +
          btn("busDemo", "Ver demostración en 3D", "secondary") +
          btn("lesson:9", "Volver a Tráfico urbano", "secondary"),
      );
    case "busPractice":
    case "busDemo": {
      const site = busSite(net);
      if (!site) return setLesson(9, true);
      dlg.close();
      if (k === "busDemo") {
        await start(-1, "busDemo");
        return menu("busInfo");
      }
      choosingGoal = false;
      s.lesson = 9;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "crossLocal":
      return setLesson(9, true);
    case "crossPractice":
    case "crossDemo": {
      const site = crossingSite(net);
      if (!site) return setLesson(9, true);
      dlg.close();
      if (k === "crossDemo") {
        await start(-1, "crossDemo");
        return setLesson(9);
      }
      choosingGoal = false;
      s.lesson = 9;
      s.mode = 2;
      select(site.edge, site.t);
      break;
    }
    case "parkLocal":
      return setLesson(15, true);
    case "parkPractice":
    case "parkDemo": {
      const bay = hoyaBay(net);
      if (!bay) return setLesson(15, true);
      dlg.close();
      if (k === "parkDemo") {
        await start(-1, "parkDemo");
        return setLesson(15);
      }
      s.lesson = 15;
      s.mode = 2;
      select(bay.edge, bay.t);
      break;
    }
    case "exam":
      show(
        "Examen práctico",
        examPage(
          label("difficulty", "Recorrido", ["Suave", "Variado", "Más giros"]) +
            label("examCabin", "Solo vista del conductor") +
            label("examLive", "Mostrar las faltas mientras conduzco") +
            label("examStop", "Terminar en cuanto esté suspendido"),
          label("minutes", "Duración (minutos)", undefined, 1, 180) +
            '<div class="row">' +
            [5, 10, 15, 25, 30]
              .map((n) => btn("mins:" + n, n + "", "secondary"))
              .join("") +
            "</div><p>El examen real dura al menos " +
            rules.minutes +
            " minutos.</p>",
        ),
      );
      break;
    case "mins":
      s.minutes = i;
      menu("exam");
      break;
    case "random":
      s.seed = 1 + Math.floor(Math.random() * 999999);
      return menu("generate");
    case "generate":
      s.mode = 3;
      map.track = [];
      map.dest = 0;
      map.route = examRoute(
        net,
        map.start.edge,
        s.seed,
        s.minutes * 600,
        [0.25, 1, 2.1][s.difficulty],
      );
      map.focus(net.point(map.start.edge), 0.1);
      dlg.close();
      toast("Recorrido propuesto · " + km(size(map.route)));
      break;
    case "instructor":
      show(
        "Modo instructor",
        '<p>Perfiles de este equipo. Durante la sesión pulsa J para intervenir con el freno, K para anotar una incidencia y Esc para pausar. El segundo mando también puede frenar.</p><label>Alumno<select id="pupil">' +
          s.profiles
            .map(
              (n) =>
                "<option " +
                (n === s.profile ? "selected" : "") +
                ">" +
                esc(n) +
                "</option>",
            )
            .join("") +
          '</select></label><label>Nuevo perfil<input id="new" maxlength="42"></label>' +
          btn("pupilSet", "Preparar sesión") +
          btn("progress", "Historial", "secondary"),
      );
      break;
    case "pupilSet":
      s.profile =
        $<HTMLInputElement>("new").value.trim() ||
        $<HTMLSelectElement>("pupil").value;
      if (!s.profiles.includes(s.profile)) s.profiles.push(s.profile);
      await person();
      s.mode = 4;
      map.route = [];
      map.dest = 0;
      map.track = [];
      dlg.close();
      break;
    case "layers": {
      const ms = Object.entries(net.meta.municipalities),
        total = ms.reduce((n, [, t]) => n + t.m, 0);
      show(
        "Fidelidad cartográfica",
        btn(
          "aerial",
          map.aerial ? "Ocultar ortofoto" : "Ver ortofoto de Siete Palmas",
        ) +
          "<p>© Sistema Cartográfico Nacional · PNOA, CC BY 4.0. Cubre 3,2 × 3,2 km. Al abrir la ortofoto se centra la salida si está dentro del área. Los iconos de semáforo indican ubicaciones OSM, sin fase en tiempo real.</p><p>" +
          net.meta.stamp.slice(0, 10) +
          " · " +
          km(total) +
          " de ejes OSM en " +
          ms.length +
          " municipios. Porcentajes calculados por longitud importada con etiqueta de carriles o ancho.</p>" +
          btn(
            "quality",
            map.quality ? "Volver al mapa habitual" : "Ver calidad en el mapa",
          ) +
          "<p>Verde indica ambos datos, amarillo solo carriles y naranja sin carriles declarados.</p><table><tr><th>Municipio</th><th>km</th><th>Carriles</th><th>Ancho</th></tr>" +
          ms
            .map(
              ([n, t]) =>
                "<tr><td>" +
                esc(n) +
                "</td><td>" +
                num(t.m / 1000) +
                "</td><td>" +
                num((t.lanes / t.m) * 100) +
                "%</td><td>" +
                num((t.width / t.m) * 100) +
                "%</td></tr>",
            )
            .join("") +
          "</table><p>" +
          stats.stop +
          " STOP · " +
          stats.give_way +
          " ceda el paso · " +
          stats.traffic_signals +
          " semáforos · " +
          stats.crossing +
          " pasos · " +
          stats.junctions +
          " nodos de cruce · " +
          stats.degenerate +
          " segmentos degenerados descartados.</p><p>Verificación oficial de señales pendiente. Marcas, fases, carriles y alturas se estiman cuando faltan. Exhaustividad y error posicional desconocidos.</p>",
      );
      break;
    }
    case "aerial":
      map.toggleAerial(() => toast("No se pudo cargar la ortofoto."));
      dlg.close();
      break;
    case "quality":
      map.quality = !map.quality;
      dlg.close();
      break;
    case "edit": {
      const p = net.point(map.start.edge, map.start.t);
      show(
        "Editor del mapa",
        "<p>" +
          esc(nameOf(r)) +
          " · OSM " +
          r[0] +
          " · " +
          r[14] +
          "</p><p>REGCAN95 28N · E " +
          (410000 + p.x).toFixed(1) +
          " N " +
          (3120000 - p.z).toFixed(1) +
          "</p><p>" +
          lanes(r) +
          " carril(es) " +
          (r[5] ? "OSM" : "estimados") +
          " · " +
          num(width(r)) +
          " m " +
          (r[6] ? "OSM" : "estimados") +
          " · " +
          (r[7] ? r[7] + " km/h" : "Límite desconocido") +
          '</p><h3>Propuesta de corrección</h3><label>Fuente<input id="source" placeholder="Observación o URL"></label><textarea rows="3" placeholder="Señal, orientación, carril o geometría…" id="note"></textarea>' +
          btn("proposal", "Guardar para revisión") +
          btn("exportEdit", "Exportar capa local", "secondary") +
          list(
            s.edited
              .map((e, j) =>
                item("review:" + j, e.note, e.id + " · " + e.status),
              )
              .join(""),
          ),
      );
      break;
    }
    case "proposal": {
      const source = $<HTMLInputElement>("source").value.trim(),
        note = $<HTMLTextAreaElement>("note").value.trim();
      if (!source || !note) return;
      s.edited.push({
        id: r[0],
        source,
        note,
        date: new Date().toISOString(),
        status: "Pendiente",
      });
      menu("edit");
      break;
    }
    case "review":
      show(
        "Revisión local",
        "<p>" +
          esc(s.edited[i].note) +
          " · " +
          esc(s.edited[i].source) +
          "</p><p>La decisión se guarda en la capa local. El mapa de circulación permanece intacto.</p>" +
          btn("accept:" + i, "Aceptar propuesta") +
          btn("reject:" + i, "Rechazar", "secondary"),
      );
      break;
    case "accept":
    case "reject":
      s.edited[i].status = k === "accept" ? "Aceptada localmente" : "Rechazada";
      menu("edit");
      break;
    case "exportEdit":
      download(s.edited);
      break;
    case "about":
      show(
        "JustDrive · Gran Canaria",
        "<p>Mapa " +
          net.meta.stamp.slice(0, 10) +
          ' · <a target="_blank" href="https://www.openstreetmap.org/copyright">© colaboradores de OpenStreetMap · ODbL</a>. <a href="https://github.com/Ale-Newport/JustDrive/releases/tag/map-261220" target="_blank">Base derivada</a>.</p><p>Terreno gc-mdt-1 · MDT de 5 m y ortofoto PNOA de Gran Canaria, y MDS y MDS normalizados de Siete Palmas, modificados. © Sistema Cartográfico Nacional (<a href="https://www.scne.es/" target="_blank">SCNE</a>), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank">CC BY 4.0</a>. Geometría y plantas derivadas de INSPIRE, 21/08/2026. Autora y propietaria de la información original, Dirección General del Catastro (Ministerio de Hacienda). Edición independiente, con alturas y acabados estimados.</p><p>Cartografía de fondo y relieve de respaldo producidos con datos de superficie. produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p><p><a href="' +
          rules.source +
          '" target="_blank">Criterios DGT</a> · Práctica educativa, sin validez oficial.</p><p><a href="https://github.com/Ale-Newport/JustDrive/releases" target="_blank">Descargas de escritorio y mapas</a> · <a href="./licenses.txt" target="_blank">Licencias</a></p>',
      );
      break;
    case "progress":
      reports = await history();
      show(
        "Mi progreso",
        "<p>" +
          esc(s.profile) +
          " · " +
          reports.length +
          (reports.length === 1 ? " sesión · " : " sesiones · ") +
          km(reports.reduce((n, r) => n + r.distance, 0)) +
          " · " +
          clock(reports.reduce((n, r) => n + r.time, 0)) +
          " min</p>" +
          recommend(reports) +
          list(
            reports
              .map((r, j) =>
                item(
                  "report:" + j,
                  r.fitting
                    ? "Asiento y espejos · " + r.street
                    : (r.config.courseTraffic || r.change || r.overtake
                        ? "Circuito simulado · "
                        : "") + r.street,
                  new Date(r.id).toLocaleString("es-ES") +
                    " · " +
                    km(r.distance),
                ),
              )
              .join(""),
          ),
      );
      break;
    case "report":
      report = reports[i];
      summary(report);
      break;
    case "json":
      download(report);
      break;
    case "pdf":
      window.print();
      break;
    case "repeat":
      if (report.fitting) return runFitting(false, report.config.car);
      Object.assign(s, {
        car: report.config.car,
        loadout: loadId(report.config.loadout),
        assist: report.config.assist,
        hillAssist: report.config.hillAssist === true,
        weather: report.config.weather,
        water: report.config.water ?? 0,
        fogRange: report.config.fogRange ?? 75,
        wind: report.config.wind ?? 0,
        hour: report.config.hour,
        minute: report.config.minute ?? 0,
        solarDate: report.config.solarDate ?? "",
        solarRate: report.config.solarRate ?? 0,
        seed: report.config.seed,
        density: report.config.density,
        vehicles: report.config.vehicles ?? presets[report.config.density],
        walkers: report.config.walkers ?? presets[report.config.density],
        minutes: report.config.minutes,
        mode: report.config.mode,
        lesson: report.config.lesson,
        detail: report.config.detail ?? 1,
        zone: report.config.zone ?? "",
        examLive: report.config.examLive ?? false,
        examStop: report.config.examStop ?? false,
      });
      map.start = report.start;
      map.route = report.route;
      map.track = [];
      dlg.close();
      start(-1, report.config.courseTraffic ? "changeTraffic" : "");
      break;
    case "retry":
    case "replay":
    case "inside":
      dlg.close();
      await start(i, k);
      break;
    case "locateEvent": {
      const e = report.events[i],
        p = e.frames.reduce((a, b) =>
          Math.abs(a.time - e.time) < Math.abs(b.time - e.time) ? a : b,
        ).car;
      map.track = e.frames.map((f) => f.car);
      map.start = { edge: e.edge, t: net.project(p, e.edge).t };
      map.route = [];
      map.dest = 0;
      map.focus(p, 3);
      dlg.close();
      break;
    }
    case "track":
      map.track = report.track;
      map.route = [];
      map.focus(report.track[0] || net.point(report.start.edge), 0.28);
      dlg.close();
      break;
  }
  update();
}
function recommend(all: Report[]) {
  const kinds = all.flatMap((r) => r.events.map((e) => e.kind));
  const i =
    kinds.filter((k) => k.includes("tall")).length > 1
      ? 4
      : kinds.includes("rollback")
        ? 17
        : kinds.includes("off")
          ? 5
          : kinds.includes("belt")
            ? 2
            : kinds.length
              ? 7
              : all.length
                ? 10
                : 0;
  return btn("lesson:" + i, "Practicar · " + lessons[i][0], "secondary");
}
function download(data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = "JustDrive-" + Date.now() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function stopSummary(
  label: string,
  attempt: { stop?: number; waiting: number },
) {
  return (
    "</p><p>" +
    label +
    " · " +
    (attempt.stop === undefined
      ? "Sin parada registrada"
      : attempt.stop.toFixed(2).replace(".", ",") +
        " m hasta la línea · " +
        num(attempt.waiting) +
        " s de espera")
  );
}

function summary(r: Report) {
  if (r.fitting) {
    const p = r.config;
    show(
      "Asiento y espejos · 3 de 3",
      "<p>" +
        esc(r.street) +
        " · " +
        esc(cars[p.car].name) +
        " · " +
        clock(r.time) +
        "</p>" +
        "<p>Altura " +
        p.seat +
        " cm · Desplazamiento " +
        p.seatBack +
        " cm · Campo visual " +
        p.fov +
        "°</p>" +
        "<h3>Giro e inclinación</h3><p>Central " +
        p.mirrorCenter +
        "° / " +
        p.mirrorPitchCenter +
        "°<br>Izquierdo " +
        p.mirrorL +
        "° / " +
        p.mirrorPitch +
        "°<br>Derecho " +
        p.mirrorR +
        "° / " +
        p.mirrorPitchR +
        "°</p>" +
        "<p>Las tres referencias quedaron centradas. El ejercicio mide el encuadre. Comprueba los ángulos muertos antes de maniobrar.</p>" +
        '<div class="row">' +
        btn("json", "JSON", "secondary") +
        btn("pdf", "Imprimir / PDF", "secondary") +
        "</div>" +
        btn("repeat", "Repetir sesión", "secondary") +
        btn("close", "Listo"),
    );
    return;
  }
  const res = result(r.events);
  show(
    r.exam ? "Tu examen" : r.lesson ? "Tu clase" : "Informe de sesión",
    (r.exam ? examSheet(r) : r.lesson ? lessonSheet(r) : "") +
      "<p>" +
      esc(r.street) +
      " · " +
      esc(cars[r.config.car].name) +
      esc(describeLoad(r.config.car, r.config.loadout)) +
      (validDate(r.config.solarDate)
        ? " · " +
          r.config.solarDate.split("-").reverse().join("/") +
          " · " +
          timeLabel({ ...r.config, minute: r.config.minute ?? 0 }) +
          (r.config.solarRate
            ? " · Reloj " + solarRates[r.config.solarRate] + "×"
            : " · Hora fija")
        : "") +
      (winds[r.config.wind]?.speed ? " · " + winds[r.config.wind].title : "") +
      (r.wheel
        ? "</p><p>Volante directo durante " +
          num(r.wheel.seconds) +
          " s · Giro máximo " +
          Math.round(r.wheel.angle) +
          "° · Par máximo estimado antes de asistencia " +
          num(r.wheel.torque) +
          " N·m. Sin envío de fuerzas al dispositivo."
        : "") +
      (r.config.weather === 3
        ? "</p><p>Niebla · " + (r.config.fogRange ?? 75) + " m"
        : "") +
      (r.electrics
        ? "</p><p>Accesorios · " +
          r.electrics.wh.toFixed(2) +
          " Wh · Pico " +
          Math.round(r.electrics.peak) +
          " W · Batería auxiliar " +
          (100 * r.electrics.charge).toFixed(2) +
          " %"
        : "") +
      (r.water
        ? "</p><p>Lluvia · Hasta " +
          r.config.water +
          " mm. Profundidad máxima simulada en una rueda " +
          r.water.depth.toFixed(2) +
          " mm. Carga máxima sostenida por el agua " +
          (100 * r.water.share).toFixed(1) +
          " %. Resistencia máxima del agua " +
          r.water.drag.toFixed(1) +
          " N."
        : "") +
      (r.rehearsal
        ? "</p><p>Práctica abreviada · Sin calificación oficial</p><p>" +
          (r.rehearsal.done
            ? rehearsalSuccess
            : esc(r.rehearsal.error || "Recorrido sin terminar")) +
          " · " +
          num(r.rehearsal.time) +
          " s desde la salida · Máxima " +
          num(r.rehearsal.maximum) +
          " km/h" +
          stopSummary("Semáforo", r.rehearsal.signal) +
          stopSummary("Paso del parque", r.rehearsal.zebra) +
          "</p><p>Retroceso máximo " +
          Math.round(100 * r.rehearsal.rollback) +
          " cm · Aceleración lateral máxima " +
          num(r.rehearsal.lateral) +
          " m/s²"
        : "") +
      (r.overtake
        ? "</p><p>Circuito simulado · " +
          (r.overtake.done
            ? overtakeSuccess
            : esc(r.overtake.error || "Objetivo pendiente")) +
          "</p><p>Máxima " +
          num(r.overtake.maximum) +
          " km/h · Aceleración lateral máxima " +
          num(r.overtake.lateral) +
          " m/s²" +
          (r.overtake.exitGap !== undefined
            ? "</p><p>Salida · " +
              num(r.overtake.exitGap) +
              " m libres · Señal izquierda " +
              num(r.overtake.left ?? 0) +
              " s"
            : "") +
          (r.overtake.differential !== undefined
            ? "</p><p>Diferencia al alcanzar al turismo " +
              num(r.overtake.differential) +
              " km/h"
            : "") +
          (r.overtake.clearance !== undefined
            ? " · Separación mínima " +
              r.overtake.clearance.toFixed(2).replace(".", ",") +
              " m"
            : "") +
          (r.overtake.returnGap !== undefined
            ? "</p><p>Regreso · " +
              num(r.overtake.returnGap) +
              " m libres · Señal derecha " +
              num(r.overtake.right ?? 0) +
              " s"
            : "") +
          " · Centrado " +
          num(r.overtake.settled) +
          " s"
        : "") +
      (r.bends
        ? "</p><p>GC-340 · Sentido " +
          (r.bends.direction === 1 ? "sur" : "norte") +
          " · " +
          (r.bends.done
            ? bendsSuccess
            : esc(r.bends.error || "Objetivo pendiente")) +
          "</p><p>Máxima " +
          num(r.bends.maximum) +
          " km/h" +
          r.bends.entries
            .map((v, j) => " · Curva " + (j + 1) + " a " + num(v) + " km/h")
            .join("") +
          "</p><p>Aceleración lateral máxima " +
          num(r.bends.lateral) +
          " m/s²" +
          (r.bends.margin !== undefined
            ? " · Margen mínimo " + Math.round(r.bends.margin * 100) + " cm"
            : "") +
          (r.bends.clearance !== undefined
            ? "</p><p>Separación mínima del turismo de frente " +
              num(r.bends.clearance) +
              " m"
            : "")
        : "") +
      (r.motorway
        ? "</p><p>Ramal sur · " +
          (r.motorway.done
            ? motorSuccess
            : esc(r.motorway.error || "Objetivo pendiente")) +
          "</p><p>Máxima " +
          num(r.motorway.speed) +
          " km/h" +
          (r.motorway.entry !== undefined
            ? " · Fin del cebreado " + num(r.motorway.entry) + " km/h"
            : "") +
          (r.motorway.gap !== undefined
            ? "</p><p>Distancia mínima al coche de delante " +
              num(r.motorway.gap) +
              " m"
            : "") +
          (r.motorway.seconds !== undefined
            ? " · Intervalo mínimo " + num(r.motorway.seconds) + " s"
            : "") +
          (r.motorway.side !== undefined
            ? "</p><p>Distancia mínima al turismo de la izquierda " +
              num(r.motorway.side) +
              " m"
            : "")
        : "") +
      (r.tunnel
        ? "</p><p>GC-23 · " +
          (r.tunnel.done
            ? tunnelSuccess
            : esc(r.tunnel.error || "Objetivo pendiente")) +
          "</p><p>Con luces de cruce " +
          num(r.tunnel.lit) +
          " m · Máxima " +
          num(r.tunnel.speed) +
          " km/h" +
          (r.tunnel.lightsAt !== undefined && r.tunnel.lightsAt >= 0
            ? " · Encendido " + num(r.tunnel.lightsAt) + " m antes de entrar"
            : "") +
          (r.tunnel.minimum !== undefined
            ? "</p><p>Separación mínima " + num(r.tunnel.minimum) + " m"
            : "") +
          (r.tunnel.seconds !== undefined
            ? " · Intervalo mínimo estimado " + num(r.tunnel.seconds) + " s"
            : "")
        : "") +
      (r.merge
        ? "<h3>Hoya del Enamorado · " +
          (r.merge.done
            ? "Incorporación completada"
            : esc(r.merge.error || "Objetivo pendiente")) +
          "</h3><p>Velocidad máxima " +
          num(r.merge.maxSpeed) +
          " km/h" +
          (r.merge.gap === undefined
            ? ""
            : " · Al salir, " +
              (r.merge.gap < 0
                ? "turismo sin rebasar"
                : "separación " + num(r.merge.gap) + " m") +
              " · Intermitente previo " +
              num(r.merge.lead ?? 0) +
              " s") +
          (r.merge.minimum === undefined
            ? ""
            : " · Margen mínimo al coche de delante " +
              Math.round(100 * r.merge.minimum) +
              " cm") +
          " · Centrado " +
          num(r.merge.settled) +
          " s</p>"
        : "") +
      (r.config.mode === 3 && r.config.examCabin
        ? "</p><p>Práctica desde el puesto de conducción · Sin cámara de aparcamiento"
        : "") +
      (r.switches
        ? "</p><p>Hoya del Enamorado · " +
          (r.switches.done ? controlsSuccess : "Mandos pendientes") +
          " · " +
          r.switches.count +
          "/" +
          r.switches.seconds.length +
          " pasos"
        : "") +
      (r.preparation
        ? "</p><p>Siete Palmas · " +
          (r.preparation.done
            ? preparationSuccess
            : esc(r.preparation.error || "Objetivo pendiente")) +
          "</p><p>Vistas comprobadas " +
          r.preparation.seconds.filter((v) => v >= dwell).length +
          "/5 · Espejos " +
          r.preparation.seconds
            .slice(0, 3)
            .map((v) => num(v))
            .join(" / ") +
          " s · Laterales " +
          r.preparation.seconds
            .slice(3)
            .map((v) => num(v))
            .join(" / ") +
          " s</p><p>Avance " +
          num(r.preparation.distance) +
          " m · Máxima " +
          num(r.preparation.peak) +
          " km/h · Margen lateral " +
          Math.round(100 * r.preparation.minSide) +
          " cm"
        : "") +
      (r.reverseBay
        ? "</p><p>Siete Palmas · " +
          (r.reverseBay.done
            ? reverseSuccess
            : esc(r.reverseBay.error || "Objetivo pendiente")) +
          "</p><p>Retroceso " +
          num(r.reverseBay.reverse) +
          " m · Máxima " +
          num(r.reverseBay.maxSpeed) +
          " km/h · Ángulo " +
          num((Math.abs(r.reverseBay.yaw) * 180) / Math.PI) +
          "°</p><p>Margen lateral " +
          Math.round(r.reverseBay.side * 100) +
          " cm · Frontal " +
          Math.round(r.reverseBay.front * 100) +
          " cm · Fondo " +
          Math.round(r.reverseBay.rear * 100) +
          " cm"
        : "") +
      (r.startup
        ? "</p><p>Hoya del Enamorado · " +
          (r.startup.done
            ? startSuccess
            : esc(r.startup.error || "Objetivo pendiente")) +
          (r.startup.seconds > 0
            ? "</p><p>Arranque · " +
              Math.round(r.startup.seconds * 1000) +
              " ms · Tensión mínima " +
              num(r.startup.minVolts) +
              " V" +
              "</p><p>Intensidad máxima " +
              Math.round(r.startup.peakAmps) +
              " A · Energía eléctrica " +
              Math.round(r.startup.joules) +
              " J"
            : "") +
          "</p><p>Ralentí estable " +
          num(r.startup.idle) +
          " s · Avance " +
          num(r.startup.distance) +
          " m"
        : "") +
      (r.gears
        ? "</p><p>Hoya del Enamorado · " +
          (r.gears.done
            ? gearSuccess
            : esc(r.gears.error || "Objetivo pendiente")) +
          "</p><p>Subida a segunda " +
          (r.gears.up ? num(r.gears.up) + " km/h" : "pendiente") +
          " · Reducción a primera " +
          (r.gears.down ? num(r.gears.down) + " km/h" : "pendiente") +
          "</p><p>Tramo recorrido " +
          num(r.gears.distance) +
          " m · Máxima " +
          num(r.gears.maxSpeed) +
          " km/h · En segunda a partir de 23 km/h " +
          num(r.gears.cruise) +
          " m" +
          "</p><p>Sincronizador · " +
          Math.round(r.gears.seconds * 1000) +
          " ms · Calor estimado " +
          Math.round(r.gears.joules) +
          " J"
        : "") +
      (r.bite
        ? "</p><p>Hoya del Enamorado · " +
          (r.bite.done
            ? clutchSuccess
            : esc(r.bite.error || "Objetivo pendiente")) +
          "</p><p>Avance " +
          num(r.bite.distance) +
          " m · embrague suelto " +
          num(r.bite.engaged) +
          " m · máxima " +
          num(r.bite.maxSpeed) +
          " km/h</p><p>Régimen mínimo " +
          Math.round(r.bite.minRPM) +
          " rpm · aceleración máxima " +
          num(r.bite.peak) +
          " m/s²</p><p>Deslizamiento " +
          num(r.bite.slipTime) +
          " s · calor estimado " +
          num(r.bite.joules / 1000) +
          " kJ"
        : "") +
      (r.steering
        ? "</p><p>Hoya del Enamorado · " +
          (r.steering.done
            ? windSuccess
            : esc(r.steering.error || "Objetivo pendiente")) +
          "</p><p>Tramo recorrido " +
          num(r.steering.progress) +
          " m · entre 18 y 30 km/h durante " +
          num(r.steering.stable) +
          " m · máxima " +
          num(r.steering.speed) +
          " km/h</p><p>Racha transversal máxima " +
          num(r.steering.peak) +
          " km/h · desviación máxima del centro " +
          Math.round(r.steering.deviation * 100) +
          " cm"
        : "") +
      (r.parking
        ? "</p><p>Estacionamiento en línea · " +
          (r.parking.done ? "Objetivo completado" : "Objetivo pendiente") +
          " · Marcha atrás " +
          num(r.parking.reverse) +
          " m · Contactos " +
          r.parking.touches +
          "</p><p>Desvío angular " +
          num((Math.abs(r.parking.yaw) * 180) / Math.PI) +
          "° · Margen al bordillo " +
          Math.round(100 * r.parking.curb) +
          " cm · Margen al carril " +
          Math.round(100 * r.parking.lane) +
          " cm. Un valor negativo indica que se rebasa el límite.</p><p>Medidas del modelo al " +
          (r.parking.done ? "completar la maniobra." : "finalizar la sesión.")
        : "") +
      (r.transit
        ? "</p><p>Salida de la guagua 35 · " +
          (r.transit.done
            ? "Objetivo completado"
            : esc(r.transit.error || "Objetivo pendiente")) +
          (r.transit.stop === undefined
            ? ""
            : "</p><p>Parada a " +
              num(r.transit.stop) +
              " m de la trasera · Espera tras el primer segundo " +
              num(r.transit.wait) +
              " s") +
          (r.transit.done
            ? "</p><p>Margen antes del paso " + num(r.transit.margin) + " m"
            : "")
        : "") +
      (r.rain
        ? "</p><p>Lluvia junto al Arena · " +
          (r.rain.done
            ? "Objetivo completado"
            : r.rain.error || "Objetivo pendiente") +
          "</p><p>Máxima " +
          num(r.rain.speed) +
          " km/h · Luces de cruce y limpiaparabrisas " +
          (r.rain.ready ? "activos" : "pendientes") +
          (r.rain.stop !== undefined
            ? "</p><p>Margen a las franjas " +
              num(r.rain.stop) +
              " m · Espera en parado " +
              num(r.rain.waiting) +
              " s"
            : "")
        : "") +
      (r.braking
        ? "</p><p>Frenada progresiva · " +
          (r.braking.done
            ? "Objetivo completado"
            : r.braking.error || "Objetivo pendiente") +
          "</p><p>Aproximación " +
          num(r.braking.kmh) +
          " km/h · Deceleración máxima en 0,5 s " +
          num(r.braking.decel) +
          " m/s²" +
          (r.braking.stop !== undefined
            ? "</p><p>Parada a " +
              num(r.braking.stop) +
              " m de la rampa · Paso " +
              num(r.braking.crossing) +
              " km/h · Compresión por el resalto " +
              Math.round(r.braking.compression * 1000) +
              " mm"
            : "")
        : "") +
      (r.signals
        ? "</p><p>Hoya del Enamorado · " +
          (r.signals.done
            ? r.signals.night
              ? "Conducción nocturna completada"
              : "Semáforo completado"
            : esc(r.signals.error || "Objetivo pendiente")) +
          "</p><p>Velocidad máxima " +
          num(r.signals.speed) +
          " km/h · espera en rojo " +
          num(r.signals.waiting) +
          " s" +
          (r.signals.night
            ? " · luces de cruce " + num(r.signals.night.dippedSeconds) + " s"
            : "") +
          (r.signals.stop === undefined
            ? ""
            : " · distancia a la línea " + num(r.signals.stop) + " m")
        : "") +
      (r.change
        ? "</p><p>Circuito simulado · Fondos del Segura · " +
          (r.change.done
            ? "Cambio de carril completado"
            : r.change.error || "Objetivo pendiente") +
          (r.change.gap === undefined
            ? ""
            : "</p><p>Al cruzar la línea · " +
              num(r.change.speed ?? 0) +
              " km/h · intermitente " +
              num(r.change.lead ?? 0) +
              " s · " +
              (r.change.gap < 0
                ? "turismo aún sin pasar"
                : "separación " + num(r.change.gap) + " m")) +
          "</p><p>Tiempo centrado " +
          num(r.change.settled) +
          " s"
        : "") +
      (r.junction
        ? "</p><p>Alférez Provisional · " +
          (r.junction.done
            ? "Giro completado"
            : esc(r.junction.error || "Objetivo pendiente")) +
          "</p><p>Espera en parado " +
          num(r.junction.waiting) +
          " s" +
          (r.junction.margin === undefined
            ? ""
            : " · Margen al STOP " + num(r.junction.margin) + " m") +
          (r.junction.entrySpeed === undefined
            ? ""
            : " · Entrada a " + num(r.junction.entrySpeed) + " km/h") +
          " · Intermitente derecho " +
          (r.junction.signalled ? "utilizado" : "pendiente") +
          " · Tiempo centrado " +
          num(r.junction.aligned) +
          " s"
        : "") +
      (r.yield
        ? "</p><p>La Feria · " +
          (r.yield.done
            ? "Cesión completada"
            : esc(r.yield.error || "Objetivo pendiente")) +
          "</p><p>Espera en parado " +
          num(r.yield.waiting) +
          " s" +
          (r.yield.entrySpeed === undefined
            ? ""
            : " · Entrada a " + num(r.yield.entrySpeed) + " km/h") +
          " · Intermitente derecho " +
          (r.yield.signalled ? "utilizado" : "pendiente") +
          (r.yield.stop === undefined
            ? ""
            : " · Margen al paso " + num(r.yield.stop) + " m")
        : "") +
      (r.ring
        ? "</p><p>Glorieta · " +
          (r.ring.done
            ? "Segunda salida completada"
            : r.ring.error || "Objetivo pendiente") +
          "</p><p>Espera en parado " +
          num(r.ring.waiting) +
          " s · Carril exterior " +
          (r.ring.entered
            ? r.ring.exterior
              ? "mantenido"
              : "abandonado"
            : "pendiente") +
          " · Intermitente derecho " +
          (r.ring.signalled ? "utilizado" : "pendiente")
        : "") +
      (r.crossing
        ? "</p><p>Paso de peatones · " +
          (r.crossing.done
            ? "Objetivo completado"
            : r.crossing.missed
              ? "Línea rebasada antes de tiempo"
              : "Objetivo pendiente") +
          (r.crossing.stop !== undefined
            ? "</p><p>Margen a la línea al detenerte " +
              num(r.crossing.stop) +
              " m · Espera en parado " +
              num(r.crossing.waiting) +
              " s"
            : "")
        : "") +
      (r.hill
        ? "</p><p>Salida en pendiente · " +
          num(r.hill.grade * 100) +
          " % estimado · " +
          (r.hill.done
            ? "10 m completados"
            : num(Math.max(0, r.hill.progress)) + " de 10 m") +
          " · retroceso máximo " +
          Math.round(r.hill.rollback * 100) +
          " cm"
        : "") +
      "</p><h3>" +
      (res.fail ? "No apto estimado" : "Sin umbral de suspenso") +
      "</h3><p>" +
      res.L +
      (res.L === 1 ? " leve · " : " leves · ") +
      res.D +
      (res.D === 1 ? " deficiente · " : " deficientes · ") +
      res.E +
      (res.E === 1 ? " eliminatoria</p><p>" : " eliminatorias</p><p>") +
      clock(r.time) +
      " min · " +
      km(r.distance) +
      " · Máx. " +
      num(r.vmax) +
      " km/h</p><p>" +
      r.brakes +
      (r.brakes === 1 ? " frenada · " : " frenadas · ") +
      r.accels +
      (r.accels === 1 ? " aceleración · " : " aceleraciones · ") +
      r.shifts +
      (r.shifts === 1 ? " cambio · " : " cambios · ") +
      r.events.filter((e) => e.kind.toLowerCase().includes("stall")).length +
      " calados</p><p>" +
      (r.config.courseTraffic
        ? "Circuito simulado con tráfico"
        : esc(modes[r.config.mode])) +
      " · " +
      esc(r.config.profile) +
      " · " +
      (r.config.assist ? "Asistencia activada" : cars[r.config.car].box) +
      (r.config.hillAssist
        ? " · Ayuda en pendiente activada" +
          (r.hillHolds
            ? " · Retenciones " +
              r.hillHolds.uses +
              " · " +
              num(r.hillHolds.steps * physicsStep) +
              " s en total"
            : " · Sin intervención")
        : "") +
      " · " +
      rules.version +
      "</p><p>" +
      (r.exam || r.lesson
        ? "Evaluación educativa, sin validez oficial ni garantía de aprobado. No se comprueba la mirada. Las señales y los límites salen del mapa y pueden diferir de los de la calle."
        : "Evaluación educativa parcial. Sin validez oficial ni garantía de aprobado. No se comprueba la mirada ni se puntúan señales sin verificar. El guion indica un aviso sin penalización.") +
      "</p>" +
      r.events
        .map(
          (e, i) =>
            "<h3>" +
            clock(e.time) +
            " · " +
            e.grade +
            " " +
            rules.events[e.kind][0] +
            " " +
            esc(e.note || rules.events[e.kind][2]) +
            "</h3><p>" +
            esc(nameOf(net.way(e.edge))) +
            " · " +
            rules.events[e.kind][3] +
            '</p><div class="row">' +
            btn("locateEvent:" + i, "Mapa", "secondary") +
            btn("inside:" + i, "Cabina", "secondary") +
            btn("replay:" + i, "Exterior", "secondary") +
            btn("retry:" + i, "Practicar", "secondary") +
            "</div>",
        )
        .join("") +
      recommend([r]) +
      '<div class="row">' +
      btn("json", "JSON", "secondary") +
      btn("pdf", "Imprimir / PDF", "secondary") +
      "</div>" +
      btn("track", "Ver itinerario", "secondary") +
      btn("repeat", "Repetir sesión"),
  );
}
async function runFitting(demo: boolean, car = s.car) {
  if (busy) return;
  busy = true;
  dlg.close();
  $<HTMLButtonElement>("go").disabled = true;
  try {
    const { fit } = await import("./drive.ts");
    await net.loadSurface();
    const r = await fit(net, structuredClone({ ...s, car }), demo);
    if (!r) return await setLesson(1);
    Object.assign(s, adjustment(r.config));
    report = r;
    try {
      save();
    } catch {
      toast("Los ajustes solo se aplicarán durante esta sesión");
    }
    try {
      await history(r);
    } catch {
      toast("No se pudo guardar el historial");
    }
    summary(r);
  } catch (e) {
    console.error(e);
    toast("No se pudo preparar la cabina. " + String(e));
  } finally {
    busy = false;
    $<HTMLButtonElement>("go").disabled = false;
  }
}
async function start(event = -1, type = "") {
  if (busy) return;
  const bay = type === "parkDemo" ? hoyaBay(net) : undefined;
  if (type === "parkDemo" && !bay) return;
  const cross = type === "crossDemo" ? crossingSite(net) : undefined;
  if (type === "crossDemo" && !cross) return;
  const bendsDemo = type === "bendDemo" || type === "bendReturn";
  const bends = bendsDemo
    ? bendsSite(net, type === "bendReturn" ? -1 : 1)
    : undefined;
  if (bendsDemo && !bends) return;
  const motor = type === "motorDemo" ? motorwaySite(net) : undefined;
  if (type === "motorDemo" && !motor) return;
  const tunnel = type === "tunnelDemo" ? tunnelSite(net) : undefined;
  if (type === "tunnelDemo" && !tunnel) return;
  const controls = type === "controlsDemo";
  const inspection = controls ? controlsSite(net) : undefined;
  const merge = type === "mergeDemo" ? mergeSite(net) : undefined;
  if ((controls && !inspection) || (type === "mergeDemo" && !merge)) return;
  const station = type === "bayDemo" || type === "prepDemo";
  const back = station ? reverseSite(net) : undefined;
  if (station && !back) return;
  const startup = type === "startDemo" ? clutchSite(net) : undefined;
  if (type === "startDemo" && !startup) return;
  const gears = type === "gearDemo" ? gearSite(net) : undefined;
  if (type === "gearDemo" && !gears) return;
  const bite = type === "clutchDemo" ? clutchSite(net) : undefined;
  if (type === "clutchDemo" && !bite) return;
  const steering = type === "windDemo" ? windSite(net) : undefined;
  if (type === "windDemo" && !steering) return;
  const night = type === "nightDemo";
  const rehearsal = type === "rehearsalDemo";
  const signals = rehearsal
    ? rehearsalSite(net)
    : type === "signalDemo" || night
      ? signalSite(net, night)
      : undefined;
  if ((type === "signalDemo" || night || rehearsal) && !signals) return;
  const freeCourse = type === "changeTraffic" ? changeSite(net) : undefined;
  const pass = type === "overtakeDemo";
  const shift = type === "changeDemo" || pass ? changeSite(net) : undefined;
  if ((type === "changeDemo" || pass) && !shift) return;
  const ring =
    type === "junctionDemo"
      ? junctionSite(net)
      : type === "yieldDemo"
        ? feriaSite(net)
        : type === "ringDemo"
          ? ringSite(net)
          : undefined;
  if (
    (type === "junctionDemo" || type === "ringDemo" || type === "yieldDemo") &&
    !ring
  )
    return;
  const braking = type === "brakingDemo" ? brakingSite(net) : undefined;
  if (type === "brakingDemo" && !braking) return;
  const arena = type === "rainDemo" ? arenaSite(net) : undefined;
  if (type === "rainDemo" && !arena) return;
  const transit = type === "busDemo" ? busSite(net) : undefined;
  if (type === "busDemo" && !transit) return;
  const demo =
    controls ||
    !!merge ||
    !!bends ||
    !!motor ||
    !!tunnel ||
    !!back ||
    !!startup ||
    !!gears ||
    !!bite ||
    !!steering ||
    !!arena ||
    !!transit ||
    !!braking ||
    !!signals ||
    !!shift ||
    !!ring ||
    !!bay ||
    !!cross ||
    type === "hillDemo";
  if (!demo && !freeCourse && event < 0 && s.mode === 1 && !map.route.length)
    return choose(true);
  if (!demo && !freeCourse && event < 0 && s.mode === 3 && !map.route.length)
    return menu("exam");
  // The route of the lesson is not kept between visits.
  if (!type && event < 0 && s.mode === 5 && s.zone && !map.route.length) {
    const z = zones.find((x) => x.id === s.zone),
      way = z && zoneRoute(net, z);
    if (way) {
      map.start = { edge: way.edge, t: way.t };
      map.route = way.route;
    }
  }
  busy = true;
  $<HTMLButtonElement>("go").disabled = true;
  $("go").firstChild!.textContent = "Preparando entorno…";
  try {
    const { drive } = await import("./drive.ts");
    await net.loadSurface();
    const review = event >= 0;
    const result = await drive(
      net,
      structuredClone(
        demo
          ? {
              ...s,
              mode: 2,
              lesson: controls
                ? 0
                : merge
                  ? 8
                  : bends
                    ? 18
                    : motor
                      ? 19
                      : tunnel
                        ? 20
                        : back
                          ? type === "prepDemo"
                            ? 2
                            : 16
                          : startup
                            ? 3
                            : gears
                              ? 6
                              : bite
                                ? 4
                                : steering
                                  ? 5
                                  : signals
                                    ? night
                                      ? 22
                                      : rehearsal
                                        ? 24
                                        : 11
                                    : shift
                                      ? pass
                                        ? 21
                                        : 14
                                      : arena
                                        ? 23
                                        : transit
                                          ? 9
                                          : braking
                                            ? 7
                                            : ring
                                              ? type === "junctionDemo"
                                                ? 10
                                                : type === "yieldDemo"
                                                  ? 12
                                                  : 13
                                              : cross
                                                ? 9
                                                : bay
                                                  ? 15
                                                  : 17,
              car: bay
                ? s.car
                : controls ||
                    merge ||
                    bends ||
                    motor ||
                    tunnel ||
                    back ||
                    steering ||
                    arena ||
                    transit ||
                    braking ||
                    cross ||
                    ring ||
                    shift ||
                    signals
                  ? 0
                  : 1,
              assist: false,
              density: 0,
              hour: night || controls ? 22 : bay ? s.hour : rehearsal ? 16 : 13,
              minute: bay ? s.minute : 0,
              solarRate: controls ? 0 : bay ? s.solarRate : 1,
              wind: steering ? 3 : 0,
              weather: controls ? 3 : bay ? s.weather : arena ? 2 : 0,
              fogRange: controls ? 75 : s.fogRange,
              water: bay ? s.water : 0,
            }
          : review
            ? report.config
            : freeCourse
              ? {
                  ...s,
                  mode: 2,
                  lesson: 14,
                  density: Math.max(s.density, 1),
                  courseTraffic: true,
                }
              : s,
      ),
      inspection ??
        merge ??
        bends ??
        motor ??
        tunnel ??
        back ??
        startup ??
        gears ??
        bite ??
        steering ??
        arena ??
        (transit ? { edge: transit.edge, t: transit.t } : undefined) ??
        (braking ? { edge: braking.edge, t: braking.t } : undefined) ??
        signals ??
        freeCourse ??
        shift ??
        ring ??
        cross ??
        (bay
          ? { edge: bay.edge, t: bay.t }
          : review
            ? report.start
            : map.start),
      demo || freeCourse ? [] : review ? report.route : map.route,
      review ? report.events[event] : undefined,
      type,
    );
    if (result) {
      report = result;
      const last = net.nearest(
        report.track.at(-1) ?? net.point(map.start.edge),
        80,
        true,
      );
      if (last.edge) {
        s.last = last;
        save();
      }
      try {
        await history(report);
      } catch {
        toast("No se pudo guardar el historial");
      }
      person();
      summary(report);
    } else if (review) summary(report);
  } catch (e) {
    console.error(e);
    toast("Error al iniciar. " + String(e));
  } finally {
    busy = false;
    $("sim").hidden = true;
    $<HTMLButtonElement>("go").disabled = false;
    $("go").firstChild!.textContent = goText();
  }
}
$("go").onclick = () => start();
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>("[data-go]");
  if (a) menu(a.dataset.go!);
  if (!(e.target as HTMLElement).closest(".search"))
    $("matches").innerHTML = "";
});
dlg.onclick = (e) => {
  if (
    e.target === dlg &&
    !(
      dlg.getBoundingClientRect().left < e.clientX &&
      e.clientX < dlg.getBoundingClientRect().right &&
      e.clientY > dlg.getBoundingClientRect().top &&
      e.clientY < dlg.getBoundingClientRect().bottom
    )
  )
    dlg.close();
};
function showSun() {
  const sun = departure();
  $("sunInfo").textContent =
    sun.date.split("-").reverse().join("/") +
    " · " +
    hour() +
    " · Altura solar " +
    num(sun.altitude) +
    "°" +
    (sun.dipped ? " · Luces de cruce" : "") +
    (sun.hour !== s.hour ? " · Hora ajustada por el cambio de horario" : "");
}
dlg.oninput = (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type !== "range" || !el.dataset.key) return;
  setFlow(s, el.dataset.key, +el.value);
  showFlow(dlg, s);
  update();
};
dlg.onchange = (e) => {
  const el = e.target as HTMLInputElement,
    k = el.dataset.key;
  if (el.id === "solarDate") {
    s.solarDate = validDate(el.value) ? el.value : "";
    el.value = s.solarDate;
    update();
    showSun();
  }
  if (k && el.type !== "range") {
    const n =
      el.type === "number"
        ? Math.max(+el.min, Math.min(+el.max, +el.value))
        : Number(el.value);
    Object.assign(s, { [k]: el.type === "checkbox" ? el.checked : n });
    if (el.type === "number") el.value = String(n);
    if (k === "hour" || k === "minute") showSun();
    if (k === "loadout") loadPreview();
    update();
  }
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
$("next").onclick = () => {
  s.car = (s.car + 1) % cars.length;
  update();
};
$("prev").onclick = () => {
  s.car = (s.car + cars.length - 1) % cars.length;
  update();
};
$("home").onclick = () => menu("drive");
$("route").onclick = () =>
  menu(
    ["drive", "destination", "academy", "exam", "instructor", "academy"][
      s.mode
    ],
  );
$("star").onclick = () => {
  const j = s.favorites.findIndex((f) => f.edge === map.start.edge);
  if (j < 0) s.favorites.push({ ...map.start });
  else s.favorites.splice(j, 1);
  update();
  toast(j < 0 ? "Salida guardada" : "Salida eliminada de favoritos");
};
$("center").onclick = () =>
  map.focus(net.point(map.start.edge, map.start.t), 1.1);
$("fit").onclick = () => map.fit();
$("plus").onclick = () => map.zoom(1.7);
$("minus").onclick = () => map.zoom(1 / 1.7);
$("restore").onclick = () => {
  choosingGoal = false;
  $("panel").hidden = false;
  $("restore").hidden = true;
  query.placeholder = "Buscar calle o lugar";
};
query.oninput = () => {
  if (!map) return;
  const result = map.search(query.value),
    m = $("matches");
  m.className = "list";
  m.innerHTML = query.value
    ? result.map((r, i) => item("pick:" + i, r.name, r.sub)).join("") ||
      "<p>Sin coincidencias</p>"
    : "";
  m.querySelectorAll("button").forEach(
    (el, i) => (el.onclick = () => select(result[i].edge, result[i].t)),
  );
};
window.addEventListener("keydown", (e) => {
  if (!dlg.open && !busy) {
    if (e.key === "/" && document.activeElement !== query) {
      e.preventDefault();
      query.focus();
    }
    if (e.key === "Enter" && document.activeElement === query)
      $("matches").querySelector("button")?.click();
    if (e.key === "Escape") {
      $("matches").innerHTML = "";
      query.blur();
    }
  }
});
update();
import("./car.ts")
  .then((mod) => {
    preview = mod.preview($("vehicle"));
    update();
  })
  .catch(() => toast("La vista 3D requiere WebGL 2"));
load()
  .then((n) => {
    net = n;
    map = new Island($("island"), net);
    map.onSelect = (e, t) => select(e, t, false);
    $("zones").innerHTML = zones
      .map(
        (z, i) =>
          '<button data-go="zone:' + i + '">' + esc(z.name) + "</button>",
      )
      .join("");
    map.marks = [...$("zones").children].map((el, i) => ({
      el: el as HTMLElement,
      x: zones[i].at[0],
      z: zones[i].at[1],
    }));
    $<HTMLButtonElement>("go").disabled = false;
    person();
    update();
    // The canvas does not ask for a font until it needs it.
    Promise.all(
      [500, 600, 700].map((w) =>
        document.fonts.load(w + ' 16px "Barlow Condensed"'),
      ),
    ).finally(() => map.draw());
  })
  .catch((e) => {
    console.error(e);
    $("street").textContent = "Mapa no disponible";
    const retry = $<HTMLButtonElement>("go");
    retry.disabled = false;
    retry.textContent = "Reintentar descarga";
    retry.onclick = () => location.reload();
    toast("Comprueba la descarga del mapa");
  });
