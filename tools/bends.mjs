import { roadQA } from "./road-qa.mjs";
import { bendsSite, BendLesson, bendsSuccess } from "../core/bend-lesson.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { pedals } from "../core/road-driver.ts";
import { net } from "./load-network.mjs";

function controls() {
  const lesson = new BendLesson(net, -1);
  const { t, edge: start } = bendsSite(net, -1);
  const c = vehicle(0, net.point(start, t, true)),
    u = pedals();
  let edge = start;
  const samples = [];
  for (let j = 1; j <= 120 * 56; j++) {
    if (lesson.drive(c, u, j * step)) break;
    if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
    lesson.move(c);
    samples.push([u.gas, u.brake, u.steer]);
    advance(c, u, net.contactPlane(c, edge, cars[0]));
    lesson.check(c);
  }
  if (!lesson.attempt.done)
    throw Error(lesson.attempt.error || "Recorrido sin completar");
  return samples;
}
const cues = [
  ["Máx. 30", "start"],
  ["Izquierda · Máx. 25", "first"],
  ["Turismo de frente", "meeting"],
  ["Derecha · Máx. 25", "second"],
  ["Salida", "finish"],
];
await roadQA({
  id: "bends",
  index: 18,
  success: bendsSuccess,
  controls,
  tours: process.env.BOTH_TOURS
    ? [
        ["bendDemo", cues],
        ["bendReturn", cues],
      ]
    : [["bendDemo", cues]],
  practice: "bendNorth",
  moving:
    /Máx. 30|Izquierda · Máx. 25|Turismo de frente|Derecha · Máx. 25|Salida · Máx. 30|Reduce antes/,
  outcome:
    /Dos curvas completadas|Evita|Mantén|Reduce antes|Repite|Recorre|Entra a/,
  summary: [
    "Sentido norte · " + bendsSuccess,
    "Curva 1 a",
    "Curva 2 a",
    "Separación mínima del turismo",
    "Margen mínimo",
  ],
});
