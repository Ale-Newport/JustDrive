import { roadQA } from "./road-qa.mjs";
import { changeSite } from "../core/fondos.ts";
import { OvertakeLesson, overtakeSuccess } from "../core/overtake.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { pedals } from "../core/road-driver.ts";
import { net as street } from "./load-network.mjs";

function controls() {
  const net = street.withPassingCourse(),
    { edge, t } = changeSite(net);
  const lesson = new OvertakeLesson(net, edge);
  const c = vehicle(0, net.point(edge, t, true)),
    u = pedals();
  const samples = [];
  let signal = 0;
  for (let j = 1; j <= 120 * 46; j++) {
    const { turn, end } = lesson.drive(c, u, j * step);
    if (end) break;
    lesson.move(c);
    // Pulse the corresponding D-pad direction once to cancel as well.
    const button = turn === signal ? 0 : turn || signal;
    signal = turn;
    samples.push([
      u.gas,
      u.brake,
      u.steer,
      Number(button === -1),
      Number(button === 1),
    ]);
    advance(c, u, net.contactPlane(c, edge, cars[0]));
    lesson.check(c, turn);
  }
  if (!lesson.attempt.done)
    throw Error(lesson.attempt.error || "Recorrido sin completar");
  return samples;
}
await roadQA({
  id: "overtake",
  index: 21,
  success: overtakeSuccess,
  controls,
  tours: [
    [
      "overtakeDemo",
      [
        ["Acelera hasta", "start"],
        ["Mantén la señal izquierda", "departure"],
        ["En paralelo", "beside"],
        ["Espejo derecho", "mirror"],
        ["Mantén la señal derecha", "return"],
        ["Estabiliza", "settle"],
      ],
    ],
  ],
  practice: "overtakePractice",
  moving: /Acelera hasta|Espejo izquierdo|Reduce antes/,
  outcome:
    /Adelantamiento completado|Evita|Reduce antes|Repite|Recorre|Faltó|Te acercaste|Espera a|Contacto durante|Inicia el|Mantén el coche dentro|Mantén el intermitente|Deja más/,
  summary: [
    "Circuito simulado · " + overtakeSuccess,
    "Salida · ",
    "Regreso · ",
    "Separación mínima",
    "Señal izquierda",
    "Señal derecha",
    "Centrado",
  ],
});
