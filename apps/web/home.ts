import { points, result, rules, type EventKind } from "../../core/exam.ts";
import { rulebook, topics, edition } from "../../core/rulebook.ts";
import type { CueKind } from "../../core/ahead.ts";
import { zones, type Zone } from "../../core/zones.ts";
import { clock, esc, type Report, type Settings } from "./state.ts";

export const levels = [
  "Empiezo de cero",
  "Me estoy sacando el carnet",
  "Ya tengo el carnet",
];
const steps: Zone["level"][] = [
  "Primeros pasos",
  "Ciudad",
  "Carretera",
  "Autovía",
  "Montaña",
];
const whole = (n: number) => Math.round(n).toLocaleString("es-ES");
const button = (go: string, text: string, cls = "primary") =>
  '<button class="' + cls + '" data-go="' + go + '">' + esc(text) + "</button>";
const plural = (n: number, one: string, many: string) =>
  n + " " + (n === 1 ? one : many);

// How well a zone is known: 0 not visited, 1 to review, 2 good, 3 mastered.
export function mastery(all: Report[], id: string) {
  const best = all
    .filter((r) => r.lesson?.zone === id && r.distance > 600)
    .map((r) => points(r.events));
  if (!best.length) return 0;
  const least = Math.min(...best);
  return least >= rules.points.fail ? 1 : least > 2 ? 2 : 3;
}
const states = ["Por conocer", "Para repasar", "Bien", "Dominada"];
// The mistake that comes back most in the last sessions.
export function weakness(all: Report[]) {
  const times = new Map<EventKind, number>();
  for (const e of all.slice(0, 6).flatMap((r) => r.events))
    if (e.grade !== "–") times.set(e.kind, (times.get(e.kind) ?? 0) + 1);
  const [kind, n] = [...times].sort((a, b) => b[1] - a[1])[0] ?? [];
  return kind && n! > 1 ? { kind, n: n! } : undefined;
}
// What to do next, from the level of the person and what has been driven.
export function suggestion(level: number, all: Report[]) {
  const done = zones.filter((z) => mastery(all, z.id) === 3).length,
    passed = all.some((r) => r.exam?.over && !result(r.events).fail);
  if (done >= (level === 0 ? 4 : 2) && !passed)
    return {
      go: "exam",
      title: "Haz un examen de prueba",
      text:
        "Ya dominas " +
        plural(done, "zona", "zonas") +
        ". Comprueba cómo irías con un examinador al lado.",
      action: "Preparar el examen",
    };
  const from = level === 0 ? 0 : level,
    order = [...steps.slice(from), ...steps.slice(0, from)],
    next = order
      .flatMap((l) => zones.filter((z) => z.level === l))
      .find((z) => mastery(all, z.id) < 3);
  if (!next)
    return {
      go: "random",
      title: "Un examen distinto",
      text: "Has dominado las " + zones.length + " zonas de la isla.",
      action: "Sortear recorrido",
    };
  return {
    go: "zone:" + zones.indexOf(next),
    title: next.name,
    text: next.intro,
    action: mastery(all, next.id) ? "Repasar la zona" : "Ver la zona",
  };
}
function hello(now = new Date()) {
  const h = now.getHours();
  return h < 6 || h > 20
    ? "Buenas noches"
    : h < 14
      ? "Buenos días"
      : "Buenas tardes";
}
// The first visit asks who drives. It never blocks the rest of the screen.
export function welcome(s: Settings) {
  return (
    "<h2>¿Quién conduce?</h2><p>Adapto el tráfico, las explicaciones y lo que te propongo. Se guarda solo en este equipo.</p>" +
    '<label>Tu nombre<input id="who" maxlength="42" autocomplete="off" value="' +
    (s.profile === "Conductor" ? "" : esc(s.profile)) +
    '"></label><div class="levels">' +
    levels
      .map(
        (l, i) =>
          '<button class="secondary" data-go="level:' +
          i +
          '">' +
          l +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
export function dashboard(s: Settings, all: Report[]) {
  const level = s.about[s.profile] ?? 1,
    known = zones.filter((z) => mastery(all, z.id) === 3).length,
    next = suggestion(level, all),
    weak = weakness(all),
    exam = all.find((r) => r.exam?.over);
  return (
    "<h2>" +
    hello() +
    (s.profile === "Conductor" ? "" : ", " + esc(s.profile)) +
    "</h2>" +
    (all.length
      ? '<dl class="numbers"><div><dt>Recorridos</dt><dd>' +
        whole(all.reduce((n, r) => n + r.distance, 0) / 1000) +
        " km</dd></div><div><dt>Zonas</dt><dd>" +
        known +
        " de " +
        zones.length +
        "</dd></div><div><dt>Último examen</dt><dd>" +
        (exam ? (result(exam.events).fail ? "No apto" : "Apto") : "Sin hacer") +
        "</dd></div></dl>"
      : "") +
    '<div class="next"><small>' +
    (all.length ? "Tu siguiente paso" : "Para empezar") +
    "</small><b>" +
    esc(next.title) +
    "</b><p>" +
    esc(next.text) +
    "</p>" +
    button(next.go, next.action, "secondary") +
    "</div>" +
    (weak
      ? '<p class="weak"><b>Se te repite:</b> ' +
        esc(rules.events[weak.kind][2]) +
        " (" +
        weak.n +
        " veces). " +
        esc(rules.events[weak.kind][3]) +
        "</p>"
      : "")
  );
}
// The same in one line, for the screens where the card does not fit.
export function brief(s: Settings, all: Report[]) {
  const level = s.about[s.profile];
  if (level === undefined)
    return {
      go: "who",
      title: "¿Quién conduce?",
      text: "Elige tu nivel y adapto la salida",
    };
  const next = suggestion(level, all);
  return {
    go: next.go,
    title: hello() + (s.profile === "Conductor" ? "" : ", " + s.profile),
    text: "Siguiente: " + next.title,
  };
}
export function learnPage(all: Report[], detail: string, lessons: string) {
  const cases = Object.keys(rulebook) as CueKind[];
  return (
    "<p>El profesor va a tu lado. Avisa antes de cada cruce, explica la norma y te corrige en el momento.</p>" +
    detail +
    '<h3>Elige una zona</h3><div class="zones">' +
    steps
      .flatMap((l) => zones.filter((z) => z.level === l))
      .map((z) => {
        const m = mastery(all, z.id);
        return (
          '<button data-go="zone:' +
          zones.indexOf(z) +
          '" data-level="' +
          steps.indexOf(z.level) +
          '"><small>' +
          z.level +
          "</small><b>" +
          esc(z.name) +
          "</b><span>" +
          esc(z.intro) +
          '</span><em data-state="' +
          m +
          '">' +
          states[m] +
          "</em></button>"
        );
      })
      .join("") +
    "</div>" +
    button("learnHere", "Aprender desde mi punto de partida", "secondary") +
    "<h3>Ejercicios concretos</h3><p>25 temas de práctica con su propio objetivo.</p>" +
    lessons +
    "<h3>Las normas</h3><p>" +
    esc(edition) +
    "</p>" +
    cases
      .map((k) => {
        const r = rulebook[k];
        return (
          "<details><summary>" +
          esc(r.title) +
          "</summary><p>" +
          esc(r.why) +
          "</p><ul>" +
          r.steps.map((x) => "<li>" + esc(x) + "</li>").join("") +
          "</ul><small>" +
          esc(r.norm) +
          "</small></details>"
        );
      })
      .join("") +
    topics
      .map(
        (t) =>
          "<details><summary>" +
          esc(t.title) +
          "</summary><p>" +
          esc(t.text) +
          "</p><small>" +
          esc(t.norm) +
          "</small></details>",
      )
      .join("")
  );
}
export function zonePage(z: Zone, all: Report[], metres: string) {
  const i = zones.indexOf(z),
    m = mastery(all, z.id);
  return (
    "<p>" +
    esc(z.intro) +
    "</p><p>" +
    z.level +
    " · Recorrido de " +
    metres +
    " · " +
    states[m] +
    "</p><h3>Qué tener en cuenta aquí</h3><ul>" +
    z.cases.map((c) => "<li>" + esc(c) + "</li>").join("") +
    "</ul>" +
    button("zoneGo:" + i, "Preparar la clase") +
    button("zoneExam:" + i, "Hacer un examen desde aquí", "secondary") +
    button("academy", "Ver todas las zonas", "secondary")
  );
}
export function examPage(options: string, minutes: string) {
  return (
    "<p>Permiso B. El examinador va detrás y te habla durante toda la prueba:</p>" +
    '<ol class="phases"><li><b>Comprobaciones previas.</b> Te pide encender un mando o te pregunta por el mantenimiento.</li>' +
    "<li><b>Conducción autónoma.</b> Te da un destino y decides tú el camino.</li>" +
    "<li><b>Conducción dirigida.</b> Te indica cada giro con antelación.</li>" +
    "<li><b>Parada final.</b> Aparcas donde te diga y dejas el coche seguro.</li></ol>" +
    minutes +
    options +
    "<h3>Cómo se puntúa</h3><table><tr><th>Falta</th><th>Resta</th><th>Suspendes con</th></tr>" +
    "<tr><td>Leve</td><td>" +
    rules.points.L +
    "</td><td>10</td></tr><tr><td>Deficiente</td><td>" +
    rules.points.D +
    "</td><td>2, o 1 y 5 leves</td></tr><tr><td>Eliminatoria</td><td>" +
    rules.points.E +
    "</td><td>1</td></tr></table>" +
    "<p>Partes de 10 puntos. Es la misma regla que usa la DGT, escrita como una cuenta. El recorrido se sortea y no es un itinerario oficial de examen.</p>" +
    button("generate", "Preparar recorrido") +
    button("random", "Sortear otro", "secondary")
  );
}
// The final mark, with the faults grouped as in the sheet of the DGT.
export function examSheet(r: Report) {
  const marks = result(r.events),
    lost = points(r.events),
    left = Math.max(0, rules.points.fail - lost),
    groups = new Map<EventKind, number[]>();
  for (const e of r.events)
    if (e.grade !== "–")
      groups.set(e.kind, [...(groups.get(e.kind) ?? []), e.time]);
  const verdict = marks.fail
    ? "NO APTO"
    : r.exam!.over
      ? "APTO"
      : "SIN TERMINAR";
  return (
    '<section class="sheet ' +
    (marks.fail ? "fail" : r.exam!.over ? "pass" : "open") +
    '"><div class="verdict"><b>' +
    verdict +
    "</b><span>" +
    (r.exam!.over || marks.fail
      ? left + " de " + rules.points.fail + " puntos"
      : "") +
    "</span></div>" +
    '<dl class="numbers"><div><dt>Leves</dt><dd>' +
    marks.L +
    "</dd></div><div><dt>Deficientes</dt><dd>" +
    marks.D +
    "</dd></div><div><dt>Eliminatorias</dt><dd>" +
    marks.E +
    "</dd></div></dl>" +
    (groups.size
      ? "<table><tr><th>Epígrafe</th><th>Falta</th><th>Minuto</th><th>Resta</th></tr>" +
        [...groups]
          .sort(
            ([a], [b]) =>
              rules.points[rules.events[b][1] as "L"] -
              rules.points[rules.events[a][1] as "L"],
          )
          .map(
            ([k, times]) =>
              "<tr><td>" +
              rules.events[k][0] +
              "</td><td>" +
              esc(rules.events[k][2]) +
              "</td><td>" +
              times.map(clock).join(", ") +
              "</td><td>" +
              times.length * rules.points[rules.events[k][1] as "L"] +
              "</td></tr>",
          )
          .join("") +
        "</table>"
      : "<p>Sin faltas anotadas.</p>") +
    (r.exam!.missed
      ? "<p>Te saltaste " +
        plural(r.exam!.missed, "indicación", "indicaciones") +
        ". Equivocarse de calle no resta si lo haces con seguridad.</p>"
      : "") +
    (r.exam!.over
      ? ""
      : "<p>Saliste antes de la parada final, así que no hay nota.</p>") +
    "</section>"
  );
}
export function lessonSheet(r: Report) {
  const z = zones.find((x) => x.id === r.lesson!.zone),
    lost = points(r.events);
  return (
    '<section class="sheet ' +
    (lost > 2 ? "open" : "pass") +
    '"><div class="verdict"><b>' +
    esc(z?.name ?? "Clase libre") +
    "</b><span>" +
    (lost ? plural(lost, "punto", "puntos") + " en faltas" : "Sin faltas") +
    "</span></div>" +
    (r.lesson!.met.length
      ? "<p>Has practicado: " +
        r
          .lesson!.met.map(
            ([k, n]) =>
              esc(rulebook[k as CueKind].title.toLowerCase()) + " (" + n + ")",
          )
          .join(", ") +
        ".</p>"
      : "") +
    (z
      ? button("zone:" + zones.indexOf(z), "Volver a la zona", "secondary")
      : "") +
    "</section>"
  );
}
