import type { MergeLesson } from "../../core/merge.ts";
import { northCentre, rowCentre } from "../../core/home.ts";
import { slot, forecourt, padCars } from "../../core/forecourt.ts";
import { bayGaps, type BayAttempt } from "../../core/reverse-bay.ts";
import { bodyCenter, trafficModel } from "../../core/contact.ts";
import { type Pose } from "../../core/network.ts";
import {
  type Bay,
  parkingPosition,
  bumperAt,
  type ParkingAttempt,
  local,
  offset,
} from "../../core/parking.ts";
import { type Vehicle, cars } from "../../core/vehicle.ts";

export function parkingPrompt(
  attempt: ParkingAttempt,
  c: Vehicle,
  hold: boolean,
) {
  if (attempt.done) return "Estacionamiento completado";
  if (attempt.touching) return "Contacto · Frena y comprueba el espacio";
  if (!c.on && !attempt.inside) return "Arranca el motor";
  if (!attempt.reverse && c.gear !== -1)
    return "Señaliza, observa y selecciona R";
  if (hold) return "Pulsa y suelta el freno de mano";
  if (attempt.inside) {
    if (attempt.reverse < 1) return "Practica al menos 1 m de marcha atrás";
    if (Math.abs(c.v) > 0.03) return "Frena suavemente";
    return attempt.held > 0 ? "Mantén el freno" : "Acciona el freno de mano";
  }
  if (Math.abs(c.v) > 1.6) return "Reduce la velocidad";
  if (attempt.along < -1.5 || attempt.behind < 0.26)
    return "Vigila el coche de atrás · Corrige hacia delante";
  if (attempt.curb < 0.06) return "Frena · Revisa el bordillo";
  if (c.gear !== -1) return "Ajusta la posición dentro del hueco";
  if (attempt.along > 7 || attempt.yaw > 0.18)
    return "Revisa la posición y los espejos";
  const spec = cars[c.index];
  const rear = attempt.right - (spec.base / 2) * Math.sin(attempt.yaw);
  const arc = (spec.base / Math.tan(spec.steer)) * (1 - Math.cos(attempt.yaw));
  if (
    attempt.yaw < -0.07 &&
    rear + arc + c.v * 0.67 * Math.sin(attempt.yaw) > -0.33
  )
    return "Gira a la izquierda · Vigila el bordillo";
  if (attempt.right < -0.5 && attempt.along > 1)
    return "Gira a la derecha · Vigila el frontal";
  return "Endereza y ajusta la distancia";
}

// Plan view in a frame fixed to the bay. The two tracks follow the outer
// rear corners at constant steering angle, not a pre-recorded target path.
export function parkingPlan(
  ctx: CanvasRenderingContext2D,
  bay: Bay,
  c: Vehicle,
  actors: (Pose & { slot?: number })[],
  a: ParkingAttempt,
) {
  const scale = 19.5,
    green = "#60ebba";
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 208, 186);
  ctx.fillStyle = "#182435";
  ctx.fillRect(-11, -10, 20, 20);
  ctx.fillStyle = "#485463";
  ctx.fillRect(bay.width / 2, -10, 9, 20);
  ctx.fillStyle = "#a4b0ba";
  ctx.fillRect(bay.width / 2, -10, 0.12, 20);
  ctx.fillStyle = "#ffffff66";
  for (let i = -9; i < 11; i += 3)
    ctx.fillRect(-bay.width / 2 - 3.12, i, 0.09, 1.3);
  ctx.fillStyle = a.inside ? "#60ebba55" : "#60ebba20";
  ctx.fillRect(-bay.width / 2, -bay.length / 2, bay.width, bay.length);
  ctx.strokeStyle = green;
  ctx.lineWidth = 0.11;
  ctx.setLineDash([0.38, 0.24]);
  ctx.strokeRect(-bay.width / 2, -bay.length / 2, bay.width, bay.length);
  ctx.setLineDash([]);
  drawPlan(ctx, c, bay.center, bay.parked, actors, a);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#efeff3";
  ctx.font = "600 22px system-ui";
  ctx.fillText(a.done ? "Completo" : "En línea", 14, 32);
  ctx.font = "500 20px system-ui";
  ctx.fillStyle = a.curb <= 0 ? "#ff8166" : "#ced9e4";
  ctx.fillText("Bordillo", 14, 298);
  ctx.fillText(Math.round(100 * a.curb) + " cm", 14, 326);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(((Math.abs(a.yaw) * 180) / Math.PI).toFixed(1) + "°", 14, 60);
  ctx.restore();
}

function drawPlan(
  ctx: CanvasRenderingContext2D,
  c: Vehicle,
  center: Pose,
  parked: Bay["parked"],
  actors: (Pose & { slot?: number })[],
  a: Pick<ParkingAttempt, "inside" | "done" | "touching">,
) {
  const green = "#60ebba",
    yellow = "#ffd45c";
  const paint = (pose: Pose, index: number, color: string) => {
    const { along, right } = local(pose, center);
    if (Math.abs(along) > 20 || Math.abs(right) > 12) return;
    const { width: w, length: l } = cars[index];
    ctx.save();
    ctx.translate(right, -along);
    ctx.rotate(pose.yaw - center.yaw);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -l / 2, w, l, 0.31);
    ctx.fill();
    ctx.fillStyle = "#102136bf";
    for (const j of [1, -1]) {
      ctx.beginPath();
      ctx.roundRect(
        -w * 0.42,
        l * (j === 1 ? 0.19 : -0.31),
        w * 0.84,
        l * 0.12,
        0.09,
      );
      ctx.fill();
    }
    ctx.fillStyle = "#fa6861";
    for (const j of [1, -1])
      ctx.fillRect(j * w * 0.31 - 0.16, l / 2 - 0.16, 0.32, 0.12);
    ctx.restore();
  };
  parked.forEach((p) => paint(p, p.index, "#a9b5c3"));
  actors.forEach((p, i) => paint(p, trafficModel(p.slot ?? i), "#fc9572"));
  const body = bodyCenter(c, cars[c.index]),
    spec = cars[c.index];
  if (c.gear === -1 && !a.done) {
    ctx.lineWidth = 0.088;
    ctx.strokeStyle = yellow;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let j = 0; j <= 32; j++) {
        const corner = offset(
          bumperAt(c, j * 0.14),
          0,
          (side * spec.width) / 2,
        );
        const { along, right } = local(corner, center);
        ctx.lineTo(right, -along);
      }
      ctx.stroke();
    }
  }
  paint(body, c.index, a.touching ? "#ff8166" : a.inside ? green : yellow);
}

export function bayPlan(
  ctx: CanvasRenderingContext2D,
  c: Vehicle,
  a: BayAttempt,
) {
  // Keep the plan live after an attempt is recorded. The report retains
  // the measured margins at the instant of success or interruption.
  if (a.done || a.error) a = { ...a, ...bayGaps(c) };
  const w = forecourt.pitch,
    h = forecourt.depth;
  ctx.save();
  ctx.setTransform(24, 0, 0, 24, 180, 230);
  ctx.fillStyle = "#182435";
  ctx.fillRect(-8, -10, 16, 16);
  ctx.fillStyle = "#394b60";
  ctx.fillRect(-8, -9.35, 16, 6.85);
  ctx.fillStyle = a.inside ? "#60ebba66" : "#60ebba26";
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = "#b5c3d6";
  for (let j = -2; j <= 3; j++)
    ctx.fillRect((j - 0.5) * w - 0.0575, -h / 2, 0.115, h * 2);
  ctx.fillRect(-2.5 * w, h / 2 - 0.0575, w * 6, 0.115);
  ctx.strokeStyle = a.error ? "#fa6861" : "#60ebba";
  ctx.lineWidth = 0.11;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  drawPlan(ctx, c, slot, padCars, [], { ...a, touching: !!a.error });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#f1f5ff";
  ctx.font = "600 21px system-ui";
  ctx.fillText(a.done ? "Completo" : "En batería", 14, 33);
  ctx.fillText(
    ((Math.abs(a.yaw) * 180) / Math.PI).toFixed(1).replace(".", ",") + "°",
    14,
    62,
  );
  ctx.textAlign = "right";
  ctx.fillText("Al fondo", 346, 33);
  ctx.fillText(Math.round(a.rear * 100) + " cm", 346, 62);
  ctx.restore();
}

// Follow the vehicle along the row. The predicted lines are the two front
// corners over a short turn at constant road-wheel angle.
export function mergePlan(
  ctx: CanvasRenderingContext2D,
  c: Vehicle,
  m: MergeLesson,
) {
  const bay = m.bay,
    a = m.attempt,
    p = parkingPosition(c, bay),
    s = cars[c.index];
  const from = offset(bay.center, p.along + (m.gap < 0 ? -2.3 : 2), 0);
  const lane = northCentre - rowCentre,
    width = 2 * Math.abs(lane + bay.width * 0.5);
  ctx.save();
  ctx.setTransform(12.8, 0, 0, 12.8, 218, 180);
  ctx.fillStyle = "#182435";
  ctx.fillRect(-18, -16, 32, 32);
  ctx.fillStyle = "#394b60";
  ctx.fillRect(bay.width * 0.5, -16, 12, 32);
  ctx.fillStyle = "#60ebba1c";
  ctx.fillRect(lane - width * 0.5, -16, width, 32);
  ctx.fillStyle = "#c6d4e0";
  ctx.fillRect(lane - width * 0.5, -16, 0.09, 32);
  ctx.fillRect(bay.width * 0.5, -16, 0.12, 32);
  const origin = local(bay.center, from).along;
  for (let j = -10; j <= 14; j++)
    ctx.fillRect(-bay.width * 0.5, -origin - 3 * j, 0.11, 1.3);
  if (c.gear > 0 && !a.done && !a.error) {
    ctx.strokeStyle = "#ffdf91";
    ctx.lineWidth = 0.085;
    for (const side of [-0.5, 0.5]) {
      ctx.beginPath();
      for (let j = 0; j <= 32; j++) {
        const front = offset(bumperAt(c, -j * 0.12), s.length, side * s.width);
        const { right, along } = local(front, from);
        ctx.lineTo(right, -along);
      }
      ctx.stroke();
    }
  }
  drawPlan(ctx, c, from, bay.parked, m.actors, {
    done: a.done,
    inside: m.ready,
    touching: !!a.error,
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#111b2bf0";
  ctx.fillRect(0, 0, 360, 47);
  ctx.fillRect(0, 313, 360, 47);
  ctx.fillStyle = a.error ? "#ff8b79" : m.ready ? "#60ebba" : "#ffd45c";
  ctx.font = "600 23px system-ui";
  ctx.fillText(
    a.error
      ? "Repetir"
      : a.done
        ? "Incorporación completa"
        : m.gap < 0
          ? "Cede el paso"
          : "Separación   " + m.gap.toFixed(1) + " m",
    18,
    32,
  );
  ctx.fillStyle = "#f1f5fb";
  ctx.font = "500 21px system-ui";
  const lead = local(bay.parked[0], bay.center).along;
  ctx.fillText(
    p.along < lead + 1 && !a.done
      ? "Al coche de delante   " + Math.round(100 * m.clearance(c)) + " cm"
      : "Al centro del carril   " +
          Math.round(100 * Math.abs(p.right - lane)) +
          " cm",
    18,
    343,
  );
  ctx.restore();
}
