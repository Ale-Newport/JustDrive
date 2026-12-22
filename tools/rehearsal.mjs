import { roadQA } from "./road-qa.mjs";
import {
  Rehearsal,
  rehearsalSite,
  rehearsalSuccess,
} from "../core/rehearsal.ts";
import { advance, vehicle, cars } from "../core/vehicle.ts";
import { pedals } from "../core/road-driver.ts";
import { net } from "./load-network.mjs";

function controls() {
  const site = rehearsalSite(net),
    lesson = new Rehearsal(net, site);
  let edge = site.edge;
  const c = vehicle(0, net.point(edge, site.t, true)),
    u = pedals();
  const samples = [];
  for (let j = 1; j <= 120 * 110; j++) {
    if (lesson.drive(c, u)) break;
    lesson.move(c);
    if (j % 12 === 1) edge = net.nearest(c, 35, false, edge).edge;
    samples.push([u.gas, u.brake, u.steer, 0, 0, u.hand]);
    advance(c, u, net.contactPlane(c, edge, cars[0]));
    lesson.check(c);
  }
  console.log(lesson.attempt);
  if (!lesson.attempt.done)
    throw Error(lesson.attempt.error || "Recorrido sin completar");
  return samples;
}
await roadQA({
  id: "rehearsal",
  index: 24,
  success: rehearsalSuccess,
  controls,
  seated: true,
  timeout: 280000,
  tours: [
    [
      "rehearsalDemo",
      [
        ["Arranca", "start-cabin"],
        ["Rojo", "red"],
        ["Espera al peatón", "first"],
        ["1/2 · Verde", "green"],
        ["Despeja el paso", "clear"],
        ["Sigue recto junto al parque", "park"],
        ["2/2 · Observa", "approach"],
        ["2/2 · Mantén el freno", "walker"],
        ["Paso despejado", "second"],
      ],
    ],
  ],
  practice: "rehearsalPractice",
  moving: /Arranca|Ámbar|Rojo/,
  outcome: /Recorrido completado|Repite la práctica/,
  summary: [
    "Práctica abreviada · Sin calificación oficial",
    "Recorrido completado",
    "s desde la salida",
    "s de espera",
    "Semáforo · ",
    "Paso del parque · ",
    "m hasta la línea",
    "Retroceso máximo",
  ],
});
