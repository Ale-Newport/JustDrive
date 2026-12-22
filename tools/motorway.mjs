import assert from "node:assert/strict";
import { roadQA } from "./road-qa.mjs";
import { success, MotorwayLesson, motorwaySite } from "../core/motorway.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { net } from "./load-network.mjs";

// Exercise the stock input path in the second run. Only the three analogue
// control values are sent to the browser. No car poses or test hooks.
function controls() {
  const lesson = new MotorwayLesson(net);
  const { t, edge: start } = motorwaySite(net);
  const c = vehicle(0, net.point(start, t, true));
  const u = { gas: 0, brake: 0, steer: 0, hand: false, clutch: 0 };
  const samples = [];
  let edge = start;
  for (let j = 1; j <= 120 * 34; j++) {
    if (lesson.drive(c, u, j * step)) break;
    if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
    lesson.move();
    samples.push([u.gas, u.brake, u.steer]);
    advance(c, u, net.contactPlane(c, edge, cars[0]));
    lesson.check(c);
  }
  assert.ok(lesson.attempt.done, lesson.attempt.error);
  return samples;
}
await roadQA({
  id: "motorway",
  index: 19,
  success,
  controls,
  tours: [
    [
      "motorDemo",
      [
        ["Ramal", "start"],
        ["Turismo a la izquierda", "demo"],
        ["Sigue la curva", "bend"],
      ],
    ],
  ],
  practice: "motorPractice",
  moving:
    /Ramal · Máx|50–80 km\/h|Turismo a la izquierda|Continúa por la derecha|Sigue la curva|Reduce antes|Respeta|Mantén la carrocería|Enlace completado/,
  outcome:
    /Enlace completado|Respeta|Mantén la carrocería|Reduce antes|Repite sin|Deja dos/,
  summary: ["Ramal sur · " + success, "Fin del cebreado", "Intervalo mínimo"],
});
